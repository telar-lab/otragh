<?php

namespace App\Support;

final class LogRedactor
{
    private const SENSITIVE_KEY = '/password|secret|authorization|cookie|api[_-]?key|(?<!request_)token/i';

    public static function redactPath(string $path): string
    {
        $redacted = preg_replace('#(/api/v1/payment-links/)[^/?]+#', '$1[redacted]', $path);

        return $redacted ?? $path;
    }

    public static function redact(mixed $value): mixed
    {
        if (is_array($value)) {
            $out = [];
            foreach ($value as $key => $item) {
                if (is_string($key) && self::isSensitiveKey($key, $item)) {
                    $out[$key] = '[redacted]';

                    continue;
                }

                $out[$key] = self::redact($item);
            }

            return $out;
        }

        if (is_string($value)) {
            return self::maskPhonesIn($value);
        }

        return $value;
    }

    private static function isSensitiveKey(string $key, mixed $value): bool
    {
        if (preg_match(self::SENSITIVE_KEY, $key) === 1) {
            return true;
        }

        return strcasecmp($key, 'code') === 0
            && is_string($value)
            && preg_match('/^\d{4,8}$/', $value) === 1;
    }

    private static function maskPhonesIn(string $value): string
    {
        $masked = preg_replace_callback(
            '/(?<!\d)0?9\d{9}(?!\d)/',
            static function (array $match): string {
                $normalized = strlen($match[0]) === 10 ? '0'.$match[0] : $match[0];

                return PhoneNormalizer::mask($normalized) ?? $match[0];
            },
            $value,
        );

        return $masked ?? $value;
    }
}
