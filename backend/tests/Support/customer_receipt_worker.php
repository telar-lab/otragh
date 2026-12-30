<?php

declare(strict_types=1);

use App\Models\Customer;
use App\Models\User;
use App\Services\Customer\CustomerReceiptService;
use Illuminate\Contracts\Console\Kernel;

$backendRoot = dirname(__DIR__, 2);
require $backendRoot.'/vendor/autoload.php';

$app = require $backendRoot.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$customerId = (int) ($argv[1] ?? 0);
$actorId = (int) ($argv[2] ?? 0);
$payloadJson = (string) ($argv[3] ?? '');
$readyFile = (string) ($argv[4] ?? '');
$barrierFile = (string) ($argv[5] ?? '');

if ($customerId < 1 || $actorId < 1 || $payloadJson === '' || $readyFile === '' || $barrierFile === '') {
    fwrite(STDERR, "Invalid customer receipt concurrency worker arguments.\n");
    exit(64);
}

$payload = json_decode($payloadJson, true, 512, JSON_THROW_ON_ERROR);
file_put_contents($readyFile, 'ready');

$deadline = microtime(true) + 15;
while (! is_file($barrierFile)) {
    if (microtime(true) >= $deadline) {
        fwrite(STDERR, "Customer receipt concurrency barrier timed out.\n");
        exit(70);
    }
    usleep(10000);
}

$customer = Customer::query()->findOrFail($customerId);
$actor = User::query()->findOrFail($actorId);
$result = app(CustomerReceiptService::class)->record($customer, $payload, $actor);

echo json_encode([
    'receipt_id' => $result['receipt']->id,
    'created' => $result['created'],
    'allocation_count' => $result['receipt']->allocations()->count(),
], JSON_THROW_ON_ERROR);
