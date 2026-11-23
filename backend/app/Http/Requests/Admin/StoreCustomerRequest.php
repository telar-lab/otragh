<?php

namespace App\Http\Requests\Admin;

use App\Enums\CustomerGender;
use App\Models\Customer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCustomerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Customer::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:32'],
            'birth_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before:today'],
            'gender' => ['sometimes', 'nullable', Rule::enum(CustomerGender::class)],
            'customer_code' => ['sometimes', 'nullable', 'string', 'max:10'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'customer_source' => ['sometimes', 'nullable', Rule::in(['snappfood', 'direct'])],
            'address' => ['sometimes', 'array'],
            'address.label' => ['required_with:address', 'string', 'max:64'],
            'address.recipient_name' => ['required_with:address', 'string', 'max:120'],
            'address.recipient_phone' => ['required_with:address', 'string', 'max:32'],
            'address.address_line' => ['required_with:address', 'string', 'max:1000'],
            'address.postal_code' => ['sometimes', 'nullable', 'string', 'max:20'],
            'addresses' => ['sometimes', 'array'],
            'addresses.*.label' => ['required', 'string', 'max:64'],
            'addresses.*.recipient_name' => ['required', 'string', 'max:120'],
            'addresses.*.recipient_phone' => ['required', 'string', 'max:32'],
            'addresses.*.address_line' => ['required', 'string', 'max:1000'],
            'addresses.*.postal_code' => ['sometimes', 'nullable', 'string', 'max:20'],
            'addresses.*.is_default' => ['sometimes', 'boolean'],
        ];
    }
}
