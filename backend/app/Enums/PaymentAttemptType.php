<?php

namespace App\Enums;

enum PaymentAttemptType: string
{
    case Request = 'request';
    case Verify = 'verify';
    case Reconcile = 'reconcile';
}
