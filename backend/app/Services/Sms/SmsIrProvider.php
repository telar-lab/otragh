<?php

namespace App\Services\Sms;

use RuntimeException;

final class SmsIrProvider implements SmsProvider
{
    public function __construct(
        private readonly ?string $apiKey,
        private readonly ?string $templateId,
    ) {}

    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void
    {
        if ($this->apiKey === null || $this->apiKey === '' || $this->templateId === null || $this->templateId === '') {
            throw new RuntimeException('SMS.ir credentials are not configured.');
        }

        // Phase 1 keeps the adapter boundary; live SMS.ir delivery lands in Phase 4.
        throw new RuntimeException('SMS.ir live delivery is not enabled until provider credentials are configured.');
    }
}
