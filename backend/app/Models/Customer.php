<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $normalized_phone
 * @property string|null $name
 * @property Carbon|null $birth_date
 * @property Carbon|null $claimed_at
 * @property int $version
 * @property-read User|null $user
 */
class Customer extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'user_id',
        'normalized_phone',
        'membership_code',
        'customer_code',
        'name',
        'birth_date',
        'created_by_admin',
        'claimed_at',
        'total_orders',
        'total_spent',
        'version',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'created_by_admin' => 'boolean',
            'claimed_at' => 'datetime',
            'archived_at' => 'datetime',
            'total_orders' => 'integer',
            'total_spent' => 'integer',
            'version' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<CustomerAddress, $this> */
    public function addresses(): HasMany
    {
        return $this->hasMany(CustomerAddress::class);
    }

    public function isClaimed(): bool
    {
        return $this->claimed_at !== null && $this->user_id !== null;
    }
}
