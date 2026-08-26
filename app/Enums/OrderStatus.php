<?php

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Confirmed = 'confirmed';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
    case Voided = 'voided';

    /** @return list<string> */
    public static function salesStatuses(): array
    {
        return [self::Pending->value, self::Confirmed->value, self::Completed->value];
    }
}
