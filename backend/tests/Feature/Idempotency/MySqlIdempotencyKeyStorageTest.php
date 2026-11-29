<?php

namespace Tests\Feature\Idempotency;

use App\Services\Idempotency\IdempotencyService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

#[Group('mysql')]
class MySqlIdempotencyKeyStorageTest extends TestCase
{
    use DatabaseMigrations;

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
