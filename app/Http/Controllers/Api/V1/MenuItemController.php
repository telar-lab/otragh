<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MenuItemResource;
use App\Models\MenuItem;
use App\Services\Catalog\CatalogCache;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MenuItemController extends Controller
{
    public function index(Request $request, CatalogCache $catalogCache): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $page = max((int) $request->query('page', 1), 1);
        $epoch = $catalogCache->itemsEpoch();

        $cacheKey = sprintf(
            'menu.items.e%d.c%s.s%s.a%s.p%d.pp%d',
            $epoch,
            (string) $request->query('category_id', ''),
            (string) $request->query('search', ''),
            (string) $request->query('available', ''),
            $page,
            $perPage,
        );

        $payload = $catalogCache->remember($cacheKey, function () use ($request, $perPage) {
            $query = MenuItem::query()
                ->notArchived()
                ->with(['media', 'todayInventory', 'category'])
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

            return [
                'items' => MenuItemResource::collection($paginator->items())->resolve(),
                'meta' => [
                    'page' => $paginator->currentPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'last_page' => $paginator->lastPage(),
                ],
            ];
        });

        return ApiResponse::success($payload['items'], $payload['meta']);
    }

    public function show(MenuItem $item): JsonResponse
    {
        abort_if($item->archived_at !== null, 404);

        $item->load(['media', 'options.values', 'todayInventory', 'category']);

        return ApiResponse::success(MenuItemResource::make($item)->resolve());
    }
}
