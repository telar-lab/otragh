<?php

namespace App\Contracts;

interface OtpDeliveryChannel
{
    public function name(): string;

    /** Whether this channel counts toward OTP delivery success. */
    public function isCustomerFacing(): bool;

    public function send(string $normalizedPhone, string $code, string $purpose): void;
}
