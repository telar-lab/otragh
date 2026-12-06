<?php

namespace App\Models;

use App\Enums\ClubQrKind;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $token
 * @property string $label
 * @property ClubQrKind $kind
 * @property string|null $table_number
 * @property bool $is_active
 * @property int|null $created_by_user_id
 * @property int $version
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ClubQrCode extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'token',
        'label',
        'kind',
        'table_number',
        'is_active',
        'created_by_user_id',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'kind' => ClubQrKind::class,
            'is_active' => 'boolean',
            'version' => 'integer',
        ];
    }

    public static function generateToken(): string
    {
        return Str::random(22);
    }

    /** @return HasMany<ClubVisit, $this> */
    public function visits(): HasMany
    {
        return $this->hasMany(ClubVisit::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }
}
