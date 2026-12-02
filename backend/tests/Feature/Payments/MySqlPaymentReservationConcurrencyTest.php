<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Process\Process;
use Tests\TestCase;

#[Group('mysql')]
class MySqlPaymentReservationConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    public function test_two_independent_workers_cannot_create_two_active_payments_for_one_order(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');
        $this->seed(SalesChannelSeeder::class);

        $customer = Customer::factory()->claimed()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');
        $order = Order::query()->create([
            'order_number' => 'T-MYSQL-RACE-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'mysql-payment-race'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $barrier = tempnam(sys_get_temp_dir(), 'otragh-payment-barrier-');
        $readyOne = tempnam(sys_get_temp_dir(), 'otragh-payment-ready-');
        $readyTwo = tempnam(sys_get_temp_dir(), 'otragh-payment-ready-');
        if ($barrier === false || $readyOne === false || $readyTwo === false) {
            $this->fail('Could not create temporary concurrency coordination files.');
        }
        unlink($barrier);
        unlink($readyOne);
        unlink($readyTwo);

        $worker = base_path('tests/Support/payment_reservation_worker.php');
        $processes = [
            new Process([PHP_BINARY, $worker, (string) $order->id, $readyOne, $barrier], base_path()),
            new Process([PHP_BINARY, $worker, (string) $order->id, $readyTwo, $barrier], base_path()),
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
                        $this->fail('A payment worker exited before reaching the barrier: '.$process->getErrorOutput());
                    }
                }
                if (microtime(true) >= $deadline) {
                    $this->fail('Payment workers did not reach the concurrency barrier.');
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

            $this->assertSame($results[0]['payment_id'], $results[1]['payment_id']);
            $this->assertContains($results[0]['response_status'], [200, 201, 409]);
            $this->assertContains($results[1]['response_status'], [200, 201, 409]);
            $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
            $this->assertSame(1, Payment::query()->where('active_order_id', $order->id)->whereIn('status', [
                PaymentStatus::Pending,
                PaymentStatus::Redirected,
            ])->count());
            $this->assertSame(
                1,
                DB::table('payment_attempts')
                    ->where('payment_id', $results[0]['payment_id'])
                    ->where('attempt_type', 'request')
                    ->count(),
                'Only the process that created the reservation may contact the payment provider.',
            );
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

    public function test_two_independent_workers_replay_the_same_snappfood_confirmation_idempotency_key(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');
        $this->seed(SalesChannelSeeder::class);

        $admin = \App\Models\User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channelId = SalesChannel::query()->where('code', 'pos')->value('id');
        $order = Order::query()->create([
            'order_number' => 'T-SNAPP-RACE-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 75000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 75000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'mysql-snappfood-confirmation-race'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $barrier = tempnam(sys_get_temp_dir(), 'otragh-snapp-confirm-barrier-');
        $readyOne = tempnam(sys_get_temp_dir(), 'otragh-snapp-confirm-ready-');
        $readyTwo = tempnam(sys_get_temp_dir(), 'otragh-snapp-confirm-ready-');
        if ($barrier === false || $readyOne === false || $readyTwo === false) {
            $this->fail('Could not create temporary Snappfood confirmation coordination files.');
        }
        unlink($barrier);
        unlink($readyOne);
        unlink($readyTwo);

        $worker = base_path('tests/Support/snappfood_card_to_card_confirmation_worker.php');
        $processes = [
            new Process([PHP_BINARY, $worker, (string) $order->id, (string) $admin->id, $readyOne, $barrier, '75000', 'snappfood-same-key-'.$order->id], base_path()),
            new Process([PHP_BINARY, $worker, (string) $order->id, (string) $admin->id, $readyTwo, $barrier, '75000', 'snappfood-same-key-'.$order->id], base_path()),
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
                        $this->fail('A Snappfood confirmation worker exited before reaching the barrier: '.$process->getErrorOutput());
                    }
                }
                if (microtime(true) >= $deadline) {
                    $this->fail('Snappfood confirmation workers did not reach the concurrency barrier.');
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

            $this->assertSame(200, $results[0]['status']);
            $this->assertSame(200, $results[1]['status']);
            $this->assertSame($results[0]['payload'], $results[1]['payload'], 'Concurrent same-key retries must replay the exact stored response.');
            $this->assertArrayHasKey('payment_id', $results[0]['payload']);
            $this->assertSame(1, Payment::query()->where('order_id', $order->id)->where('status', PaymentStatus::Paid)->count());
            $this->assertSame(1, DB::table('idempotency_keys')->where('key', 'snappfood-same-key-'.$order->id)->count());
            $this->assertSame(1, DB::table('payment_attempts')->where('payment_id', Payment::query()->where('order_id', $order->id)->value('id'))->where('attempt_type', 'reconcile')->count());
            $this->assertSame(1, DB::table('audit_logs')->where('action', 'payment.pos_card_to_card_confirmed')->where('resource_id', (string) Payment::query()->where('order_id', $order->id)->value('id'))->count());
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
