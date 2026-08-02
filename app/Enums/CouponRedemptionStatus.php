<?php

namespace App\Enums;

enum CouponRedemptionStatus: string
{
    case Applied = 'applied';
    case Released = 'released';
}
