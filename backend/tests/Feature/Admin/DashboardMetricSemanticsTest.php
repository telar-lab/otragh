<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Report\ReportService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Carbon;
use Tests\ApiTestCase;

class DashboardMetricSemanticsTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_dashboard_separates_invoice_value_completed_value_collected_payments_and_receivables(): void
    {
        $admin = User::factory()->admin()->create();
        $storefront = SalesChannel::query()->where('code', 'storefront')->firstOrFail();
        $pos = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $customer = Customer::factory()->create();

        $paidOrder = $this->createOrder($customer->id, $storefront->id, [
            'order_number' => 'T-METRIC-PAID',
            'status' => OrderStatus::Completed,
            'payment_method' => 'online',
            'settlement_terms' => 'immediate',
            'total_amount' => 10000,
        ]);
        Payment::query()->create([
            'order_id' => $paidOrder->id,
            'customer_id' => $customer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 10000,
            'currency' => 'IRT',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        // Active deferred invoice: ordinary outstanding receivable.
        $this->createOrder($customer->id, $storefront->id, [
            'order_number' => 'T-METRIC-DEFERRED',
            'status' => OrderStatus::Pending,
            'payment_method' => 'online',
            'settlement_terms' => 'deferred',
            'total_amount' => 5000,
        ]);

        // Historical immediate POS tender without any Payment ledger row:
        // unknown classification, neither confirmed collected nor receivable.
        $this->createOrder($customer->id, $pos->id, [
            'order_number' => 'T-METRIC-LEGACY',
            'status' => OrderStatus::Completed,
            'payment_method' => 'cash',
            'settlement_terms' => 'immediate',
            'total_amount' => 7000,
        ]);

        $this->createOrder($customer->id, $storefront->id, [
            'order_number' => 'T-METRIC-CANCELLED',
            'status' => OrderStatus::Cancelled,
            'payment_method' => 'cash',
            'settlement_terms' => 'immediate',
            'total_amount' => 9999,
        ]);

        $response = $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=today')
            ->assertOk();

        // Invoice value includes every active invoice (paid + deferred + legacy).
        $response->assertJsonPath('data.sales.total_amount', 22000);
        // Completed-order invoice value covers completed active invoices only.
        $response->assertJsonPath('data.sales.completed_total_amount', 17000);
        // Collected payments are confirmed paid ledger rows only.
        $response->assertJsonPath('data.payments.paid_amount', 10000);
        // Receivables exclude legacy unreconciled tenders and cancelled orders.
        $response->assertJsonPath('data.receivables.open_amount', 5000);
        $response->assertJsonPath('data.receivables.legacy_unreconciled_amount', 7000);
    }

    public function test_dashboard_empty_dataset_returns_zero_financial_buckets(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=all')
            ->assertOk()
            ->assertJsonPath('data.sales.total_amount', 0)
            ->assertJsonPath('data.sales.completed_total_amount', 0)
            ->assertJsonPath('data.payments.paid_amount', 0)
            ->assertJsonPath('data.receivables.open_amount', 0)
            ->assertJsonPath('data.receivables.legacy_unreconciled_amount', 0);
    }

    public function test_repeat_customer_report_uses_order_history_not_cached_counter(): void
    {
        $storefront = SalesChannel::query()->where('code', 'storefront')->firstOrFail();

        // Cached counter is stale-low, but two active invoices exist in range.
        $realRepeat = Customer::factory()->create(['total_orders' => 0]);
        $this->createOrder($realRepeat->id, $storefront->id, ['order_number' => 'T-REPEAT-1']);
        $this->createOrder($realRepeat->id, $storefront->id, ['order_number' => 'T-REPEAT-2']);

        // Cached counter is stale-high; only one active invoice exists in range.
        $singleBuyer = Customer::factory()->create(['total_orders' => 5]);
        $this->createOrder($singleBuyer->id, $storefront->id, ['order_number' => 'T-REPEAT-3']);
        $this->createOrder($singleBuyer->id, $storefront->id, [
            'order_number' => 'T-REPEAT-4',
            'status' => OrderStatus::Cancelled,
        ]);

        $today = Carbon::now('Asia/Tehran')->toDateString();
        $report = app(ReportService::class)->customers(['from' => $today, 'to' => $today]);

        $this->assertSame(1, $report['repeat_customers']);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function createOrder(int $customerId, int $salesChannelId, array $overrides = []): Order
    {
        $now = now('UTC');

        return Order::query()->create([
            'order_number' => $overrides['order_number'] ?? 'T-METRIC-'.uniqid(),
            'customer_id' => $customerId,
            'sales_channel_id' => $salesChannelId,
            'status' => $overrides['status'] ?? OrderStatus::Completed,
            'order_type' => 'immediate',
            'payment_method' => $overrides['payment_method'] ?? 'cash',
            'settlement_terms' => $overrides['settlement_terms'] ?? 'immediate',
            'is_snappfood' => false,
            'subtotal' => $overrides['total_amount'] ?? 1000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $overrides['total_amount'] ?? 1000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', (string) ($overrides['order_number'] ?? uniqid())),
            'accepted_terms_at' => $now,
            'version' => 1,
        ]);
    }
}
