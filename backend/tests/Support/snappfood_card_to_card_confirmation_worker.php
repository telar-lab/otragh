<?php

declare(strict_types=1);

use App\\Models\\Order;
use App\\Models\\User;
use App\\Services\\Idempotency\\IdempotencyService;
use App\\Services\\Order\\OrderService;
use Illuminate\\Contracts\\Console\\Kernel;
use Illuminate\\Support\\Facades\\DB;

$backendRoot = dirname(__DIR__, 2);
require $backendRoot.'/vendor/autoload.php';

$app = require $backendRoot.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$orderId = (int) ($argv[1] ?? 0);
$adminId = (int) ($argv[2] ?? 0);
$readyFile = (string) ($argv[3] ?? '');
$barrierFile = (string) ($argv[4] ?? '');
$amount = (int) ($argv[5] ?? 0);
$idempotencyKey = (string) ($argv[6] ?? '');

if ($orderId < 1 || $adminId < 1 || $readyFile === '' || $barrierFile === '' || $amount < 1 || $idempotencyKey === '') {
    fwrite(STDERR, "Invalid Snappfood settlement worker arguments.\\n");
    exit(64);
}

file_put_contents($readyFile, 'ready');
$deadline = microtime(true) + 15;
while (! is_file($barrierFile)) {
    if (microtime(true) >= $deadline) {
        fwrite(STDERR, "Snappfood settlement concurrency barrier timed out.\\n");
        exit(70);
    }
    usleep(10000);
}

$admin = User::query()->findOrFail($adminId);
$reason = 'MySQL concurrent idempotent confirmation test';
$payload = [
    'order_id' => $orderId,
    'amount' => $amount,
    'reason' => $reason,
    'reference' => null,
];

$response = DB::transaction(function () use ($orderId, $admin, $amount, $reason, $idempotencyKey, $payload) {
    // Match the controller's outer order lock: serialize the key lookup before
    // either worker can observe an empty idempotency table and execute the callback.
    Order::query()->whereKey($orderId)->lockForUpdate()->firstOrFail();

    return app(IdempotencyService::class)->run(
        key: $idempotencyKey,
        route: 'POST /api/v1/admin/orders/'.$orderId.'/card-to-card/confirm',
        requestPayload: $payload,
        user: $admin,
        callback: function () use ($orderId, $admin, $amount, $reason) {
            $order = Order::query()->findOrFail($orderId);
            $confirmed = app(OrderService::class)->confirmSnappfoodPosCardToCard($order, [
                'amount' => $amount,
                'reason' => $reason,
                'reference' => null,
            ], $admin);

            return response()->json([
                'payment_id' => $confirmed->payments()->where('status', 'paid')->value('id'),
            ]);
        },
        atomic: true,
    );
});

echo json_encode([
    'status' => $response->getStatusCode(),
    'payload' => $response->getData(true),
], JSON_THROW_ON_ERROR);
