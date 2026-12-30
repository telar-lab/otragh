<?php

namespace Tests\Feature\Admin;

use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\User;
use App\Services\Customer\CustomerReceiptService;
use App\Services\Report\ReportService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class ReportHistoryTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_unfiltered_reports_include_records_from_the_first_business_day(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 80000]);

        $response = $this->actingAs($admin)
            ->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => 'report-history-'.Str::uuid(),
            ])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
                'discount' => 0,
                'payment_method' => 'cash',
                'settlement_type' => 'immediate',
            ]);

        $response->assertCreated();
        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $historyDate = Carbon::now('UTC')->subMonths(6)->startOfDay();

        Customer::query()->whereKey($customer->id)->update([
            'created_at' => $historyDate,
            'updated_at' => $historyDate,
        ]);
        Order::query()->whereKey($order->id)->update([
            'created_at' => $historyDate,
            'updated_at' => $historyDate,
        ]);
        OrderItem::query()->where('order_id', $order->id)->update([
            'created_at' => $historyDate,
            'updated_at' => $historyDate,
        ]);
        Payment::query()->where('order_id', $order->id)->update([
            'paid_at' => $historyDate,
            'created_at' => $historyDate,
            'updated_at' => $historyDate,
        ]);

        $reports = app(ReportService::class);

        $sales = $reports->sales([]);
        $this->assertSame(1, $sales['totals']['orders_count']);
        $this->assertSame((int) $order->total_amount, $sales['totals']['total_amount']);
        $this->assertSame($historyDate->timestamp, Carbon::parse($sales['from'])->timestamp);

        $items = $reports->items([]);
        $this->assertSame(1, $items['meta']['total']);
        $this->assertSame(2.0, (float) $items['items'][0]['quantity']);

        $customers = $reports->customers([]);
        $this->assertSame(1, $customers['acquisition']);
        $this->assertSame((int) $order->total_amount, $customers['spend']);

        $today = Carbon::now('Asia/Tehran')->toDateString();
        $todayOnly = $reports->sales(['from' => $today, 'to' => $today]);
        $this->assertSame(0, $todayOnly['totals']['orders_count']);
    }

    public function test_dashboard_custom_range_separates_invoice_date_from_cash_receipt_date(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 125000]);

        $created = $this->actingAs($admin)
            ->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => 'dashboard-cashflow-'.Str::uuid(),
            ])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $created->assertCreated();
        $order = Order::query()->findOrFail($created->json('data.order.id'));
        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();

        $receiptDate = Carbon::now('Asia/Tehran')->subDays(3)->startOfDay()->addHours(12);
        $oldInvoiceDate = $receiptDate->copy()->subDays(60);

        Order::query()->whereKey($order->id)->update([
            'created_at' => $oldInvoiceDate->copy()->utc(),
            'updated_at' => $oldInvoiceDate->copy()->utc(),
        ]);
        Payment::query()->whereKey($payment->id)->update([
            'paid_at' => $receiptDate->copy()->utc(),
            'updated_at' => $receiptDate->copy()->utc(),
        ]);

        // A deferred invoice can be collected later through a different tender.
        $deferredResponse = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => 'dashboard-deferred-'.Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'online',
            'settlement_type' => 'deferred',
        ]);
        $deferredResponse->assertCreated();
        $deferredOrder = Order::query()->findOrFail($deferredResponse->json('data.order.id'));

        $receiptResponse = $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts', [
                'amount' => (int) $deferredOrder->total_amount,
                'tender' => 'cash',
                'allocations' => [[
                    'order_id' => $deferredOrder->id,
                    'amount' => (int) $deferredOrder->total_amount,
                ]],
                'idempotency_key' => (string) Str::uuid(),
            ]);
        $receiptResponse->assertCreated();
        CustomerReceipt::query()->whereKey($receiptResponse->json('data.receipt.id'))->update([
            'received_at' => $receiptDate->copy()->utc(),
        ]);

        $receiptPayment = Payment::query()->where('order_id', $deferredOrder->id)->where('provider', 'manual_receipt')->firstOrFail();
        $oldInvoiceDate = $receiptDate->copy()->subDays(60);
        Order::query()->whereKey($deferredOrder->id)->update([
            'created_at' => $oldInvoiceDate->copy()->utc(),
            'updated_at' => $oldInvoiceDate->copy()->utc(),
            'status' => 'voided',
        ]);
        Payment::query()->whereKey($receiptPayment->id)->update([
            'paid_at' => $receiptDate->copy()->utc(),
            'updated_at' => $receiptDate->copy()->utc(),
        ]);

        $date = $receiptDate->toDateString();
        $dashboard = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=custom&from='.$date.'&to='.$date);

        $expectedCollected = (int) $order->total_amount + (int) $deferredOrder->total_amount;
        $dashboard->assertOk()
            ->assertJsonPath('data.sales.total_amount', 0)
            ->assertJsonPath('data.payments.paid_amount', $expectedCollected)
            ->assertJsonPath('data.payments.by_method.cash', $expectedCollected)
            ->assertJsonMissingPath('data.payments.by_method.online');
    }

    public function test_collection_report_includes_old_invoices_paid_inside_the_selected_period(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);

        $response = $this->actingAs($admin)
            ->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => 'report-old-invoice-'.Str::uuid(),
            ])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertCreated();
        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();
        $oldDate = Carbon::now('UTC')->subMonths(6);
        Order::query()->whereKey($order->id)->update(['created_at' => $oldDate, 'updated_at' => $oldDate]);
        Payment::query()->whereKey($payment->id)->update([
            'paid_at' => Carbon::now('UTC'),
            'updated_at' => Carbon::now('UTC'),
        ]);

        $today = Carbon::now('Asia/Tehran')->toDateString();
        $sales = app(ReportService::class)->sales(['from' => $today, 'to' => $today]);

        $this->assertSame(0, $sales['totals']['orders_count']);
        $this->assertSame((int) $order->total_amount, $sales['totals']['paid_amount']);
        $this->assertSame((int) $order->total_amount, $sales['totals']['paid_by_method']['cash']);
        $this->assertSame($sales['totals']['paid_amount'], $sales['totals']['collected_amount']);
    }

    public function test_collection_report_uses_receipt_tender_and_excludes_reversed_receipts(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 150_000]);

        $response = $this->actingAs($admin)
            ->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => 'report-receipt-tender-'.Str::uuid(),
            ])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'online',
            ]);

        $response->assertCreated();
        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $receiptResult = app(CustomerReceiptService::class)->record($customer, [
            'amount' => (int) $order->total_amount,
            'tender' => 'cash',
            'reference' => null,
            'note' => 'report tender test',
            'idempotency_key' => 'report-receipt-'.Str::uuid(),
            'allocations' => [['order_id' => $order->id, 'amount' => (int) $order->total_amount]],
        ], $admin);

        $today = Carbon::now('Asia/Tehran')->toDateString();
        $reports = app(ReportService::class);
        $sales = $reports->sales(['from' => $today, 'to' => $today]);

        $this->assertSame((int) $order->total_amount, $sales['totals']['paid_amount']);
        $this->assertSame((int) $order->total_amount, $sales['totals']['paid_by_method']['cash']);
        $this->assertArrayNotHasKey('online', $sales['totals']['paid_by_method']);

        $dashboard = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=custom&from='.$today.'&to='.$today);
        $dashboard->assertOk()
            ->assertJsonPath('data.payments.paid_amount', (int) $order->total_amount)
            ->assertJsonPath('data.payments.by_method.cash', (int) $order->total_amount)
            ->assertJsonMissingPath('data.payments.by_method.online');

        CustomerReceipt::query()->whereKey($receiptResult['receipt']->id)->update([
            'reversed_at' => Carbon::now('UTC'),
            'reversal_reason' => 'test reversal',
        ]);
        $reversed = $reports->sales(['from' => $today, 'to' => $today]);
        $this->assertSame(0, $reversed['totals']['paid_amount']);

        $reversedDashboard = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=custom&from='.$today.'&to='.$today);
        $reversedDashboard->assertOk()
            ->assertJsonPath('data.payments.paid_amount', 0)
            ->assertJsonMissingPath('data.payments.by_method.cash');
    }

    public function test_dashboard_and_collection_report_split_mixed_receipt_tenders_without_double_counting(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);

        $created = $this->actingAs($admin)
            ->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => 'mixed-tender-dashboard-'.Str::uuid(),
            ])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'online',
                'settlement_type' => 'deferred',
            ]);

        $created->assertCreated();
        $order = Order::query()->findOrFail($created->json('data.order.id'));

        $receipts = app(CustomerReceiptService::class);
        $receipts->record($customer, [
            'amount' => 40_000,
            'tender' => 'pos',
            'reference' => null,
            'note' => 'mixed tender POS',
            'idempotency_key' => 'mixed-tender-pos-'.Str::uuid(),
            'allocations' => [['order_id' => $order->id, 'amount' => 40_000]],
        ], $admin);
        $receipts->record($customer, [
            'amount' => 50_000,
            'tender' => 'cash',
            'reference' => null,
            'note' => 'mixed tender cash',
            'idempotency_key' => 'mixed-tender-cash-'.Str::uuid(),
            'allocations' => [['order_id' => $order->id, 'amount' => 50_000]],
        ], $admin);

        // Historical manual-receipt ledger rows without an allocation->payment
        // link cannot safely inherit the invoice's original payment method.
        Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => 'manual_receipt',
            'status' => 'paid',
            'amount' => 10_000,
            'currency' => 'IRT',
            'paid_at' => Carbon::now('UTC'),
            'version' => 1,
        ]);

        $date = Carbon::now('Asia/Tehran')->toDateString();
        $dashboard = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=custom&from='.$date.'&to='.$date);

        $dashboard->assertOk()
            ->assertJsonPath('data.payments.paid_amount', 100_000)
            ->assertJsonPath('data.payments.by_method.pos', 40_000)
            ->assertJsonPath('data.payments.by_method.cash', 50_000)
            ->assertJsonPath('data.payments.by_method.unclassified', 10_000)
            ->assertJsonMissingPath('data.payments.by_method.online');

        $report = app(ReportService::class)->sales(['from' => $date, 'to' => $date]);
        $this->assertSame(100_000, $report['totals']['collected_amount']);
        $this->assertSame(40_000, $report['totals']['collected_by_tender']['pos']);
        $this->assertSame(50_000, $report['totals']['collected_by_tender']['cash']);
        $this->assertSame(10_000, $report['totals']['collected_by_tender']['unclassified']);
        $this->assertArrayNotHasKey('online', $report['totals']['collected_by_tender']);
    }
}
