<?php

namespace App\Services\Payment;

use App\Enums\PaymentAttemptType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

final class PaymentService
{
    public function __construct(
        private readonly PaymentProvider $provider,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @return array{payment: Payment, next_action: array<string, mixed>}
     */
    public function startPayment(Order $order, Customer $customer, User $actor, ?string $returnUrl = null): array
    {
        if ($order->customer_id !== $customer->id) {
            throw new HttpException(403, 'Order does not belong to this customer.');
        }

        if ($order->payment_method !== PaymentMethod::Online) {
            throw new HttpException(422, 'Order is not configured for online payment.');
        }

        if (Payment::query()->where('order_id', $order->id)->where('status', PaymentStatus::Paid)->exists()) {
            throw new HttpException(409, 'Order has already been paid.');
        }

        $amount = (int) $order->total_amount;

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => $this->providerName(),
            'status' => PaymentStatus::Pending,
            'amount' => $amount,
            'currency' => 'IRT',
            'return_url' => $this->sanitizeReturnUrl($returnUrl),
            'version' => 1,
        ]);

        try {
            $result = $this->provider->requestPayment(
                amountTomans: $amount,
                // order_number is the stable, unique business identifier of the order; the
                // gateway orderId must never be the human-readable description.
                orderId: (string) $order->order_number,
                description: 'سفارش '.$order->order_number,
                callbackUrl: $this->callbackUrl(),
                mobile: $customer->normalized_phone,
            );

            $payment->forceFill([
                'authority' => $result['authority'],
                'status' => PaymentStatus::Redirected,
                'expires_at' => $result['expires_at'],
            ]);
            $payment->bumpVersion();
            $payment->save();

            PaymentAttempt::query()->create([
                'payment_id' => $payment->id,
                'attempt_type' => PaymentAttemptType::Request,
                'provider_ref' => $result['authority'],
                'success' => true,
                'created_at' => Carbon::now('UTC'),
            ]);

            $this->auditLogger->record(
                action: 'payment.requested',
                resourceType: 'payment',
                resourceId: (string) $payment->id,
                after: ['order_id' => $order->id, 'authority' => $result['authority'], 'amount' => $amount],
                actor: $actor,
            );

            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'redirect',
                    'redirect_url' => $result['redirect_url'],
                    'authority' => $result['authority'],
                ],
            ];
        } catch (Throwable $e) {
            $payment->forceFill([
                'status' => PaymentStatus::Failed,
                'failed_at' => Carbon::now('UTC'),
            ]);
            $payment->bumpVersion();
            $payment->save();

            PaymentAttempt::query()->create([
                'payment_id' => $payment->id,
                'attempt_type' => PaymentAttemptType::Request,
                'success' => false,
                'error_message' => substr($e->getMessage(), 0, 500),
                'created_at' => Carbon::now('UTC'),
            ]);

            Log::warning('Payment provider request failed.', [
                'payment_id' => $payment->id,
                'order_id' => $order->id,
            ]);

            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'payment_required',
                    'message' => 'Payment provider is temporarily unavailable. Please try again.',
                ],
            ];
        }
    }

    public function getOwnedPayment(Payment $payment, Customer $customer): Payment
    {
        if ($payment->customer_id !== $customer->id) {
            throw new HttpException(403, 'Payment does not belong to this customer.');
        }

        return $payment;
    }

    /**
     * @return array{payment: ?Payment, outcome: string}
     */
    public function handleZarinpalCallback(string $authority, string $status): array
    {
        return $this->completeCallback($authority, $status !== 'OK', 'Provider returned non-OK status.');
    }

    /**
     * @return array{payment: ?Payment, outcome: string}
     */
    public function handleZibalCallback(string $trackId): array
    {
        // Zibal's redirect carries success/status flags, but they are never trusted here:
        // verifyWithProvider() settles only when /v1/verify returns a matching amount.
        return $this->completeCallback($trackId, false, 'Provider returned non-OK status.');
    }

    /**
     * @return array{payment: ?Payment, outcome: string}
     */
    private function completeCallback(string $authority, bool $providerFailed, string $failureMessage): array
    {
        return DB::transaction(function () use ($authority, $providerFailed, $failureMessage): array {
            $payment = Payment::query()->where('authority', $authority)->lockForUpdate()->first();

            if ($payment === null) {
                return ['payment' => null, 'outcome' => 'not_found'];
            }

            if ($payment->status === PaymentStatus::Paid) {
                return ['payment' => $payment, 'outcome' => 'already_paid'];
            }

            if (! in_array($payment->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                return ['payment' => $payment, 'outcome' => $payment->status->value];
            }

            if ($providerFailed) {
                $payment->forceFill(['status' => PaymentStatus::Failed, 'failed_at' => Carbon::now('UTC')]);
                $payment->bumpVersion();
                $payment->save();

                PaymentAttempt::query()->create([
                    'payment_id' => $payment->id,
                    'attempt_type' => PaymentAttemptType::Verify,
                    'success' => false,
                    'error_message' => $failureMessage,
                    'created_at' => Carbon::now('UTC'),
                ]);

                return ['payment' => $payment, 'outcome' => 'failed'];
            }

            try {
                $result = $this->verifyWithProvider($payment);
            } catch (Throwable $e) {
                // A transport failure or provider outage is not a payment decision: keep the
                // payment reconcilable instead of failing it.
                $this->recordFailedAttempt($payment, PaymentAttemptType::Verify, $e->getMessage());
                Log::warning('Payment verify failed transiently; payment left pending.', ['payment_id' => $payment->id]);

                return ['payment' => $payment, 'outcome' => 'pending'];
            }

            // `review_required` covers amount discrepancies and refund states: financial
            // facts that neither settle nor fail a payment on their own.
            if (in_array($result['state'], ['unknown', 'review_required'], true)) {
                Log::warning('Payment verify was inconclusive or needs review; payment left pending.', [
                    'payment_id' => $payment->id,
                    'provider_code' => $result['code'],
                    'state' => $result['state'],
                ]);

                return ['payment' => $payment, 'outcome' => 'pending'];
            }

            if (! $result['ok']) {
                $this->recordFailedAttempt($payment, PaymentAttemptType::Verify, 'Provider reported an unsuccessful payment.');
                $this->markFailed($payment);

                return ['payment' => $payment, 'outcome' => 'failed'];
            }

            $this->markPaid($payment, $result);

            return ['payment' => $payment, 'outcome' => 'paid'];
        });
    }

    public function reconcilePending(int $olderThanMinutes = 15): int
    {
        $threshold = Carbon::now('UTC')->subMinutes($olderThanMinutes);
        $count = 0;

        Payment::query()
            ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
            ->whereNotNull('authority')
            ->where('created_at', '<=', $threshold)
            ->chunkById(50, function ($payments) use (&$count): void {
                foreach ($payments as $payment) {
                    $this->reconcileOne($payment);
                    $count++;
                }
            });

        return $count;
    }

    public function resultRedirectUrl(Payment $payment, string $outcome): string
    {
        $base = $payment->return_url ?? $this->defaultReturnUrl($payment);
        $separator = str_contains($base, '?') ? '&' : '?';

        return $base.$separator.'payment='.$outcome.'&order_id='.$payment->order_id;
    }

    private function reconcileOne(Payment $payment): void
    {
        DB::transaction(function () use ($payment): void {
            $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->first();
            if ($locked === null || ! in_array($locked->status, [PaymentStatus::Pending, PaymentStatus::Redirected], true)) {
                return;
            }

            try {
                $inquiry = $this->provider->inquiryPayment((string) $locked->authority);
            } catch (Throwable) {
                Log::warning('Payment inquiry failed; payment left pending.', ['payment_id' => $locked->id]);

                return;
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

            if ($inquiry['supported']) {
                if ($inquiry['state'] === 'failed') {
                    $this->markFailed($locked);

                    return;
                }

                if ($inquiry['state'] === 'pending') {
                    if ($locked->expires_at !== null && $locked->expires_at->isPast()) {
                        $locked->forceFill(['status' => PaymentStatus::Expired]);
                        $locked->bumpVersion();
                        $locked->save();
                    }

                    return;
                }

                // Only `paid` and `verify_required` move on to verify. Inquiry by itself,
                // including Zibal status 1, never settles a payment.
                if (! in_array($inquiry['state'], ['paid', 'verify_required'], true)) {
                    return;
                }
            }

            try {
                $result = $this->verifyWithProvider($locked);
            } catch (Throwable) {
                Log::warning('Payment reconcile verify failed; payment left pending.', ['payment_id' => $locked->id]);

                return;
            }

            if ($result['ok']) {
                $this->markPaid($locked, $result);

                return;
            }

            // Only a documented decline fails the payment; `unknown` and `review_required`
            // (amount mismatch, refunds) stay open for the next reconciliation.
            if ($result['state'] === 'unpaid') {
                $this->markFailed($locked);
            }
        });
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
    private function markPaid(Payment $payment, array $result): void
    {
        $payment->forceFill([
            'status' => PaymentStatus::Paid,
            'ref_id' => $result['ref_id'],
            'card_pan' => $result['card_pan'],
            'paid_at' => Carbon::now('UTC'),
        ]);
        $payment->bumpVersion();
        $payment->save();

        $this->auditLogger->record(
            action: 'payment.paid',
            resourceType: 'payment',
            resourceId: (string) $payment->id,
            after: ['order_id' => $payment->order_id, 'ref_id' => $result['ref_id']],
        );
    }

    private function markFailed(Payment $payment): void
    {
        $payment->forceFill([
            'status' => PaymentStatus::Failed,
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

    private function providerName(): string
    {
        $driver = (string) config('otragh.payment.driver', 'fake');

        return in_array($driver, ['zibal', 'zarinpal'], true) ? $driver : 'fake';
    }

    private function callbackUrl(): string
    {
        $driver = $this->providerName();
        $configured = (string) config('services.'.$driver.'.callback_url', '');

        if ($configured !== '') {
            return $configured;
        }

        $path = $driver === 'zibal'
            ? '/api/v1/payments/zibal/callback'
            : '/api/v1/payments/zarinpal/callback';

        return rtrim((string) config('app.url'), '/').$path;
    }

    private function sanitizeReturnUrl(?string $returnUrl): ?string
    {
        if ($returnUrl === null || $returnUrl === '') {
            return null;
        }

        $host = parse_url($returnUrl, PHP_URL_HOST);
        $allowed = (array) config('services.'.$this->providerName().'.allowed_return_hosts', []);

        if ($host === null || ($allowed !== [] && ! in_array($host, $allowed, true))) {
            return null;
        }

        return $returnUrl;
    }

    private function defaultReturnUrl(Payment $payment): string
    {
        return rtrim((string) config('app.url'), '/').'/orders/'.$payment->order_id;
    }
}
