<?php

namespace App\Http\Requests\Customer;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCustomerProfileRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->filled('birth_date')) {
            $this->merge(['birth_date' => str_replace('/', '-', $this->input('birth_date'))]);
        }
    }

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
            'phone' => ['sometimes', 'string', 'max:32'],
            'verification_token' => ['required_with:phone', 'string', 'uuid'],
        ];
    }
}
