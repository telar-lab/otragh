<?php

namespace App\Models;

use App\Enums\ClubReferralStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $referrer_customer_id
 * @property int $referee_customer_id
 * @property string $referee_phone_hash
 * @property ClubReferralStatus $status
 * @property int|null $qualified_order_id
 * @property Carbon|null $qualified_at
 * @property string|null $rejected_reason
 * @property int|null $referrer_voucher_id
 * @property int|null $referee_voucher_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubReferral extends Model
{
    protected $fillable = [
        'referrer_customer_id',
        'referee_customer_id',
        'referee_phone_hash',
        'status',
        'qualified_order_id',
        'qualified_at',
        'rejected_reason',
        'referrer_voucher_id',
        'referee_voucher_id',
    ];

    protected function casts(): array
    {
        return [
            'status' => ClubReferralStatus::class,
            'qualified_at' => 'datetime',
        ];
    }

    public function referrer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'referrer_customer_id');
    }

    public function referee(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'referee_customer_id');
    }
}
