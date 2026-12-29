<?php

namespace Tests\Feature\Api;

use App\Enums\LegalDocumentType;
use App\Models\Customer;
use App\Models\CustomerConsent;
use App\Services\Legal\LegalDocumentService;
use Database\Seeders\LegalDocumentsSeeder;
use Tests\ApiTestCase;

class SmsIrWebhookTest extends ApiTestCase
{
    public function test_inbound_opt_out_normalizes_international_phone_and_records_withdrawal(): void
    {
        $this->seed(LegalDocumentsSeeder::class);
        config(['services.smsir.webhook_secret' => 'webhook-secret']);

        $customer = Customer::factory()->create([
            'normalized_phone' => '09121234567',
            'sms_marketing_consent_at' => now('UTC'),
            'sms_marketing_consent_source' => 'profile',
            'sms_marketing_opt_out_at' => null,
        ]);
        $document = app(LegalDocumentService::class)
            ->current(LegalDocumentType::MarketingConsent);
        $this->assertNotNull($document);

        $consent = CustomerConsent::query()->create([
            'customer_id' => $customer->id,
            'legal_document_id' => $document->id,
            'document_type' => LegalDocumentType::MarketingConsent,
            'document_version' => $document->version,
            'content_hash' => (string) $document->content_hash,
            'accepted_at' => now('UTC'),
            'source' => 'profile',
        ]);

        $this->withHeaders(['X-Webhook-Secret' => 'webhook-secret'])
            ->postJson('/api/v1/webhooks/sms/smsir', [
                'mobile' => '+989121234567',
                'message' => 'لغو‌اشتراک',
            ])
            ->assertOk()
            ->assertJsonPath('data.accepted', true);

        $customer->refresh();
        $consent->refresh();

        $this->assertNotNull($customer->sms_marketing_opt_out_at);
        $this->assertSame('profile', $customer->sms_marketing_consent_source);
        $this->assertNotNull($consent->withdrawn_at);
        $this->assertSame('sms_keyword', $consent->withdrawal_source);
        $this->assertNotNull($consent->withdrawal_ip_address);

        $withdrawnAt = $consent->withdrawn_at?->toIso8601String();
        $this->withHeaders(['X-Webhook-Secret' => 'webhook-secret'])
            ->postJson('/api/v1/webhooks/sms/smsir', [
                'mobile' => '00989121234567',
                'message' => 'لغو اشتراک',
            ])
            ->assertOk()
            ->assertJsonPath('data.accepted', true);

        $this->assertSame(1, CustomerConsent::query()->where('customer_id', $customer->id)->count());
        $this->assertSame($withdrawnAt, $consent->fresh()->withdrawn_at?->toIso8601String());
    }

    public function test_webhook_rejects_an_invalid_secret(): void
    {
        config(['services.smsir.webhook_secret' => 'webhook-secret']);

        $this->withHeaders(['X-Webhook-Secret' => 'wrong-secret'])
            ->postJson('/api/v1/webhooks/sms/smsir', [
                'mobile' => '09121234567',
                'message' => 'لغو',
            ])
            ->assertForbidden();
    }

    public function test_webhook_fails_closed_when_secret_is_not_configured(): void
    {
        config(['services.smsir.webhook_secret' => null]);

        $this->postJson('/api/v1/webhooks/sms/smsir', [
            'mobile' => '09121234567',
            'message' => 'لغو',
        ])->assertStatus(503)
            ->assertJsonPath('code', 'WEBHOOK_AUTH_NOT_CONFIGURED');
    }
}
