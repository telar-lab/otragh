<?php

namespace Tests\Unit\Support;

use App\Support\CustomerSubscriptionCode;
use Tests\TestCase;

class CustomerSubscriptionCodeTest extends TestCase
{
    public function test_parse_optional_treats_blank_as_null(): void
    {
        $this->assertNull(CustomerSubscriptionCode::parseOptional(null));
        $this->assertNull(CustomerSubscriptionCode::parseOptional(''));
        $this->assertNull(CustomerSubscriptionCode::parseOptional('  '));
        $this->assertSame('85', CustomerSubscriptionCode::parseOptional(' 85 '));
    }

    public function test_valid_shape_rejects_leading_zeros_and_non_digits(): void
    {
        $this->assertTrue(CustomerSubscriptionCode::isValidShape('85'));
        $this->assertTrue(CustomerSubscriptionCode::isValidShape('1001'));
        $this->assertTrue(CustomerSubscriptionCode::isValidShape('1234567890'));
        $this->assertFalse(CustomerSubscriptionCode::isValidShape('085'));
        $this->assertFalse(CustomerSubscriptionCode::isValidShape('0'));
        $this->assertFalse(CustomerSubscriptionCode::isValidShape('M85'));
        $this->assertFalse(CustomerSubscriptionCode::isValidShape('12a'));
        $this->assertFalse(CustomerSubscriptionCode::isValidShape('12345678901'));
    }
}
