<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Services\Payment\PaymentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Order */
class OrderSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status->value,
            'order_type' => $this->order_type->value,
            'payment_method' => $this->payment_method->value,
            'payment_status' => $this->hasUnreconciledLegacyPosTender()
                ? 'unknown'
                : $this->effectivePaymentStatus()->value,
            'payment_reconciliation_required' => $this->hasUnreconciledLegacyPosTender(),
            'paid_amount' => $this->paidAmount(),
            'remaining_amount' => $this->remainingAmount(),
            'can_retry_payment' => $this->canRetryOnlinePayment(),
            'can_continue_payment' => app(PaymentService::class)->canContinuePayment($this->orderModel()),
            'subtotal' => $this->subtotal,
            'discount_amount' => $this->discount_amount,
            'tax_amount' => $this->tax_amount,
            'delivery_fee' => $this->delivery_fee,
            'total_amount' => $this->total_amount,
            'coupon_code' => $this->coupon_code,
            'version' => $this->version,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }

    private function orderModel(): Order
    {
        /** @var Order $order */
        $order = $this->resource;

        return $order;
    }
}
