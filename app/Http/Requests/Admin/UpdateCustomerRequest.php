<?php

namespace App\Http\Requests\Admin;

use App\Enums\CustomerGender;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCustomerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('update', $this->route('customer')) ?? false;
    }

    public function rules(): array
    {
        return [
            'version' => ['required', 'integer', 'min:1'],
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['sometimes', 'string', 'max:32'],
            'birth_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before:today'],
            'gender' => ['sometimes', 'nullable', Rule::enum(CustomerGender::class)],
            'customer_code' => ['sometimes', 'nullable', 'string', 'max:10'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'customer_source' => ['sometimes', 'nullable', Rule::in(['snappfood', 'direct'])],
            'address' => ['sometimes', 'array'],
            'address.label' => ['sometimes', 'nullable', 'string', 'max:64'],
            'address.recipient_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'address.recipient_phone' => ['sometimes', 'nullable', 'string', 'max:32'],
            'address.address_line' => ['required_with:address', 'string', 'max:1000'],
        ];
    }
}
