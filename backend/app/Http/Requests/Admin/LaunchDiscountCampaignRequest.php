<?php

namespace App\Http\Requests\Admin;

use App\Enums\CouponType;
use App\Enums\CustomerGender;
use App\Models\Coupon;
use App\Models\SmsCampaign;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class LaunchDiscountCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null
            && $user->can('create', Coupon::class)
            && $user->can('create', SmsCampaign::class);
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:120'],
            'include_coupon' => ['sometimes', 'boolean'],
            'type' => ['sometimes', Rule::enum(CouponType::class)],
            'value' => ['nullable', 'integer', 'min:1'],
            'valid_days' => ['sometimes', 'integer', 'min:1', 'max:90'],
            'message' => ['required', 'string', 'min:5', 'max:700'],
            'target' => ['required', 'array'],
            'target.mode' => ['required', Rule::in(['all', 'filter', 'selected'])],
            'target.customer_ids' => ['required_if:target.mode,selected', 'array', 'min:1', 'max:2000'],
            'target.customer_ids.*' => ['integer', 'distinct'],
            'target.gender' => ['sometimes', 'nullable', Rule::enum(CustomerGender::class)],
            'target.birthday_today' => ['sometimes', 'boolean'],
            'target.segment' => ['sometimes', 'nullable', Rule::in(['all', 'birthday_today', 'loyal', 'inactive', 'churn'])],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $includeCoupon = filter_var($this->input('include_coupon', true), FILTER_VALIDATE_BOOLEAN);
            if (! $includeCoupon) {
                return;
            }

            if ($this->input('value') === null || $this->input('value') === '') {
                $validator->errors()->add('value', 'مقدار تخفیف را وارد کنید.');
            }

            $type = (string) $this->input('type', CouponType::Percent->value);
            $value = (int) $this->input('value', 0);

            if ($type === CouponType::Percent->value && $value > 100) {
                $validator->errors()->add('value', 'درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.');
            }

            if ($type === CouponType::Fixed->value && $value > 1000000000) {
                $validator->errors()->add('value', 'مبلغ تخفیف بیش از حد مجاز است.');
            }
        });
    }
}
