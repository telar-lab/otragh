<?php

namespace Tests\Feature\Api\V1;

use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\MenuItem;
use App\Models\MenuItemOption;
use App\Models\MenuItemOptionValue;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class AdminOrdersApiTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
    }

    public function test_admin_orders_list_includes_items_and_uses_id_as_stable_tie_breaker(): void
    {
        $first = $this->createCustomerOrder('cash', 42000);
        $second = $this->createCustomerOrder('online', 51000);
        $timestamp = '2026-12-01 10:00:00';

        DB::table('orders')->whereIn('id', [$first->id, $second->id])->update([
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $response = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/orders?per_page=10');

        $response->assertOk()
            ->assertJsonPath('data.0.id', $second->id)
            ->assertJsonPath('data.0.items.0.name', $second->items()->value('name'))
            ->assertJsonPath('data.1.id', $first->id)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.last_page', 1);
    }

    public function test_admin_orders_date_filters_use_inclusive_tehran_calendar_day_boundaries(): void
    {
        $previousTehranDay = $this->createCustomerOrder('cash', 42000);
        $targetTehranDay = $this->createCustomerOrder('cash', 51000);

        DB::table('orders')->where('id', $previousTehranDay->id)->update([
            'created_at' => '2026-12-01 20:15:00',
        ]);
        DB::table('orders')->where('id', $targetTehranDay->id)->update([
            'created_at' => '2026-12-01 20:45:00',
        ]);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $response = $this->withHeaders($this->sessionHeaders())->getJson(
            '/api/v1/admin/orders?from=2026-12-02&to=2026-12-02',
        );

        $response->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $targetTehranDay->id);
    }

    public function test_admin_orders_summary_excludes_cancelled_and_voided_amounts_and_groups_by_payment_method(): void
    {
        $this->createCustomerOrder('cash', 42000);
        $this->createCustomerOrder('online', 51000);
        $cancelled = $this->createCustomerOrder('cash', 23000);
        $voided = $this->createCustomerOrder('online', 17000);

        $cancelled->forceFill(['status' => OrderStatus::Cancelled])->save();
        $voided->forceFill(['status' => OrderStatus::Voided])->save();

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $response = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/orders/summary');

        $response->assertOk()
            ->assertJsonPath('data.count', 4)
            ->assertJsonPath('data.total_amount', 93000)
            ->assertJsonPath('data.totals_by_payment_method.cash', 42000)
            ->assertJsonPath('data.totals_by_payment_method.online', 51000);
    }

    public function test_admin_orders_list_includes_items_for_a_filtered_customer(): void
    {
        $order = $this->createCustomerOrder('cash', 12000);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders?customer_id='.$order->customer_id)
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.items.0.name', $order->items->first()->name)
            ->assertJsonPath('data.0.items.0.options', []);
    }

    public function test_admin_orders_summary_uses_the_same_customer_filter_and_ignores_unknown_parameters(): void
    {
        $matching = $this->createCustomerOrder('cash', 18000);
        $this->createCustomerOrder('online', 29000);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/summary?customer_id='.$matching->customer_id.'&unknown_filter=ignored')
            ->assertOk()
            ->assertJsonPath('data.count', 1)
            ->assertJsonPath('data.total_amount', 18000)
            ->assertJsonPath('data.totals_by_payment_method.cash', 18000);
    }

    public function test_admin_orders_reject_invalid_calendar_dates_and_per_page_over_limit(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $headers = $this->sessionHeaders();

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/orders?from=not-a-date')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['from']);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/orders?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);
    }

    public function test_admin_order_detail_response_shape_remains_stable(): void
    {
        $order = $this->createCustomerOrder('cash', 42000);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $response = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id);

        $response->assertOk()->assertJsonStructure([
            'data' => [
                'id',
                'order_number',
                'customer_id',
                'customer' => ['id', 'name', 'phone'],
                'sales_channel' => ['id', 'code', 'name'],
                'status',
                'order_type',
                'payment_method',
                'payment_status',
                'paid_amount',
                'remaining_amount',
                'payment_reconciliation_required',
                'can_retry_payment',
                'invoice_editable',
                'subtotal',
                'discount_amount',
                'tax_amount',
                'delivery_fee',
                'total_amount',
                'coupon_code',
                'delivery_address',
                'delivery_date',
                'delivery_slot_id',
                'delivery_type',
                'packaging_type',
                'packaging_fee',
                'notes',
                'accepted_terms_version',
                'feedback_rating',
                'feedback_comment',
                'feedback_at',
                'cancelled_at',
                'cancel_reason',
                'voided_at',
                'void_reason',
                'refund_method',
                'estimated_ready_at',
                'version',
                'created_at',
                'updated_at',
                'items' => [[
                    'id',
                    'menu_item_id',
                    'name',
                    'unit',
                    'unit_price',
                    'quantity',
                    'line_subtotal',
                    'options',
                ]],
                'status_history' => [],
                'invoice_sms_status',
                'invoice_sms_sent_at',
                'invoice_sms_count',
                'is_snappfood',
            ],
        ]);
    }

    public function test_admin_order_cursor_pagination_is_stable_when_new_orders_arrive_between_pages(): void
    {
        $oldest = $this->createCustomerOrder('cash', 12000);
        $middle = $this->createCustomerOrder('cash', 13000);
        $newest = $this->createCustomerOrder('cash', 14000);
        $timestamp = '2026-12-01 10:00:00';

        DB::table('orders')->whereIn('id', [$oldest->id, $middle->id, $newest->id])->update([
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $firstPage = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders?cursor_mode=1&per_page=2');

        $firstPage->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.snapshot_max_id', $newest->id)
            ->assertJsonPath('meta.has_more', true);
        $this->assertNotEmpty($firstPage->json('meta.next_cursor'));

        // A newly created order sorts ahead of the cursor. It must not shift
        // the remaining older records or cause a duplicate/missing page item.
        $insertedAfterPageOne = $this->createCustomerOrder('cash', 15000);
        DB::table('orders')->where('id', $insertedAfterPageOne->id)->update([
            'created_at' => '2026-12-02 10:00:00',
            'updated_at' => '2026-12-02 10:00:00',
        ]);

        $cursor = $firstPage->json('meta.next_cursor');
        $snapshotMaxId = $firstPage->json('meta.snapshot_max_id');
        $secondPage = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders?cursor_mode=1&per_page=2&cursor='.urlencode($cursor).'&snapshot_max_id='.$snapshotMaxId);

        $secondPage->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $oldest->id)
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.snapshot_max_id', $snapshotMaxId)
            ->assertJsonPath('meta.has_more', false)
            ->assertJsonPath('meta.next_cursor', null);
    }

    public function test_admin_pos_create_persists_delivery_and_packaging_snapshot_and_total(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create([
            'price' => 120000,
            'tracks_daily_stock' => false,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $headers = array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-fulfillment-'.Str::uuid(),
        ]);

        $response = $this->withHeaders($headers)->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 1,
            ]],
            'payment_method' => 'pos',
            'delivery_type' => 'delivery',
            'delivery_fee' => 25000,
            'packaging_type' => 'special',
            'packaging_fee' => 1, // Must be ignored; server settings are authoritative.
            'delivery_address' => [
                'label' => 'خانه',
                'recipient_name' => $customer->name,
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'ساری، خیابان نمونه',
                'postal_code' => '4810000000',
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.order.delivery_type', 'delivery')
            ->assertJsonPath('data.order.packaging_type', 'special')
            ->assertJsonPath('data.order.packaging_fee', 150000)
            ->assertJsonPath('data.order.delivery_address.address_line', 'ساری، خیابان نمونه')
            ->assertJsonPath('data.order.total_amount', 295000);

        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $this->assertSame('delivery', $order->delivery_type);
        $this->assertSame('special', $order->packaging_type);
        $this->assertSame(150000, $order->packaging_fee);
        $this->assertSame(295000, $order->total_amount);
        $this->assertSame('4810000000', $order->delivery_address_snapshot['postal_code']);
    }

    public function test_admin_pos_create_persists_server_priced_option_snapshot(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 120000, 'tracks_daily_stock' => false]);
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
            'price_delta' => 15000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 0,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $response = $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-options-'.Str::uuid(),
        ]))->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 1,
                'options' => [[
                    'value_id' => $value->id,
                    'price_delta' => 999999, // Client price must be ignored.
                ]],
            ]],
            'payment_method' => 'pos',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.order.items.0.unit_price', 135000)
            ->assertJsonPath('data.order.items.0.options.0.option_id', $option->id)
            ->assertJsonPath('data.order.items.0.options.0.value_id', $value->id)
            ->assertJsonPath('data.order.items.0.options.0.price_delta', 15000)
            ->assertJsonPath('data.order.total_amount', 135000);

        $order = Order::query()->findOrFail($response->json('data.order.id'));
        $this->assertSame(1, $order->items()->firstOrFail()->options()->count());
    }

    public function test_admin_pos_create_rolls_back_when_option_value_belongs_to_another_item(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['tracks_daily_stock' => false]);
        $otherItem = MenuItem::factory()->create(['tracks_daily_stock' => false]);
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $otherItem->id,
            'name' => 'اندازه',
            'key' => 'size',
            'selection_type' => 'single',
            'is_required' => true,
            'min_selections' => 1,
            'max_selections' => 1,
            'sort_order' => 0,
            'version' => 1,
        ]);
        $value = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'بزرگ',
            'price_delta' => 50000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 0,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-invalid-option-'.Str::uuid(),
        ]))->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 1,
                'options' => [['value_id' => $value->id]],
            ]],
            'payment_method' => 'pos',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options.0.value_id']);

        $this->assertSame(0, Order::query()->count());
    }

    public function test_admin_pos_create_rejects_missing_required_option_value(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['tracks_daily_stock' => false]);
        MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'اندازه',
            'key' => 'size',
            'selection_type' => 'single',
            'is_required' => true,
            'min_selections' => 1,
            'max_selections' => 1,
            'sort_order' => 0,
            'version' => 1,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-required-option-'.Str::uuid(),
        ]))->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'pos',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options']);

        $this->assertSame(0, Order::query()->count());
    }

    public function test_admin_pos_create_rejects_unavailable_option_value(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['tracks_daily_stock' => false]);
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
            'name' => 'ناموجود',
            'price_delta' => 0,
            'is_default' => false,
            'is_available' => false,
            'sort_order' => 0,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-unavailable-option-'.Str::uuid(),
        ]))->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 1,
                'options' => [['value_id' => $value->id]],
            ]],
            'payment_method' => 'pos',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options.0.value_id']);

        $this->assertSame(0, Order::query()->count());
    }

    public function test_admin_pos_create_rejects_selection_below_option_minimum(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['tracks_daily_stock' => false]);
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'افزودنی‌ها',
            'key' => 'extras',
            'selection_type' => 'multiple',
            'is_required' => true,
            'min_selections' => 2,
            'max_selections' => 3,
            'sort_order' => 0,
            'version' => 1,
        ]);
        $value = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'افزودنی اول',
            'price_delta' => 10000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 0,
        ]);
        MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'افزودنی دوم',
            'price_delta' => 15000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 1,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-option-minimum-'.Str::uuid(),
        ]))->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 1,
                'options' => [['value_id' => $value->id]],
            ]],
            'payment_method' => 'pos',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options']);

        $this->assertSame(0, Order::query()->count());
    }

    public function test_admin_pos_create_rejects_selection_above_option_maximum(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['tracks_daily_stock' => false]);
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'افزودنی‌ها',
            'key' => 'extras',
            'selection_type' => 'multiple',
            'is_required' => false,
            'min_selections' => 0,
            'max_selections' => 1,
            'sort_order' => 0,
            'version' => 1,
        ]);
        $first = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'افزودنی اول',
            'price_delta' => 10000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 0,
        ]);
        $second = MenuItemOptionValue::query()->create([
            'menu_item_option_id' => $option->id,
            'name' => 'افزودنی دوم',
            'price_delta' => 15000,
            'is_default' => false,
            'is_available' => true,
            'sort_order' => 1,
        ]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => 'pos-option-maximum-'.Str::uuid(),
        ]))->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 1,
                'options' => [
                    ['value_id' => $first->id],
                    ['value_id' => $second->id],
                ],
            ]],
            'payment_method' => 'pos',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.options.1.value_id']);

        $this->assertSame(0, Order::query()->count());
    }

    public function test_admin_order_detail_exposes_persisted_pos_fulfillment_snapshot(): void
    {
        $order = $this->createCustomerOrder('cash', 120000);
        $order->forceFill([
            'delivery_type' => 'delivery',
            'packaging_type' => 'special',
            'packaging_fee' => 50000,
            'delivery_fee' => 25000,
            'delivery_address_snapshot' => [
                'label' => 'خانه',
                'recipient_name' => $order->customer->name,
                'recipient_phone' => $order->customer->normalized_phone,
                'address_line' => 'ساری، خیابان نمونه',
            ],
        ])->save();

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id)
            ->assertOk()
            ->assertJsonPath('data.delivery_type', 'delivery')
            ->assertJsonPath('data.packaging_type', 'special')
            ->assertJsonPath('data.packaging_fee', 50000)
            ->assertJsonPath('data.delivery_address.address_line', 'ساری، خیابان نمونه');
    }

    private function createCustomerOrder(string $paymentMethod, int $itemPrice): Order
    {
        $customer = Customer::factory()->claimed()->create();
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();
        $item = MenuItem::factory()->create(['price' => $itemPrice]);

        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => 'immediate',
            'payment_method' => $paymentMethod,
            'subtotal' => $itemPrice,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $itemPrice,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'issue-27-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        OrderItem::query()->create([
            'order_id' => $order->id,
            'menu_item_id' => $item->id,
            'name' => $item->name,
            'unit' => $item->unit->value,
            'unit_price' => $itemPrice,
            'quantity' => '1.000',
            'line_subtotal' => $itemPrice,
            'tax_amount' => 0,
            'discount_amount' => 0,
            'sort_order' => 0,
        ]);

        return $order->load(['items.options']);
    }
}
