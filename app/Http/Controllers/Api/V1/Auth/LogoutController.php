<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Services\Audit\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

final class LogoutController extends Controller
{
    public function __invoke(Request $request, AuditLogger $auditLogger): JsonResponse
    {
        if ($user = $request->user()) {
            $auditLogger->record(
                action: 'auth.logout',
                resourceType: 'user',
                resourceId: (string) $user->id,
                actor: $user,
            );
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::success(['logged_out' => true]);
    }
}
