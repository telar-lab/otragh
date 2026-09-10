<?php

namespace App\Support;

final class SequentialIdentifiers
{
    public const FIRST_INVOICE = 101;

    public const FIRST_AUTO_CUSTOMER = 1001;

    /**
     * @param  iterable<int|string|null>  $values
     * @return array<int, true>
     */
    public static function usedPositiveIntegers(iterable $values): array
    {
        $used = [];
        foreach ($values as $value) {
            if ($value === null) {
                continue;
            }
            $digits = (string) $value;
            if ($digits !== '' && ctype_digit($digits)) {
                $used[(int) $digits] = true;
            }
        }

        return $used;
    }

    /**
     * @param  array<int, true>  $used
     */
    public static function nextUnused(int $start, array $used): int
    {
        $n = $start;
        while (isset($used[$n])) {
            $n++;
        }

        return $n;
    }

    public static function nextInvoiceNumber(iterable $existingOrderNumbers): string
    {
        $used = self::usedPositiveIntegers($existingOrderNumbers);

        return (string) self::nextUnused(self::FIRST_INVOICE, $used);
    }

    public static function nextAutoCustomerCode(iterable $existingCustomerCodes): string
    {
        $used = self::usedPositiveIntegers($existingCustomerCodes);

        return (string) self::nextUnused(self::FIRST_AUTO_CUSTOMER, $used);
    }
}
