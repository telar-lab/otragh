<?php

namespace App\Http\Resources;

use App\Enums\CouponRedemptionStatus;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\SmsMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Coupon */
class SnappFoodDiscountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $now = now('UTC');
        $redemption = $this->relationLoaded('redemptions')
            ? $this->redemptions->first(fn (CouponRedemption $row): bool => $row->status === CouponRedemptionStatus::Applied)
            : $this->redemptions()->where('status', CouponRedemptionStatus::Applied)->first();

        $sms = $this->relationLoaded('smsMessage') ? $this->smsMessage : null;

        $status = 'active';
        if ($redemption !== null) {
            $status = 'used';
        } elseif (! $this->is_active || $this->archived_at !== null || ($this->ends_at !== null && $this->ends_at->lte($now))) {
            $status = 'expired';
        }

        return [
            'id' => $this->id,
            'code' => $this->code,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->whenLoaded('customer', fn () => $this->customer?->name),
            'customer_phone' => $this->whenLoaded('customer', fn () => $this->customer?->normalized_phone),
            'source' => $this->source,
            'label' => $this->label,
            'source_order_id' => $this->source_order_id,
            'order_number' => $this->whenLoaded('sourceOrder', fn () => $this->sourceOrder?->order_number),
            'type' => $this->type->value,
            'value' => $this->value,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'is_active' => $this->is_active,
            'archived_at' => $this->archived_at?->toIso8601String(),
            'status' => $status,
            'used_at' => $redemption?->created_at?->toIso8601String(),
            'sms_message_id' => $sms instanceof SmsMessage ? $sms->id : null,
            'sms_status' => $sms instanceof SmsMessage ? $sms->status->value : null,
            'sms_sent_at' => $sms instanceof SmsMessage ? $sms->sent_at?->toIso8601String() : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
