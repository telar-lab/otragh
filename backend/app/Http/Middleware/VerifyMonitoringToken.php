<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class VerifyMonitoringToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $configuredToken = config('otragh.monitoring.token');
        $allowedIps = config('otragh.monitoring.allowed_ips', []);

        if ($configuredToken !== null && $configuredToken !== '') {
            $provided = $request->bearerToken() ?? $request->header('X-Monitoring-Token');

            if (! hash_equals($configuredToken, (string) $provided)) {
                return ApiResponse::error('Forbidden.', 'FORBIDDEN', 403);
            }

            return $next($request);
        }

        if ($allowedIps !== []) {
            if (in_array($request->ip(), $allowedIps, true)) {
                return $next($request);
            }

            return ApiResponse::error('Forbidden.', 'FORBIDDEN', 403);
        }

        if (app()->environment(['local', 'testing'])) {
            return $next($request);
        }

        return ApiResponse::error('Monitoring is not configured.', 'MONITORING_DISABLED', 503);
    }
}
