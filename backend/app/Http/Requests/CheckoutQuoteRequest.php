<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckoutQuoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->isCustomer() && $user->customer !== null;
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => ['required', 'integer', 'exists:menu_items,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'items.*.options' => ['sometimes', 'array'],
            'items.*.options.*.value_id' => ['required_with:items.*.options', 'integer'],
            'items.*.options.*.option_id' => ['sometimes', 'integer'],
            'order_type' => ['required', Rule::in(['immediate', 'preorder'])],
            'delivery_date' => ['required_if:order_type,preorder', 'nullable', 'date'],
            'delivery_slot_id' => ['required_if:order_type,preorder', 'nullable', 'string', 'max:64'],
            'address_id' => ['sometimes', 'nullable', 'integer'],
            'delivery_address' => ['sometimes', 'nullable', 'array'],
            'coupon_code' => ['sometimes', 'nullable', 'string', 'max:64'],
            'payment_method' => ['sometimes', 'nullable', Rule::in(['online', 'pos', 'cash'])],
        ];
    }
}
