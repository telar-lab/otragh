<?php

namespace App\Services\Customer;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;

final class CustomerFinancialSummary
{
    /**
     * Financial figures are derived from active invoices and the paid-payment ledger.
     * Legacy POS cash/card-reader invoices without ledger rows are kept separate from
     * both confirmed paid revenue and outstanding balance until reconciled.
     *
     * @return array{currency: string, order_count: int, order_value: int, paid_amount: int, outstanding_amount: int, legacy_pos_unreconciled_amount: int}
     */
    public function calculate(Customer $customer): array
    {
        $paymentTotals = DB::table('payments')
            ->select('order_id')
            ->selectRaw(
                'COUNT(*) as payment_count, SUM(CASE WHEN status = ? THEN amount ELSE 0 END) as paid_amount',
                [PaymentStatus::Paid->value],
            )
            ->where('customer_id', $customer->id)
            ->groupBy('order_id');

        $activeOrders = DB::table('orders as customer_orders')
            ->leftJoin('sales_channels as customer_channels', 'customer_channels.id', '=', 'customer_orders.sales_channel_id')
            ->leftJoinSub($paymentTotals, 'payment_totals', function (JoinClause $join): void {
                $join->on('payment_totals.order_id', '=', 'customer_orders.id');
            })
            ->where('customer_orders.customer_id', $customer->id)
            ->whereNotIn('customer_orders.status', [
                OrderStatus::Cancelled->value,
                OrderStatus::Voided->value,
            ]);

        $legacyPos = 'COALESCE(payment_totals.payment_count, 0) = 0 '.
            'AND customer_channels.code = \'pos\' '.
            'AND customer_orders.payment_method IN (\'cash\', \'pos\')';

        $paidAmount = 'COALESCE(payment_totals.paid_amount, 0)';

        $totals = (clone $activeOrders)->selectRaw(
            'COUNT(*) as order_count, '.
            'COALESCE(SUM(customer_orders.total_amount), 0) as order_value, '.
            'COALESCE(SUM('.$paidAmount.'), 0) as paid_amount, '.
            'COALESCE(SUM(CASE WHEN '.$legacyPos.' THEN 0 '.
            'WHEN customer_orders.total_amount > ('.$paidAmount.') '.
            'THEN customer_orders.total_amount - ('.$paidAmount.') ELSE 0 END), 0) as outstanding_amount, '.
            'COALESCE(SUM(CASE WHEN '.$legacyPos.' THEN customer_orders.total_amount ELSE 0 END), 0) as legacy_pos_unreconciled_amount',
        )->first();

        return [
            'currency' => 'IRT',
            'order_count' => (int) ($totals->order_count ?? 0),
            'order_value' => (int) ($totals->order_value ?? 0),
            'paid_amount' => (int) ($totals->paid_amount ?? 0),
            'outstanding_amount' => (int) ($totals->outstanding_amount ?? 0),
            'legacy_pos_unreconciled_amount' => (int) ($totals->legacy_pos_unreconciled_amount ?? 0),
        ];
    }
}
