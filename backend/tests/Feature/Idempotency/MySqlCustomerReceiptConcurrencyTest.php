<?php

namespace Tests\Feature\Idempotency;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\CustomerReceiptAllocation;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\User;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Process\Process;
use Tests\TestCase;

#[Group('mysql')]
class MySqlCustomerReceiptConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    public function test_two_independent_workers_replay_one_customer_receipt_attempt_only_once(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');
        $this->seed(SalesChannelSeeder::class);

        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channelId = SalesChannel::query()->where('code', 'pos')->value('id');
        $order = Order::query()->create([
            'order_number' => 'POS-MYSQL-RECEIPT-RACE-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Pos,
            'settlement_terms' => 'deferred',
            'subtotal' => 500_000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 500_000,
            'delivery_address_snapshot' => ['label' => 'POS'],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'mysql-receipt-race'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $payload = json_encode([
            'amount' => 500_000,
            'tender' => 'cash',
            'reference' => 'mysql-race-terminal',
            'note' => 'parallel retry',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
            'idempotency_key' => (string) Str::uuid(),
        ], JSON_THROW_ON_ERROR);

        $barrier = tempnam(sys_get_temp_dir(), 'otragh-receipt-barrier-');
        $readyOne = tempnam(sys_get_temp_dir(), 'otragh-receipt-ready-');
        $readyTwo = tempnam(sys_get_temp_dir(), 'otragh-receipt-ready-');
        if ($barrier === false || $readyOne === false || $readyTwo === false) {
            $this->fail('Could not create temporary receipt concurrency coordination files.');
        }
        unlink($barrier);
        unlink($readyOne);
        unlink($readyTwo);

        $worker = base_path('tests/Support/customer_receipt_worker.php');
        $processes = [
            new Process([PHP_BINARY, $worker, (string) $customer->id, (string) $admin->id, $payload, $readyOne, $barrier], base_path()),
            new Process([PHP_BINARY, $worker, (string) $customer->id, (string) $admin->id, $payload, $readyTwo, $barrier], base_path()),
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
                        $this->fail('A receipt worker exited before reaching the barrier: '.$process->getErrorOutput());
                    }
                }
                if (microtime(true) >= $deadline) {
                    $this->fail('Receipt workers did not reach the concurrency barrier.');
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

            $this->assertSame($results[0]['receipt_id'], $results[1]['receipt_id']);
            $this->assertSame(1, count(array_filter($results, static fn (array $result): bool => $result['created'] === true)));
            $this->assertSame(1, count(array_filter($results, static fn (array $result): bool => $result['created'] === false)));
            $this->assertSame([1, 1], array_column($results, 'allocation_count'));
            $this->assertSame(1, CustomerReceipt::query()->where('customer_id', $customer->id)->count());
            $this->assertSame(1, CustomerReceiptAllocation::query()->where('order_id', $order->id)->count());
            $this->assertSame(1, Payment::query()->where('order_id', $order->id)->where('provider', 'manual_receipt')->count());
            $this->assertSame(500_000, $order->fresh()->paidAmount());
        } finally {
            foreach ($processes as $process) {
                if ($process->isRunning()) {
                    $process->stop(1);
                }
            }
            @unlink($barrier);
            @unlink($readyOne);
            @unlink($readyTwo);
        }
    }
}
