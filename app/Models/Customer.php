<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Customer extends Model
{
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

    public function isClaimed(): bool
    {
        return $this->claimed_at !== null && $this->user_id !== null;
    }
}
