<?php

namespace App\Models;

use App\Enums\PaymentAttemptType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $payment_id
 * @property PaymentAttemptType $attempt_type
 * @property int|null $provider_status_code
 * @property string|null $provider_ref
 * @property bool $success
 * @property string|null $error_message
 * @property array<string, mixed>|null $meta
 * @property Carbon $created_at
 * @property-read Payment|null $payment
 */
class PaymentAttempt extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'payment_id',
        'attempt_type',
        'provider_status_code',
        'provider_ref',
        'success',
        'error_message',
        'meta',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'attempt_type' => PaymentAttemptType::class,
            'provider_status_code' => 'integer',
            'success' => 'boolean',
            'meta' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Payment, $this> */
    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
