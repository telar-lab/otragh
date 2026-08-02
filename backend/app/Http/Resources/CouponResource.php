<?php

namespace App\Http\Resources;

use App\Models\Coupon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Coupon */
class CouponResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'type' => $this->type->value,
            'value' => $this->value,
            'minimum_subtotal' => $this->minimum_subtotal,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'is_active' => $this->is_active,
            'stacking_policy' => $this->stacking_policy,
            'cancellation_behavior' => $this->cancellation_behavior,
            'refund_behavior' => $this->refund_behavior,
            'max_redemptions' => $this->max_redemptions,
            'max_redemptions_per_customer' => $this->max_redemptions_per_customer,
            'allowed_category_ids' => $this->allowed_category_ids,
            'allowed_menu_item_ids' => $this->allowed_menu_item_ids,
            'allowed_customer_segments' => $this->allowed_customer_segments,
            'version' => $this->version,
            'archived_at' => $this->archived_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
