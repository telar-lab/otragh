<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Http\Resources\OrderResource;
use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\MenuItemOption;
use App\Models\MenuItemOptionValue;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\User;
use App\Support\BusinessDate;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class AdminOrderManagementTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_pos_order_rejects_deleted_customer_without_creating_an_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $customerId = $customer->id;
        $customer->delete();
        $item = MenuItem::factory()->create(['price' => 80_000]);

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-deleted-customer-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customerId,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['customer_id']);
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_pos_order_rejects_deleted_menu_item_without_creating_an_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 80_000]);
        $itemId = $item->id;
        $item->delete();

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-deleted-item-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $itemId, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.menu_item_id']);
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_pos_order_rejects_archived_customer_without_creating_an_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $customer->forceFill(['archived_at' => now('UTC')])->save();
        $item = MenuItem::factory()->create(['price' => 80_000]);

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-archived-customer-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['customer_id']);
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_pos_order_rejects_archived_menu_item_without_creating_an_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['is_available' => false]);
        $item->forceFill(['archived_at' => now('UTC')])->save();

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-archived-item-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertNotFound();
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_pos_order_rejects_deleted_option_value_without_creating_an_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 80_000]);
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'سس',
            'key' => 'sauce',
            'selection_type' => 'single',
            'is_required' => true,
            'min_selections' => 1,
            'max_selections' => 1,
            'sort_order' => 0,
            'version' => 1,
        ]);
        $value = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'تند',
            'price_delta' => 10_000,
            'is_default' => true,
            'is_available' => true,
            'sort_order' => 0,
        ]);
        $valueId = $value->id;
        $value->delete();

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-deleted-option-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [[
                    'menu_item_id' => $item->id,
                    'quantity' => 1,
                    'options' => [['value_id' => $valueId]],
                ]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options.0.value_id']);
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_pos_order_replays_prefixed_idempotency_key_without_duplicate_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create(['price' => 80000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $key = 'pos-'.Str::uuid();
        $headers = [
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $key,
        ];
        $payload = [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
            'discount' => 0,
            'payment_method' => 'cash',
        ];

        $first = $this->withHeaders($headers)->postJson('/api/v1/admin/orders', $payload);
        $first->assertCreated();

        $replay = $this->withHeaders($headers)->postJson('/api/v1/admin/orders', $payload);
        $replay->assertCreated();
        $this->assertSame($first->json(), $replay->json());

        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('idempotency_keys', 1);
        $order = Order::query()->firstOrFail();
        $this->assertSame(PaymentStatus::Paid, $order->effectivePaymentStatus());
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'cash',
            'status' => PaymentStatus::Paid->value,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'request_state' => 'manual_settled',
        ]);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());

        $this->assertSame(
            2,
            (int) DailyInventory::query()->where('menu_item_id', $item->id)
                ->whereDate('business_date', BusinessDate::today())
                ->value('sold_quantity'),
            'Replaying a POS idempotency key must not consume inventory twice.',
        );

        $changedPayload = [...$payload, 'discount' => 1000];
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/orders', $changedPayload)
            ->assertStatus(409);

        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('idempotency_keys', 1);
    }

    public function test_pos_card_reader_order_creates_one_paid_manual_tender_record(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 42000]);

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-card-reader-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'pos',
            ]);

        $response->assertCreated();
        $order = Order::query()->findOrFail($response->json('data.order.id'));

        $this->assertSame(PaymentStatus::Paid, $order->effectivePaymentStatus());
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'pos',
            'status' => PaymentStatus::Paid->value,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'request_state' => 'manual_settled',
        ]);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_pos_order_preserves_validated_item_option_snapshots_and_price_delta(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'سس',
            'key' => 'sauce',
            'selection_type' => 'multiple',
            'is_required' => true,
            'min_selections' => 1,
            'max_selections' => 2,
            'sort_order' => 0,
            'version' => 1,
        ]);
        $value = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'تند',
            'price_delta' => 20_000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 0,
        ]);
        $secondValue = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'دودی',
            'price_delta' => 15_000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 1,
        ]);

        $response = $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-option-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [[
                    'menu_item_id' => $item->id,
                    'quantity' => 1,
                    'options' => [['value_id' => $value->id], ['value_id' => $secondValue->id]],
                ]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.order.total_amount', 135_000)
            ->assertJsonPath('data.order.items.0.options.0.option_id', $option->id)
            ->assertJsonPath('data.order.items.0.options.0.value_id', $value->id)
            ->assertJsonPath('data.order.items.0.options.0.price_delta', 20_000)
            ->assertJsonCount(2, 'data.order.items.0.options');

        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $this->assertDatabaseHas('order_item_options', [
            'order_item_id' => $order->items()->firstOrFail()->id,
            'menu_item_option_id' => $option->id,
            'menu_item_option_value_id' => $value->id,
            'price_delta' => 20_000,
        ]);
    }

    public function test_pos_order_rejects_missing_required_item_options(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 100_000]);
        $ordersBefore = Order::query()->count();
        MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'سس',
            'key' => 'sauce',
            'selection_type' => 'single',
            'is_required' => true,
            'min_selections' => 1,
            'max_selections' => 1,
            'sort_order' => 0,
            'version' => 1,
        ]);

        $this->actingAs($admin)
            ->withHeaders([...$this->sessionHeaders(), 'Idempotency-Key' => 'pos-required-option-'.Str::uuid()])
            ->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
                'discount' => 0,
                'payment_method' => 'cash',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options']);

        $this->assertSame($ordersBefore, Order::query()->count());
    }

    public function test_admin_order_identity_snapshot_includes_customer_codes_across_create_list_update_and_detail(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create([
            'customer_code' => '7001',
            'membership_code' => '8001',
        ]);
        $item = MenuItem::factory()->create(['price' => 10000]);

        $this->actingAs($admin);
        $created = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => 'identity-'.Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'cash',
        ]);

        $created->assertCreated()
            ->assertJsonPath('data.order.customer.customer_code', '7001')
            ->assertJsonPath('data.order.customer.membership_code', '8001');

        $orderId = (int) $created->json('data.order.id');
        $version = (int) $created->json('data.order.version');

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders')
            ->assertOk()
            ->assertJsonPath('data.0.customer.customer_code', '7001')
            ->assertJsonPath('data.0.customer.membership_code', '8001');

        $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.customer.customer_code', '7001')
            ->assertJsonPath('data.customer.membership_code', '8001');

        $this->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/orders/{$orderId}", [
                'version' => $version,
                'reason' => 'identity snapshot regression test',
                'notes' => 'identity snapshot regression test',
            ])
            ->assertOk()
            ->assertJsonPath('data.order.customer.customer_code', '7001')
            ->assertJsonPath('data.order.customer.membership_code', '8001');
    }

    public function test_public_order_resource_does_not_expose_admin_customer_identity_codes(): void
    {
        $customer = Customer::factory()->claimed()->create([
            'customer_code' => '7001',
            'membership_code' => '8001',
        ]);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 1000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 1000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $data = (new OrderResource($order->load('customer')))->resolve();

        $this->assertSame($customer->id, $data['customer']['id']);
        $this->assertArrayNotHasKey('customer_code', $data['customer']);
        $this->assertArrayNotHasKey('membership_code', $data['customer']);
    }

    public function test_admin_can_list_and_show_orders(): void
    {
        $admin = User::factory()->admin()->create();
        [$posOrder] = $this->createPosOrder($admin);

        $this->actingAs($admin);

        $list = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/orders');
        $list->assertOk()
            ->assertJsonPath('meta.orders_count', 1)
            ->assertJsonPath('data.0.order_number', $posOrder->order_number);

        $show = $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/orders/{$posOrder->id}");
        $show->assertOk()->assertJsonPath('data.id', $posOrder->id);
    }

    public function test_customer_cannot_access_admin_order_endpoints(): void
    {
        // Avoid prior admin HTTP here: Sanctum session cookies then make
        // actingAs(customer) resolve as unauthenticated (401 instead of 403).
        $orderCustomer = Customer::factory()->claimed()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $orderCustomer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 1000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 1000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs(User::factory()->customer()->create());

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders')
            ->assertForbidden();

        $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}")
            ->assertForbidden();
    }

    public function test_admin_can_transition_order_through_lifecycle(): void
    {
        $admin = User::factory()->admin()->create();
        [$order] = $this->createPosOrder($admin, status: 'pending');

        $this->actingAs($admin);

        $confirm = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/transitions", [
            'to_status' => 'confirmed',
        ]);
        $confirm->assertOk()->assertJsonPath('data.order.status', 'confirmed');

        $complete = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/transitions", [
            'to_status' => 'completed',
        ]);
        $complete->assertOk()->assertJsonPath('data.order.status', 'completed');

        $invalid = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/transitions", [
            'to_status' => 'confirmed',
        ]);
        $invalid->assertStatus(422);
    }

    public function test_admin_void_reverses_inventory_from_confirmed_order(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2, opening: 5);

        $this->actingAs($admin);

        $void = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/void", [
            'reason' => 'duplicate order',
            'refund_method' => 'cash',
        ]);
        $void->assertOk()->assertJsonPath('data.order.status', 'voided');

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertEquals(0, $inventory->sold_quantity);

        $again = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/void", [
            'reason' => 'second attempt',
        ]);
        $again->assertStatus(422);
    }

    public function test_admin_can_view_invoice(): void
    {
        $admin = User::factory()->admin()->create();
        [$order] = $this->createPosOrder($admin);

        $this->actingAs($admin);

        $invoice = $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/orders/{$order->id}/invoice");
        $invoice->assertOk()->assertJsonPath('data.order_number', $order->order_number);
    }

    public function test_admin_can_edit_confirmed_order_items_with_reason(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2);

        $this->actingAs($admin);

        $edit = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->version,
            'reason' => 'اصلاح تعداد اقلام',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $edit->assertOk()
            ->assertJsonPath('data.order.version', $order->version + 1)
            ->assertJsonPath('data.order.items.0.quantity', 1);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'order.admin_updated',
            'resource_type' => 'order',
            'resource_id' => (string) $order->id,
        ]);

        $history = $this->withHeaders($this->sessionHeaders())->getJson(
            '/api/v1/admin/audit-logs?resource_type=order&resource_id='.$order->id.'&action=order.admin_updated'
        );
        $history->assertOk();
        $this->assertGreaterThanOrEqual(1, count($history->json('data')));
    }

    public function test_admin_can_edit_invoice_with_english_and_mixed_reasons_and_persist_exact_audit_text(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2);
        $this->actingAs($admin);

        foreach ([
            ['reason' => 'Corrected item quantity after customer confirmation', 'quantity' => 1],
            ['reason' => 'اصلاح quantity after بررسی سفارش', 'quantity' => 2],
        ] as $case) {
            $current = $order->fresh();

            $edit = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
                'version' => $current->version,
                'reason' => $case['reason'],
                'items' => [['menu_item_id' => $item->id, 'quantity' => $case['quantity']]],
            ]);

            $edit->assertOk();

            $this->assertTrue(OrderStatusHistory::query()
                ->where('order_id', $order->id)
                ->where('reason', $case['reason'])
                ->exists());

            $audit = AuditLog::query()
                ->where('action', 'order.admin_updated')
                ->where('resource_id', (string) $order->id)
                ->latest('id')
                ->firstOrFail();

            $this->assertSame($case['reason'], $audit->after['reason']);
        }

        $this->assertSame(2.0, (float) $order->fresh()->items()->firstOrFail()->quantity);
    }

    public function test_admin_edit_reason_enforces_unicode_character_boundaries_and_rejects_whitespace(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2);
        $this->actingAs($admin);

        $short = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->fresh()->version,
            'reason' => 'abc',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $short->assertOk();

        $maximum = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->fresh()->version,
            'reason' => str_repeat('x', 500),
            'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
        ]);
        $maximum->assertOk();

        $tooLong = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->fresh()->version,
            'reason' => str_repeat('x', 501),
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $tooLong->assertUnprocessable()->assertJsonValidationErrors(['reason']);

        $blank = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->fresh()->version,
            'reason' => '   ',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
        ]);
        $blank->assertUnprocessable()->assertJsonValidationErrors(['reason']);
    }

    public function test_admin_edit_returns_conflict_for_stale_invoice_version(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2);
        $order->forceFill(['version' => $order->version + 1])->save();

        $this->actingAs($admin);
        $edit = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => 1,
            'reason' => 'Correcting a stale invoice edit',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);

        $edit->assertStatus(409);
        $this->assertSame(2, $order->fresh()->version);
        $this->assertSame(2.0, (float) $order->fresh()->items()->firstOrFail()->quantity);
    }

    public function test_admin_cannot_edit_pending_order_after_it_has_been_paid(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2);

        Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => 'card_to_card',
            'status' => PaymentStatus::Paid,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'authority' => null,
            'ref_id' => 'MANUAL-SETTLEMENT-1',
            'request_state' => 'manual_settled',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/orders/'.$order->id, [
                'version' => $order->version,
                'reason' => 'تلاش برای تغییر فاکتور تسویه‌شده',
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            ])->assertUnprocessable();

        $this->assertSame($order->total_amount, $order->fresh()->total_amount);
    }

    public function test_admin_can_correct_snappfood_source_on_paid_invoice_without_rewriting_payment_ledger(): void
    {
        $admin = User::factory()->admin()->create();
        [$order] = $this->createPosOrder($admin);
        $order->forceFill(['payment_method' => PaymentMethod::Pos])->save();
        Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => 'pos',
            'status' => PaymentStatus::Paid,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'authority' => null,
            'ref_id' => 'MANUAL-POS-SOURCE-CORRECTION',
            'request_state' => 'manual_settled',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);
        $order->refresh();
        $paymentBefore = $order->payments()->firstOrFail();

        $this->actingAs($admin);

        $response = $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/admin/orders/'.$order->id, [
            'version' => $order->version,
            'reason' => 'اصلاح منبع سفارش به اسنپ‌فود',
            'is_snappfood' => true,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.order.is_snappfood', true)
            ->assertJsonPath('data.order.payment_method', $order->payment_method->value);

        $fresh = $order->fresh();
        $this->assertTrue($fresh->is_snappfood);
        $this->assertSame($order->payment_method, $fresh->payment_method);
        $this->assertSame($order->subtotal, $fresh->subtotal);
        $this->assertSame($order->discount_amount, $fresh->discount_amount);
        $this->assertSame($order->delivery_fee, $fresh->delivery_fee);
        $this->assertSame($order->total_amount, $fresh->total_amount);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());

        $this->assertDatabaseHas('payments', [
            'id' => $paymentBefore->id,
            'order_id' => $order->id,
            'provider' => $paymentBefore->provider,
            'status' => PaymentStatus::Paid->value,
            'amount' => $paymentBefore->amount,
            'ref_id' => $paymentBefore->ref_id,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'order.admin_updated',
            'resource_type' => 'order',
            'resource_id' => (string) $order->id,
        ]);
    }

    public function test_admin_can_edit_completed_unpaid_order_b1(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2);
        $order->forceFill(['status' => OrderStatus::Completed])->save();

        $this->actingAs($admin);

        $edit = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->fresh()->version,
            'reason' => 'اصلاح فاکتور تکمیل‌شده پرداخت‌نشده',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $edit->assertOk()
            ->assertJsonPath('data.order.status', 'completed')
            ->assertJsonPath('data.order.order_number', $order->order_number)
            ->assertJsonPath('data.order.items.0.quantity', 1);
    }

    public function test_admin_cannot_edit_completed_paid_order_c1(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 1);
        $order->forceFill(['status' => OrderStatus::Completed])->save();
        Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => 'zarinpal',
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'status' => PaymentStatus::Paid,
            'authority' => 'A'.Str::upper(Str::random(10)),
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs($admin);

        $edit = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/orders/{$order->id}", [
            'version' => $order->fresh()->version,
            'reason' => 'تلاش برای ویرایش فاکتور پرداخت‌شده',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
        ]);
        $edit->assertUnprocessable()->assertJsonValidationErrors(['order']);
    }

    /**
     * @return array{0: Order, 1: MenuItem}
     */
    private function createPosOrder(User $admin, string $status = 'confirmed', int $quantity = 1, int $opening = 10): array
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create(['price' => 80000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => $opening,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => 'pos-'.Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => $quantity]],
            'discount' => 0,
            'payment_method' => 'online',
        ]);
        $response->assertCreated();

        $order = Order::query()->findOrFail($response->json('data.order.id'));
        if ($status === 'pending') {
            $order->forceFill(['status' => 'pending'])->save();
        }

        return [$order->fresh(), $item];
    }
}
