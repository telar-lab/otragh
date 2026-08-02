<?php

namespace App\Policies;

use App\Models\MenuItem;
use App\Models\User;

class MenuItemPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, MenuItem $item): bool
    {
        return $item->archived_at === null || ($user?->isAdmin() ?? false);
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, MenuItem $item): bool
    {
        return $user->isAdmin() && $item->archived_at === null;
    }

    public function delete(User $user, MenuItem $item): bool
    {
        return $user->isAdmin() && $item->archived_at === null;
    }
}
