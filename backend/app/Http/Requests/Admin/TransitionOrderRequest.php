<?php

namespace App\Http\Requests\Admin;

use App\Enums\OrderStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TransitionOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manage', $this->route('order')) ?? false;
    }

    public function rules(): array
    {
        return [
            'to_status' => ['required', Rule::in([
                OrderStatus::Confirmed->value,
                OrderStatus::Completed->value,
                OrderStatus::Cancelled->value,
            ])],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
            'estimated_ready_at' => ['sometimes', 'nullable', 'date'],
        ];
    }
}
