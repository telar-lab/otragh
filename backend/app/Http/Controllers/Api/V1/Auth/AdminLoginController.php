<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminLoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Auth\SessionGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

final class AdminLoginController extends Controller
{
    public function __invoke(AdminLoginRequest $request, AuditLogger $auditLogger): JsonResponse
    {
        $credentials = $request->validated();
        $normalizedIdentifier = Str::lower(trim($credentials['username']));
        $ipAddress = (string) $request->ip();
        $accountKey = 'admin-login:account:'.hash('sha256', $normalizedIdentifier);
        $accountIpKey = 'admin-login:account-ip:'.hash('sha256', $normalizedIdentifier.'|'.$ipAddress);

        $accountMaxAttempts = max(1, (int) config('auth.admin_login_rate_limit.account_max_attempts', 10));
        $accountDecaySeconds = max(1, (int) config('auth.admin_login_rate_limit.account_decay_seconds', 3600));
        $accountIpMaxAttempts = max(1, (int) config('auth.admin_login_rate_limit.account_ip_max_attempts', 5));
        $accountIpDecaySeconds = max(1, (int) config('auth.admin_login_rate_limit.account_ip_decay_seconds', 900));

        $retryAfterValues = [];
        if (RateLimiter::tooManyAttempts($accountKey, $accountMaxAttempts)) {
            $retryAfterValues[] = RateLimiter::availableIn($accountKey);
        }
        if (RateLimiter::tooManyAttempts($accountIpKey, $accountIpMaxAttempts)) {
            $retryAfterValues[] = RateLimiter::availableIn($accountIpKey);
        }

        if ($retryAfterValues !== []) {
            $retryAfter = max(1, max($retryAfterValues));

            return ApiResponse::error(
                'تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً بعداً دوباره تلاش کنید.',
                'ADMIN_LOGIN_RATE_LIMITED',
                429,
                headers: ['Retry-After' => (string) $retryAfter],
            );
        }

        $remember = (bool) ($credentials['remember'] ?? false);

        /** @var SessionGuard $guard */
        $guard = Auth::guard('web');
        $defaultRememberDuration = (int) config('auth.remember_duration_minutes', 576000);
        $guard->setRememberDuration((int) config('auth.admin_remember_duration_minutes', 20160));

        try {
            $authenticated = $guard->attempt([
                'username' => $credentials['username'],
                'password' => $credentials['password'],
                'role' => 'admin',
            ], $remember);
        } finally {
            $guard->setRememberDuration($defaultRememberDuration);
        }

        if (! $authenticated) {
            RateLimiter::hit($accountKey, $accountDecaySeconds);
            RateLimiter::hit($accountIpKey, $accountIpDecaySeconds);

            return ApiResponse::error('Invalid credentials.', 'AUTH_FAILED', 422, [
                'username' => ['These credentials do not match our records.'],
            ]);
        }

        RateLimiter::clear($accountKey);
        RateLimiter::clear($accountIpKey);

        if ($remember) {
            $request->session()->put('admin_remembered', true);
        } else {
            $request->session()->forget('admin_remembered');
        }

        $request->session()->regenerate();
        $request->session()->save(); // force DB write before response; avoids terminate()-phase race on the next request

        $user = $request->user();
        if (! $user instanceof User) {
            Auth::logout();

            return ApiResponse::error('Invalid credentials.', 'AUTH_FAILED', 422);
        }

        if (! $user->isAdmin()) {
            Auth::logout();

            return ApiResponse::error('Forbidden.', 'FORBIDDEN', 403);
        }

        $auditLogger->record(
            action: 'admin.login',
            resourceType: 'user',
            resourceId: (string) $user->id,
            after: ['username' => $user->username],
            actor: $user,
        );

        return ApiResponse::success([
            'user' => UserResource::make($user),
            'role' => $user->role->value,
        ]);
    }
}
