<?php

namespace Tests\Feature\Admin;

use App\Enums\SmsCampaignStatus;
use App\Enums\SmsMessageStatus;
use App\Jobs\ProcessSmsCampaignJob;
use App\Models\Customer;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Legal\MarketingConsentService;
use App\Services\Sms\SmsProvider;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Str;
use Mockery;
use Tests\ApiTestCase;
use Tests\Support\CreatesMarketingConsent;

class SmsCampaignTest extends ApiTestCase
{
    use CreatesMarketingConsent;

    public function test_admin_can_create_dry_run_campaign(): void
    {
        $consented = Customer::factory()->create();
        $this->grantMarketingConsent($consented);
        $optedOut = Customer::factory()->create();
        $this->grantMarketingConsent($optedOut);
        $optedOut->forceFill(['sms_marketing_opt_out_at' => now('UTC')])->save();
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        Bus::fake();

        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/sms/campaigns', [
            'title' => 'Promo',
            'message' => 'Hello from Otragh',
            'segment' => 'all',
            'dry_run' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.dry_run', true)
            ->assertJsonPath('data.estimated_recipients', 1);

        $this->assertDatabaseCount('sms_messages', 0);
        Bus::assertNothingDispatched();
    }

    public function test_loyal_segment_counts_repeat_customers_and_personalizes_body(): void
    {
        $loyalCustomer = Customer::factory()->create(['name' => 'علی محمدی', 'total_orders' => 5]);
        $this->grantMarketingConsent($loyalCustomer);
        Customer::factory()->create(['name' => 'One order', 'total_orders' => 1]);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $preview = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/sms/campaigns', [
            'title' => 'Loyal promo',
            'message' => '{نام} عزیز، تخفیف ویژه',
            'segment' => 'loyal',
            'dry_run' => true,
        ]);

        $preview->assertCreated()
            ->assertJsonPath('data.segment', 'loyal')
            ->assertJsonPath('data.dry_run', true)
            ->assertJsonPath('data.estimated_recipients', 1);

        $send = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/sms/campaigns', [
            'title' => 'Loyal promo',
            'message' => '{نام} عزیز، تخفیف ویژه',
            'segment' => 'loyal',
            'dry_run' => false,
        ]);

        $send->assertCreated()->assertJsonPath('data.dry_run', false);
        $this->assertDatabaseCount('sms_messages', 1);
        $this->assertDatabaseHas('sms_messages', [
            'body' => 'علی محمدی عزیز، تخفیف ویژه',
        ]);
    }

    public function test_admin_can_create_and_cancel_campaign(): void
    {
        $customer = Customer::factory()->create();
        $this->grantMarketingConsent($customer);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        // Far-future schedule keeps status queued until cancel (sync driver ignores delay).
        Bus::fake();

        $create = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/sms/campaigns', [
            'title' => 'Send now',
            'message' => 'Hi',
            'segment' => 'all',
            'dry_run' => false,
            'scheduled_at' => now('UTC')->addDay()->toIso8601String(),
        ]);

        $create->assertCreated()->assertJsonPath('data.status', 'queued');
        $campaignId = $create->json('data.id');
        $this->assertDatabaseCount('sms_messages', 1);

        $cancel = $this->withHeaders($this->sessionHeaders())
            ->postJson("/api/v1/admin/sms/campaigns/{$campaignId}/cancel", ['reason' => 'oops']);
        $cancel->assertOk()->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(SmsCampaignStatus::Cancelled, SmsCampaign::query()->findOrFail($campaignId)->status);

        $messages = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/sms/messages?campaign_id='.$campaignId);
        $messages->assertOk()->assertJsonPath('meta.total', 1);
    }

    public function test_customer_cannot_access_sms_campaigns(): void
    {
        $this->actingAs(User::factory()->customer()->create());

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/sms/campaigns')
            ->assertForbidden();
    }

    public function test_campaign_job_skips_a_customer_who_opts_out_after_queueing(): void
    {
        $customer = Customer::factory()->create();
        $this->grantMarketingConsent($customer);
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        Bus::fake();

        $create = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/sms/campaigns', [
            'title' => 'Queued promo',
            'message' => 'Hello',
            'segment' => 'all',
            'dry_run' => false,
            'scheduled_at' => now('UTC')->addDay()->toIso8601String(),
        ]);

        $create->assertCreated();
        $campaignId = (int) $create->json('data.id');
        $message = SmsMessage::query()->where('sms_campaign_id', $campaignId)->firstOrFail();

        $customer->forceFill(['sms_marketing_opt_out_at' => now('UTC')])->save();

        $provider = Mockery::mock(SmsProvider::class);
        $provider->shouldNotReceive('sendCampaignBulk');

        (new ProcessSmsCampaignJob($campaignId))->handle($provider, app(MarketingConsentService::class));

        $this->assertDatabaseHas('sms_messages', [
            'id' => $message->id,
            'status' => SmsMessageStatus::Cancelled->value,
        ]);
        $this->assertDatabaseHas('sms_campaigns', [
            'id' => $campaignId,
            'sent_count' => 0,
            'failed_count' => 0,
        ]);
    }

}
