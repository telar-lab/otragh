<?php

namespace App\Services\Sms;

interface SmsProvider
{
    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void;

    /**
     * SMS.ir Verify (`POST /v1/send/verify`). Invoice SMS uses this path.
     *
     * @param  list<array{name: string, value: string}>  $parameters
     * @return array{provider_message_id:?string,cost:?float}
     */
    public function sendVerify(string $normalizedPhone, int $templateId, array $parameters): array;

    /** @return array{provider_message_id:?string,cost:?float} */
    public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array;
}
