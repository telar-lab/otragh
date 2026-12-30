<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $customer_id
 * @property int $amount
 * @property string $currency
 * @property string $tender
 * @property string|null $reference
 * @property string|null $note
 * @property Carbon $received_at
 * @property int|null $recorded_by_user_id
 * @property string|null $idempotency_key
 * @property string|null $request_fingerprint
 * @property Carbon|null $reversed_at
 * @property int|null $reversed_by_user_id
 * @property string|null $reversal_reason
 * @property-read Customer|null $customer
 * @property-read User|null $recordedBy
 * @property-read Collection<int, CustomerReceiptAllocation> $allocations
 */
class CustomerReceipt extends Model
{
    protected $fillable = [
        'customer_id',
        'amount',
        'currency',
        'tender',
        'reference',
        'note',
        'received_at',
        'recorded_by_user_id',
        'idempotency_key',
        'request_fingerprint',
        'reversed_at',
        'reversed_by_user_id',
        'reversal_reason',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'received_at' => 'datetime',
            'reversed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<User, $this> */
    public function recordedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by_user_id');
    }

    public function reversedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reversed_by_user_id');
    }

    public function isReversed(): bool
    {
        return $this->reversed_at !== null;
    }

    /** @return HasMany<CustomerReceiptAllocation, $this> */
    public function allocations(): HasMany
    {
        return $this->hasMany(CustomerReceiptAllocation::class, 'receipt_id');
    }
}
