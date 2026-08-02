<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Models\OrderStatusHistory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Order */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'customer_id' => $this->customer_id,
            'sales_channel' => $this->when(
                $this->relationLoaded('salesChannel') && $this->salesChannel !== null,
                [
                    'id' => $this->salesChannel?->id,
                    'code' => $this->salesChannel?->code,
                    'name' => $this->salesChannel?->name,
                ],
            ),
            'status' => $this->status->value,
            'order_type' => $this->order_type->value,
            'payment_method' => $this->payment_method->value,
            'subtotal' => $this->subtotal,
            'discount_amount' => $this->discount_amount,
            'tax_amount' => $this->tax_amount,
            'delivery_fee' => $this->delivery_fee,
            'total_amount' => $this->total_amount,
            'coupon_code' => $this->coupon_code,
            'delivery_address' => $this->delivery_address_snapshot,
            'delivery_date' => $this->delivery_date?->format('Y-m-d'),
            'delivery_slot_id' => $this->delivery_slot_id,
            'notes' => $this->notes,
            'accepted_terms_version' => $this->accepted_terms_version,
            'feedback_rating' => $this->feedback_rating,
            'feedback_comment' => $this->feedback_comment,
            'feedback_at' => $this->feedback_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancel_reason' => $this->cancel_reason,
            'version' => $this->version,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(fn ($item) => [
                    'id' => $item->id,
                    'menu_item_id' => $item->menu_item_id,
                    'name' => $item->name,
                    'unit_price' => $item->unit_price,
                    'quantity' => $item->quantity,
                    'line_subtotal' => $item->line_subtotal,
                    'options' => $item->relationLoaded('options')
                        ? $item->options->map(fn ($opt) => [
                            'option_key' => $opt->option_key,
                            'option_name' => $opt->option_name,
                            'value_name' => $opt->value_name,
                            'price_delta' => $opt->price_delta,
                        ])->values()->all()
                        : [],
                ])->values()->all();
            }),
            'status_history' => $this->whenLoaded('statusHistory', function () {
                return $this->statusHistory->map(static function (OrderStatusHistory $row): array {
                    return [
                        'from_status' => $row->from_status,
                        'to_status' => $row->to_status,
                        'reason' => $row->reason,
                        'created_at' => $row->created_at->toIso8601String(),
                    ];
                })->values()->all();
            }),
        ];
    }
}
