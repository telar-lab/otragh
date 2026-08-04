<?php

namespace App\Http\Requests;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;

class StartPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $order = $this->route('order');

        return $order instanceof Order && ($this->user()?->can('view', $order) ?? false);
    }

    public function rules(): array
    {
        return [
            'return_url' => ['sometimes', 'nullable', 'string', 'url', 'max:2048'],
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
