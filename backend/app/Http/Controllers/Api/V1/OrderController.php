<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\PaymentAttemptType;
use App\Http\Controllers\Controller;
use App\Http\Requests\CancelOrderRequest;
use App\Http\Requests\StoreOrderFeedbackRequest;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\OrderSummaryResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\User;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Order\OrderService;
use App\Services\Payment\PaymentService;
use App\Support\ApiResponse;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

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
        $validated = $request->validated();
        $quoteToken = (string) $validated['quote_token'];
        $idempotencyKey = (string) $request->header('Idempotency-Key');

        try {
            /** @var JsonResponse $response */
            $response = Cache::lock('otragh.checkout.quote.'.hash('sha256', $quoteToken), 60)
                ->block(10, function () use ($validated, $quoteToken, $idempotencyKey, $user, $customer, $orders, $idempotency): JsonResponse {
                    $response = $idempotency->run(
                        key: $idempotencyKey,
                        route: 'POST /api/v1/orders',
                        requestPayload: $validated,
                        user: $user,
                        callback: function () use ($validated, $orders, $customer, $user): JsonResponse {
                            $result = $orders->createFromQuote($validated, $customer, $user);

                            return ApiResponse::success([
                                'order' => OrderResource::make($result['order'])->resolve(),
                                'payment' => null,
                            ], status: 201);
                        },
                        atomic: true,
                    );

                    // Quote consumption and cache invalidation happen only after the
                    // order and its idempotency response have committed successfully.
                    if ($response->getStatusCode() === 201) {
                        $orders->consumeQuote($quoteToken);
                    }

                    return $response;
                });

            return $response;
        } catch (LockTimeoutException) {
            return ApiResponse::error(
                'Checkout quote is currently being processed. Please retry shortly.',
                'QUOTE_IN_PROGRESS',
                409,
                headers: ['Retry-After' => '2'],
            );
        }
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $this->authorize('view', $order);
        $order->load(['items.options', 'statusHistory', 'salesChannel', 'payments']);

        return ApiResponse::success(OrderResource::make($order)->resolve());
    }

    public function paymentStatus(Request $request, Order $order, PaymentService $payments): JsonResponse
    {
        $this->authorize('view', $order);
        $order->load(['payments.attempts']);

        $paidAmount = $order->paidAmount();
        $legacyUnreconciled = $order->hasUnreconciledLegacyPosTender();
        $remainingAmount = $legacyUnreconciled
            ? null
            : max(0, (int) $order->total_amount - $paidAmount);
        $latest = $order->payments->sortByDesc('id')->first();

        return ApiResponse::success([
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'order_status' => $order->status->value,
            'payment_method' => $order->payment_method->value,
            'payment_status' => $legacyUnreconciled ? 'unknown' : $order->effectivePaymentStatus()->value,
            'total_amount' => (int) $order->total_amount,
            'paid_amount' => $paidAmount,
            'remaining_amount' => $remainingAmount,
            'currency' => 'IRT',
            'can_retry_payment' => $order->canRetryOnlinePayment(),
            'can_continue_payment' => $payments->canContinuePayment($order),
            'latest_payment' => $latest === null ? null : [
                'id' => $latest->id,
                'order_id' => $latest->order_id,
                'payment_link_id' => $latest->payment_link_id,
                'amount' => (int) $latest->amount,
                'paid_amount' => $latest->status->value === 'paid' ? (int) $latest->amount : 0,
                'remaining_amount' => max(0, (int) $order->total_amount - $paidAmount),
                'currency' => 'IRT',
                'gateway' => 'zibal',
                'status' => $latest->status->value,
                'track_id' => null,
                'ref_number' => $latest->ref_id,
                'card_number' => null,
                'message' => $latest->status->value === 'failed'
                    ? 'پرداخت آنلاین ناموفق بود. در صورت مجاز بودن، می‌توانید دوباره تلاش کنید.'
                    : ($latest->review_required_at !== null
                        ? 'وضعیت پرداخت نیازمند بررسی پشتیبانی است.'
                        : null),
                'verified_at' => $latest->paid_at?->toIso8601String(),
                'created_at' => $latest->created_at?->toIso8601String(),
                'updated_at' => $latest->updated_at?->toIso8601String(),
            ],
            'attempts' => $order->payments
                ->flatMap(function (Payment $payment) use ($order): array {
                    return $payment->attempts->map(function (PaymentAttempt $attempt) use ($payment, $order): array {
                        return [
                            'id' => $attempt->id,
                            'payment_id' => $payment->id,
                            'order_id' => $order->id,
                            'payment_link_id' => $payment->payment_link_id,
                            'gateway' => 'zibal',
                            'attempt_type' => $attempt->attempt_type->value,
                            'status' => $this->paymentAttemptStatus($attempt),
                            'amount' => (int) $payment->amount,
                            'currency' => 'IRT',
                            'track_id' => null,
                            'ref_number' => $attempt->attempt_type === PaymentAttemptType::Request ? null : $attempt->provider_ref,
                            'card_number' => null,
                            'gateway_status' => $attempt->provider_status_code,
                            'result_code' => null,
                            'message' => null,
                            'created_at' => $attempt->created_at?->toIso8601String(),
                            'verified_at' => $attempt->attempt_type === PaymentAttemptType::Verify && $attempt->success
                                ? $attempt->created_at?->toIso8601String()
                                : null,
                        ];
                    })->all();
                })
                ->sortBy('id')
                ->values()
                ->all(),
        ]);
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

    private function paymentAttemptStatus(PaymentAttempt $attempt): string
    {
        $state = $attempt->meta['state'] ?? null;

        if ($attempt->attempt_type === PaymentAttemptType::Request) {
            if ($attempt->success) {
                return 'redirected';
            }

            return ($attempt->meta['request_state'] ?? null) === 'unknown' ? 'unknown' : 'failed';
        }

        if ($attempt->attempt_type === PaymentAttemptType::Verify) {
            if ($attempt->success) {
                return 'verified';
            }

            return match ($state) {
                'review_required' => 'review_required',
                'unknown' => 'unknown',
                'pending', 'processing' => $state,
                default => 'failed',
            };
        }

        // A successful Inquiry/Reconcile call is not proof of settlement.
        // Inquiry state "paid" still requires a separate server-side Verify.
        return match ($state) {
            'review_required' => 'review_required',
            'paid' => 'processing',
            'pending' => 'pending',
            'failed', 'unpaid' => 'failed',
            default => 'unknown',
        };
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
