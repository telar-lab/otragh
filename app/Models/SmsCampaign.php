<?php

namespace App\Models;

use App\Enums\SmsCampaignSegment;
use App\Enums\SmsCampaignStatus;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string|null $message
 * @property string|null $smsir_template_id
 * @property SmsCampaignSegment $segment
 * @property SmsCampaignStatus $status
 * @property Carbon|null $scheduled_at
 * @property bool $dry_run
 * @property int $estimated_recipients
 * @property float|null $estimated_cost
 * @property int $sent_count
 * @property int $failed_count
 * @property int|null $created_by_user_id
 * @property Carbon|null $cancelled_at
 * @property string|null $cancel_reason
 * @property int $version
 * @property-read User|null $createdBy
 * @property-read Collection<int, SmsMessage> $messages
 */
class SmsCampaign extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'title',
        'message',
        'smsir_template_id',
        'segment',
        'status',
        'scheduled_at',
        'dry_run',
        'estimated_recipients',
        'estimated_cost',
        'sent_count',
        'failed_count',
        'created_by_user_id',
        'cancelled_at',
        'cancel_reason',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'segment' => SmsCampaignSegment::class,
            'status' => SmsCampaignStatus::class,
            'scheduled_at' => 'datetime',
            'dry_run' => 'boolean',
            'estimated_recipients' => 'integer',
            'estimated_cost' => 'float',
            'sent_count' => 'integer',
            'failed_count' => 'integer',
            'cancelled_at' => 'datetime',
            'version' => 'integer',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    /** @return HasMany<SmsMessage, $this> */
    public function messages(): HasMany
    {
        return $this->hasMany(SmsMessage::class);
    }
}
