<?php

namespace App\Policies;

use App\Models\Payment;
use App\Models\User;

class PaymentPolicy
{
    public function view(User $user, Payment $payment): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return $user->isCustomer()
            && $user->customer !== null
            && $payment->customer_id === $user->customer->id;
    }
}
