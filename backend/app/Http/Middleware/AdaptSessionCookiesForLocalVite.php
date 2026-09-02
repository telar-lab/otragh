<?php

namespace App\Http\Middleware;

use App\Support\LocalViteSessions;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class AdaptSessionCookiesForLocalVite
{
    public function handle(Request $request, Closure $next): Response
    {
        LocalViteSessions::adaptCookieConfig($request);

        return $next($request);
    }
}
