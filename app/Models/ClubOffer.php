<?php

namespace App\Models;

use App\Enums\CouponType;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $slug
 * @property string $title
 * @property string|null $description
 * @property string $type
 * @property int $value
 * @property int|null $min_subtotal
 * @property int $expires_days
 * @property bool $is_active
 * @property int $version
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubOffer extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'slug',
        'title',
        'description',
        'type',
        'value',
        'min_subtotal',
        'expires_days',
        'is_active',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'integer',
            'min_subtotal' => 'integer',
            'expires_days' => 'integer',
            'is_active' => 'boolean',
            'version' => 'integer',
        ];
    }

    public function couponType(): CouponType
    {
        return match ($this->type) {
            'fixed' => CouponType::Fixed,
            'free_delivery' => CouponType::FreeDelivery,
            default => CouponType::Percent,
        };
    }

    public static function activeBySlug(string $slug): ?self
    {
        /** @var self|null $offer */
        $offer = self::query()->where('slug', $slug)->where('is_active', true)->first();

        return $offer;
    }
}
