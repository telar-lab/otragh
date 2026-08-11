<?php

namespace Tests\Feature\Auth;

use App\Contracts\OtpDeliveryChannel;
use App\Models\Customer;
use App\Models\User;
use App\Services\Auth\OtpChannelFanOut;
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

    public function test_customer_registration_claims_admin_created_record(): void
    {
        $customer = Customer::factory()->adminCreated()->create([
            'normalized_phone' => '09120001111',
            'name' => 'Existing Customer',
        ]);

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09120001111',
            'purpose' => 'register',
        ]);

        $request->assertOk();
        $challengeId = $request->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
            'name' => 'Existing Customer',
        ]);

        $verify->assertOk();

        $customer->refresh();
        $this->assertNotNull($customer->user_id);
        $this->assertNotNull($customer->claimed_at);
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
}
