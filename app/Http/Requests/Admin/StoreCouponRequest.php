<?php

namespace App\Http\Requests\Admin;

use App\Models\Coupon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCouponRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Coupon::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:64', 'unique:coupons,code'],
            'type' => ['required', Rule::in(['percent', 'fixed', 'free_delivery'])],
            'value' => ['required', 'integer', 'min:0'],
            'minimum_subtotal' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'starts_at' => ['sometimes', 'nullable', 'date'],
            'ends_at' => ['sometimes', 'nullable', 'date', 'after_or_equal:starts_at'],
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

    protected function prepareForValidation(): void
    {
        if ($this->has('code')) {
            $this->merge(['code' => strtoupper(trim((string) $this->input('code')))]);
        }
    }
}
