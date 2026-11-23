<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RunPrelaunchResetRequest;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Operations\PrelaunchResetService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class PrelaunchResetController extends Controller
{
    public function store(
        RunPrelaunchResetRequest $request,
        PrelaunchResetService $reset,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $reset->assertEnabled();

        $key = $request->header('Idempotency-Key');
        if (! is_string($key) || $key === '') {
            return ApiResponse::error('Idempotency-Key header is required.', 'VALIDATION_FAILED', 422, [
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        $validated = $request->validated();

        return $idempotency->run(
            key: $key,
            route: 'POST /api/v1/admin/operations/prelaunch-reset',
            requestPayload: [
                'confirmation' => $validated['confirmation'],
                'backup_acknowledged' => true,
            ],
            user: $request->user(),
            callback: function () use ($reset, $request): JsonResponse {
                $result = $reset->run($request->user());

                return ApiResponse::success($result);
            },
        );
    }
}
