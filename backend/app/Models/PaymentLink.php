<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $order_id
 * @property int|null $active_order_id
 * @property string $token_hash
 * @property string|null $token_encrypted
 * @property string $status
 * @property int $payable_amount
 * @property int $invoice_amount_snapshot
 * @property string $currency
 * @property string|null $note
 * @property Carbon $expires_at
 * @property int|null $created_by_user_id
 * @property Carbon|null $disabled_at
 * @property string|null $disabled_reason
 * @property Carbon|null $sms_sent_at
 * @property int $sms_count
 * @property-read Order|null $order
 * @property-read User|null $createdBy
 * @property-read Collection<int, Payment> $payments
 */
class PaymentLink extends Model
{
    protected $fillable = [
        'order_id',
        'active_order_id',
        'token_hash',
        'token_encrypted',
        'status',
        'payable_amount',
        'invoice_amount_snapshot',
        'currency',
        'note',
        'expires_at',
        'created_by_user_id',
        'disabled_at',
        'disabled_reason',
        'sms_sent_at',
        'sms_count',
    ];

    protected function casts(): array
    {
        return [
            'payable_amount' => 'integer',
            'invoice_amount_snapshot' => 'integer',
            'expires_at' => 'datetime',
            'disabled_at' => 'datetime',
            'sms_sent_at' => 'datetime',
            'sms_count' => 'integer',
        ];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    /** @return HasMany<Payment, $this> */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /** @return HasMany<PaymentLinkSmsMessage, $this> */
    public function smsMessages(): HasMany
    {
        return $this->hasMany(PaymentLinkSmsMessage::class);
    }
}
