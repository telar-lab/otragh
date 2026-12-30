<?php

namespace App\Services\Auth;

use App\Enums\OtpPurpose;
use App\Enums\UserRole;
use App\Jobs\SendAdminPasswordOtpJob;
use App\Models\Customer;
use App\Models\OtpChallenge;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\PhoneNormalizer;
use App\Support\SequentialIdentifiers;
use Closure;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

final class OtpService
{
    public function __construct(
        private readonly OtpChannelFanOut $otpChannels,
        private readonly AuditLogger $auditLogger,
    ) {}

    public function requestCustomerOtp(string $phone, OtpPurpose $purpose, ?User $authenticatedUser = null): OtpChallenge
    {
        $normalizedPhone = PhoneNormalizer::normalize($phone);

        return $this->withOtpRequestLocks($normalizedPhone, function () use ($normalizedPhone, $purpose, $authenticatedUser): OtpChallenge {
            $ip = (string) (request()->ip() ?? 'unknown');
            $this->ensureOtpRequestLimits($normalizedPhone, $ip);

            if ($purpose === OtpPurpose::ChangePhone && ($authenticatedUser === null || ! $authenticatedUser->isCustomer())) {
                throw ValidationException::withMessages([
                    'phone' => ['Phone change requires an authenticated customer session.'],
                ]);
            }

            $shouldDispatch = true;

            if ($purpose === OtpPurpose::Login) {
                $customer = Customer::query()->where('normalized_phone', $normalizedPhone)->first();
                // Keep login response shape/status generic for unknown phone numbers.
                $shouldDispatch = $customer !== null;
            }

            if ($purpose === OtpPurpose::Register) {
                $existing = Customer::query()
                    ->where('normalized_phone', $normalizedPhone)
                    ->exists();

                if ($existing) {
                    $this->hitOtpRequestLimits($normalizedPhone, $ip);

                    throw ValidationException::withMessages([
                        'phone' => ['A customer with this phone number already exists. Please sign in to activate or access your account.'],
                    ])->status(409);
                }
            }

            $this->assertResendCooldown($normalizedPhone);

            $code = $this->generateCode();
            $challenge = $this->createOtpChallenge(
                normalizedPhone: $normalizedPhone,
                purpose: $purpose,
                user: $authenticatedUser,
                code: $code,
            );

            // Count attempts before dispatch so provider failures cannot be used to bypass abuse limits.
            $this->hitOtpRequestLimits($normalizedPhone, $ip);

            if ($shouldDispatch) {
                $this->dispatchOtpOrForgetChallenge($challenge, $normalizedPhone, $code, $purpose->value);
                $this->storeOtpCodeForTesting($challenge, $code);
            }

            return $challenge;
        });
    }

    public function requestAdminPasswordReset(?string $username, ?string $phone): OtpChallenge
    {
        if (($username === null || trim($username) === '') && ($phone === null || trim($phone) === '')) {
            throw ValidationException::withMessages([
                'username' => ['Username or phone is required.'],
            ]);
        }

        $admin = $this->resolveAdminForPasswordReset($username, $phone);
        $identifier = $admin?->phone !== null
            ? PhoneNormalizer::normalize($admin->phone)
            : ($phone !== null && trim($phone) !== ''
                ? PhoneNormalizer::normalize($phone)
                : $this->syntheticOtpPhone((string) $username));

        return $this->withOtpRequestLocks($identifier, function () use ($admin, $identifier): OtpChallenge {
            $ip = (string) (request()->ip() ?? 'unknown');
            $this->ensureOtpRequestLimits($identifier, $ip);
            $this->assertResendCooldown($identifier);

            $deliver = $admin !== null && $admin->phone !== null && $admin->phone_verified_at !== null;
            $code = $this->generateCode();
            $challenge = $this->createOtpChallenge(
                normalizedPhone: $identifier,
                purpose: OtpPurpose::AdminPasswordReset,
                user: $deliver ? $admin : null,
                code: $code,
            );

            $this->hitOtpRequestLimits($identifier, $ip);

            // Queue the same encrypted job for known and unknown accounts. The job
            // only delivers when the challenge is linked to a verified admin.
            SendAdminPasswordOtpJob::dispatch($challenge->id, $code);
            $this->storeOtpCodeForTesting($challenge, $code);

            return $challenge;
        });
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

        DB::transaction(function () use ($password, $challenge): void {
            $lockedChallenge = $this->lockActiveChallenge($challenge);

            if ($lockedChallenge->purpose !== OtpPurpose::AdminPasswordReset || $lockedChallenge->user_id === null) {
                throw ValidationException::withMessages([
                    'challenge_id' => ['This verification challenge cannot be used here.'],
                ]);
            }

            $admin = User::query()->findOrFail($lockedChallenge->user_id);
            $before = ['password_changed' => false];
            $admin->forceFill(['password' => $password])->save();
            $lockedChallenge->forceFill(['consumed_at' => now('UTC')])->save();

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

    private function dispatchOtpOrForgetChallenge(
        OtpChallenge $challenge,
        string $normalizedPhone,
        string $code,
        string $purpose,
    ): void {
        try {
            $this->otpChannels->dispatch($normalizedPhone, $code, $purpose);
        } catch (\Throwable $e) {
            $challenge->delete();

            throw $e;
        }
    }

    private function completeCustomerLogin(OtpChallenge $challenge): array
    {
        return DB::transaction(function () use ($challenge): array {
            $challenge = $this->lockActiveChallenge($challenge);
            $customer = Customer::query()
                ->where('normalized_phone', $challenge->normalized_phone)
                ->lockForUpdate()
                ->firstOrFail();

            if ($customer->isClaimed()) {
                $user = $customer->user ?? User::query()->findOrFail($customer->user_id);
            } else {
                $user = User::query()->create([
                    'role' => UserRole::Customer,
                    'name' => $customer->name,
                    'phone' => $challenge->normalized_phone,
                    'phone_verified_at' => now('UTC'),
                ]);

                $customer->forceFill([
                    'user_id' => $user->id,
                    'claimed_at' => now('UTC'),
                ])->save();
            }

            $challenge->forceFill(['consumed_at' => now('UTC')])->save();

            return [
                'user' => $user->load('customer'),
                'role' => $user->role->value,
                'verification_token' => null,
            ];
        });
    }

    private function completeCustomerRegistration(OtpChallenge $challenge, ?string $name, ?string $address): array
    {
        if ($name === null || trim($name) === '') {
            throw ValidationException::withMessages([
                'name' => ['Name is required for registration.'],
            ]);
        }

        $result = DB::transaction(function () use ($challenge, $name, $address): array {
            $challenge = $this->lockActiveChallenge($challenge);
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

                $code = SequentialIdentifiers::nextAutoCustomerCode(
                    Customer::query()->pluck('customer_code')
                );

                $customer = Customer::query()->create([
                    'user_id' => $user->id,
                    'normalized_phone' => $challenge->normalized_phone,
                    'membership_code' => $code,
                    'customer_code' => $code,
                    'customer_code_is_manual' => false,
                    'name' => $name,
                    'created_by_admin' => false,
                    'claimed_at' => now('UTC'),
                ]);
            }

            $addressProvided = $address !== null && trim($address) !== '';
            if ($addressProvided) {
                $trimmedAddress = trim($address);
                $defaultAddress = $customer->addresses()->where('is_default', true)->first()
                    ?? $customer->addresses()->first();
                if ($defaultAddress === null) {
                    $customer->addresses()->create([
                        'label' => 'منزل',
                        'recipient_name' => $name,
                        'recipient_phone' => $challenge->normalized_phone,
                        'address_line' => $trimmedAddress,
                        'is_default' => true,
                    ]);
                } else {
                    // Registration address always wins for the default row (including claim).
                    $defaultAddress->forceFill([
                        'address_line' => $trimmedAddress,
                        'recipient_name' => $name,
                        'recipient_phone' => $challenge->normalized_phone,
                        'is_default' => true,
                    ])->save();
                }
            }

            $challenge->forceFill(['consumed_at' => now('UTC')])->save();

            $this->auditLogger->record(
                action: 'customer.register',
                resourceType: 'customer',
                resourceId: (string) $customer->id,
                after: [
                    'normalized_phone' => $customer->normalized_phone,
                    'claimed' => true,
                    'address_provided' => $addressProvided,
                ],
                actor: $user,
            );

            return [
                'user' => $user->load(['customer.addresses']),
                'role' => $user->role->value,
                'verification_token' => null,
            ];
        });

        return $result;
    }

    private function completePhoneChange(OtpChallenge $challenge): array
    {
        return DB::transaction(function () use ($challenge): array {
            $challenge = $this->lockActiveChallenge($challenge);
            $user = User::query()->findOrFail($challenge->user_id);
            $token = (string) Str::uuid();

            $challenge->forceFill(['consumed_at' => now('UTC')])->save();

            cache()->put(
                'otp:phone-change:'.$token,
                [
                    'user_id' => $user->id,
                    'phone' => $challenge->normalized_phone,
                ],
                now('UTC')->addMinutes(10),
            );

            $this->auditLogger->record(
                action: 'customer.phone.change_verified',
                resourceType: 'user',
                resourceId: (string) $user->id,
                after: ['phone' => $challenge->normalized_phone, 'pending' => true],
                actor: $user,
            );

            return [
                'user' => $user->fresh()->load('customer'),
                'role' => $user->role->value,
                'verification_token' => $token,
            ];
        });
    }

    private function resolveAdminForPasswordReset(?string $username, ?string $phone): ?User
    {
        $query = User::query()->where('role', UserRole::Admin);

        if ($username !== null && $username !== '') {
            return (clone $query)->where('username', $username)->first();
        }

        if ($phone !== null && $phone !== '') {
            $normalizedPhone = PhoneNormalizer::normalize($phone);

            return (clone $query)->where('phone', $normalizedPhone)->first();
        }

        return null;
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
        $maxAttempts = (int) config('otragh.otp.max_attempts');
        $currentAttempts = (int) OtpChallenge::query()->whereKey($challenge->id)->value('attempts');

        if ($currentAttempts >= $maxAttempts) {
            $retryAfter = max(1, $challenge->resend_available_at->getTimestamp() - now('UTC')->getTimestamp());
            throw new TooManyRequestsHttpException($retryAfter, 'Too many invalid attempts. Request a new code.');
        }

        if (! Hash::check($code, $challenge->code_hash)) {
            $updated = OtpChallenge::query()
                ->whereKey($challenge->id)
                ->where('attempts', '<', $maxAttempts)
                ->increment('attempts');

            if ($updated === 0) {
                $retryAfter = max(1, $challenge->resend_available_at->getTimestamp() - now('UTC')->getTimestamp());
                throw new TooManyRequestsHttpException($retryAfter, 'Too many invalid attempts. Request a new code.');
            }

            throw ValidationException::withMessages([
                'code' => ['The verification code is invalid.'],
            ]);
        }
    }

    private function generateCode(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    private function lockActiveChallenge(OtpChallenge $challenge): OtpChallenge
    {
        $locked = OtpChallenge::query()->lockForUpdate()->findOrFail($challenge->id);

        if ($locked->isConsumed() || $locked->isExpired()) {
            throw ValidationException::withMessages([
                'challenge_id' => ['Verification challenge is invalid or expired.'],
            ]);
        }

        return $locked;
    }

    private function createOtpChallenge(string $normalizedPhone, OtpPurpose $purpose, ?User $user, string $code): OtpChallenge
    {
        $now = now('UTC');

        return OtpChallenge::query()->create([
            'normalized_phone' => $normalizedPhone,
            'purpose' => $purpose,
            'code_hash' => Hash::make($code),
            'user_id' => $user?->id,
            'attempts' => 0,
            'expires_at' => $now->clone()->addSeconds(config('otragh.otp.ttl_seconds')),
            'resend_available_at' => $now->clone()->addSeconds(config('otragh.otp.resend_cooldown_seconds')),
            'ip_address' => request()->ip(),
        ]);
    }

    private function storeOtpCodeForTesting(OtpChallenge $challenge, string $code): void
    {
        if (app()->environment(['local', 'testing'])) {
            cache()->put('otp:test:'.$challenge->id, $code, $challenge->expires_at);
        }
    }

    private function withOtpRequestLocks(string $identifier, Closure $callback): mixed
    {
        $ip = (string) (request()->ip() ?? 'unknown');
        $phoneLockKey = 'otragh:otp-request:phone:'.hash('sha256', $identifier);
        $ipLockKey = 'otragh:otp-request:ip:'.hash('sha256', $ip);
        $ttl = max(10, (int) config('otragh.otp.request_lock_ttl_seconds', 120));
        $wait = max(0, (int) config('otragh.otp.request_lock_wait_seconds', 2));

        try {
            return Cache::lock($phoneLockKey, $ttl)->block($wait, function () use ($ipLockKey, $ttl, $wait, $callback): mixed {
                return Cache::lock($ipLockKey, $ttl)->block($wait, $callback);
            });
        } catch (LockTimeoutException) {
            throw new TooManyRequestsHttpException(max(1, $wait), 'Too many requests. Please try again later.');
        }
    }

    private function ensureOtpRequestLimits(string $identifier, string $ip): void
    {
        $this->ensureNotRateLimited(
            $this->otpRateLimitKey('phone-hour', $identifier),
            (int) config('otragh.otp.request_limit_per_phone'),
        );
        $this->ensureNotRateLimited(
            $this->otpRateLimitKey('ip-hour', $ip),
            (int) config('otragh.otp.request_limit_per_ip'),
        );
        $this->ensureNotRateLimited(
            $this->otpRateLimitKey('phone-day', $identifier),
            (int) config('otragh.otp.request_limit_per_phone_per_day', 10),
        );
        $this->ensureNotRateLimited(
            $this->otpRateLimitKey('ip-day', $ip),
            (int) config('otragh.otp.request_limit_per_ip_per_day', 100),
        );
    }

    private function hitOtpRequestLimits(string $identifier, string $ip): void
    {
        $hourlyDecay = (int) config('otragh.otp.request_decay_seconds');
        $dailyDecay = (int) config('otragh.otp.request_daily_decay_seconds', 86400);

        RateLimiter::hit($this->otpRateLimitKey('phone-hour', $identifier), $hourlyDecay);
        RateLimiter::hit($this->otpRateLimitKey('ip-hour', $ip), $hourlyDecay);
        RateLimiter::hit($this->otpRateLimitKey('phone-day', $identifier), $dailyDecay);
        RateLimiter::hit($this->otpRateLimitKey('ip-day', $ip), $dailyDecay);
    }

    private function otpRateLimitKey(string $scope, string $value): string
    {
        return 'otp-request:'.$scope.':'.hash('sha256', $value);
    }

    private function ensureNotRateLimited(string $key, int $maxAttempts): void
    {
        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            throw new TooManyRequestsHttpException(
                max(1, RateLimiter::availableIn($key)),
                'Too many requests. Please try again later.',
            );
        }
    }

    private function assertResendCooldown(string $normalizedPhone): void
    {
        $latest = OtpChallenge::query()
            ->where('normalized_phone', $normalizedPhone)
            ->latest('created_at')
            ->first();

        if ($latest !== null && $latest->resend_available_at->isFuture()) {
            $retryAfter = max(1, $latest->resend_available_at->getTimestamp() - now('UTC')->getTimestamp());
            throw new TooManyRequestsHttpException($retryAfter, 'Please wait before requesting another code.');
        }
    }

    private function syntheticOtpPhone(string $identifier): string
    {
        return '0'.sprintf('%010u', crc32($identifier));
    }
}
