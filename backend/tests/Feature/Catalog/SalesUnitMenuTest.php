<?php

namespace Tests\Feature\Catalog;

use App\Enums\SalesUnit;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\BusinessDate;
use App\Support\Quantity;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class SalesUnitMenuTest extends ApiTestCase
{
    public function test_admin_can_create_kg_item_via_sales_unit_alias(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MenuCategory::factory()->create();
        $this->actingAs($admin);

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/menu/items', [
            'name' => 'مرغ بریان کیلویی',
            'category_id' => $category->id,
            'price' => 400000,
            'sales_unit' => 'kg',
            'daily_stock' => 12.5,
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.unit', 'kg')
            ->assertJsonPath('data.available_quantity', 12.5)
            ->assertJsonMissingPath('data.sales_unit');

        $this->assertSame(SalesUnit::Kilogram, MenuItem::query()->findOrFail($create->json('data.id'))->unit);
    }

    public function test_portion_item_rejects_decimal_daily_stock(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MenuCategory::factory()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/menu/items', [
            'name' => 'ساندویچ',
            'category_id' => $category->id,
            'price' => 80000,
            'unit' => 'portion',
            'daily_stock' => 1.5,
        ])->assertStatus(422);
    }

    public function test_kg_checkout_quote_accepts_fractional_quantity(): void
    {
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);

        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->tracksStock()->create([
            'price' => 100000,
            'unit' => SalesUnit::Kilogram,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 2.5,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($user);
        $quote = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 0.75]],
            'order_type' => 'immediate',
        ]);
        $quote->assertOk()
            ->assertJsonPath('data.subtotal', 75000)
            ->assertJsonPath('data.lines.0.quantity', 0.75)
            ->assertJsonPath('data.lines.0.unit', 'kg');

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 0.0004]],
            'order_type' => 'immediate',
        ])->assertStatus(422);

        $portion = MenuItem::factory()->tracksStock()->create([
            'price' => 50000,
            'unit' => SalesUnit::Portion,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $portion->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);
        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $portion->id, 'quantity' => 0.5]],
            'order_type' => 'immediate',
        ])->assertStatus(422);
    }

    public function test_admin_pos_accepts_fractional_kg_quantity(): void
    {
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);

        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create([
            'price' => 100000,
            'unit' => SalesUnit::Kilogram,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 2.5,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $pos = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 0.25]],
            'discount' => 0,
            'payment_method' => 'cash',
        ]);
        $pos->assertCreated()
            ->assertJsonPath('data.order.items.0.quantity', 0.25)
            ->assertJsonPath('data.order.items.0.unit', 'kg')
            ->assertJsonPath('data.invoice.items.0.quantity', 0.25)
            ->assertJsonPath('data.invoice.items.0.unit', 'kg')
            ->assertJsonPath('data.order.subtotal', 25000);

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertTrue(Quantity::eq($inventory->sold_quantity, 0.25));
        $this->assertTrue(Quantity::eq($inventory->availableQuantity(), 2.25));
    }

    public function test_multiple_kg_pos_orders_deduct_weight_not_item_counts(): void
    {
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);

        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create([
            'price' => 100000,
            'unit' => SalesUnit::Kilogram,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $quantities = [5, 2.4, 1.7];
        $subtotals = [500000, 240000, 170000];

        foreach ($quantities as $index => $quantity) {
            $pos = $this->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => (string) Str::uuid(),
            ])->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => $quantity]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

            $pos->assertCreated()
                ->assertJsonPath('data.order.items.0.unit', 'kg')
                ->assertJsonPath('data.order.items.0.quantity', $quantity)
                ->assertJsonPath('data.invoice.items.0.unit', 'kg')
                ->assertJsonPath('data.invoice.items.0.quantity', $quantity)
                ->assertJsonPath('data.order.subtotal', $subtotals[$index]);
        }

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertTrue(Quantity::eq($inventory->sold_quantity, 9.1));
        $this->assertTrue(Quantity::eq($inventory->availableQuantity(), 0.9));

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 0.25]],
            'discount' => 0,
            'payment_method' => 'cash',
        ])->assertCreated();

        $inventory->refresh();
        $this->assertTrue(Quantity::eq($inventory->availableQuantity(), 0.65));

        $portion = MenuItem::factory()->tracksStock()->create([
            'price' => 50000,
            'unit' => SalesUnit::Portion,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $portion->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $portion->id, 'quantity' => 0.25]],
            'discount' => 0,
            'payment_method' => 'cash',
        ])->assertStatus(422);
    }

    public function test_pos_accepts_exact_kg_weights_that_are_not_250g_steps(): void
    {
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);

        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create([
            'price' => 100000,
            'unit' => SalesUnit::Kilogram,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 20,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $cases = [
            ['quantity' => 0.001, 'subtotal' => 100],
            ['quantity' => 0.075, 'subtotal' => 7500],
            ['quantity' => 0.250, 'subtotal' => 25000],
            ['quantity' => 1.125, 'subtotal' => 112500],
            ['quantity' => 2.400, 'subtotal' => 240000],
            ['quantity' => 3.800, 'subtotal' => 380000],
        ];

        foreach ($cases as $case) {
            $pos = $this->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => (string) Str::uuid(),
            ])->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => $case['quantity']]],
                'discount' => 0,
                'payment_method' => 'cash',
            ]);

            $pos->assertCreated()
                ->assertJsonPath('data.order.items.0.unit', 'kg')
                ->assertJsonPath('data.order.items.0.quantity', $case['quantity'])
                ->assertJsonPath('data.invoice.items.0.quantity', $case['quantity'])
                ->assertJsonPath('data.order.subtotal', $case['subtotal']);
        }
    }

    public function test_pos_rejects_invalid_kg_quantities_and_oversell(): void
    {
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);

        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create([
            'price' => 100000,
            'unit' => SalesUnit::Kilogram,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 1,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $headers = [...$this->sessionHeaders(), 'Idempotency-Key' => (string) Str::uuid()];

        foreach ([0, -0.25, 0.0004] as $invalid) {
            $this->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => (string) Str::uuid(),
            ])->postJson('/api/v1/admin/orders', [
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => $invalid]],
                'discount' => 0,
                'payment_method' => 'cash',
            ])->assertStatus(422);
        }

        $this->withHeaders($headers)->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1.125]],
            'discount' => 0,
            'payment_method' => 'cash',
        ])->assertStatus(409);
    }
}
