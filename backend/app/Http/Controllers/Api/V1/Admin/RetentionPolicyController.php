<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\Retention\RetentionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RetentionPolicyController extends Controller
{
    public function show(Request $request, RetentionService $retention): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $policy = $retention->current();

        return ApiResponse::success([
            'orders_years' => $policy->orders_years,
            'payments_years' => $policy->payments_years,
            'audit_logs_years' => $policy->audit_logs_years,
            'sms_messages_years' => $policy->sms_messages_years,
            'otp_days' => $policy->otp_days,
            'legal_hold' => $policy->legal_hold,
            'last_cleanup_at' => $policy->last_cleanup_at?->toIso8601String(),
            'last_cleanup_summary' => $policy->last_cleanup_summary,
            'floors' => RetentionService::FLOORS,
            'version' => $policy->version,
        ]);
    }

    public function update(Request $request, RetentionService $retention): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $data = $request->validate([
            'version' => ['required', 'integer', 'min:1'],
            'confirm' => ['required', 'accepted'],
            'orders_years' => ['sometimes', 'integer', 'min:1'],
            'payments_years' => ['sometimes', 'integer', 'min:1'],
            'audit_logs_years' => ['sometimes', 'integer', 'min:1'],
            'sms_messages_years' => ['sometimes', 'integer', 'min:1'],
            'otp_days' => ['sometimes', 'integer', 'min:1'],
            'legal_hold' => ['sometimes', 'boolean'],
        ]);

        $policy = $retention->update($data, $request->user());

        return ApiResponse::success([
            'orders_years' => $policy->orders_years,
            'payments_years' => $policy->payments_years,
            'audit_logs_years' => $policy->audit_logs_years,
            'sms_messages_years' => $policy->sms_messages_years,
            'otp_days' => $policy->otp_days,
            'legal_hold' => $policy->legal_hold,
            'version' => $policy->version,
            'audit_id' => null,
        ]);
    }
}
