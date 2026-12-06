<?php

namespace App\Enums;

enum ClubReferralStatus: string
{
    case Pending = 'pending';
    case Qualified = 'qualified';
    case Rewarded = 'rewarded';
    case Rejected = 'rejected';
}
