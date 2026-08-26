<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MeUpdateRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->filled('birth_date')) {
            $this->merge(['birth_date' => str_replace('/', '-', $this->input('birth_date'))]);
        }
    }

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'birth_date' => ['sometimes', 'date_format:Y-m-d'],
        ];
    }
}
