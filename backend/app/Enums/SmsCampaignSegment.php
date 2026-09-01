<?php

namespace App\Enums;

enum SmsCampaignSegment: string
{
    case All = 'all';
    case BirthdayToday = 'birthday_today';
    case Inactive = 'inactive';
    case Churn = 'churn';
    case Loyal = 'loyal';
}
