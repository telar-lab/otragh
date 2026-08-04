<?php

namespace App\Policies;

use App\Models\SmsCampaign;
use App\Models\User;

class SmsCampaignPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, SmsCampaign $campaign): bool
    {
        return $user->isAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function cancel(User $user, SmsCampaign $campaign): bool
    {
        return $user->isAdmin();
    }
}
