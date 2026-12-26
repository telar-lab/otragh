<?php

namespace App\Models;

use App\Enums\CouponType;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int|null $customer_id
 * @property string|null $source
 * @property string|null $label
 * @property int|null $source_order_id
 * @property CouponType $type
 * @property int $value
 * @property int|null $minimum_subtotal
 * @property Carbon|null $starts_at
 * @property Carbon|null $ends_at
 * @property bool $is_active
 * @property string $stacking_policy
 * @property string $cancellation_behavior
 * @property string $refund_behavior
 * @property int|null $max_redemptions
 * @property int|null $max_redemptions_per_customer
 * @property array<int, mixed>|null $allowed_category_ids
 * @property array<int, mixed>|null $allowed_menu_item_ids
 * @property array<int, mixed>|null $allowed_customer_segments
 * @property int $version
 * @property Carbon|null $archived_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Coupon extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'code',
        'customer_id',
        'source',
        'label',
        'source_order_id',
        'type',
        'value',
        'minimum_subtotal',
        'starts_at',
        'ends_at',
        'is_active',
        'stacking_policy',
        'cancellation_behavior',
        'refund_behavior',
        'max_redemptions',
        'max_redemptions_per_customer',
        'allowed_category_ids',
        'allowed_menu_item_ids',
        'allowed_customer_segments',
        'version',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'type' => CouponType::class,
            'value' => 'integer',
            'minimum_subtotal' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
            'max_redemptions' => 'integer',
            'max_redemptions_per_customer' => 'integer',
            'allowed_category_ids' => 'array',
            'allowed_menu_item_ids' => 'array',
            'allowed_customer_segments' => 'array',
            'version' => 'integer',
            'archived_at' => 'datetime',
            'customer_id' => 'integer',
            'source_order_id' => 'integer',
        ];
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<Order, $this> */
    public function sourceOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'source_order_id');
    }

    /** @return HasOne<SmsMessage, $this> */
    public function smsMessage(): HasOne
    {
        return $this->hasOne(SmsMessage::class, 'coupon_id');
    }

    /** @return HasMany<CouponRedemption, $this> */
    public function redemptions(): HasMany
    {
        return $this->hasMany(CouponRedemption::class);
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    public function isCurrentlyValid(?Carbon $at = null): bool
    {
        $at ??= now('UTC');

        if (! $this->is_active || $this->isArchived()) {
            return false;
        }

        if ($this->starts_at !== null && $at->lt($this->starts_at)) {
            return false;
        }

        if ($this->ends_at !== null && $at->gt($this->ends_at)) {
            return false;
        }

        return true;
    }
}
