<?php

namespace Tests\Feature\Debug;

use App\Contracts\OtpDeliveryChannel;
use App\Services\Auth\OtpChannelFanOut;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\Event;
use RuntimeException;
use Tests\ApiTestCase;

class FailedApiResponseLogTest extends ApiTestCase
{
    /** @var list<MessageLogged> */
    private array $logged = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->logged = [];
        Event::listen(MessageLogged::class, function (MessageLogged $event): void {
            $this->logged[] = $event;
        });
    }

    public function test_validation_failure_logs_warning_with_response_body(): void
    {
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'X-Request-Id' => 'req-422-test',
        ])->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09123334444',
            'purpose' => 'login',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'VALIDATION_FAILED')
            ->assertJsonPath('request_id', 'req-422-test');

        $event = $this->failedApiLog();
        $this->assertSame('warning', $event->level);
        $this->assertSame(422, $event->context['status']);
        $this->assertSame('VALIDATION_FAILED', $event->context['code']);
        $this->assertSame('req-422-test', $event->context['request_id']);
        $this->assertSame('POST', $event->context['method']);
        $this->assertSame('/api/v1/auth/customer/otp/request', $event->context['path']);
        $this->assertIsString($event->context['message']);
        $this->assertIsArray($event->context['errors']);
        $this->assertIsArray($event->context['body']);
        $this->assertSame('VALIDATION_FAILED', $event->context['body']['code']);
    }

    public function test_otp_delivery_failure_logs_error_with_exception_message(): void
    {
        $failing = new class implements OtpDeliveryChannel
        {
            public function name(): string
            {
                return 'sms';
            }

            public function isCustomerFacing(): bool
            {
                return true;
            }

            public function send(string $normalizedPhone, string $code, string $purpose): void
            {
                throw new RuntimeException('forced sms failure');
            }
        };

        $this->app->instance(
            OtpChannelFanOut::class,
            new OtpChannelFanOut([$failing]),
        );

        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'X-Request-Id' => 'req-500-test',
        ])->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09125556666',
            'purpose' => 'register',
        ]);

        $response->assertStatus(500);

        $event = $this->failedApiLog();
        $this->assertSame('error', $event->level);
        $this->assertSame(500, $event->context['status']);
        $this->assertSame('req-500-test', $event->context['request_id']);
        $this->assertIsString($event->context['message']);
        $this->assertSame(RuntimeException::class, $event->context['exception_class']);
        $this->assertSame('All customer-facing OTP delivery channels failed.', $event->context['exception_message']);

        $otpWarning = $this->firstLog('OTP channel delivery failed');
        $this->assertNotNull($otpWarning);
        $this->assertSame('req-500-test', $otpWarning->context['request_id'] ?? null);
        $this->assertSame('forced sms failure', $otpWarning->context['message'] ?? null);
    }

    public function test_successful_response_is_not_logged(): void
    {
        $this->getJson('/api/v1/meta')->assertOk();

        $this->assertNull($this->firstLog('Failed API response'));
    }

    public function test_production_does_not_log_failed_api_response(): void
    {
        $this->app['env'] = 'production';

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09123334444',
            'purpose' => 'login',
        ])->assertStatus(422);

        $this->assertNull($this->firstLog('Failed API response'));
    }

    public function test_debug_log_endpoint_is_not_logged(): void
    {
        $this->getJson('/api/v1/_debug/logs')->assertNotFound();

        $this->assertNull($this->firstLog('Failed API response'));
    }

    private function failedApiLog(): MessageLogged
    {
        $event = $this->firstLog('Failed API response');
        $this->assertNotNull($event);

        return $event;
    }

    private function firstLog(string $message): ?MessageLogged
    {
        foreach ($this->logged as $event) {
            if ($event->message === $message) {
                return $event;
            }
        }

        return null;
    }
}
