<?php

namespace App\Support;

final class WebOtpOrigin
{
    /**
     * Host only (no scheme/port), for the WebOTP SMS last line `@host #code`.
     *
     * @see https://developer.mozilla.org/en-US/docs/Web/API/WebOTP_API#sms_message_format
     */
    public static function host(?string $configured, ?string $appUrl): string
    {
        $explicit = trim((string) $configured);
        if ($explicit !== '') {
            $explicit = preg_replace('#^https?://#i', '', $explicit) ?? $explicit;
            $explicit = explode('/', $explicit, 2)[0];
            $explicit = explode(':', $explicit, 2)[0];

            return $explicit;
        }

        $host = parse_url((string) $appUrl, PHP_URL_HOST);

        return is_string($host) && $host !== '' ? $host : '';
    }
}
