<?php

namespace App\Enums;

use App\Support\Quantity;
use Illuminate\Validation\ValidationException;

enum SalesUnit: string
{
    case Portion = 'portion';
    case Kilogram = 'kg';

    public static function fromInput(mixed $unit, mixed $alias = null): self
    {
        $raw = is_string($unit) && $unit !== '' ? $unit : (is_string($alias) ? $alias : null);
        if ($raw === null || $raw === '') {
            return self::Portion;
        }

        $resolved = self::tryFrom($raw);
        if ($resolved === null) {
            throw ValidationException::withMessages([
                'unit' => ['Unsupported sales unit.'],
            ]);
        }

        return $resolved;
    }

    public function allowsFractional(): bool
    {
        return $this === self::Kilogram;
    }

    public function scale(): int
    {
        return $this->allowsFractional() ? Quantity::SCALE : 0;
    }

    public function minOrderQuantity(): string
    {
        return $this->allowsFractional() ? '0.001' : '1';
    }

    public function maxOrderQuantity(): string
    {
        return '100';
    }

    public function normalizeStock(mixed $value, string $attribute = 'daily_stock'): string
    {
        return $this->normalize($value, allowZero: true, attribute: $attribute, max: '100000');
    }

    public function normalizeOrderQuantity(mixed $value, string $attribute = 'quantity'): string
    {
        return $this->normalize($value, allowZero: false, attribute: $attribute, max: $this->maxOrderQuantity());
    }

    public function normalizeDelta(mixed $value, string $attribute = 'quantity_delta'): string
    {
        $normalized = $this->normalize($value, allowZero: false, attribute: $attribute, max: '100000', signed: true);
        if (Quantity::eq($normalized, 0)) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity delta cannot be zero.'],
            ]);
        }

        return $normalized;
    }

    private function normalize(
        mixed $value,
        bool $allowZero,
        string $attribute,
        string $max,
        bool $signed = false,
    ): string {
        if ($value === null || $value === '') {
            throw ValidationException::withMessages([
                $attribute => ['Quantity is required.'],
            ]);
        }

        if (! is_numeric($value)) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity must be numeric.'],
            ]);
        }

        if (Quantity::decimalPlaces($value) > $this->scale()) {
            throw ValidationException::withMessages([
                $attribute => [$this->allowsFractional()
                    ? 'Quantity cannot have more than 3 decimal places.'
                    : 'Quantity must be a whole number for this sales unit.'],
            ]);
        }

        $normalized = Quantity::normalize($value);
        if (! $signed && Quantity::cmp($normalized, 0) < 0) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity cannot be negative.'],
            ]);
        }

        if (! $allowZero && Quantity::eq($normalized, 0)) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity must be greater than zero.'],
            ]);
        }

        if (Quantity::cmp($normalized, $this->minBound($allowZero, $signed)) < 0) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity is below the minimum for this sales unit.'],
            ]);
        }

        $absMax = Quantity::cmp($normalized, 0) < 0 ? Quantity::fromMilli(-Quantity::toMilli($max)) : $max;
        if (Quantity::cmp($normalized, 0) > 0 && Quantity::cmp($normalized, $max) > 0) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity exceeds the maximum allowed.'],
            ]);
        }
        if (Quantity::cmp($normalized, 0) < 0 && Quantity::cmp($normalized, $absMax) < 0) {
            throw ValidationException::withMessages([
                $attribute => ['Quantity exceeds the maximum allowed.'],
            ]);
        }

        return $normalized;
    }

    private function minBound(bool $allowZero, bool $signed): string
    {
        if ($signed) {
            return Quantity::fromMilli(-Quantity::toMilli('100000'));
        }

        if ($allowZero) {
            return '0';
        }

        return $this->minOrderQuantity();
    }
}
