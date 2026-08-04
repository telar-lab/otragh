<?php

namespace App\Http\Requests\Admin;

use App\Enums\SmsCampaignSegment;
use App\Models\SmsCampaign;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSmsCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', SmsCampaign::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'message' => ['required_without:smsir_template_id', 'nullable', 'string', 'max:1000'],
            'smsir_template_id' => ['required_without:message', 'nullable', 'string', 'max:64'],
            'notification_template_id' => ['sometimes', 'nullable', 'integer', 'exists:notification_templates,id'],
            'segment' => ['required', Rule::enum(SmsCampaignSegment::class)],
            'scheduled_at' => ['sometimes', 'nullable', 'date'],
            'dry_run' => ['sometimes', 'boolean'],
        ];
    }
}
