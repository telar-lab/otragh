<?php

namespace App\Services\Dashboard;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Support\Quantity;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

final class DashboardService
{
    /**
     * @return array<string, mixed>
     */
    public function summarize(?string $range, ?string $from, ?string $to): array
    {
        [$start, $end] = $this->resolveRange($range, $from, $to);

        $orders = Order::query()
            ->whereBetween('created_at', [$start, $end])
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]);

        $salesTotal = (int) (clone $orders)->sum('total_amount');
        $ordersCount = (clone $orders)->count();
        $completedOrdersCount = (clone $orders)->where('status', OrderStatus::Completed->value)->count();
        $completedSalesTotal = (int) (clone $orders)->where('status', OrderStatus::Completed->value)->sum('total_amount');
        $pendingOrdersCount = (clone $orders)->whereIn('status', [OrderStatus::Pending->value, OrderStatus::Confirmed->value])->count();
        $avgTicket = $ordersCount > 0 ? (int) round($salesTotal / $ordersCount) : 0;

        // For direct payments, orders.payment_method is the tender selected
        // on the invoice. The provider is only the technical processor and can
        // be a test adapter (for example "fake"), so it must not replace tender.
        // Manual receipts are aggregated from their source receipt events below.
        $paidByMethod = [];
        $paymentTotals = Payment::query()
            ->join('orders', 'orders.id', '=', 'payments.order_id')
            ->where('payments.status', PaymentStatus::Paid->value)
            ->where('payments.provider', '!=', 'manual_receipt')
            ->whereBetween('payments.paid_at', [$start, $end])
            ->selectRaw('orders.payment_method as payment_method, SUM(payments.amount) as paid_amount')
            ->groupBy('orders.payment_method')
            ->pluck('paid_amount', 'payment_method');

        foreach ($paymentTotals as $paymentMethod => $amount) {
            $method = in_array($paymentMethod, ['cash', 'pos', 'online', 'card_to_card'], true)
                ? $paymentMethod
                : 'unclassified';
            $paidByMethod[$method] = ($paidByMethod[$method] ?? 0) + (int) $amount;
        }

        // Receipt events are authoritative for manual collection, including
        // older allocations whose payment_id link was not persisted.
        $receiptTotals = CustomerReceipt::query()
            ->whereNull('reversed_at')
            ->whereBetween('received_at', [$start, $end])
            ->selectRaw('tender, SUM(amount) as paid_amount')
            ->groupBy('tender')
            ->pluck('paid_amount', 'tender');

        foreach ($receiptTotals as $tender => $amount) {
            $method = in_array($tender, ['cash', 'pos', 'online', 'card_to_card'], true)
                ? $tender
                : 'unclassified';
            $paidByMethod[$method] = ($paidByMethod[$method] ?? 0) + (int) $amount;
        }

        // A legacy manual_receipt Payment without any matching receipt allocation
        // has no reliable tender. Keep it visible as unclassified instead of
        // borrowing orders.payment_method or silently assigning it to a tender.
        $orphanManualReceiptAmount = Payment::query()
            ->where('status', PaymentStatus::Paid->value)
            ->where('provider', 'manual_receipt')
            ->whereBetween('paid_at', [$start, $end])
            ->whereNotExists(function ($query): void {
                $query->selectRaw('1')
                    ->from('customer_receipt_allocations as receipt_allocations')
                    ->whereColumn('receipt_allocations.order_id', 'payments.order_id')
                    ->whereColumn('receipt_allocations.amount', 'payments.amount');
            })
            ->sum('amount');

        if ((int) $orphanManualReceiptAmount > 0) {
            $paidByMethod['unclassified'] = ($paidByMethod['unclassified'] ?? 0) + (int) $orphanManualReceiptAmount;
        }

        $paymentsPaid = array_sum($paidByMethod);
        $receivables = $this->receivablesSummary($start, $end);

        $newCustomers = Customer::query()
            ->whereBetween('created_at', [$start, $end])
            ->whereNull('archived_at')
            ->count();

        $topItems = OrderItem::query()
            ->toBase()
            ->selectRaw('name, SUM(quantity) as quantity, SUM(line_subtotal) as revenue')
            ->whereIn('order_id', Order::query()
                ->select('id')
                ->whereBetween('created_at', [$start, $end])
                ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]))
            ->groupBy('name')
            ->orderByDesc('quantity')
            ->get()
            ->map(fn ($row) => [
                'name' => (string) $row->name,
                'quantity' => Quantity::toApi($row->quantity),
                'revenue' => (int) $row->revenue,
            ])
            ->all();

        return [
            'range' => [
                'from' => $start->toIso8601String(),
                'to' => $end->toIso8601String(),
            ],
            'sales' => [
                'total_amount' => $salesTotal,
                'completed_total_amount' => $completedSalesTotal,
                'orders_count' => $ordersCount,
                'average_ticket' => $avgTicket,
            ],
            'orders' => [
                'completed_count' => $completedOrdersCount,
                'pending_count' => $pendingOrdersCount,
            ],
            'payments' => [
                'paid_amount' => $paymentsPaid,
                'by_method' => $paidByMethod,
            ],
            'receivables' => $receivables,
            'customers' => [
                'new_count' => $newCustomers,
            ],
            'top_items' => $topItems,
        ];
    }

    /**
     * Receivable figures mirror CustomerFinancialSummary: active invoice value
     * minus confirmed paid ledger rows. Legacy POS orders without any payment
     * row stay out of receivables until they are reconciled.
     *
     * @return array{open_amount: int, legacy_unreconciled_amount: int}
     */
    private function receivablesSummary(Carbon $start, Carbon $end): array
    {
        $paymentTotals = DB::table('payments')
            ->select('order_id')
            ->selectRaw(
                'COUNT(*) as payment_count, SUM(CASE WHEN status = ? THEN amount ELSE 0 END) as paid_amount',
                [PaymentStatus::Paid->value],
            )
            ->groupBy('order_id');

        $legacyBase = 'COALESCE(receivable_payments.payment_count, 0) = 0 '.
            'AND receivable_channels.code = \'pos\' '.
            'AND receivable_orders.settlement_terms = \'immediate\' ';
        $legacyPos = $legacyBase.
            'AND (receivable_orders.payment_method IN (\'cash\', \'pos\') '.
            'OR (receivable_orders.payment_method = \'card_to_card\' AND receivable_orders.is_snappfood = 1))';
        $legacyOnline = $legacyBase."AND receivable_orders.payment_method = 'online'";
        $legacyUnknown = '(('.$legacyPos.') OR ('.$legacyOnline.'))';
        $paidAmount = 'COALESCE(receivable_payments.paid_amount, 0)';

        $row = DB::table('orders as receivable_orders')
            ->leftJoin('sales_channels as receivable_channels', 'receivable_channels.id', '=', 'receivable_orders.sales_channel_id')
            ->leftJoinSub($paymentTotals, 'receivable_payments', function (JoinClause $join): void {
                $join->on('receivable_payments.order_id', '=', 'receivable_orders.id');
            })
            ->whereBetween('receivable_orders.created_at', [$start, $end])
            ->whereNotIn('receivable_orders.status', [
                OrderStatus::Cancelled->value,
                OrderStatus::Voided->value,
            ])
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN '.$legacyUnknown.' THEN 0 '.
                'WHEN receivable_orders.total_amount > ('.$paidAmount.') '.
                'THEN receivable_orders.total_amount - ('.$paidAmount.') ELSE 0 END), 0) as open_amount, '.
                'COALESCE(SUM(CASE WHEN '.$legacyUnknown.' THEN receivable_orders.total_amount ELSE 0 END), 0) as legacy_unreconciled_amount',
            )
            ->first();

        return [
            'open_amount' => (int) ($row->open_amount ?? 0),
            'legacy_unreconciled_amount' => (int) ($row->legacy_unreconciled_amount ?? 0),
        ];
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function resolveRange(?string $range, ?string $from, ?string $to): array
    {
        $tz = config('otragh.timezone', 'Asia/Tehran');
        $now = Carbon::now($tz);

        return match ($range) {
            'all' => $this->allTimeRange(),
            'yesterday' => [$now->copy()->subDay()->startOfDay()->utc(), $now->copy()->subDay()->endOfDay()->utc()],
            '7d' => [$now->copy()->subDays(6)->startOfDay()->utc(), $now->copy()->endOfDay()->utc()],
            '30d' => [$now->copy()->subDays(29)->startOfDay()->utc(), $now->copy()->endOfDay()->utc()],
            'custom' => [
                Carbon::parse($from ?? $now->toDateString(), $tz)->startOfDay()->utc(),
                Carbon::parse($to ?? $now->toDateString(), $tz)->endOfDay()->utc(),
            ],
            default => [$now->copy()->startOfDay()->utc(), $now->copy()->endOfDay()->utc()],
        };
    }

    /**
     * Resolve a server-side lifetime window from the earliest relevant record.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    private function allTimeRange(): array
    {
        $timestamps = [
            Order::query()->min('created_at'),
            Customer::query()->min('created_at'),
            Payment::query()->min('paid_at'),
        ];
        $timestamps = array_values(array_filter(
            $timestamps,
            static fn ($value): bool => is_string($value) && $value !== '',
        ));
        $earliest = $timestamps === [] ? null : min($timestamps);
        $end = Carbon::now('UTC');
        $start = $earliest === null
            ? $end->copy()
            : Carbon::parse($earliest, 'UTC')->utc();

        return [$start, $end];
    }
}
