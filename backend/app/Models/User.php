<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Support\EnforcesOptimisticLock;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property UserRole $role
 * @property string|null $username
 * @property string $name
 * @property string|null $email
 * @property string|null $phone
 * @property Carbon|null $phone_verified_at
 * @property int $version
 * @property-read Customer|null $customer
 */
class User extends Authenticatable
{
    use EnforcesOptimisticLock;
    use HasApiTokens;

    /** @use HasFactory<UserFactory> */
    use HasFactory;

    use Notifiable;

    protected $fillable = [
        'role',
        'username',
        'name',
        'email',
        'phone',
        'phone_verified_at',
        'password',
        'version',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'role' => UserRole::class,
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'version' => 'integer',
        ];
    }

    public function customer(): HasOne
    {
        return $this->hasOne(Customer::class);
    }

    /** @return HasMany<BusinessMembership, $this> */
    public function businessMemberships(): HasMany
    {
        return $this->hasMany(BusinessMembership::class);
    }

    /**
     * Resolve a permission only through an active, explicit business membership.
     * Legacy "admin" role is intentionally not promoted to Owner or any new staff
     * role; existing route compatibility remains unchanged until reviewed mapping.
     */
    public function hasBusinessPermission(int $businessId, string $permissionKey): bool
    {
        if (! $this->isAdmin() || $businessId < 1 || trim($permissionKey) === '') {
            return false;
        }

        return $this->businessMemberships()
            ->where('business_id', $businessId)
            ->where('status', 'active')
            ->whereNotNull('activated_at')
            ->whereNull('suspended_at')
            ->whereHas('business', static fn ($query) => $query->where('status', 'active'))
            ->whereHas('roles.permissions', static fn ($query) => $query->where('permissions.key', $permissionKey))
            ->exists();
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    public function isCustomer(): bool
    {
        return $this->role === UserRole::Customer;
    }
}
