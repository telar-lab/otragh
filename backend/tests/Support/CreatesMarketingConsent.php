<?php

namespace Tests\Support;

use App\Enums\ConsentSource;
use App\Enums\LegalDocumentType;
use App\Models\Customer;
use App\Models\CustomerConsent;
use App\Services\Legal\LegalDocumentService;
use Database\Seeders\LegalDocumentsSeeder;

trait CreatesMarketingConsent
{
    protected function grantMarketingConsent(Customer $customer): CustomerConsent
    {
        $documents = app(LegalDocumentService::class);
        $document = $documents->current(LegalDocumentType::MarketingConsent);

        if ($document === null) {
            $this->seed(LegalDocumentsSeeder::class);
            $document = $documents->current(LegalDocumentType::MarketingConsent);
        }

        $this->assertNotNull($document, 'A published marketing consent document must exist for consent fixtures.');

        $acceptedAt = now('UTC');
        $consent = CustomerConsent::query()->create([
            'customer_id' => $customer->id,
            'legal_document_id' => $document->id,
            'document_type' => LegalDocumentType::MarketingConsent,
            'document_version' => $document->version,
            'content_hash' => (string) $document->content_hash,
            'accepted_at' => $acceptedAt,
            'source' => ConsentSource::Profile,
        ]);

        $customer->forceFill([
            'sms_marketing_consent_at' => $acceptedAt,
            'sms_marketing_opt_out_at' => null,
            'sms_marketing_consent_source' => ConsentSource::Profile->value,
        ])->save();

        return $consent;
    }
}
