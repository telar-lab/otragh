<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RecordOrderRefundRequest;
use App\Models\Order;
use App\Services\Finance\OrderRefundService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class OrderRefundController extends Controller
{
    public function index(Order $order, OrderRefundService $refunds): JsonResponse
    {
        $this->authorize('view', $order);

        return ApiResponse::success([
            'order_id' => $order->id,
            'refunds' => $refunds->listFor($order),
            'summary' => $refunds->summary($order),
        ]);
    }

    public function store(
        RecordOrderRefundRequest $request,
        Order $order,
        OrderRefundService $refunds,
    ): JsonResponse {
        $result = $refunds->record($order, $request->validated(), $request->user());

        return ApiResponse::success([
            'refund' => $refunds->toArray($result['refund']),
            'created' => $result['created'],
            'summary' => $refunds->summary($order->refresh()),
        ], status: 201);
    }
}
