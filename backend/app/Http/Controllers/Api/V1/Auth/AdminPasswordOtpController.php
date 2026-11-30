<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminPasswordOtpRequestRequest;
use App\Http\Requests\Auth\AdminPasswordResetRequest;
use App\Services\Auth\OtpService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class AdminPasswordOtpController extends Controller
{
    public function request(AdminPasswordOtpRequestRequest $request, OtpService $otpService): JsonResponse
    {
        $validated = $request->validated();
        $challenge = $otpService->requestAdminPasswordReset(
            username: $validated['username'] ?? null,
            phone: $validated['phone'] ?? null,
        );

        // Deliberately omit the destination so recovery responses do not disclose admin phone details.
        return ApiResponse::success([
            'accepted' => true,
            'challenge_id' => $challenge->id,
            'expires_at' => $challenge->expires_at->toIso8601String(),
            'resend_at' => $challenge->resend_available_at->toIso8601String(),
        ]);
    }

    public function reset(AdminPasswordResetRequest $request, OtpService $otpService): JsonResponse
    {
        $validated = $request->validated();

        $otpService->resetAdminPassword(
            challengeId: $validated['challenge_id'],
            code: $validated['code'],
            password: $validated['password'],
        );

        return ApiResponse::success(['reset' => true]);
    }
}
