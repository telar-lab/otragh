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
            'type' => ['sometimes', Rule::enum(CouponType::class)],
            'value' => ['required', 'integer', 'min:1'],
            'valid_days' => ['sometimes', 'integer', 'min:1', 'max:90'],
            'message' => ['required', 'string', 'min:5', 'max:700'],
            'target' => ['required', 'array'],
            'target.mode' => ['required', Rule::in(['all', 'filter', 'selected'])],
            'target.customer_ids' => ['required_if:target.mode,selected', 'array', 'min:1', 'max:2000'],
            'target.customer_ids.*' => ['integer', 'distinct'],
            'target.gender' => ['sometimes', 'nullable', Rule::enum(CustomerGender::class)],
            'target.birthday_today' => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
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
