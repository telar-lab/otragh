<?php

namespace App\Models;

use App\Enums\SalesUnit;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $order_id
 * @property int|null $menu_item_id
 * @property string $name
 * @property SalesUnit $unit
 * @property int $unit_price
 * @property string $quantity
 * @property int $line_subtotal
 * @property int $tax_amount
 * @property int $discount_amount
 * @property int $sort_order
 * @property-read Collection<int, OrderItemOption> $options
 */
class OrderItem extends Model
{
    protected $fillable = [
        'order_id',
        'menu_item_id',
        'name',
        'unit',
        'unit_price',
        'quantity',
        'line_subtotal',
        'tax_amount',
        'discount_amount',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'unit' => SalesUnit::class,
            'unit_price' => 'integer',
            'quantity' => 'decimal:3',
            'line_subtotal' => 'integer',
            'tax_amount' => 'integer',
            'discount_amount' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return HasMany<OrderItemOption, $this> */
    public function options(): HasMany
    {
        return $this->hasMany(OrderItemOption::class);
    }
}
