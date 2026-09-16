<?php

namespace Tests\Unit;

use App\Enums\SalesUnit;
use App\Support\Quantity;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class SalesUnitQuantityTest extends TestCase
{
    public function test_line_total_rounds_kg_to_integer_tomans(): void
    {
        $this->assertSame(25000, Quantity::lineTotal(100000, '0.25'));
        $this->assertSame(100, Quantity::lineTotal(100001, '0.001'));
        $this->assertSame(400000, Quantity::lineTotal(200000, 2));
    }

    public function test_portion_rejects_fractional_quantity(): void
    {
        $this->expectException(ValidationException::class);
        SalesUnit::Portion->normalizeOrderQuantity(0.5);
    }

    public function test_kg_rejects_more_than_three_decimals(): void
    {
        $this->expectException(ValidationException::class);
        SalesUnit::Kilogram->normalizeOrderQuantity(0.0004);
    }

    public function test_kg_accepts_three_decimal_examples(): void
    {
        $this->assertSame('0.001', SalesUnit::Kilogram->normalizeOrderQuantity('0.001'));
        $this->assertSame('0.075', SalesUnit::Kilogram->normalizeOrderQuantity('0.075'));
        $this->assertSame('0.250', SalesUnit::Kilogram->normalizeOrderQuantity(0.25));
        $this->assertSame('1.125', SalesUnit::Kilogram->normalizeOrderQuantity('1.125'));
        $this->assertSame('2.400', SalesUnit::Kilogram->normalizeOrderQuantity('2.400'));
        $this->assertSame('3.800', SalesUnit::Kilogram->normalizeOrderQuantity('3.800'));
    }

    public function test_kg_rejects_zero_and_negative_order_quantity(): void
    {
        $this->expectException(ValidationException::class);
        SalesUnit::Kilogram->normalizeOrderQuantity(0);
    }

    public function test_kg_rejects_negative_order_quantity(): void
    {
        $this->expectException(ValidationException::class);
        SalesUnit::Kilogram->normalizeOrderQuantity(-0.25);
    }

    public function test_sales_unit_alias_defaults_to_portion(): void
    {
        $this->assertSame(SalesUnit::Portion, SalesUnit::fromInput(null, null));
        $this->assertSame(SalesUnit::Kilogram, SalesUnit::fromInput(null, 'kg'));
        $this->assertSame(SalesUnit::Kilogram, SalesUnit::fromInput('kg'));
    }
}
