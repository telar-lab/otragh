<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\RegisterShift;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Pdf\PdfRenderer;
use App\Services\Shift\ShiftService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

final class ShiftController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = RegisterShift::query()->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success($paginator->items(), [
            'page' => $paginator->currentPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'last_page' => $paginator->lastPage(),
        ]);
    }

    public function store(Request $request, ShiftService $shifts): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $data = $request->validate([
            'opening_cash' => ['required', 'integer', 'min:0'],
            'register_identifier' => ['required', 'string', 'max:64'],
        ]);

        $shift = $shifts->open($data, $request->user());

        return ApiResponse::success($shift, status: 201);
    }

    public function close(
        Request $request,
        RegisterShift $shift,
        ShiftService $shifts,
        IdempotencyService $idempotency,
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);
        $data = $request->validate([
            'counted_cash' => ['required', 'integer', 'min:0'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'version' => ['required', 'integer', 'min:1'],
        ]);

        $key = $request->header('Idempotency-Key');
        if ($key === null || $key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            $key,
            'admin.shifts.close.'.$shift->id,
            $data,
            $request->user(),
            function () use ($shifts, $shift, $data, $request): JsonResponse {
                $closed = $shifts->close($shift, $data, $request->user());

                return ApiResponse::success([
                    'shift' => $closed,
                    'z_report' => $closed->zReport,
                ]);
            },
        );
    }

    public function zReport(Request $request, RegisterShift $shift, PdfRenderer $pdf): JsonResponse|Response
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $shift->load('zReport');
        $report = $shift->zReport;
        abort_if($report === null, 404);

        $payload = [
            'shift_id' => $shift->id,
            'register_identifier' => $shift->register_identifier,
            'orders_count' => $report->orders_count,
            'gross_sales' => $report->gross_sales,
            'net_sales' => $report->net_sales,
            'cash_sales' => $report->cash_sales,
            'pos_sales' => $report->pos_sales,
            'online_sales' => $report->online_sales,
            'expected_cash' => $shift->expected_cash,
            'counted_cash' => $shift->counted_cash,
            'variance' => $shift->variance,
        ];

        if ($request->query('format') === 'pdf') {
            $html = '<html><body dir="rtl"><h1>Z-Report</h1><pre>'.e(json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)).'</pre></body></html>';

            return response($pdf->renderHtml($html), 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="z-report-'.$shift->id.'.pdf"',
            ]);
        }

        return ApiResponse::success($payload);
    }
}
