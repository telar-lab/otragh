<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MenuCategoryResource;
use App\Models\MenuCategory;
use App\Services\Catalog\CatalogCache;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MenuCategoryController extends Controller
{
    public function index(Request $request, CatalogCache $catalogCache): JsonResponse
    {
        $activeOnly = $request->boolean('active', true);
        $cacheKey = $activeOnly ? 'menu.categories.active' : 'menu.categories.all';

        $categories = $catalogCache->remember($cacheKey, function () use ($activeOnly) {
            $query = MenuCategory::query()->notArchived()->orderBy('sort_order')->orderBy('id');

            if ($activeOnly) {
                $query->where('is_active', true);
            }

            // Cache plain arrays only — Eloquent models break after file/DB cache unserialize.
            return MenuCategoryResource::collection($query->get())->resolve();
        });

        return ApiResponse::success($categories);
    }
}
