<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutQuoteRequest;
use App\Models\User;
use App\Services\Checkout\CheckoutQuoteService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class CheckoutController extends Controller
{
    public function quote(CheckoutQuoteRequest $request, CheckoutQuoteService $quotes): JsonResponse
    {
        $user = $request->user();
        if (! $user instanceof User || $user->customer === null) {
            abort(403);
        }

        $payload = $quotes->quote($request->validated(), $user->customer);

        return ApiResponse::success([
            'quote_token' => $payload['quote_token'],
            'expires_at' => $payload['expires_at'],
            'order_type' => $payload['order_type'],
            'delivery_date' => $payload['delivery_date'],
            'delivery_slot_id' => $payload['delivery_slot_id'],
            'subtotal' => $payload['subtotal'],
            'discount_amount' => $payload['discount_amount'],
            'tax_amount' => $payload['tax_amount'],
            'delivery_fee' => $payload['delivery_fee'],
            'total_amount' => $payload['total_amount'],
            'coupon_code' => $payload['coupon_code'],
            'free_delivery_applied' => $payload['free_delivery_applied'],
            'accepted_terms_version' => $payload['accepted_terms_version'],
            'terms_content_hash' => $payload['terms_content_hash'],
            'lines' => $payload['lines'],
            'warnings' => $payload['warnings'],
        ]);
    }
}
