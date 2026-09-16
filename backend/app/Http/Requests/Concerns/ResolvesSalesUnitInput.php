<?php

namespace App\Http\Requests\Concerns;

use App\Enums\SalesUnit;
use App\Models\MenuItem;

trait ResolvesSalesUnitInput
{
    protected function prepareSalesUnitInput(): void
    {
        if (! $this->filled('unit') && $this->filled('sales_unit')) {
            $this->merge(['unit' => $this->input('sales_unit')]);
        }
    }

    protected function validateStockForUnit(string $attribute = 'daily_stock'): void
    {
        if (! $this->filled($attribute)) {
            return;
        }

        $unit = SalesUnit::fromInput($this->input('unit'), $this->input('sales_unit'));
        $unit->normalizeStock($this->input($attribute), $attribute);
    }

    protected function salesUnitForMenuItem(MenuItem $item): SalesUnit
    {
        if ($this->filled('unit') || $this->filled('sales_unit')) {
            return SalesUnit::fromInput($this->input('unit'), $this->input('sales_unit'));
        }

        return $item->salesUnit();
    }
}
