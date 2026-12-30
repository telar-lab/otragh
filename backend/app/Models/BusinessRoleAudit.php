<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use LogicException;

class BusinessRoleAudit extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'business_id',
        'business_membership_id',
        'target_user_id',
        'staff_role_id',
        'actor_user_id',
        'action',
        'business_code_snapshot',
        'role_key_snapshot',
        'reason',
        'metadata',
        'created_at',
    ];

    protected static function booted(): void
    {
        static::updating(static function (): never {
            throw new LogicException('Business role audit records are immutable.');
        });

        static::deleting(static function (): never {
            throw new LogicException('Business role audit records are immutable.');
        });
    }

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }
}
