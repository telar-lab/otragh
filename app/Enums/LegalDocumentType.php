<?php

namespace App\Enums;

enum LegalDocumentType: string
{
    case Privacy = 'privacy';
    case OnlineOrderTerms = 'online_order_terms';
    case AccountAnonymization = 'account_anonymization';
    case MarketingConsent = 'marketing_consent';
}
