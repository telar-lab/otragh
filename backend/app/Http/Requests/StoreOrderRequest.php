<?php

namespace App\Http\Requests;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Order::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'quote_token' => ['required', 'uuid'],
            'address_id' => ['required_without:delivery_address', 'nullable', 'integer', 'exists:customer_addresses,id'],
            'delivery_address' => ['required_without:address_id', 'nullable', 'array'],
            'delivery_address.recipient_name' => ['required_with:delivery_address', 'string', 'max:120'],
            'delivery_address.recipient_phone' => ['required_with:delivery_address', 'string', 'max:32'],
            'delivery_address.address_line' => ['required_with:delivery_address', 'string', 'max:1000'],
            'delivery_address.label' => ['sometimes', 'nullable', 'string', 'max:64'],
            'delivery_address.postal_code' => ['sometimes', 'nullable', 'string', 'max:20'],
            'payment_method' => ['required', Rule::in(['online', 'pos', 'cash'])],
            'accepted_terms_version' => ['required', 'integer', 'min:1'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (! $this->headers->has('Idempotency-Key') || ! is_string($this->header('Idempotency-Key')) || $this->header('Idempotency-Key') === '') {
                $validator->errors()->add('Idempotency-Key', 'Idempotency-Key header is required.');
            }
        });
    }
}
