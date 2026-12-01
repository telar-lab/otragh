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
use App\Support\ApiResponse;
use App\Support\Quantity;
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
        $request->validate(['invoice_sms' => ['sometimes', 'string', Rule::in(['sent', 'unsent'])]]);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = Order::query()->with(['customer', 'salesChannel', 'payments']);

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

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('order_type')) {
            $query->where('order_type', $request->query('order_type'));
        }

        if ($request->filled('delivery_date')) {
            $query->whereDate('delivery_date', $request->query('delivery_date'));
        }

        if ($request->filled('delivery_slot_id')) {
            $query->where('delivery_slot_id', $request->query('delivery_slot_id'));
        }

        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->query('payment_method'));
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

        if ($request->filled('from')) {
            $query->where('created_at', '>=', $request->query('from'));
        }

        if ($request->filled('to')) {
            $query->where('created_at', '<=', $request->query('to'));
        }

        $sort = in_array($request->query('sort'), ['created_at', 'total_amount', 'status'], true)
            ? $request->query('sort')
            : 'created_at';
        $direction = $request->query('direction') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $direction);

        $paginator = $query->paginate($perPage);

        $aggregate = (clone $query)->getQuery()->reorder()->selectRaw(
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

    public function show(Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        $order->load(['items.options', 'statusHistory', 'redemption', 'customer', 'salesChannel', 'payments']);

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
