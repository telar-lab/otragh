<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class CustomerStatementTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
    }

    private function deferredOrder(Customer $customer, int $total = 500_000, ?string $createdAt = null): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        $order = Order::query()->create([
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

        if ($createdAt !== null) {
            $order->forceFill(['created_at' => $createdAt])->save();
        }

        return $order;
    }

    private function legacyImmediateOrder(Customer $customer, int $total = 150_000): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        return Order::query()->create([
            'order_number' => 'POS-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'settlement_terms' => 'immediate',
            'subtotal' => $total,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $total,
            'delivery_address_snapshot' => ['label' => 'POS'],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'legacy'),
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

    public function test_statement_reconciles_invoices_receipts_refunds_and_customer_credit(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer, 500_000, '2026-12-20 10:00:00');

        $this->recordReceipt($admin, $customer, [
            'amount' => 400_000,
            'tender' => 'cash',
            'reference' => 'RCPT-REF-1',
            'received_at' => '2026-12-21T08:00:00Z',
            'allocations' => [['order_id' => $order->id, 'amount' => 300_000]],
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated();

        $this->actingAs($admin)->postJson('/api/v1/admin/orders/'.$order->id.'/refunds', [
            'amount' => 100_000,
            'tender' => 'cash',
            'reason' => 'اعلام کسری سفارش',
            'reference' => 'RF-1',
            'refunded_at' => '2026-12-22T09:00:00Z',
            'idempotency_key' => (string) Str::uuid(),
        ])->assertCreated();

        $response = $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement',
        );

        $response->assertOk()
            ->assertJsonPath('data.currency', 'IRT')
            ->assertJsonPath('data.read_only', true)
            ->assertJsonPath('data.opening_balance', 0)
            ->assertJsonPath('data.debit_total', 600_000)
            ->assertJsonPath('data.credit_total', 400_000)
            ->assertJsonPath('data.closing_balance', 200_000)
            ->assertJsonPath('data.summary.order_value', 500_000)
            ->assertJsonPath('data.summary.paid_amount', 300_000)
            ->assertJsonPath('data.summary.outstanding_amount', 200_000)
            ->assertJsonPath('data.summary.customer_credit', 100_000)
            ->assertJsonPath('data.summary.refunded_amount', 100_000)
            ->assertJsonPath('data.summary.net_balance', 200_000)
            ->assertJsonPath('data.events.0.type', 'invoice')
            ->assertJsonPath('data.events.0.debit', 500_000)
            ->assertJsonPath('data.events.0.balance_after', 500_000)
            ->assertJsonPath('data.events.1.type', 'receipt')
            ->assertJsonPath('data.events.1.credit', 400_000)
            ->assertJsonPath('data.events.1.balance_after', 100_000)
            ->assertJsonPath('data.events.2.type', 'refund')
            ->assertJsonPath('data.events.2.debit', 100_000)
            ->assertJsonPath('data.events.2.balance_after', 200_000)
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 50);

        // The receipt allocation payment row is represented by the receipt event only.
        $this->assertSame(['invoice', 'receipt', 'refund'], array_column($response->json('data.events'), 'type'));
    }

    public function test_statement_date_filter_uses_tehran_day_boundaries_and_opening_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        // 2026-12-20 20:00 UTC is 23:30 on 2026-12-20 in Tehran.
        $previousDay = $this->deferredOrder($customer, 100_000, '2026-12-20 20:00:00');
        // 2026-12-20 20:45 UTC is 00:15 on 2026-12-21 in Tehran.
        $newDay = $this->deferredOrder($customer, 200_000, '2026-12-20 20:45:00');

        $response = $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?from=2026-12-21&to=2026-12-21',
        );

        $response->assertOk()
            ->assertJsonPath('data.opening_balance', 100_000)
            ->assertJsonPath('data.debit_total', 200_000)
            ->assertJsonPath('data.closing_balance', 300_000)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.events.0.document_id', $newDay->id)
            ->assertJsonPath('data.events.0.balance_after', 300_000);

        $this->assertSame([$newDay->id], array_column($response->json('data.events'), 'document_id'));
        $this->assertNotSame($previousDay->id, $response->json('data.events.0.document_id'));
        $this->assertSame('2026-12-20T20:45:00+00:00', $response->json('data.events.0.occurred_at'));
    }

    public function test_statement_keeps_legacy_unreconciled_tenders_outside_the_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $active = $this->deferredOrder($customer, 400_000);
        $legacy = $this->legacyImmediateOrder($customer, 150_000);

        $response = $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement',
        );

        $response->assertOk()
            ->assertJsonPath('data.debit_total', 400_000)
            ->assertJsonPath('data.closing_balance', 400_000)
            ->assertJsonPath('data.summary.legacy_unreconciled_amount', 150_000)
            ->assertJsonPath('data.summary.legacy_pos_unreconciled_amount', 150_000)
            ->assertJsonPath('data.summary.legacy_online_unreconciled_amount', 0)
            ->assertJsonPath('data.summary.net_balance', 400_000)
            ->assertJsonPath('data.legacy_unreconciled.read_only', true)
            ->assertJsonPath('data.legacy_unreconciled.totals.amount', 150_000)
            ->assertJsonPath('data.legacy_unreconciled.items.0.order_id', $legacy->id)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.events.0.document_id', $active->id);
    }

    public function test_statement_filters_by_event_type_document_and_paginates_with_running_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $first = $this->deferredOrder($customer, 100_000, '2026-12-20 10:00:00');
        $second = $this->deferredOrder($customer, 200_000, '2026-12-20 11:00:00');

        $this->recordReceipt($admin, $customer, [
            'amount' => 50_000,
            'tender' => 'pos',
            'reference' => 'RECEIPT-DOC-9',
            'received_at' => '2026-12-20T12:00:00Z',
            'allocations' => [['order_id' => $first->id, 'amount' => 50_000]],
        ])->assertCreated();

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?event_type=invoice',
        )->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.events.0.type', 'invoice')
            ->assertJsonPath('data.events.0.balance_after', 100_000)
            ->assertJsonPath('data.events.1.type', 'invoice')
            ->assertJsonPath('data.events.1.balance_after', 300_000)
            ->assertJsonPath('data.debit_total', 300_000)
            ->assertJsonPath('data.credit_total', 50_000)
            ->assertJsonPath('data.closing_balance', 250_000);

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?document='.$second->order_number,
        )->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.events.0.document_id', $second->id)
            ->assertJsonPath('data.events.0.balance_after', 300_000)
            ->assertJsonPath('data.debit_total', 300_000)
            ->assertJsonPath('data.credit_total', 50_000)
            ->assertJsonPath('data.closing_balance', 250_000);

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?document=RECEIPT-DOC-9',
        )->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.events.0.type', 'receipt');

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?per_page=1&page=2',
        )->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 3)
            ->assertJsonPath('meta.per_page', 1)
            ->assertJsonCount(1, 'data.events')
            ->assertJsonPath('data.events.0.type', 'invoice')
            ->assertJsonPath('data.events.0.document_id', $second->id)
            // Running balance is calculated over the whole range, not only the page.
            ->assertJsonPath('data.events.0.balance_after', 300_000)
            ->assertJsonPath('data.closing_balance', 250_000);
    }

    public function test_reversed_receipt_adds_a_reversal_debit_and_restores_the_outstanding_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $order = $this->deferredOrder($customer, 500_000, '2026-12-20 10:00:00');

        $receiptId = (int) $this->recordReceipt($admin, $customer, [
            'amount' => 500_000,
            'tender' => 'cash',
            'received_at' => '2026-12-21T08:00:00Z',
            'allocations' => [['order_id' => $order->id, 'amount' => 500_000]],
        ])->json('data.receipt.id');

        $this->actingAs($admin)
            ->postJson('/api/v1/admin/customers/'.$customer->id.'/receipts/'.$receiptId.'/reverse', [
                'reason' => 'واریز تکراری',
            ])
            ->assertOk();

        $response = $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement',
        );

        $response->assertOk()
            ->assertJsonPath('data.debit_total', 1_000_000)
            ->assertJsonPath('data.credit_total', 500_000)
            ->assertJsonPath('data.closing_balance', 500_000)
            ->assertJsonPath('data.summary.paid_amount', 0)
            ->assertJsonPath('data.summary.outstanding_amount', 500_000)
            ->assertJsonPath('data.summary.receipts_reversed_amount', 500_000)
            ->assertJsonPath('meta.total', 3);

        $types = array_column($response->json('data.events'), 'type');
        $this->assertSame(['invoice', 'receipt', 'receipt_reversal'], $types);

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?event_type=receipt_reversal',
        )->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.events.0.debit', 500_000);
    }

    public function test_statement_validates_range_and_requires_admin_access(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?from=2026-12-22&to=2026-12-21',
        )->assertUnprocessable()
            ->assertJsonValidationErrors('to');

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?event_type=unknown',
        )->assertUnprocessable()
            ->assertJsonValidationErrors('event_type');

        $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement?per_page=101',
        )->assertUnprocessable()
            ->assertJsonValidationErrors('per_page');

        $this->actingAs(User::factory()->customer()->create())->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement',
        )->assertForbidden();
    }

    public function test_statement_is_scoped_to_the_requested_customer(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $other = Customer::factory()->create();
        $this->deferredOrder($customer, 100_000);
        $otherOrder = $this->deferredOrder($other, 900_000);

        $response = $this->actingAs($admin)->getJson(
            '/api/v1/admin/customers/'.$customer->id.'/statement',
        );

        $response->assertOk()
            ->assertJsonPath('data.debit_total', 100_000)
            ->assertJsonPath('meta.total', 1);

        $this->assertNotSame($otherOrder->id, $response->json('data.events.0.document_id'));
    }
}
