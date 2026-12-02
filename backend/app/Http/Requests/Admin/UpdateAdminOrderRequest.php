<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAdminOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manage', $this->route('order')) ?? false;
    }

    public function rules(): array
    {
        return [
            'version' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', 'min:3', 'max:500'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'manual_discount' => ['sometimes', 'integer', 'min:0'],
            'delivery_fee' => ['sometimes', 'integer', 'min:0'],
            'payment_method' => ['sometimes', Rule::in(['online', 'pos', 'cash', 'card_to_card'])],
            'is_snappfood' => ['sometimes', 'boolean'],
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*.menu_item_id' => ['required_with:items', 'integer', 'exists:menu_items,id'],
            'items.*.quantity' => ['required_with:items', 'numeric', 'gt:0', 'max:100'],
            'items.*.unit_price' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $order = $this->route('order');
            $currentMethod = $order !== null && $order->payment_method !== null
                ? $order->payment_method->value
                : null;
            $currentSnappfood = $order !== null && (bool) $order->is_snappfood;

            $method = (string) ($this->input('payment_method') ?? $currentMethod);
            $isSnappfood = $this->has('is_snappfood')
                ? filter_var($this->input('is_snappfood'), FILTER_VALIDATE_BOOLEAN)
                : $currentSnappfood;

            $sourceChanged = $this->has('is_snappfood') && $isSnappfood !== $currentSnappfood;
            if ($sourceChanged) {
                $validator->errors()->add('is_snappfood', 'Order source is immutable after POS order creation.');

                return;
            }

            $paymentClassificationChanged = ($this->has('payment_method') && $method !== $currentMethod)
                || $sourceChanged;
            $isLegacySnappfoodCardToCard = $currentSnappfood
                && $currentMethod === 'card_to_card';

            if ($isLegacySnappfoodCardToCard && $paymentClassificationChanged) {
                $validator->errors()->add('payment_method', 'Legacy Snappfood payment classification is immutable; no per-invoice reconciliation is supported.');

                return;
            }

            if ($paymentClassificationChanged && $isSnappfood && $method !== 'online') {
                $validator->errors()->add('payment_method', 'A Snappfood order must use the online payment classification.');
            }

            if ($paymentClassificationChanged && $method === 'card_to_card') {
                $validator->errors()->add('payment_method', 'Card-to-Card is only available through the public invoice-link receipt flow, not POS order edits.');
            }
        });
    }
}
