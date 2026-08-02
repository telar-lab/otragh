<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCouponRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('update', $this->route('coupon')) ?? false;
    }

    public function rules(): array
    {
        return [
            'version' => ['required', 'integer', 'min:1'],
            'type' => ['sometimes', Rule::in(['percent', 'fixed', 'free_delivery'])],
            'value' => ['sometimes', 'integer', 'min:0'],
            'minimum_subtotal' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'starts_at' => ['sometimes', 'nullable', 'date'],
            'ends_at' => ['sometimes', 'nullable', 'date'],
            'is_active' => ['sometimes', 'boolean'],
            'stacking_policy' => ['sometimes', 'string', 'max:32'],
            'cancellation_behavior' => ['sometimes', 'string', 'max:32'],
            'refund_behavior' => ['sometimes', 'string', 'max:32'],
            'max_redemptions' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'max_redemptions_per_customer' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'allowed_category_ids' => ['sometimes', 'nullable', 'array'],
            'allowed_menu_item_ids' => ['sometimes', 'nullable', 'array'],
            'allowed_customer_segments' => ['sometimes', 'nullable', 'array'],
        ];
    }
}
