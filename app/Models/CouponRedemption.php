<?php

namespace App\Models;

use App\Enums\CouponRedemptionStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $coupon_id
 * @property int $order_id
 * @property int $customer_id
 * @property string $code_snapshot
 * @property int $discount_amount
 * @property CouponRedemptionStatus $status
 * @property string|null $idempotency_key
 * @property Carbon $created_at
 * @property Carbon|null $released_at
 */
class CouponRedemption extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'coupon_id',
        'order_id',
        'customer_id',
        'code_snapshot',
        'discount_amount',
        'status',
        'idempotency_key',
        'created_at',
        'released_at',
    ];

    protected function casts(): array
    {
        return [
            'discount_amount' => 'integer',
            'status' => CouponRedemptionStatus::class,
            'created_at' => 'datetime',
            'released_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Coupon, $this> */
    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
