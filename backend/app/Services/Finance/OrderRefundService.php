<?php

namespace App\Services\Finance;

use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records completed refunds against captured payments without mutating the
 * original Payment rows. The sum of completed refunds can never exceed the
 * order's paid ledger amount.
 */
final class OrderRefundService
{
    public const TENDERS = ['cash', 'pos', 'online', 'card_to_card', 'other'];

    public function __construct(private readonly AuditLogger $auditLogger) {}

    /**
     * @param  array{amount: int, tender: string, reference?: string|null, reason: string, notes?: string|null, refunded_at?: string|null, payment_id?: int|null, provider?: string|null, provider_ref?: string|null, idempotency_key?: string|null}  $input
     * @return array{refund: Refund, created: bool}
     */
    public function record(Order $order, array $input, User $actor): array
    {
        $idempotencyKey = isset($input['idempotency_key']) && $input['idempotency_key'] !== ''
            ? (string) $input['idempotency_key']
            : null;
        $refundedAt = isset($input['refunded_at'])
            ? Carbon::parse($input['refunded_at'], 'UTC')
            : Carbon::now('UTC');

        try {
            return DB::transaction(function () use ($order, $input, $actor, $idempotencyKey, $refundedAt): array {
                $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

                if ($idempotencyKey !== null) {
                    $existing = Refund::query()
                        ->where('idempotency_key', $idempotencyKey)
                        ->lockForUpdate()
                        ->first();

                    if ($existing !== null) {
                        $this->assertReplayMatches($existing, $lockedOrder, $input, $refundedAt);

                        return ['refund' => $existing, 'created' => false];
                    }
                }

                $amount = (int) $input['amount'];
                $paid = (int) Payment::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('status', PaymentStatus::Paid)
                    ->sum('amount');
                $alreadyRefunded = (int) Refund::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('status', 'completed')
                    ->sum('amount');
                $refundable = max(0, $paid - $alreadyRefunded);

                if ($paid <= 0) {
                    throw ValidationException::withMessages([
                        'amount' => ['برای فاکتور بدون پرداخت قطعی امکان ثبت برگشت وجه وجود ندارد.'],
                    ]);
                }

                if ($amount > $refundable) {
                    throw ValidationException::withMessages([
                        'amount' => ['مبلغ برگشت از مبلغ قابل برگشت فاکتور بیشتر است.'],
                    ]);
                }

                $paymentId = isset($input['payment_id']) ? (int) $input['payment_id'] : null;
                if ($paymentId !== null) {
                    $payment = Payment::query()
                        ->whereKey($paymentId)
                        ->where('order_id', $lockedOrder->id)
                        ->where('status', PaymentStatus::Paid)
                        ->first();
                    if ($payment === null) {
                        throw ValidationException::withMessages([
                            'payment_id' => ['پرداخت انتخاب‌شده متعلق به این فاکتور یا وصول‌شده نیست.'],
                        ]);
                    }
                }

                $refund = Refund::query()->create([
                    'order_id' => $lockedOrder->id,
                    'payment_id' => $paymentId,
                    'customer_id' => $lockedOrder->customer_id,
                    'amount' => $amount,
                    'currency' => 'IRT',
                    'tender' => (string) $input['tender'],
                    'provider' => $input['provider'] ?? null,
                    'provider_ref' => $input['provider_ref'] ?? null,
                    'reference' => $input['reference'] ?? null,
                    'reason' => (string) $input['reason'],
                    'notes' => $input['notes'] ?? null,
                    'status' => 'completed',
                    'refunded_at' => $refundedAt,
                    'recorded_by_user_id' => $actor->id,
                    'idempotency_key' => $idempotencyKey,
                ]);

                $this->auditLogger->record(
                    action: 'order.refunded',
                    resourceType: 'order',
                    resourceId: (string) $lockedOrder->id,
                    before: ['paid_amount' => $paid, 'refunded_amount' => $alreadyRefunded],
                    after: [
                        'refund_id' => $refund->id,
                        'amount' => $amount,
                        'tender' => $refund->tender,
                        'refunded_amount' => $alreadyRefunded + $amount,
                        'reason' => $refund->reason,
                    ],
                    actor: $actor,
                );

                return ['refund' => $refund, 'created' => true];
            });
        } catch (QueryException $exception) {
            if ($idempotencyKey !== null) {
                $existing = Refund::query()->where('idempotency_key', $idempotencyKey)->first();
                if ($existing !== null) {
                    $this->assertReplayMatches($existing, $order, $input, $refundedAt);

                    return ['refund' => $existing, 'created' => false];
                }
            }

            throw $exception;
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listFor(Order $order): array
    {
        return Refund::query()
            ->where('order_id', $order->id)
            ->orderByDesc('refunded_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Refund $refund): array => $this->toArray($refund))
            ->all();
    }

    /**
     * @return array{paid_amount: int, refunded_amount: int, refundable_amount: int}
     */
    public function summary(Order $order): array
    {
        $paid = $order->paidAmount();
        $refunded = (int) Refund::query()
            ->where('order_id', $order->id)
            ->where('status', 'completed')
            ->sum('amount');

        return [
            'paid_amount' => $paid,
            'refunded_amount' => $refunded,
            'refundable_amount' => max(0, $paid - $refunded),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Refund $refund): array
    {
        return [
            'id' => $refund->id,
            'order_id' => $refund->order_id,
            'payment_id' => $refund->payment_id,
            'customer_id' => $refund->customer_id,
            'amount' => $refund->amount,
            'currency' => $refund->currency,
            'tender' => $refund->tender,
            'provider' => $refund->provider,
            'provider_ref' => $refund->provider_ref,
            'reference' => $refund->reference,
            'reason' => $refund->reason,
            'notes' => $refund->notes,
            'status' => $refund->status,
            'refunded_at' => $refund->refunded_at->toIso8601String(),
            'recorded_by_user_id' => $refund->recorded_by_user_id,
        ];
    }

    /**
     * @param  array<string, mixed>  $input
     */
    private function assertReplayMatches(Refund $existing, Order $order, array $input, Carbon $refundedAt): void
    {
        $paymentId = isset($input['payment_id']) ? (int) $input['payment_id'] : null;
        $samePayload = (int) $existing->order_id === (int) $order->id
            && (int) $existing->amount === (int) $input['amount']
            && (string) $existing->tender === (string) $input['tender']
            && $existing->payment_id === $paymentId
            && (string) $existing->reference === (string) ($input['reference'] ?? '')
            && (string) $existing->reason === (string) $input['reason']
            && $existing->refunded_at->timestamp === $refundedAt->timestamp;

        if (! $samePayload) {
            throw ValidationException::withMessages([
                'idempotency_key' => ['این کلید idempotency قبلاً برای درخواست متفاوتی ثبت شده است.'],
            ]);
        }
    }
}
