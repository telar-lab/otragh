<?php

namespace Tests\Feature\Auth;

use App\Contracts\OtpDeliveryChannel;
use App\Models\Customer;
use App\Models\User;
use App\Services\Auth\OtpChannelFanOut;
use App\Services\Customer\AdminCustomerService;
use Illuminate\Support\Facades\Auth;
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

        $response->assertStatus(422)
            ->assertJsonPath('code', 'VALIDATION_FAILED');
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
}
