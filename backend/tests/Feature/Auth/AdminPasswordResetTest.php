<?php

namespace Tests\Feature\Auth;

use App\Contracts\OtpDeliveryChannel;
use App\Enums\OtpPurpose;
use App\Jobs\SendAdminPasswordOtpJob;
use App\Models\OtpChallenge;
use App\Models\User;
use App\Services\Auth\OtpChannelFanOut;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Tests\ApiTestCase;

class AdminPasswordResetTest extends ApiTestCase
{
    public function test_admin_password_otp_response_does_not_disclose_account_existence(): void
    {
        $this->seed(AdminUserSeeder::class);
        Queue::fake();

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
        $this->assertTrue(cache()->has('otp:test:'.$fakeChallengeId));
        Queue::assertPushed(SendAdminPasswordOtpJob::class, 2);
        Queue::assertPushed(SendAdminPasswordOtpJob::class, fn (SendAdminPasswordOtpJob $job): bool => $job instanceof ShouldBeEncrypted);
    }

    public function test_admin_can_reset_password_with_otp(): void
    {
        $this->seed(AdminUserSeeder::class);
        Queue::fake();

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

    public function test_admin_otp_job_only_delivers_for_verified_admin_challenges(): void
    {
        $this->seed(AdminUserSeeder::class);
        $admin = User::query()->where('username', 'admin')->firstOrFail();
        $now = now('UTC');

        $known = OtpChallenge::query()->create([
            'normalized_phone' => $admin->phone,
            'purpose' => OtpPurpose::AdminPasswordReset,
            'code_hash' => Hash::make('123456'),
            'user_id' => $admin->id,
            'attempts' => 0,
            'expires_at' => $now->clone()->addMinutes(2),
            'resend_available_at' => $now->clone()->addSeconds(60),
        ]);
        $unknown = OtpChallenge::query()->create([
            'normalized_phone' => '09129998877',
            'purpose' => OtpPurpose::AdminPasswordReset,
            'code_hash' => Hash::make('654321'),
            'user_id' => null,
            'attempts' => 0,
            'expires_at' => $now->clone()->addMinutes(2),
            'resend_available_at' => $now->clone()->addSeconds(60),
        ]);

        $channel = new class implements OtpDeliveryChannel
        {
            /** @var list<array{phone: string, code: string, purpose: string}> */
            public array $sent = [];

            public function name(): string
            {
                return 'test';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void
            {
                $this->sent[] = ['phone' => $normalizedPhone, 'code' => $code, 'purpose' => $purpose];
            }
        };
        $channels = new OtpChannelFanOut([$channel]);

        $unknownJob = new SendAdminPasswordOtpJob($unknown->id, '654321');
        $this->assertInstanceOf(ShouldBeEncrypted::class, $unknownJob);
        $unknownJob->handle($channels);
        $this->assertSame([], $channel->sent);

        (new SendAdminPasswordOtpJob($known->id, '123456'))->handle($channels);
        $this->assertSame([[
            'phone' => $admin->phone,
            'code' => '123456',
            'purpose' => OtpPurpose::AdminPasswordReset->value,
        ]], $channel->sent);
    }
}
