<?php

namespace App\Models;

use App\Authorization\AdminPermission;
use App\Authorization\AdminRole;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class BusinessMembership extends Model
{
    protected $fillable = ['business_id', 'user_id', 'status', 'activated_at', 'suspended_at'];

    protected function casts(): array
    {
        return [
            'activated_at' => 'datetime',
            'suspended_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Business, $this> */
    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsToMany<StaffRole, $this> */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(StaffRole::class, 'business_membership_roles')
            ->withTimestamps();
    }

    public function hasPermission(string $permissionKey): bool
    {
        if (! $this->user?->isAdmin() || $this->status !== 'active' || $this->activated_at === null || $this->suspended_at !== null || $this->business?->status !== 'active') {
            return false;
        }

        if (AdminPermission::tryFrom($permissionKey) === null) {
            return false;
        }

        $knownRoleKeys = array_map(
            static fn (AdminRole $role): string => $role->value,
            AdminRole::cases(),
        );

        return $this->roles()
            ->whereIn('staff_roles.key', $knownRoleKeys)
            ->whereHas('permissions', static fn ($query) => $query->where('permissions.key', $permissionKey))
            ->exists();
    }
}
