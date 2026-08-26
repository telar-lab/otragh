<?php

namespace Tests\Feature\Catalog;

use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\StoreSetting;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\StoreSettingsSeeder;
use Tests\ApiTestCase;

class StorefrontTest extends ApiTestCase
{
    public function test_storefront_returns_settings_categories_and_items(): void
    {
        $this->seed(StoreSettingsSeeder::class);
        $this->seed(CatalogSeeder::class);

        $response = $this->getJson('/api/v1/storefront?include=categories');

        $response->assertOk()
            ->assertJsonPath('data.settings.store_name', 'مرغ بریان اتراق ساری')
            ->assertJsonPath('data.settings.delivery_fee', 35000)
            ->assertJsonPath('data.settings.free_delivery_minimum_subtotal', 450000)
            ->assertJsonPath('data.settings.tax_enabled', false)
            ->assertJsonPath('data.display_money_unit', 'toman');

        $this->assertNotEmpty($response->json('data.categories'));
        $this->assertNotEmpty($response->json('data.items'));
    }

    public function test_public_menu_endpoints_list_active_catalog(): void
    {
        $category = MenuCategory::factory()->create(['slug' => 'roasted', 'name' => 'Roasted']);
        MenuItem::factory()->create([
            'menu_category_id' => $category->id,
            'name' => 'Test Item',
            'price' => 100000,
            'is_available' => true,
        ]);

        $this->getJson('/api/v1/menu/categories')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'roasted');

        $this->getJson('/api/v1/menu/items')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Test Item')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_store_status_reflects_settings(): void
    {
        StoreSetting::factory()->create([
            'is_open' => true,
            'online_ordering_enabled' => true,
            'working_hours' => '16-24',
        ]);

        $this->getJson('/api/v1/store/status')
            ->assertOk()
            ->assertJsonPath('data.is_open', true)
            ->assertJsonPath('data.working_hours', '16-24');
    }

    public function test_menu_item_show_includes_option_groups(): void
    {
        $this->seed(CatalogSeeder::class);
        $item = MenuItem::query()->where('slug', 'm1')->firstOrFail();

        $this->getJson('/api/v1/menu/items/'.$item->id)
            ->assertOk()
            ->assertJsonPath('data.slug', 'm1')
            ->assertJsonPath('data.option_groups.0.key', 'roasting_level');
    }
}
