<?php

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;

/** @mixin Order */
final class AdminOrderResource extends OrderResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'payment_status' => $this->hasUnreconciledLegacyPosTender() ? 'unknown' : $this->effectivePaymentStatus()->value,
            'payment_reconciliation_required' => $this->hasUnreconciledLegacyPosTender(),
            'paid_amount' => $this->paidAmount(),
            'remaining_amount' => $this->remainingAmount(),
            'is_snappfood' => (bool) $this->is_snappfood,
            'invoice_sms_status' => $this->invoice_sms_status,
            'invoice_sms_sent_at' => $this->invoice_sms_sent_at?->toIso8601String(),
            'invoice_sms_count' => (int) $this->invoice_sms_count,
        ];
    }
}
