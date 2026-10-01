<?php

namespace App\Http\Requests\Admin;

use App\Models\StoreSetting;
use Illuminate\Foundation\Http\FormRequest;

class RunPrelaunchResetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('prelaunchReset', StoreSetting::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'confirmation' => ['required', 'string'],
            'backup_acknowledged' => ['required', 'accepted'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $confirmation = trim((string) $this->input('confirmation', ''));
            if ($confirmation !== 'ریست' && mb_strtoupper($confirmation) !== 'RESET') {
                $validator->errors()->add('confirmation', 'Type RESET or ریست to confirm.');
            }
        });
    }
}
