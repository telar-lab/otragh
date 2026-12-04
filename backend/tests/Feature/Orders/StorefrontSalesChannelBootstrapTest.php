<?php

namespace Tests\Feature\Orders;

use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\BusinessDate;
use Database\Seeders\CouponSeeder;
use Database\Seeders\LegalDocumentsSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class StorefrontSalesChannelBootstrapTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        StoreSetting::factory()->create();
        $this->seed(LegalDocumentsSeeder::class);
        $this->seed(CouponSeeder::class);
    }

    public function test_storefront_channels_are_available_from_database_migrations_for_customer_checkout(): void
    {
        $this->assertDatabaseHas('sales_channels', [
            'code' => 'storefront',
            'name' => 'Storefront',
            'is_active' => true,
        ]);
        $this->assertDatabaseHas('sales_channels', [
            'code' => 'pos',
            'name' => 'POS',
            'is_active' => true,
        ]);

        [$user, $item] = $this->customerWithStockedItem(opening: 3, price: 120000);
        $this->actingAs($user);

        foreach (['online', 'pos', 'cash'] as $paymentMethod) {
            $quote = $this->quote($item->id);
            $quote->assertOk();

            $payload = $quote->json('data');
            $response = $this->createOrder(
                $payload['quote_token'],
                (int) $payload['accepted_terms_version'],
                $paymentMethod,
            );

            $response->assertCreated()
                ->assertJsonPath('data.order.payment_method', $paymentMethod);
        }

        $this->assertSame(3, Order::query()->count());
        $this->assertSame(
            3,
            Order::query()->where('sales_channel_id', SalesChannel::query()->where('code', 'storefront')->value('id'))->count(),
        );
    }

    public function test_sales_channel_bootstrap_migration_is_idempotent_and_preserves_existing_channel_state(): void
    {
        $storefront = SalesChannel::query()->where('code', 'storefront')->firstOrFail();
        $storefront->update([
            'name' => 'Owner-defined storefront label',
            'is_active' => false,
        ]);

        $migration = require database_path('migrations/2026_12_04_000001_seed_required_sales_channels.php');
        $migration->up();

        $this->assertDatabaseHas('sales_channels', [
            'code' => 'storefront',
            'name' => 'Owner-defined storefront label',
            'is_active' => false,
        ]);
        $this->assertDatabaseHas('sales_channels', [
            'code' => 'pos',
            'name' => 'POS',
            'is_active' => true,
        ]);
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

    private function quote(int $menuItemId)
    {
        return $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $menuItemId, 'quantity' => 1]],
            'order_type' => 'immediate',
        ]);
    }

    private function createOrder(string $quoteToken, int $termsVersion, string $paymentMethod)
    {
        return $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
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
