<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminPasswordOtpRequestRequest;
use App\Http\Requests\Auth\AdminPasswordResetRequest;
use App\Http\Resources\OtpChallengeResource;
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

        return ApiResponse::success(OtpChallengeResource::make($challenge)->resolve());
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
