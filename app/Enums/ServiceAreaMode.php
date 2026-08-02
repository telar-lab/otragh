<?php

namespace App\Enums;

enum ServiceAreaMode: string
{
    case Unrestricted = 'unrestricted';
    case PostalCodes = 'postal_codes';
    case Polygons = 'polygons';
}
