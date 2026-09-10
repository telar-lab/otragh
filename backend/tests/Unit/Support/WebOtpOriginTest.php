<?php

namespace Tests\Unit\Support;

use App\Support\WebOtpOrigin;
use PHPUnit\Framework\TestCase;

class WebOtpOriginTest extends TestCase
{
    public function test_prefers_configured_host_without_scheme_or_port(): void
    {
        $this->assertSame('dev.otragh3.ir', WebOtpOrigin::host('https://dev.otragh3.ir/', 'https://example.com'));
        $this->assertSame('otragh3.ir', WebOtpOrigin::host('otragh3.ir:443', 'https://example.com'));
    }

    public function test_falls_back_to_app_url_host(): void
    {
        $this->assertSame('dev.otragh3.ir', WebOtpOrigin::host('', 'https://dev.otragh3.ir'));
        $this->assertSame('', WebOtpOrigin::host('', 'not-a-url'));
    }
}
