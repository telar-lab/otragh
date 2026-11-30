<?php

namespace Tests\Feature\Auth;

use Database\Seeders\AdminUserSeeder;
use Tests\ApiTestCase;

class AdminPasswordResetTest extends ApiTestCase
{

    public function test_admin_password_otp_response_does_not_disclose_account_existence(): void
    {
        $this->seed(AdminUserSeeder::class);

        $known = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/password/otp/request', [
            'username' => 'admin',
        ]);
        $unknown = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/password/otp/request', [
            'username' => 'no-such-admin',
        ]);

        $known->assertOk()->assertJsonPath('data.accepted', true);
        $unknown->assertOk()->assertJsonPath('data.accepted', true);
        $this->assertSame(
            array_keys($known->json('data')),
            array_keys($unknown->json('data')),
        );
        $this->assertArrayNotHasKey('destination', $known->json('data'));
        $this->assertArrayNotHasKey('destination', $unknown->json('data'));

        $fakeChallengeId = (string) $unknown->json('data.challenge_id');
        $this->assertDatabaseHas('otp_challenges', [
            'id' => $fakeChallengeId,
            'purpose' => 'admin_password_reset',
            'user_id' => null,
        ]);
        $this->assertFalse(cache()->has('otp:test:'.$fakeChallengeId));
    }

    public function test_admin_can_reset_password_with_otp(): void
    {
        $this->seed(AdminUserSeeder::class);

        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/password/otp/request', [
            'username' => 'admin',
        ]);

        $request->assertOk();
        $challengeId = $request->json('data.challenge_id');

        $reset = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/password/reset', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ]);

        $reset->assertOk()->assertJsonPath('data.reset', true);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'new-secure-password',
        ]);

        $login->assertOk();
    }
}
