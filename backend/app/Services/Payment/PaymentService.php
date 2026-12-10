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
use Illuminate\Database\QueryException;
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
     * @return array{payment: Payment, next_action: array<string, mixed>, response_status: int}
     */
    public function startPayment(Order $order, Customer $customer, User $actor, ?string $returnUrl = null): array
    {
        if ($order->customer_id !== $customer->id) {
            throw new HttpException(403, 'Order does not belong to this customer.');
        }

        if ($order->payment_method !== PaymentMethod::Online) {
            throw new HttpException(422, 'Order is not configured for online payment.');
        }

        try {
            $reservation = DB::transaction(function () use ($order, $customer, $returnUrl): array {
                $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

                if ($lockedOrder->customer_id !== $customer->id) {
                    throw new HttpException(403, 'Order does not belong to this customer.');
                }

                if ($lockedOrder->payment_method !== PaymentMethod::Online) {
                    throw new HttpException(422, 'Order is not configured for online payment.');
                }

                if (Payment::query()->where('order_id', $lockedOrder->id)->where('status', PaymentStatus::Paid)->exists()) {
                    throw new HttpException(409, 'Order has already been paid.');
                }

                $activePayment = Payment::query()
                    ->where('active_order_id', $lockedOrder->id)
                    ->lockForUpdate()
                    ->first();

                if ($activePayment !== null) {
                    return ['payment' => $activePayment, 'created' => false];
                }

                $payment = Payment::query()->create([
                    'order_id' => $lockedOrder->id,
                    'active_order_id' => $lockedOrder->id,
                    'request_state' => 'requesting',
                    'request_started_at' => Carbon::now('UTC'),
                    'customer_id' => $customer->id,
                    'provider' => $this->providerName(),
                    'status' => PaymentStatus::Pending,
                    'amount' => (int) $lockedOrder->total_amount,
                    'currency' => 'IRT',
                    'return_url' => $this->sanitizeReturnUrl($returnUrl),
                    'version' => 1,
                ]);

                return ['payment' => $payment, 'created' => true];
            });
        } catch (QueryException $exception) {
            // The unique active_order_id index is the final race guard if a concurrent
            // request reaches the insert after the order lock is released.
            $activePayment = Payment::query()->where('active_order_id', $order->id)->first();

            if ($activePayment === null) {
                throw $exception;
            }

            return [
                'payment' => $activePayment,
                'next_action' => [
                    'type' => 'payment_required',
                    'message' => 'A payment request is already active. Do not start another payment.',
                ],
                'response_status' => 409,
            ];
        }

        /** @var Payment $payment */
        $payment = $reservation['payment'];

        if (! $reservation['created']) {
            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'payment_required',
                    'message' => 'A payment request is already active. Do not start another payment.',
                ],
                'response_status' => 409,
            ];
        }

        $amount = (int) $payment->amount;

        try {
            $result = $this->provider->requestPayment(
                amountTomans: $amount,
                description: 'سفارش '.$order->order_number,
                callbackUrl: $this->callbackUrl(),
                mobile: $customer->normalized_phone,
            );

            $payment->forceFill([
                'authority' => $result['authority'],
                'status' => PaymentStatus::Redirected,
                'request_state' => 'ready',
                'request_completed_at' => Carbon::now('UTC'),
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
                'response_status' => 201,
            ];
        } catch (Throwable $e) {
            // A timeout may happen after the provider created a session. Keep the
            // reservation active instead of risking a second charge/session on retry.
            $payment->forceFill([
                'status' => PaymentStatus::Pending,
                'request_state' => 'unknown',
                'request_completed_at' => Carbon::now('UTC'),
                'failed_at' => null,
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

            Log::warning('Payment provider request outcome is unknown; reservation retained.', [
                'payment_id' => $payment->id,
                'order_id' => $order->id,
            ]);

            return [
                'payment' => $payment,
                'next_action' => [
                    'type' => 'payment_required',
                    'message' => 'The payment request outcome could not be confirmed. Do not retry; contact support for reconciliation.',
                ],
                'response_status' => 201,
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
        return DB::transaction(function () use ($authority, $status): array {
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

            if ($status !== 'OK') {
                $payment->forceFill(['status' => PaymentStatus::Failed, 'active_order_id' => null, 'request_state' => 'terminal', 'failed_at' => Carbon::now('UTC')]);
                $payment->bumpVersion();
                $payment->save();

                PaymentAttempt::query()->create([
                    'payment_id' => $payment->id,
                    'attempt_type' => PaymentAttemptType::Verify,
                    'success' => false,
                    'error_message' => 'Provider returned non-OK status.',
                    'created_at' => Carbon::now('UTC'),
                ]);

                return ['payment' => $payment, 'outcome' => 'failed'];
            }

            $result = $this->verifyWithProvider($payment);

            if (! $result['ok']) {
                $payment->forceFill(['status' => PaymentStatus::Failed, 'active_order_id' => null, 'request_state' => 'terminal', 'failed_at' => Carbon::now('UTC')]);
                $payment->bumpVersion();
                $payment->save();

                return ['payment' => $payment, 'outcome' => 'failed'];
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

            $this->auditLogger->record(
                action: 'payment.paid',
                resourceType: 'payment',
                resourceId: (string) $payment->id,
                after: ['order_id' => $payment->order_id, 'ref_id' => $result['ref_id']],
            );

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
                $result = $this->verifyWithProvider($locked);
            } catch (Throwable) {
                Log::warning('Payment reconcile request failed.', ['payment_id' => $locked->id]);

                return;
            }

            if ($result['ok']) {
                $locked->forceFill([
                    'status' => PaymentStatus::Paid,
                    'active_order_id' => null,
                    'request_state' => 'terminal',
                    'ref_id' => $result['ref_id'],
                    'card_pan' => $result['card_pan'],
                    'paid_at' => Carbon::now('UTC'),
                ]);
            } elseif ($locked->expires_at !== null && $locked->expires_at->isPast()) {
                $locked->forceFill(['status' => PaymentStatus::Expired, 'active_order_id' => null, 'request_state' => 'terminal']);
            } else {
                return;
            }

            $locked->bumpVersion();
            $locked->save();
        });
    }

    /**
     * @return array{ok: bool, already_verified: bool, ref_id: ?string, card_pan: ?string, code: int}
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
            'created_at' => Carbon::now('UTC'),
        ]);

        return $result;
    }

    private function providerName(): string
    {
        return (string) config('otragh.payment.driver', 'fake') === 'zarinpal' ? 'zarinpal' : 'fake';
    }

    private function callbackUrl(): string
    {
        $configured = (string) config('services.zarinpal.callback_url', '');

        return $configured !== '' ? $configured : rtrim((string) config('app.url'), '/').'/api/v1/payments/zarinpal/callback';
    }

    private function sanitizeReturnUrl(?string $returnUrl): ?string
    {
        if ($returnUrl === null || $returnUrl === '') {
            return null;
        }

        $host = parse_url($returnUrl, PHP_URL_HOST);
        $allowed = (array) config('services.zarinpal.allowed_return_hosts', []);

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
