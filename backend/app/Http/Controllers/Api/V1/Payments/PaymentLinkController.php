<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Http\Resources\PaymentResource;
use App\Models\Order;
use App\Models\PaymentLink;
use App\Models\User;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Payment\CardToCardPaymentService;
use App\Services\Payment\PaymentLinkService;
use App\Services\Payment\PaymentLinkSmsService;
use App\Services\Payment\PaymentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Validation\ValidationException;
use Throwable;

final class PaymentLinkController extends Controller
{
    public function index(
        Order $order,
        PaymentLinkService $links,
        CardToCardPaymentService $cardToCard,
    ): JsonResponse {
        $this->authorize('manage', $order);
        $data = $links->adminOrderLinks($order);
        $data['card_to_card_submissions'] = $cardToCard->adminForOrder($order);

        return ApiResponse::success($data);
    }

    public function store(
        Request $request,
        Order $order,
        PaymentLinkService $links,
        PaymentLinkSmsService $sms,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $this->authorize('manage', $order);
        $validated = $request->validate([
            'expires_in_hours' => ['sometimes', 'integer', 'in:1,6,24,48,168'],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
            'send_sms' => ['sometimes', 'boolean'],
        ]);

        $key = (string) $request->header('Idempotency-Key');
        if ($key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        $actor = $this->admin($request);

        $response = $idempotency->run(
            key: $key,
            route: 'POST /api/v1/admin/orders/{order}/payment-links:'.$order->id,
            requestPayload: ['order_id' => $order->id, ...$validated],
            user: $actor,
            callback: function () use ($order, $actor, $validated, $links, $sms): JsonResponse {
                $created = $links->create(
                    $order,
                    $actor,
                    (int) ($validated['expires_in_hours'] ?? 24),
                    $validated['note'] ?? null,
                );

                $smsResult = [
                    'sms_dispatched' => false,
                    'sms_message' => null,
                ];

                if (($validated['send_sms'] ?? false) === true) {
                    try {
                        $smsResult = [
                            ...$sms->send($created['link'], $actor),
                            'sms_dispatched' => true,
                        ];
                    } catch (Throwable $e) {
                        $smsResult = [
                            'sms_dispatched' => false,
                            'sms_message' => $e->getMessage(),
                        ];
                    }
                }

                return ApiResponse::success([
                    'link' => $links->createdLinkPayload($created['link'], $created['token']),
                    ...$smsResult,
                ], status: 201);
            },
        );

        return $this->hydrateCreatedLinkUrl($response);
    }

    public function disable(Request $request, PaymentLink $paymentLink, PaymentLinkService $links): JsonResponse
    {
        $this->authorize('manage', $paymentLink->order);
        $validated = $request->validate(['reason' => ['sometimes', 'nullable', 'string', 'max:500']]);
        $link = $links->disable($paymentLink, $this->admin($request), $validated['reason'] ?? null);

        return ApiResponse::success(['link' => $links->adminLink($link)]);
    }

    public function resend(
        Request $request,
        PaymentLink $paymentLink,
        PaymentLinkSmsService $sms,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $this->authorize('manage', $paymentLink->order);
        $actor = $this->admin($request);
        $key = (string) $request->header('Idempotency-Key');
        if ($key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            key: $key,
            route: 'POST /api/v1/admin/payment-links/{paymentLink}/resend:'.$paymentLink->id,
            requestPayload: ['payment_link_id' => $paymentLink->id],
            user: $actor,
            callback: function () use ($paymentLink, $actor, $sms): JsonResponse {
                $result = $sms->send($paymentLink, $actor, true);

                return ApiResponse::success([
                    'link' => ['id' => $paymentLink->id],
                    ...$result,
                ]);
            },
        );
    }

    public function showPublic(
        string $token,
        PaymentLinkService $links,
        CardToCardPaymentService $cardToCard,
    ): JsonResponse {
        $data = $links->publicView($token);
        $data['card_to_card'] = $cardToCard->publicOptions($links->findByToken($token));
        $response = ApiResponse::success($data);
        $response->headers->set('Cache-Control', 'no-store, private, max-age=0');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow, noarchive');
        $response->headers->set('Referrer-Policy', 'no-referrer');

        return $response;
    }

    public function startPublic(
        Request $request,
        string $token,
        PaymentLinkService $links,
        PaymentService $payments,
    ): JsonResponse {
        $result = $links->startPayment($token, null, $payments);

        return ApiResponse::success([
            'payment' => PaymentResource::make($result['payment'])->resolve(),
            'next_action' => $result['next_action'],
        ], status: $result['response_status']);
    }

    public function statusPublic(Request $request, string $token, PaymentLinkService $links): JsonResponse
    {
        $trackId = $request->query('trackId');

        return ApiResponse::success($links->publicStatus(
            $token,
            is_string($trackId) && $trackId !== '' ? $trackId : null,
        ));
    }

    private function hydrateCreatedLinkUrl(JsonResponse $response): JsonResponse
    {
        $body = $response->getData(true);
        $encryptedToken = $body['data']['link']['url'] ?? null;

        if (! is_string($encryptedToken) || $encryptedToken === '') {
            return $response;
        }

        try {
            $token = Crypt::decryptString($encryptedToken);
        } catch (Throwable) {
            return $response;
        }

        $body['data']['link']['url'] = rtrim((string) config('app.url'), '/').'/pay/'.$token;

        return response()->json($body, $response->getStatusCode(), $response->headers->all());
    }

    private function admin(Request $request): User
    {
        $user = $request->user();
        if (! $user instanceof User || ! $user->isAdmin()) {
            abort(403);
        }

        return $user;
    }
}
