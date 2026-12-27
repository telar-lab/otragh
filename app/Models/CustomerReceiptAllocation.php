<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $receipt_id
 * @property int $order_id
 * @property int $amount
 * @property Carbon|null $reversed_at
 * @property int|null $payment_id
 * @property-read CustomerReceipt|null $receipt
 * @property-read Order|null $order
 */
class CustomerReceiptAllocation extends Model
{
    protected $fillable = [
        'receipt_id',
        'order_id',
        'amount',
        'reversed_at',
        'payment_id',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'reversed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<CustomerReceipt, $this> */
    public function receipt(): BelongsTo
    {
        return $this->belongsTo(CustomerReceipt::class, 'receipt_id');
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
