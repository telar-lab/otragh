<?php

namespace App\Http\Requests\Admin;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAdminOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->isAdmin() && $user->can('create', Order::class);
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => ['required', 'integer', 'exists:menu_items,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:100'],
            'items.*.options' => ['sometimes', 'array', 'max:20'],
            'items.*.options.*.value_id' => ['required', 'integer', 'exists:menu_item_option_values,id'],
            'discount' => ['sometimes', 'integer', 'min:0'],
            'coupon_code' => ['sometimes', 'nullable', 'string', 'max:64'],
            'payment_method' => ['required', Rule::in(['online', 'pos', 'cash', 'card_to_card'])],
            'settlement_terms' => ['sometimes', Rule::in(['immediate', 'deferred'])],
            'initial_payment' => ['sometimes', 'integer', 'min:0'],
            'is_snappfood' => ['sometimes', 'boolean'],
            'delivery_fee' => ['sometimes', 'integer', 'min:0'],
            'delivery_type' => ['sometimes', Rule::in(['pickup', 'delivery'])],
            'packaging_type' => ['sometimes', Rule::in(['none', 'simple', 'special'])],
            'packaging_fee' => ['sometimes', 'integer', 'min:0'],
            'delivery_address' => ['required_if:delivery_type,delivery', 'array'],
            'delivery_address.label' => ['sometimes', 'nullable', 'string', 'max:120'],
            'delivery_address.recipient_name' => ['required_if:delivery_type,delivery', 'string', 'max:120'],
            'delivery_address.recipient_phone' => ['required_if:delivery_type,delivery', 'string', 'max:32'],
            'delivery_address.address_line' => ['required_if:delivery_type,delivery', 'string', 'max:2000'],
            'delivery_address.postal_code' => ['sometimes', 'nullable', 'string', 'max:20'],
            'delivery_address.latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'delivery_address.longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'delivery_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'delivery_slot_id' => ['sometimes', 'nullable', 'string', 'max:64'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $isSnappfood = filter_var($this->input('is_snappfood', false), FILTER_VALIDATE_BOOLEAN);
            $method = (string) $this->input('payment_method');

            if ($isSnappfood && $method !== 'online') {
                $validator->errors()->add('payment_method', 'A Snappfood order must use the online payment classification.');
            }

            if ($isSnappfood && $this->input('settlement_terms') === 'deferred') {
                $validator->errors()->add('settlement_terms', 'A Snappfood order cannot be created as a deferred invoice.');
            }

            $initialPayment = (int) $this->input('initial_payment', 0);
            if ($initialPayment > 0 && $this->input('settlement_terms', 'immediate') !== 'deferred') {
                $validator->errors()->add('initial_payment', 'مبلغ پرداختی اولیه فقط برای فاکتور نسیه (دریافت بعدی) قابل ثبت است.');
            }

            if ($method === 'card_to_card') {
                $validator->errors()->add('payment_method', 'Card-to-Card is only available through the public invoice-link receipt flow, not POS order creation.');
            }

            if (! $this->headers->has('Idempotency-Key') || ! is_string($this->header('Idempotency-Key')) || $this->header('Idempotency-Key') === '') {
                $validator->errors()->add('Idempotency-Key', 'Idempotency-Key header is required.');
            }
        });
    }
}
