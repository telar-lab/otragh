<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Log;

final class FakeSmsProvider implements SmsProvider
{
    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void
    {
        if (! app()->environment('production')) {
            Log::info('Fake SMS OTP dispatched', [
                'phone' => substr($normalizedPhone, 0, 4).'***',
                'purpose' => $purpose,
                'code' => $code,
            ]);
        }
    }
}
