<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Customer\CustomerReceiptService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class ShiftZReportReconciliationTest extends ApiTestCase
{
    public function test_z_report_uses_collected_payments_and_excludes_unpaid_cash_intent(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $headers = $this->sessionHeaders();
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();
        $customer = Customer::factory()->create();

        $open = $this->withHeaders($headers)->postJson('/api/v1/admin/shifts', [
            'opening_cash' => 50000,
            'register_identifier' => 'pos-reconcile-'.Str::lower(Str::random(6)),
        ]);
        $open->assertCreated();
        $shiftId = (int) $open->json('data.id');

        // Deferred cash-intent invoice: invoice value is in gross, but only the
        // recorded cash receipt counts as collected cash.
        $deferredCash = $this->createOrder($channel, $customer, [
            'order_number' => 'SHIFT-DEFERRED-CASH',
            'payment_method' => 'cash',
            'settlement_terms' => 'deferred',
            'subtotal' => 210000,
            'discount_amount' => 10000,
            'total_amount' => 200000,
        ]);

        // Deferred POS invoice without any payment: never treated as collected cash.
        $this->createOrder($channel, $customer, [
            'order_number' => 'SHIFT-DEFERRED-POS',
            'payment_method' => 'pos',
            'settlement_terms' => 'deferred',
            'subtotal' => 150000,
            'discount_amount' => 0,
            'total_amount' => 150000,
        ]);

        // Legacy immediate cash invoice without a paid ledger row: unknown bucket,
        // not counted as cash collected or expected cash.
        $this->createOrder($channel, $customer, [
            'order_number' => 'SHIFT-LEGACY-CASH',
            'payment_method' => 'cash',
            'settlement_terms' => 'immediate',
            'subtotal' => 90000,
            'discount_amount' => 0,
            'total_amount' => 90000,
        ]);

        // Invoice created before the shift but collected in this shift by gateway.
        $oldOrder = $this->createOrder($channel, $customer, [
            'order_number' => 'SHIFT-OLD-ONLINE',
            'payment_method' => 'online',
            'settlement_terms' => 'immediate',
            'subtotal' => 70000,
            'discount_amount' => 0,
            'total_amount' => 70000,
        ]);
        DB::table('orders')->where('id', $oldOrder->id)->update([
            'created_at' => now('UTC')->subDay(),
        ]);
        Payment::query()->create([
            'order_id' => $oldOrder->id,
            'customer_id' => $customer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'request_state' => 'terminal',
            'amount' => 50000,
            'currency' => 'IRT',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $receipts = app(CustomerReceiptService::class);
        $cashReceipt = $receipts->record($customer, [
            'amount' => 80000,
            'tender' => 'cash',
            'idempotency_key' => 'shift-reconcile-cash-'.Str::uuid(),
            'allocations' => [['order_id' => $deferredCash->id, 'amount' => 80000]],
        ], $admin)['receipt'];

        $reversedReceipt = $receipts->record($customer, [
            'amount' => 30000,
            'tender' => 'cash',
            'idempotency_key' => 'shift-reconcile-reversed-'.Str::uuid(),
            'allocations' => [['order_id' => $deferredCash->id, 'amount' => 30000]],
        ], $admin)['receipt'];
        $receipts->reverse($reversedReceipt, $admin, 'Automated test reversal');

        $close = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/shifts/{$shiftId}/close", [
            'counted_cash' => 125000,
            'version' => 1,
        ]);
        $close->assertOk();

        // gross = deferred cash 200000 + deferred pos 150000 + legacy cash 90000.
        // net_sales = gross - discounts 10000 - refunds 30000.
        $close->assertJsonPath('data.z_report.gross_sales', 440000);
        $close->assertJsonPath('data.z_report.discounts', 10000);
        $close->assertJsonPath('data.z_report.refunds', 30000);
        $close->assertJsonPath('data.z_report.net_sales', 400000);
        $close->assertJsonPath('data.z_report.cash_sales', 80000);
        $close->assertJsonPath('data.z_report.pos_sales', 0);
        $close->assertJsonPath('data.z_report.online_sales', 50000);
        $close->assertJsonPath('data.z_report.payload.legacy_unreconciled_amount', 90000);
        $close->assertJsonPath('data.z_report.payload.expected_cash', 130000);
        $close->assertJsonPath('data.shift.expected_cash', 130000);
        $close->assertJsonPath('data.shift.variance', -5000);

        $this->assertDatabaseHas('payments', [
            'id' => $cashReceipt->allocations->first()->payment_id,
            'status' => PaymentStatus::Paid->value,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function createOrder(SalesChannel $channel, Customer $customer, array $overrides): Order
    {
        $createdAt = now('UTC');

        return Order::query()->create([
            'order_number' => $overrides['order_number'],
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => 'immediate',
            'payment_method' => $overrides['payment_method'],
            'settlement_terms' => $overrides['settlement_terms'],
            'subtotal' => $overrides['subtotal'],
            'discount_amount' => $overrides['discount_amount'],
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $overrides['total_amount'],
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', (string) $overrides['order_number']),
            'accepted_terms_at' => $createdAt,
            'version' => 1,
        ]);
    }
}
