<?php

namespace App\Http\Middleware;

use App\Models\Business;
use App\Models\BusinessMembership;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureActiveBusinessMembership
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            return ApiResponse::error('Unauthenticated.', 'UNAUTHENTICATED', 401);
        }

        if (! $user->isAdmin()) {
            return ApiResponse::error('Forbidden.', 'FORBIDDEN', 403);
        }

        $rawBusinessId = $request->route('business');
        if ($rawBusinessId instanceof Business) {
            $rawBusinessId = $rawBusinessId->getKey();
        }
        $rawBusinessId ??= $request->header('X-Business-Id');

        $businessId = filter_var(
            is_string($rawBusinessId) || is_int($rawBusinessId) ? $rawBusinessId : null,
            FILTER_VALIDATE_INT,
            ['options' => ['min_range' => 1]],
        );

        if ($businessId === false || $businessId === null) {
            return ApiResponse::error(
                'An explicit business context is required.',
                'BUSINESS_CONTEXT_REQUIRED',
                403,
            );
        }

        /** @var BusinessMembership|null $membership */
        $membership = $user->businessMemberships()
            ->where('business_id', $businessId)
            ->where('status', 'active')
            ->whereNotNull('activated_at')
            ->whereNull('suspended_at')
            ->whereHas('business', static fn ($query) => $query->where('status', 'active'))
            ->with(['business', 'roles.permissions'])
            ->first();

        if ($membership === null) {
            return ApiResponse::error('Forbidden.', 'FORBIDDEN', 403);
        }

        $request->attributes->set('business_id', (int) $businessId);
        $request->attributes->set('business_membership', $membership);

        return $next($request);
    }
}
