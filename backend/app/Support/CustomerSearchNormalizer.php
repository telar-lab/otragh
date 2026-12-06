<?php

namespace App\Support;

use InvalidArgumentException;

final class CustomerSearchNormalizer
{
    private const CHARACTER_MAP = [
        'ي' => 'ی',
        'ى' => 'ی',
        'ك' => 'ک',
        'أ' => 'ا',
        'إ' => 'ا',
        'آ' => 'ا',
        'ٱ' => 'ا',
        'ة' => 'ه',
        '۰' => '0',
        '۱' => '1',
        '۲' => '2',
        '۳' => '3',
        '۴' => '4',
        '۵' => '5',
        '۶' => '6',
        '۷' => '7',
        '۸' => '8',
        '۹' => '9',
        '٠' => '0',
        '١' => '1',
        '٢' => '2',
        '٣' => '3',
        '٤' => '4',
        '٥' => '5',
        '٦' => '6',
        '٧' => '7',
        '٨' => '8',
        '٩' => '9',
    ];

    public static function text(?string $value): string
    {
        if ($value === null || trim($value) === '') {
            return '';
        }

        $normalized = strtr($value, self::CHARACTER_MAP);
        $normalized = preg_replace('/[\p{Cf}\p{Mn}\s]+/u', '', $normalized) ?? $normalized;

        return mb_strtolower($normalized, 'UTF-8');
    }

    public static function phone(?string $value): string
    {
        if ($value === null || trim($value) === '') {
            return '';
        }

        try {
            return PhoneNormalizer::normalize($value) ?? '';
        } catch (InvalidArgumentException) {
            $digits = strtr($value, self::CHARACTER_MAP);

            return preg_replace('/\D/u', '', $digits) ?? '';
        }
    }

    public static function codes(?string $membershipCode, ?string $customerCode): string
    {
        return self::text(trim(($membershipCode ?? '').' '.($customerCode ?? '')));
    }
}
