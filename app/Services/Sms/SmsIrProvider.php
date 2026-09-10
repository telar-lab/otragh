<?php

namespace App\Services\Sms;

use App\Support\PhoneNormalizer;
use App\Support\WebOtpOrigin;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

final class SmsIrProvider implements SmsProvider
{
    // Staging: after changing SMSIR_OTP_TEMPLATE_ID in shared .env, redeploy so config:cache refreshes.
    private const VERIFY_URL = 'https://api.sms.ir/v1/send/verify';

    private const BULK_URL = 'https://api.sms.ir/v1/send/bulk';

    private const REPORT_URL = 'https://api.sms.ir/v1/send';

    /** @see https://sms.ir/rest-api/ — کدهای وضعیت دلیوری */
    private const DELIVERY_LABELS = [
        1 => 'رسیده به گوشی',
        2 => 'نرسیده به گوشی',
        3 => 'پردازش در مخابرات',
        4 => 'نرسیده به مخابرات',
        5 => 'رسیده به مخابرات',
        6 => 'خطا',
        7 => 'لیست سیاه',
    ];

    public function __construct(
        private readonly ?string $apiKey,
        private readonly ?string $templateId,
        private readonly string $otpParamName = 'CODE',
        private readonly ?string $lineNumber = null,
        private readonly ?string $webOtpOrigin = null,
    ) {}

    public function sendOtp(string $normalizedPhone, string $code, string $purpose): void
    {
        if ($this->templateId === null || $this->templateId === '') {
            throw new RuntimeException('SMS.ir credentials are not configured.');
        }

        $parameters = [['name' => $this->otpParamName, 'value' => $code]];
        $origin = WebOtpOrigin::host($this->webOtpOrigin, (string) config('app.url'));
        if ($origin !== '') {
            $parameters[] = ['name' => 'DOMAIN', 'value' => $origin];
        }

        $this->postVerify(
            $normalizedPhone,
            (int) $this->templateId,
            $parameters,
            'OTP',
        );
    }

    /**
     * Invoice SMS uses Verify templates (ارسال سریع), not bulk + line number.
     *
     * @param  list<array{name: string, value: string}>  $parameters
     * @return array{provider_message_id:?string,cost:?float}
     */
    public function sendVerify(string $normalizedPhone, int $templateId, array $parameters): array
    {
        return $this->postVerify($normalizedPhone, $templateId, $parameters, 'invoice');
    }

    /**
     * @param  list<array{name: string, value: string}>  $parameters
     * @return array{provider_message_id:?string,cost:?float}
     */
    private function postVerify(string $normalizedPhone, int $templateId, array $parameters, string $kind): array
    {
        if ($this->apiKey === null || $this->apiKey === '') {
            throw new RuntimeException('SMS.ir credentials are not configured.');
        }

        if ($templateId <= 0) {
            throw new RuntimeException('SMS.ir '.$kind.' template is not configured.');
        }

        $mobile = PhoneNormalizer::normalize($normalizedPhone);
        if ($mobile === null) {
            throw new RuntimeException('SMS.ir '.$kind.' destination phone is invalid.');
        }

        try {
            $response = Http::withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'x-api-key' => $this->apiKey,
            ])->timeout(15)->post(self::VERIFY_URL, [
                'mobile' => $mobile,
                'templateId' => $templateId,
                'parameters' => $parameters,
            ]);
        } catch (RequestException $e) {
            throw new RuntimeException('SMS.ir '.$kind.' request failed.', previous: $e);
        }

        if (! $response->successful()) {
            $providerMessage = $response->json('message');
            throw new RuntimeException(
                'SMS.ir '.$kind.' delivery failed with HTTP '.$response->status()
                .(is_string($providerMessage) && $providerMessage !== '' ? ': '.$providerMessage : '.')
            );
        }

        $status = $response->json('status');
        if ($status !== null && (int) $status !== 1) {
            $providerMessage = $response->json('message');
            throw new RuntimeException(
                'SMS.ir '.$kind.' delivery rejected by provider'
                .(is_string($providerMessage) && $providerMessage !== '' ? ': '.$providerMessage : '.')
            );
        }

        $messageId = $response->json('data.messageId');
        $cost = $response->json('data.cost');

        return [
            'provider_message_id' => $messageId !== null && $messageId !== '' ? (string) $messageId : null,
            'cost' => $cost !== null ? (float) $cost : null,
        ];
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
        $packId = $response->json('data.packId');

        $this->logProvider('SMS.ir bulk accept', [
            'http' => $response->status(),
            'provider_status' => $status,
            'provider_message' => $response->json('message'),
            'pack_id' => $packId,
            'message_id' => $messageId,
            'cost' => $cost,
        ]);

        if ($messageId === null || $messageId === '' || (int) $messageId === 0) {
            throw new RuntimeException(
                'SMS.ir accepted the request but did not queue a message (messageIds=0 is blacklist on a non-service line).'
            );
        }

        $report = $this->fetchDeliveryReport((string) $messageId);
        $deliveryState = $report['delivery_state'];
        if ($deliveryState === 7) {
            throw new RuntimeException(
                'شماره گیرنده در لیست سیاه پیامک تبلیغاتی است. فاکتور با خط خدماتی SMS.ir ارسال شود (متد Verify به لیست سیاه می‌رسد، Bulk نه).'
            );
        }

        return [
            'provider_message_id' => (string) $messageId,
            'cost' => $cost !== null ? (float) $cost : null,
        ];
    }

    /**
     * @return array{delivery_state:?int, delivery_label:?string, http:int, provider_status:mixed, provider_message:mixed}
     */
    public function fetchDeliveryReport(string $providerMessageId): array
    {
        $empty = [
            'delivery_state' => null,
            'delivery_label' => null,
            'http' => 0,
            'provider_status' => null,
            'provider_message' => null,
        ];

        if ($this->apiKey === null || $this->apiKey === '' || $providerMessageId === '') {
            return $empty;
        }

        try {
            $response = Http::withHeaders([
                'Accept' => 'application/json',
                'x-api-key' => $this->apiKey,
            ])->timeout(15)->get(self::REPORT_URL.'/'.$providerMessageId);
        } catch (RequestException) {
            return $empty;
        }

        $state = $response->json('data.deliveryState');
        $stateInt = is_numeric($state) ? (int) $state : null;
        $payload = [
            'delivery_state' => $stateInt,
            'delivery_label' => $stateInt !== null ? (self::DELIVERY_LABELS[$stateInt] ?? null) : null,
            'http' => $response->status(),
            'provider_status' => $response->json('status'),
            'provider_message' => $response->json('message'),
        ];

        $this->logProvider('SMS.ir delivery report', [
            'message_id' => $providerMessageId,
            ...$payload,
        ]);

        return $payload;
    }

    /** @param array<string, mixed> $context */
    private function logProvider(string $event, array $context): void
    {
        if (app()->environment('production')) {
            return;
        }

        Log::info($event, $context);
    }
}
