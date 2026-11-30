<?php

namespace App\Jobs;

use App\Enums\OtpPurpose;
use App\Enums\UserRole;
use App\Models\OtpChallenge;
use App\Models\User;
use App\Services\Auth\OtpChannelFanOut;
use App\Support\PhoneNormalizer;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

final class SendAdminPasswordOtpJob implements ShouldBeEncrypted, ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    // Avoid duplicate OTP sends after an ambiguous provider timeout.
    public int $tries = 1;

    public function __construct(
        public readonly string $challengeId,
        public readonly string $code,
    ) {
    }

    public function handle(OtpChannelFanOut $channels): void
    {
        $challenge = OtpChallenge::query()->find($this->challengeId);

        if (
            $challenge === null
            || $challenge->purpose !== OtpPurpose::AdminPasswordReset
            || $challenge->user_id === null
            || $challenge->isConsumed()
            || $challenge->isExpired()
        ) {
            return;
        }

        $admin = User::query()
            ->whereKey($challenge->user_id)
            ->where('role', UserRole::Admin)
            ->first();

        if (
            $admin === null
            || $admin->phone === null
            || $admin->phone_verified_at === null
            || PhoneNormalizer::normalize($admin->phone) !== $challenge->normalized_phone
        ) {
            return;
        }

        $channels->dispatch(
            $challenge->normalized_phone,
            $this->code,
            OtpPurpose::AdminPasswordReset->value,
        );
    }

    public function failed(Throwable $exception): void
    {
        OtpChallenge::query()
            ->whereKey($this->challengeId)
            ->whereNull('consumed_at')
            ->delete();

        Log::warning('Queued admin password OTP delivery failed', [
            'challenge_id' => $this->challengeId,
            'exception_class' => $exception::class,
        ]);
    }
}
