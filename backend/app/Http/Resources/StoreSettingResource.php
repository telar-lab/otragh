<?php

namespace App\Http\Resources;

use App\Models\StoreSetting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin StoreSetting */
class StoreSettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'store_name' => $this->store_name,
            'phone' => $this->phone,
            'address' => $this->address,
            'working_hours' => $this->working_hours,
            'is_open' => $this->is_open,
            'online_ordering_enabled' => $this->online_ordering_enabled,
            'tax_enabled' => $this->tax_enabled,
            'tax_percent' => $this->tax_percent,
            'delivery_fee' => $this->delivery_fee,
            'packaging_prices' => $this->packaging_prices ?? ['none' => 0, 'simple' => 50000, 'special' => 150000],
            'free_delivery_enabled' => $this->free_delivery_enabled,
            'free_delivery_minimum_subtotal' => $this->free_delivery_minimum_subtotal,
            'service_area_mode' => $this->service_area_mode->value,
            'service_areas' => $this->service_areas ?? [],
            'display_money_unit' => $this->display_money_unit->value,
            'daily_capacity' => $this->daily_capacity,
            'preorder_enabled' => $this->preorder_enabled,
            'preorder_horizon_days' => $this->preorder_horizon_days,
            'customer_churn_days' => $this->customer_churn_days ?? 90,
            'customer_churn_min_orders' => $this->customer_churn_min_orders ?? 3,
            'preorder_slots' => $this->preorder_slots ?? [],
            'preorder_cutoffs' => $this->preorder_cutoffs,
            'preorder_capacities' => $this->preorder_capacities,
            'status_message' => $this->status_message,
            'version' => $this->version,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
