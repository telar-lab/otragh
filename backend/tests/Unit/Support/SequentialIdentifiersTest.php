<?php

namespace Tests\Unit\Support;

use App\Support\SequentialIdentifiers;
use PHPUnit\Framework\TestCase;

class SequentialIdentifiersTest extends TestCase
{
    public function test_invoice_starts_at_101_and_ignores_prefixed_numbers(): void
    {
        $this->assertSame('101', SequentialIdentifiers::nextInvoiceNumber([]));
        $this->assertSame('101', SequentialIdentifiers::nextInvoiceNumber(['OT-20260910-0001', 'T-PAY1']));
        $this->assertSame('103', SequentialIdentifiers::nextInvoiceNumber(['101', '102', '85']));
    }

    public function test_auto_customer_code_starts_at_1001_and_skips_taken_including_custom_high_numbers(): void
    {
        $this->assertSame('1001', SequentialIdentifiers::nextAutoCustomerCode([]));
        $this->assertSame('1001', SequentialIdentifiers::nextAutoCustomerCode(['85', 'M1000']));
        $this->assertSame('1003', SequentialIdentifiers::nextAutoCustomerCode(['1001', '1002', '1005', '85']));
    }
}
