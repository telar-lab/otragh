<?php

namespace Tests\Unit\Auth;

use App\Services\Auth\OtpChannels\BaleSafirOtpChannel;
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
