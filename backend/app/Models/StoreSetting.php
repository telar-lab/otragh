<?php

namespace App\Models;

use App\Enums\DisplayMoneyUnit;
use App\Enums\ServiceAreaMode;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property ServiceAreaMode $service_area_mode
 * @property DisplayMoneyUnit $display_money_unit
 */
class StoreSetting extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'store_name',
        'phone',
        'address',
        'working_hours',
        'is_open',
        'online_ordering_enabled',
        'tax_enabled',
        'tax_percent',
        'delivery_fee',
        'packaging_prices',
        'free_delivery_enabled',
        'free_delivery_minimum_subtotal',
        'service_area_mode',
        'service_areas',
        'display_money_unit',
        'daily_capacity',
        'preorder_enabled',
        'preorder_horizon_days',
        'customer_churn_days',
        'customer_churn_min_orders',
        'preorder_slots',
        'preorder_cutoffs',
        'preorder_capacities',
        'status_message',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'is_open' => 'boolean',
            'online_ordering_enabled' => 'boolean',
            'tax_enabled' => 'boolean',
            'tax_percent' => 'integer',
            'delivery_fee' => 'integer',
            'packaging_prices' => 'array',
            'free_delivery_enabled' => 'boolean',
            'free_delivery_minimum_subtotal' => 'integer',
            'service_area_mode' => ServiceAreaMode::class,
            'service_areas' => 'array',
            'display_money_unit' => DisplayMoneyUnit::class,
            'daily_capacity' => 'integer',
            'preorder_enabled' => 'boolean',
            'preorder_horizon_days' => 'integer',
            'customer_churn_days' => 'integer',
            'customer_churn_min_orders' => 'integer',
            'preorder_slots' => 'array',
            'preorder_cutoffs' => 'array',
            'preorder_capacities' => 'array',
            'version' => 'integer',
        ];
    }
}
