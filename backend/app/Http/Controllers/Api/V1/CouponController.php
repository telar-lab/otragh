<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ValidateCouponRequest;
use App\Models\MenuItem;
use App\Models\User;
use App\Services\Coupon\CouponService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class CouponController extends Controller
{
    public function validate(ValidateCouponRequest $request, CouponService $coupons): JsonResponse
    {
        $subtotal = 0;
        foreach ($request->validated('items') as $row) {
            $item = MenuItem::query()->find($row['menu_item_id']);
            if ($item !== null) {
                $subtotal += (int) $item->price * (int) $row['quantity'];
            }
        }

        $user = $request->user();
        $customer = $user instanceof User ? $user->customer : null;
        $result = $coupons->validate($request->validated('code'), $subtotal, $customer);

        $coupon = $result['coupon'];

        return ApiResponse::success([
            'valid' => $result['valid'],
            'discount_amount' => $result['discount_amount'],
            'rejection_reason' => $result['rejection_reason'],
            'free_delivery' => $result['free_delivery'],
            'coupon' => $coupon === null ? null : [
                'code' => $coupon->code,
                'type' => $coupon->type->value,
                'value' => $coupon->value,
            ],
        ]);
    }
}
