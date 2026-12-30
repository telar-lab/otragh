<?php

namespace App\Http\Requests\Admin;

use App\Enums\DisplayMoneyUnit;
use App\Enums\ServiceAreaMode;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStoreSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        return [
            'version' => ['required', 'integer', 'min:1'],
            'store_name' => ['sometimes', 'string', 'max:160'],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string', 'max:500'],
            'working_hours' => ['nullable', 'string', 'max:255'],
            'is_open' => ['sometimes', 'boolean'],
            'online_ordering_enabled' => ['sometimes', 'boolean'],
            'tax_enabled' => ['sometimes', 'boolean'],
            'tax_percent' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'delivery_fee' => ['sometimes', 'integer', 'min:0'],
            'packaging_prices' => ['sometimes', 'array:none,simple,special'],
            'packaging_prices.none' => ['required_with:packaging_prices', 'integer', 'min:0'],
            'packaging_prices.simple' => ['required_with:packaging_prices', 'integer', 'min:0'],
            'packaging_prices.special' => ['required_with:packaging_prices', 'integer', 'min:0'],
            'free_delivery_enabled' => ['sometimes', 'boolean'],
            'free_delivery_minimum_subtotal' => ['sometimes', 'integer', 'min:0'],
            'service_area_mode' => ['sometimes', Rule::enum(ServiceAreaMode::class)],
            'service_areas' => ['nullable', 'array'],
            'display_money_unit' => ['sometimes', Rule::enum(DisplayMoneyUnit::class)],
            'daily_capacity' => ['nullable', 'integer', 'min:0'],
            'preorder_enabled' => ['sometimes', 'boolean'],
            'preorder_horizon_days' => ['sometimes', 'integer', 'min:0', 'max:30'],
            'customer_churn_days' => ['sometimes', 'integer', 'min:14', 'max:365'],
            'customer_churn_min_orders' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'preorder_slots' => ['nullable', 'array'],
            'preorder_slots.*' => ['string', 'max:120'],
            'preorder_cutoffs' => ['nullable', 'array'],
            'preorder_capacities' => ['nullable', 'array'],
            'status_message' => ['nullable', 'string', 'max:500'],
        ];
    }
}
