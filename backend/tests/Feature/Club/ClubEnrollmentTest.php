<?php

namespace Tests\Feature\Club;

use App\Enums\ClubVoucherStatus;
use App\Enums\LegalDocumentType;
use App\Models\ClubQrCode;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Models\CustomerConsent;
use App\Models\Customer;
use App\Models\User;
use App\Services\Coupon\CouponService;
use Database\Seeders\LegalDocumentsSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class ClubEnrollmentTest extends ApiTestCase
{
    private function enableClub(): void
    {
        $settings = ClubSetting::current();
        $settings->forceFill(['is_enabled' => true])->save();
    }

    private function makeQrCode(): ClubQrCode
    {
        /** @var ClubQrCode $qr */
        $qr = ClubQrCode::query()->create([
            'token' => ClubQrCode::generateToken(),
            'label' => 'میز ۴',
            'kind' => 'table',
            'table_number' => '4',
            'is_active' => true,
            'version' => 1,
        ]);

        return $qr;
    }

    public function test_club_is_disabled_by_default_and_blocks_enrollment(): void
    {
        $customer = Customer::factory()->claimed()->create();

        $this->getJson('/api/v1/club/config')
            ->assertOk()
            ->assertJsonPath('data.enabled', false);

        $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', [])
            ->assertUnprocessable();
    }

    public function test_qr_landing_returns_label_only_when_active(): void
    {
        $this->enableClub();
        $qr = $this->makeQrCode();

        $this->getJson('/api/v1/club/qr/'.$qr->token)
            ->assertOk()
            ->assertJsonPath('data.label', 'میز ۴')
            ->assertJsonPath('data.table_number', '4');

        $this->getJson('/api/v1/club/qr/'.str_repeat('x', 22))->assertNotFound();

        $qr->forceFill(['is_active' => false])->save();
        $this->getJson('/api/v1/club/qr/'.$qr->token)->assertNotFound();
    }

    public function test_enrollment_issues_exactly_one_welcome_voucher_and_records_the_visit(): void
    {
        $this->enableClub();
        $qr = $this->makeQrCode();
        $customer = Customer::factory()->claimed()->create();

        $first = $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', ['qr_token' => $qr->token]);

        $first->assertCreated()
            ->assertJsonPath('data.voucher.source', 'welcome')
            ->assertJsonPath('data.voucher.status', 'issued');

        $code = (string) $first->json('data.voucher.code');
        $this->assertStringStartsWith('CLUB-', $code);

        $second = $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', ['qr_token' => $qr->token]);

        $second->assertCreated()->assertJsonPath('data.voucher', null);

        $this->assertSame(1, ClubVoucher::query()->where('customer_id', $customer->id)->count());
        $this->assertSame(2, $qr->visits()->count());
    }

    public function test_welcome_voucher_is_personal_and_single_use(): void
    {
        $this->enableClub();
        $owner = Customer::factory()->claimed()->create();
        $other = Customer::factory()->claimed()->create();

        $this->actingAs($owner->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', [])
            ->assertCreated();

        $voucher = ClubVoucher::query()->where('customer_id', $owner->id)->firstOrFail();
        $coupons = app(CouponService::class);

        $this->assertTrue($coupons->validate($voucher->public_code, 500000, $owner)['valid']);
        $this->assertFalse($coupons->validate($voucher->public_code, 500000, $other)['valid']);
        $this->assertFalse($coupons->validate($voucher->public_code, 500000, null)['valid']);

        $voucher->forceFill(['status' => ClubVoucherStatus::Used])->save();
        $this->assertFalse($coupons->validate($voucher->public_code, 500000, $owner)['valid']);
    }

    public function test_voucher_respects_minimum_subtotal(): void
    {
        $this->enableClub();
        $customer = Customer::factory()->claimed()->create();

        $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', [])
            ->assertCreated();

        $voucher = ClubVoucher::query()->where('customer_id', $customer->id)->firstOrFail();
        $coupons = app(CouponService::class);

        $this->assertFalse($coupons->validate($voucher->public_code, 1000, $customer)['valid']);
    }

    public function test_referral_link_creates_a_pending_referral_for_a_new_customer(): void
    {
        $this->enableClub();
        $referrer = Customer::factory()->claimed()->create();
        $this->assertNotNull($referrer->referral_token);

        $referee = Customer::factory()->claimed()->create();

        $this->actingAs($referee->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', ['ref_token' => $referrer->referral_token])
            ->assertCreated()
            ->assertJsonPath('data.referral_status', 'pending');

        $this->assertDatabaseHas('club_referrals', [
            'referrer_customer_id' => $referrer->id,
            'referee_customer_id' => $referee->id,
            'status' => 'pending',
        ]);
    }

    public function test_self_referral_is_ignored(): void
    {
        $this->enableClub();
        $customer = Customer::factory()->claimed()->create();

        $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', ['ref_token' => $customer->referral_token])
            ->assertCreated()
            ->assertJsonPath('data.referral_status', null);

        $this->assertDatabaseCount('club_referrals', 0);
    }

    public function test_admin_creates_qr_codes(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/club/qr-codes', [
                'label' => 'بیرون‌بر',
                'kind' => 'takeaway',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.label', 'بیرون‌بر')
            ->assertJsonPath('data.is_active', true);

        $this->assertNotEmpty($response->json('data.token'));
    }

    public function test_customers_cannot_reach_admin_club_endpoints(): void
    {
        $customer = Customer::factory()->claimed()->create();

        $this->actingAs($customer->user)
            ->getJson('/api/v1/admin/club/stats')
            ->assertForbidden();
    }

    public function test_admin_can_toggle_the_club_flag_with_optimistic_lock(): void
    {
        $admin = User::factory()->admin()->create();
        $settings = ClubSetting::current();

        $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/club/settings', [
                'version' => $settings->version,
                'is_enabled' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.is_enabled', true);

        $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/club/settings', [
                'version' => $settings->version,
                'is_enabled' => false,
            ])
            ->assertStatus(409);
    }

    public function test_consent_can_be_granted_and_revoked_with_document_version_evidence(): void
    {
        $this->enableClub();
        $this->seed(LegalDocumentsSeeder::class);
        $customer = Customer::factory()->claimed()->create();

        $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/me/consent', ['accepted' => true])
            ->assertOk()
            ->assertJsonPath('data.opt_out_at', null)
            ->assertJsonPath('data.consent_document_version', 1);

        $customer->refresh();
        $this->assertNotNull($customer->sms_marketing_consent_at);
        $consent = CustomerConsent::query()
            ->where('customer_id', $customer->id)
            ->where('document_type', LegalDocumentType::MarketingConsent->value)
            ->firstOrFail();
        $this->assertNotNull($consent->legal_document_id);
        $this->assertSame(1, $consent->document_version);
        $this->assertNotSame('', $consent->content_hash);
        $this->assertSame('profile', $consent->source->value);

        $this->actingAs($customer->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/me/consent', ['accepted' => false])
            ->assertOk();

        $customer->refresh();
        $consent->refresh();
        $this->assertNotNull($customer->sms_marketing_opt_out_at);
        $this->assertNotNull($consent->withdrawn_at);
        $this->assertSame('club_profile', $consent->withdrawal_source);
        $this->assertSame('profile', $customer->sms_marketing_consent_source);
    }

    public function test_enrollment_does_not_leak_another_customers_data(): void
    {
        $this->enableClub();
        $owner = Customer::factory()->claimed()->create();
        $other = Customer::factory()->claimed()->create();

        $this->actingAs($owner->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', [])
            ->assertCreated();

        $response = $this->actingAs($other->user)
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/club/enroll', []);

        $response->assertCreated();
        $this->assertNotSame(
            ClubVoucher::query()->where('customer_id', $owner->id)->value('public_code'),
            $response->json('data.voucher.code'),
        );
    }

    public function test_voucher_code_is_random_and_prefixed(): void
    {
        $this->enableClub();
        $a = Customer::factory()->claimed()->create();
        $b = Customer::factory()->claimed()->create();

        foreach ([$a, $b] as $customer) {
            $this->actingAs($customer->user)
                ->withHeaders($this->sessionHeaders())
                ->postJson('/api/v1/club/enroll', ['idempotency' => Str::uuid()->toString()])
                ->assertCreated();
        }

        $codes = ClubVoucher::query()->pluck('public_code')->all();
        $this->assertCount(2, $codes);
        $this->assertCount(2, array_unique($codes));
    }
}
