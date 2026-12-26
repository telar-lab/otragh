<?php

namespace App\Http\Resources;

use App\Models\SmsMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SmsMessage */
class SmsMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sms_campaign_id' => $this->sms_campaign_id,
            'customer_id' => $this->customer_id,
            'order_id' => $this->order_id,
            'coupon_id' => $this->coupon_id,
            'normalized_phone' => $this->normalized_phone,
            'body' => $this->body,
            'status' => $this->status->value,
            'provider_message_id' => $this->provider_message_id,
            'cost' => $this->cost,
            'failure_reason' => $this->failure_reason,
            'sent_at' => $this->sent_at?->toIso8601String(),
            'delivered_at' => $this->delivered_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
