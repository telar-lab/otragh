<?php

namespace Database\Factories;

use App\Enums\DisplayMoneyUnit;
use App\Enums\ServiceAreaMode;
use App\Models\StoreSetting;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<StoreSetting> */
class StoreSettingFactory extends Factory
{
    protected $model = StoreSetting::class;

    public function definition(): array
    {
        return [
            'store_name' => 'مرغ بریان اتراق ساری',
            'phone' => '09117400281',
            'address' => 'ساری - خیابان مهدیه - قبل از چهار راه',
            'working_hours' => 'همه‌روزه از ساعت 16 الی 24',
            'is_open' => true,
            'online_ordering_enabled' => true,
            'tax_enabled' => false,
            'tax_percent' => 0,
            'delivery_fee' => 35000,
            'packaging_prices' => ['none' => 0, 'simple' => 50000, 'special' => 150000],
            'free_delivery_enabled' => true,
            'free_delivery_minimum_subtotal' => 450000,
            'service_area_mode' => ServiceAreaMode::Unrestricted,
            'service_areas' => [],
            'display_money_unit' => DisplayMoneyUnit::Toman,
            'daily_capacity' => 50,
            'preorder_enabled' => true,
            'preorder_horizon_days' => 3,
            'customer_churn_days' => 90,
            'customer_churn_min_orders' => 3,
            'preorder_slots' => [
                '۱۷:۰۰ الی ۱۸:۳۰',
                '۱۸:۳۰ الی ۲۰:۰۰',
                '۲۰:۰۰ الی ۲۱:۳۰',
            ],
            'preorder_cutoffs' => null,
            'preorder_capacities' => null,
            'status_message' => null,
            'version' => 1,
        ];
    }
}
