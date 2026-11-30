<?php

namespace App\Services\Payment;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\CardToCardSubmission;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentLink;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

final class CardToCardPaymentService
{
    public function __construct(
        private readonly PaymentLinkService $paymentLinks,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function publicOptions(PaymentLink $link): array
    {
        $order = $link->order()->firstOrFail();
        $latest = CardToCardSubmission::query()
            ->where('payment_link_id', $link->id)
            ->latest('id')
            ->first();

        $details = $this->bankDetails();
        $hasPendingReview = CardToCardSubmission::query()
            ->where('active_payment_link_id', $link->id)
            ->where('status', 'pending_review')
            ->exists();
        $hasActiveZibalPayment = Payment::query()
            ->where('order_id', $order->id)
            ->where('provider', 'zibal')
            ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
            ->exists();
        $hasPaidPayment = $order->payments()->where('status', PaymentStatus::Paid)->exists();

        $available = $details !== null
            && in_array($order->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)
            && $link->status === 'active'
            && ! $link->expires_at->isPast()
            && (int) $order->total_amount === (int) $link->invoice_amount_snapshot
            && (int) $link->payable_amount === (int) $order->total_amount
            && ! in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
            && ! $hasPendingReview
            && ! $hasActiveZibalPayment
            && ! $hasPaidPayment;

        return [
            'available' => $available,
            'bank_name' => $available ? $details['bank_name'] : null,
            'account_name' => $available ? $details['account_name'] : null,
            'card_number' => $available ? $details['card_number'] : null,
            'iban' => $available ? $details['iban'] : null,
            'submission_status' => $latest?->status,
            'submitted_at' => $latest?->submitted_at?->toIso8601String(),
        ];
    }

    public function submit(
        string $token,
        UploadedFile $receipt,
        string $transferReference,
        string $idempotencyKey,
    ): CardToCardSubmission {
        $link = $this->paymentLinks->findByToken($token);
        $existing = CardToCardSubmission::query()
            ->where('payment_link_id', $link->id)
            ->where('idempotency_key', $idempotencyKey)
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        if ($this->bankDetails() === null) {
            throw new HttpException(409, 'پرداخت کارت‌به‌کارت در حال حاضر فعال نیست.');
        }

        $receiptPath = Storage::disk('local')->putFile('card-to-card-receipts', $receipt);
        if (! is_string($receiptPath) || $receiptPath === '') {
            throw new HttpException(500, 'ذخیره رسید پرداخت ناموفق بود.');
        }

        try {
            $submission = DB::transaction(function () use ($link, $receiptPath, $transferReference, $idempotencyKey): CardToCardSubmission {
                $order = Order::query()->whereKey($link->order_id)->lockForUpdate()->firstOrFail();
                $lockedLink = PaymentLink::query()->whereKey($link->id)->lockForUpdate()->firstOrFail();
                $duplicate = CardToCardSubmission::query()
                    ->where('payment_link_id', $lockedLink->id)
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();

                if ($duplicate !== null) {
                    return $duplicate;
                }

                $this->assertLinkAcceptsCardToCard($lockedLink, $order);

                if ($order->payments()->where('status', PaymentStatus::Paid)->exists()) {
                    throw new HttpException(409, 'این فاکتور قبلاً تسویه شده است.');
                }

                $activeZibalPayment = Payment::query()
                    ->where('order_id', $order->id)
                    ->where('provider', 'zibal')
                    ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
                    ->exists();

                if ($activeZibalPayment) {
                    throw new HttpException(409, 'برای این فاکتور یک پرداخت آنلاین فعال وجود دارد؛ ابتدا همان تراکنش را تعیین تکلیف کنید.');
                }

                $pendingSubmission = CardToCardSubmission::query()
                    ->where('active_payment_link_id', $lockedLink->id)
                    ->where('status', 'pending_review')
                    ->exists();

                if ($pendingSubmission) {
                    throw new HttpException(409, 'درخواست کارت‌به‌کارت قبلی هنوز در انتظار بررسی اپراتور است.');
                }

                $submission = CardToCardSubmission::query()->create([
                    'payment_link_id' => $lockedLink->id,
                    'order_id' => $order->id,
                    'customer_id' => $order->customer_id,
                    'active_payment_link_id' => $lockedLink->id,
                    'status' => 'pending_review',
                    'amount' => (int) $lockedLink->payable_amount,
                    'currency' => $lockedLink->currency,
                    'transfer_reference' => $transferReference,
                    'idempotency_key' => $idempotencyKey,
                    'receipt_path' => $receiptPath,
                    'submitted_at' => Carbon::now('UTC'),
                ]);

                $this->auditLogger->record(
                    action: 'card_to_card.submitted',
                    resourceType: 'card_to_card_submission',
                    resourceId: (string) $submission->id,
                    after: [
                        'order_id' => $order->id,
                        'payment_link_id' => $lockedLink->id,
                        'amount' => $submission->amount,
                        'status' => $submission->status,
                    ],
                );

                return $submission;
            });
        } catch (QueryException $e) {
            Storage::disk('local')->delete($receiptPath);
            $duplicate = CardToCardSubmission::query()
                ->where('payment_link_id', $link->id)
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($duplicate !== null) {
                return $duplicate;
            }

            throw new HttpException(409, 'درخواست پرداخت کارت‌به‌کارت تکراری یا هم‌زمان است.', $e);
        } catch (Throwable $e) {
            Storage::disk('local')->delete($receiptPath);

            throw $e;
        }

        if ($submission->receipt_path !== $receiptPath) {
            Storage::disk('local')->delete($receiptPath);
        }

        return $submission;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function adminForOrder(Order $order): array
    {
        return CardToCardSubmission::query()
            ->where('order_id', $order->id)
            ->with(['reviewedBy', 'payment'])
            ->latest('id')
            ->get()
            ->map(fn (CardToCardSubmission $submission): array => $this->adminPayload($submission))
            ->values()
            ->all();
    }

    public function review(
        CardToCardSubmission $submission,
        User $actor,
        string $decision,
        string $reason,
    ): CardToCardSubmission {
        if (! $actor->isAdmin()) {
            throw new HttpException(403, 'Only an admin can review a card-to-card submission.');
        }

        return DB::transaction(function () use ($submission, $actor, $decision, $reason): CardToCardSubmission {
            $order = Order::query()->whereKey($submission->order_id)->lockForUpdate()->firstOrFail();
            $link = PaymentLink::query()->whereKey($submission->payment_link_id)->lockForUpdate()->firstOrFail();
            $locked = CardToCardSubmission::query()->whereKey($submission->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== 'pending_review') {
                throw new HttpException(409, 'این درخواست قبلاً بررسی شده است.');
            }

            if ($decision === 'approve') {
                $this->assertLinkAcceptsCardToCard($link, $order);

                if ($order->payments()->where('status', PaymentStatus::Paid)->exists()) {
                    throw new HttpException(409, 'این فاکتور قبلاً تسویه شده است.');
                }

                $activeZibalPayment = Payment::query()
                    ->where('order_id', $order->id)
                    ->where('provider', 'zibal')
                    ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
                    ->exists();

                if ($activeZibalPayment) {
                    throw new HttpException(409, 'برای این فاکتور یک پرداخت آنلاین فعال وجود دارد.');
                }

                $onlinePaymentNeedsReview = Payment::query()
                    ->where('order_id', $order->id)
                    ->where('provider', 'zibal')
                    ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
                    ->whereNotNull('review_required_at')
                    ->exists();

                if ($onlinePaymentNeedsReview) {
                    throw new HttpException(409, 'یک پرداخت آنلاین این فاکتور نیازمند بررسی مالی است؛ تا تعیین تکلیف آن امکان تسویه کارت‌به‌کارت وجود ندارد.');
                }

                $payment = Payment::query()->create([
                    'order_id' => $order->id,
                    'payment_link_id' => $link->id,
                    'customer_id' => $order->customer_id,
                    'provider' => 'card_to_card',
                    'status' => PaymentStatus::Paid,
                    'amount' => $locked->amount,
                    'currency' => $locked->currency,
                    'authority' => null,
                    'ref_id' => $locked->transfer_reference,
                    'request_state' => 'manual_settled',
                    'paid_at' => Carbon::now('UTC'),
                    'version' => 1,
                ]);

                $order->forceFill(['payment_method' => PaymentMethod::CardToCard])->save();
                $link->forceFill(['status' => 'paid', 'active_order_id' => null])->save();

                $locked->forceFill([
                    'status' => 'approved',
                    'active_payment_link_id' => null,
                    'payment_id' => $payment->id,
                    'reviewed_by_user_id' => $actor->id,
                    'review_reason' => $reason,
                    'reviewed_at' => Carbon::now('UTC'),
                ])->save();
            } elseif ($decision === 'reject') {
                $locked->forceFill([
                    'status' => 'rejected',
                    'active_payment_link_id' => null,
                    'reviewed_by_user_id' => $actor->id,
                    'review_reason' => $reason,
                    'reviewed_at' => Carbon::now('UTC'),
                ])->save();
            } else {
                throw new HttpException(422, 'Unsupported card-to-card review decision.');
            }

            $this->auditLogger->record(
                action: 'card_to_card.'.$decision,
                resourceType: 'card_to_card_submission',
                resourceId: (string) $locked->id,
                before: ['status' => 'pending_review'],
                after: [
                    'status' => $locked->status,
                    'order_id' => $order->id,
                    'payment_id' => $locked->payment_id,
                    'reason' => $reason,
                ],
                actor: $actor,
            );

            return $locked->refresh();
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function adminPayload(CardToCardSubmission $submission): array
    {
        return [
            'id' => $submission->id,
            'order_id' => $submission->order_id,
            'payment_link_id' => $submission->payment_link_id,
            'status' => $submission->status,
            'amount' => $submission->amount,
            'currency' => $submission->currency,
            'transfer_reference' => $submission->transfer_reference,
            'submitted_at' => $submission->submitted_at?->toIso8601String(),
            'reviewed_at' => $submission->reviewed_at?->toIso8601String(),
            'reviewed_by' => $submission->reviewedBy?->name,
            'review_reason' => $submission->review_reason,
            'payment_id' => $submission->payment_id,
            'receipt_url' => '/api/v1/admin/card-to-card-submissions/'.$submission->id.'/receipt',
        ];
    }

    private function assertLinkAcceptsCardToCard(PaymentLink $link, Order $order): void
    {
        if (
            ! in_array($order->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)
            || $link->status !== 'active'
            || $link->expires_at->isPast()
            || (int) $order->total_amount !== (int) $link->invoice_amount_snapshot
            || (int) $link->payable_amount !== (int) $order->total_amount
            || in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
        ) {
            throw new HttpException(409, 'این فاکتور برای پرداخت کارت‌به‌کارت فعال و معتبر نیست.');
        }
    }

    /**
     * @return array{bank_name: string, account_name: string, card_number: string, iban: string}|null
     */
    private function bankDetails(): ?array
    {
        if (! (bool) config('services.card_to_card.enabled', false)) {
            return null;
        }

        $details = [
            'bank_name' => trim((string) config('services.card_to_card.bank_name')),
            'account_name' => trim((string) config('services.card_to_card.account_name')),
            'card_number' => preg_replace('/\s+/', '', (string) config('services.card_to_card.card_number')) ?? '',
            'iban' => strtoupper(preg_replace('/\s+/', '', (string) config('services.card_to_card.iban')) ?? ''),
        ];

        foreach ($details as $value) {
            if ($value === '') {
                return null;
            }
        }

        if (! preg_match('/^\d{16}$/', $details['card_number'])) {
            return null;
        }

        if (! preg_match('/^IR\d{24}$/', $details['iban'])) {
            return null;
        }

        return $details;
    }
}
