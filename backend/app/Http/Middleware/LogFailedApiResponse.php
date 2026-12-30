<?php

namespace App\Http\Middleware;

use App\Support\LogRedactor;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final class LogFailedApiResponse
{
    private const BODY_LIMIT = 4096;

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($this->shouldLog($request, $response)) {
            $this->write($request, $response);
        }

        return $response;
    }

    private function shouldLog(Request $request, Response $response): bool
    {
        if (app()->environment('production')) {
            return false;
        }

        if (! config('otragh.debug_api.log_failed_api')) {
            return false;
        }

        if ($request->is('api/v1/_debug', 'api/v1/_debug/*')) {
            return false;
        }

        return $response->getStatusCode() >= 400;
    }

    private function write(Request $request, Response $response): void
    {
        $status = $response->getStatusCode();
        $payload = $this->decodeBody($response);
        $exception = $this->attachedException($response);

        $context = [
            'request_id' => $request->attributes->get('request_id') ?? (app()->bound('request_id') ? app('request_id') : null),
            'method' => $request->method(),
            'path' => LogRedactor::redactPath('/'.ltrim($request->path(), '/')),
            'status' => $status,
        ];

        if (is_array($payload)) {
            if (isset($payload['code']) && is_string($payload['code'])) {
                $context['code'] = $payload['code'];
            }
            if (isset($payload['message']) && is_string($payload['message'])) {
                $context['message'] = $payload['message'];
            }
            if (isset($payload['errors']) && is_array($payload['errors'])) {
                $context['errors'] = LogRedactor::redact($payload['errors']);
            }
        }

        $context['body'] = $this->truncate(LogRedactor::redact($payload));

        if ($exception instanceof Throwable) {
            $context['exception_class'] = $exception::class;
            $context['exception_message'] = $exception->getMessage();
        }

        Log::log(
            $status >= 500 ? 'error' : 'warning',
            'Failed API response',
            $context,
        );
    }

    private function decodeBody(Response $response): mixed
    {
        $content = $response->getContent();
        if (! is_string($content) || $content === '') {
            return null;
        }

        $decoded = json_decode($content, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            return $decoded;
        }

        return $content;
    }

    private function truncate(mixed $value): mixed
    {
        $encoded = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if (! is_string($encoded)) {
            return '[unencodable]';
        }

        if (strlen($encoded) <= self::BODY_LIMIT) {
            return $value;
        }

        return substr($encoded, 0, self::BODY_LIMIT).'…';
    }

    private function attachedException(Response $response): ?Throwable
    {
        $exception = get_object_vars($response)['exception'] ?? null;

        return $exception instanceof Throwable ? $exception : null;
    }
}
