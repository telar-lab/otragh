<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Auth\SessionGuard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Symfony\Component\HttpFoundation\Response;

final class RefreshAdminRememberCookie
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->hasSession()) {
            return $next($request);
        }

        $user = $request->user();
        if (! $user instanceof User || ! $user->isAdmin()) {
            return $next($request);
        }

        /** @var SessionGuard $guard */
        $guard = Auth::guard('web');
        $remembered = $request->session()->get('admin_remembered') === true || $guard->viaRemember();
        $rememberToken = $user->getRememberToken();

        if ($remembered && is_string($rememberToken) && $rememberToken !== '') {
            $duration = (int) config('auth.admin_remember_duration_minutes', 20160);
            $request->session()->put('admin_remembered', true);

            // Laravel's SessionGuard recaller format: identifier|remember-token|password-hash.
            $recallerValue = implode('|', [
                (string) $user->getAuthIdentifier(),
                $rememberToken,
                $guard->hashPasswordForCookie($user->getAuthPassword()),
            ]);

            Cookie::queue(cookie(
                $guard->getRecallerName(),
                $recallerValue,
                $duration,
                config('session.path', '/'),
                config('session.domain'),
                config('session.secure'),
                config('session.http_only', true),
                false,
                config('session.same_site', 'lax'),
            ));
        }

        return $next($request);
    }
}
