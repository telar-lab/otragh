<?php

namespace App\Support;

final class PaymentReturnUrl
{
    private const ALLOWED_PATHS = ['/orders'];

    /**
     * @param  array<int, string>  $allowedHosts
     */
    public static function sanitize(?string $returnUrl, array $allowedHosts = [], bool $allowPaymentLinkPath = false): ?string
    {
        if ($returnUrl === null || trim($returnUrl) === '' || strlen($returnUrl) > 2048) {
            return null;
        }

        if (str_starts_with($returnUrl, '//')
            || str_contains($returnUrl, '\\')
            || preg_match('/[\x00-\x20\x7f]/', $returnUrl) === 1) {
            return null;
        }

        $parts = parse_url($returnUrl);
        $app = parse_url((string) config('app.url'));

        if (! is_array($parts) || ! is_array($app)) {
            return null;
        }

        if (isset($parts['user']) || isset($parts['pass']) || isset($parts['fragment'])) {
            return null;
        }

        $appHost = strtolower((string) ($app['host'] ?? ''));
        $appScheme = strtolower((string) ($app['scheme'] ?? 'https'));
        $host = strtolower((string) ($parts['host'] ?? ''));
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));

        if ($appHost === '' || $host === '' || $scheme !== $appScheme || ! in_array($scheme, ['http', 'https'], true)) {
            return null;
        }

        $allowedHosts = array_values(array_filter(array_map(
            static fn ($allowedHost): string => strtolower(trim((string) $allowedHost)),
            $allowedHosts,
        )));
        $allowedHosts[] = $appHost;

        if (! in_array($host, array_unique($allowedHosts), true)) {
            return null;
        }

        $defaultPort = $scheme === 'https' ? 443 : 80;
        $expectedPort = $host === $appHost ? ($app['port'] ?? $defaultPort) : $defaultPort;
        $port = $parts['port'] ?? $defaultPort;

        if ($port !== $expectedPort) {
            return null;
        }

        $path = $parts['path'] ?? '/';
        $isOrderPath = in_array($path, self::ALLOWED_PATHS, true);
        $isPaymentLinkPath = $allowPaymentLinkPath
            && preg_match('#^/pay/[A-Za-z0-9_-]{16,128}$#D', $path) === 1;

        if (! $isOrderPath && ! $isPaymentLinkPath) {
            return null;
        }

        $query = [];
        if (isset($parts['query'])) {
            parse_str($parts['query'], $query);
        }

        if ($isPaymentLinkPath) {
            if ($query !== []) {
                return null;
            }
        } else {
            if (array_diff(array_keys($query), ['invoice', 'orderId']) !== []) {
                return null;
            }

            if (isset($query['invoice'])
                && (! is_string($query['invoice']) || preg_match('/^[A-Za-z0-9_-]{1,64}$/D', $query['invoice']) !== 1)) {
                return null;
            }

            if (isset($query['orderId'])
                && (! is_string($query['orderId']) || preg_match('/^[1-9][0-9]{0,19}$/D', $query['orderId']) !== 1)) {
                return null;
            }
        }

        $authority = $host.($port !== $defaultPort ? ':'.$port : '');
        $normalized = $scheme.'://'.$authority.$path;
        $queryString = $query === [] ? '' : http_build_query($query, '', '&', PHP_QUERY_RFC3986);

        return $queryString === '' ? $normalized : $normalized.'?'.$queryString;
    }
}
