<?php

namespace App\Providers;

use App\Services\Auth\OtpChannelFanOut;
use App\Services\Auth\OtpChannels\BaleSafirOtpChannel;
use App\Services\Auth\OtpChannels\OpsMirrorOtpChannel;
use App\Services\Auth\OtpChannels\SmsOtpChannel;
use App\Services\Auth\OtpChannels\TelegramGatewayOtpChannel;
use App\Services\Sms\FakeSmsProvider;
use App\Services\Sms\SmsIrProvider;
use App\Services\Sms\SmsProvider;
use Illuminate\Support\ServiceProvider;

class SmsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(SmsProvider::class, function (): SmsProvider {
            return match (config('otragh.sms.driver')) {
                'smsir' => new SmsIrProvider(
                    apiKey: config('services.smsir.api_key'),
                    templateId: config('services.smsir.template_id'),
                    otpParamName: (string) config('services.smsir.otp_param_name', 'CODE'),
                    lineNumber: config('services.smsir.line_number'),
                    webOtpOrigin: config('otragh.otp.webotp_origin'),
                ),
                default => new FakeSmsProvider,
            };
        });

        $this->app->singleton(OtpChannelFanOut::class, function ($app): OtpChannelFanOut {
            $channels = [
                new SmsOtpChannel($app->make(SmsProvider::class)),
            ];

            if (config('otragh.otp.telegram_gateway_enabled')) {
                $token = (string) config('services.telegram_gateway.token');
                if ($token !== '') {
                    $channels[] = new TelegramGatewayOtpChannel(
                        token: $token,
                        ttlSeconds: (int) config('otragh.otp.ttl_seconds', 120),
                        checkAbility: (bool) config('otragh.otp.telegram_gateway_check_ability', false),
                    );
                }
            }

            if (config('otragh.otp.bale_safir_enabled')) {
                $key = (string) config('services.bale_safir.api_access_key');
                $botId = (int) config('services.bale_safir.bot_id');
                if ($key !== '' && $botId > 0) {
                    $channels[] = new BaleSafirOtpChannel(
                        apiAccessKey: $key,
                        botId: $botId,
                    );
                }
            }

            if (config('otragh.otp.ops_mirror_enabled')) {
                $channels[] = new OpsMirrorOtpChannel(
                    telegramBotToken: config('services.otp_ops_mirror.telegram_bot_token') ?: null,
                    telegramChatId: config('services.otp_ops_mirror.telegram_chat_id') ?: null,
                    baleBotToken: config('services.otp_ops_mirror.bale_bot_token') ?: null,
                    baleChatId: config('services.otp_ops_mirror.bale_chat_id') ?: null,
                );
            }

            return new OtpChannelFanOut($channels);
        });
    }
}
