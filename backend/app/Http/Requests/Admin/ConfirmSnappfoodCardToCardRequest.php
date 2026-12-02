<?php

namespace App\Http\Requests\Admin;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;

class ConfirmSnappfoodCardToCardRequest extends FormRequest
{
    public function authorize(): bool
    {
        $order = $this->route('order');

        return $order instanceof Order
            && ($this->user()?->can('manage', $order) ?? false);
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', 'min:3', 'max:500', 'regex:/\\S/u'],
            'reference' => [
                'sometimes',
                'nullable',
                'string',
                'max:64',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (is_string($value) && $this->isLikelyPaymentCardNumber($value)) {
                        $fail('Do not store a payment card number as a bank reference.');
                    }
                },
            ],
        ];
    }

    private function isLikelyPaymentCardNumber(string $value): bool
    {
        $compact = preg_replace('/[\\s-]+/', '', trim($value));

        if (! is_string($compact) || ! ctype_digit($compact) || strlen($compact) < 13 || strlen($compact) > 19) {
            return false;
        }

        // Luhn check catches PAN-like values while allowing ordinary numeric bank trace IDs.
        $sum = 0;
        $double = false;
        for ($index = strlen($compact) - 1; $index >= 0; $index--) {
            $digit = (int) $compact[$index];
            if ($double) {
                $digit *= 2;
                if ($digit > 9) {
                    $digit -= 9;
                }
            }
            $sum += $digit;
            $double = ! $double;
        }

        return $sum % 10 === 0;
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $key = $this->header('Idempotency-Key');
            if (! is_string($key) || trim($key) === '' || strlen($key) > 191) {
                $validator->errors()->add(
                    'Idempotency-Key',
                    'A valid Idempotency-Key header (1–191 characters) is required.',
                );
            }
        });
    }
}
