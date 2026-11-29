<?php

namespace Tests\Feature\Idempotency;

use App\Services\Idempotency\IdempotencyService;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\Process\Process;
use Tests\TestCase;

#[Group('mysql')]
class MySqlIdempotencyKeyStorageTest extends TestCase
{
    use DatabaseMigrations;

    protected function tearDown(): void
    {
        // The migration intentionally refuses to shrink a column while prefixed keys
        // exist. Remove this disposable test data before DatabaseMigrations rolls back.
        if (Schema::hasTable('idempotency_keys')) {
            DB::table('idempotency_keys')->whereRaw('LENGTH(`key`) > 36')->delete();
        }

        parent::tearDown();
    }

    public function test_mysql_accepts_prefixed_pos_and_order_edit_keys_and_replays_responses(): void
    {
        $this->assertSame(
            'mysql',
            config('database.default'),
            'This integration test must run against MySQL/InnoDB.',
        );

        $service = app(IdempotencyService::class);
        $keys = [
            'pos-'.Str::uuid(),
            'edit-ord-'.Str::uuid(),
        ];

        foreach ($keys as $index => $key) {
            $calls = 0;
            $route = $index === 0
                ? 'POST /api/v1/admin/orders'
                : 'PATCH /api/v1/admin/orders/1';

            $first = $service->run(
                key: $key,
                route: $route,
                requestPayload: ['value' => $index],
                user: null,
                callback: function () use (&$calls, $index) {
                    $calls++;

                    return response()->json(['data' => ['index' => $index]], 201);
                },
            );

            $replay = $service->run(
                key: $key,
                route: $route,
                requestPayload: ['value' => $index],
                user: null,
                callback: function () use (&$calls) {
                    $calls++;

                    return response()->json(['data' => ['unexpected' => true]], 201);
                },
            );

            $this->assertSame(201, $first->getStatusCode());
            $this->assertSame($first->getData(true), $replay->getData(true));
            $this->assertSame(1, $calls, 'A replay must not execute the business callback again.');
            $this->assertDatabaseHas('idempotency_keys', [
                'key' => $key,
                'route' => $route,
            ]);
        }
    }

    public function test_two_mysql_workers_commit_only_one_business_effect_for_same_key(): void
    {
        $this->assertSame('mysql', config('database.default'));

        Schema::create('idempotency_test_effects', function (Blueprint $table): void {
            $table->id();
            $table->string('marker');
            $table->timestamps();
        });

        $key = 'pos-'.Str::uuid();
        $barrier = tempnam(sys_get_temp_dir(), 'otragh-idempotency-barrier-');
        $readyOne = tempnam(sys_get_temp_dir(), 'otragh-idempotency-ready-');
        $readyTwo = tempnam(sys_get_temp_dir(), 'otragh-idempotency-ready-');
        if ($barrier === false || $readyOne === false || $readyTwo === false) {
            $this->fail('Could not create temporary idempotency concurrency coordination files.');
        }
        unlink($barrier);
        unlink($readyOne);
        unlink($readyTwo);

        $worker = base_path('tests/Support/idempotency_worker.php');
        $processes = [
            new Process([PHP_BINARY, $worker, $key, $readyOne, $barrier], base_path()),
            new Process([PHP_BINARY, $worker, $key, $readyTwo, $barrier], base_path()),
        ];

        try {
            foreach ($processes as $process) {
                $process->setTimeout(30);
                $process->start();
            }

            $deadline = microtime(true) + 15;
            while (! is_file($readyOne) || ! is_file($readyTwo)) {
                foreach ($processes as $process) {
                    if (! $process->isRunning() && ! $process->isSuccessful()) {
                        $this->fail('An idempotency worker exited before the barrier: '.$process->getErrorOutput());
                    }
                }
                if (microtime(true) >= $deadline) {
                    $this->fail('Idempotency workers did not reach the concurrency barrier.');
                }
                usleep(10000);
            }

            touch($barrier);
            foreach ($processes as $process) {
                $process->wait();
                $this->assertSame(0, $process->getExitCode(), $process->getErrorOutput());
            }

            $results = array_map(
                static fn (Process $process): array => json_decode($process->getOutput(), true, 512, JSON_THROW_ON_ERROR),
                $processes,
            );

            $this->assertSame(201, $results[0]['status']);
            $this->assertSame(201, $results[1]['status']);
            $this->assertSame($results[0]['body'], $results[1]['body']);
            $this->assertSame(1, DB::table('idempotency_test_effects')->count());
            $this->assertSame(1, DB::table('idempotency_keys')->where('key', $key)->count());
        } finally {
            foreach ($processes as $process) {
                if ($process->isRunning()) {
                    $process->stop(1);
                }
            }
            Schema::dropIfExists('idempotency_test_effects');
            @unlink($barrier);
            @unlink($readyOne);
            @unlink($readyTwo);
        }
    }

    public function test_default_callback_runs_outside_a_database_transaction(): void
    {
        $this->assertSame('mysql', config('database.default'));

        $baseline = DB::transactionLevel();
        $service = app(IdempotencyService::class);

        $service->run(
            key: 'sms-'.Str::uuid(),
            route: 'POST /api/v1/admin/orders/1/invoice-sms',
            requestPayload: ['order_id' => 1],
            user: null,
            callback: function () use ($baseline) {
                $this->assertSame(
                    $baseline,
                    DB::transactionLevel(),
                    'External-I/O callbacks must not run inside an IdempotencyService transaction.',
                );

                return response()->json(['data' => ['queued' => true]], 200);
            },
        );
    }

    public function test_mysql_rejects_reuse_of_key_with_changed_payload(): void
    {
        $this->assertSame('mysql', config('database.default'));

        $service = app(IdempotencyService::class);
        $key = 'pos-'.Str::uuid();

        $service->run(
            key: $key,
            route: 'POST /api/v1/admin/orders',
            requestPayload: ['quantity' => 1],
            user: null,
            callback: fn () => response()->json(['data' => ['created' => true]], 201),
        );

        try {
            $service->run(
                key: $key,
                route: 'POST /api/v1/admin/orders',
                requestPayload: ['quantity' => 2],
                user: null,
                callback: fn () => response()->json(['data' => ['unexpected' => true]], 201),
            );
            $this->fail('Expected a 409 conflict for a changed payload.');
        } catch (HttpException $exception) {
            $this->assertSame(409, $exception->getStatusCode());
        }

        $this->assertDatabaseCount('idempotency_keys', 1);
    }
}
