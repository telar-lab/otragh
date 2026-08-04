<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ZReport extends Model
{
    protected $fillable = [
        'register_shift_id',
        'orders_count',
        'gross_sales',
        'discounts',
        'refunds',
        'net_sales',
        'cash_sales',
        'pos_sales',
        'online_sales',
        'payload',
    ];

    protected function casts(): array
    {
        return [
            'orders_count' => 'integer',
            'gross_sales' => 'integer',
            'discounts' => 'integer',
            'refunds' => 'integer',
            'net_sales' => 'integer',
            'cash_sales' => 'integer',
            'pos_sales' => 'integer',
            'online_sales' => 'integer',
            'payload' => 'array',
        ];
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(RegisterShift::class, 'register_shift_id');
    }
}
