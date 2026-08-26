<?php

namespace Tests\Feature\Catalog;

use App\Models\DailyInventory;
use App\Models\Media;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\BusinessDate;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\StoreSettingsSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\ApiTestCase;

class Phase2AcceptanceTest extends ApiTestCase
{
    public function test_public_storefront_hides_unavailable_and_archived_items(): void
    {
        $category = MenuCategory::factory()->create(['slug' => 'roasted', 'is_active' => true]);
        MenuItem::factory()->create([
            'menu_category_id' => $category->id,
            'name' => 'Visible Item',
            'is_available' => true,
            'archived_at' => null,
        ]);
        MenuItem::factory()->create([
            'menu_category_id' => $category->id,
            'name' => 'Hidden Unavailable',
            'is_available' => false,
        ]);
        MenuItem::factory()->create([
            'menu_category_id' => $category->id,
            'name' => 'Hidden Archived',
            'is_available' => true,
            'archived_at' => now('UTC'),
        ]);

        $response = $this->getJson('/api/v1/storefront?include=categories');

        $response->assertOk();
        $names = collect($response->json('data.items'))->pluck('name');
        $this->assertTrue($names->contains('Visible Item'));
        $this->assertFalse($names->contains('Hidden Unavailable'));
        $this->assertFalse($names->contains('Hidden Archived'));
    }

    public function test_zero_daily_stock_makes_item_not_sellable_on_storefront(): void
    {
        $item = MenuItem::factory()->tracksStock()->create([
            'is_available' => true,
            'name' => 'Sold Out Wings',
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 0,
        ]);

        $this->getJson('/api/v1/storefront?include=categories')
            ->assertOk()
            ->assertJsonFragment([
                'name' => 'Sold Out Wings',
                'is_sellable_today' => false,
                'available_quantity' => 0,
            ]);
    }

    public function test_inventory_adjustment_invalidates_storefront_cache_sellability(): void
    {
        Cache::flush();
        $admin = User::factory()->admin()->create();
        $item = MenuItem::factory()->create([
            'tracks_daily_stock' => false,
            'is_available' => true,
            'name' => 'Cache Sensitive Item',
        ]);
        $date = BusinessDate::today();

        $this->getJson('/api/v1/storefront?include=categories')->assertOk();

        $this->actingAs($admin);
        $this->withHeaders($this->sessionHeaders())
            ->putJson("/api/v1/admin/inventory/{$date}/{$item->id}", [
                'opening_quantity' => 0,
                'reason' => 'sold out',
            ])
            ->assertOk();

        $fresh = $this->getJson('/api/v1/storefront?include=categories');
        $fresh->assertOk();
        $match = collect($fresh->json('data.items'))->firstWhere('id', $item->id);
        $this->assertNotNull($match);
        $this->assertFalse($match['is_sellable_today']);
    }

    public function test_referenced_media_cannot_be_deleted(): void
    {
        Storage::fake('public');
        $admin = User::factory()->admin()->create();
        $media = Media::factory()->create();
        MenuItem::factory()->create(['media_id' => $media->id]);

        $this->actingAs($admin);
        $this->withHeaders($this->sessionHeaders())
            ->deleteJson('/api/v1/admin/media/'.$media->id)
            ->assertStatus(422)
            ->assertJsonPath('code', 'MEDIA_IN_USE');
    }

    public function test_archiving_item_removes_it_from_public_menu(): void
    {
        $admin = User::factory()->admin()->create();
        $item = MenuItem::factory()->create(['name' => 'Temporary Special', 'is_available' => true]);

        $this->actingAs($admin);
        $this->withHeaders($this->sessionHeaders())
            ->deleteJson('/api/v1/admin/menu/items/'.$item->id, [
                'reason' => 'season ended',
            ])
            ->assertOk()
            ->assertJsonPath('data.archived', true);

        $names = collect($this->getJson('/api/v1/storefront?include=categories')->json('data.items'))
            ->pluck('name');
        $this->assertFalse($names->contains('Temporary Special'));
    }

    public function test_store_status_and_settings_reflect_closed_store(): void
    {
        StoreSetting::factory()->create([
            'is_open' => false,
            'online_ordering_enabled' => true,
            'status_message' => 'تعطیل موقت',
        ]);

        $this->getJson('/api/v1/store/status')
            ->assertOk()
            ->assertJsonPath('data.is_open', false)
            ->assertJsonPath('data.message', 'تعطیل موقت');

        $this->getJson('/api/v1/storefront?include=categories')
            ->assertOk()
            ->assertJsonPath('data.settings.is_open', false);
    }

    public function test_seeded_catalog_is_publicly_readable(): void
    {
        $this->seed(StoreSettingsSeeder::class);
        $this->seed(CatalogSeeder::class);

        $response = $this->getJson('/api/v1/storefront?include=categories');
        $response->assertOk()
            ->assertJsonPath('data.settings.store_name', 'مرغ بریان اتراق ساری')
            ->assertJsonPath('data.settings.tax_enabled', false);

        $this->assertCount(5, $response->json('data.categories'));
        $this->assertCount(10, $response->json('data.items'));
    }

    public function test_admin_can_upload_image_media(): void
    {
        Storage::fake('public');
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->image('menu.jpg', 400, 300),
                'alt_text' => 'بریونی',
            ], $this->sessionHeaders())
            ->assertCreated()
            ->assertJsonPath('data.alt_text', 'بریونی')
            ->assertJsonPath('data.mime_type', 'image/jpeg');
    }
}
