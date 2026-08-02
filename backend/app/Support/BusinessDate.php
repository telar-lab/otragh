<?php

namespace App\Support;

use Illuminate\Support\Carbon;

final class BusinessDate
{
    public static function today(): string
    {
        return Carbon::now(config('otragh.timezone', 'Asia/Tehran'))->toDateString();
    }

    public static function nowUtc(): Carbon
    {
        return Carbon::now('UTC');
    }
}
