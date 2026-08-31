<?php

namespace App\Support;

final class PersianDigits
{
    private const WESTERN = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    private const PERSIAN = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

    public static function fromWestern(string $value): string
    {
        return str_replace(self::WESTERN, self::PERSIAN, $value);
    }

    public static function integer(int $value): string
    {
        return self::fromWestern((string) $value);
    }

    public static function tomanAmount(int $tomans): string
    {
        return self::fromWestern(number_format($tomans, 0, '.', ','));
    }
}
