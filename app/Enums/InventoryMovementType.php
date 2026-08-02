<?php

namespace App\Enums;

enum InventoryMovementType: string
{
    case Opening = 'opening';
    case Adjustment = 'adjustment';
    case Sale = 'sale';
    case Reversal = 'reversal';
    case Reservation = 'reservation';
    case Release = 'release';
}
