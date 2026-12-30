<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    protected $fillable = ['key', 'group', 'description'];

    /** @return BelongsToMany<StaffRole, $this> */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(StaffRole::class, 'role_permissions')
            ->withTimestamps();
    }
}
