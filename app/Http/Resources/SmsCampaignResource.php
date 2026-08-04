<?php

namespace App\Http\Resources;

use App\Models\SmsCampaign;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SmsCampaign */
class SmsCampaignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'message' => $this->message,
            'smsir_template_id' => $this->smsir_template_id,
            'segment' => $this->segment->value,
            'status' => $this->status->value,
            'scheduled_at' => $this->scheduled_at?->toIso8601String(),
            'dry_run' => $this->dry_run,
            'estimated_recipients' => $this->estimated_recipients,
            'estimated_cost' => $this->estimated_cost,
            'sent_count' => $this->sent_count,
            'failed_count' => $this->failed_count,
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancel_reason' => $this->cancel_reason,
            'version' => $this->version,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
