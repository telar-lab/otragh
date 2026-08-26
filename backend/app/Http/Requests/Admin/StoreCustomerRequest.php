<?php

namespace App\Http\Requests\Admin;

use App\Models\Customer;
use App\Support\PhoneNormalizer;
use Closure;
use InvalidArgumentException;
use Illuminate\Foundation\Http\FormRequest;

class StoreCustomerRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->filled('birth_date')) {
            $this->merge(['birth_date' => str_replace('/', '-', $this->input('birth_date'))]);
        }
    }

    public function authorize(): bool
    {
        return $this->user()?->can('create', Customer::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:32', $this->iranianPhoneRule()],
            'birth_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'before:today'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'address' => ['sometimes', 'array'],
            'address.label' => ['required_with:address', 'string', 'max:64'],
            'address.recipient_name' => ['required_with:address', 'string', 'max:120'],
            'address.recipient_phone' => ['required_with:address', 'string', 'max:32', $this->iranianPhoneRule()],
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

    private function iranianPhoneRule(): Closure
    {
        return static function (string $attribute, mixed $value, Closure $fail): void {
            try {
                PhoneNormalizer::normalize((string) $value);
            } catch (InvalidArgumentException) {
                $fail('شماره همراه معتبر ایران وارد کنید.');
            }
        };
    }
}
