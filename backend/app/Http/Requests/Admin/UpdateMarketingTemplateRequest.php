<?php

namespace App\Http\Requests\Admin;

use App\Models\Coupon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMarketingTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Coupon::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:120'],
            'message' => ['sometimes', 'required', 'string', 'min:5', 'max:700'],
            'mode' => ['sometimes', Rule::in(['coupon', 'sms'])],
            'discount_type' => ['sometimes', 'nullable', Rule::in(['percent', 'fixed'])],
            'discount_value' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:1000000000'],
            'valid_days' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:90'],
            'segment' => ['sometimes', 'nullable', Rule::in(['all', 'birthday_today', 'loyal', 'inactive', 'churn'])],
        ];
    }
}
