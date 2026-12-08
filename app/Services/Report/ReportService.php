<?php

namespace App\Services\Report;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Jobs\ProcessReportExportJob;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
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

        $paidByMethodQuery = Payment::query()
            ->join('orders', 'orders.id', '=', 'payments.order_id')
            ->where('payments.status', PaymentStatus::Paid->value)
            ->whereBetween('payments.paid_at', [$from, $to])
            ->whereBetween('orders.created_at', [$from, $to])
            ->whereNotIn('orders.status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]);

        if (! empty($filters['payment_method'])) {
            $paidByMethodQuery->where('orders.payment_method', $filters['payment_method']);
        }

        if (! empty($filters['status'])) {
            $paidByMethodQuery->where('orders.status', $filters['status']);
        }

        $paidByMethod = $paidByMethodQuery
            ->selectRaw('orders.payment_method as payment_method, SUM(payments.amount) as paid_amount')
            ->groupBy('orders.payment_method')
            ->pluck('paid_amount', 'payment_method')
            ->map(static fn ($amount): int => (int) $amount)
            ->all();

        $totals = [
            'orders_count' => (clone $query)->count(),
            'total_amount' => (int) (clone $query)->sum('total_amount'),
            'discount_amount' => (int) (clone $query)->sum('discount_amount'),
            'paid_amount' => array_sum($paidByMethod),
            'paid_by_method' => $paidByMethod,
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
        $repeat = Customer::query()
            ->whereNull('archived_at')
            ->where('total_orders', '>=', 2)
            ->whereHas('orders', fn ($q) => $q->whereBetween('created_at', [$from, $to]))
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
