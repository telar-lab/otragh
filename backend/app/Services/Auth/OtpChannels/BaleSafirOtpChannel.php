<?php

namespace App\Services\Auth\OtpChannels;

use App\Contracts\OtpDeliveryChannel;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

final class BaleSafirOtpChannel implements OtpDeliveryChannel
{
    public function __construct(
        private readonly string $apiAccessKey,
        private readonly int $botId,
    ) {}

    public function name(): string
    {
        return 'bale_safir';
    }

    public function isCustomerFacing(): bool
    {
        return true;
    }

    public function send(string $normalizedPhone, string $code, string $purpose): void
    {
        $response = Http::withHeaders([
            'api-access-key' => $this->apiAccessKey,
            'Accept' => 'application/json',
        ])
            ->asJson()
            ->post('https://safir.bale.ai/api/v3/send_message', [
                'request_id' => (string) Str::uuid(),
                'bot_id' => $this->botId,
                'phone_number' => PhoneNormalizer::toBalePhone($normalizedPhone),
                'message_data' => [
                    'otp_message' => [
                        'otp' => $code,
                    ],
                ],
            ]);

        if (! $response->ok()) {
            throw new RuntimeException('Bale Safir HTTP '.$response->status().': '.$response->body());
        }

        $errors = $response->json('error_data');
        if (is_array($errors) && $errors !== []) {
            $first = $errors[0] ?? [];
            $errorCode = (int) ($first['code'] ?? 0);
            // 17 = NotBaleUser — soft failure for this channel
            if ($errorCode === 17) {
                throw new RuntimeException('Bale Safir: destination is not a Bale user.');
            }

            throw new RuntimeException('Bale Safir error '.$errorCode.': '.($first['description'] ?? 'unknown'));
        }
    }
}
