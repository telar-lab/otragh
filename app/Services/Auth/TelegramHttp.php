<?php

// Staging: set OTRAGH_OTP_TELEGRAM_RELAY_* then redeploy so config:cache refreshes.

namespace App\Services\Auth;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Posts to Telegram Bot API / Gateway, optionally via the Vercel relay when configured.
 */
final class TelegramHttp
{
    public static function botSendMessage(string $botToken, string|int $chatId, string $text): Response
    {
        $relayUrl = self::relayBaseUrl();
        if ($relayUrl !== null) {
            return Http::withToken(self::relaySecret())
                ->acceptJson()
                ->asJson()
                ->timeout(20)
                ->post(rtrim($relayUrl, '/').'/v1/telegram/bot/sendMessage', [
                    'bot_token' => $botToken,
                    'chat_id' => $chatId,
                    'text' => $text,
                ]);
        }

        return Http::asJson()
            ->acceptJson()
            ->timeout(20)
            ->post('https://api.telegram.org/bot'.$botToken.'/sendMessage', [
                'chat_id' => $chatId,
                'text' => $text,
            ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public static function gateway(string $method, string $accessToken, array $payload): Response
    {
        if (! in_array($method, ['sendVerificationMessage', 'checkSendAbility'], true)) {
            throw new RuntimeException('Telegram Gateway method not allowlisted: '.$method);
        }

        $relayUrl = self::relayBaseUrl();
        if ($relayUrl !== null) {
            return Http::withToken(self::relaySecret())
                ->acceptJson()
                ->asJson()
                ->timeout(20)
                ->post(rtrim($relayUrl, '/').'/v1/telegram/gateway/'.$method, array_merge($payload, [
                    'access_token' => $accessToken,
                ]));
        }

        return Http::withToken($accessToken)
            ->acceptJson()
            ->asJson()
            ->timeout(20)
            ->post('https://gatewayapi.telegram.org/'.$method, $payload);
    }

    private static function relayBaseUrl(): ?string
    {
        $url = trim((string) config('services.telegram_relay.url', ''));

        return $url !== '' ? $url : null;
    }

    private static function relaySecret(): string
    {
        $secret = (string) config('services.telegram_relay.secret', '');
        if ($secret === '') {
            throw new RuntimeException('OTRAGH_OTP_TELEGRAM_RELAY_SECRET is required when relay URL is set.');
        }

        return $secret;
    }
}
