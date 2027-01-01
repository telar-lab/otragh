<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Independent refund event. A refund is money actually returned to the
 * customer; it is never inferred from voiding an invoice or from refund_method.
 *
 * @property int $id
 * @property int $order_id
 * @property int|null $payment_id
 * @property int $customer_id
 * @property int $amount
 * @property string $currency
 * @property string $tender
 * @property string|null $provider
 * @property string|null $provider_ref
 * @property string|null $reference
 * @property string $reason
 * @property string|null $notes
 * @property string $status
 * @property Carbon $refunded_at
 * @property int|null $recorded_by_user_id
 * @property string|null $idempotency_key
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Order|null $order
 * @property-read Payment|null $payment
 * @property-read Customer|null $customer
 */
class Refund extends Model
{
    protected $fillable = [
        'order_id',
        'payment_id',
        'customer_id',
        'amount',
        'currency',
        'tender',
        'provider',
        'provider_ref',
        'reference',
        'reason',
        'notes',
        'status',
        'refunded_at',
        'recorded_by_user_id',
        'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'refunded_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<Payment, $this> */
    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
