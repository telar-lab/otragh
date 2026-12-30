<?php

namespace Tests\Unit\Auth;

use App\Services\Sms\FakeSmsProvider;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class FakeSmsProviderTest extends TestCase
{
    public function test_fake_sms_provider_never_logs_the_raw_otp_code(): void
    {
        Log::spy();

        $code = '483921';

        (new FakeSmsProvider())->sendOtp('09123456789', $code, 'customer_login');

        Log::shouldHaveReceived('info')
            ->once()
            ->withArgs(function (string $message, array $context) use ($code): bool {
                $serializedContext = json_encode($context, JSON_THROW_ON_ERROR);

                return $message === 'Fake SMS OTP dispatched'
                    && ! array_key_exists('code', $context)
                    && ! str_contains($serializedContext, $code);
            });
    }
}
