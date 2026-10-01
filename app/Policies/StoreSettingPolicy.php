<?php

namespace App\Policies;

use App\Models\StoreSetting;
use App\Models\User;

class StoreSettingPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function viewAdmin(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, StoreSetting $settings): bool
    {
        return $user->isAdmin();
    }

    public function prelaunchReset(User $user): bool
    {
        return $user->isAdmin();
    }
}
