<?php

namespace Tests\Feature\Auth;

use Database\Seeders\AdminUserSeeder;
use Tests\ApiTestCase;

class AdminPasswordResetTest extends ApiTestCase
{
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
