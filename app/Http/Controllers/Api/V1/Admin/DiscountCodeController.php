<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LaunchDiscountCampaignRequest;
use App\Http\Requests\Admin\PreviewDiscountCampaignRequest;
use App\Http\Resources\SmsCampaignResource;
use App\Http\Resources\SnappFoodDiscountResource;
use App\Models\Coupon;
use App\Services\Coupon\CouponCampaignService;
use App\Services\Coupon\SnappFoodDiscountService;
use App\Services\Idempotency\IdempotencyService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class DiscountCodeController extends Controller
{
    public function index(Request $request, SnappFoodDiscountService $discounts): JsonResponse
    {
        $this->authorize('viewAny', Coupon::class);

        $paginator = $discounts->list($request->query());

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

    public function preview(
        PreviewDiscountCampaignRequest $request,
        CouponCampaignService $campaigns,
    ): JsonResponse {
        return ApiResponse::success(
            $campaigns->preview($request->validated('target')),
        );
    }

    public function launch(
        LaunchDiscountCampaignRequest $request,
        CouponCampaignService $campaigns,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $key = $request->header('Idempotency-Key');
        if ($key === null || $key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            $key,
            'admin.discount-codes.campaigns.store',
            $request->validated(),
            $request->user(),
            function () use ($request, $campaigns): JsonResponse {
                $result = $campaigns->launch($request->validated(), $request->user());

                return ApiResponse::success([
                    'campaign' => SmsCampaignResource::make($result['campaign'])->resolve(),
                    'coupons_count' => $result['coupons_count'],
                ], status: 201);
            },
        );
    }
}
