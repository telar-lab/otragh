<?php

namespace Tests\Feature\Console;

use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\ApiTestCase;

class PaymentReconciliationCommandTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
        config([
            'otragh.payment.driver' => 'zibal',
            'services.zibal.merchant_id' => 'zibal',
            'app.url' => 'https://dev.otragh3.ir',
        ]);
    }

    public function test_command_defaults_to_dry_run_without_mutating_payments_or_calling_provider(): void
    {
        [$payment] = $this->createEligiblePayment('12345678991');
        Http::fake();

        $this->artisan('payments:reconcile-pending')
            ->expectsOutputToContain('DRY RUN')
            ->assertSuccessful();

        $this->assertNull($payment->fresh()->last_rechecked_at);
        $this->assertNull($payment->fresh()->recheck_claimed_at);
        Http::assertNothingSent();
        $this->assertDatabaseMissing('audit_logs', ['action' => 'payment.reconciliation.command_executed']);
    }

    public function test_command_requires_actor_and_reason_for_confirmed_execution(): void
    {
        $this->artisan('payments:reconcile-pending', ['--confirm' => true])
            ->assertFailed();
    }

    public function test_confirmed_command_reconciles_and_writes_an_audit_record(): void
    {
        [$payment] = $this->createEligiblePayment('12345678992');
        $admin = User::factory()->admin()->create();

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 21]),
        ]);

        $this->artisan('payments:reconcile-pending', [
            '--confirm' => true,
            '--reason' => 'Owner-approved manual reconciliation check',
            '--actor-id' => $admin->id,
        ])->assertSuccessful();

        $this->assertNotNull($payment->fresh()->last_rechecked_at);
        $this->assertNull($payment->fresh()->recheck_claimed_at);
        $this->assertSame(PaymentStatus::Redirected, $payment->fresh()->status);
        $this->assertDatabaseHas('audit_logs', [
            'actor_user_id' => $admin->id,
            'action' => 'payment.reconciliation.command_executed',
            'resource_type' => 'payment_reconciliation',
        ]);
        Http::assertSentCount(1);
    }

    /**
     * @return array{0: Payment, 1: Order}
     */
    private function createEligiblePayment(string $trackId): array
    {
        $customer = Customer::factory()->claimed()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');
        $order = Order::query()->create([
            'order_number' => 'T-COMMAND-'.$trackId,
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
            'accepted_terms_hash' => hash('sha256', 'command-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => 25000,
            'currency' => 'IRT',
            'authority' => $trackId,
            'request_completed_at' => now('UTC')->subMinutes(31),
            'version' => 1,
        ]);

        $payment->forceFill(['created_at' => now('UTC')->subMinutes(31)])->save();

        return [$payment, $order];
    }
}
