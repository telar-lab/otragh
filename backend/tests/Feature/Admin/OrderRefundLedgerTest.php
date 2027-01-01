<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\SalesChannel;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class OrderRefundLedgerTest extends ApiTestCase
{
    private function createOrderWithPayment(Customer $customer, int $total = 100_000, bool $withPayment = true): Order
    {
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'REF-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => 'immediate',
            'payment_method' => 'cash',
            'settlement_terms' => 'immediate',
            'subtotal' => $total,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $total,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'ref'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        if ($withPayment) {
            Payment::query()->create([
                'order_id' => $order->id,
                'customer_id' => $customer->id,
                'provider' => 'zibal',
                'status' => PaymentStatus::Paid,
                'request_state' => 'terminal',
                'amount' => $total,
                'currency' => 'IRT',
                'paid_at' => now('UTC'),
                'version' => 1,
            ]);
        }

        return $order;
    }

    /** @param  array<string, mixed>  $payload */
    private function recordRefund(User $admin, Order $order, array $payload)
    {
        return $this->actingAs($admin)->withHeaders($this->sessionHeaders())->postJson(
            '/api/v1/admin/orders/'.$order->id.'/refunds',
            $payload,
        );
    }

    public function test_refund_is_independent_from_payment_status_and_limited_to_paid_amount(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->createOrderWithPayment($customer, 100_000);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id.'/refunds')
            ->assertOk()
            ->assertJsonPath('data.summary.paid_amount', 100_000)
            ->assertJsonPath('data.summary.refunded_amount', 0)
            ->assertJsonPath('data.summary.refundable_amount', 100_000);

        $first = $this->recordRefund($admin, $order, [
            'amount' => 40_000,
            'tender' => 'cash',
            'reason' => 'توافق با مشتری',
            'reference' => 'REF-001',
        ]);
        $first->assertCreated()
            ->assertJsonPath('data.created', true)
            ->assertJsonPath('data.refund.amount', 40_000)
            ->assertJsonPath('data.refund.status', 'completed')
            ->assertJsonPath('data.summary.refunded_amount', 40_000)
            ->assertJsonPath('data.summary.refundable_amount', 60_000);

        $second = $this->recordRefund($admin, $order, [
            'amount' => 60_000,
            'tender' => 'cash',
            'reason' => 'برگشت کامل',
        ]);
        $second->assertCreated()
            ->assertJsonPath('data.summary.refunded_amount', 100_000)
            ->assertJsonPath('data.summary.refundable_amount', 0);

        $this->recordRefund($admin, $order, [
            'amount' => 1,
            'tender' => 'cash',
            'reason' => 'بیش از وصول',
        ])->assertStatus(422);

        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'status' => PaymentStatus::Paid->value,
            'amount' => 100_000,
        ]);
        $this->assertSame(2, Refund::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'order.refunded',
            'resource_type' => 'order',
            'resource_id' => (string) $order->id,
        ]);
    }

    public function test_refund_without_paid_ledger_is_rejected(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->createOrderWithPayment($customer, 100_000, withPayment: false);

        $this->recordRefund($admin, $order, [
            'amount' => 10_000,
            'tender' => 'cash',
            'reason' => 'بدون پرداخت',
        ])->assertStatus(422);

        $this->assertDatabaseCount('refunds', 0);
    }

    public function test_idempotency_key_replays_same_refund_and_rejects_changed_payload(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->createOrderWithPayment($customer, 100_000);

        $payload = [
            'amount' => 30_000,
            'tender' => 'cash',
            'reason' => 'برگشت جزئی',
            'idempotency_key' => 'refund-key-'.Str::uuid(),
        ];

        $first = $this->recordRefund($admin, $order, $payload);
        $first->assertCreated()->assertJsonPath('data.created', true);

        $replay = $this->recordRefund($admin, $order, $payload);
        $replay->assertCreated()
            ->assertJsonPath('data.created', false)
            ->assertJsonPath('data.refund.id', $first->json('data.refund.id'));

        $this->assertSame(1, Refund::query()->where('order_id', $order->id)->count());

        $changed = $payload;
        $changed['amount'] = 35_000;
        $this->recordRefund($admin, $order, $changed)->assertStatus(422);
        $this->assertSame(1, Refund::query()->where('order_id', $order->id)->count());
    }

    public function test_sales_report_and_shift_z_report_treat_refund_as_separate_negative_cashflow(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $headers = $this->sessionHeaders();
        $customer = Customer::factory()->create();

        $open = $this->withHeaders($headers)->postJson('/api/v1/admin/shifts', [
            'opening_cash' => 50_000,
            'register_identifier' => 'pos-refund-'.Str::lower(Str::random(6)),
        ]);
        $open->assertCreated();
        $shiftId = (int) $open->json('data.id');

        $order = $this->createOrderWithPayment($customer, 100_000);
        $this->recordRefund($admin, $order, [
            'amount' => 25_000,
            'tender' => 'online',
            'reason' => 'برگشت وجه آنلاین',
        ])->assertCreated();

        $today = Carbon::now('Asia/Tehran')->toDateString();
        $report = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/reports/sales?from='.$today.'&to='.$today);
        $report->assertOk()
            ->assertJsonPath('data.totals.collected_amount', 100_000)
            ->assertJsonPath('data.totals.paid_by_method.online', 100_000)
            ->assertJsonPath('data.totals.refund_amount', 25_000)
            ->assertJsonPath('data.totals.refunds_by_tender.online', 25_000)
            ->assertJsonPath('data.totals.net_collected_amount', 75_000);

        $close = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/shifts/{$shiftId}/close", [
            'counted_cash' => 50_000,
            'version' => 1,
        ]);
        $close->assertOk();
        $close->assertJsonPath('data.z_report.gross_sales', 100_000);
        $close->assertJsonPath('data.z_report.refunds', 25_000);
        $close->assertJsonPath('data.z_report.net_sales', 75_000);
        $close->assertJsonPath('data.z_report.online_sales', 75_000);
        $close->assertJsonPath('data.z_report.cash_sales', 0);
        $close->assertJsonPath('data.z_report.payload.expected_cash', 50_000);
        $close->assertJsonPath('data.shift.variance', 0);
    }
}
