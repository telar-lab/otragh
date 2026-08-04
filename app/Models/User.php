<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Support\EnforcesOptimisticLock;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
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

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    public function isCustomer(): bool
    {
        return $this->role === UserRole::Customer;
    }
}
