<?php

namespace App\Services\Auth\OtpChannels;

use App\Contracts\OtpDeliveryChannel;
use App\Support\PhoneNormalizer;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * Staging/ops helper: mirrors OTP to staff bot chats. Never counts as customer delivery.
 */
final class OpsMirrorOtpChannel implements OtpDeliveryChannel
{
    public function __construct(
        private readonly ?string $telegramBotToken,
        private readonly ?string $telegramChatId,
        private readonly ?string $baleBotToken,
        private readonly ?string $baleChatId,
    ) {}

    public function name(): string
    {
        return 'ops_mirror';
    }

    public function isCustomerFacing(): bool
    {
        return false;
    }

    public function send(string $normalizedPhone, string $code, string $purpose): void
    {
        $text = sprintf(
            'Otragh OTP [%s] for %s: %s',
            $purpose,
            PhoneNormalizer::mask($normalizedPhone) ?? 'unknown',
            $code,
        );

        $sent = false;

        if ($this->telegramBotToken && $this->telegramChatId) {
            $response = Http::asJson()->post(
                'https://api.telegram.org/bot'.$this->telegramBotToken.'/sendMessage',
                [
                    'chat_id' => $this->telegramChatId,
                    'text' => $text,
                ],
            );
            if (! $response->ok() || $response->json('ok') !== true) {
                throw new RuntimeException('Telegram ops mirror failed: '.$response->body());
            }
            $sent = true;
            Log::info('OTP ops mirror sent', [
                'via' => 'telegram',
                'purpose' => $purpose,
                'phone' => PhoneNormalizer::mask($normalizedPhone),
            ]);
        }

        if ($this->baleBotToken && $this->baleChatId) {
            $response = Http::asJson()->post(
                'https://tapi.bale.ai/bot'.$this->baleBotToken.'/sendMessage',
                [
                    'chat_id' => $this->baleChatId,
                    'text' => $text,
                ],
            );
            if (! $response->ok() || $response->json('ok') !== true) {
                throw new RuntimeException('Bale ops mirror failed: '.$response->body());
            }
            $sent = true;
            Log::info('OTP ops mirror sent', [
                'via' => 'bale',
                'purpose' => $purpose,
                'phone' => PhoneNormalizer::mask($normalizedPhone),
            ]);
        }

        if (! $sent) {
            throw new RuntimeException('Ops mirror enabled but no bot token/chat id configured.');
        }
    }
}
