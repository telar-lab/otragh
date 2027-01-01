<?php

namespace App\Http\Requests\Admin;

use App\Services\Finance\OrderRefundService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RecordOrderRefundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manage', $this->route('order')) ?? false;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:1'],
            'tender' => ['required', 'string', Rule::in(OrderRefundService::TENDERS)],
            'reason' => ['required', 'string', 'min:3', 'max:500'],
            'reference' => ['sometimes', 'nullable', 'string', 'max:128'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'provider' => ['sometimes', 'nullable', 'string', 'max:64'],
            'provider_ref' => ['sometimes', 'nullable', 'string', 'max:128'],
            'payment_id' => ['sometimes', 'nullable', 'integer', 'exists:payments,id'],
            'refunded_at' => ['sometimes', 'nullable', 'date'],
            'idempotency_key' => ['sometimes', 'nullable', 'string', 'max:128'],
        ];
    }
}
