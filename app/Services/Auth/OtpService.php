<?php

namespace App\Services\Auth;

use App\Enums\OtpPurpose;
use App\Enums\UserRole;
use App\Models\Customer;
use App\Models\OtpChallenge;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Sms\SmsProvider;
use App\Support\PhoneNormalizer;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class OtpService
{
    public function __construct(
        private readonly SmsProvider $smsProvider,
        private readonly AuditLogger $auditLogger,
    ) {}

    public function requestCustomerOtp(string $phone, OtpPurpose $purpose, ?User $authenticatedUser = null): OtpChallenge
    {
        $normalizedPhone = PhoneNormalizer::normalize($phone);
        $this->ensureNotRateLimited('otp-request:phone:'.$normalizedPhone, config('otragh.otp.request_limit_per_phone'));
        $this->ensureNotRateLimited('otp-request:ip:'.request()->ip(), config('otragh.otp.request_limit_per_ip'));

        if ($purpose === OtpPurpose::ChangePhone) {
            if ($authenticatedUser === null || ! $authenticatedUser->isCustomer()) {
                throw ValidationException::withMessages([
                    'phone' => ['Phone change requires an authenticated customer session.'],
                ]);
            }
        }

        if ($purpose === OtpPurpose::Login) {
            $customer = Customer::query()->where('normalized_phone', $normalizedPhone)->first();
            if ($customer === null || ! $customer->isClaimed()) {
                throw ValidationException::withMessages([
                    'phone' => ['If this phone number is eligible, a verification code will be sent shortly.'],
                ]);
            }
        }

        if ($purpose === OtpPurpose::Register) {
            $existingClaimed = Customer::query()
                ->where('normalized_phone', $normalizedPhone)
                ->whereNotNull('claimed_at')
                ->exists();

            if ($existingClaimed) {
                throw ValidationException::withMessages([
                    'phone' => ['If this phone number is eligible, a verification code will be sent shortly.'],
                ]);
            }
        }

        $latest = OtpChallenge::query()
            ->where('normalized_phone', $normalizedPhone)
            ->where('purpose', $purpose->value)
            ->latest('created_at')
            ->first();

        if ($latest !== null && $latest->resend_available_at->isFuture()) {
            throw ValidationException::withMessages([
                'phone' => ['Please wait before requesting another code.'],
            ])->status(429);
        }

        $code = $this->generateCode();
        $now = now('UTC');

        $challenge = OtpChallenge::query()->create([
            'normalized_phone' => $normalizedPhone,
            'purpose' => $purpose,
            'code_hash' => Hash::make($code),
            'user_id' => $authenticatedUser?->id,
            'attempts' => 0,
            'expires_at' => $now->clone()->addSeconds(config('otragh.otp.ttl_seconds')),
            'resend_available_at' => $now->clone()->addSeconds(config('otragh.otp.resend_cooldown_seconds')),
            'ip_address' => request()->ip(),
        ]);

        $this->smsProvider->sendOtp($normalizedPhone, $code, $purpose->value);

        if (! app()->environment('production')) {
            cache()->put('otp:test:'.$challenge->id, $code, $challenge->expires_at);
        }

        RateLimiter::hit('otp-request:phone:'.$normalizedPhone, config('otragh.otp.request_decay_seconds'));
        RateLimiter::hit('otp-request:ip:'.request()->ip(), config('otragh.otp.request_decay_seconds'));

        return $challenge;
    }

    public function requestAdminPasswordReset(?string $username, ?string $phone): OtpChallenge
    {
        $admin = $this->resolveAdminForPasswordReset($username, $phone);

        if ($admin->phone === null || $admin->phone_verified_at === null) {
            throw ValidationException::withMessages([
                'username' => ['If the account is eligible, a verification code will be sent shortly.'],
            ]);
        }

        return $this->requestAdminPasswordOtp($admin);
    }

    public function verifyCustomerOtp(
        string $challengeId,
        string $code,
        ?string $name = null,
        ?string $address = null,
    ): array {
        $challenge = $this->resolveActiveChallenge($challengeId);
        $this->assertCodeMatches($challenge, $code);

        return match ($challenge->purpose) {
            OtpPurpose::Login => $this->completeCustomerLogin($challenge),
            OtpPurpose::Register => $this->completeCustomerRegistration($challenge, $name, $address),
            OtpPurpose::ChangePhone => $this->completePhoneChange($challenge),
            default => throw ValidationException::withMessages([
                'challenge_id' => ['This verification challenge cannot be used here.'],
            ]),
        };
    }

    public function resetAdminPassword(string $challengeId, string $code, string $password): void
    {
        $challenge = $this->resolveActiveChallenge($challengeId);

        if ($challenge->purpose !== OtpPurpose::AdminPasswordReset || $challenge->user_id === null) {
            throw ValidationException::withMessages([
                'challenge_id' => ['This verification challenge cannot be used here.'],
            ]);
        }

        $this->assertCodeMatches($challenge, $code);

        $admin = User::query()->findOrFail($challenge->user_id);

        DB::transaction(function () use ($admin, $password, $challenge): void {
            $before = ['password_changed' => false];
            $admin->forceFill(['password' => $password])->save();
            $challenge->forceFill(['consumed_at' => now('UTC')])->save();

            DB::table('sessions')->where('user_id', $admin->id)->delete();

            $this->auditLogger->record(
                action: 'admin.password.reset',
                resourceType: 'user',
                resourceId: (string) $admin->id,
                before: $before,
                after: ['password_changed' => true],
                actor: $admin,
            );

            event(new PasswordReset($admin));
        });
    }

    private function requestAdminPasswordOtp(User $admin): OtpChallenge
    {
        $normalizedPhone = PhoneNormalizer::normalize($admin->phone);
        $this->ensureNotRateLimited('otp-request:phone:'.$normalizedPhone, config('otragh.otp.request_limit_per_phone'));
        $this->ensureNotRateLimited('otp-request:ip:'.request()->ip(), config('otragh.otp.request_limit_per_ip'));

        $code = $this->generateCode();
        $now = now('UTC');

        $challenge = OtpChallenge::query()->create([
            'normalized_phone' => $normalizedPhone,
            'purpose' => OtpPurpose::AdminPasswordReset,
            'code_hash' => Hash::make($code),
            'user_id' => $admin->id,
            'attempts' => 0,
            'expires_at' => $now->clone()->addSeconds(config('otragh.otp.ttl_seconds')),
            'resend_available_at' => $now->clone()->addSeconds(config('otragh.otp.resend_cooldown_seconds')),
            'ip_address' => request()->ip(),
        ]);

        $this->smsProvider->sendOtp($normalizedPhone, $code, OtpPurpose::AdminPasswordReset->value);

        if (! app()->environment('production')) {
            cache()->put('otp:test:'.$challenge->id, $code, $challenge->expires_at);
        }

        RateLimiter::hit('otp-request:phone:'.$normalizedPhone, config('otragh.otp.request_decay_seconds'));
        RateLimiter::hit('otp-request:ip:'.request()->ip(), config('otragh.otp.request_decay_seconds'));

        return $challenge;
    }

    private function completeCustomerLogin(OtpChallenge $challenge): array
    {
        $customer = Customer::query()
            ->where('normalized_phone', $challenge->normalized_phone)
            ->whereNotNull('claimed_at')
            ->firstOrFail();

        $user = $customer->user ?? User::query()->findOrFail($customer->user_id);

        $challenge->forceFill(['consumed_at' => now('UTC')])->save();

        return [
            'user' => $user->load('customer'),
            'role' => $user->role->value,
            'verification_token' => null,
        ];
    }

    private function completeCustomerRegistration(OtpChallenge $challenge, ?string $name, ?string $address): array
    {
        if ($name === null || trim($name) === '') {
            throw ValidationException::withMessages([
                'name' => ['Name is required for registration.'],
            ]);
        }

        return DB::transaction(function () use ($challenge, $name, $address): array {
            $existing = Customer::query()
                ->where('normalized_phone', $challenge->normalized_phone)
                ->lockForUpdate()
                ->first();

            if ($existing !== null && $existing->isClaimed()) {
                throw ValidationException::withMessages([
                    'phone' => ['If this phone number is eligible, a verification code will be sent shortly.'],
                ]);
            }

            if ($existing !== null && ! $existing->isClaimed()) {
                $user = User::query()->create([
                    'role' => UserRole::Customer,
                    'name' => $name,
                    'phone' => $challenge->normalized_phone,
                    'phone_verified_at' => now('UTC'),
                ]);

                $existing->forceFill([
                    'user_id' => $user->id,
                    'name' => $name,
                    'claimed_at' => now('UTC'),
                ])->save();

                $customer = $existing;
            } else {
                $user = User::query()->create([
                    'role' => UserRole::Customer,
                    'name' => $name,
                    'phone' => $challenge->normalized_phone,
                    'phone_verified_at' => now('UTC'),
                ]);

                $customer = Customer::query()->create([
                    'user_id' => $user->id,
                    'normalized_phone' => $challenge->normalized_phone,
                    'membership_code' => $this->nextMembershipCode(),
                    'customer_code' => $this->nextCustomerCode(),
                    'name' => $name,
                    'created_by_admin' => false,
                    'claimed_at' => now('UTC'),
                ]);
            }

            $challenge->forceFill(['consumed_at' => now('UTC')])->save();

            $this->auditLogger->record(
                action: 'customer.register',
                resourceType: 'customer',
                resourceId: (string) $customer->id,
                after: [
                    'normalized_phone' => $customer->normalized_phone,
                    'claimed' => true,
                    'address_provided' => $address !== null && trim($address) !== '',
                ],
                actor: $user,
            );

            return [
                'user' => $user->load('customer'),
                'role' => $user->role->value,
                'verification_token' => null,
            ];
        });
    }

    private function completePhoneChange(OtpChallenge $challenge): array
    {
        $user = User::query()->findOrFail($challenge->user_id);

        DB::transaction(function () use ($user, $challenge): void {
            $before = ['phone' => $user->phone];
            $user->forceFill([
                'phone' => $challenge->normalized_phone,
                'phone_verified_at' => now('UTC'),
            ])->save();

            if ($user->customer !== null) {
                $user->customer->forceFill([
                    'normalized_phone' => $challenge->normalized_phone,
                ])->save();
            }

            $challenge->forceFill(['consumed_at' => now('UTC')])->save();

            $this->auditLogger->record(
                action: 'customer.phone.change',
                resourceType: 'user',
                resourceId: (string) $user->id,
                before: $before,
                after: ['phone' => $user->phone],
                actor: $user,
            );
        });

        return [
            'user' => $user->fresh()->load('customer'),
            'role' => $user->role->value,
            'verification_token' => (string) Str::uuid(),
        ];
    }

    private function resolveAdminForPasswordReset(?string $username, ?string $phone): User
    {
        if (($username === null || $username === '') && ($phone === null || $phone === '')) {
            throw ValidationException::withMessages([
                'username' => ['Username or phone is required.'],
            ]);
        }

        $query = User::query()->where('role', UserRole::Admin);

        if ($username !== null && $username !== '') {
            $admin = (clone $query)->where('username', $username)->first();
        } else {
            $normalizedPhone = PhoneNormalizer::normalize($phone);
            $admin = (clone $query)->where('phone', $normalizedPhone)->first();
        }

        if ($admin === null) {
            throw ValidationException::withMessages([
                'username' => ['If the account is eligible, a verification code will be sent shortly.'],
            ]);
        }

        return $admin;
    }

    private function resolveActiveChallenge(string $challengeId): OtpChallenge
    {
        $challenge = OtpChallenge::query()->find($challengeId);

        if ($challenge === null) {
            throw ValidationException::withMessages([
                'challenge_id' => ['Verification challenge is invalid or expired.'],
            ]);
        }

        if ($challenge->isConsumed() || $challenge->isExpired()) {
            throw ValidationException::withMessages([
                'challenge_id' => ['Verification challenge is invalid or expired.'],
            ]);
        }

        return $challenge;
    }

    private function assertCodeMatches(OtpChallenge $challenge, string $code): void
    {
        if ($challenge->hasExceededAttempts((int) config('otragh.otp.max_attempts'))) {
            throw ValidationException::withMessages([
                'code' => ['Too many invalid attempts. Request a new code.'],
            ])->status(429);
        }

        if (! Hash::check($code, $challenge->code_hash)) {
            $challenge->increment('attempts');

            throw ValidationException::withMessages([
                'code' => ['The verification code is invalid.'],
            ]);
        }
    }

    private function generateCode(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    private function nextMembershipCode(): string
    {
        $latest = Customer::query()->orderByDesc('id')->value('membership_code');

        if ($latest === null) {
            return 'M1000';
        }

        $number = (int) preg_replace('/\D+/', '', $latest);

        return 'M'.($number + 1);
    }

    private function nextCustomerCode(): string
    {
        $latest = Customer::query()->orderByDesc('id')->value('customer_code');

        if ($latest === null) {
            return '1001';
        }

        return (string) (((int) $latest) + 1);
    }

    private function ensureNotRateLimited(string $key, int $maxAttempts): void
    {
        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            throw ValidationException::withMessages([
                'phone' => ['Too many requests. Please try again later.'],
            ])->status(429);
        }
    }
}
