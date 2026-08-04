<?php

namespace App\Services\Auth;

use App\Contracts\OtpDeliveryChannel;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

final class OtpChannelFanOut
{
    /** @param  list<OtpDeliveryChannel>  $channels */
    public function __construct(
        private readonly array $channels,
    ) {}

    public function dispatch(string $normalizedPhone, string $code, string $purpose): void
    {
        $customerFacingAttempted = 0;
        $customerFacingSucceeded = 0;

        foreach ($this->channels as $channel) {
            if ($channel->isCustomerFacing()) {
                $customerFacingAttempted++;
            }

            try {
                $channel->send($normalizedPhone, $code, $purpose);
                if ($channel->isCustomerFacing()) {
                    $customerFacingSucceeded++;
                }
            } catch (Throwable $e) {
                Log::warning('OTP channel delivery failed', [
                    'channel' => $channel->name(),
                    'purpose' => $purpose,
                    'message' => $e->getMessage(),
                ]);
            }
        }

        if ($customerFacingAttempted === 0) {
            throw new RuntimeException('No customer-facing OTP delivery channels are configured.');
        }

        if ($customerFacingSucceeded === 0) {
            throw new RuntimeException('All customer-facing OTP delivery channels failed.');
        }
    }
}
