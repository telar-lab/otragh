<?php

namespace App\Http\Resources;

use App\Models\MarketingTemplate;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MarketingTemplate */
class MarketingTemplateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'message' => $this->message,
            'mode' => $this->mode,
            'discount_type' => $this->discount_type,
            'discount_value' => $this->discount_value,
            'valid_days' => $this->valid_days,
            'segment' => $this->segment,
            'is_builtin' => $this->is_builtin,
            'sort_order' => $this->sort_order,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
