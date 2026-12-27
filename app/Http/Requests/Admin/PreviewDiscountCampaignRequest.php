<?php

namespace App\Http\Requests\Admin;

use App\Enums\CustomerGender;
use App\Models\Coupon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreviewDiscountCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('viewAny', Coupon::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'target' => ['required', 'array'],
            'target.mode' => ['required', Rule::in(['all', 'filter', 'selected'])],
            'target.customer_ids' => ['required_if:target.mode,selected', 'array', 'min:1', 'max:2000'],
            'target.customer_ids.*' => ['integer', 'distinct'],
            'target.gender' => ['sometimes', 'nullable', Rule::enum(CustomerGender::class)],
            'target.birthday_today' => ['sometimes', 'boolean'],
            'target.segment' => ['sometimes', 'nullable', Rule::in(['all', 'birthday_today', 'loyal', 'inactive', 'churn'])],
        ];
    }
}
