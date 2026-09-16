<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdjustInventoryRequest;
use App\Http\Requests\Admin\UpdateInventoryRequest;
use App\Http\Resources\DailyInventoryResource;
use App\Http\Resources\InventoryMovementResource;
use App\Models\DailyInventory;
use App\Models\InventoryMovement;
use App\Models\MenuItem;
use App\Services\Catalog\InventoryService;
use App\Support\ApiResponse;
use App\Support\BusinessDate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class InventoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', DailyInventory::class);

        $date = $request->query('date', BusinessDate::today());
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        $query = DailyInventory::query()
            ->with(['item.category'])
            ->where('business_date', $date)
            ->orderBy('menu_item_id');

        if ($request->filled('menu_item_id')) {
            $query->where('menu_item_id', (int) $request->query('menu_item_id'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            DailyInventoryResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'business_date' => $date,
            ],
        );
    }

    public function update(
        UpdateInventoryRequest $request,
        string $date,
        MenuItem $item,
        InventoryService $inventoryService,
    ): JsonResponse {
        abort_if($item->archived_at !== null, 404);

        $inventory = $inventoryService->setOpeningQuantity(
            item: $item,
            date: $date,
            openingQuantity: $item->salesUnit()->normalizeStock($request->validated('opening_quantity'), 'opening_quantity'),
            actor: $request->user(),
            reason: $request->validated('reason'),
            expectedVersion: $request->validated('version'),
            idempotencyKey: $request->header('Idempotency-Key'),
        );

        return ApiResponse::success(DailyInventoryResource::make($inventory->load('item'))->resolve());
    }

    public function adjust(
        AdjustInventoryRequest $request,
        string $date,
        MenuItem $item,
        InventoryService $inventoryService,
    ): JsonResponse {
        abort_if($item->archived_at !== null, 404);

        $inventory = $inventoryService->adjust(
            item: $item,
            date: $date,
            quantityDelta: $item->salesUnit()->normalizeDelta($request->validated('quantity_delta'), 'quantity_delta'),
            reason: $request->validated('reason'),
            actor: $request->user(),
            idempotencyKey: $request->header('Idempotency-Key'),
        );

        return ApiResponse::success(DailyInventoryResource::make($inventory->load('item'))->resolve());
    }

    public function movements(Request $request): JsonResponse
    {
        $this->authorize('viewAny', DailyInventory::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = InventoryMovement::query()->orderByDesc('id');

        if ($request->filled('menu_item_id')) {
            $query->where('menu_item_id', (int) $request->query('menu_item_id'));
        }

        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        }

        if ($request->filled('date')) {
            $query->whereHas('dailyInventory', function ($builder) use ($request): void {
                $builder->where('business_date', $request->query('date'));
            });
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            InventoryMovementResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }
}
