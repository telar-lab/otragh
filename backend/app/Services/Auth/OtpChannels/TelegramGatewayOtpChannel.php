<?php

namespace App\Services\Auth\OtpChannels;

use App\Contracts\OtpDeliveryChannel;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class TelegramGatewayOtpChannel implements OtpDeliveryChannel
{
    public function __construct(
        private readonly string $token,
        private readonly int $ttlSeconds,
        private readonly bool $checkAbility,
    ) {}

    public function name(): string
    {
        return 'telegram_gateway';
    }

    public function isCustomerFacing(): bool
    {
        return true;
    }

    public function send(string $normalizedPhone, string $code, string $purpose): void
    {
        $phone = PhoneNormalizer::toE164($normalizedPhone);
        $requestId = null;

        if ($this->checkAbility) {
            $ability = Http::withToken($this->token)
                ->acceptJson()
                ->asJson()
                ->post('https://gatewayapi.telegram.org/checkSendAbility', [
                    'phone_number' => $phone,
                ]);

            if (! $ability->ok() || $ability->json('ok') !== true) {
                throw new RuntimeException('Telegram Gateway checkSendAbility failed: '.($ability->json('error') ?? $ability->body()));
            }

            $requestId = $ability->json('result.request_id');
        }

        $payload = [
            'phone_number' => $phone,
            'code' => $code,
            'ttl' => max(30, min(3600, $this->ttlSeconds)),
            'payload' => substr($purpose, 0, 128),
        ];

        if (is_string($requestId) && $requestId !== '') {
            $payload['request_id'] = $requestId;
        }

        $response = Http::withToken($this->token)
            ->acceptJson()
            ->asJson()
            ->post('https://gatewayapi.telegram.org/sendVerificationMessage', $payload);

        if (! $response->ok() || $response->json('ok') !== true) {
            throw new RuntimeException('Telegram Gateway sendVerificationMessage failed: '.($response->json('error') ?? $response->body()));
        }
    }
}
