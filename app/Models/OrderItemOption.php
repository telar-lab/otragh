<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItemOption extends Model
{
    protected $fillable = [
        'order_item_id',
        'menu_item_option_id',
        'menu_item_option_value_id',
        'option_key',
        'option_name',
        'value_name',
        'price_delta',
        'quantity',
    ];

    protected function casts(): array
    {
        return [
            'price_delta' => 'integer',
            'quantity' => 'integer',
        ];
    }

    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }
}
