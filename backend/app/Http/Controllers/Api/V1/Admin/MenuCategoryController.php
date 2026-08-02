<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArchiveMenuCategoryRequest;
use App\Http\Requests\Admin\StoreMenuCategoryRequest;
use App\Http\Requests\Admin\UpdateMenuCategoryRequest;
use App\Http\Resources\MenuCategoryResource;
use App\Models\MenuCategory;
use App\Services\Catalog\MenuCatalogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MenuCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', MenuCategory::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = MenuCategory::query()
            ->notArchived()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($perPage);

        return ApiResponse::success(
            MenuCategoryResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(StoreMenuCategoryRequest $request, MenuCatalogService $catalog): JsonResponse
    {
        $category = $catalog->createCategory($request->validated(), $request->user());

        return ApiResponse::success(MenuCategoryResource::make($category)->resolve(), status: 201);
    }

    public function update(
        UpdateMenuCategoryRequest $request,
        MenuCategory $category,
        MenuCatalogService $catalog,
    ): JsonResponse {
        $category = $catalog->updateCategory($category, $request->validated(), $request->user());

        return ApiResponse::success(MenuCategoryResource::make($category)->resolve());
    }

    public function destroy(
        ArchiveMenuCategoryRequest $request,
        MenuCategory $category,
        MenuCatalogService $catalog,
    ): JsonResponse {
        $category = $catalog->archiveCategory($category, $request->validated('reason'), $request->user());

        return ApiResponse::success([
            'archived' => true,
            'category' => MenuCategoryResource::make($category)->resolve(),
        ]);
    }
}
