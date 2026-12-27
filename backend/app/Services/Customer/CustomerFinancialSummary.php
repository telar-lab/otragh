<?php

namespace App\Services\Customer;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Carbon;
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
        return $this->calculateMany([(int) $customer->id])[(int) $customer->id];
    }

    /**
     * Calculate financial summaries for a page of customers with one grouped query.
     *
     * @param  array<int, int|string>  $customerIds
     * @return array<int, array{currency: string, order_count: int, order_value: int, paid_amount: int, outstanding_amount: int, legacy_pos_unreconciled_amount: int}>
     */
    public function calculateMany(array $customerIds): array
    {
        $customerIds = array_values(array_unique(array_filter(array_map('intval', $customerIds), static fn (int $id): bool => $id > 0)));
        if ($customerIds === []) {
            return [];
        }

        $summaries = [];
        foreach ($customerIds as $customerId) {
            $summaries[$customerId] = $this->emptySummary();
        }

        $paymentTotals = DB::table('payments')
            ->select('order_id', 'customer_id')
            ->selectRaw(
                'COUNT(*) as payment_count, SUM(CASE WHEN status = ? THEN amount ELSE 0 END) as paid_amount',
                [PaymentStatus::Paid->value],
            )
            ->whereIn('customer_id', $customerIds)
            ->groupBy('customer_id', 'order_id');

        // Only historical immediate POS tenders are unknown. A new deferred (credit)
        // invoice is an intentional outstanding balance, not a legacy unknown amount.
        $legacyPos = 'COALESCE(payment_totals.payment_count, 0) = 0 '.
            'AND customer_channels.code = \'pos\' '.
            'AND customer_orders.settlement_terms = \'immediate\' '.
            'AND customer_orders.payment_method IN (\'cash\', \'pos\')';

        $paidAmount = 'COALESCE(payment_totals.paid_amount, 0)';

        $rows = DB::table('orders as customer_orders')
            ->leftJoin('sales_channels as customer_channels', 'customer_channels.id', '=', 'customer_orders.sales_channel_id')
            ->leftJoinSub($paymentTotals, 'payment_totals', function (JoinClause $join): void {
                $join->on('payment_totals.order_id', '=', 'customer_orders.id')
                    ->on('payment_totals.customer_id', '=', 'customer_orders.customer_id');
            })
            ->whereIn('customer_orders.customer_id', $customerIds)
            ->whereNotIn('customer_orders.status', [
                OrderStatus::Cancelled->value,
                OrderStatus::Voided->value,
            ])
            ->select('customer_orders.customer_id')
            ->selectRaw(
                'COUNT(*) as order_count, '.
                'COALESCE(SUM(customer_orders.total_amount), 0) as order_value, '.
                'COALESCE(SUM('.$paidAmount.'), 0) as paid_amount, '.
                'COALESCE(SUM(CASE WHEN '.$legacyPos.' THEN 0 '.
                'WHEN customer_orders.total_amount > ('.$paidAmount.') '.
                'THEN customer_orders.total_amount - ('.$paidAmount.') ELSE 0 END), 0) as outstanding_amount, '.
                'COALESCE(SUM(CASE WHEN '.$legacyPos.' THEN customer_orders.total_amount ELSE 0 END), 0) as legacy_pos_unreconciled_amount',
            )
            ->groupBy('customer_orders.customer_id')
            ->get();

        foreach ($rows as $row) {
            $customerId = (int) $row->customer_id;
            $summaries[$customerId] = [
                'currency' => 'IRT',
                'order_count' => (int) $row->order_count,
                'order_value' => (int) $row->order_value,
                'paid_amount' => (int) $row->paid_amount,
                'outstanding_amount' => (int) $row->outstanding_amount,
                'legacy_pos_unreconciled_amount' => (int) $row->legacy_pos_unreconciled_amount,
                'aging' => $this->emptyAging(),
            ];
        }

        $this->applyAging($summaries, $customerIds, $paymentTotals);

        return $summaries;
    }

    /**
     * Age buckets use the invoice date of the remaining balance. A due-date policy
     * is not approved, so this is an age report, not an overdue claim.
     *
     * @param  array<int, array{currency: string, order_count: int, order_value: int, paid_amount: int, outstanding_amount: int, legacy_pos_unreconciled_amount: int, aging: array{age_0_30: int, age_31_60: int, age_61_90: int, over_90: int}}>  $summaries
     * @param  array<int, int>  $customerIds
     */
    private function applyAging(array &$summaries, array $customerIds, $paymentTotals): void
    {
        $agingPaidAmount = 'COALESCE(aging_payments.paid_amount, 0)';

        $rows = DB::table('orders as aging_orders')
            ->leftJoin('sales_channels as aging_channels', 'aging_channels.id', '=', 'aging_orders.sales_channel_id')
            ->leftJoinSub($paymentTotals, 'aging_payments', function (JoinClause $join): void {
                $join->on('aging_payments.order_id', '=', 'aging_orders.id')
                    ->on('aging_payments.customer_id', '=', 'aging_orders.customer_id');
            })
            ->whereIn('aging_orders.customer_id', $customerIds)
            ->whereNotIn('aging_orders.status', [
                OrderStatus::Cancelled->value,
                OrderStatus::Voided->value,
            ])
            ->select([
                'aging_orders.customer_id',
                'aging_orders.created_at',
                'aging_orders.total_amount',
                'aging_orders.payment_method',
                'aging_orders.settlement_terms',
                'aging_orders.is_snappfood',
                'aging_channels.code as channel_code',
            ])
            ->selectRaw('COALESCE(aging_payments.payment_count, 0) as payment_count, '.$agingPaidAmount.' as paid_amount')
            ->get();

        $now = Carbon::now('UTC');

        foreach ($rows as $row) {
            $isManualTender = in_array($row->payment_method, ['cash', 'pos'], true)
                || ($row->payment_method === 'card_to_card' && (bool) $row->is_snappfood);
            $isLegacy = (int) $row->payment_count === 0
                && $row->channel_code === 'pos'
                && $row->settlement_terms === 'immediate'
                && $isManualTender;

            if ($isLegacy) {
                continue;
            }

            $outstanding = max(0, (int) $row->total_amount - (int) $row->paid_amount);
            if ($outstanding === 0) {
                continue;
            }

            $createdAt = $row->created_at !== null ? Carbon::parse($row->created_at, 'UTC') : $now;
            $ageDays = max(0, $createdAt->diffInDays($now));
            $bucket = match (true) {
                $ageDays <= 30 => 'age_0_30',
                $ageDays <= 60 => 'age_31_60',
                $ageDays <= 90 => 'age_61_90',
                default => 'over_90',
            };

            $customerId = (int) $row->customer_id;
            if (! isset($summaries[$customerId])) {
                continue;
            }
            $summaries[$customerId]['aging'][$bucket] += $outstanding;
        }
    }

    /**
     * @return array{age_0_30: int, age_31_60: int, age_61_90: int, over_90: int}
     */
    private function emptyAging(): array
    {
        return ['age_0_30' => 0, 'age_31_60' => 0, 'age_61_90' => 0, 'over_90' => 0];
    }

    /**
     * @return array{currency: string, order_count: int, order_value: int, paid_amount: int, outstanding_amount: int, legacy_pos_unreconciled_amount: int}
     */
    private function emptySummary(): array
    {
        return [
            'currency' => 'IRT',
            'order_count' => 0,
            'order_value' => 0,
            'paid_amount' => 0,
            'outstanding_amount' => 0,
            'legacy_pos_unreconciled_amount' => 0,
            'aging' => $this->emptyAging(),
        ];
    }
}
