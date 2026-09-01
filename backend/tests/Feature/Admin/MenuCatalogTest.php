<?php

namespace Tests\Feature\Admin;

use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\ApiTestCase;

class MenuCatalogTest extends ApiTestCase
{
    public function test_admin_can_crud_categories_and_items(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin);

        $createCategory = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/menu/categories', [
            'name' => 'تست دسته',
            'slug' => 'test-cat',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $createCategory->assertCreated()->assertJsonPath('data.slug', 'test-cat');
        $categoryId = $createCategory->json('data.id');

        $createItem = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/menu/items', [
            'name' => 'آیتم تست',
            'category_id' => $categoryId,
            'price' => 120000,
            'description' => 'توضیح',
            'is_available' => true,
            'option_groups' => [
                [
                    'name' => 'درجه برشتگی',
                    'key' => 'roasting_level',
                    'selection_type' => 'single',
                    'is_required' => true,
                    'min_selections' => 1,
                    'max_selections' => 1,
                    'values' => [
                        ['name' => 'معمولی', 'is_default' => true],
                        ['name' => 'برشته', 'is_default' => false],
                    ],
                ],
            ],
        ]);

        $createItem->assertCreated()
            ->assertJsonPath('data.price', 120000)
            ->assertJsonPath('data.option_groups.0.values.0.name', 'معمولی');

        $itemId = $createItem->json('data.id');
        $version = $createItem->json('data.version');

        $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/admin/menu/items/'.$itemId, [
            'version' => $version,
            'price' => 130000,
        ])->assertOk()->assertJsonPath('data.price', 130000);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'menu_item.created',
            'resource_type' => 'menu_item',
            'resource_id' => (string) $itemId,
        ]);
    }

    public function test_stale_version_returns_conflict(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MenuCategory::factory()->create();

        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/admin/menu/categories/'.$category->id, [
            'version' => 999,
            'name' => 'stale',
        ])->assertStatus(409)->assertJsonPath('code', 'CONFLICT');
    }

    public function test_customer_cannot_access_admin_catalog(): void
    {
        $customer = User::factory()->customer()->create();
        $this->actingAs($customer);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/menu/categories')
            ->assertStatus(403);
    }

    public function test_cannot_archive_category_with_active_items(): void
    {
        $admin = User::factory()->admin()->create();
        $category = MenuCategory::factory()->create();
        MenuItem::factory()->create(['menu_category_id' => $category->id]);

        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->deleteJson('/api/v1/admin/menu/categories/'.$category->id, [
                'reason' => 'cleanup',
            ])
            ->assertStatus(422);

        $this->assertNull($category->fresh()->archived_at);
    }

    public function test_admin_can_attach_uploaded_media_to_menu_item(): void
    {
        Storage::fake('public');
        $admin = User::factory()->admin()->create();
        $category = MenuCategory::factory()->create();
        $this->actingAs($admin);

        $upload = $this->withHeaders($this->sessionHeaders())->post('/api/v1/admin/media', [
            'file' => UploadedFile::fake()->image('food.jpg', 400, 300),
            'alt_text' => 'بریونی',
        ], $this->sessionHeaders());

        $upload->assertCreated();
        $mediaId = $upload->json('data.id');

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/menu/items', [
            'name' => 'با تصویر',
            'category_id' => $category->id,
            'price' => 100000,
            'media_id' => $mediaId,
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.media.id', $mediaId);

        $mediaUrl = parse_url((string) $upload->json('data.url'), PHP_URL_PATH);
        $this->assertNotFalse($mediaUrl);
        $this->get($mediaUrl)
            ->assertOk()
            ->assertHeader('content-type', 'image/jpeg');

        $this->get('/storage/../.env')->assertNotFound();

        $this->getJson('/api/v1/menu/items/'.$create->json('data.id'))
            ->assertOk()
            ->assertJsonPath('data.media.id', $mediaId)
            ->assertJsonPath('data.media.alt_text', 'بریونی');

        $itemId = $create->json('data.id');
        $version = $create->json('data.version');

        $this->withHeaders($this->sessionHeaders())->patchJson('/api/v1/admin/menu/items/'.$itemId, [
            'version' => $version,
            'media_id' => null,
        ])->assertOk()->assertJsonMissingPath('data.media.id');
    }
}
