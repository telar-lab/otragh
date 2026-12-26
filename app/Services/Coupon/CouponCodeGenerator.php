<?php

namespace App\Services\Coupon;

use App\Models\Coupon;
use Illuminate\Support\Str;

final class CouponCodeGenerator
{
    private const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    private const LENGTH = 8;

    /**
     * Generate a short, unambiguous code. Codes have no source prefix so the
     * customer only sees a neutral discount code.
     */
    public function generateUnique(): string
    {
        for ($attempt = 0; $attempt < 25; $attempt++) {
            $code = '';
            for ($i = 0; $i < self::LENGTH; $i++) {
                $code .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
            }

            if (! Coupon::query()->where('code', $code)->exists()) {
                return $code;
            }
        }

        return strtoupper(Str::random(10));
    }
}
