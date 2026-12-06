<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $club_qr_code_id
 * @property int|null $customer_id
 * @property string $source
 * @property string|null $landing_token
 * @property string|null $ip_hash
 * @property string|null $user_agent_hash
 * @property Carbon|null $enrolled_at
 * @property int|null $first_order_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubVisit extends Model
{
    protected $fillable = [
        'club_qr_code_id',
        'customer_id',
        'source',
        'landing_token',
        'ip_hash',
        'user_agent_hash',
        'enrolled_at',
        'first_order_id',
    ];

    protected function casts(): array
    {
        return [
            'enrolled_at' => 'datetime',
        ];
    }

    public function qrCode(): BelongsTo
    {
        return $this->belongsTo(ClubQrCode::class, 'club_qr_code_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
