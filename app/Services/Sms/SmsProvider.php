<?php

namespace App\Services\Sms;

interface SmsProvider
{
    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void;
}
