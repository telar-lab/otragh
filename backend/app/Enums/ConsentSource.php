<?php

namespace App\Enums;

enum ConsentSource: string
{
    case Registration = 'registration';
    case Checkout = 'checkout';
    case Profile = 'profile';
}
