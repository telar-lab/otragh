<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Order\OrderService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class CustomerReceiptTest extends ApiTestCase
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

    private function recordReceipt(User $admin, Customer $customer, array $payload)
    {
        return $this->actingAs($admin)->postJson(
            '/api/v1/admin/customers/'.$customer->id.'/receipts',
            $payload,
        );
    }

    public function test_full_receipt_allocates_to_deferred_invoice_and_creates_paid_ledger_row(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $response = $this->recordReceipt($admin, $customer, [
            'amount' => 500_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
            'idempotency_key' => (string) Str::uuid(),
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.receipt.amount', 500_000)
            ->assertJsonPath('data.receipt.allocations.0.order_id', $order->id)
            ->assertJsonPath('data.financial_summary.paid_amount', 500_000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => 'manual_receipt',
            'status' => 'paid',
            'amount' => 500_000,
        ]);
        $this->assertDatabaseCount('customer_receipts', 1);
    }

    public function test_partial_receipt_keeps_remaining_balance_and_second_receipt_settles_it(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $this->recordReceipt($admin, $customer, [
            'amount' => 200_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 200_000]],
        ])->assertCreated()
            ->assertJsonPath('data.financial_summary.outstanding_amount', 300_000)
            ->assertJsonPath('data.financial_summary.paid_amount', 200_000);

        $this->recordReceipt($admin, $customer, [
            'amount' => 300_000,
            'tender' => 'pos',
            'allocations' => [['order_id' => $order->id, 'amount' => 300_000]],
        ])->assertCreated()
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0)
            ->assertJsonPath('data.financial_summary.paid_amount', 500_000);
    }

    public function test_allocation_above_remaining_balance_is_rejected(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer, 100_000);

        $this->recordReceipt($admin, $customer, [
            'amount' => 150_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 150_000]],
        ])->assertStatus(422);

        $this->assertDatabaseCount('customer_receipts', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_repeated_idempotency_key_records_one_receipt(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);
        $key = (string) Str::uuid();
        $payload = [
            'amount' => 500_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
            'idempotency_key' => $key,
        ];

        $this->recordReceipt($admin, $customer, $payload)->assertCreated();
        $this->recordReceipt($admin, $customer, $payload)->assertCreated()
            ->assertJsonPath('data.receipt.idempotency_key', $key);

        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseCount('customer_receipt_allocations', 1);
        $this->assertDatabaseCount('payments', 1);
    }

    public function test_receipt_cannot_allocate_to_another_customers_invoice(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $other = Customer::factory()->create();
        $foreignOrder = $this->deferredOrder($other);

        $this->recordReceipt($admin, $customer, [
            'amount' => 500_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $foreignOrder->id, 'amount' => 500_000]],
        ])->assertStatus(422);

        $this->assertDatabaseCount('customer_receipts', 0);
    }

    public function test_deferred_invoice_counts_as_outstanding_not_legacy_unknown(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $this->deferredOrder($customer, 400_000);

        $response = $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id);

        $response->assertOk()
            ->assertJsonPath('data.financial_summary.outstanding_amount', 400_000)
            ->assertJsonPath('data.financial_summary.legacy_pos_unreconciled_amount', 0);
    }

    public function test_pos_order_can_be_created_as_a_deferred_invoice(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 120_000]);

        $order = app(OrderService::class)->createPosOrder([
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'settlement_terms' => 'deferred',
        ], $admin);

        $this->assertSame('deferred', $order->settlement_terms);
        $this->assertSame(0, $order->paidAmount());
        $this->assertSame(120_000, $order->remainingAmount());
    }

    public function test_receipts_are_listed_with_running_totals(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $this->recordReceipt($admin, $customer, [
            'amount' => 100_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 100_000]],
        ]);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/receipts')
            ->assertOk()
            ->assertJsonPath('data.receipts.0.amount', 100_000)
            ->assertJsonPath('data.allocated_total', 100_000)
            ->assertJsonPath('data.unallocated_credit', 0);
    }
}
