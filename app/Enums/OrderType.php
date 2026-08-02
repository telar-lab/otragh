<?php

namespace App\Enums;

enum OrderType: string
{
    case Immediate = 'immediate';
    case Preorder = 'preorder';
}
