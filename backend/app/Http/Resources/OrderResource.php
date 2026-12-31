<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Services\Payment\PaymentService;
use App\Support\Quantity;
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
            'customer' => $this->when(
                $this->relationLoaded('customer') && $this->customer !== null,
                fn () => [
                    'id' => $this->customer?->id,
                    'name' => $this->customer?->name,
                    'phone' => $this->customer?->normalized_phone,
                ],
            ),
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
            'settlement_terms' => $this->settlement_terms ?? 'immediate',
            'payment_status' => $this->hasUnreconciledLegacyTender() ? 'unknown' : $this->effectivePaymentStatus()->value,
            'paid_amount' => $this->paidAmount(),
            'remaining_amount' => $this->remainingAmount(),
            'payment_reconciliation_required' => $this->hasUnreconciledLegacyTender(),
            'can_retry_payment' => $this->canRetryOnlinePayment(),
            'can_continue_payment' => app(PaymentService::class)->canContinuePayment($this->orderModel()),
            'invoice_editable' => $this->isInvoiceEditable(),
            'subtotal' => $this->subtotal,
            'discount_amount' => $this->discount_amount,
            'tax_amount' => $this->tax_amount,
            'delivery_fee' => $this->delivery_fee,
            'total_amount' => $this->total_amount,
            'coupon_code' => $this->coupon_code,
            'snappfood_discount' => $this->when(
                $this->relationLoaded('snappfoodDiscount') && $this->snappfoodDiscount !== null,
                fn () => SnappFoodDiscountResource::make($this->snappfoodDiscount)->resolve(),
            ),
            'delivery_address' => $this->delivery_address_snapshot,
            'delivery_date' => $this->delivery_date?->format('Y-m-d'),
            'delivery_slot_id' => $this->delivery_slot_id,
            'delivery_type' => $this->delivery_type,
            'packaging_type' => $this->packaging_type,
            'packaging_fee' => $this->packaging_fee,
            'notes' => $this->notes,
            'accepted_terms_version' => $this->accepted_terms_version,
            'feedback_rating' => $this->feedback_rating,
            'feedback_comment' => $this->feedback_comment,
            'feedback_at' => $this->feedback_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancel_reason' => $this->cancel_reason,
            'voided_at' => $this->voided_at?->toIso8601String(),
            'void_reason' => $this->void_reason,
            'refund_method' => $this->refund_method,
            'estimated_ready_at' => $this->estimated_ready_at?->toIso8601String(),
            'version' => $this->version,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(fn ($item) => [
                    'id' => $item->id,
                    'menu_item_id' => $item->menu_item_id,
                    'name' => $item->name,
                    'unit' => $item->unit->value,
                    'unit_price' => $item->unit_price,
                    'quantity' => Quantity::toApi($item->quantity),
                    'line_subtotal' => $item->line_subtotal,
                    'options' => $item->relationLoaded('options')
                        ? $item->options->map(fn ($opt) => [
                            'option_id' => $opt->menu_item_option_id,
                            'value_id' => $opt->menu_item_option_value_id,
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
                        'actor_user_id' => $row->actor_user_id,
                        'meta' => $row->meta,
                        'created_at' => $row->created_at->toIso8601String(),
                    ];
                })->values()->all();
            }),
        ];
    }

    private function orderModel(): Order
    {
        /** @var Order $order */
        $order = $this->resource;

        return $order;
    }
}
