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
     * @return array{currency: string, order_count: int, order_value: int, paid_amount: int, outstanding_amount: int, legacy_pos_unreconciled_amount: int, legacy_online_unreconciled_amount: int, legacy_unreconciled_amount: int}
     */
    public function calculate(Customer $customer): array
    {
        return $this->calculateMany([(int) $customer->id])[(int) $customer->id];
    }

    /**
     * Calculate financial summaries for a page of customers with one grouped query.
     *
     * @param  array<int, int|string>  $customerIds
     * @return array<int, array{currency: string, order_count: int, order_value: int, paid_amount: int, outstanding_amount: int, legacy_pos_unreconciled_amount: int, legacy_online_unreconciled_amount: int, legacy_unreconciled_amount: int}>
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
        $legacyBase = 'COALESCE(payment_totals.payment_count, 0) = 0 '.
            'AND customer_channels.code = \'pos\' '.
            'AND customer_orders.settlement_terms = \'immediate\' ';
        $legacyPos = $legacyBase.
            'AND (customer_orders.payment_method IN (\'cash\', \'pos\') '.
            'OR (customer_orders.payment_method = \'card_to_card\' AND customer_orders.is_snappfood = 1))';
        $legacyOnline = $legacyBase."AND customer_orders.payment_method = 'online'";
        $legacyUnknown = '(('.$legacyPos.') OR ('.$legacyOnline.'))';

        $paidAmount = 'COALESCE(payment_totals.paid_amount, 0)';

        // Both legacy buckets stay out of confirmed debt and aging until evidence
        // is reviewed. New deferred invoices remain ordinary outstanding balances.
        $agingLegacy = $legacyUnknown;
        $outstanding = 'CASE WHEN ('.$agingLegacy.') THEN 0 '.
            'WHEN customer_orders.total_amount > ('.$paidAmount.') '.
            'THEN customer_orders.total_amount - ('.$paidAmount.') ELSE 0 END';

        $now = Carbon::now('UTC');
        $boundaries = [
            'aging_0_30' => [$now->copy()->subDays(30)->toDateTimeString(), null],
            'aging_31_60' => [$now->copy()->subDays(60)->toDateTimeString(), $now->copy()->subDays(30)->toDateTimeString()],
            'aging_61_90' => [$now->copy()->subDays(90)->toDateTimeString(), $now->copy()->subDays(60)->toDateTimeString()],
            'aging_over_90' => [null, $now->copy()->subDays(90)->toDateTimeString()],
        ];
        $agingSelects = [];
        foreach ($boundaries as $alias => [$from, $until]) {
            $conditions = [];
            if ($from !== null) {
                $conditions[] = 'customer_orders.created_at >= \''.$from.'\'';
            }
            if ($until !== null) {
                $conditions[] = 'customer_orders.created_at < \''.$until.'\'';
            }
            $agingSelects[] = 'COALESCE(SUM(CASE WHEN ('.$outstanding.') = 0 THEN 0 '.
                'WHEN '.implode(' AND ', $conditions).' THEN ('.$outstanding.') ELSE 0 END), 0) as '.$alias;
        }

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
                'COALESCE(SUM(CASE WHEN '.$legacyUnknown.' THEN 0 '.
                'WHEN customer_orders.total_amount > ('.$paidAmount.') '.
                'THEN customer_orders.total_amount - ('.$paidAmount.') ELSE 0 END), 0) as outstanding_amount, '.
                'COALESCE(SUM(CASE WHEN '.$legacyPos.' THEN customer_orders.total_amount ELSE 0 END), 0) as legacy_pos_unreconciled_amount, '.
                'COALESCE(SUM(CASE WHEN '.$legacyOnline.' THEN customer_orders.total_amount ELSE 0 END), 0) as legacy_online_unreconciled_amount, '.
                'COALESCE(SUM(CASE WHEN '.$legacyUnknown.' THEN customer_orders.total_amount ELSE 0 END), 0) as legacy_unreconciled_amount, '.
                implode(', ', $agingSelects),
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
                'legacy_online_unreconciled_amount' => (int) $row->legacy_online_unreconciled_amount,
                'legacy_unreconciled_amount' => (int) $row->legacy_unreconciled_amount,
                'aging' => [
                    'age_0_30' => (int) $row->aging_0_30,
                    'age_31_60' => (int) $row->aging_31_60,
                    'age_61_90' => (int) $row->aging_61_90,
                    'over_90' => (int) $row->aging_over_90,
                ],
            ];
        }

        return $summaries;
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
            'legacy_online_unreconciled_amount' => 0,
            'legacy_unreconciled_amount' => 0,
            'aging' => $this->emptyAging(),
        ];
    }
}
