<?php

namespace Database\Factories;

use App\Enums\CouponType;
use App\Models\Coupon;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Coupon>
 */
class CouponFactory extends Factory
{
    protected $model = Coupon::class;

    public function definition(): array
    {
        return [
            'code' => strtoupper(fake()->unique()->lexify('????####')),
            'type' => CouponType::Percent,
            'value' => 10,
            'minimum_subtotal' => null,
            'is_active' => true,
            'stacking_policy' => 'exclusive',
            'cancellation_behavior' => 'release_on_cancel',
            'refund_behavior' => 'restore_eligibility',
            'version' => 1,
        ];
    }
}
