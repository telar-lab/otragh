<?php

namespace Database\Seeders;

use App\Enums\CouponType;
use App\Models\Coupon;
use Illuminate\Database\Seeder;

class CouponSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            [
                'code' => 'BERYOON1405',
                'type' => CouponType::Percent,
                'value' => 15,
                'minimum_subtotal' => null,
            ],
            [
                'code' => 'SARI_CITY',
                'type' => CouponType::Percent,
                'value' => 10,
                'minimum_subtotal' => null,
            ],
            [
                'code' => 'WELCOME_OTRAGH',
                'type' => CouponType::Fixed,
                'value' => 25000,
                'minimum_subtotal' => 100000,
            ],
        ];

        foreach ($rows as $row) {
            Coupon::query()->updateOrCreate(
                ['code' => $row['code']],
                [
                    'type' => $row['type'],
                    'value' => $row['value'],
                    'minimum_subtotal' => $row['minimum_subtotal'],
                    'is_active' => true,
                    'stacking_policy' => 'exclusive',
                    'cancellation_behavior' => 'release_on_cancel',
                    'refund_behavior' => 'restore_eligibility',
                    'version' => 1,
                    'archived_at' => null,
                ],
            );
        }
    }
}
