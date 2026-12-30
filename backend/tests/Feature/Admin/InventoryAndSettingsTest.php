<?php

namespace Tests\Feature\Admin;

use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\BusinessDate;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\ApiTestCase;

class InventoryAndSettingsTest extends ApiTestCase
{
    public function test_admin_can_set_daily_inventory_and_adjust(): void
    {
        $admin = User::factory()->admin()->create();
        $item = MenuItem::factory()->create(['tracks_daily_stock' => false]);
        $date = BusinessDate::today();

        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->putJson("/api/v1/admin/inventory/{$date}/{$item->id}", [
                'opening_quantity' => 10,
                'reason' => 'morning prep',
            ])
            ->assertOk()
            ->assertJsonPath('data.opening_quantity', 10)
            ->assertJsonPath('data.available_quantity', 10);

        $this->assertTrue($item->fresh()->tracks_daily_stock);

        $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => '11111111-1111-1111-1111-111111111111',
        ]))->postJson("/api/v1/admin/inventory/{$date}/{$item->id}/adjustments", [
            'quantity_delta' => -3,
            'reason' => 'waste',
        ])->assertOk()->assertJsonPath('data.opening_quantity', 7);

        $replay = $this->withHeaders(array_merge($this->sessionHeaders(), [
            'Idempotency-Key' => '11111111-1111-1111-1111-111111111111',
        ]))->postJson("/api/v1/admin/inventory/{$date}/{$item->id}/adjustments", [
            'quantity_delta' => -3,
            'reason' => 'waste',
        ]);

        $replay->assertOk()->assertJsonPath('data.opening_quantity', 7);
        $this->assertSame(1, DailyInventory::query()->count());
    }

    public function test_admin_can_update_store_settings_with_version(): void
    {
        $admin = User::factory()->admin()->create();
        $settings = StoreSetting::factory()->create(['version' => 1]);

        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/admin/settings', [
            'version' => 1,
            'delivery_fee' => 40000,
            'display_money_unit' => 'rial',
            'packaging_prices' => ['none' => 0, 'simple' => 60000, 'special' => 180000],
        ])->assertOk()
            ->assertJsonPath('data.delivery_fee', 40000)
            ->assertJsonPath('data.display_money_unit', 'rial')
            ->assertJsonPath('data.packaging_prices.special', 180000)
            ->assertJsonPath('data.version', 2);

        $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/admin/settings', [
            'version' => 1,
            'delivery_fee' => 41000,
        ])->assertStatus(409);

        $this->assertSame(40000, $settings->fresh()->delivery_fee);
        $this->assertSame(180000, $settings->fresh()->packaging_prices['special']);
    }


    public function test_admin_rejects_out_of_range_customer_lifecycle_settings(): void
    {
        $admin = User::factory()->admin()->create();
        StoreSetting::factory()->create(['version' => 1]);
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/settings', [
                'version' => 1,
                'customer_churn_days' => 13,
                'customer_churn_min_orders' => 0,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['customer_churn_days', 'customer_churn_min_orders']);
    }


    public function test_admin_rejects_negative_server_packaging_prices(): void
    {
        $admin = User::factory()->admin()->create();
        StoreSetting::factory()->create(['version' => 1]);
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/settings', [
                'version' => 1,
                'packaging_prices' => [
                    'none' => 0,
                    'simple' => -1,
                    'special' => 150000,
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['packaging_prices.simple']);
    }

    public function test_admin_can_upload_and_delete_unreferenced_media(): void
    {
        Storage::fake('public');
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $upload = $this->withHeaders($this->sessionHeaders())->post('/api/v1/admin/media', [
            'file' => UploadedFile::fake()->image('chicken.jpg', 640, 480),
            'alt_text' => 'بریونی',
        ], $this->sessionHeaders());

        $upload->assertCreated()->assertJsonPath('data.alt_text', 'بریونی');
        $mediaId = $upload->json('data.id');

        $this->withHeaders($this->sessionHeaders())
            ->deleteJson('/api/v1/admin/media/'.$mediaId)
            ->assertOk()
            ->assertJsonPath('data.deleted', true);
    }

    public function test_sellable_flag_respects_daily_stock(): void
    {
        $item = MenuItem::factory()->tracksStock()->create(['is_available' => true]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 0,
        ]);

        $this->getJson('/api/v1/menu/items/'.$item->id)
            ->assertOk()
            ->assertJsonPath('data.is_sellable_today', false)
            ->assertJsonPath('data.available_quantity', 0);
    }
}
