<?php

namespace App\Services\Payment;

use App\Enums\OrderStatus;
use App\Enums\PaymentAttemptType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\CardToCardSubmission;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\PaymentCallbackEvent;
use App\Models\PaymentLink;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\PaymentReturnUrl;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

final class PaymentService
{
    private const ACTIVE_PAYMENT_FRESHNESS_MINUTES = 30;

    public function __construct(
        private readonly PaymentProvider $provider,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @return array{
     *     payment: Payment,
     *     next_action: array<string, mixed>,
     *     response_status: int,
     *     error_code?: string,
     *     error_message?: string
     * }
     */
    public function startPayment(Order $order, Customer $customer, User $actor, ?string $returnUrl = null, ?int $paymentLinkId = null): array
    {
        if ($order->customer_id !== $customer->id) {
            throw new HttpException(403, 'Order does not belong to this customer.');
        }

        if ($order->payment_method !== PaymentMethod::Online) {
            throw new HttpException(422, 'Order is not configured for online payment.');
        }

        try {
            $reservation = DB::transaction(function () use ($order, $customer, $returnUrl, $paymentLinkId): array {
                $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

                if ($lockedOrder->customer_id !== $customer->id) {
                    throw new HttpException(403, 'Order does not belong to this customer.');
                }

                if ($lockedOrder->payment_method !== PaymentMethod::Online) {
                    throw new HttpException(422, 'Order is not configured for online payment.');
                }

                if (CardToCardSubmission::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('status', 'pending_review')
                    ->exists()) {
                    throw new HttpException(409, 'A card-to-card submission is awaiting operator review.');
                }

                if (Payment::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('status', PaymentStatus::Paid)
                    ->exists()) {
                    throw new HttpException(409, 'Order has already been paid.');
                }

                $activePayment = Payment::query()
                    ->where('active_order_id', $lockedOrder->id)
                    ->lockForUpdate()
                    ->first();

                if ($activePayment !== null) {
                    if ($paymentLinkId !== null && $activePayment->payment_link_id !== $paymentLinkId) {
                        $activePayment->forceFill(['payment_link_id' => $paymentLinkId])->save();
                    }

                    $canReuse = $this->canReuseActivePayment($activePayment, $lockedOrder);
                    $safeReturnUrl = $this->sanitizeReturnUrl($returnUrl, $paymentLinkId !== null);

                    $existingSafeReturnUrl = $this->sanitizeReturnUrl($activePayment->return_url, $paymentLinkId !== null);
                    if ($canReuse && $existingSafeReturnUrl === null && $safeReturnUrl !== null) {
                        $activePayment->forceFill(['return_url' => $safeReturnUrl])->save();
                    }

                    return [
                        'payment' => $activePayment,
                        'reused' => $canReuse,
                        'created' => false,
                    ];
                }

                $payment = Payment::query()->create([
                    'order_id' => $lockedOrder->id,
                    'payment_link_id' => $paymentLinkId,
                    'active_order_id' => $lockedOrder->id,
                    'customer_id' => $customer->id,
                    'provider' => $this->providerName(),
                    'status' => PaymentStatus::Pending,
                    'request_state' => 'requesting',
                    'request_started_at' => Carbon::now('UTC'),
                    'amount' => (int) $lockedOrder->total_amount,
                    'currency' => 'IRT',
                    'return_url' => $this->sanitizeReturnUrl($returnUrl, $paymentLinkId !== null),
                    'version' => 1,
                ]);

                return [
                    'payment' => $payment,
                    'reused' => false,
                    'created' => true,
                ];
            });
        } catch (QueryException $e) {
            // The unique active_order_id index is the final race guard if two requests
            // reach the insert concurrently despite the Order row lock.
            $activePayment = Payment::query()
                ->where('active_order_id', $order->id)
                ->first();

            if ($activePayment === null) {
                throw $e;
            }

            return $this->activePaymentResponse($activePayment, $order);
        }

        /** @var Payment $payment */
        $payment = $reservation['payment'];

        if ($reservation['reused']) {
            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'redirect',
                    'redirect_url' => (string) $payment->redirect_url,
                    'authority' => (string) $payment->authority,
                ],
                'response_status' => 200,
            ];
        }

        // Only the process that inserted the reservation may call the provider.
        // A concurrent request can observe "requesting" while that HTTP call is in flight;
        // it must return 409 rather than create a second provider session for the same Payment.
        if (! $reservation['created'] || $reservation['payment']->request_state !== 'requesting') {
            return $this->activePaymentResponse($payment, $order);
        }

        try {
            $result = $this->provider->requestPayment(
                amountTomans: (int) $payment->amount,
                // order_number is the stable, unique business identifier of the order; the
                // gateway orderId must never be the human-readable description.
                orderId: (string) $order->order_number,
                description: 'سفارش '.$order->order_number,
                callbackUrl: $this->callbackUrl($payment->payment_link_id),
                mobile: $customer->normalized_phone,
            );

            $this->assertValidProviderRequestResult($result);
        } catch (Throwable $e) {
            $definitiveFailure = $e instanceof PaymentProviderException && $e->isDefinitiveFailure();

            $payment = DB::transaction(function () use ($payment, $e, $definitiveFailure): Payment {
                $lockedPayment = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();

                if ($lockedPayment->status === PaymentStatus::Paid) {
                    return $lockedPayment;
                }

                $now = Carbon::now('UTC');
                $fields = [
                    'request_state' => $definitiveFailure ? 'terminal' : 'unknown',
                    'request_completed_at' => $now,
                ];

                if ($definitiveFailure) {
                    $fields += [
                        'status' => PaymentStatus::Failed,
                        'active_order_id' => null,
                        'failed_at' => $now,
                    ];
                } else {
                    // A timeout or inconclusive provider response may have created a session.
                    // Keep the reservation active: a retry must not create another payment.
                    $fields += [
                        'status' => PaymentStatus::Pending,
                        'failed_at' => null,
                    ];
                }

                $lockedPayment->forceFill($fields);
                $lockedPayment->bumpVersion();
                $lockedPayment->save();

                PaymentAttempt::query()->create([
                    'payment_id' => $lockedPayment->id,
                    'attempt_type' => PaymentAttemptType::Request,
                    'success' => false,
                    'error_message' => substr($e->getMessage(), 0, 500),
                    'meta' => [
                        'request_state' => $definitiveFailure ? 'terminal' : 'unknown',
                        'exception' => class_basename($e),
                    ],
                    'created_at' => $now,
                ]);

                return $lockedPayment;
            });

            Log::warning('Payment provider request did not produce a reusable session.', [
                'payment_id' => $payment->id,
                'order_id' => $order->id,
                'request_state' => $definitiveFailure ? 'terminal' : 'unknown',
            ]);

            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'payment_required',
                    'message' => $definitiveFailure
                        ? 'The payment provider rejected the request. Please contact support before retrying.'
                        : 'The payment request outcome is unknown. Do not retry; the payment is held for reconciliation.',
                ],
                'response_status' => 201,
            ];
        }

        // Provider HTTP has completed. Persist the result in a short TX2; never hold the
        // Order/Payment reservation transaction open across the network request.
        $payment = DB::transaction(function () use ($payment, $result, $order, $actor): Payment {
            $lockedPayment = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($lockedPayment->status === PaymentStatus::Paid) {
                return $lockedPayment;
            }

            $now = Carbon::now('UTC');
            $lockedPayment->forceFill([
                'authority' => $result['authority'],
                'redirect_url' => $result['redirect_url'],
                'status' => PaymentStatus::Redirected,
                'request_state' => 'ready',
                'request_completed_at' => $now,
                'expires_at' => $result['expires_at'],
            ]);
            $lockedPayment->bumpVersion();
            $lockedPayment->save();

            PaymentAttempt::query()->create([
                'payment_id' => $lockedPayment->id,
                'attempt_type' => PaymentAttemptType::Request,
                'provider_ref' => $result['authority'],
                'success' => true,
                'created_at' => $now,
            ]);

            $this->auditLogger->record(
                action: 'payment.requested',
                resourceType: 'payment',
                resourceId: (string) $lockedPayment->id,
                after: ['order_id' => $order->id, 'authority' => $result['authority'], 'amount' => $lockedPayment->amount],
                actor: $actor,
            );

            return $lockedPayment;
        });

        // A browser callback can race TX2. Any callback received before authority persistence
        // is durably queued and retried immediately after the provider result is committed.
        $this->processPendingCallbackEvents((string) $result['authority'], $this->providerName());
        $payment->refresh();

        if ($payment->status === PaymentStatus::Paid) {
            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'redirect',
                    'redirect_url' => $this->resultRedirectUrl($payment, 'paid'),
                    'authority' => (string) $payment->authority,
                ],
                'response_status' => 200,
            ];
        }

        return [
            'payment' => $payment,
            'next_action' => [
                'type' => 'redirect',
                'redirect_url' => $result['redirect_url'],
                'authority' => $result['authority'],
            ],
            'response_status' => 201,
        ];
    }

    public function getOwnedPayment(Payment $payment, Customer $customer): Payment
    {
        if ($payment->customer_id !== $customer->id) {
            throw new HttpException(403, 'Payment does not belong to this customer.');
        }

        return $payment;
    }

    /**
     * @param  array{success?: string|null, status?: string|null, orderId?: string|null}  $metadata
     * @return array{payment: ?Payment, outcome: string, payment_link_id: ?int}
     */
    public function handleZibalCallback(
        string $trackId,
        array $metadata = [],
        ?int $paymentLinkId = null,
        ?string $paymentLinkSignature = null,
    ): array {
        if ($trackId === '' || strlen($trackId) > 64 || ! ctype_digit($trackId)) {
            throw new HttpException(404, 'Invalid Zibal track ID.');
        }

        return $this->handleProviderCallback('zibal', $trackId, $metadata, $paymentLinkId, $paymentLinkSignature);
    }

    public function handleFakeCallback(
        string $trackId,
        array $metadata = [],
        ?int $paymentLinkId = null,
        ?string $paymentLinkSignature = null,
    ): array {
        if (! app()->environment(['local', 'testing']) || (string) config('otragh.payment.driver') !== 'fake') {
            throw new NotFoundHttpException('Fake payment callback is unavailable.');
        }

        if (preg_match('/^[0-9]{11,64}$/D', $trackId) !== 1) {
            throw new HttpException(404, 'Invalid fake payment track ID.');
        }

        return $this->handleProviderCallback('fake', $trackId, $metadata, $paymentLinkId, $paymentLinkSignature);
    }

    /**
     * @param  array{success?: string|null, status?: string|null, orderId?: string|null}  $metadata
     * @return array{payment: ?Payment, outcome: string, payment_link_id: ?int}
     */
    private function handleProviderCallback(
        string $provider,
        string $trackId,
        array $metadata,
        ?int $paymentLinkId,
        ?string $paymentLinkSignature,
    ): array {
        $verifiedLinkId = $this->verifiedPaymentLinkId($paymentLinkId, $paymentLinkSignature);
        $payload = [
            'trackId' => $trackId,
            'success' => $metadata['success'] ?? null,
            'status' => $metadata['status'] ?? null,
            'orderId' => $metadata['orderId'] ?? null,
            'paymentLinkId' => $verifiedLinkId,
        ];
        $payloadHash = hash('sha256', json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES));

        DB::table('payment_callback_events')->insertOrIgnore([
            'provider' => $provider,
            'track_id' => $trackId,
            'payment_link_id' => $verifiedLinkId,
            'payload_hash' => $payloadHash,
            'payload' => json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES),
            'status' => 'pending',
            'attempts' => 0,
            'received_at' => Carbon::now('UTC'),
            'created_at' => Carbon::now('UTC'),
            'updated_at' => Carbon::now('UTC'),
        ]);

        $event = PaymentCallbackEvent::query()
            ->where('provider', $provider)
            ->where('track_id', $trackId)
            ->firstOrFail();

        $result = $this->processCallbackEvent($event);

        return [
            ...$result,
            'payment_link_id' => $verifiedLinkId,
        ];
    }

    public function processPendingCallbackEvents(string $trackId, string $provider = 'zibal'): void
    {
        PaymentCallbackEvent::query()
            ->where('provider', $provider)
            ->where('track_id', $trackId)
            ->whereIn('status', ['pending', 'processing'])
            ->where(function ($query): void {
                $query->whereNull('retry_after_at')
                    ->orWhere('retry_after_at', '<=', Carbon::now('UTC'));
            })
            ->orderBy('id')
            ->get()
            ->each(fn (PaymentCallbackEvent $event) => $this->processCallbackEvent($event));
    }

    public function pendingLinkCallbackRedirectUrl(int $paymentLinkId, string $trackId): ?string
    {
        $link = PaymentLink::query()->find($paymentLinkId);
        if ($link === null || $link->token_encrypted === null) {
            return null;
        }

        try {
            $token = Crypt::decryptString($link->token_encrypted);
        } catch (Throwable) {
            return null;
        }

        return rtrim((string) config('app.url'), '/').'/pay/'.$token.'?'.http_build_query([
            'trackId' => $trackId,
            'payment' => 'pending',
        ]);
    }

    private function verifiedPaymentLinkId(?int $paymentLinkId, ?string $signature): ?int
    {
        if ($paymentLinkId === null || $paymentLinkId < 1 || $signature === null) {
            return null;
        }

        $expected = hash_hmac(
            'sha256',
            'payment-link:'.$paymentLinkId,
            (string) config('app.key'),
        );

        return hash_equals($expected, $signature) && PaymentLink::query()->whereKey($paymentLinkId)->exists()
            ? $paymentLinkId
            : null;
    }

    /**
     * @return array{payment: ?Payment, outcome: string}
     */
    private function processCallbackEvent(PaymentCallbackEvent $event): array
    {
        $payment = Payment::query()->where('authority', $event->track_id)->where('provider', $event->provider)->first();
        if ($payment === null) {
            return ['payment' => null, 'outcome' => 'queued'];
        }

        $claimed = DB::transaction(function () use ($event, $payment): bool {
            $locked = PaymentCallbackEvent::query()->whereKey($event->id)->lockForUpdate()->firstOrFail();
            if (in_array($locked->status, ['processed', 'review_required'], true)) {
                return false;
            }

            $now = Carbon::now('UTC');
            if ($locked->retry_after_at !== null && $locked->retry_after_at->greaterThan($now)) {
                return false;
            }

            if (
                $locked->status === 'processing'
                && $locked->processing_started_at !== null
                && $locked->processing_started_at->greaterThan($now->copy()->subSeconds(120))
            ) {
                return false;
            }

            if ($locked->attempts >= 8) {
                $locked->forceFill([
                    'status' => 'review_required',
                    'processing_started_at' => null,
                    'retry_after_at' => null,
                    'last_error' => 'Callback retry limit reached; manual review is required.',
                ])->save();

                $lockedPayment = Payment::query()->whereKey($payment->id)->lockForUpdate()->first();
                if (
                    $lockedPayment !== null
                    && $lockedPayment->review_required_at === null
                    && in_array($lockedPayment->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                ) {
                    $this->markReviewRequired($lockedPayment);
                }

                $this->auditLogger->record(
                    action: 'payment.callback_event.review_required',
                    resourceType: 'payment_callback_event',
                    resourceId: (string) $locked->id,
                    after: ['payment_id' => $payment->id, 'attempts' => $locked->attempts, 'reason' => 'retry_limit'],
                );

                return false;
            }

            $locked->forceFill([
                'status' => 'processing',
                'processing_started_at' => $now,
                'attempts' => $locked->attempts + 1,
                'retry_after_at' => null,
                'last_error' => null,
            ])->save();

            return true;
        });

        if (! $claimed) {
            $fresh = $event->fresh();

            return [
                'payment' => $payment->fresh(),
                'outcome' => match ($fresh?->status) {
                    'processed' => 'already_processed',
                    'review_required' => 'review_required',
                    default => 'processing',
                },
            ];
        }

        $result = $this->completeCallback($event->track_id, false, 'Provider returned non-OK status.', $event->provider);
        $terminal = in_array($result['outcome'], ['paid', 'failed', 'already_paid', 'review_required'], true)
            || ($result['payment'] !== null && ! in_array(
                $result['payment']->status,
                [PaymentStatus::Pending, PaymentStatus::Redirected],
                true,
            ));

        DB::transaction(function () use ($event, $payment, $terminal, $result): void {
            $locked = PaymentCallbackEvent::query()->whereKey($event->id)->lockForUpdate()->firstOrFail();
            $attempts = (int) $locked->attempts;
            $retryLimitReached = ! $terminal && $attempts >= 8;
            $reviewRequired = $result['outcome'] === 'review_required' || $retryLimitReached;
            $now = Carbon::now('UTC');
            $backoffMinutes = min(30, 2 ** max(0, $attempts - 1));

            $locked->forceFill([
                'status' => $reviewRequired ? 'review_required' : ($terminal ? 'processed' : 'pending'),
                'processed_at' => ($terminal && ! $reviewRequired) ? $now : null,
                'processing_started_at' => null,
                'retry_after_at' => ($terminal || $reviewRequired) ? null : $now->copy()->addMinutes($backoffMinutes),
                'last_error' => ($terminal || $reviewRequired)
                    ? ($reviewRequired ? 'Callback requires manual payment review.' : null)
                    : 'Provider verification is inconclusive or temporarily unavailable.',
            ])->save();

            if ($reviewRequired) {
                $lockedPayment = Payment::query()->whereKey($payment->id)->lockForUpdate()->first();
                if (
                    $lockedPayment !== null
                    && $lockedPayment->review_required_at === null
                    && in_array($lockedPayment->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                ) {
                    $this->markReviewRequired($lockedPayment);
                }

                $this->auditLogger->record(
                    action: 'payment.callback_event.review_required',
                    resourceType: 'payment_callback_event',
                    resourceId: (string) $locked->id,
                    after: [
                        'payment_id' => $payment->id,
                        'attempts' => $attempts,
                        'reason' => $result['outcome'] === 'review_required' ? 'payment_review_required' : 'retry_limit',
                    ],
                );
            }
        });

        return $result;
    }

    /**
     * @return array{payment: ?Payment, outcome: string}
     */
    private function completeCallback(string $authority, bool $providerFailed, string $failureMessage, string $provider): array
    {
        // Locate the payment without holding a lock while contacting the provider.
        $payment = Payment::query()->where('authority', $authority)->where('provider', $provider)->first();
        if ($payment === null) {
            return ['payment' => null, 'outcome' => 'not_found'];
        }

        if ($payment->review_required_at !== null) {
            return ['payment' => $payment, 'outcome' => 'review_required'];
        }

        if ($payment->status === PaymentStatus::Paid) {
            return ['payment' => $payment, 'outcome' => 'already_paid'];
        }

        if (! in_array($payment->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
            return ['payment' => $payment, 'outcome' => $payment->status->value];
        }

        if ($providerFailed) {
            return DB::transaction(function () use ($payment, $failureMessage): array {
                $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();
                if ($locked->review_required_at !== null) {
                    return ['payment' => $locked, 'outcome' => 'review_required'];
                }
                if ($locked->status === PaymentStatus::Paid) {
                    return ['payment' => $locked, 'outcome' => 'already_paid'];
                }
                if (! in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                    return ['payment' => $locked, 'outcome' => $locked->status->value];
                }

                $this->recordFailedAttempt($locked, PaymentAttemptType::Verify, $failureMessage);
                $this->markFailed($locked);

                return ['payment' => $locked, 'outcome' => 'failed'];
            });
        }

        try {
            // Provider HTTP and the corresponding attempt record are outside the settlement TX.
            $verification = $this->verifyWithProvider($payment);
        } catch (Throwable $e) {
            DB::transaction(function () use ($payment, $e): void {
                $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->first();
                if ($locked !== null && $locked->review_required_at === null
                    && in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                    $this->recordFailedAttempt($locked, PaymentAttemptType::Verify, $e->getMessage());
                }
            });
            Log::warning('Payment verify failed transiently; payment left pending.', ['payment_id' => $payment->id]);

            return ['payment' => $payment->fresh(), 'outcome' => 'pending'];
        }

        return DB::transaction(function () use ($payment, $verification): array {
            // All settlement paths lock Order before Payment to match payment reservation.
            $order = Order::query()->whereKey($payment->order_id)->lockForUpdate()->first();
            $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($locked->review_required_at !== null) {
                return ['payment' => $locked, 'outcome' => 'review_required'];
            }
            if ($locked->status === PaymentStatus::Paid) {
                return ['payment' => $locked, 'outcome' => 'already_paid'];
            }

            if (! in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                return ['payment' => $locked, 'outcome' => $locked->status->value];
            }

            if ($verification['state'] === 'review_required') {
                $this->markReviewRequired($locked);

                return ['payment' => $locked, 'outcome' => 'review_required'];
            }

            if ($verification['state'] === 'unknown') {
                Log::warning('Payment verify was inconclusive or needs review; payment left pending.', [
                    'payment_id' => $locked->id,
                    'provider_code' => $verification['code'],
                    'state' => $verification['state'],
                ]);

                return ['payment' => $locked, 'outcome' => 'pending'];
            }

            if (! $verification['ok']) {
                $this->markFailed($locked);

                return ['payment' => $locked, 'outcome' => 'failed'];
            }

            if (! $this->markPaid($locked, $verification, $order)) {
                return ['payment' => $locked, 'outcome' => 'review_required'];
            }

            return ['payment' => $locked, 'outcome' => 'paid'];
        });
    }

    public function reconcilePending(int $olderThanMinutes = self::ACTIVE_PAYMENT_FRESHNESS_MINUTES): int
    {
        $threshold = Carbon::now('UTC')->subMinutes($olderThanMinutes);
        $freshnessThreshold = Carbon::now('UTC')->subMinutes(self::ACTIVE_PAYMENT_FRESHNESS_MINUTES);
        $claimThreshold = Carbon::now('UTC')->subSeconds(120);
        $count = 0;

        Payment::query()
            ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
            ->whereNotNull('authority')
            ->whereNull('review_required_at')
            ->where('created_at', '<=', $threshold)
            ->where(function ($query) use ($freshnessThreshold): void {
                $query->whereNull('last_rechecked_at')
                    ->orWhere('last_rechecked_at', '<=', $freshnessThreshold);
            })
            ->where(function ($query) use ($claimThreshold): void {
                $query->whereNull('recheck_claimed_at')
                    ->orWhere('recheck_claimed_at', '<=', $claimThreshold);
            })
            ->orderBy('id')
            ->chunkById(50, function ($payments) use (&$count): void {
                foreach ($payments as $payment) {
                    if ($this->reconcileOne($payment)) {
                        $count++;
                    }
                }
            });

        return $count;
    }

    private function reconcileOne(Payment $payment): bool
    {
        $claimed = DB::transaction(function () use ($payment): bool {
            $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->first();

            if (
                $locked === null
                || ! in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                || $locked->review_required_at !== null
                || $locked->authority === null
            ) {
                return false;
            }

            $now = Carbon::now('UTC');
            $freshnessThreshold = $now->copy()->subMinutes(self::ACTIVE_PAYMENT_FRESHNESS_MINUTES);
            $claimThreshold = $now->copy()->subSeconds(120);

            if (
                ($locked->last_rechecked_at !== null && $locked->last_rechecked_at->greaterThan($freshnessThreshold))
                || ($locked->recheck_claimed_at !== null && $locked->recheck_claimed_at->greaterThan($claimThreshold))
            ) {
                return false;
            }

            $locked->forceFill(['recheck_claimed_at' => $now])->save();

            return true;
        });

        if (! $claimed) {
            return false;
        }

        try {
            $candidate = Payment::query()->whereKey($payment->id)->first();

            if (
                $candidate === null
                || ! in_array($candidate->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                || $candidate->review_required_at !== null
                || $candidate->authority === null
            ) {
                return true;
            }

            $attemptCount = PaymentAttempt::query()
                ->where('payment_id', $candidate->id)
                ->whereIn('attempt_type', [PaymentAttemptType::Reconcile, PaymentAttemptType::Verify])
                ->count();

            if ($attemptCount >= 8) {
                DB::transaction(function () use ($candidate): void {
                    $locked = Payment::query()->whereKey($candidate->id)->lockForUpdate()->first();

                    if (
                        $locked !== null
                        && $locked->review_required_at === null
                        && in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                    ) {
                        $this->markReviewRequired($locked);
                    }
                });

                Log::warning('Payment reconciliation reached its automatic attempt limit; manual review is required.', [
                    'payment_id' => $candidate->id,
                    'attempts' => $attemptCount,
                ]);

                return true;
            }

            try {
                // Provider network calls must never run while a database transaction is open.
                $inquiry = $this->provider->inquiryPayment((string) $candidate->authority);
            } catch (Throwable $e) {
                DB::transaction(function () use ($candidate, $e): void {
                    $locked = Payment::query()->whereKey($candidate->id)->lockForUpdate()->first();

                    if ($locked !== null && $locked->review_required_at === null
                        && in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                        $this->recordFailedAttempt($locked, PaymentAttemptType::Reconcile, $e->getMessage());
                    }
                });
                Log::warning('Payment inquiry failed; payment left pending.', ['payment_id' => $candidate->id]);

                return true;
            }

            $shouldVerify = ! $inquiry['supported'];

            if ($inquiry['supported']) {
                $shouldVerify = DB::transaction(function () use ($candidate, $inquiry): bool {
                    $locked = Payment::query()->whereKey($candidate->id)->lockForUpdate()->first();

                    if (
                        $locked === null
                        || $locked->review_required_at !== null
                        || ! in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                    ) {
                        return false;
                    }

                    PaymentAttempt::query()->create([
                        'payment_id' => $locked->id,
                        'attempt_type' => PaymentAttemptType::Reconcile,
                        'provider_status_code' => $inquiry['code'],
                        'success' => $inquiry['ok'],
                        'meta' => [
                            'supported' => $inquiry['supported'],
                            'state' => $inquiry['state'],
                            'status' => $inquiry['status'],
                            'amount' => $inquiry['amount'],
                        ],
                        'created_at' => Carbon::now('UTC'),
                    ]);

                    if ($inquiry['state'] === 'review_required') {
                        $this->markReviewRequired($locked);

                        return false;
                    }

                    if ($inquiry['state'] === 'failed') {
                        $this->markFailed($locked);

                        return false;
                    }

                    if ($inquiry['state'] === 'pending') {
                        if ($locked->expires_at !== null && $locked->expires_at->isPast()) {
                            $locked->forceFill([
                                'status' => PaymentStatus::Expired,
                                'active_order_id' => null,
                                'request_state' => 'terminal',
                            ]);
                            $locked->bumpVersion();
                            $locked->save();
                        }

                        return false;
                    }

                    // Unknown or unsupported states remain pending. Only a provider-confirmed
                    // paid/verify_required state proceeds to server-side verification.
                    return in_array($inquiry['state'], ['paid', 'verify_required'], true);
                });
            }

            if (! $shouldVerify) {
                return true;
            }

            try {
                // verifyWithProvider performs HTTP outside the settlement transaction.
                $result = $this->verifyWithProvider($candidate);
            } catch (Throwable $e) {
                DB::transaction(function () use ($candidate, $e): void {
                    $locked = Payment::query()->whereKey($candidate->id)->lockForUpdate()->first();

                    if ($locked !== null && $locked->review_required_at === null
                        && in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                        $this->recordFailedAttempt($locked, PaymentAttemptType::Verify, $e->getMessage());
                    }
                });
                Log::warning('Payment reconcile verify failed; payment left pending.', ['payment_id' => $candidate->id]);

                return true;
            }

            DB::transaction(function () use ($candidate, $result): void {
                // Keep the same Order -> Payment lock order used by startPayment().
                $order = Order::query()->whereKey($candidate->order_id)->lockForUpdate()->first();
                $locked = Payment::query()->whereKey($candidate->id)->lockForUpdate()->first();

                if (
                    $locked === null
                    || $locked->review_required_at !== null
                    || ! in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                ) {
                    return;
                }

                if ($result['state'] === 'review_required') {
                    $this->markReviewRequired($locked);

                    return;
                }

                if ($result['state'] === 'unknown') {
                    return;
                }

                if ($result['ok']) {
                    $this->markPaid($locked, $result, $order);

                    return;
                }

                // Only a documented definitive decline may fail a payment.
                if ($result['state'] === 'unpaid') {
                    $this->markFailed($locked);
                }
            });

            return true;
        } finally {
            DB::transaction(function () use ($payment): void {
                $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->first();

                if ($locked === null) {
                    return;
                }

                $locked->forceFill([
                    'last_rechecked_at' => Carbon::now('UTC'),
                    'recheck_claimed_at' => null,
                ])->save();
            });
        }
    }

    public function markPaymentForManualReview(int $paymentId, User $actor, string $reason): Payment
    {
        if (! $actor->isAdmin()) {
            throw new HttpException(403, 'Only an admin can mark a payment for manual review.');
        }

        return DB::transaction(function () use ($paymentId, $actor, $reason): Payment {
            $payment = Payment::query()->whereKey($paymentId)->lockForUpdate()->firstOrFail();

            if ($payment->review_required_at !== null) {
                return $payment;
            }

            if (
                ! in_array($payment->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)
                || ($payment->authority !== null && $payment->request_state !== 'unknown')
            ) {
                throw new HttpException(409, 'Only an unresolved unknown payment can be manually moved to review-required.');
            }

            $this->markReviewRequired($payment, 'manual_unknown_review: '.$reason, $actor);

            return $payment->refresh();
        });
    }

    public function resultRedirectUrl(Payment $payment, string $outcome): string
    {
        if ($payment->payment_link_id !== null) {
            $link = $payment->paymentLink;
            if ($link !== null && $link->token_encrypted !== null) {
                try {
                    $token = Crypt::decryptString($link->token_encrypted);
                    $query = http_build_query([
                        'trackId' => $payment->authority,
                        'payment' => $outcome,
                        'order_id' => $payment->order_id,
                    ]);

                    return rtrim((string) config('app.url'), '/').'/pay/'.$token.'?'.$query;
                } catch (Throwable) {
                    Log::warning('Payment link return token could not be decrypted.', ['payment_id' => $payment->id]);
                }
            }
        }

        $base = $this->sanitizeReturnUrl($payment->return_url, $payment->payment_link_id !== null) ?? $this->defaultReturnUrl($payment);
        $separator = str_contains($base, '?') ? '&' : '?';

        return $base.$separator.'payment='.$outcome.'&order_id='.$payment->order_id;
    }

    private function markReviewRequired(Payment $payment, string $reason = 'provider_reconciliation', ?User $actor = null): void
    {
        if ($payment->review_required_at !== null) {
            return;
        }

        $payment->forceFill([
            'review_required_at' => Carbon::now('UTC'),
            'request_state' => 'review_required',
        ]);
        $payment->bumpVersion();
        $payment->save();

        $this->auditLogger->record(
            action: 'payment.review_required',
            resourceType: 'payment',
            resourceId: (string) $payment->id,
            after: ['order_id' => $payment->order_id, 'reason' => $reason],
            actor: $actor,
        );
    }

    /**
     * @return array{ok: bool, already_verified: bool, ref_id: ?string, card_pan: ?string, code: int, state: string, status?: ?int, amount?: ?int, expected_amount?: ?int}
     */
    private function verifyWithProvider(Payment $payment): array
    {
        $result = $this->provider->verifyPayment((string) $payment->authority, (int) $payment->amount);

        PaymentAttempt::query()->create([
            'payment_id' => $payment->id,
            'attempt_type' => PaymentAttemptType::Verify,
            'provider_status_code' => $result['code'],
            'provider_ref' => $result['ref_id'],
            'success' => $result['ok'],
            'meta' => [
                'state' => $result['state'],
                'status' => $result['status'] ?? null,
                'amount' => $result['amount'] ?? null,
                'expected_amount' => $result['expected_amount'] ?? null,
            ],
            'created_at' => Carbon::now('UTC'),
        ]);

        return $result;
    }

    /**
     * @param  array{ref_id: ?string, card_pan: ?string}  $result
     */
    private function markPaid(Payment $payment, array $result, ?Order $order): bool
    {
        if ($payment->review_required_at !== null) {
            return false;
        }

        // The caller already holds the Order lock, acquired before the Payment lock.
        // Provider verification completed outside this transaction.
        if ($order === null) {
            $this->markReviewRequired($payment, 'order_missing_at_settlement');

            return false;
        }

        if (in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)) {
            $this->markReviewRequired($payment, 'order_cancelled_before_settlement');

            return false;
        }

        if ($order->payment_method !== PaymentMethod::Online) {
            $this->markReviewRequired($payment, 'order_payment_method_changed_before_settlement');

            return false;
        }

        if ((int) $order->total_amount !== (int) $payment->amount) {
            $this->markReviewRequired($payment, 'order_amount_changed_before_settlement');

            return false;
        }

        if ($order->payments()->where('status', PaymentStatus::Paid)->exists()) {
            $this->markReviewRequired($payment, 'another_payment_already_settled_order');

            return false;
        }

        if (CardToCardSubmission::query()
            ->where('order_id', $order->id)
            ->where('status', 'pending_review')
            ->exists()) {
            $this->markReviewRequired($payment, 'zibal_success_while_card_to_card_review_pending');

            return false;
        }

        $link = null;
        if ($payment->payment_link_id !== null) {
            $link = PaymentLink::query()->whereKey($payment->payment_link_id)->lockForUpdate()->first();
            if (
                $link === null
                || $link->status !== 'active'
                || $link->expires_at->isPast()
                || (int) $link->invoice_amount_snapshot !== (int) $order->total_amount
                || (int) $link->payable_amount !== (int) $order->total_amount
            ) {
                $this->markReviewRequired($payment, 'payment_link_invalid_before_settlement');

                return false;
            }
        }

        $payment->forceFill([
            'status' => PaymentStatus::Paid,
            'active_order_id' => null,
            'request_state' => 'terminal',
            'ref_id' => $result['ref_id'],
            'card_pan' => $result['card_pan'],
            'paid_at' => Carbon::now('UTC'),
        ]);
        $payment->bumpVersion();
        $payment->save();

        if ($link !== null) {
            $link->forceFill([
                'status' => 'paid',
                'active_order_id' => null,
            ])->save();
        }

        $this->auditLogger->record(
            action: 'payment.paid',
            resourceType: 'payment',
            resourceId: (string) $payment->id,
            after: ['order_id' => $payment->order_id, 'ref_id' => $result['ref_id']],
        );

        return true;
    }

    private function markFailed(Payment $payment): void
    {
        if ($payment->review_required_at !== null) {
            return;
        }

        $payment->forceFill([
            'status' => PaymentStatus::Failed,
            'active_order_id' => null,
            'request_state' => 'terminal',
            'failed_at' => Carbon::now('UTC'),
        ]);
        $payment->bumpVersion();
        $payment->save();
    }

    private function recordFailedAttempt(Payment $payment, PaymentAttemptType $type, string $message): void
    {
        PaymentAttempt::query()->create([
            'payment_id' => $payment->id,
            'attempt_type' => $type,
            'success' => false,
            'error_message' => substr($message, 0, 500),
            'created_at' => Carbon::now('UTC'),
        ]);
    }

    /**
     * A fresh, reusable redirect session exists for the active payment of this
     * order, so the customer can safely continue it from the account without a
     * new charge. Stale or ambiguous active payments return false and stay on
     * the verify/reconcile path instead of being force-expired.
     */
    public function canContinuePayment(Order $order): bool
    {
        if (
            $order->payment_method !== PaymentMethod::Online
            || in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
            || $order->hasUnreconciledLegacyTender()
        ) {
            return false;
        }

        $payments = $order->relationLoaded('payments') ? $order->payments : $order->payments()->get();

        if ($payments->contains(fn (Payment $payment): bool => $payment->status === PaymentStatus::Paid)) {
            return false;
        }

        $active = $payments->first(
            fn (Payment $payment): bool => (int) $payment->active_order_id === (int) $order->id,
        );

        return $active !== null && $this->canReuseActivePayment($active, $order);
    }

    private function canReuseActivePayment(Payment $payment, Order $order): bool
    {
        if (
            $payment->status !== PaymentStatus::Redirected
            || $payment->request_state !== 'ready'
            || $payment->provider !== $this->providerName()
            || (int) $payment->amount !== (int) $order->total_amount
            || $payment->authority === null
            || trim($payment->authority) === ''
            || $payment->redirect_url === null
            || $payment->request_completed_at === null
        ) {
            return false;
        }

        if ($this->providerName() === 'zibal' && ! ctype_digit($payment->authority)) {
            return false;
        }

        if (! $this->isValidRedirectUrl((string) $payment->redirect_url)) {
            return false;
        }

        $freshAfter = Carbon::now('UTC')->subMinutes(self::ACTIVE_PAYMENT_FRESHNESS_MINUTES);

        return $payment->request_completed_at->greaterThanOrEqualTo($freshAfter)
            && ($payment->expires_at === null || $payment->expires_at->isFuture());
    }

    /**
     * @param  array{authority: string, redirect_url: string, expires_at: ?Carbon}  $result
     */
    private function assertValidProviderRequestResult(array $result): void
    {
        if (trim($result['authority']) === '' || trim($result['redirect_url']) === '') {
            throw new PaymentProviderException('Payment provider returned an incomplete session response.');
        }

        if (! $this->isValidRedirectUrl($result['redirect_url'])) {
            throw new PaymentProviderException('Payment provider returned an invalid redirect URL.');
        }

        if ($this->providerName() === 'zibal' && ! ctype_digit($result['authority'])) {
            throw new PaymentProviderException('Zibal returned an invalid trackId.');
        }
    }

    /**
     * @return array{payment: Payment, next_action: array{type: 'redirect', redirect_url: string, authority: string}, response_status: 200}
     *                                                                                                                                      | array{payment: Payment, next_action: array{}, response_status: 409, error_code: string, error_message: string}
     */
    private function activePaymentResponse(Payment $payment, Order $order): array
    {
        if ($this->canReuseActivePayment($payment, $order)) {
            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'redirect',
                    'redirect_url' => (string) $payment->redirect_url,
                    'authority' => (string) $payment->authority,
                ],
                'response_status' => 200,
            ];
        }

        return [
            'payment' => $payment,
            'next_action' => [],
            'response_status' => 409,
            'error_code' => 'PAYMENT_IN_PROGRESS',
            'error_message' => 'An active payment exists but its validity cannot be confirmed. Do not start another payment.',
        ];
    }

    private function isValidRedirectUrl(string $url): bool
    {
        $redirect = parse_url($url);
        if (! is_array($redirect) || empty($redirect['host'])) {
            return false;
        }

        $allowedSchemes = $this->providerName() === 'fake' ? ['http', 'https'] : ['https'];

        return in_array($redirect['scheme'] ?? null, $allowedSchemes, true);
    }

    private function providerName(): string
    {
        $driver = (string) config('otragh.payment.driver', 'fake');

        return $driver === 'zibal' ? 'zibal' : 'fake';
    }

    private function callbackUrl(?int $paymentLinkId = null): string
    {
        $driver = $this->providerName();

        if ($driver === 'fake') {
            $callback = rtrim((string) config('app.url'), '/').'/api/v1/payments/fake/callback';
        } else {
            $configured = (string) config('services.zibal.callback_url', '');
            $callback = $configured !== ''
                ? $configured
                : rtrim((string) config('app.url'), '/').'/api/v1/payments/zibal/callback';
        }

        if ($paymentLinkId === null) {
            return $callback;
        }

        $signature = hash_hmac('sha256', 'payment-link:'.$paymentLinkId, (string) config('app.key'));
        $separator = str_contains($callback, '?') ? '&' : '?';

        return $callback.$separator.http_build_query([
            'paymentLinkId' => $paymentLinkId,
            'paymentLinkSignature' => $signature,
        ]);
    }

    private function sanitizeReturnUrl(?string $returnUrl, bool $allowPaymentLinkPath = false): ?string
    {
        return PaymentReturnUrl::sanitize(
            $returnUrl,
            (array) config('services.'.$this->providerName().'.allowed_return_hosts', []),
            $allowPaymentLinkPath,
        );
    }

    private function defaultReturnUrl(Payment $payment): string
    {
        return rtrim((string) config('app.url'), '/').'/orders/'.$payment->order_id;
    }
}
