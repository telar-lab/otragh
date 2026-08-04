<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isCustomer() || $user->isAdmin();
    }

    public function view(User $user, Order $order): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isCustomer()
            && $user->customer !== null
            && $order->customer_id === $user->customer->id;
    }

    public function create(User $user): bool
    {
        return ($user->isCustomer() && $user->customer !== null) || $user->isAdmin();
    }

    public function cancel(User $user, Order $order): bool
    {
        return $this->view($user, $order);
    }

    public function feedback(User $user, Order $order): bool
    {
        return $user->isCustomer()
            && $user->customer !== null
            && $order->customer_id === $user->customer->id;
    }

    public function manage(User $user, Order $order): bool
    {
        return $user->isAdmin();
    }
}
