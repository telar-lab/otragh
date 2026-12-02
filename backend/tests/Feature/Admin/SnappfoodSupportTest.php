<?php

namespace Tests\Feature\Admin;

use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\SalesChannel;
use App\Models\User;
use App\Support\BusinessDate;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class SnappfoodSupportTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_admin_can_store_and_update_customer_source(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Snapp Customer',
            'phone' => '09121230001',
            'customer_source' => 'snappfood',
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.customer_source', 'snappfood');

        $customerId = (int) $create->json('data.id');
        $version = (int) $create->json('data.version');

        $this->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/customers/{$customerId}", [
                'version' => $version,
                'customer_source' => 'direct',
            ])
            ->assertOk()
            ->assertJsonPath('data.customer_source', 'direct');

        $this->assertDatabaseHas('customers', [
            'id' => $customerId,
            'customer_source' => 'direct',
        ]);
    }

    public function test_customer_source_database_default_is_direct(): void
    {
        $customer = Customer::factory()->create();

        $this->assertSame('direct', $customer->fresh()->customer_source);
    }

    public function test_customer_source_defaults_to_direct_and_rejects_null_or_unknown_values(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $created = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Default Source',
            'phone' => '09121230002',
        ]);
        $created->assertCreated()
            ->assertJsonPath('data.customer_source', 'direct');

        $customerId = (int) $created->json('data.id');
        $version = (int) $created->json('data.version');

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Null Source',
            'phone' => '09121230003',
            'customer_source' => null,
        ])->assertUnprocessable()->assertJsonValidationErrors('customer_source');

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Invalid Source',
            'phone' => '09121230004',
            'customer_source' => 'unknown',
        ])->assertUnprocessable()->assertJsonValidationErrors('customer_source');

        $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => $version,
            'customer_source' => null,
        ])->assertUnprocessable()->assertJsonValidationErrors('customer_source');

        $this->assertDatabaseHas('customers', [
            'id' => $customerId,
            'customer_source' => 'direct',
        ]);
    }

    public function test_customer_source_is_not_exposed_by_customer_profile_or_order_apis(): void
    {
        $customer = Customer::factory()->claimed()->create([
            'customer_source' => 'snappfood',
            'notes' => 'internal note',
        ]);

        $this->actingAs(User::query()->findOrFail($customer->user_id))
            ->getJson('/api/v1/customer/profile')
            ->assertOk()
            ->assertJsonMissingPath('data.customer_source')
            ->assertJsonMissingPath('data.notes');
    }

    public function test_internal_customer_and_snappfood_classification_do_not_leak_to_customer_profile_or_order_list(): void
    {
        $customer = Customer::factory()->claimed()->create(['customer_source' => 'snappfood']);
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();

        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'is_snappfood' => true,
            'subtotal' => 120000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 120000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $user = User::query()->findOrFail($customer->user_id);
        $this->actingAs($user);

        $this->getJson('/api/v1/customer/profile')
            ->assertOk()
            ->assertJsonMissingPath('data.customer_source');

        $this->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonMissingPath('data.0.is_snappfood')
            ->assertJsonMissingPath('data.0.customer_source');

        $this->getJson('/api/v1/orders/'.$order->id)
            ->assertOk()
            ->assertJsonMissingPath('data.is_snappfood')
            ->assertJsonMissingPath('data.customer_source');
    }

    public function test_admin_can_create_a_snappfood_card_to_card_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create(['customer_source' => 'snappfood']);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 120000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);

        $idempotencyKey = (string) Str::uuid();
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $idempotencyKey,
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.order.payment_method', 'card_to_card')
            ->assertJsonPath('data.order.is_snappfood', true)
            ->assertJsonPath('data.invoice.payment_method', 'card_to_card');

        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $this->assertSame(PaymentMethod::CardToCard, $order->payment_method);
        $this->assertTrue($order->is_snappfood);
        $this->assertSame('pending', $order->effectivePaymentStatus()->value);
        $response->assertJsonPath('data.order.payment_status', 'unknown')
            ->assertJsonPath('data.order.payment_reconciliation_required', true);
        $this->assertDatabaseMissing('payments', ['order_id' => $order->id]);
        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());

        $replay = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $idempotencyKey,
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
        ]);
        $replay->assertCreated()->assertJsonPath('data.order.id', $order->id);
        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());

        $today = now('Asia/Tehran')->toDateString();
        $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/reports/sales?from={$today}&to={$today}&payment_method=card_to_card")
            ->assertOk()
            ->assertJsonPath('data.totals.orders_count', 1)
            ->assertJsonPath('data.totals.total_amount', 120000)
            ->assertJsonPath('data.totals.paid_amount', 0)
            ->assertJsonPath('data.totals.paid_by_method.card_to_card', 0);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.payments.paid_amount', 0)
            ->assertJsonPath('data.payments.by_method.card_to_card', 0);
    }

    public function test_snappfood_and_card_to_card_must_agree_on_create(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $item = MenuItem::factory()->tracksStock()->create(['price' => 10000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'card_to_card',
            'is_snappfood' => false,
        ])->assertStatus(422)->assertJsonValidationErrors('is_snappfood');

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'is_snappfood' => true,
        ])->assertStatus(422)->assertJsonValidationErrors('payment_method');
    }

    public function test_reselecting_card_to_card_during_an_invoice_edit_does_not_settle_it(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/orders/{$order->id}", [
                'version' => 1,
                'reason' => 'ویرایش بدون تأیید مستقل دریافت وجه',
                'payment_method' => 'card_to_card',
                'is_snappfood' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.order.payment_status', 'unknown')
            ->assertJsonPath('data.order.payment_reconciliation_required', true);

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    /** Regression: tender selection is not proof of receipt; only the separate confirmation action may settle. */
    public function test_admin_can_confirm_snappfood_pos_card_to_card_with_exact_amount(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin);
        $key = (string) Str::uuid();
        $confirm = fn () => $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $key,
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'تأیید مستقل دریافت وجه کارت‌به‌کارت',
            'reference' => 'TEST-REF-001',
        ]);

        $confirm()->assertOk()
            ->assertJsonPath('data.order.payment_status', 'paid')
            ->assertJsonPath('data.order.paid_amount', 50000)
            ->assertJsonPath('data.order.remaining_amount', 0);

        $confirm()->assertOk()
            ->assertJsonPath('data.order.payment_status', 'paid');

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $key,
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'payload متفاوت با همان کلید',
            'reference' => 'TEST-REF-001',
        ])->assertStatus(409);

        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'card_to_card',
            'status' => 'paid',
            'amount' => 50000,
            'currency' => 'IRT',
            'request_state' => 'manual_settled',
        ]);

        $this->assertDatabaseHas('payment_attempts', [
            'payment_id' => Payment::query()->where('order_id', $order->id)->value('id'),
            'attempt_type' => 'reconcile',
            'provider_ref' => 'TEST-REF-001',
            'success' => true,
        ]);
        $attempt = PaymentAttempt::query()->where('payment_id', Payment::query()->where('order_id', $order->id)->value('id'))->firstOrFail();
        $this->assertSame($admin->id, $attempt->meta['actor_user_id']);
        $this->assertSame('تأیید مستقل دریافت وجه کارت‌به‌کارت', $attempt->meta['reason']);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'payment.pos_card_to_card_confirmed',
            'actor_user_id' => $admin->id,
            'resource_type' => 'payment',
        ]);

        // A fresh idempotency key is not a second confirmation: the locked order
        // already has a paid ledger entry and must reject duplicate settlement.
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'تلاش تکراری با کلید جدید',
        ])->assertUnprocessable();
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_card_to_card_confirmation_is_forbidden_to_customer_accounts(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $user = User::query()->findOrFail($customer->user_id);
        $this->actingAs($user)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'تلاش کاربر غیرمجاز',
        ])->assertForbidden();

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_cancelled_snappfood_pos_order_cannot_be_confirmed(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'cancelled',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'تلاش برای تسویه سفارش لغوشده',
        ])->assertUnprocessable()->assertJsonValidationErrors('order');

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_confirmation_rejects_non_snappfood_or_non_pos_orders(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $pos = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $storefront = SalesChannel::query()->where('code', 'storefront')->firstOrFail();

        foreach ([
            ['channel' => $pos, 'is_snappfood' => false],
            ['channel' => $storefront, 'is_snappfood' => true],
        ] as $case) {
            $order = Order::query()->create([
                'order_number' => 'T-'.Str::upper(Str::random(8)),
                'customer_id' => $customer->id,
                'sales_channel_id' => $case['channel']->id,
                'status' => 'confirmed',
                'order_type' => 'immediate',
                'payment_method' => 'card_to_card',
                'is_snappfood' => $case['is_snappfood'],
                'subtotal' => 50000,
                'discount_amount' => 0,
                'tax_amount' => 0,
                'delivery_fee' => 0,
                'total_amount' => 50000,
                'delivery_address_snapshot' => [],
                'accepted_terms_version' => 0,
                'accepted_terms_hash' => hash('sha256', 'pos'),
                'accepted_terms_at' => now('UTC'),
                'version' => 1,
            ]);

            $this->actingAs($admin)->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => (string) Str::uuid(),
            ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
                'amount' => 50000,
                'reason' => 'تلاش برای تسویه سفارش خارج از دامنه',
            ])->assertUnprocessable()->assertJsonValidationErrors('order');

            $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
        }
    }

    public function test_snappfood_pos_card_to_card_confirmation_rejects_amount_mismatch(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
                'amount' => 50000,
                'reason' => 'درخواست بدون کلید',
            ])->assertUnprocessable()->assertJsonValidationErrors('Idempotency-Key');

        $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 49999,
            'reason' => 'مبلغ نامنطبق',
        ])->assertUnprocessable();

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_confirmation_rejects_blank_reason_and_payment_card_number_reference(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => '   ',
        ])->assertUnprocessable()->assertJsonValidationErrors('reason');

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'واریز در حساب کسب‌وکار بررسی شد',
            'reference' => '4111 1111 1111 1111',
        ])->assertUnprocessable()->assertJsonValidationErrors('reference');

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_customer_notes_are_limited_to_500_characters_on_create_and_update(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Too Long Notes',
            'phone' => '09121234568',
            'notes' => str_repeat('x', 501),
        ])->assertUnprocessable()->assertJsonValidationErrors('notes');

        $created = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Notes Boundary',
            'phone' => '09121234567',
            'notes' => str_repeat('x', 500),
        ]);

        $created->assertCreated()
            ->assertJsonPath('data.notes', str_repeat('x', 500));

        $customerId = (int) $created->json('data.id');
        $version = (int) $created->json('data.version');

        $this->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/customers/{$customerId}", [
                'version' => $version,
                'notes' => str_repeat('x', 501),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('notes');
    }

    public function test_customer_order_detail_does_not_expose_internal_snappfood_classification(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();

        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 120000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 120000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs(User::query()->findOrFail($customer->user_id))
            ->getJson("/api/v1/orders/{$order->id}")
            ->assertOk()
            ->assertJsonMissingPath('data.is_snappfood');
    }

    public function test_legacy_snappfood_card_to_card_order_stays_unknown_until_explicit_bank_transfer_confirmation(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $item = MenuItem::factory()->create(['price' => 50000]);

        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => 'confirmed',
            'order_type' => 'immediate',
            'payment_method' => 'card_to_card',
            'is_snappfood' => true,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 50000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
        $order->items()->create([
            'menu_item_id' => $item->id,
            'name' => $item->name,
            'unit' => 'portion',
            'unit_price' => 50000,
            'quantity' => 1,
            'line_subtotal' => 50000,
            'tax_amount' => 0,
            'discount_amount' => 0,
            'sort_order' => 0,
        ]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'unknown')
            ->assertJsonPath('data.payment_reconciliation_required', true)
            ->assertJsonPath('data.paid_amount', 0)
            ->assertJsonPath('data.remaining_amount', null);

        $this->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/orders/{$order->id}", [
                'version' => 1,
                'reason' => 'اصلاح توضیحات سفارش قدیمی',
                'notes' => 'legacy order reviewed, settlement not yet confirmed',
            ])
            ->assertOk()
            ->assertJsonPath('data.order.payment_status', 'unknown')
            ->assertJsonPath('data.order.payment_reconciliation_required', true);

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());

        // Re-selecting the same tender through invoice editing is not proof of receipt.
        $this->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/orders/{$order->id}", [
                'version' => 2,
                'reason' => 'ثبت توضیحات بررسی فاکتور قدیمی؛ بدون تأیید وصول وجه',
                'payment_method' => 'card_to_card',
                'is_snappfood' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.order.payment_status', 'unknown')
            ->assertJsonPath('data.order.payment_reconciliation_required', true)
            ->assertJsonPath('data.order.paid_amount', 0)
            ->assertJsonPath('data.order.remaining_amount', null);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/card-to-card/confirm", [
            'amount' => 50000,
            'reason' => 'وصول واریز با مبلغ فاکتور در گردش حساب کسب‌وکار مشاهده و تطبیق شد.',
            'reference' => 'TEST-LEGACY-REF-001',
        ])
            ->assertOk()
            ->assertJsonPath('data.order.payment_status', 'paid')
            ->assertJsonPath('data.order.payment_reconciliation_required', false)
            ->assertJsonPath('data.order.paid_amount', 50000)
            ->assertJsonPath('data.order.remaining_amount', 0);

        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'card_to_card',
            'status' => 'paid',
            'amount' => 50000,
            'request_state' => 'manual_settled',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'payment.pos_card_to_card_confirmed',
            'actor_user_id' => $admin->id,
            'resource_type' => 'payment',
        ]);
        $this->assertDatabaseHas('payment_attempts', [
            'payment_id' => Payment::query()->where('order_id', $order->id)->value('id'),
            'attempt_type' => 'reconcile',
            'provider_ref' => 'TEST-LEGACY-REF-001',
            'success' => true,
        ]);
    }
}
