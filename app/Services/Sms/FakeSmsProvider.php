<?php

namespace App\Services\Sms;

use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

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

    /** @return array{provider_message_id:?string,cost:?float} */
    public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array
    {
        if (! app()->environment('production')) {
            Log::info('Fake SMS transactional message dispatched', [
                'phone' => PhoneNormalizer::mask($normalizedPhone),
                'template_id' => $smsirTemplateId,
                'length' => strlen($message),
            ]);
        }

        return [
            'provider_message_id' => 'fake-'.Str::uuid()->toString(),
            'cost' => 0.0,
        ];
    }
}
