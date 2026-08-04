<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ReportExport;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Report\ReportService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class ReportController extends Controller
{
    public function sales(Request $request, ReportService $reports): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        return ApiResponse::success($reports->sales($request->query()));
    }

    public function items(Request $request, ReportService $reports): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $result = $reports->items($request->query());

        return ApiResponse::success($result['items'], $result['meta']);
    }

    public function customers(Request $request, ReportService $reports): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        return ApiResponse::success($reports->customers($request->query()));
    }

    public function export(Request $request, ReportService $reports, IdempotencyService $idempotency): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $data = $request->validate([
            'report_type' => ['required', Rule::in(['sales', 'items', 'customers'])],
            'format' => ['sometimes', Rule::in(['csv', 'xlsx'])],
            'filters' => ['sometimes', 'array'],
        ]);

        $key = $request->header('Idempotency-Key');
        if ($key === null || $key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            $key,
            'admin.reports.exports',
            $data,
            $request->user(),
            function () use ($data, $reports, $request): JsonResponse {
                $export = $reports->queueExport($data, $request->user());

                return ApiResponse::success([
                    'id' => $export->id,
                    'status' => $export->status,
                    'status_url' => url('/api/v1/admin/reports/exports/'.$export->id),
                ], status: 202);
            },
        );
    }

    public function exportStatus(Request $request, ReportExport $export): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        return ApiResponse::success([
            'id' => $export->id,
            'report_type' => $export->report_type,
            'format' => $export->format,
            'status' => $export->status,
            'disk_path' => $export->disk_path,
            'error_message' => $export->error_message,
            'completed_at' => $export->completed_at?->toIso8601String(),
        ]);
    }
}
