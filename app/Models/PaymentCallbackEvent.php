<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $provider
 * @property string $track_id
 * @property int|null $payment_link_id
 * @property string $payload_hash
 * @property array<string, mixed> $payload
 * @property string $status
 * @property int $attempts
 * @property Carbon|null $processing_started_at
 * @property Carbon|null $retry_after_at
 * @property string|null $last_error
 * @property Carbon $received_at
 * @property Carbon|null $processed_at
 * @property-read PaymentLink|null $paymentLink
 */
class PaymentCallbackEvent extends Model
{
    protected $fillable = [
        'provider',
        'track_id',
        'payment_link_id',
        'payload_hash',
        'payload',
        'status',
        'attempts',
        'processing_started_at',
        'retry_after_at',
        'last_error',
        'received_at',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'attempts' => 'integer',
            'processing_started_at' => 'datetime',
            'retry_after_at' => 'datetime',
            'received_at' => 'datetime',
            'processed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<PaymentLink, $this> */
    public function paymentLink(): BelongsTo
    {
        return $this->belongsTo(PaymentLink::class);
    }
}
