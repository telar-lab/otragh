<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAdminOrderRequest;
use App\Http\Resources\OrderResource;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Order\OrderService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class OrderController extends Controller
{
    public function store(
        StoreAdminOrderRequest $request,
        OrderService $orders,
        IdempotencyService $idempotency,
    ): JsonResponse {
        return $idempotency->run(
            key: (string) $request->header('Idempotency-Key'),
            route: 'POST /api/v1/admin/orders',
            requestPayload: $request->validated(),
            user: $request->user(),
            callback: function () use ($request, $orders): JsonResponse {
                $order = $orders->createPosOrder($request->validated(), $request->user());

                return ApiResponse::success([
                    'order' => OrderResource::make($order)->resolve(),
                    'invoice' => [
                        'order_number' => $order->order_number,
                        'customer_name' => $order->customer?->name,
                        'customer_phone' => $order->customer?->normalized_phone,
                        'items' => $order->items->map(static fn ($item) => [
                            'name' => $item->name,
                            'quantity' => $item->quantity,
                            'unit_price' => $item->unit_price,
                            'line_subtotal' => $item->line_subtotal,
                        ])->values()->all(),
                        'subtotal' => $order->subtotal,
                        'discount_amount' => $order->discount_amount,
                        'delivery_fee' => $order->delivery_fee,
                        'total_amount' => $order->total_amount,
                        'payment_method' => $order->payment_method->value,
                        'created_at' => $order->created_at?->toIso8601String(),
                    ],
                ], status: 201);
            },
        );
    }
}
