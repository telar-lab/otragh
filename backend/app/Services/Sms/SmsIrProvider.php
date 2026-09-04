<?php

namespace App\Services\Sms;

use App\Support\PhoneNormalizer;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class SmsIrProvider implements SmsProvider
{
    // Staging: after changing SMSIR_OTP_TEMPLATE_ID in shared .env, redeploy so config:cache refreshes.
    private const VERIFY_URL = 'https://api.sms.ir/v1/send/verify';

    private const BULK_URL = 'https://api.sms.ir/v1/send/bulk';

    public function __construct(
        private readonly ?string $apiKey,
        private readonly ?string $templateId,
        private readonly string $otpParamName = 'CODE',
        private readonly ?string $lineNumber = null,
    ) {}

    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void
    {
        if ($this->apiKey === null || $this->apiKey === '' || $this->templateId === null || $this->templateId === '') {
            throw new RuntimeException('SMS.ir credentials are not configured.');
        }

        $mobile = PhoneNormalizer::normalize($normalizedPhone);
        if ($mobile === null) {
            throw new RuntimeException('SMS.ir OTP destination phone is invalid.');
        }

        try {
            $response = Http::withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'x-api-key' => $this->apiKey,
            ])->timeout(15)->post(self::VERIFY_URL, [
                'mobile' => $mobile,
                'templateId' => (int) $this->templateId,
                'parameters' => [
                    [
                        'name' => $this->otpParamName,
                        'value' => $code,
                    ],
                ],
            ]);
        } catch (RequestException $e) {
            throw new RuntimeException('SMS.ir OTP request failed.', previous: $e);
        }

        if (! $response->successful()) {
            $providerMessage = $response->json('message');
            throw new RuntimeException(
                'SMS.ir OTP delivery failed with HTTP '.$response->status()
                .(is_string($providerMessage) && $providerMessage !== '' ? ': '.$providerMessage : '.')
            );
        }

        $status = $response->json('status');
        if ($status !== null && (int) $status !== 1) {
            $providerMessage = $response->json('message');
            throw new RuntimeException(
                'SMS.ir OTP delivery rejected by provider'
                .(is_string($providerMessage) && $providerMessage !== '' ? ': '.$providerMessage : '.')
            );
        }
    }

    /**
     * Campaign sends use the bulk API with the configured line number. Template IDs only
     * apply to the verify endpoint on SMS.ir, so $smsirTemplateId is accepted for interface
     * parity but not used by this driver.
     *
     * @return array{provider_message_id:?string,cost:?float}
     */
    public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array
    {
        if ($this->apiKey === null || $this->apiKey === '') {
            throw new RuntimeException('SMS.ir credentials are not configured.');
        }

        $lineDigits = preg_replace('/\D+/', '', (string) $this->lineNumber) ?? '';
        if ($lineDigits === '') {
            throw new RuntimeException('SMS.ir line number is not configured for campaign sending.');
        }

        $mobile = PhoneNormalizer::normalize($normalizedPhone);
        if ($mobile === null) {
            throw new RuntimeException('SMS.ir campaign destination phone is invalid.');
        }

        try {
            $response = Http::withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'x-api-key' => $this->apiKey,
            ])->timeout(15)->post(self::BULK_URL, [
                'lineNumber' => (int) $lineDigits,
                'messageText' => $message,
                'mobiles' => [$mobile],
                'sendDateTime' => null,
            ]);
        } catch (RequestException $e) {
            throw new RuntimeException('SMS.ir campaign request failed.', previous: $e);
        }

        if (! $response->successful()) {
            $providerMessage = $response->json('message');
            throw new RuntimeException(
                'SMS.ir campaign delivery failed with HTTP '.$response->status()
                .(is_string($providerMessage) && $providerMessage !== '' ? ': '.$providerMessage : '.')
            );
        }

        $status = $response->json('status');
        if ($status !== null && (int) $status !== 1) {
            $providerMessage = $response->json('message');
            throw new RuntimeException(
                'SMS.ir campaign delivery rejected by provider'
                .(is_string($providerMessage) && $providerMessage !== '' ? ': '.$providerMessage : '.')
            );
        }

        $messageId = $response->json('data.messageIds.0');
        $cost = $response->json('data.cost');

        return [
            'provider_message_id' => $messageId !== null ? (string) $messageId : null,
            'cost' => $cost !== null ? (float) $cost : null,
        ];
    }
}
