<?php

namespace Tests\Unit;

use App\Support\LogRedactor;
use PHPUnit\Framework\TestCase;

class LogRedactorTest extends TestCase
{
    public function test_redacts_sensitive_keys_and_otp_codes(): void
    {
        $redacted = LogRedactor::redact([
            'password' => 'secret-pass',
            'verification_token' => 'abc',
            'api_key' => 'key',
            'code' => '123456',
            'request_id' => 'keep-me',
            'status_code' => 'VALIDATION_FAILED',
        ]);

        $this->assertSame('[redacted]', $redacted['password']);
        $this->assertSame('[redacted]', $redacted['verification_token']);
        $this->assertSame('[redacted]', $redacted['api_key']);
        $this->assertSame('[redacted]', $redacted['code']);
        $this->assertSame('keep-me', $redacted['request_id']);
        $this->assertSame('VALIDATION_FAILED', $redacted['status_code']);
    }

    public function test_keeps_api_error_codes(): void
    {
        $redacted = LogRedactor::redact([
            'code' => 'VALIDATION_FAILED',
            'message' => 'The given data was invalid.',
        ]);

        $this->assertSame('VALIDATION_FAILED', $redacted['code']);
        $this->assertSame('The given data was invalid.', $redacted['message']);
    }

    public function test_redacts_public_payment_link_tokens_from_paths(): void
    {
        $token = 'AbCdEf1234567890AbCdEf12';
        $path = '/api/v1/payment-links/'.$token.'/payments';

        $redacted = LogRedactor::redactPath($path);

        $this->assertSame('/api/v1/payment-links/[redacted]/payments', $redacted);
        $this->assertStringNotContainsString($token, $redacted);
    }

    public function test_masks_iranian_mobiles_in_strings(): void
    {
        $redacted = LogRedactor::redact([
            'note' => 'sent to 09120001111',
        ]);

        $this->assertSame('sent to 0912***111', $redacted['note']);
    }
}
