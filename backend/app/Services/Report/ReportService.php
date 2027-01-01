<?php

namespace App\Services\Report;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Jobs\ProcessReportExportJob;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\ReportExport;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\Quantity;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ReportService
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function sales(array $filters): array
    {
        [$from, $to] = $this->bounds($filters);
        $group = in_array($filters['group'] ?? 'day', ['day', 'week', 'month'], true)
            ? ($filters['group'] ?? 'day')
            : 'day';

        $query = Order::query()
            ->whereBetween('created_at', [$from, $to])
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]);

        if (! empty($filters['payment_method'])) {
            $query->where('payment_method', $filters['payment_method']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        // Collection reporting follows the actual payment/receipt event date and
        // recorded tender. Invoice creation date and order.payment_method are not
        // reliable proxies: an old invoice may be paid today, and a receipt tender
        // can differ from the original invoice's intended payment method.
        $paymentTotals = Payment::query()
            ->where('status', PaymentStatus::Paid->value)
            ->where('provider', '!=', 'manual_receipt')
            ->whereBetween('paid_at', [$from, $to])
            ->selectRaw('provider, SUM(amount) as paid_amount')
            ->groupBy('provider')
            ->pluck('paid_amount', 'provider');

        $paidByMethod = [
            'cash' => 0,
            'pos' => 0,
            'online' => 0,
            'card_to_card' => 0,
            'unclassified' => 0,
        ];

        foreach ($paymentTotals as $provider => $amount) {
            $method = match (strtolower((string) $provider)) {
                'cash' => 'cash',
                'pos' => 'pos',
                'card_to_card' => 'card_to_card',
                'snappfood', 'zibal', 'fake' => 'online',
                default => 'unclassified',
            };
            $paidByMethod[$method] += (int) $amount;
        }

        // Customer receipts are the source of truth for manual cash/POS/online/other
        // collection. Exclude their companion Payment rows above to avoid double count.
        $receiptTotals = CustomerReceipt::query()
            ->whereNull('reversed_at')
            ->whereBetween('received_at', [$from, $to])
            ->selectRaw('tender, SUM(amount) as paid_amount')
            ->groupBy('tender')
            ->pluck('paid_amount', 'tender');

        foreach ($receiptTotals as $tender => $amount) {
            $method = in_array($tender, ['cash', 'pos', 'online', 'card_to_card'], true)
                ? $tender
                : 'unclassified';
            $paidByMethod[$method] += (int) $amount;
        }

        // Old manual_receipt Payment rows may predate the allocation->payment_id
        // link. If no receipt allocation can account for the row, retain the
        // collected amount as unclassified instead of guessing its tender.
        $orphanManualReceiptAmount = Payment::query()
            ->where('status', PaymentStatus::Paid->value)
            ->where('provider', 'manual_receipt')
            ->whereBetween('paid_at', [$from, $to])
            ->whereNotExists(function ($query): void {
                $query->selectRaw('1')
                    ->from('customer_receipt_allocations as receipt_allocations')
                    ->whereColumn('receipt_allocations.order_id', 'payments.order_id')
                    ->whereColumn('receipt_allocations.amount', 'payments.amount');
            })
            ->sum('amount');
        $paidByMethod['unclassified'] += (int) $orphanManualReceiptAmount;

        $paidByMethod = array_filter($paidByMethod, static fn (int $amount): bool => $amount > 0);

        // Refunds are separate negative cashflow events dated by refunded_at;
        // they never rewrite the original paid ledger rows above.
        $refundTotals = Refund::query()
            ->where('status', 'completed')
            ->whereBetween('refunded_at', [$from, $to])
            ->selectRaw('tender, SUM(amount) as refund_amount')
            ->groupBy('tender')
            ->pluck('refund_amount', 'tender');

        $refundsByTender = [];
        $refundAmount = 0;
        foreach ($refundTotals as $tender => $amount) {
            $method = match (strtolower((string) $tender)) {
                'cash' => 'cash',
                'pos' => 'pos',
                'online', 'card_to_card' => 'online',
                default => 'unclassified',
            };
            $refundsByTender[$method] = ($refundsByTender[$method] ?? 0) + (int) $amount;
            $refundAmount += (int) $amount;
        }

        $collectedAmount = array_sum($paidByMethod);

        $totals = [
            'orders_count' => (clone $query)->count(),
            'total_amount' => (int) (clone $query)->sum('total_amount'),
            'discount_amount' => (int) (clone $query)->sum('discount_amount'),
            'paid_amount' => $collectedAmount,
            'paid_by_method' => $paidByMethod,
            'collected_amount' => $collectedAmount,
            'collected_by_tender' => $paidByMethod,
            'refund_amount' => $refundAmount,
            'refunds_by_tender' => $refundsByTender,
            'net_collected_amount' => $collectedAmount - $refundAmount,
        ];

        $driver = DB::connection()->getDriverName();
        $bucket = match (true) {
            $driver === 'sqlite' && $group === 'day' => "strftime('%Y-%m-%d', created_at)",
            $driver === 'sqlite' && $group === 'week' => "strftime('%Y-%W', created_at)",
            $driver === 'sqlite' => "strftime('%Y-%m', created_at)",
            $group === 'day' => 'DATE(created_at)',
            $group === 'week' => 'YEARWEEK(created_at, 3)',
            default => "DATE_FORMAT(created_at, '%Y-%m')",
        };

        $series = (clone $query)
            ->toBase()
            ->selectRaw("{$bucket} as bucket, COUNT(*) as orders_count, SUM(total_amount) as total_amount")
            ->groupBy('bucket')
            ->orderBy('bucket')
            ->get()
            ->map(fn ($row) => [
                'bucket' => (string) $row->bucket,
                'orders_count' => (int) $row->orders_count,
                'total_amount' => (int) $row->total_amount,
            ])
            ->all();

        return ['from' => $from->toIso8601String(), 'to' => $to->toIso8601String(), 'totals' => $totals, 'series' => $series];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function items(array $filters): array
    {
        [$from, $to] = $this->bounds($filters);
        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);

        $query = OrderItem::query()
            ->toBase()
            ->selectRaw('menu_item_id, name, SUM(quantity) as quantity, SUM(line_subtotal) as revenue')
            ->whereIn('order_id', Order::query()
                ->select('id')
                ->whereBetween('created_at', [$from, $to])
                ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]))
            ->groupBy('menu_item_id', 'name')
            ->orderByDesc('quantity');

        $page = max((int) ($filters['page'] ?? 1), 1);
        $total = DB::query()->fromSub((clone $query), 'item_report')->count();
        $rows = (clone $query)->forPage($page, $perPage)->get();

        return [
            'items' => $rows->map(fn ($row) => [
                'menu_item_id' => $row->menu_item_id !== null ? (int) $row->menu_item_id : null,
                'name' => (string) $row->name,
                'quantity' => Quantity::toApi($row->quantity),
                'revenue' => (int) $row->revenue,
            ])->all(),
            'meta' => [
                'page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'last_page' => max((int) ceil($total / $perPage), 1),
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function customers(array $filters): array
    {
        [$from, $to] = $this->bounds($filters);

        $acquired = Customer::query()->whereBetween('created_at', [$from, $to])->whereNull('archived_at')->count();
        // Repeat customers are derived from the authoritative order history,
        // not from the cached customers.total_orders counter, which can drift.
        $repeat = Customer::query()
            ->whereNull('archived_at')
            ->whereHas(
                'orders',
                fn ($q) => $q->whereBetween('created_at', [$from, $to])
                    ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]),
                '>=',
                2,
            )
            ->count();
        $spend = (int) Order::query()
            ->whereBetween('created_at', [$from, $to])
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value])
            ->sum('total_amount');

        return [
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'acquisition' => $acquired,
            'repeat_customers' => $repeat,
            'spend' => $spend,
        ];
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function queueExport(array $input, User $actor): ReportExport
    {
        $type = $input['report_type'];
        if (! in_array($type, ['sales', 'items', 'customers'], true)) {
            throw ValidationException::withMessages(['report_type' => ['Unsupported report type.']]);
        }

        $export = ReportExport::query()->create([
            'report_type' => $type,
            'format' => $input['format'] ?? 'csv',
            'status' => 'queued',
            'filters' => $input['filters'] ?? [],
            'created_by_user_id' => $actor->id,
        ]);

        $this->auditLogger->record(
            action: 'report.export.queued',
            resourceType: 'report_export',
            resourceId: (string) $export->id,
            after: ['report_type' => $type, 'format' => $export->format],
            actor: $actor,
        );

        dispatch(new ProcessReportExportJob($export->id));

        return $export;
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array{0: Carbon, 1: Carbon}
     */
    private function bounds(array $filters): array
    {
        $tz = config('otragh.timezone', 'Asia/Tehran');
        $now = Carbon::now($tz);

        if (empty($filters['from'])) {
            // Unfiltered reports must cover the complete retained business history,
            // not silently fall back to today's records.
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
            $from = $earliest === null
                ? $now->copy()->startOfDay()->utc()
                : Carbon::parse($earliest, 'UTC')->utc();
        } else {
            $from = Carbon::parse($filters['from'], $tz)->startOfDay()->utc();
        }

        $to = empty($filters['to'])
            ? $now->copy()->endOfDay()->utc()
            : Carbon::parse($filters['to'], $tz)->endOfDay()->utc();

        return [$from, $to];
    }
}
