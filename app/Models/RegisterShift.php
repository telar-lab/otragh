<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $register_identifier
 * @property int $opened_by_user_id
 * @property int|null $closed_by_user_id
 * @property string $status
 * @property int $opening_cash
 * @property int|null $expected_cash
 * @property int|null $counted_cash
 * @property int|null $variance
 * @property string|null $notes
 * @property Carbon $opened_at
 * @property Carbon|null $closed_at
 * @property int $version
 * @property-read User|null $openedBy
 * @property-read ZReport|null $zReport
 */
class RegisterShift extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'register_identifier',
        'opened_by_user_id',
        'closed_by_user_id',
        'status',
        'opening_cash',
        'expected_cash',
        'counted_cash',
        'variance',
        'notes',
        'opened_at',
        'closed_at',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'opening_cash' => 'integer',
            'expected_cash' => 'integer',
            'counted_cash' => 'integer',
            'variance' => 'integer',
            'opened_at' => 'datetime',
            'closed_at' => 'datetime',
            'version' => 'integer',
        ];
    }

    public function openedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opened_by_user_id');
    }

    /** @return HasOne<ZReport, $this> */
    public function zReport(): HasOne
    {
        return $this->hasOne(ZReport::class);
    }
}
