<?php

namespace App\Services\Catalog;

use App\Enums\SalesUnit;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuItemOption;
use App\Models\MenuItemOptionValue;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\BusinessDate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class MenuCatalogService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly CatalogCache $catalogCache,
    ) {}

    public function createCategory(array $data, User $actor): MenuCategory
    {
        $category = MenuCategory::query()->create([
            'name' => $data['name'],
            'slug' => $data['slug'] ?? $this->uniqueSlug($data['name'], 'menu_categories'),
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $data['is_active'] ?? true,
            'version' => 1,
        ]);

        $this->auditLogger->record(
            action: 'menu_category.created',
            resourceType: 'menu_category',
            resourceId: (string) $category->id,
            after: $category->toArray(),
            actor: $actor,
        );

        $this->catalogCache->flush();

        return $category;
    }

    public function updateCategory(MenuCategory $category, array $data, User $actor): MenuCategory
    {
        $category->assertVersion($data['version'] ?? null);
        $before = $category->toArray();

        $category->fill(collect($data)->only([
            'name', 'slug', 'sort_order', 'is_active',
        ])->all());
        $category->bumpVersion();
        $category->save();

        $this->auditLogger->record(
            action: 'menu_category.updated',
            resourceType: 'menu_category',
            resourceId: (string) $category->id,
            before: $before,
            after: $category->toArray(),
            actor: $actor,
        );

        $this->catalogCache->flush();

        return $category->fresh();
    }

    public function archiveCategory(MenuCategory $category, string $reason, User $actor): MenuCategory
    {
        if ($category->hasActiveItems()) {
            abort(422, 'Category has active menu items.');
        }

        $before = $category->toArray();
        $category->is_active = false;
        $category->archived_at = now('UTC');
        $category->bumpVersion();
        $category->save();

        $this->auditLogger->record(
            action: 'menu_category.archived',
            resourceType: 'menu_category',
            resourceId: (string) $category->id,
            before: $before,
            after: [...$category->toArray(), 'reason' => $reason],
            actor: $actor,
        );

        $this->catalogCache->flush();

        return $category;
    }

    public function createItem(array $data, User $actor): MenuItem
    {
        return DB::transaction(function () use ($data, $actor): MenuItem {
            $item = MenuItem::query()->create([
                'menu_category_id' => $data['category_id'],
                'media_id' => $data['media_id'] ?? null,
                'name' => $data['name'],
                'slug' => $data['slug'] ?? $this->uniqueSlug($data['name'], 'menu_items'),
                'description' => $data['description'] ?? null,
                'price' => $data['price'],
                'unit' => SalesUnit::fromInput($data['unit'] ?? null),
                'is_available' => $data['is_available'] ?? true,
                'is_featured' => $data['is_featured'] ?? false,
                'tracks_daily_stock' => ($data['tracks_daily_stock'] ?? false)
                    || (array_key_exists('daily_stock', $data) && $data['daily_stock'] !== null),
                'sort_order' => $data['sort_order'] ?? 0,
                'version' => 1,
            ]);

            if (array_key_exists('daily_stock', $data) && $data['daily_stock'] !== null) {
                $unit = $item->salesUnit();
                app(InventoryService::class)->setOpeningQuantity(
                    item: $item,
                    date: BusinessDate::today(),
                    openingQuantity: $unit->normalizeStock($data['daily_stock']),
                    actor: $actor,
                    reason: 'Initial daily stock on item create',
                );
            }

            foreach ($data['option_groups'] ?? [] as $index => $group) {
                $this->syncOptionGroup($item, $group, $index);
            }

            $this->auditLogger->record(
                action: 'menu_item.created',
                resourceType: 'menu_item',
                resourceId: (string) $item->id,
                after: $item->load(['options.values', 'todayInventory'])->toArray(),
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $item->fresh()->load(['category', 'media', 'options.values', 'todayInventory']);
        });
    }

    public function updateItem(MenuItem $item, array $data, User $actor): MenuItem
    {
        return DB::transaction(function () use ($item, $data, $actor): MenuItem {
            // Route model binding may have resolved this row before another
            // request committed. Lock and re-read the current version before
            // validating the optimistic concurrency token or mutating options.
            $item = MenuItem::query()->lockForUpdate()->findOrFail($item->id);
            abort_if($item->archived_at !== null, 404);
            $item->assertVersion($data['version'] ?? null);
            $before = $item->load(['options.values'])->toArray();

            $item->fill([
                'menu_category_id' => $data['category_id'] ?? $item->menu_category_id,
                'media_id' => array_key_exists('media_id', $data) ? $data['media_id'] : $item->media_id,
                'name' => $data['name'] ?? $item->name,
                'slug' => $data['slug'] ?? $item->slug,
                'description' => array_key_exists('description', $data) ? $data['description'] : $item->description,
                'price' => $data['price'] ?? $item->price,
                'unit' => array_key_exists('unit', $data)
                    ? SalesUnit::fromInput($data['unit'])
                    : $item->salesUnit(),
                'is_available' => $data['is_available'] ?? $item->is_available,
                'is_featured' => $data['is_featured'] ?? $item->is_featured,
                'tracks_daily_stock' => $data['tracks_daily_stock'] ?? $item->tracks_daily_stock,
                'sort_order' => $data['sort_order'] ?? $item->sort_order,
            ]);

            if (array_key_exists('daily_stock', $data)) {
                $item->tracks_daily_stock = $data['daily_stock'] !== null;
                if ($data['daily_stock'] !== null) {
                    app(InventoryService::class)->setOpeningQuantity(
                        item: $item,
                        date: BusinessDate::today(),
                        openingQuantity: $item->salesUnit()->normalizeStock($data['daily_stock']),
                        actor: $actor,
                        reason: 'Daily stock update from menu item',
                        expectedVersion: $data['inventory_version'] ?? null,
                    );
                }
            }

            $item->bumpVersion();
            $item->save();

            if (array_key_exists('option_groups', $data)) {
                foreach ($item->options as $option) {
                    $option->values()->delete();
                    $option->delete();
                }

                foreach ($data['option_groups'] as $index => $group) {
                    $this->syncOptionGroup($item, $group, $index);
                }
            }

            $this->auditLogger->record(
                action: 'menu_item.updated',
                resourceType: 'menu_item',
                resourceId: (string) $item->id,
                before: $before,
                after: $item->fresh()->load(['options.values', 'todayInventory'])->toArray(),
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $item->fresh()->load(['category', 'media', 'options.values', 'todayInventory']);
        });
    }

    public function archiveItem(MenuItem $item, string $reason, User $actor): MenuItem
    {
        return DB::transaction(function () use ($item, $reason, $actor): MenuItem {
            // Archive must share the same row lock as POS order creation and
            // catalog edits, otherwise a stale route-bound model can race them.
            $item = MenuItem::query()->lockForUpdate()->findOrFail($item->id);
            abort_if($item->archived_at !== null, 404);

            $before = $item->toArray();
            $item->is_available = false;
            $item->archived_at = now('UTC');
            $item->bumpVersion();
            $item->save();

            $this->auditLogger->record(
                action: 'menu_item.archived',
                resourceType: 'menu_item',
                resourceId: (string) $item->id,
                before: $before,
                after: [...$item->toArray(), 'reason' => $reason],
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $item->fresh();
        });
    }

    private function uniqueSlug(string $name, string $table): string
    {
        $base = Str::slug($name);
        if ($base === '') {
            $base = 'item';
        }

        $slug = $base;
        $suffix = 1;
        while (DB::table($table)->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    private function syncOptionGroup(MenuItem $item, array $group, int $index): void
    {
        $optionKey = $group['key'] ?? Str::slug($group['name'], '_');
        if ($optionKey === '') {
            $optionKey = 'option_'.$index;
        }

        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => $group['name'],
            'key' => $optionKey,
            'selection_type' => $group['selection_type'] ?? 'single',
            'is_required' => $group['is_required'] ?? false,
            'min_selections' => $group['min_selections'] ?? 0,
            'max_selections' => $group['max_selections'] ?? 1,
            'sort_order' => $group['sort_order'] ?? $index,
            'version' => 1,
        ]);

        foreach ($group['values'] ?? [] as $valueIndex => $value) {
            MenuItemOptionValue::query()->create([
                'menu_item_option_id' => $option->id,
                'name' => $value['name'],
                'price_delta' => $value['price_delta'] ?? 0,
                'is_default' => $value['is_default'] ?? false,
                'is_available' => $value['is_available'] ?? true,
                'sort_order' => $value['sort_order'] ?? $valueIndex,
            ]);
        }
    }
}
