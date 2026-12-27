<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\CouponType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArchiveCouponRequest;
use App\Http\Requests\Admin\StoreCouponRequest;
use App\Http\Requests\Admin\UpdateCouponRequest;
use App\Http\Requests\Admin\ValidateAdminCouponRequest;
use App\Http\Resources\CouponResource;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\MenuItem;
use App\Services\Audit\AuditLogger;
use App\Services\Coupon\CouponService;
use App\Support\ApiResponse;
use App\Support\Quantity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CouponController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Coupon::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = Coupon::query()->whereNull('archived_at')->orderByDesc('id');

        if ($request->filled('search')) {
            $search = (string) $request->query('search');
            $query->where('code', 'like', '%'.$search.'%');
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            CouponResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(StoreCouponRequest $request, AuditLogger $audit): JsonResponse
    {
        $data = $request->validated();
        $coupon = Coupon::query()->create([
            ...$data,
            'type' => CouponType::from($data['type']),
            'is_active' => $data['is_active'] ?? true,
            'stacking_policy' => $data['stacking_policy'] ?? 'exclusive',
            'cancellation_behavior' => $data['cancellation_behavior'] ?? 'release_on_cancel',
            'refund_behavior' => $data['refund_behavior'] ?? 'restore_eligibility',
        ]);

        $audit->record(
            action: 'coupon.created',
            resourceType: 'coupon',
            resourceId: (string) $coupon->id,
            after: ['code' => $coupon->code],
            actor: $request->user(),
        );

        return ApiResponse::success(CouponResource::make($coupon)->resolve(), status: 201);
    }

    public function validateForPos(ValidateAdminCouponRequest $request, CouponService $coupons): JsonResponse
    {
        $subtotal = 0;
        foreach ($request->validated('items') as $row) {
            $item = MenuItem::query()->find($row['menu_item_id']);
            if ($item !== null) {
                $quantity = $item->salesUnit()->normalizeOrderQuantity($row['quantity'], 'items.quantity');
                $subtotal += Quantity::lineTotal((int) $item->price, $quantity);
            }
        }

        $customer = Customer::query()->findOrFail($request->validated('customer_id'));
        $result = $coupons->validate($request->validated('code'), $subtotal, $customer);
        $coupon = $result['coupon'];

        return ApiResponse::success([
            'valid' => $result['valid'],
            'subtotal' => $subtotal,
            'discount_amount' => $result['discount_amount'],
            'rejection_reason' => $result['rejection_reason'],
            'free_delivery' => $result['free_delivery'],
            'coupon' => $coupon === null ? null : [
                'code' => $coupon->code,
                'type' => $coupon->type->value,
                'value' => $coupon->value,
                'label' => $coupon->label,
                'source' => $coupon->source,
            ],
        ]);
    }

    public function show(Coupon $coupon): JsonResponse
    {
        $this->authorize('view', $coupon);

        return ApiResponse::success(CouponResource::make($coupon)->resolve());
    }

    public function update(UpdateCouponRequest $request, Coupon $coupon, AuditLogger $audit): JsonResponse
    {
        $coupon->assertVersion($request->validated('version'));
        $data = collect($request->validated())->except('version')->all();
        if (isset($data['type'])) {
            $data['type'] = CouponType::from($data['type']);
        }
        $coupon->fill($data);
        $coupon->bumpVersion();
        $coupon->save();

        $audit->record(
            action: 'coupon.updated',
            resourceType: 'coupon',
            resourceId: (string) $coupon->id,
            after: ['version' => $coupon->version],
            actor: $request->user(),
        );

        return ApiResponse::success(CouponResource::make($coupon->fresh())->resolve());
    }

    public function destroy(ArchiveCouponRequest $request, Coupon $coupon, AuditLogger $audit): JsonResponse
    {
        $coupon->forceFill(['archived_at' => now('UTC'), 'is_active' => false])->save();

        $audit->record(
            action: 'coupon.archived',
            resourceType: 'coupon',
            resourceId: (string) $coupon->id,
            after: ['reason' => $request->validated('reason')],
            actor: $request->user(),
        );

        return ApiResponse::success([
            'archived' => true,
            'coupon' => CouponResource::make($coupon->fresh())->resolve(),
        ]);
    }
}
