<?php

namespace App\Models;

use App\Enums\SmsMessageStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $payment_link_id
 * @property int $order_id
 * @property int|null $customer_id
 * @property string $normalized_phone
 * @property string|null $body
 * @property SmsMessageStatus $status
 * @property string|null $provider_message_id
 * @property float|null $cost
 * @property string|null $failure_reason
 * @property Carbon|null $sent_at
 */
class PaymentLinkSmsMessage extends Model
{
    protected $fillable = [
        'payment_link_id',
        'order_id',
        'customer_id',
        'normalized_phone',
        'body',
        'status',
        'provider_message_id',
        'cost',
        'failure_reason',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => SmsMessageStatus::class,
            'cost' => 'float',
            'sent_at' => 'datetime',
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
}
