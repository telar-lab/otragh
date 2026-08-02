<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MenuCategoryResource;
use App\Http\Resources\MenuItemResource;
use App\Http\Resources\StoreSettingResource;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Services\Catalog\CatalogCache;
use App\Services\Store\StoreSettingsService;
use App\Support\ApiResponse;
use App\Support\BusinessDate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class StorefrontController extends Controller
{
    public function __invoke(
        Request $request,
        StoreSettingsService $settingsService,
        CatalogCache $catalogCache,
    ): JsonResponse {
        $include = collect(explode(',', (string) $request->query('include', 'categories')))
            ->map(fn (string $value): string => trim($value))
            ->filter()
            ->all();

        $includeKey = implode(',', $include !== [] ? $include : ['categories']);
        $payload = $catalogCache->remember('storefront.'.$includeKey, function () use ($settingsService, $include): array {
            $settings = $settingsService->current();
            $data = [
                'settings' => (new StoreSettingResource($settings))->resolve(),
                'server_time' => BusinessDate::nowUtc()->toIso8601String(),
                'business_date' => BusinessDate::today(),
                'display_money_unit' => $settings->display_money_unit->value,
            ];

            if (in_array('categories', $include, true)) {
                $categories = MenuCategory::query()
                    ->active()
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get();
                $data['categories'] = MenuCategoryResource::collection($categories)->resolve();
            }

            if (in_array('featured', $include, true)) {
                $featured = MenuItem::query()
                    ->available()
                    ->where('is_featured', true)
                    ->with(['media', 'todayInventory', 'category'])
                    ->orderBy('sort_order')
                    ->limit(20)
                    ->get();
                $data['featured_items'] = MenuItemResource::collection($featured)->resolve();
            } else {
                $items = MenuItem::query()
                    ->available()
                    ->with(['media', 'todayInventory', 'category'])
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get();
                $data['items'] = MenuItemResource::collection($items)->resolve();
            }

            // File/database cache can only safely store plain arrays.
            return json_decode(json_encode($data, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
        });

        return ApiResponse::success($payload);
    }
}
