<?php

namespace App\Models;

use App\Enums\PaymentStatus;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $order_id
 * @property int|null $payment_link_id
 * @property int|null $active_order_id
 * @property int $customer_id
 * @property string $provider
 * @property PaymentStatus $status
 * @property int $amount
 * @property string $currency
 * @property string|null $authority
 * @property string|null $ref_id
 * @property string|null $card_pan
 * @property string|null $return_url
 * @property string|null $redirect_url
 * @property string $request_state
 * @property Carbon|null $request_started_at
 * @property Carbon|null $request_completed_at
 * @property Carbon|null $recheck_claimed_at
 * @property Carbon|null $last_rechecked_at
 * @property Carbon|null $review_required_at
 * @property Carbon|null $paid_at
 * @property Carbon|null $failed_at
 * @property Carbon|null $expires_at
 * @property int $version
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Order|null $order
 * @property-read PaymentLink|null $paymentLink
 * @property-read Customer|null $customer
 * @property-read Collection<int, PaymentAttempt> $attempts
 */
class Payment extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'order_id',
        'payment_link_id',
        'active_order_id',
        'customer_id',
        'provider',
        'status',
        'amount',
        'currency',
        'authority',
        'ref_id',
        'card_pan',
        'return_url',
        'redirect_url',
        'request_state',
        'request_started_at',
        'request_completed_at',
        'recheck_claimed_at',
        'last_rechecked_at',
        'review_required_at',
        'paid_at',
        'failed_at',
        'expires_at',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'status' => PaymentStatus::class,
            'amount' => 'integer',
            'paid_at' => 'datetime',
            'failed_at' => 'datetime',
            'expires_at' => 'datetime',
            'request_started_at' => 'datetime',
            'request_completed_at' => 'datetime',
            'recheck_claimed_at' => 'datetime',
            'last_rechecked_at' => 'datetime',
            'review_required_at' => 'datetime',
            'version' => 'integer',
        ];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<PaymentLink, $this> */
    public function paymentLink(): BelongsTo
    {
        return $this->belongsTo(PaymentLink::class);
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return HasMany<PaymentAttempt, $this> */
    public function attempts(): HasMany
    {
        return $this->hasMany(PaymentAttempt::class);
    }
}
