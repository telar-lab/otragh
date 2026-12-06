<?php

namespace App\Models;

use App\Enums\ClubVoucherSource;
use App\Enums\ClubVoucherStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property-read Customer|null $customer
 * @property int $id
 * @property string $public_code
 * @property int $customer_id
 * @property int|null $club_offer_id
 * @property int|null $coupon_id
 * @property ClubVoucherSource $source
 * @property ClubVoucherStatus $status
 * @property Carbon $expires_at
 * @property Carbon|null $used_at
 * @property int|null $used_order_id
 * @property Carbon|null $reminded_at
 * @property string|null $issued_reason
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubVoucher extends Model
{
    protected $fillable = [
        'public_code',
        'customer_id',
        'club_offer_id',
        'coupon_id',
        'source',
        'status',
        'expires_at',
        'used_at',
        'used_order_id',
        'reminded_at',
        'issued_reason',
    ];

    protected function casts(): array
    {
        return [
            'source' => ClubVoucherSource::class,
            'status' => ClubVoucherStatus::class,
            'expires_at' => 'datetime',
            'used_at' => 'datetime',
            'reminded_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(ClubOffer::class, 'club_offer_id');
    }

    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    public function isRedeemable(): bool
    {
        return $this->status === ClubVoucherStatus::Issued && $this->expires_at->isFuture();
    }
}
