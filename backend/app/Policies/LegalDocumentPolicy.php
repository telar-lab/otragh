<?php

namespace App\Policies;

use App\Models\LegalDocument;
use App\Models\User;

class LegalDocumentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, LegalDocument $document): bool
    {
        return $user->isAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, LegalDocument $document): bool
    {
        return $user->isAdmin() && $document->status->value === 'draft';
    }

    public function publish(User $user, LegalDocument $document): bool
    {
        return $user->isAdmin() && $document->status->value === 'draft';
    }
}
