<?php

namespace App\Models;

use App\Enums\SmsMessageStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $sms_campaign_id
 * @property int|null $customer_id
 * @property int|null $order_id
 * @property int|null $coupon_id
 * @property string $normalized_phone
 * @property string|null $body
 * @property SmsMessageStatus $status
 * @property string|null $provider_message_id
 * @property float|null $cost
 * @property string|null $failure_reason
 * @property Carbon|null $sent_at
 * @property Carbon|null $delivered_at
 * @property-read SmsCampaign|null $campaign
 * @property-read Customer|null $customer
 * @property-read Coupon|null $coupon
 */
class SmsMessage extends Model
{
    use HasFactory;

    protected $fillable = [
        'sms_campaign_id',
        'customer_id',
        'order_id',
        'coupon_id',
        'normalized_phone',
        'body',
        'status',
        'provider_message_id',
        'cost',
        'failure_reason',
        'sent_at',
        'delivered_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => SmsMessageStatus::class,
            'cost' => 'float',
            'sent_at' => 'datetime',
            'delivered_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<SmsCampaign, $this> */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(SmsCampaign::class, 'sms_campaign_id');
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<Coupon, $this> */
    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }
}
