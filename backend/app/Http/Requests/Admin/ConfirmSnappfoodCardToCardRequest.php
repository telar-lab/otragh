<?php

namespace App\Http\Requests\Admin;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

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
            'reason' => ['required', 'string', 'min:3', 'max:500'],
            'reference' => ['sometimes', 'nullable', 'string', 'max:64'],
        ];
    }

    protected function passedValidation(): void
    {
        $key = $this->header('Idempotency-Key');
        if (! is_string($key) || trim($key) === '' || strlen($key) > 191) {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['A valid Idempotency-Key header (1–191 characters) is required.'],
            ]);
        }
    }
}
