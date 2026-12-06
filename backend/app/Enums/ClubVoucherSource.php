<?php

namespace App\Enums;

enum ClubVoucherSource: string
{
    case Welcome = 'welcome';
    case Birthday = 'birthday';
    case Referral = 'referral';
    case Manual = 'manual';
    case Winback = 'winback';
}
