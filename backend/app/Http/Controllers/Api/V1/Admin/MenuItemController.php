<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArchiveMenuItemRequest;
use App\Http\Requests\Admin\StoreMenuItemRequest;
use App\Http\Requests\Admin\UpdateMenuItemRequest;
use App\Http\Resources\MenuItemResource;
use App\Models\MenuItem;
use App\Services\Catalog\MenuCatalogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MenuItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', MenuItem::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = MenuItem::query()
            ->notArchived()
            ->with(['media', 'todayInventory', 'category', 'options.values'])
            ->orderBy('sort_order')
            ->orderBy('id');

        if ($request->filled('category_id')) {
            $query->where('menu_category_id', (int) $request->query('category_id'));
        }

        if ($request->filled('search')) {
            $search = '%'.$request->query('search').'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', $search)
                    ->orWhere('description', 'like', $search);
            });
        }

        if ($request->has('available')) {
            $query->where('is_available', $request->boolean('available'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            MenuItemResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(StoreMenuItemRequest $request, MenuCatalogService $catalog): JsonResponse
    {
        $item = $catalog->createItem($request->validated(), $request->user());

        return ApiResponse::success(MenuItemResource::make($item)->resolve(), status: 201);
    }

    public function show(MenuItem $item): JsonResponse
    {
        $this->authorize('view', $item);
        abort_if($item->archived_at !== null, 404);

        $item->load(['media', 'options.values', 'todayInventory', 'category']);

        return ApiResponse::success(MenuItemResource::make($item)->resolve());
    }

    public function update(
        UpdateMenuItemRequest $request,
        MenuItem $item,
        MenuCatalogService $catalog,
    ): JsonResponse {
        $item = $catalog->updateItem($item, $request->validated(), $request->user());

        return ApiResponse::success(MenuItemResource::make($item)->resolve());
    }

    public function destroy(
        ArchiveMenuItemRequest $request,
        MenuItem $item,
        MenuCatalogService $catalog,
    ): JsonResponse {
        $item = $catalog->archiveItem($item, $request->validated('reason'), $request->user());

        return ApiResponse::success([
            'archived' => true,
            'item' => MenuItemResource::make($item)->resolve(),
        ]);
    }
}
