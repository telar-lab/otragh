<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CancelOrderRequest;
use App\Http\Requests\StoreOrderFeedbackRequest;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\OrderSummaryResource;
use App\Models\Order;
use App\Models\User;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Order\OrderService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Order::class);
        $customer = $this->customer($request);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = Order::query()->with(['payments', 'salesChannel'])->where('customer_id', $customer->id)->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('order_number')) {
            $query->where('order_number', (string) $request->query('order_number'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            OrderSummaryResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(
        StoreOrderRequest $request,
        OrderService $orders,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $user = $this->authenticatedUser($request);
        $customer = $this->customer($request);

        return $idempotency->run(
            key: (string) $request->header('Idempotency-Key'),
            route: 'POST /api/v1/orders',
            requestPayload: $request->validated(),
            user: $user,
            callback: function () use ($request, $orders, $customer, $user): JsonResponse {
                $result = $orders->createFromQuote($request->validated(), $customer, $user);

                return ApiResponse::success([
                    'order' => OrderResource::make($result['order'])->resolve(),
                    'payment' => $result['payment'],
                ], status: 201);
            },
            // Online checkout starts a remote gateway session; keep that callback
            // outside the atomic DB-only mode. Non-online orders are DB-only.
            atomic: $request->validated('payment_method') !== 'online',
        );
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->authorize('view', $order);
        $order->load(['items.options', 'statusHistory', 'salesChannel']);

        return ApiResponse::success(OrderResource::make($order)->resolve());
    }

    public function cancel(CancelOrderRequest $request, Order $order, OrderService $orders): JsonResponse
    {
        $order = $orders->cancel($order->load('items'), $request->validated('reason'), $this->authenticatedUser($request));

        $couponStatus = $order->redemption?->status;

        return ApiResponse::success([
            'order' => OrderResource::make($order)->resolve(),
            'reversal' => [
                'inventory' => true,
                'coupon' => $couponStatus?->value,
            ],
        ]);
    }

    public function feedback(StoreOrderFeedbackRequest $request, Order $order, OrderService $orders): JsonResponse
    {
        $order = $orders->submitFeedback(
            $order,
            (int) $request->validated('rating'),
            $request->validated('comment'),
        );

        return ApiResponse::success(OrderResource::make($order)->resolve());
    }

    public function status(Request $request, Order $order): JsonResponse|Response
    {
        $this->authorize('view', $order);

        $etag = '"order-'.$order->id.'-v'.$order->version.'"';
        if ($request->headers->get('If-None-Match') === $etag) {
            return response()->noContent(304)->withHeaders(['ETag' => $etag]);
        }

        return ApiResponse::success([
            'id' => $order->id,
            'order_number' => $order->order_number,
            'status' => $order->status->value,
            'version' => $order->version,
            'updated_at' => $order->updated_at?->toIso8601String(),
            'estimated_ready_at' => $order->estimated_ready_at?->toIso8601String(),
        ])->withHeaders(['ETag' => $etag]);
    }

    private function customer(Request $request)
    {
        $user = $this->authenticatedUser($request);
        if ($user->customer === null) {
            abort(403);
        }

        return $user->customer;
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();
        if (! $user instanceof User) {
            abort(401);
        }

        return $user;
    }
}
