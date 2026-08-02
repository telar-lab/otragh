<?php

namespace App\Policies;

use App\Models\DailyInventory;
use App\Models\User;

class DailyInventoryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, ?DailyInventory $inventory = null): bool
    {
        return $user->isAdmin();
    }

    public function adjust(User $user): bool
    {
        return $user->isAdmin();
    }
}
