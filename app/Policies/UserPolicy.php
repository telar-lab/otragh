<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAdminResources(User $user): bool
    {
        return $user->isAdmin();
    }

    public function viewCustomerResources(User $user): bool
    {
        return $user->isCustomer();
    }
}
