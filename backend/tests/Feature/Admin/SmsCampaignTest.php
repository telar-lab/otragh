<?php

namespace Tests\Feature\Admin;

use App\Enums\SmsCampaignStatus;
use App\Models\Customer;
use App\Models\SmsCampaign;
use App\Models\User;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class SmsCampaignTest extends ApiTestCase
{
    public function test_admin_can_create_dry_run_campaign(): void
    {
        Customer::factory()->count(2)->create();
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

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
            ->assertJsonPath('data.estimated_recipients', 2);

        $this->assertDatabaseCount('sms_messages', 0);
    }

    public function test_admin_can_create_and_cancel_campaign(): void
    {
        Customer::factory()->create();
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
}
