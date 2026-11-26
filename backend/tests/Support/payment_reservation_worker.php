<?php

declare(strict_types=1);

use App\Models\Customer;
use App\Models\Order;
use App\Models\User;
use App\Services\Payment\PaymentService;
use Illuminate\Contracts\Console\Kernel;

$backendRoot = dirname(__DIR__, 2);
require $backendRoot.'/vendor/autoload.php';

$app = require $backendRoot.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

config(['otragh.payment.driver' => 'fake']);

$orderId = (int) ($argv[1] ?? 0);
$readyFile = (string) ($argv[2] ?? '');
$barrierFile = (string) ($argv[3] ?? '');

if ($orderId < 1 || $readyFile === '' || $barrierFile === '') {
    fwrite(STDERR, "Invalid concurrency worker arguments.\n");
    exit(64);
}

file_put_contents($readyFile, 'ready');
$deadline = microtime(true) + 15;
while (! is_file($barrierFile)) {
    if (microtime(true) >= $deadline) {
        fwrite(STDERR, "Concurrency barrier timed out.\n");
        exit(70);
    }
    usleep(10000);
}

$order = Order::query()->findOrFail($orderId);
$customer = Customer::query()->findOrFail($order->customer_id);
$actor = User::query()->findOrFail($customer->user_id);

$result = app(PaymentService::class)->startPayment($order, $customer, $actor);

echo json_encode([
    'payment_id' => $result['payment']->id,
    'response_status' => $result['response_status'],
    'next_action_type' => $result['next_action']['type'] ?? null,
], JSON_THROW_ON_ERROR);
