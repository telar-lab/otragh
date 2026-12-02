<?php

namespace App\Http\Requests;

use App\Models\Order;
use App\Support\PaymentReturnUrl;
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

            $returnUrl = $this->input('return_url');
            if ($returnUrl !== null && PaymentReturnUrl::sanitize(
                (string) $returnUrl,
                (array) config('services.zibal.allowed_return_hosts', []),
            ) === null) {
                $validator->errors()->add('return_url', 'The return URL must be an approved order result URL on this application or an explicitly allowed host.');
            }
        });
    }
}
