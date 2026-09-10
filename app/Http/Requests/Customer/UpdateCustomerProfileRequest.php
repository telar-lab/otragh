<?php

namespace App\Http\Requests\Customer;

use App\Enums\CustomerGender;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCustomerProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        $customer = $this->user()?->customer;

        return $customer !== null && ($this->user()?->can('update', $customer) ?? false);
    }

    public function rules(): array
    {
        return [
            'version' => ['required', 'integer', 'min:1'],
            'name' => ['sometimes', 'string', 'max:255'],
            'birth_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before:today'],
            'gender' => ['sometimes', 'nullable', Rule::enum(CustomerGender::class)],
            'phone' => ['sometimes', 'string', 'max:32'],
            'verification_token' => ['required_with:phone', 'string', 'uuid'],
        ];
    }
}
