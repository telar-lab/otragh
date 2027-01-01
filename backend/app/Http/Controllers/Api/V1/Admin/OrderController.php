<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAdminOrderRequest;
use App\Http\Requests\Admin\TransitionOrderRequest;
use App\Http\Requests\Admin\UpdateAdminOrderRequest;
use App\Http\Requests\Admin\VoidOrderRequest;
use App\Http\Resources\AdminOrderResource;
use App\Http\Resources\SmsMessageResource;
use App\Models\Order;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Order\OrderService;
use App\Services\Pdf\PdfRenderer;
use App\Services\Sms\InvoiceSmsService;
use App\Services\Sms\SnappFoodDiscountSmsService;
use App\Support\ApiResponse;
use App\Support\Quantity;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Order::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $baseQuery = $this->filteredOrdersQuery($request);

        if ($request->boolean('cursor_mode')) {
            // Freeze the result set at the first page's maximum ID. This
            // keeps both the total and all subsequent cursor pages consistent
            // even if new orders are inserted while the scan is in progress.
            $snapshotMaxId = $request->query('snapshot_max_id') !== null
                ? (int) $request->query('snapshot_max_id')
                : (int) ((clone $baseQuery)->max('id') ?? 0);
            $snapshotQuery = (clone $baseQuery)->where('id', '<=', $snapshotMaxId);
            $snapshotTotal = (clone $snapshotQuery)->count();

            // A deterministic (created_at, id) cursor prevents offset-page shifts.
            $cursorQuery = (clone $snapshotQuery)
                ->with(['items.options', 'customer', 'salesChannel', 'payments'])
                ->orderByDesc('created_at')
                ->orderByDesc('id');
            $paginator = $cursorQuery->cursorPaginate(
                $perPage,
                ['*'],
                'cursor',
                $request->query('cursor'),
            );
            $aggregate = (clone $snapshotQuery)->reorder()->getQuery()->selectRaw(
                'count(*) as orders_count, coalesce(sum(total_amount), 0) as total_amount_sum',
            )->first();

            return ApiResponse::success(
                AdminOrderResource::collection($paginator->items())->resolve(),
                [
                    'per_page' => $paginator->perPage(),
                    'total' => $snapshotTotal,
                    'snapshot_max_id' => $snapshotMaxId,
                    'has_more' => $paginator->hasMorePages(),
                    'next_cursor' => $paginator->nextCursor()?->encode(),
                    'orders_count' => (int) ($aggregate->orders_count ?? 0),
                    'total_amount_sum' => (int) ($aggregate->total_amount_sum ?? 0),
                ],
            );
        }

        $query = (clone $baseQuery)->with(['items.options', 'customer', 'salesChannel', 'payments']);
        $sort = in_array($request->query('sort'), ['created_at', 'total_amount', 'status'], true)
            ? $request->query('sort')
            : 'created_at';
        $direction = $request->query('direction') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $direction)->orderByDesc('id');

        $paginator = $query->paginate($perPage);

        $aggregate = (clone $query)->reorder()->getQuery()->selectRaw(
            'count(*) as orders_count, coalesce(sum(total_amount), 0) as total_amount_sum',
        )->first();

        return ApiResponse::success(
            AdminOrderResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'orders_count' => (int) ($aggregate->orders_count ?? 0),
                'total_amount_sum' => (int) ($aggregate->total_amount_sum ?? 0),
            ],
        );
    }

    /**
     * Summary uses the exact same supported filters as the list endpoint.
     * count includes every matching order; monetary totals exclude cancelled and voided orders.
     */
    public function summary(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Order::class);

        $query = $this->filteredOrdersQuery($request);
        $count = (clone $query)->count();
        $billable = (clone $query)->whereNotIn('status', [
            OrderStatus::Cancelled->value,
            OrderStatus::Voided->value,
        ]);

        $totalAmount = (int) (clone $billable)->sum('total_amount');
        $totalsByPaymentMethod = (clone $billable)
            ->selectRaw('payment_method, COALESCE(SUM(total_amount), 0) as total_amount')
            ->groupBy('payment_method')
            ->pluck('total_amount', 'payment_method')
            ->map(static fn ($amount): int => (int) $amount)
            ->all();

        return ApiResponse::success([
            'count' => $count,
            'total_amount' => $totalAmount,
            'totals_by_payment_method' => $totalsByPaymentMethod,
        ]);
    }

    /**
     * @return Builder<Order>
     */
    private function filteredOrdersQuery(Request $request): Builder
    {
        $request->validate([
            'search' => ['sometimes', 'string', 'max:100'],
            'status' => ['sometimes', 'string', Rule::in(array_map(static fn (OrderStatus $status): string => $status->value, OrderStatus::cases()))],
            'order_type' => ['sometimes', 'string', Rule::in(['immediate', 'preorder'])],
            'delivery_date' => ['sometimes', 'date_format:Y-m-d'],
            'delivery_slot_id' => ['sometimes', 'string', 'max:64'],
            'payment_method' => ['sometimes', 'string', Rule::in(['online', 'pos', 'cash', 'card_to_card'])],
            'sales_channel' => ['sometimes', 'string', 'max:64'],
            'invoice_sms' => ['sometimes', 'string', Rule::in(['sent', 'unsent'])],
            'customer_id' => ['sometimes', 'integer', 'min:1'],
            'from' => ['sometimes', 'date'],
            'to' => ['sometimes', 'date', 'after_or_equal:from'],
            'sort' => ['sometimes', 'string', Rule::in(['created_at', 'total_amount', 'status'])],
            'direction' => ['sometimes', 'string', Rule::in(['asc', 'desc'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'cursor_mode' => ['sometimes', 'boolean'],
            'cursor' => ['sometimes', 'nullable', 'string', 'max:2048'],
            'snapshot_max_id' => ['sometimes', 'integer', 'min:0'],
        ]);

        $query = Order::query();

        if ($request->filled('search')) {
            $search = '%'.$request->query('search').'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('order_number', 'like', $search)
                    ->orWhereHas('customer', function ($customerQuery) use ($search): void {
                        $customerQuery->where('name', 'like', $search)
                            ->orWhere('normalized_phone', 'like', $search);
                    });
            });
        }

        foreach (['status', 'order_type', 'delivery_slot_id', 'payment_method'] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $request->query($filter));
            }
        }

        if ($request->filled('delivery_date')) {
            $query->whereDate('delivery_date', $request->query('delivery_date'));
        }

        if ($request->filled('sales_channel')) {
            $query->whereHas('salesChannel', function ($channelQuery) use ($request): void {
                $channelQuery->where('code', $request->query('sales_channel'));
            });
        }

        if ($request->query('invoice_sms') === 'sent') {
            $query->where('invoice_sms_count', '>', 0);
        } elseif ($request->query('invoice_sms') === 'unsent') {
            $query->where('invoice_sms_count', 0);
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', (int) $request->query('customer_id'));
        }

        $timezone = (string) config('otragh.timezone', 'Asia/Tehran');
        if ($request->filled('from')) {
            [$operator, $boundary] = $this->dateBoundary((string) $request->query('from'), false, $timezone);
            $query->where('created_at', $operator, $boundary);
        }

        if ($request->filled('to')) {
            [$operator, $boundary] = $this->dateBoundary((string) $request->query('to'), true, $timezone);
            $query->where('created_at', $operator, $boundary);
        }

        return $query;
    }

    /**
     * Date-only values represent inclusive Asia/Tehran calendar days.
     * Date-time values remain exact instants for backward compatibility.
     *
     * @return array{0: string, 1: CarbonImmutable}
     */
    private function dateBoundary(string $value, bool $end, string $timezone): array
    {
        $dateOnly = preg_match('/^\\d{4}-\\d{2}-\\d{2}$/D', $value) === 1;
        $date = CarbonImmutable::parse($value, $timezone);

        if ($dateOnly) {
            $start = $date->startOfDay();

            return $end
                ? ['<', $start->addDay()->utc()]
                : ['>=', $start->utc()];
        }

        return [$end ? '<=' : '>=', $date->utc()];
    }

    /**
     * Customer-support-safe order projection. This is deliberately separate
     * from the broad AdminOrderResource and contains no financial or delivery PII.
     */
    public function support(Request $request): JsonResponse
    {
        $businessId = (int) $request->attributes->get('business_id');
        if ($businessId < 1) {
            abort(403);
        }

        $validated = $request->validate(['per_page' => ['sometimes', 'integer', 'min:1', 'max:100']]);
        $perPage = (int) ($validated['per_page'] ?? 25);
        $orders = Order::query()
            ->forBusiness($businessId)
            ->whereHas('customer', static fn (Builder $query) => $query->whereNull('archived_at'))
            ->with([
                'customer:id,name,normalized_phone',
                'items:id,order_id,name,unit,quantity,sort_order',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ApiResponse::success(
            $orders->getCollection()->map(static fn (Order $order): array => [
                'id' => (int) $order->id,
                'order_number' => $order->order_number,
                'status' => $order->status->value,
                'order_type' => $order->order_type->value,
                'created_at' => $order->created_at?->toIso8601String(),
                'estimated_ready_at' => $order->estimated_ready_at?->toIso8601String(),
                'delivery_date' => $order->delivery_date?->toDateString(),
                'delivery_slot_id' => $order->delivery_slot_id,
                'delivery_type' => $order->delivery_type,
                'customer' => [
                    'id' => (int) $order->customer->id,
                    'name' => $order->customer->name,
                    'phone' => $order->customer->normalized_phone,
                ],
                'items' => $order->items->map(static fn ($item): array => [
                    'id' => (int) $item->id,
                    'name' => $item->name,
                    'unit' => $item->unit->value,
                    'quantity' => (string) $item->quantity,
                ])->values()->all(),
            ])->values()->all(),
            [
                'page' => $orders->currentPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
                'last_page' => $orders->lastPage(),
            ],
        );
    }

    /**
     * Fulfilment-only projection. Delivery snapshot fields are explicitly
     * allow-listed; arbitrary snapshot keys and all financial/customer dossier
     * fields are excluded.
     */
    public function fulfilment(Request $request): JsonResponse
    {
        $businessId = (int) $request->attributes->get('business_id');
        if ($businessId < 1) {
            abort(403);
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $orders = Order::query()
            ->forBusiness($businessId)
            ->whereHas('customer', static fn (Builder $query) => $query->whereNull('archived_at'))
            ->with([
                'items' => static fn ($query) => $query
                    ->select(['id', 'order_id', 'name', 'unit', 'quantity', 'sort_order'])
                    ->with(['options:id,order_item_id,option_name,value_name,quantity'])
                    ->orderBy('sort_order')
                    ->orderBy('id'),
            ])
            ->orderBy('delivery_date')
            ->orderBy('delivery_slot_id')
            ->orderBy('created_at')
            ->orderBy('id')
            ->paginate($perPage);

        return ApiResponse::success(
            $orders->getCollection()->map(static function (Order $order): array {
                $snapshot = is_array($order->delivery_address_snapshot) ? $order->delivery_address_snapshot : [];
                $address = array_filter([
                    'label' => $snapshot['label'] ?? null,
                    'recipient_name' => $snapshot['recipient_name'] ?? null,
                    'recipient_phone' => $snapshot['recipient_phone'] ?? null,
                    'address_line' => $snapshot['address_line'] ?? null,
                    'postal_code' => $snapshot['postal_code'] ?? null,
                ], static fn ($value): bool => $value !== null && $value !== '');

                return [
                    'id' => (int) $order->id,
                    'order_number' => $order->order_number,
                    'status' => $order->status->value,
                    'order_type' => $order->order_type->value,
                    'estimated_ready_at' => $order->estimated_ready_at?->toIso8601String(),
                    'delivery_date' => $order->delivery_date?->toDateString(),
                    'delivery_slot_id' => $order->delivery_slot_id,
                    'delivery_type' => $order->delivery_type,
                    'packaging_type' => $order->packaging_type,
                    'delivery_address' => $address,
                    'items' => $order->items->map(static fn ($item): array => [
                        'id' => (int) $item->id,
                        'name' => $item->name,
                        'unit' => $item->unit->value,
                        'quantity' => (string) $item->quantity,
                        'options' => $item->options->map(static fn ($option): array => [
                            'option_name' => $option->option_name,
                            'value_name' => $option->value_name,
                            'quantity' => (int) $option->quantity,
                        ])->values()->all(),
                    ])->values()->all(),
                ];
            })->values()->all(),
            [
                'page' => $orders->currentPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
                'last_page' => $orders->lastPage(),
            ],
        );
    }

    public function show(Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        $order->load(['items.options', 'statusHistory', 'redemption', 'customer', 'salesChannel', 'payments', 'snappfoodDiscount']);

        return ApiResponse::success(AdminOrderResource::make($order)->resolve());
    }

    public function store(
        StoreAdminOrderRequest $request,
        OrderService $orders,
        IdempotencyService $idempotency,
    ): JsonResponse {
        return $idempotency->run(
            key: (string) $request->header('Idempotency-Key'),
            route: 'POST /api/v1/admin/orders',
            requestPayload: $request->validated(),
            user: $request->user(),
            callback: function () use ($request, $orders): JsonResponse {
                $order = $orders->createPosOrder($request->validated(), $request->user());

                return ApiResponse::success([
                    'order' => AdminOrderResource::make($order)->resolve(),
                    'invoice' => $this->invoicePayload($order),
                ], status: 201);
            },
            atomic: true,
        );
    }

    public function update(UpdateAdminOrderRequest $request, Order $order, OrderService $orders): JsonResponse
    {
        $updated = $orders->adminUpdate($order, $request->validated(), $request->user());

        return ApiResponse::success(['order' => AdminOrderResource::make($updated)->resolve()]);
    }

    public function transitions(TransitionOrderRequest $request, Order $order, OrderService $orders): JsonResponse
    {
        $updated = $orders->transition(
            $order,
            OrderStatus::from($request->validated('to_status')),
            $request->validated('reason'),
            $request->validated('estimated_ready_at'),
            $request->user(),
        );

        return ApiResponse::success(['order' => AdminOrderResource::make($updated)->resolve()]);
    }

    public function void(VoidOrderRequest $request, Order $order, OrderService $orders): JsonResponse
    {
        $updated = $orders->void(
            $order,
            $request->validated('reason'),
            $request->validated('refund_method'),
            $request->user(),
        );

        return ApiResponse::success([
            'order' => AdminOrderResource::make($updated)->resolve(),
            'reversal' => ['inventory' => true, 'refund_method' => $updated->refund_method],
        ]);
    }

    public function invoice(Request $request, Order $order, PdfRenderer $pdf): JsonResponse|Response
    {
        $this->authorize('view', $order);

        $order->load(['items.options', 'customer']);
        $payload = $this->invoicePayload($order);

        if ($request->query('format') === 'pdf') {
            $rows = '';
            foreach ($payload['items'] as $item) {
                $rows .= '<tr><td>'.e($item['name']).'</td><td>'.$item['quantity'].'</td><td>'.$item['unit_price'].'</td><td>'.$item['line_subtotal'].'</td></tr>';
            }
            $html = '<html><body dir="rtl"><h1>Invoice '.$payload['order_number'].'</h1>'
                .'<p>'.e((string) $payload['customer_name']).' / '.e((string) $payload['customer_phone']).'</p>'
                .'<table border="1" cellpadding="4"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead><tbody>'
                .$rows.'</tbody></table>'
                .'<p>Total: '.$payload['total_amount'].'</p></body></html>';

            return response($pdf->renderHtml($html), 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="invoice-'.$order->order_number.'.pdf"',
            ]);
        }

        return ApiResponse::success($payload);
    }

    public function sendInvoiceSms(
        Request $request,
        Order $order,
        InvoiceSmsService $invoiceSms,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $this->authorize('manage', $order);

        $key = $request->header('Idempotency-Key');
        if ($key === null || $key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            key: $key,
            route: 'POST /api/v1/admin/orders/'.$order->id.'/invoice-sms',
            requestPayload: ['order_id' => $order->id],
            user: $request->user(),
            callback: function () use ($order, $invoiceSms): JsonResponse {
                $message = $invoiceSms->queueForOrder($order);
                $order->refresh();

                return ApiResponse::success([
                    ...SmsMessageResource::make($message)->resolve(),
                    'invoice_sms_status' => $order->invoice_sms_status,
                    'invoice_sms_sent_at' => $order->invoice_sms_sent_at?->toIso8601String(),
                    'invoice_sms_count' => (int) $order->invoice_sms_count,
                ]);
            },
        );
    }

    public function sendSnappFoodDiscountSms(
        Request $request,
        Order $order,
        SnappFoodDiscountSmsService $discountSms,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $this->authorize('manage', $order);

        $key = $request->header('Idempotency-Key');
        if ($key === null || $key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            key: $key,
            route: 'POST /api/v1/admin/orders/'.$order->id.'/snappfood-discount-sms',
            requestPayload: ['order_id' => $order->id],
            user: $request->user(),
            callback: function () use ($order, $discountSms): JsonResponse {
                $message = $discountSms->queueForOrder($order);

                return ApiResponse::success(SmsMessageResource::make($message)->resolve());
            },
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function invoicePayload(Order $order): array
    {
        return [
            'order_number' => $order->order_number,
            'customer_name' => $order->customer?->name,
            'customer_phone' => $order->customer?->normalized_phone,
            'items' => $order->items->map(static fn ($item) => [
                'name' => $item->name,
                'quantity' => Quantity::toApi($item->quantity),
                'unit' => $item->unit->value,
                'unit_price' => $item->unit_price,
                'line_subtotal' => $item->line_subtotal,
            ])->values()->all(),
            'subtotal' => $order->subtotal,
            'discount_amount' => $order->discount_amount,
            'delivery_fee' => $order->delivery_fee,
            'total_amount' => $order->total_amount,
            'payment_method' => $order->payment_method->value,
            'created_at' => $order->created_at?->toIso8601String(),
        ];
    }
}
