<?php

namespace App\Support;

use Illuminate\Http\Request;

final class LocalViteSessions
{
    /** @return list<string> */
    public static function extraStatefulDomains(): array
    {
        return ['localhost:3000', '127.0.0.1:3000'];
    }

    public static function enabled(): bool
    {
        if ((string) config('app.env') !== 'production') {
            return true;
        }

        return parse_url((string) config('app.url'), PHP_URL_HOST) === 'dev.otragh3.ir';
    }

    public static function originIsLocalVite(string $refererOrOrigin): bool
    {
        $url = str_contains($refererOrOrigin, '://') ? $refererOrOrigin : 'http://'.$refererOrOrigin;
        $host = parse_url($url, PHP_URL_HOST);
        $port = parse_url($url, PHP_URL_PORT);

        return in_array($host, ['localhost', '127.0.0.1'], true) && $port === 3000;
    }

    public static function isLocalViteRequest(Request $request): bool
    {
        $refererOrOrigin = $request->headers->get('referer') ?: $request->headers->get('origin');
        if ($refererOrOrigin === null || $refererOrOrigin === '') {
            return false;
        }

        return self::originIsLocalVite($refererOrOrigin);
    }

    public static function apply(): void
    {
        if (! self::enabled()) {
            return;
        }

        config([
            'sanctum.stateful' => array_values(array_unique(array_filter([
                ...config('sanctum.stateful', []),
                ...self::extraStatefulDomains(),
            ]))),
        ]);
    }

    public static function adaptCookieConfig(Request $request): void
    {
        self::apply();

        if (! self::enabled() || ! self::isLocalViteRequest($request)) {
            return;
        }

        config([
            'session.domain' => null,
            'session.secure' => false,
        ]);
    }
}
