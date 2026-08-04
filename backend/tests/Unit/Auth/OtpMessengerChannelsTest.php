<?php

namespace Tests\Unit\Auth;

use App\Services\Auth\OtpChannels\BaleSafirOtpChannel;
use App\Services\Auth\OtpChannels\OpsMirrorOtpChannel;
use App\Services\Auth\OtpChannels\TelegramGatewayOtpChannel;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class OtpMessengerChannelsTest extends TestCase
{
    public function test_telegram_gateway_sends_own_code(): void
    {
        Http::fake([
            'gatewayapi.telegram.org/sendVerificationMessage' => Http::response(['ok' => true, 'result' => ['request_id' => 'r1']], 200),
        ]);

        $channel = new TelegramGatewayOtpChannel(token: 'tg-token', ttlSeconds: 120, checkAbility: false);
        $channel->send('09121234567', '654321', 'login');

        Http::assertSent(function ($request) {
            return $request->url() === 'https://gatewayapi.telegram.org/sendVerificationMessage'
                && $request['phone_number'] === '+989121234567'
                && $request['code'] === '654321'
                && $request->hasHeader('Authorization', 'Bearer tg-token');
        });
    }

    public function test_telegram_gateway_uses_relay_when_configured(): void
    {
        config([
            'services.telegram_relay.url' => 'https://relay.example.test',
            'services.telegram_relay.secret' => 'relay-secret',
        ]);

        Http::fake([
            'relay.example.test/v1/telegram/gateway/sendVerificationMessage' => Http::response(['ok' => true, 'result' => []], 200),
        ]);

        $channel = new TelegramGatewayOtpChannel(token: 'tg-token', ttlSeconds: 120, checkAbility: false);
        $channel->send('09121234567', '654321', 'login');

        Http::assertSent(function ($request) {
            $data = $request->data();

            return $request->url() === 'https://relay.example.test/v1/telegram/gateway/sendVerificationMessage'
                && $request->hasHeader('Authorization', 'Bearer relay-secret')
                && ($data['access_token'] ?? null) === 'tg-token'
                && ($data['code'] ?? null) === '654321';
        });
        Http::assertNotSent(fn ($request) => str_contains($request->url(), 'gatewayapi.telegram.org'));
    }

    public function test_ops_mirror_telegram_uses_relay_when_configured(): void
    {
        config([
            'services.telegram_relay.url' => 'https://relay.example.test',
            'services.telegram_relay.secret' => 'relay-secret',
        ]);

        Http::fake([
            'relay.example.test/v1/telegram/bot/sendMessage' => Http::response(['ok' => true, 'result' => []], 200),
        ]);

        $channel = new OpsMirrorOtpChannel(
            telegramBotToken: 'bot-token',
            telegramChatId: '-1001',
            baleBotToken: null,
            baleChatId: null,
        );
        $channel->send('09121234567', '111222', 'register');

        Http::assertSent(function ($request) {
            $data = $request->data();

            return $request->url() === 'https://relay.example.test/v1/telegram/bot/sendMessage'
                && $request->hasHeader('Authorization', 'Bearer relay-secret')
                && ($data['bot_token'] ?? null) === 'bot-token'
                && ($data['chat_id'] ?? null) === '-1001'
                && str_contains((string) ($data['text'] ?? ''), '111222');
        });
        Http::assertNotSent(fn ($request) => str_contains($request->url(), 'api.telegram.org'));
    }

    public function test_bale_safir_sends_otp_message(): void
    {
        Http::fake([
            'safir.bale.ai/api/v3/send_message' => Http::response(['message_id' => 'm1', 'error_data' => null], 200),
        ]);

        $channel = new BaleSafirOtpChannel(apiAccessKey: 'bale-key', botId: 123);
        $channel->send('09121234567', '112233', 'register');

        Http::assertSent(function ($request) {
            $data = $request->data();

            return str_contains($request->url(), 'safir.bale.ai/api/v3/send_message')
                && $request->hasHeader('api-access-key', 'bale-key')
                && $data['bot_id'] === 123
                && $data['phone_number'] === '989121234567'
                && ($data['message_data']['otp_message']['otp'] ?? null) === '112233';
        });
    }
}
