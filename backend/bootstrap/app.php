<?php

use App\Http\Middleware\AdaptSessionCookiesForLocalVite;
use App\Http\Middleware\AssignRequestId;
use App\Http\Middleware\EnsureActiveBusinessMembership;
use App\Http\Middleware\EnsureBusinessPermission;
use App\Http\Middleware\EnsureUserRole;
use App\Http\Middleware\LogFailedApiResponse;
use App\Http\Middleware\SuppressUnauthenticatedSessionCookie;
use App\Http\Middleware\VerifyMonitoringToken;
use App\Support\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        apiPrefix: 'api',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // The application is an API-backed SPA and does not define a named
        // "login" route. API guests must reach the AuthenticationException
        // JSON renderer (401), never Laravel's default route('login') redirect.
        // Browser navigation outside the API falls back to the SPA entry point.
        $middleware->redirectGuestsTo(
            fn (Request $request): ?string => $request->is('api/*') ? null : '/',
        );

        // Runs outside the group stack, so it sees the final response after
        // StartSession has attached its cookie. Unauthenticated API traffic
        // must never replace an authenticated browser session cookie.
        $middleware->append(SuppressUnauthenticatedSessionCookie::class);

        $middleware->prependToGroup('web', AdaptSessionCookiesForLocalVite::class);
        $middleware->prependToGroup('api', AdaptSessionCookiesForLocalVite::class);
        $middleware->appendToGroup('api', [
            AssignRequestId::class,
            LogFailedApiResponse::class,
        ]);
        $middleware->alias([
            'role' => EnsureUserRole::class,
            'business.permission' => EnsureBusinessPermission::class,
            'business.membership' => EnsureActiveBusinessMembership::class,\n            'business.membership' => EnsureActiveBusinessMembership::class,
            'monitoring' => VerifyMonitoringToken::class,
        ]);
        $middleware->throttleApi();
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (ValidationException $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error(
                message: 'The given data was invalid.',
                code: 'VALIDATION_FAILED',
                status: $exception->status,
                errors: $exception->errors(),
            );
        });

        $exceptions->render(function (AuthenticationException $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return ApiResponse::error(
                message: 'Unauthenticated.',
                code: 'UNAUTHENTICATED',
                status: 401,
            );
        });

        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            $status = $exception->getStatusCode();
            $code = match ($status) {
                401 => 'UNAUTHENTICATED',
                403 => 'FORBIDDEN',
                404 => 'NOT_FOUND',
                409 => 'CONFLICT',
                429 => 'RATE_LIMITED',
                default => 'HTTP_ERROR',
            };

            return ApiResponse::error(
                message: $exception->getMessage() !== '' ? $exception->getMessage() : 'Request failed.',
                code: $code,
                status: $status,
                headers: $exception->getHeaders(),
            );
        });
    })->create();
