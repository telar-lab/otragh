<?php

namespace Tests;

use Illuminate\Foundation\Testing\RefreshDatabase;

abstract class ApiTestCase extends TestCase
{
    use RefreshDatabase;

    private ?array $sessionHeaders = null;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.env' => 'testing',
            'cache.default' => 'array',
            'otragh.otp.expose_test_code' => true,
            'sanctum.stateful' => ['localhost', '127.0.0.1', 'localhost:8000', '127.0.0.1:8000'],
        ]);

        $this->withHeaders([
            'Origin' => 'http://localhost',
            'Referer' => 'http://localhost',
            'Accept' => 'application/json',
        ]);
    }

    protected function sessionHeaders(): array
    {
        if ($this->sessionHeaders !== null) {
            return $this->sessionHeaders;
        }

        $response = $this->get('/sanctum/csrf-cookie');
        $cookie = collect($response->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === 'XSRF-TOKEN');

        $headers = [];
        if ($cookie !== null) {
            $headers['X-XSRF-TOKEN'] = urldecode($cookie->getValue());
        }

        return $this->sessionHeaders = $headers;
    }

    protected function otpCodeFor(string $challengeId): string
    {
        $code = cache()->store('otp_test')->get('otp:test:'.$challengeId);

        $this->assertNotNull($code, 'Expected cached OTP code in non-production environments.');

        return $code;
    }
}
