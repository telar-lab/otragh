<?php

namespace Tests\Unit\Auth;

use App\Contracts\OtpDeliveryChannel;
use App\Services\Auth\OtpChannelFanOut;
use RuntimeException;
use Tests\TestCase;

class OtpChannelFanOutTest extends TestCase
{
    public function test_succeeds_when_at_least_one_customer_channel_works(): void
    {
        $ok = new class implements OtpDeliveryChannel
        {
            public function name(): string
            {
                return 'ok';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void {}
        };

        $fail = new class implements OtpDeliveryChannel
        {
            public function name(): string
            {
                return 'fail';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void
            {
                throw new RuntimeException('boom');
            }
        };

        (new OtpChannelFanOut([$fail, $ok]))->dispatch('09121234567', '123456', 'login');
        $this->assertTrue(true);
    }

    public function test_fails_when_all_customer_channels_fail(): void
    {
        $fail = new class implements OtpDeliveryChannel
        {
            public function name(): string
            {
                return 'fail';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void
            {
                throw new RuntimeException('boom');
            }
        };

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('All customer-facing OTP delivery channels failed.');
        (new OtpChannelFanOut([$fail]))->dispatch('09121234567', '123456', 'login');
    }

    public function test_ops_mirror_failure_does_not_block_success(): void
    {
        $ok = new class implements OtpDeliveryChannel
        {
            public function name(): string
            {
                return 'sms';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void {}
        };

        $ops = new class implements OtpDeliveryChannel
        {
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
                throw new RuntimeException('mirror down');
            }
        };

        (new OtpChannelFanOut([$ok, $ops]))->dispatch('09121234567', '123456', 'login');
        $this->assertTrue(true);
    }
}
