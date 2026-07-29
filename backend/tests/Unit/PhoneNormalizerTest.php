<?php

namespace Tests\Unit;

use App\Support\PhoneNormalizer;
use PHPUnit\Framework\TestCase;

class PhoneNormalizerTest extends TestCase
{
    public function test_normalizes_iranian_mobile_numbers(): void
    {
        $this->assertSame('09120001111', PhoneNormalizer::normalize('0912 000 1111'));
        $this->assertSame('09120001111', PhoneNormalizer::normalize('+989120001111'));
        $this->assertSame('09120001111', PhoneNormalizer::normalize('9120001111'));
    }

    public function test_rejects_invalid_numbers(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        PhoneNormalizer::normalize('12345');
    }
}
