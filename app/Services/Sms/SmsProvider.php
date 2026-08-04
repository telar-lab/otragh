<?php

namespace App\Services\Sms;

interface SmsProvider
{
    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void;

    /** @return array{provider_message_id:?string,cost:?float} */
    public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array;
}
