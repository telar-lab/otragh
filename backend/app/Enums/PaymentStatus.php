<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Pending = 'pending';
    case Redirected = 'redirected';
    case PartiallyPaid = 'partially_paid';
    case Paid = 'paid';
    case Failed = 'failed';
    case Cancelled = 'cancelled';
    case Expired = 'expired';
    case Reversed = 'reversed';
}
