<?php

namespace App\Http\Requests\Admin;

use App\Models\LegalDocument;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLegalDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', LegalDocument::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(['privacy', 'online_order_terms', 'account_anonymization', 'marketing_consent'])],
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'effective_at' => ['sometimes', 'nullable', 'date'],
        ];
    }
}
