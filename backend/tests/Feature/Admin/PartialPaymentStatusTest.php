<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class PartialPaymentStatusTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
    }

    private function deferredOrder(Customer $customer, int $total = 500_000): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        return Order::query()->create([
            'order_number' => 'POS-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Pos,
            'settlement_terms' => 'deferred',
            'subtotal' => $total,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $total,
            'delivery_address_snapshot' => ['label' => 'POS'],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    /** @param  array<string, mixed>  $payload */
    private function recordReceipt(User $admin, Customer $customer, array $payload)
    {
        return $this->actingAs($admin)->withHeaders($this->sessionHeaders())->postJson(
            '/api/v1/admin/customers/'.$customer->id.'/receipts',
            $payload,
        );
    }

    public function test_partial_receipt_is_not_reported_as_paid_in_invoice_and_order_views(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $this->recordReceipt($admin, $customer, [
            'amount' => 200_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 200_000]],
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated()
            ->assertJsonPath('data.financial_summary.paid_amount', 200_000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 300_000);

        $fresh = $order->fresh();
        $this->assertSame(PaymentStatus::PartiallyPaid, $fresh->effectivePaymentStatus());
        $this->assertSame('partially_paid', $fresh->effectivePaymentStatus()->value);
        $this->assertSame(200_000, $fresh->paidAmount());
        $this->assertSame(300_000, $fresh->remainingAmount());
        $this->assertFalse($fresh->isInvoiceEditable(), 'A partially settled invoice must keep the financial edit lock.');

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders?order_number='.$order->order_number)
            ->assertOk()
            ->assertJsonPath('data.0.payment_status', 'partially_paid')
            ->assertJsonPath('data.0.paid_amount', 200_000)
            ->assertJsonPath('data.0.remaining_amount', 300_000)
            ->assertJsonPath('data.0.invoice_editable', false);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id)
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'partially_paid')
            ->assertJsonPath('data.paid_amount', 200_000)
            ->assertJsonPath('data.remaining_amount', 300_000);
    }

    public function test_second_receipt_settles_the_invoice_and_switches_status_to_paid(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $this->recordReceipt($admin, $customer, [
            'amount' => 200_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 200_000]],
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated();

        $this->recordReceipt($admin, $customer, [
            'amount' => 300_000,
            'tender' => 'pos',
            'allocations' => [['order_id' => $order->id, 'amount' => 300_000]],
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated()
            ->assertJsonPath('data.financial_summary.paid_amount', 500_000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0);

        $fresh = $order->fresh();
        $this->assertSame(PaymentStatus::Paid, $fresh->effectivePaymentStatus());
        $this->assertSame(0, $fresh->remainingAmount());
        $this->assertFalse($fresh->isInvoiceEditable());
    }

    public function test_overpayment_keeps_invoice_paid_and_credit_separate_from_paid_revenue(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $this->recordReceipt($admin, $customer, [
            'amount' => 600_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated()
            ->assertJsonPath('data.financial_summary.paid_amount', 500_000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0);

        $fresh = $order->fresh();
        $this->assertSame(PaymentStatus::Paid, $fresh->effectivePaymentStatus());
        $this->assertSame(0, $fresh->remainingAmount());
        $this->assertFalse($fresh->isInvoiceEditable());
    }
}
