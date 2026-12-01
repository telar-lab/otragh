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

final class AdminLoginController extends Controller
{
    public function __invoke(AdminLoginRequest $request, AuditLogger $auditLogger): JsonResponse
    {
        $credentials = $request->validated();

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
            return ApiResponse::error('Invalid credentials.', 'AUTH_FAILED', 422, [
                'username' => ['These credentials do not match our records.'],
            ]);
        }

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
