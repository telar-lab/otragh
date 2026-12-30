<?php

namespace Tests\Feature\Auth;

use App\Contracts\OtpDeliveryChannel;
use App\Models\Customer;
use App\Models\User;
use App\Services\Auth\OtpChannelFanOut;
use App\Services\Customer\AdminCustomerService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Tests\ApiTestCase;

class CustomerOtpTest extends ApiTestCase
{
    public function test_claimed_customer_can_login_with_otp(): void
    {
        $customer = Customer::factory()->claimed()->create();

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $customer->normalized_phone,
            'purpose' => 'login',
        ]);

        $request->assertOk()
            ->assertJsonPath('data.accepted', true);

        $challengeId = $request->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ]);

        $verify->assertOk()
            ->assertJsonPath('data.role', 'customer');

        $this->assertAuthenticatedAs(User::query()->find($customer->user_id));
    }

    public function test_registration_rejects_admin_created_phone_and_login_claims_without_duplicate(): void
    {
        $customer = Customer::factory()->adminCreated()->create([
            'normalized_phone' => '09120001111',
            'name' => 'Existing Customer',
        ]);

        $register = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120001111',
            'purpose' => 'register',
        ]);

        $register->assertStatus(409)
            ->assertJsonPath('code', 'VALIDATION_FAILED')
            ->assertJsonPath('errors.phone.0', 'A customer with this phone number already exists. Please sign in to activate or access your account.');

        $this->assertDatabaseMissing('otp_challenges', [
            'normalized_phone' => '09120001111',
            'purpose' => 'register',
        ]);
        $this->assertSame(1, Customer::query()->where('normalized_phone', '09120001111')->count());
        $this->assertNull($customer->fresh()->claimed_at);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120001111',
            'purpose' => 'login',
        ]);
        $login->assertOk();
        $challengeId = $login->json('data.challenge_id');

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ])->assertOk();

        $customer->refresh();
        $this->assertSame(1, Customer::query()->where('normalized_phone', '09120001111')->count());
        $this->assertNotNull($customer->user_id);
        $this->assertNotNull($customer->claimed_at);
        $this->assertSame('Existing Customer', $customer->name);
    }

    public function test_registration_rejects_claimed_customer_phone(): void
    {
        Customer::factory()->claimed()->create([
            'normalized_phone' => '09120004444',
        ]);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120004444',
            'purpose' => 'register',
        ])->assertStatus(409)
            ->assertJsonPath('errors.phone.0', 'A customer with this phone number already exists. Please sign in to activate or access your account.');

        $this->assertSame(1, Customer::query()->where('normalized_phone', '09120004444')->count());
    }

    public function test_storefront_login_claims_admin_created_customer_without_creating_a_duplicate(): void
    {
        $customer = Customer::factory()->adminCreated()->create([
            'normalized_phone' => '09120002222',
            'name' => 'CRM Guest',
        ]);

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120002222',
            'purpose' => 'login',
        ]);

        $request->assertOk();
        $challengeId = $request->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ]);

        $verify->assertOk()
            ->assertJsonPath('data.role', 'customer');

        $this->assertSame(1, Customer::query()->where('normalized_phone', '09120002222')->count());
        $customer->refresh();
        $this->assertNotNull($customer->user_id);
        $this->assertNotNull($customer->claimed_at);
        $this->assertSame('CRM Guest', $customer->name);
        $this->assertAuthenticatedAs(User::query()->find($customer->user_id));
    }

    public function test_admin_created_customer_is_reused_when_storefront_logs_in_with_same_phone(): void
    {
        $admin = User::factory()->admin()->create();
        $created = app(AdminCustomerService::class)->create([
            'name' => 'Desk Guest',
            'phone' => '09120003333',
        ], $admin);

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120003333',
            'purpose' => 'login',
        ]);
        $request->assertOk();

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $request->json('data.challenge_id'),
            'code' => $this->otpCodeFor($request->json('data.challenge_id')),
        ])->assertOk();

        $this->assertSame(1, Customer::query()->where('normalized_phone', '09120003333')->count());
        $created->refresh();
        $this->assertTrue($created->isClaimed());
        $this->assertSame($created->id, User::query()->find($created->user_id)?->customer?->id);
    }

    public function test_login_request_is_generic_for_unknown_phone(): void
    {
        $response = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09123334444',
            'purpose' => 'login',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.accepted', true);

        $challengeId = (string) $response->json('data.challenge_id');
        $this->assertDatabaseHas('otp_challenges', [
            'id' => $challengeId,
            'normalized_phone' => '09123334444',
            'purpose' => 'login',
            'user_id' => null,
        ]);
        $this->assertFalse(cache()->has('otp:test:'.$challengeId));
    }

    public function test_otp_phone_daily_limit_returns_429_with_retry_after(): void
    {
        config([
            'otragh.otp.request_limit_per_phone' => 10,
            'otragh.otp.request_limit_per_ip' => 20,
            'otragh.otp.request_limit_per_phone_per_day' => 2,
            'otragh.otp.request_limit_per_ip_per_day' => 100,
            'otragh.otp.request_daily_decay_seconds' => 86400,
        ]);

        $phone = '09126667777';
        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $phone,
            'purpose' => 'register',
        ])->assertOk();

        $this->travel(61)->seconds();
        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $phone,
            'purpose' => 'register',
        ])->assertOk();

        $this->travel(61)->seconds();
        $blocked = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $phone,
            'purpose' => 'register',
        ]);

        $blocked->assertStatus(429);
        $this->assertGreaterThan(0, (int) $blocked->headers->get('Retry-After'));
    }

    public function test_otp_ip_daily_limit_applies_across_different_phone_numbers(): void
    {
        config([
            'otragh.otp.request_limit_per_phone' => 10,
            'otragh.otp.request_limit_per_ip' => 20,
            'otragh.otp.request_limit_per_phone_per_day' => 10,
            'otragh.otp.request_limit_per_ip_per_day' => 2,
            'otragh.otp.request_daily_decay_seconds' => 86400,
        ]);

        foreach (['09126667771', '09126667772'] as $phone) {
            $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
                'phone' => $phone,
                'purpose' => 'register',
            ])->assertOk();
            $this->travel(61)->seconds();
        }

        $blocked = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09126667773',
            'purpose' => 'register',
        ]);

        $blocked->assertStatus(429);
        $this->assertGreaterThan(0, (int) $blocked->headers->get('Retry-After'));
    }

    public function test_otp_phone_request_lock_prevents_parallel_cooldown_bypass(): void
    {
        config(['otragh.otp.request_lock_wait_seconds' => 0]);

        $phone = '09127778888';
        $lock = Cache::lock('otragh:otp-request:phone:'.hash('sha256', $phone), 120);
        $this->assertTrue($lock->get());

        try {
            $blocked = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
                'phone' => $phone,
                'purpose' => 'register',
            ]);

            $blocked->assertStatus(429);
            $this->assertGreaterThan(0, (int) $blocked->headers->get('Retry-After'));
            $this->assertDatabaseMissing('otp_challenges', [
                'normalized_phone' => $phone,
                'purpose' => 'register',
            ]);
        } finally {
            $lock->release();
        }
    }

    public function test_otp_resend_cooldown_is_normalized_and_returns_retry_after(): void
    {
        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120001234',
            'purpose' => 'register',
        ])->assertOk();

        $blocked = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '+989120001234',
            'purpose' => 'register',
        ]);

        $blocked->assertStatus(429);
        $this->assertGreaterThan(0, (int) $blocked->headers->get('Retry-After'));
    }

    public function test_otp_verify_attempt_limit_returns_429_with_retry_after(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $customer->normalized_phone,
            'purpose' => 'login',
        ])->assertOk();

        $challengeId = (string) $request->json('data.challenge_id');
        $validCode = $this->otpCodeFor($challengeId);
        $invalidCode = $validCode === '000000' ? '000001' : '000000';

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
                'challenge_id' => $challengeId,
                'code' => $invalidCode,
            ])->assertStatus(422);
        }

        $blocked = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $invalidCode,
        ]);

        $blocked->assertStatus(429);
        $this->assertGreaterThan(0, (int) $blocked->headers->get('Retry-After'));
    }

    public function test_failed_delivery_does_not_leave_cooldown_challenge(): void
    {
        $failing = new class implements OtpDeliveryChannel
        {
            public function name(): string
            {
                return 'sms';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void
            {
                throw new \RuntimeException('forced sms failure');
            }
        };

        $this->app->instance(
            OtpChannelFanOut::class,
            new OtpChannelFanOut([$failing]),
        );

        $response = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09125556666',
            'purpose' => 'register',
        ]);

        $response->assertStatus(500);
        $this->assertDatabaseMissing('otp_challenges', [
            'normalized_phone' => '09125556666',
            'purpose' => 'register',
        ]);
    }

    public function test_customer_session_survives_follow_up_api_requests_and_logout_revokes_it(): void
    {
        $customer = Customer::factory()->claimed()->create();

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $customer->normalized_phone,
            'purpose' => 'login',
        ]);
        $request->assertOk();

        $challengeId = (string) $request->json('data.challenge_id');
        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ])->assertOk()->assertJsonPath('data.role', 'customer');

        // A separate request must authenticate through the issued first-party session cookie.
        $this->getJson('/api/v1/me')
            ->assertOk()
            ->assertJsonPath('data.role', 'customer')
            ->assertJsonPath('data.customer.id', $customer->id);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('data.logged_out', true);

        // A new HTTP request gets fresh guard instances; clear the test app's cached guards to model that boundary.
        Auth::forgetGuards();

        // Logout must invalidate the server-side session, not only clear frontend state.
        $this->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_debug_otp_endpoint_returns_code_only_in_testing_environment_with_token(): void
    {
        config(['otragh.debug_api.token' => 'local-e2e-only-debug-token']);

        $customer = Customer::factory()->adminCreated()->create([
            'normalized_phone' => '09129990001',
        ]);

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $customer->normalized_phone,
            'purpose' => 'login',
        ]);

        $request->assertOk();
        $challengeId = (string) $request->json('data.challenge_id');

        $this->getJson('/api/v1/_debug/otp-test/'.$challengeId, [
            'X-Debug-Token' => 'local-e2e-only-debug-token',
        ])->assertOk()
            ->assertJsonPath('challenge_id', $challengeId)
            ->assertJsonStructure(['code']);
    }

    public function test_debug_otp_endpoint_is_hidden_in_staging_even_with_valid_token(): void
    {
        config(['otragh.debug_api.token' => 'local-e2e-only-debug-token']);
        $this->app['env'] = 'staging';

        $this->getJson('/api/v1/_debug/otp-test/00000000-0000-4000-8000-000000000000', [
            'X-Debug-Token' => 'local-e2e-only-debug-token',
        ])->assertNotFound();
    }

    public function test_raw_otp_code_is_not_cached_outside_local_or_testing(): void
    {
        $this->app['env'] = 'staging';
        $customer = Customer::factory()->adminCreated()->create([
            'normalized_phone' => '09129990002',
        ]);

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $customer->normalized_phone,
            'purpose' => 'login',
        ]);

        $request->assertOk();
        $challengeId = (string) $request->json('data.challenge_id');

        $this->assertNotSame('', $challengeId);
        $this->assertFalse(Cache::has('otp:test:'.$challengeId));
    }

    public function test_debug_otp_endpoint_rejects_an_invalid_token_in_testing_environment(): void
    {
        config(['otragh.debug_api.token' => 'local-e2e-only-debug-token']);

        $this->getJson('/api/v1/_debug/otp-test/00000000-0000-4000-8000-000000000000', [
            'X-Debug-Token' => 'incorrect-token',
        ])->assertNotFound();
    }

    public function test_debug_otp_endpoint_is_hidden_in_production_even_with_valid_token(): void
    {
        config(['otragh.debug_api.token' => 'local-e2e-only-debug-token']);
        $this->app['env'] = 'production';

        $this->getJson('/api/v1/_debug/otp-test/00000000-0000-4000-8000-000000000000', [
            'X-Debug-Token' => 'local-e2e-only-debug-token',
        ])->assertNotFound();
    }

}
