<?php

namespace App\Services\Customer;

use App\Models\Customer;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class CustomerProfileService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function updateProfile(Customer $customer, array $input, User $actor): Customer
    {
        $customer->assertVersion($input['version'] ?? null);

        return DB::transaction(function () use ($customer, $input, $actor): Customer {
            $before = [
                'name' => $customer->name,
                'birth_date' => $customer->birth_date?->format('Y-m-d'),
                'gender' => $customer->gender,
                'normalized_phone' => $customer->normalized_phone,
            ];

            if (array_key_exists('name', $input)) {
                $customer->name = $input['name'];
                $actor->name = $input['name'];
            }

            if (array_key_exists('birth_date', $input)) {
                $customer->birth_date = $input['birth_date'];
            }

            if (array_key_exists('gender', $input)) {
                $customer->gender = $input['gender'];
            }

            if (array_key_exists('phone', $input) && $input['phone'] !== null) {
                $this->applyPhoneChange($customer, $actor, (string) $input['phone'], $input['verification_token'] ?? null);
            }

            $customer->bumpVersion();
            $customer->save();
            $actor->save();

            $after = [
                'name' => $customer->name,
                'birth_date' => $customer->birth_date?->format('Y-m-d'),
                'gender' => $customer->gender,
                'normalized_phone' => $customer->normalized_phone,
                'version' => $customer->version,
            ];

            $this->auditLogger->record(
                action: 'customer.profile.update',
                resourceType: 'customer',
                resourceId: (string) $customer->id,
                before: $before,
                after: $after,
                actor: $actor,
            );

            if ($before['normalized_phone'] !== $customer->normalized_phone) {
                $this->auditLogger->record(
                    action: 'customer.phone.change',
                    resourceType: 'customer',
                    resourceId: (string) $customer->id,
                    before: ['phone' => $before['normalized_phone']],
                    after: ['phone' => $customer->normalized_phone],
                    actor: $actor,
                );
            }

            return $customer->fresh();
        });
    }

    private function applyPhoneChange(Customer $customer, User $actor, string $phone, ?string $verificationToken): void
    {
        if ($verificationToken === null || $verificationToken === '') {
            throw ValidationException::withMessages([
                'verification_token' => ['Phone change requires a valid OTP verification token.'],
            ]);
        }

        $cacheKey = 'otp:phone-change:'.$verificationToken;
        $payload = cache()->pull($cacheKey);

        if (! is_array($payload)
            || (int) ($payload['user_id'] ?? 0) !== $actor->id
            || ($payload['phone'] ?? null) === null) {
            throw ValidationException::withMessages([
                'verification_token' => ['Phone change verification token is invalid or expired.'],
            ]);
        }

        $normalized = PhoneNormalizer::normalize($phone);
        if ($normalized === null || $normalized !== $payload['phone']) {
            throw ValidationException::withMessages([
                'phone' => ['Phone must match the verified OTP challenge.'],
            ]);
        }

        $taken = Customer::query()
            ->where('normalized_phone', $normalized)
            ->where('id', '!=', $customer->id)
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages([
                'phone' => ['This phone number is already in use.'],
            ]);
        }

        $customer->normalized_phone = $normalized;
        $actor->phone = $normalized;
        $actor->phone_verified_at = now('UTC');
    }
}
