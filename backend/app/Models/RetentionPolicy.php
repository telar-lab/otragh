<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $orders_years
 * @property int $payments_years
 * @property int $audit_logs_years
 * @property int $sms_messages_years
 * @property int $otp_days
 * @property bool $legal_hold
 * @property Carbon|null $last_cleanup_at
 * @property string|null $last_cleanup_summary
 * @property int $version
 */
class RetentionPolicy extends Model
{
    use EnforcesOptimisticLock;

    protected $fillable = [
        'orders_years',
        'payments_years',
        'audit_logs_years',
        'sms_messages_years',
        'otp_days',
        'legal_hold',
        'last_cleanup_at',
        'last_cleanup_summary',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'orders_years' => 'integer',
            'payments_years' => 'integer',
            'audit_logs_years' => 'integer',
            'sms_messages_years' => 'integer',
            'otp_days' => 'integer',
            'legal_hold' => 'boolean',
            'last_cleanup_at' => 'datetime',
            'version' => 'integer',
        ];
    }
}
