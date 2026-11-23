<?php

namespace App\Enums;

enum PaymentMethod: string
{
    case Online = 'online';
    case Pos = 'pos';
    case Cash = 'cash';
    case CardToCard = 'card_to_card';
}
