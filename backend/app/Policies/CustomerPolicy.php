<?php

namespace App\Policies;

use App\Models\Customer;
use App\Models\User;

class CustomerPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, Customer $customer): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isCustomer() && $user->customer?->id === $customer->id;
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, Customer $customer): bool
    {
        return $this->view($user, $customer);
    }

    /**
     * Admin-only management actions: archive/anonymize and merge.
     */
    public function manage(User $user, Customer $customer): bool
    {
        return $user->isAdmin();
    }
}
