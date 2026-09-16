<?php

namespace App\Support;

use InvalidArgumentException;

final class Quantity
{
    public const SCALE = 3;

    private const MILLI = 1000;

    public static function toMilli(mixed $value): int
    {
        if ($value === null || $value === '') {
            return 0;
        }

        if (is_int($value)) {
            return $value * self::MILLI;
        }

        if (is_float($value)) {
            return (int) round($value * self::MILLI);
        }

        $string = trim((string) $value);
        if ($string === '' || ! is_numeric($string)) {
            throw new InvalidArgumentException('Quantity is not numeric.');
        }

        $negative = str_starts_with($string, '-');
        $unsigned = ltrim($string, '+-');
        [$whole, $frac] = array_pad(explode('.', $unsigned, 2), 2, '0');
        $frac = str_pad(substr($frac, 0, self::SCALE), self::SCALE, '0');
        $milli = ((int) $whole * self::MILLI) + (int) $frac;

        return $negative ? -$milli : $milli;
    }

    public static function fromMilli(int $milli): string
    {
        $negative = $milli < 0;
        $milli = abs($milli);
        $whole = intdiv($milli, self::MILLI);
        $frac = $milli % self::MILLI;

        return sprintf('%s%d.%03d', $negative ? '-' : '', $whole, $frac);
    }

    public static function normalize(mixed $value): string
    {
        return self::fromMilli(self::toMilli($value));
    }

    public static function add(mixed $left, mixed $right): string
    {
        return self::fromMilli(self::toMilli($left) + self::toMilli($right));
    }

    public static function sub(mixed $left, mixed $right): string
    {
        return self::fromMilli(self::toMilli($left) - self::toMilli($right));
    }

    public static function cmp(mixed $left, mixed $right): int
    {
        return self::toMilli($left) <=> self::toMilli($right);
    }

    public static function eq(mixed $left, mixed $right): bool
    {
        return self::cmp($left, $right) === 0;
    }

    public static function maxZero(mixed $value): string
    {
        $milli = self::toMilli($value);

        return self::fromMilli(max(0, $milli));
    }

    public static function toApi(mixed $value): int|float
    {
        $milli = self::toMilli($value);
        if ($milli % self::MILLI === 0) {
            return intdiv($milli, self::MILLI);
        }

        return $milli / self::MILLI;
    }

    public static function lineTotal(int $unitPrice, mixed $quantity): int
    {
        $milli = self::toMilli($quantity);
        if ($milli < 0) {
            throw new InvalidArgumentException('Line quantity cannot be negative.');
        }

        return intdiv(($unitPrice * $milli) + 500, self::MILLI);
    }

    public static function decimalPlaces(mixed $value): int
    {
        if (is_int($value)) {
            return 0;
        }

        if (is_float($value)) {
            $scaled = $value * self::MILLI;
            if (abs($scaled - round($scaled)) > 0.0001) {
                return self::SCALE + 1;
            }

            $milli = (int) round($scaled);
            if ($milli % self::MILLI === 0) {
                return 0;
            }
            if ($milli % 100 === 0) {
                return 1;
            }
            if ($milli % 10 === 0) {
                return 2;
            }

            return 3;
        }

        $string = trim((string) $value);
        if (! str_contains($string, '.')) {
            return 0;
        }

        $frac = rtrim(substr($string, strpos($string, '.') + 1), '0');

        return strlen($frac);
    }
}
