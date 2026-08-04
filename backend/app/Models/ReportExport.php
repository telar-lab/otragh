<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $report_type
 * @property string $format
 * @property string $status
 * @property array|null $filters
 * @property string|null $disk_path
 * @property string|null $error_message
 * @property int|null $created_by_user_id
 * @property Carbon|null $completed_at
 */
class ReportExport extends Model
{
    protected $fillable = [
        'report_type',
        'format',
        'status',
        'filters',
        'disk_path',
        'error_message',
        'created_by_user_id',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'filters' => 'array',
            'completed_at' => 'datetime',
        ];
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }
}
