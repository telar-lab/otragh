<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Enums\OtpPurpose;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\CustomerOtpRequestRequest;
use App\Http\Requests\Auth\CustomerOtpVerifyRequest;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\OtpChallengeResource;
use App\Http\Resources\UserResource;
use App\Services\Auth\OtpService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

final class CustomerOtpController extends Controller
{
    public function request(CustomerOtpRequestRequest $request, OtpService $otpService): JsonResponse
    {
        $validated = $request->validated();

        $challenge = $otpService->requestCustomerOtp(
            phone: $validated['phone'],
            purpose: OtpPurpose::from($validated['purpose']),
            authenticatedUser: $request->user(),
        );

        return ApiResponse::success(OtpChallengeResource::make($challenge)->resolve());
    }

    public function verify(CustomerOtpVerifyRequest $request, OtpService $otpService): JsonResponse
    {
        $validated = $request->validated();

        $result = $otpService->verifyCustomerOtp(
            challengeId: $validated['challenge_id'],
            code: $validated['code'],
            name: $validated['name'] ?? null,
            address: $validated['address'] ?? null,
        );

        Auth::login($result['user']);
        $request->session()->regenerate();
        $request->session()->save(); // force DB write before response; avoids terminate()-phase race on the next request

        $user = $result['user']->loadMissing(['customer.addresses']);

        return ApiResponse::success([
            'user' => UserResource::make($user)->resolve(),
            'role' => $result['role'],
            'customer' => $user->customer ? CustomerResource::make($user->customer)->resolve() : null,
            'verification_token' => $result['verification_token'],
        ]);
    }
}
