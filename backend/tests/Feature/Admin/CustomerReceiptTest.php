<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Order\OrderService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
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

    public function test_one_receipt_can_be_allocated_across_multiple_customer_invoices(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $first = $this->deferredOrder($customer, 300_000);
        $second = $this->deferredOrder($customer, 200_000);

        $this->recordReceipt($admin, $customer, [
            'amount' => 400_000,
            'tender' => 'pos',
            'allocations' => [
                ['order_id' => $first->id, 'amount' => 250_000],
                ['order_id' => $second->id, 'amount' => 150_000],
            ],
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated()
            ->assertJsonPath('data.receipt.amount', 400_000)
            ->assertJsonCount(2, 'data.receipt.allocations')
            ->assertJsonPath('data.financial_summary.paid_amount', 400_000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 100_000);

        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseCount('customer_receipt_allocations', 2);
        $this->assertDatabaseCount('payments', 2);
        $this->assertDatabaseHas('payments', ['order_id' => $first->id, 'amount' => 250_000, 'provider' => 'manual_receipt']);
        $this->assertDatabaseHas('payments', ['order_id' => $second->id, 'amount' => 150_000, 'provider' => 'manual_receipt']);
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

    public function test_same_customer_cannot_reuse_receipt_idempotency_key_with_a_different_payload(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer, 1_000_000);
        $key = (string) Str::uuid();
        $original = [
            'amount' => 500_000,
            'tender' => 'cash',
            'reference' => 'terminal-001',
            'note' => 'first receipt attempt',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
            'idempotency_key' => $key,
        ];

        $this->recordReceipt($admin, $customer, $original)->assertCreated();

        $mutations = [
            'amount' => 600_000,
            'tender' => 'pos',
            'reference' => 'terminal-002',
            'note' => 'changed receipt note',
            'allocations' => [['order_id' => $order->id, 'amount' => 400_000]],
        ];

        foreach ($mutations as $field => $value) {
            $changed = [...$original, $field => $value];
            $this->recordReceipt($admin, $customer, $changed)
                ->assertUnprocessable()
                ->assertJsonValidationErrors('idempotency_key');
        }

        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseCount('customer_receipt_allocations', 1);
        $this->assertDatabaseCount('payments', 1);
        $this->assertSame(500_000, $order->fresh()->paidAmount());
    }

    public function test_legacy_receipt_without_fingerprint_replays_only_matching_persisted_payload(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer, 700_000);
        $key = (string) Str::uuid();
        $payload = [
            'amount' => 300_000,
            'tender' => 'cash',
            'reference' => 'legacy-terminal-001',
            'note' => 'legacy retry',
            'allocations' => [['order_id' => $order->id, 'amount' => 300_000]],
            'idempotency_key' => $key,
        ];

        $first = $this->recordReceipt($admin, $customer, $payload)->assertCreated();
        $receiptId = (int) $first->json('data.receipt.id');
        CustomerReceipt::query()->whereKey($receiptId)->update(['request_fingerprint' => null]);

        $this->recordReceipt($admin, $customer, $payload)
            ->assertCreated()
            ->assertJsonPath('data.created', false);

        $this->recordReceipt($admin, $customer, [
            ...$payload,
            'note' => 'different legacy retry',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('idempotency_key');

        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseCount('customer_receipt_allocations', 1);
        $this->assertDatabaseCount('payments', 1);
    }

    public function test_same_receipt_idempotency_key_accepts_reordered_equivalent_allocations(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $firstOrder = $this->deferredOrder($customer, 400_000);
        $secondOrder = $this->deferredOrder($customer, 600_000);
        $key = (string) Str::uuid();
        $payload = [
            'amount' => 1_000_000,
            'tender' => 'cash',
            'allocations' => [
                ['order_id' => $firstOrder->id, 'amount' => 400_000],
                ['order_id' => $secondOrder->id, 'amount' => 600_000],
            ],
            'idempotency_key' => $key,
        ];

        $this->recordReceipt($admin, $customer, $payload)->assertCreated();
        $this->recordReceipt($admin, $customer, [
            ...$payload,
            'allocations' => array_reverse($payload['allocations']),
        ])->assertCreated()
            ->assertJsonPath('data.created', false);

        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseCount('customer_receipt_allocations', 2);
        $this->assertDatabaseCount('payments', 2);
    }

    public function test_idempotency_key_cannot_be_reused_for_another_customer(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $otherCustomer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);
        $otherOrder = $this->deferredOrder($otherCustomer);
        $key = (string) Str::uuid();

        $this->recordReceipt($admin, $customer, [
            'amount' => 500_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
            'idempotency_key' => $key,
        ])->assertCreated();

        $this->recordReceipt($admin, $otherCustomer, [
            'amount' => 500_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $otherOrder->id, 'amount' => 500_000]],
            'idempotency_key' => $key,
        ])->assertStatus(422);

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

    public function test_reversal_restores_outstanding_and_keeps_the_ledger_row_as_reversed(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);

        $receiptId = (int) $this->recordReceipt($admin, $customer, [
            'amount' => 500_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
        ])->json('data.receipt.id');

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts/'.$receiptId.'/reverse', [
                'reason' => 'واریز اشتباه تکراری',
            ])
            ->assertOk()
            ->assertJsonPath('data.reversed', true)
            ->assertJsonPath('data.receipt.reversed', true)
            ->assertJsonPath('data.receipt.reversal_reason', 'واریز اشتباه تکراری')
            ->assertJsonPath('data.financial_summary.paid_amount', 0)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 500_000);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/receipts')
            ->assertOk()
            ->assertJsonPath('data.allocated_total', 0)
            ->assertJsonPath('data.unallocated_credit', 0);

        $this->assertDatabaseHas('customer_receipts', [
            'id' => $receiptId,
            'reversal_reason' => 'واریز اشتباه تکراری',
        ]);
        $this->assertNotNull(
            CustomerReceipt::query()->findOrFail($receiptId)->reversed_at,
        );
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'manual_receipt',
            'status' => 'reversed',
            'amount' => 500_000,
        ]);
        $this->assertDatabaseHas('customer_receipt_allocations', [
            'receipt_id' => $receiptId,
            'order_id' => $order->id,
        ]);
    }

    public function test_reversal_is_idempotent_and_requires_a_reason(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer);
        $receiptId = (int) $this->recordReceipt($admin, $customer, [
            'amount' => 100_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 100_000]],
        ])->json('data.receipt.id');

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts/'.$receiptId.'/reverse', [])
            ->assertStatus(422);

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts/'.$receiptId.'/reverse', ['reason' => 'اصلاح اشتباه'])
            ->assertOk()
            ->assertJsonPath('data.reversed', true);

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts/'.$receiptId.'/reverse', ['reason' => 'تکرار'])
            ->assertOk()
            ->assertJsonPath('data.reversed', false)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 500_000);

        $this->assertDatabaseCount('payments', 1);
    }

    public function test_receipt_of_another_customer_cannot_be_reversed_through_wrong_customer(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $other = Customer::factory()->create();
        $order = $this->deferredOrder($customer);
        $receiptId = (int) $this->recordReceipt($admin, $customer, [
            'amount' => 100_000,
            'tender' => 'cash',
            'allocations' => [['order_id' => $order->id, 'amount' => 100_000]],
        ])->json('data.receipt.id');

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$other->id.'/receipts/'.$receiptId.'/reverse', ['reason' => 'تلاش غیرمجاز'])
            ->assertNotFound();

        $this->assertDatabaseHas('payments', ['order_id' => $order->id, 'status' => 'paid']);
    }

    public function test_debt_aging_uses_invoice_age_buckets(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $recent = $this->deferredOrder($customer, 200_000);
        $old = $this->deferredOrder($customer, 300_000);
        $old->forceFill(['created_at' => now('UTC')->subDays(45)])->save();

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id)
            ->assertOk()
            ->assertJsonPath('data.financial_summary.aging.age_0_30', 200_000)
            ->assertJsonPath('data.financial_summary.aging.age_31_60', 300_000)
            ->assertJsonPath('data.financial_summary.aging.age_61_90', 0)
            ->assertJsonPath('data.financial_summary.aging.over_90', 0);
    }

    public function test_legacy_preview_is_read_only_and_lists_only_unreconciled_pos_tenders(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $legacy = Order::query()->create([
            'order_number' => 'POS-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'settlement_terms' => 'immediate',
            'subtotal' => 150_000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 150_000,
            'delivery_address_snapshot' => ['label' => 'POS'],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
        $legacyOnline = Order::query()->create([
            'order_number' => 'POS-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Online,
            'settlement_terms' => 'immediate',
            'subtotal' => 250_000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 250_000,
            'delivery_address_snapshot' => ['label' => 'POS'],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos-online'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
        $this->deferredOrder($customer, 400_000);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/legacy-unreconciled')
            ->assertOk()
            ->assertJsonPath('data.read_only', true)
            ->assertJsonPath('data.totals.count', 2)
            ->assertJsonPath('data.totals.amount', 400_000)
            ->assertJsonPath('data.items.0.order_id', $legacy->id)
            ->assertJsonPath('data.items.0.bucket', 'legacy_pos_unreconciled')
            ->assertJsonPath('data.items.1.order_id', $legacyOnline->id)
            ->assertJsonPath('data.items.1.bucket', 'legacy_online_unreconciled');

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_legacy_pos_online_without_payment_ledger_is_unknown_not_confirmed_debt(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'POS-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Online,
            'settlement_terms' => 'immediate',
            'subtotal' => 275_000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 275_000,
            'delivery_address_snapshot' => ['label' => 'POS'],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'legacy-online'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $order->load(['payments', 'salesChannel']);
        $this->assertTrue($order->hasUnreconciledLegacyOnlineTender());
        $this->assertTrue($order->hasUnreconciledLegacyTender());
        $this->assertNull($order->remainingAmount());

        $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id)
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'unknown')
            ->assertJsonPath('data.payment_reconciliation_required', true)
            ->assertJsonPath('data.remaining_amount', null);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id)
            ->assertOk()
            ->assertJsonPath('data.financial_summary.paid_amount', 0)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0)
            ->assertJsonPath('data.financial_summary.legacy_pos_unreconciled_amount', 0)
            ->assertJsonPath('data.financial_summary.legacy_online_unreconciled_amount', 275_000)
            ->assertJsonPath('data.financial_summary.legacy_unreconciled_amount', 275_000);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/legacy-unreconciled')
            ->assertOk()
            ->assertJsonPath('data.items.0.order_id', $order->id)
            ->assertJsonPath('data.items.0.bucket', 'legacy_online_unreconciled')
            ->assertJsonPath('data.totals.amount', 275_000);

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_pos_deferred_order_with_initial_payment_records_receipt_and_remaining_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 120_000]);

        $order = app(OrderService::class)->createPosOrder([
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'pos',
            'settlement_terms' => 'deferred',
            'initial_payment' => 50_000,
        ], $admin);

        $this->assertSame('deferred', $order->settlement_terms);
        $this->assertSame(50_000, $order->paidAmount());
        $this->assertSame(70_000, $order->remainingAmount());
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'manual_receipt',
            'status' => 'paid',
            'amount' => 50_000,
        ]);
        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseHas('customer_receipt_allocations', [
            'order_id' => $order->id,
            'amount' => 50_000,
        ]);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/customers/'.$customer->id)
            ->assertOk()
            ->assertJsonPath('data.financial_summary.order_value', 120_000)
            ->assertJsonPath('data.financial_summary.paid_amount', 50_000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 70_000)
            ->assertJsonPath('data.financial_summary.legacy_pos_unreconciled_amount', 0);
    }

    public function test_pos_deferred_initial_payment_can_settle_the_whole_invoice(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 90_000]);

        $order = app(OrderService::class)->createPosOrder([
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'settlement_terms' => 'deferred',
            'initial_payment' => 90_000,
        ], $admin);

        $this->assertSame(90_000, $order->paidAmount());
        $this->assertSame(0, $order->remainingAmount());
    }

    public function test_pos_deferred_initial_payment_above_invoice_total_is_rejected(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);

        try {
            app(OrderService::class)->createPosOrder([
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'payment_method' => 'pos',
                'settlement_terms' => 'deferred',
                'initial_payment' => 150_000,
            ], $admin);
            $this->fail('Expected validation exception for initial payment above total.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('initial_payment', $exception->errors());
        }

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('customer_receipts', 0);
    }

    public function test_initial_payment_on_immediate_pos_order_is_rejected(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);

        try {
            app(OrderService::class)->createPosOrder([
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'payment_method' => 'cash',
                'settlement_terms' => 'immediate',
                'initial_payment' => 50_000,
            ], $admin);
            $this->fail('Expected validation exception for initial payment on immediate invoice.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('initial_payment', $exception->errors());
        }

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_reversing_initial_payment_receipt_restores_full_deferred_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 200_000]);

        $order = app(OrderService::class)->createPosOrder([
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'pos',
            'settlement_terms' => 'deferred',
            'initial_payment' => 80_000,
        ], $admin);

        $receiptId = (int) CustomerReceipt::query()->where('customer_id', $customer->id)->value('id');

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts/'.$receiptId.'/reverse', [
                'reason' => 'اصلاح دریافت اولیه',
            ])
            ->assertOk()
            ->assertJsonPath('data.reversed', true)
            ->assertJsonPath('data.financial_summary.paid_amount', 0)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 200_000);

        $order->refresh()->load('payments');
        $this->assertSame(0, $order->paidAmount());
        $this->assertSame(200_000, $order->remainingAmount());
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'status' => 'reversed',
            'amount' => 80_000,
        ]);
    }

    public function test_api_rejects_initial_payment_for_immediate_invoice(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);

        $this->actingAs($admin)->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'settlement_terms' => 'immediate',
            'initial_payment' => 50_000,
        ], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['initial_payment']);

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_api_creates_deferred_invoice_with_initial_payment(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->create(['price' => 300_000]);

        $this->actingAs($admin)->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'pos',
            'settlement_terms' => 'deferred',
            'initial_payment' => 100_000,
        ], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertCreated()
            ->assertJsonPath('data.order.settlement_terms', 'deferred')
            ->assertJsonPath('data.order.paid_amount', 100_000)
            ->assertJsonPath('data.order.remaining_amount', 200_000);

        $this->assertDatabaseCount('customer_receipts', 1);
        $this->assertDatabaseHas('payments', [
            'provider' => 'manual_receipt',
            'status' => 'paid',
            'amount' => 100_000,
        ]);
    }
}
