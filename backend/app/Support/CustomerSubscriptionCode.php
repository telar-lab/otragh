<?php

namespace App\Support;

final class CustomerSubscriptionCode
{
    public const INVALID_MESSAGE = 'کد اشتراک باید فقط رقم باشد، بدون صفر ابتدایی، حداکثر ۱۰ رقم.';

    public const DUPLICATE_MESSAGE = 'این کد اشتراک قبلاً ثبت شده است.';

    public const REQUIRED_MESSAGE = 'کد اشتراک را نمی‌توان خالی گذاشت.';

    public static function parseOptional(?string $raw): ?string
    {
        if ($raw === null) {
            return null;
        }

        $trimmed = trim($raw);

        return $trimmed === '' ? null : $trimmed;
    }

    public static function isValidShape(string $code): bool
    {
        return (bool) preg_match('/^[1-9][0-9]{0,9}$/', $code);
    }
}
