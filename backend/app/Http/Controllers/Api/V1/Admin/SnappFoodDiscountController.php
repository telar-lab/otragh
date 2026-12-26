<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\SnappFoodDiscountResource;
use App\Models\Coupon;
use App\Models\Customer;
use App\Services\Coupon\SnappFoodDiscountService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SnappFoodDiscountController extends Controller
{
    public function index(Request $request, SnappFoodDiscountService $discounts): JsonResponse
    {
        $this->authorize('viewAny', Coupon::class);

        $paginator = $discounts->list($request->query(), SnappFoodDiscountService::SOURCE);

        return ApiResponse::success(
            SnappFoodDiscountResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function customerActive(Customer $customer, SnappFoodDiscountService $discounts): JsonResponse
    {
        $this->authorize('view', $customer);

        $coupon = $discounts->activeForCustomer($customer);

        return ApiResponse::success([
            'discount' => $coupon === null
                ? null
                : SnappFoodDiscountResource::make($coupon->load(['customer', 'sourceOrder']))->resolve(),
        ]);
    }
}
