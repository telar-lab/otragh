<?php

namespace Tests\Feature\Idempotency;

use App\Services\Idempotency\IdempotencyService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class IdempotencyServiceTest extends TestCase
{
    use DatabaseMigrations;

    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('idempotency_test_effects', function (Blueprint $table): void {
            $table->id();
            $table->string('marker');
            $table->timestamps();
        });
    }

    protected function tearDown(): void
    {
        Schema::dropIfExists('idempotency_test_effects');

        if (Schema::hasTable('idempotency_keys')) {
            DB::table('idempotency_keys')->whereRaw('LENGTH(`key`) > 36')->delete();
        }

        parent::tearDown();
    }

    public function test_atomic_run_replays_the_winning_response_without_repeating_business_effects(): void
    {
        $service = app(IdempotencyService::class);
        $calls = 0;
        $callback = function () use (&$calls) {
            $calls++;
            DB::table('idempotency_test_effects')->insert(['marker' => 'created']);

            return response()->json(['data' => ['created' => true]], 201);
        };

        $first = $service->run(
            key: 'pos-12345678-1234-1234-1234-123456789012',
            route: 'POST /api/v1/admin/orders',
            requestPayload: ['order_id' => 1],
            user: null,
            callback: $callback,
            atomic: true,
        );

        $replay = $service->run(
            key: 'pos-12345678-1234-1234-1234-123456789012',
            route: 'POST /api/v1/admin/orders',
            requestPayload: ['order_id' => 1],
            user: null,
            callback: $callback,
            atomic: true,
        );

        $this->assertSame(201, $first->getStatusCode());
        $this->assertSame($first->getData(true), $replay->getData(true));
        $this->assertSame(1, $calls);
        $this->assertDatabaseCount('idempotency_test_effects', 1);
        $this->assertDatabaseCount('idempotency_keys', 1);
    }

    public function test_atomic_run_rejects_same_key_with_changed_payload(): void
    {
        $service = app(IdempotencyService::class);
        $key = 'pos-12345678-1234-1234-1234-123456789013';

        $service->run(
            key: $key,
            route: 'POST /api/v1/admin/orders',
            requestPayload: ['quantity' => 1],
            user: null,
            callback: fn () => response()->json(['created' => true], 201),
            atomic: true,
        );

        try {
            $service->run(
                key: $key,
                route: 'POST /api/v1/admin/orders',
                requestPayload: ['quantity' => 2],
                user: null,
                callback: fn () => response()->json(['unexpected' => true], 201),
                atomic: true,
            );
            $this->fail('Expected an HTTP 409 for a changed payload.');
        } catch (HttpException $exception) {
            $this->assertSame(409, $exception->getStatusCode());
        }
    }

    public function test_atomic_run_rolls_back_database_effects_when_callback_throws(): void
    {
        $service = app(IdempotencyService::class);
        $key = 'pos-12345678-1234-1234-1234-123456789014';

        try {
            $service->run(
                key: $key,
                route: 'POST /api/v1/admin/orders',
                requestPayload: ['order_id' => 2],
                user: null,
                callback: function () {
                    DB::table('idempotency_test_effects')->insert(['marker' => 'must-rollback']);
                    throw new \RuntimeException('simulated business failure');
                },
                atomic: true,
            );
            $this->fail('Expected the callback exception to bubble up.');
        } catch (\RuntimeException $exception) {
            $this->assertSame('simulated business failure', $exception->getMessage());
        }

        $this->assertDatabaseCount('idempotency_test_effects', 0);
        $this->assertDatabaseCount('idempotency_keys', 0);
    }

    public function test_default_callback_remains_outside_a_database_transaction(): void
    {
        $baseline = DB::transactionLevel();

        app(IdempotencyService::class)->run(
            key: 'sms-12345678-1234-1234-1234-123456789015',
            route: 'POST /api/v1/admin/orders/1/invoice-sms',
            requestPayload: ['order_id' => 1],
            user: null,
            callback: function () use ($baseline) {
                $this->assertSame($baseline, DB::transactionLevel());

                return response()->json(['queued' => true], 200);
            },
        );
    }
}
