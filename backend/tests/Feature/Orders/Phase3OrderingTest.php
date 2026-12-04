<?php

namespace Tests\Feature\Orders;

use App\Enums\CouponRedemptionStatus;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\BusinessDate;
use App\Support\Quantity;
use Database\Seeders\CouponSeeder;
use Database\Seeders\LegalDocumentsSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class Phase3OrderingTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(LegalDocumentsSeeder::class);
        $this->seed(CouponSeeder::class);
    }

    public function test_quote_and_order_happy_path_with_coupon_decrements_inventory(): void
    {
        [$user, $item] = $this->customerWithStockedItem(opening: 5, price: 150000);
        $this->actingAs($user);

        $quote = $this->quote($item->id, 1, 'WELCOME_OTRAGH');
        $quote->assertOk()
            ->assertJsonPath('data.discount_amount', 25000)
            ->assertJsonPath('data.tax_amount', 0);

        $token = $quote->json('data.quote_token');
        $termsVersion = $quote->json('data.accepted_terms_version');
        $expectedTotal = $quote->json('data.total_amount');

        $order = $this->createOrder($token, $termsVersion);
        $order->assertCreated()
            ->assertJsonPath('data.order.total_amount', $expectedTotal)
            ->assertJsonPath('data.order.coupon_code', 'WELCOME_OTRAGH');

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertEquals(1, $inventory->sold_quantity);
        $this->assertTrue(Quantity::eq($inventory->availableQuantity(), 4));
    }

    public function test_storefront_order_creation_supports_all_customer_payment_methods_without_runtime_seeder(): void
    {
        [$user, $item] = $this->customerWithStockedItem(opening: 3, price: 120000);
        $this->actingAs($user);

        foreach (['online', 'pos', 'cash'] as $paymentMethod) {
            $quote = $this->quote($item->id, 1);
            $quote->assertOk();

            $payload = $quote->json('data');
            $response = $this->createOrder(
                $payload['quote_token'],
                (int) $payload['accepted_terms_version'],
                null,
                $paymentMethod,
            );

            $response->assertCreated()
                ->assertJsonPath('data.order.payment_method', $paymentMethod);

            $this->assertDatabaseHas('orders', ['payment_method' => $paymentMethod]);
        }

        $this->assertSame(3, Order::query()->count());
    }

    public function test_oversell_returns_conflict_and_keeps_sold_at_one(): void
    {
        [$user, $item] = $this->customerWithStockedItem(opening: 1, price: 120000);
        $this->actingAs($user);

        $firstQuote = $this->quote($item->id, 1)->json('data');
        $secondQuote = $this->quote($item->id, 1)->json('data');

        $first = $this->createOrder($firstQuote['quote_token'], $firstQuote['accepted_terms_version']);
        $first->assertCreated();

        $second = $this->createOrder($secondQuote['quote_token'], $secondQuote['accepted_terms_version']);
        $second->assertStatus(409);

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertEquals(1, $inventory->sold_quantity);
        $this->assertSame(1, Order::query()->count());
    }

    public function test_idempotent_order_replay_returns_same_order_number(): void
    {
        [$user, $item] = $this->customerWithStockedItem(opening: 3, price: 120000);
        $this->actingAs($user);

        $quote = $this->quote($item->id, 1)->json('data');
        $key = (string) Str::uuid();

        $first = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'], $key);
        $first->assertCreated();
        $orderNumber = $first->json('data.order.order_number');

        $replay = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'], $key);
        $replay->assertCreated()->assertJsonPath('data.order.order_number', $orderNumber);
        $this->assertSame(1, Order::query()->count());
    }

    public function test_cancel_reverses_inventory_and_releases_coupon(): void
    {
        [$user, $item] = $this->customerWithStockedItem(opening: 2, price: 150000);
        $this->actingAs($user);

        $quote = $this->quote($item->id, 1, 'WELCOME_OTRAGH')->json('data');
        $created = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version']);
        $created->assertCreated();
        $orderId = $created->json('data.order.id');

        $cancel = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/orders/{$orderId}/cancel", [
            'reason' => 'changed mind',
        ]);
        $cancel->assertOk()->assertJsonPath('data.order.status', 'cancelled');

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertEquals(0, $inventory->sold_quantity);

        $order = Order::query()->with('redemption')->findOrFail($orderId);
        $this->assertSame(CouponRedemptionStatus::Released, $order->redemption?->status);
    }

    public function test_customer_cannot_view_another_customers_order(): void
    {
        [$owner, $item] = $this->customerWithStockedItem(opening: 2, price: 120000);
        $this->actingAs($owner);
        $quote = $this->quote($item->id, 1)->json('data');
        $orderId = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'])
            ->json('data.order.id');

        $intruder = Customer::factory()->claimed()->create();
        $this->actingAs(User::query()->findOrFail($intruder->user_id));

        $this->getJson("/api/v1/orders/{$orderId}")->assertForbidden();
    }

    public function test_customer_payment_status_endpoint_returns_ledger_state_and_safe_retry_flag(): void
    {
        [$owner, $item] = $this->customerWithStockedItem(opening: 2, price: 120000);
        $this->actingAs($owner);
        $quote = $this->quote($item->id, 1)->json('data');
        $created = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'])
            ->json('data.order');
        $orderId = (int) $created['id'];
        $expectedTotal = (int) $created['total_amount'];

        Order::query()->whereKey($orderId)->update(['payment_method' => 'online']);

        $this->getJson("/api/v1/orders/{$orderId}/payment-status")
            ->assertOk()
            ->assertJsonPath('data.order_id', $orderId)
            ->assertJsonPath('data.payment_method', 'online')
            ->assertJsonPath('data.payment_status', 'pending')
            ->assertJsonPath('data.paid_amount', 0)
            ->assertJsonPath('data.remaining_amount', $expectedTotal)
            ->assertJsonPath('data.can_retry_payment', true);

        $this->getJson("/api/v1/orders/{$orderId}")
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'pending')
            ->assertJsonPath('data.paid_amount', 0)
            ->assertJsonPath('data.remaining_amount', $expectedTotal)
            ->assertJsonPath('data.can_retry_payment', true);
    }

    public function test_customer_payment_status_endpoint_never_offers_online_retry_for_card_to_card_invoice(): void
    {
        [$owner, $item] = $this->customerWithStockedItem(opening: 2, price: 120000);
        $this->actingAs($owner);
        $quote = $this->quote($item->id, 1)->json('data');
        $created = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'])
            ->json('data.order');
        $orderId = (int) $created['id'];

        Order::query()->whereKey($orderId)->update(['payment_method' => 'card_to_card']);

        $this->getJson("/api/v1/orders/{$orderId}/payment-status")
            ->assertOk()
            ->assertJsonPath('data.payment_method', 'card_to_card')
            ->assertJsonPath('data.can_retry_payment', false);
    }

    public function test_customer_cannot_read_another_customers_payment_status(): void
    {
        [$owner, $item] = $this->customerWithStockedItem(opening: 2, price: 120000);
        $this->actingAs($owner);
        $quote = $this->quote($item->id, 1)->json('data');
        $created = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'])
            ->json('data.order');

        $intruder = Customer::factory()->claimed()->create();
        $this->actingAs(User::query()->findOrFail($intruder->user_id));

        $this->getJson('/api/v1/orders/'.$created['id'].'/payment-status')->assertForbidden();
    }

    public function test_customer_can_filter_own_orders_by_order_number(): void
    {
        [$owner, $item] = $this->customerWithStockedItem(opening: 2, price: 120000);
        $this->actingAs($owner);
        $quote = $this->quote($item->id, 1)->json('data');
        $created = $this->createOrder($quote['quote_token'], $quote['accepted_terms_version'])->json('data.order');
        $orderNumber = $created['order_number'];

        $this->getJson('/api/v1/orders?order_number='.$orderNumber)
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $created['id'])
            ->assertJsonPath('data.0.order_number', $orderNumber);

        $intruder = Customer::factory()->claimed()->create();
        $this->actingAs(User::query()->findOrFail($intruder->user_id));
        $this->getJson('/api/v1/orders?order_number='.$orderNumber)
            ->assertOk()
            ->assertJsonPath('meta.total', 0)
            ->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/orders/'.$created['id'])->assertForbidden();
    }

    public function test_quote_uses_server_prices_not_client_prices(): void
    {
        [$user, $item] = $this->customerWithStockedItem(opening: 5, price: 200000);
        $this->actingAs($user);

        $quote = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/checkout/quote', [
            'items' => [[
                'menu_item_id' => $item->id,
                'quantity' => 2,
                'unit_price' => 1,
                'price' => 1,
            ]],
            'order_type' => 'immediate',
        ]);

        $quote->assertOk()
            ->assertJsonPath('data.subtotal', 400000)
            ->assertJsonPath('data.lines.0.unit_price', 200000);
    }

    public function test_admin_pos_order_creation(): void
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
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'cash',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.order.payment_method', 'cash')
            ->assertJsonPath('data.invoice.total_amount', 80000)
            ->assertJsonPath('data.order.order_number', '101');
    }

    /**
     * @return array{0: User, 1: MenuItem}
     */
    private function customerWithStockedItem(int $opening, int $price): array
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->tracksStock()->create(['price' => $price]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => $opening,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        return [$user, $item];
    }

    private function quote(int $menuItemId, int $quantity, ?string $coupon = null)
    {
        $payload = [
            'items' => [['menu_item_id' => $menuItemId, 'quantity' => $quantity]],
            'order_type' => 'immediate',
        ];
        if ($coupon !== null) {
            $payload['coupon_code'] = $coupon;
        }

        return $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/checkout/quote', $payload);
    }

    private function createOrder(string $quoteToken, int $termsVersion, ?string $idempotencyKey = null, string $paymentMethod = 'cash')
    {
        return $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $idempotencyKey ?? (string) Str::uuid(),
        ])->postJson('/api/v1/orders', [
            'quote_token' => $quoteToken,
            'payment_method' => $paymentMethod,
            'accepted_terms_version' => $termsVersion,
            'delivery_address' => [
                'recipient_name' => 'Test Customer',
                'recipient_phone' => '09120001111',
                'address_line' => 'Sari test address',
            ],
        ]);
    }
}
