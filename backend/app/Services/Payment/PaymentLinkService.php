<?php

namespace App\Services\Payment;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\CardToCardSubmission;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentLink;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

final class PaymentLinkService
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    /**
     * @return array{link: PaymentLink, token: string}
     */
    public function create(Order $order, User $actor, int $expiresInHours, ?string $note = null): array
    {
        if (! in_array($expiresInHours, [1, 6, 24, 48, 168], true)) {
            throw ValidationException::withMessages([
                'expires_in_hours' => ['مدت اعتبار لینک پرداخت معتبر نیست.'],
            ]);
        }

        return DB::transaction(function () use ($order, $actor, $expiresInHours, $note): array {
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();
            $this->assertOrderPayable($lockedOrder);

            $activePayment = Payment::query()
                ->where('active_order_id', $lockedOrder->id)
                ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
                ->lockForUpdate()
                ->first();

            if ($activePayment !== null) {
                throw ValidationException::withMessages([
                    'order' => ['برای این فاکتور یک تلاش پرداخت فعال وجود دارد؛ تا تعیین تکلیف آن لینک جدید نسازید.'],
                ]);
            }

            $paid = Payment::query()
                ->where('order_id', $lockedOrder->id)
                ->where('status', PaymentStatus::Paid)
                ->exists();

            if ($paid) {
                throw ValidationException::withMessages([
                    'order' => ['این فاکتور قبلاً پرداخت شده است.'],
                ]);
            }

            $previous = PaymentLink::query()
                ->where('active_order_id', $lockedOrder->id)
                ->lockForUpdate()
                ->first();

            if ($previous !== null) {
                $previous->forceFill([
                    'status' => 'disabled',
                    'active_order_id' => null,
                    'disabled_at' => Carbon::now('UTC'),
                    'disabled_reason' => 'Replaced by a newer payment link.',
                ])->save();
            }

            $token = Str::random(24);
            $link = PaymentLink::query()->create([
                'order_id' => $lockedOrder->id,
                'active_order_id' => $lockedOrder->id,
                'token_hash' => hash('sha256', $token),
                'token_encrypted' => Crypt::encryptString($token),
                'status' => 'active',
                'payable_amount' => (int) $lockedOrder->total_amount,
                'invoice_amount_snapshot' => (int) $lockedOrder->total_amount,
                'currency' => 'IRT',
                'note' => $note,
                'expires_at' => Carbon::now('UTC')->addHours($expiresInHours),
                'created_by_user_id' => $actor->id,
                'sms_count' => 0,
            ]);

            $this->auditLogger->record(
                action: 'payment_link.created',
                resourceType: 'payment_link',
                resourceId: (string) $link->id,
                after: [
                    'order_id' => $lockedOrder->id,
                    'payable_amount' => $link->payable_amount,
                    'expires_at' => $link->expires_at->toIso8601String(),
                ],
                actor: $actor,
            );

            return ['link' => $link, 'token' => $token];
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function adminOrderLinks(Order $order): array
    {
        $order->loadMissing(['payments.attempts']);
        $links = PaymentLink::query()
            ->where('order_id', $order->id)
            ->with(['order', 'payments.attempts'])
            ->latest('id')
            ->get();

        foreach ($links as $link) {
            $this->synchronizeLinkState($link, $order);
            $link->refresh();
        }

        $paidAmount = (int) $order->payments
            ->where('status', PaymentStatus::Paid)
            ->sum('amount');
        $remaining = max(0, (int) $order->total_amount - $paidAmount);
        $paymentStatus = $this->paymentStatus($order);

        $canCreate = in_array($order->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)
            && ! $order->is_snappfood
            && ! in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
            && $remaining > 0
            && $paymentStatus !== 'paid';

        return [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'order_status' => $order->status->value,
            'payment_status' => $paymentStatus,
            'invoice_total' => (int) $order->total_amount,
            'paid_amount' => $paidAmount,
            'remaining_amount' => $remaining,
            'currency' => 'IRT',
            'can_create_link' => $canCreate,
            'cannot_create_reason' => $canCreate ? null : $this->cannotCreateReason($order, $remaining, $paymentStatus),
            'links' => $links->map(fn (PaymentLink $link): array => $this->adminLinkPayload($link))->all(),
            'attempts' => $this->attemptPayloads($order->payments),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function createdLinkPayload(PaymentLink $link, string $token): array
    {
        $link->loadMissing(['order', 'payments.attempts']);

        return [
            ...$this->adminLinkPayload($link),
            'url' => (string) $link->token_encrypted,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function publicView(string $token): array
    {
        $link = $this->findByToken($token);
        $order = $link->order()->with(['items.options', 'payments.attempts'])->firstOrFail();
        $this->synchronizeLinkState($link, $order);
        $link->refresh();

        $latestPayment = $link->payments()->with('attempts')->latest('id')->first();

        return [
            'token_preview' => substr($link->token_hash, 0, 8).'…',
            'business_name' => (string) config('app.name', 'Otragh'),
            'business_phone' => null,
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'invoice_number' => $order->order_number,
            'payment_method' => $order->payment_method->value,
            'items' => $order->items->map(static fn ($item): array => [
                'name' => $item->name,
                'quantity' => (float) $item->quantity,
                'unit' => $item->unit->value,
                'unit_price' => (int) $item->unit_price,
                'line_subtotal' => (int) $item->line_subtotal,
            ])->values()->all(),
            'subtotal' => (int) $order->subtotal,
            'discount_amount' => (int) $order->discount_amount,
            'tax_amount' => (int) $order->tax_amount,
            'delivery_fee' => (int) $order->delivery_fee,
            'total_amount' => (int) $order->total_amount,
            'paid_amount' => $this->paidAmount($order),
            'payable_amount' => (int) $link->payable_amount,
            'currency' => 'IRT',
            'order_status' => $order->status->value,
            'link_status' => $link->status,
            'payment_status' => $this->paymentStatus($order),
            'amount_changed' => (int) $order->total_amount !== (int) $link->invoice_amount_snapshot,
            'note' => $link->note,
            'expires_at' => $link->expires_at->toIso8601String(),
            'created_at' => $link->created_at?->toIso8601String(),
            'latest_payment' => $latestPayment === null ? null : $this->publicPaymentPayload($latestPayment),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function startPayment(string $token, ?string $returnUrl, PaymentService $payments): array
    {
        $link = $this->findByToken($token);
        $order = $link->order()->with('customer')->firstOrFail();
        $this->synchronizeLinkState($link, $order);
        $link->refresh();
        $order->refresh();

        if ($order->payment_method !== PaymentMethod::Online) {
            throw new HttpException(409, 'این فاکتور برای پرداخت آنلاین زیبال تنظیم نشده است؛ از روش کارت‌به‌کارت استفاده کنید.');
        }

        if ($link->status !== 'active') {
            throw new HttpException(409, 'این لینک پرداخت فعال نیست.');
        }

        if (CardToCardSubmission::query()->where('active_payment_link_id', $link->id)->where('status', 'pending_review')->exists()) {
            throw new HttpException(409, 'درخواست کارت‌به‌کارت شما در انتظار بررسی اپراتور است؛ پرداخت آنلاین تا تعیین تکلیف آن غیرفعال است.');
        }

        if ((int) $order->total_amount !== (int) $link->invoice_amount_snapshot
            || (int) $link->payable_amount !== (int) $order->total_amount) {
            throw new HttpException(409, 'مبلغ فاکتور تغییر کرده است؛ لینک جدید دریافت کنید.');
        }

        $customer = $order->customer;
        if (! $customer instanceof Customer) {
            throw new HttpException(409, 'اطلاعات مشتری برای پرداخت کامل نیست.');
        }

        $actor = $link->createdBy;
        if (! $actor instanceof User) {
            throw new HttpException(409, 'مالک ایجادکننده لینک در دسترس نیست؛ لینک جدید بسازید.');
        }

        $safeReturnUrl = rtrim((string) config('app.url'), '/').'/pay/'.$token;

        return $payments->startPayment(
            $order,
            $customer,
            $actor,
            $safeReturnUrl,
            $link->id,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function publicStatus(string $token, ?string $trackId = null): array
    {
        $view = $this->publicView($token);
        $latest = $view['latest_payment'];

        if ($trackId !== null && ($latest === null || ! hash_equals((string) ($latest['track_id'] ?? ''), $trackId))) {
            throw new NotFoundHttpException;
        }

        return [
            'link_status' => $view['link_status'],
            'payment_status' => $view['payment_status'],
            'amount_changed' => $view['amount_changed'],
            'order_status' => $view['order_status'],
            'payable_amount' => $view['payable_amount'],
            'paid_amount' => $view['paid_amount'],
            'total_amount' => $view['total_amount'],
            'expires_at' => $view['expires_at'],
            'latest_payment' => $latest,
        ];
    }

    public function disable(PaymentLink $link, User $actor, ?string $reason = null): PaymentLink
    {
        return DB::transaction(function () use ($link, $actor, $reason): PaymentLink {
            Order::query()->whereKey($link->order_id)->lockForUpdate()->firstOrFail();
            $locked = PaymentLink::query()->whereKey($link->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'active') {
                $locked->forceFill([
                    'status' => 'disabled',
                    'active_order_id' => null,
                    'disabled_at' => Carbon::now('UTC'),
                    'disabled_reason' => $reason,
                ])->save();
            }

            $this->cancelPendingCardToCardSubmissions($locked, $reason ?: 'payment_link_disabled');

            $this->auditLogger->record(
                action: 'payment_link.disabled',
                resourceType: 'payment_link',
                resourceId: (string) $locked->id,
                after: ['status' => $locked->status, 'reason' => $reason],
                actor: $actor,
            );

            return $locked->refresh();
        });
    }

    public function findByToken(string $token): PaymentLink
    {
        if (! preg_match('/^[A-Za-z0-9]{24}$/', $token)) {
            throw new NotFoundHttpException;
        }

        $link = PaymentLink::query()
            ->where('token_hash', hash('sha256', $token))
            ->first();

        if ($link === null) {
            throw new NotFoundHttpException;
        }

        return $link;
    }

    private function assertOrderPayable(Order $order): void
    {
        if ($order->is_snappfood) {
            throw ValidationException::withMessages([
                'order' => ['برای فاکتورهای اسنپ‌فود امکان ایجاد یا ارسال لینک پرداخت اتراق وجود ندارد. پرداخت از طریق سامانه اسنپ‌فود انجام شده است.'],
            ]);
        }

        if (! in_array($order->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)) {
            throw ValidationException::withMessages([
                'order' => ['لینک پرداخت فقط برای فاکتورهای آنلاین یا کارت‌به‌کارت قابل ایجاد است.'],
            ]);
        }

        if (in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)) {
            throw ValidationException::withMessages([
                'order' => ['برای سفارش لغوشده یا باطل‌شده نمی‌توان لینک پرداخت ساخت.'],
            ]);
        }

        if ((int) $order->total_amount <= 0) {
            throw ValidationException::withMessages([
                'order' => ['مبلغ فاکتور باید بیشتر از صفر باشد.'],
            ]);
        }
    }

    private function synchronizeLinkState(PaymentLink $link, Order $order): void
    {
        if ($link->status !== 'active') {
            return;
        }

        DB::transaction(function () use ($link, $order): void {
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->first();
            $lockedLink = PaymentLink::query()->whereKey($link->id)->lockForUpdate()->first();

            if ($lockedOrder === null || $lockedLink === null || $lockedLink->status !== 'active') {
                return;
            }

            $nextStatus = null;
            if (
                $lockedOrder->is_snappfood
                || in_array($lockedOrder->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
                || ! in_array($lockedOrder->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)
            ) {
                $nextStatus = 'cancelled';
            } elseif ((int) $lockedOrder->total_amount !== (int) $lockedLink->invoice_amount_snapshot) {
                $nextStatus = 'amount_changed';
            } elseif ($lockedLink->expires_at->isPast()) {
                $nextStatus = 'expired';
            } elseif ($lockedOrder->payments()->where('status', PaymentStatus::Paid)->exists()) {
                $nextStatus = 'paid';
            }

            if ($nextStatus !== null) {
                $lockedLink->forceFill(['status' => $nextStatus, 'active_order_id' => null])->save();
                $this->cancelPendingCardToCardSubmissions($lockedLink, 'payment_link_'.$nextStatus);
            }
        });
    }

    private function cancelPendingCardToCardSubmissions(PaymentLink $link, string $reason): void
    {
        $submissions = CardToCardSubmission::query()
            ->where('active_payment_link_id', $link->id)
            ->where('status', 'pending_review')
            ->lockForUpdate()
            ->get();

        foreach ($submissions as $submission) {
            $submission->forceFill([
                'status' => 'cancelled',
                'active_payment_link_id' => null,
                'review_reason' => $reason,
                'reviewed_at' => Carbon::now('UTC'),
            ])->save();

            $this->auditLogger->record(
                action: 'card_to_card.cancelled',
                resourceType: 'card_to_card_submission',
                resourceId: (string) $submission->id,
                after: ['status' => 'cancelled', 'reason' => $reason],
            );
        }
    }

    private function paidAmount(Order $order): int
    {
        return (int) $order->payments()->where('status', PaymentStatus::Paid)->sum('amount');
    }

    private function paymentStatus(Order $order): string
    {
        if ($order->payments()->where('status', PaymentStatus::Paid)->exists()) {
            return 'paid';
        }

        $latest = $order->payments()->latest('id')->first();

        return $latest?->status->value ?? 'unpaid';
    }

    private function cannotCreateReason(Order $order, int $remaining, string $paymentStatus): string
    {
        if ($order->is_snappfood) {
            return 'این فاکتور متعلق به اسنپ‌فود است؛ پرداخت در سامانه اسنپ‌فود انجام می‌شود و لینک پرداخت اتراق برای آن مجاز نیست.';
        }
        if ($paymentStatus === 'paid') {
            return 'فاکتور پرداخت شده است.';
        }
        if ($remaining <= 0) {
            return 'مانده قابل پرداخت وجود ندارد.';
        }
        if (! in_array($order->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)) {
            return 'لینک پرداخت فقط برای فاکتورهای آنلاین یا کارت‌به‌کارت قابل ایجاد است.';
        }

        return 'وضعیت سفارش اجازه ایجاد لینک پرداخت را نمی‌دهد.';
    }

    /**
     * @return array<string, mixed>
     */
    private function adminLinkPayload(PaymentLink $link): array
    {
        $latest = $link->payments->sortByDesc('id')->first();

        return [
            'id' => $link->id,
            'order_id' => $link->order_id,
            'order_number' => $link->order?->order_number,
            'token_preview' => substr($link->token_hash, 0, 8).'…',
            'url' => $this->adminUrl($link),
            'status' => $link->status,
            'payment_status' => $latest?->status->value ?? 'unpaid',
            'invoice_total' => (int) $link->invoice_amount_snapshot,
            'paid_amount' => $latest?->status === PaymentStatus::Paid ? (int) $latest->amount : 0,
            'payable_amount' => (int) $link->payable_amount,
            'invoice_amount_snapshot' => (int) $link->invoice_amount_snapshot,
            'currency' => $link->currency,
            'note' => $link->note,
            'expires_at' => $link->expires_at->toIso8601String(),
            'created_at' => $link->created_at?->toIso8601String(),
            'updated_at' => $link->updated_at?->toIso8601String(),
            'disabled_at' => $link->disabled_at?->toIso8601String(),
            'disabled_reason' => $link->disabled_reason,
            'sms_sent_at' => $link->sms_sent_at?->toIso8601String(),
            'sms_count' => (int) $link->sms_count,
            'attempts_count' => $link->payments->count(),
            'last_attempt' => $latest === null ? null : $this->attemptPayload($latest),
            'attempts' => $link->payments->sortByDesc('id')->map(fn (Payment $payment): array => $this->attemptPayload($payment))->values()->all(),
        ];
    }

    /**
     * @param  Collection<int, Payment>  $payments
     * @return list<array<string, mixed>>
     */
    private function attemptPayloads($payments): array
    {
        return $payments->sortByDesc('id')->map(fn (Payment $payment): array => $this->attemptPayload($payment))->values()->all();
    }

    /**
     * @return array<string, mixed>
     */
    public function adminLink(PaymentLink $link): array
    {
        $link->loadMissing(['order', 'payments.attempts']);

        return $this->adminLinkPayload($link);
    }

    private function adminUrl(PaymentLink $link): ?string
    {
        if ($link->token_encrypted === null) {
            return null;
        }

        try {
            $token = Crypt::decryptString($link->token_encrypted);

            return rtrim((string) config('app.url'), '/').'/pay/'.$token;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function attemptPayload(Payment $payment): array
    {
        $attempt = $payment->attempts->sortByDesc('id')->first();

        return [
            'id' => $payment->id,
            'payment_id' => $payment->id,
            'order_id' => $payment->order_id,
            'payment_link_id' => $payment->payment_link_id,
            'gateway' => $payment->provider,
            'status' => $payment->status->value,
            'amount' => (int) $payment->amount,
            'currency' => $payment->currency,
            'track_id' => $payment->authority,
            'ref_number' => $payment->ref_id,
            'card_number' => $payment->card_pan,
            'gateway_status' => $attempt?->provider_status_code,
            'result_code' => $attempt?->provider_status_code,
            'message' => $attempt?->error_message,
            'created_at' => $payment->created_at?->toIso8601String(),
            'verified_at' => $payment->paid_at?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function publicPaymentPayload(Payment $payment): array
    {
        return [
            'id' => $payment->id,
            'gateway' => $payment->provider,
            'status' => $payment->status->value,
            'track_id' => $payment->authority,
            'ref_number' => $payment->ref_id,
            'card_number' => $payment->card_pan,
            'message' => null,
            'verified_at' => $payment->paid_at?->toIso8601String(),
            'created_at' => $payment->created_at?->toIso8601String(),
        ];
    }
}
