<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $payment_link_id
 * @property int $order_id
 * @property int $customer_id
 * @property int|null $active_payment_link_id
 * @property int|null $payment_id
 * @property string $status
 * @property int $amount
 * @property string $currency
 * @property string $transfer_reference
 * @property string $idempotency_key
 * @property string $receipt_path
 * @property int|null $reviewed_by_user_id
 * @property string|null $review_reason
 * @property Carbon $submitted_at
 * @property Carbon|null $reviewed_at
 * @property-read PaymentLink|null $paymentLink
 * @property-read Order|null $order
 * @property-read Customer|null $customer
 * @property-read Payment|null $payment
 * @property-read User|null $reviewedBy
 */
class CardToCardSubmission extends Model
{
    protected $fillable = [
        'payment_link_id',
        'order_id',
        'customer_id',
        'active_payment_link_id',
        'payment_id',
        'status',
        'amount',
        'currency',
        'transfer_reference',
        'idempotency_key',
        'receipt_path',
        'reviewed_by_user_id',
        'review_reason',
        'submitted_at',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<PaymentLink, $this> */
    public function paymentLink(): BelongsTo
    {
        return $this->belongsTo(PaymentLink::class);
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<Payment, $this> */
    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    /** @return BelongsTo<User, $this> */
    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_user_id');
    }
}
