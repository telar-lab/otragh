<?php

namespace App\Enums;

enum LegalDocumentStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
    case Superseded = 'superseded';
}
