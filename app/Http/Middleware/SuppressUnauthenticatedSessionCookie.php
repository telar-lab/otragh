<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Response;

/**
 * Prevents unauthenticated API responses from rotating the browser session.
 *
 * Laravel's StartSession middleware attaches a fresh session cookie to every
 * response. Because the SPA issues several API requests concurrently, an
 * unauthenticated response (401, public endpoint, throttled request) arriving
 * after an authenticated response would replace the browser's valid session
 * cookie with an empty session and make the next request look logged out.
 *
 * Session-establishing routes (auth endpoints and the CSRF bootstrap) keep
 * their cookies; every other response without an authenticated user drops the
 * session and CSRF cookies, so the browser keeps the session it already had.
 * That includes API data, the SPA shell and `/storage/*` media: an image
 * request or page load that started before login can otherwise land after the
 * login response and overwrite the fresh session cookie.
 */
final class SuppressUnauthenticatedSessionCookie
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($this->isSessionEstablishingRoute($request)) {
            return $response;
        }

        if ($request->user() !== null) {
            return $response;
        }

        $cookies = $response->headers->getCookies();
        $kept = array_values(array_filter(
            $cookies,
            fn (Cookie $cookie): bool => ! in_array($cookie->getName(), [
                (string) config('session.cookie'),
                'XSRF-TOKEN',
            ], true),
        ));

        if (count($kept) === count($cookies)) {
            return $response;
        }

        $response->headers->remove('Set-Cookie');
        foreach ($kept as $cookie) {
            $response->headers->setCookie($cookie);
        }

        return $response;
    }

    private function isSessionEstablishingRoute(Request $request): bool
    {
        // Login, logout, OTP and password resets legitimately create, rotate or
        // clear the session cookie. So does the Sanctum CSRF bootstrap, which
        // must persist the token it hands to the SPA. Everything else must not.
        return $request->is('api/v1/auth/*') || $request->is('sanctum/csrf-cookie');
    }
}
