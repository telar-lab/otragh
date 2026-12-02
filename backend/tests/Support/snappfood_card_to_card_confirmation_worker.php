<?php

declare(strict_types=1);

use App\Models\Order;
use App\Models\User;
use App\Services\Order\OrderService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Validation\ValidationException;

$backendRoot = dirname(__DIR__, 2);
require $backendRoot.'/vendor/autoload.php';

$app = require $backendRoot.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$orderId = (int) ($argv[1] ?? 0);
$adminId = (int) ($argv[2] ?? 0);
$readyFile = (string) ($argv[3] ?? '');
$barrierFile = (string) ($argv[4] ?? '');
$amount = (int) ($argv[5] ?? 0);

if ($orderId < 1 || $adminId < 1 || $readyFile === '' || $barrierFile === '' || $amount < 1) {
    fwrite(STDERR, "Invalid Snappfood settlement worker arguments.\n");
    exit(64);
}

file_put_contents($readyFile, 'ready');
$deadline = microtime(true) + 15;
while (! is_file($barrierFile)) {
    if (microtime(true) >= $deadline) {
        fwrite(STDERR, "Snappfood settlement concurrency barrier timed out.\n");
        exit(70);
    }
    usleep(10000);
}

$order = Order::query()->findOrFail($orderId);
$admin = User::query()->findOrFail($adminId);

try {
    $confirmed = app(OrderService::class)->confirmSnappfoodPosCardToCard($order, [
        'amount' => $amount,
        'reason' => 'MySQL concurrent confirmation test',
        'reference' => null,
    ], $admin);

    echo json_encode([
        'result' => 'confirmed',
        'payment_id' => $confirmed->payments()->where('status', 'paid')->value('id'),
    ], JSON_THROW_ON_ERROR);
} catch (ValidationException $exception) {
    echo json_encode([
        'result' => 'rejected',
        'errors' => $exception->errors(),
    ], JSON_THROW_ON_ERROR);
}
