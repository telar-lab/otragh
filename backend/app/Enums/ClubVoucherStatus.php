<?php

namespace App\Enums;

enum ClubVoucherStatus: string
{
    case Issued = 'issued';
    case Used = 'used';
    case Expired = 'expired';
    case Revoked = 'revoked';
}
