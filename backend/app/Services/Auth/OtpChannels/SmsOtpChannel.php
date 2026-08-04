<?php

namespace App\Services\Auth\OtpChannels;

use App\Contracts\OtpDeliveryChannel;
use App\Services\Sms\SmsProvider;

final class SmsOtpChannel implements OtpDeliveryChannel
{
    public function __construct(
        private readonly SmsProvider $smsProvider,
    ) {}

    public function name(): string
    {
        return 'sms';
    }

    public function isCustomerFacing(): bool
    {
        return true;
    }

    public function send(string $normalizedPhone, string $code, string $purpose): void
    {
        $this->smsProvider->sendOtp($normalizedPhone, $code, $purpose);
    }
}
