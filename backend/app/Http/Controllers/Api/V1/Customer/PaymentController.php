<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\StartPaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Payment\PaymentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PaymentController extends Controller
{
    public function start(
        StartPaymentRequest $request,
        Order $order,
        PaymentService $payments,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $user = $this->authenticatedUser($request);
        $customer = $this->customer($request);

        return $idempotency->run(
            key: (string) $request->header('Idempotency-Key'),
            route: 'POST /api/v1/orders/{order}/payments',
            requestPayload: ['order_id' => $order->id, ...$request->validated()],
            user: $user,
            callback: function () use ($request, $order, $payments, $customer, $user): JsonResponse {
                $result = $payments->startPayment(
                    $order,
                    $customer,
                    $user,
                    $request->validated('return_url'),
                );

                if (isset($result['error_code'])) {
                    return ApiResponse::error(
                        $result['error_message'],
                        $result['error_code'],
                        $result['response_status'],
                    );
                }

                return ApiResponse::success([
                    'payment' => PaymentResource::make($result['payment'])->resolve(),
                    'next_action' => $result['next_action'],
                ], status: $result['response_status']);
            },
        );
    }

    public function show(Request $request, Payment $payment, PaymentService $payments): JsonResponse
    {
        $this->authorize('view', $payment);
        $customer = $this->customer($request);
        $payments->getOwnedPayment($payment, $customer);

        return ApiResponse::success(PaymentResource::make($payment)->resolve());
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
