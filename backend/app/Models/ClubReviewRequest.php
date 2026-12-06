<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property-read Customer|null $customer
 * @property-read Order|null $order
 * @property int $id
 * @property int $order_id
 * @property int $customer_id
 * @property string $token
 * @property string $status
 * @property int|null $rating
 * @property string|null $comment
 * @property Carbon|null $redirected_to_google_at
 * @property Carbon|null $sent_at
 * @property Carbon|null $answered_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubReviewRequest extends Model
{
    protected $fillable = [
        'order_id',
        'customer_id',
        'token',
        'status',
        'rating',
        'comment',
        'redirected_to_google_at',
        'sent_at',
        'answered_at',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'redirected_to_google_at' => 'datetime',
            'sent_at' => 'datetime',
            'answered_at' => 'datetime',
        ];
    }

    public static function generateToken(): string
    {
        return Str::random(22);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
