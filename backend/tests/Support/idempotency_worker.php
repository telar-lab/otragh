<?php

declare(strict_types=1);

use App\Services\Idempotency\IdempotencyService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

$backendRoot = dirname(__DIR__, 2);
require $backendRoot.'/vendor/autoload.php';

$app = require $backendRoot.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$key = (string) ($argv[1] ?? '');
$readyFile = (string) ($argv[2] ?? '');
$barrierFile = (string) ($argv[3] ?? '');

if ($key === '' || $readyFile === '' || $barrierFile === '') {
    fwrite(STDERR, "Invalid idempotency worker arguments.\n");
    exit(64);
}

file_put_contents($readyFile, 'ready');
$deadline = microtime(true) + 15;
while (! is_file($barrierFile)) {
    if (microtime(true) >= $deadline) {
        fwrite(STDERR, "Idempotency concurrency barrier timed out.\n");
        exit(70);
    }
    usleep(10000);
}

$response = app(IdempotencyService::class)->run(
    key: $key,
    route: 'POST /api/v1/admin/orders',
    requestPayload: ['order_id' => 1],
    user: null,
    callback: function () {
        DB::table('idempotency_test_effects')->insert(['marker' => 'created']);
        usleep(150000);

        return response()->json(['data' => ['created' => true]], 201);
    },
    atomic: true,
);

echo json_encode([
    'status' => $response->getStatusCode(),
    'body' => $response->getData(true),
], JSON_THROW_ON_ERROR);
