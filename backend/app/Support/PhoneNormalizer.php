<?php

namespace App\Support;

use InvalidArgumentException;

final class PhoneNormalizer
{
    public static function normalize(?string $phone): ?string
    {
        if ($phone === null || trim($phone) === '') {
            return null;
        }

        $digits = preg_replace('/\D+/', '', self::toWesternDigits($phone));

        if ($digits === null || $digits === '') {
            throw new InvalidArgumentException('Phone number is invalid.');
        }

        if (str_starts_with($digits, '0098') && strlen($digits) === 14) {
            $digits = '0'.substr($digits, 4);
        }

        if (str_starts_with($digits, '98') && strlen($digits) === 12) {
            $digits = '0'.substr($digits, 2);
        }

        if (str_starts_with($digits, '9') && strlen($digits) === 10) {
            $digits = '0'.$digits;
        }

        if (! preg_match('/^09\d{9}$/', $digits)) {
            throw new InvalidArgumentException('Phone number must be a valid Iranian mobile number.');
        }

        return $digits;
    }

    public static function mask(?string $normalizedPhone): ?string
    {
        if ($normalizedPhone === null || strlen($normalizedPhone) < 4) {
            return null;
        }

        return substr($normalizedPhone, 0, 4).'***'.substr($normalizedPhone, -3);
    }

    /** E.164 for Telegram Gateway (+98912...). */
    public static function toE164(string $normalizedPhone): string
    {
        $normalized = self::normalize($normalizedPhone);
        if ($normalized === null) {
            throw new InvalidArgumentException('Phone number is invalid.');
        }

        return '+98'.substr($normalized, 1);
    }

    /** Bale Safir format (98912... without plus). */
    public static function toBalePhone(string $normalizedPhone): string
    {
        $normalized = self::normalize($normalizedPhone);
        if ($normalized === null) {
            throw new InvalidArgumentException('Phone number is invalid.');
        }

        return '98'.substr($normalized, 1);
    }

    private static function toWesternDigits(string $value): string
    {
        $persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        $arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
        $western = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

        return str_replace($persian, $western, str_replace($arabic, $western, $value));
    }
}
