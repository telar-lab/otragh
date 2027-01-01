<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $order_number
 * @property int $customer_id
 * @property int $sales_channel_id
 * @property OrderStatus $status
 * @property OrderType $order_type
 * @property PaymentMethod $payment_method
 * @property string $settlement_terms
 * @property int $subtotal
 * @property int $discount_amount
 * @property int $tax_amount
 * @property int $delivery_fee
 * @property int $total_amount
 * @property int|null $coupon_id
 * @property string|null $coupon_code
 * @property array<string, mixed> $delivery_address_snapshot
 * @property int|null $customer_address_id
 * @property Carbon|null $delivery_date
 * @property string|null $delivery_slot_id
 * @property string|null $notes
 * @property string|null $invoice_sms_status
 * @property Carbon|null $invoice_sms_sent_at
 * @property int $invoice_sms_count
 * @property int $accepted_terms_version
 * @property int|null $accepted_terms_document_id
 * @property string $accepted_terms_hash
 * @property Carbon $accepted_terms_at
 * @property string|null $accepted_terms_ip
 * @property string|null $accepted_terms_user_agent
 * @property string|null $quote_token
 * @property int|null $feedback_rating
 * @property string|null $feedback_comment
 * @property Carbon|null $feedback_at
 * @property Carbon|null $cancelled_at
 * @property string|null $cancel_reason
 * @property Carbon|null $voided_at
 * @property string|null $void_reason
 * @property string|null $refund_method
 * @property Carbon|null $estimated_ready_at
 * @property int $version
 * @property int|null $created_by_user_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Customer|null $customer
 * @property-read SalesChannel|null $salesChannel
 * @property-read Coupon|null $coupon
 * @property-read Coupon|null $snappfoodDiscount
 * @property-read Collection<int, OrderItem> $items
 * @property-read Collection<int, OrderStatusHistory> $statusHistory
 * @property-read CouponRedemption|null $redemption
 * @property-read Collection<int, Payment> $payments
 * @property-read Collection<int, PaymentLink> $paymentLinks
 */
class Order extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'business_id',
        'order_number',
        'customer_id',
        'sales_channel_id',
        'status',
        'order_type',
        'payment_method',
        'settlement_terms',
        'is_snappfood',
        'subtotal',
        'discount_amount',
        'tax_amount',
        'delivery_fee',
        'total_amount',
        'coupon_id',
        'coupon_code',
        'delivery_address_snapshot',
        'customer_address_id',
        'delivery_date',
        'delivery_slot_id',
        'delivery_type',
        'packaging_type',
        'packaging_fee',
        'notes',
        'accepted_terms_version',
        'accepted_terms_document_id',
        'accepted_terms_hash',
        'accepted_terms_at',
        'accepted_terms_ip',
        'accepted_terms_user_agent',
        'quote_token',
        'feedback_rating',
        'feedback_comment',
        'feedback_at',
        'cancelled_at',
        'cancel_reason',
        'voided_at',
        'void_reason',
        'refund_method',
        'estimated_ready_at',
        'version',
        'created_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'order_type' => OrderType::class,
            'payment_method' => PaymentMethod::class,
            'is_snappfood' => 'boolean',
            'subtotal' => 'integer',
            'discount_amount' => 'integer',
            'tax_amount' => 'integer',
            'delivery_fee' => 'integer',
            'packaging_fee' => 'integer',
            'total_amount' => 'integer',
            'delivery_address_snapshot' => 'array',
            'delivery_date' => 'date',
            'accepted_terms_version' => 'integer',
            'accepted_terms_at' => 'datetime',
            'feedback_rating' => 'integer',
            'feedback_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'voided_at' => 'datetime',
            'estimated_ready_at' => 'datetime',
            'invoice_sms_sent_at' => 'datetime',
            'invoice_sms_count' => 'integer',
            'version' => 'integer',
        ];
    }

    /** @return BelongsTo<Business, $this> */
    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    /**
     * Scope orders to a business and require the linked customer to belong
     * to the same business. Unassigned legacy rows remain outside this scope.
     *
     * @param  Builder<Order>  $query
     * @return Builder<Order>
     */
    public function scopeForBusiness(Builder $query, int $businessId): Builder
    {
        return $query
            ->where('business_id', $businessId)
            ->whereHas('customer', static fn (Builder $customerQuery) => $customerQuery->where('business_id', $businessId));
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<SalesChannel, $this> */
    public function salesChannel(): BelongsTo
    {
        return $this->belongsTo(SalesChannel::class);
    }

    /** @return BelongsTo<Coupon, $this> */
    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    /** @return HasOne<Coupon, $this> */
    public function snappfoodDiscount(): HasOne
    {
        return $this->hasOne(Coupon::class, 'source_order_id');
    }

    /** @return HasMany<OrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /** @return HasMany<OrderStatusHistory, $this> */
    public function statusHistory(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class);
    }

    /** @return HasOne<CouponRedemption, $this> */
    public function redemption(): HasOne
    {
        return $this->hasOne(CouponRedemption::class);
    }

    /** @return HasMany<Payment, $this> */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /** @return HasMany<Refund, $this> */
    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    /** @return HasMany<PaymentLink, $this> */
    public function paymentLinks(): HasMany
    {
        return $this->hasMany(PaymentLink::class);
    }

    /**
     * Effective gateway/ledger payment status for edit rules.
     * No payment rows means unpaid (pending), not paid.
     */
    public function effectivePaymentStatus(): PaymentStatus
    {
        $payments = $this->relationLoaded('payments')
            ? $this->payments
            : $this->payments()->get();

        $paidAmount = (int) $payments->where('status', PaymentStatus::Paid)->sum('amount');
        if ($paidAmount > 0) {
            return $paidAmount >= (int) $this->total_amount
                ? PaymentStatus::Paid
                : PaymentStatus::PartiallyPaid;
        }

        $latest = $payments->sortByDesc('id')->first();
        if ($latest === null || $latest->review_required_at !== null || $latest->request_state === 'review_required') {
            return PaymentStatus::Pending;
        }

        return $latest->status;
    }

    /**
     * Sum only payments that have reached the authoritative paid ledger state.
     */
    public function paidAmount(): int
    {
        $payments = $this->relationLoaded('payments')
            ? $this->payments
            : $this->payments()->where('status', PaymentStatus::Paid)->get();

        return (int) $payments->where('status', PaymentStatus::Paid)->sum('amount');
    }

    /**
     * Legacy POS cash/card-reader invoices and historical Snappfood card-to-card rows
     * without a Payment row remain unknown. Never infer payment or auto-reconcile them.
     */
    public function hasUnreconciledLegacyPosTender(): bool
    {
        if ($this->isDeferredSettlement()) {
            return false;
        }

        $isManualTender = in_array($this->payment_method, [PaymentMethod::Cash, PaymentMethod::Pos], true)
            || ($this->payment_method === PaymentMethod::CardToCard && (bool) $this->is_snappfood);

        if (! $isManualTender) {
            return false;
        }

        $payments = $this->relationLoaded('payments')
            ? $this->payments
            : $this->payments()->get();

        if ($payments->isNotEmpty()) {
            return false;
        }

        $channel = $this->relationLoaded('salesChannel')
            ? $this->salesChannel
            : $this->salesChannel()->first();

        return $channel?->code === 'pos';
    }

    /**
     * Historical immediate POS orders classified as online but lacking any
     * Payment ledger row are not proven paid or owed. Keep them unreconciled.
     */
    public function hasUnreconciledLegacyOnlineTender(): bool
    {
        if ($this->isDeferredSettlement() || $this->payment_method !== PaymentMethod::Online) {
            return false;
        }

        $payments = $this->relationLoaded('payments')
            ? $this->payments
            : $this->payments()->get();

        if ($payments->isNotEmpty()) {
            return false;
        }

        $channel = $this->relationLoaded('salesChannel')
            ? $this->salesChannel
            : $this->salesChannel()->first();

        return $channel?->code === 'pos';
    }

    public function hasUnreconciledLegacyTender(): bool
    {
        return $this->hasUnreconciledLegacyPosTender()
            || $this->hasUnreconciledLegacyOnlineTender();
    }

    public function isDeferredSettlement(): bool
    {
        return $this->settlement_terms === 'deferred';
    }

    public function remainingAmount(): ?int
    {
        if ($this->hasUnreconciledLegacyTender()) {
            return null;
        }

        return max(0, $this->total_amount - $this->paidAmount());
    }

    /**
     * Whether the customer may safely start a new online payment attempt.
     * Active/ambiguous reservations and review-required payments must never be retried from the UI.
     */
    public function canRetryOnlinePayment(): bool
    {
        if (
            $this->payment_method !== PaymentMethod::Online
            || in_array($this->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
        ) {
            return false;
        }

        $payments = $this->relationLoaded('payments')
            ? $this->payments
            : $this->payments()->get();

        if ($payments->contains(fn (Payment $payment): bool => $payment->status === PaymentStatus::Paid)) {
            return false;
        }

        if ($payments->contains(fn (Payment $payment): bool => (int) $payment->active_order_id === (int) $this->id)) {
            return false;
        }

        $latest = $payments->sortByDesc('id')->first();

        return $latest === null
            || ($latest->review_required_at === null && $latest->request_state !== 'unknown');
    }

    /**
     * Invoice content may be edited for pending/confirmed, or completed-but-unpaid (B1).
     * Cancelled, voided, and completed+paid (C1) stay locked.
     */
    public function isInvoiceEditable(): bool
    {
        if (
            in_array($this->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
            || $this->paidAmount() > 0
        ) {
            return false;
        }

        return in_array($this->status, [
            OrderStatus::Pending,
            OrderStatus::Confirmed,
            OrderStatus::Completed,
        ], true);
    }
}
