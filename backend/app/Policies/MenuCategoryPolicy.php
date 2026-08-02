<?php

namespace App\Policies;

use App\Models\MenuCategory;
use App\Models\User;

class MenuCategoryPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, MenuCategory $category): bool
    {
        return $category->archived_at === null || ($user?->isAdmin() ?? false);
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, MenuCategory $category): bool
    {
        return $user->isAdmin() && $category->archived_at === null;
    }

    public function delete(User $user, MenuCategory $category): bool
    {
        return $user->isAdmin() && $category->archived_at === null;
    }
}
