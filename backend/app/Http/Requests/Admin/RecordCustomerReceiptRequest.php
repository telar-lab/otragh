<?php

namespace App\Http\Requests\Admin;

use App\Services\Customer\CustomerReceiptService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RecordCustomerReceiptRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->isAdmin();
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:1', 'max:10000000000'],
            'tender' => ['required', Rule::in(CustomerReceiptService::TENDERS)],
            'reference' => ['sometimes', 'nullable', 'string', 'max:128'],
            'note' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'received_at' => ['sometimes', 'nullable', 'date'],
            'idempotency_key' => ['sometimes', 'nullable', 'string', 'max:128'],
            'allocations' => ['required', 'array', 'min:1'],
            'allocations.*.order_id' => ['required', 'integer', 'exists:orders,id'],
            'allocations.*.amount' => ['required', 'integer', 'min:1'],
        ];
    }
}
