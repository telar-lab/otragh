<?php

namespace App\Services\Authorization;

use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\BusinessRoleAudit;
use App\Models\StaffRole;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class BusinessRoleAssignmentService
{
    public function grantRole(
        BusinessMembership $membership,
        StaffRole $role,
        User $actor,
        string $reason,
    ): bool {
        $reason = $this->validatedReason($reason);

        return DB::transaction(function () use ($membership, $role, $actor, $reason): bool {
            $businessId = (int) $membership->business_id;
            $this->lockBusiness($businessId);
            $target = BusinessMembership::query()
                ->with(['business', 'user'])
                ->lockForUpdate()
                ->findOrFail($membership->id);
            if ((int) $target->business_id !== $businessId) {
                throw ValidationException::withMessages(['membership' => 'The membership business context changed.']);
            }
            $selectedRole = StaffRole::query()->findOrFail($role->id);

            $this->assertActorCanAssignRoles($actor, $target->business_id);
            $this->assertActiveStaffMembership($target);
            $this->assertNotSelfAssignment($target, $actor);
            $this->assertTargetIsAdmin($target);

            if ($target->roles()->whereKey($selectedRole->id)->exists()) {
                return false;
            }

            $target->roles()->attach($selectedRole->id);
            $this->recordAudit($target, $selectedRole, $actor, 'grant', $reason);

            return true;
        });
    }

    public function revokeRole(
        BusinessMembership $membership,
        StaffRole $role,
        User $actor,
        string $reason,
    ): bool {
        $reason = $this->validatedReason($reason);

        return DB::transaction(function () use ($membership, $role, $actor, $reason): bool {
            $businessId = (int) $membership->business_id;
            $this->lockBusiness($businessId);
            $target = BusinessMembership::query()
                ->with(['business', 'user'])
                ->lockForUpdate()
                ->findOrFail($membership->id);
            if ((int) $target->business_id !== $businessId) {
                throw ValidationException::withMessages(['membership' => 'The membership business context changed.']);
            }
            $selectedRole = StaffRole::query()->findOrFail($role->id);

            $this->assertActorCanAssignRoles($actor, $target->business_id);
            $this->assertNotSelfAssignment($target, $actor);

            if (! $target->roles()->whereKey($selectedRole->id)->exists()) {
                return false;
            }

            if ($selectedRole->key === 'owner' && $this->activeOwnerCount($target->business_id) <= 1) {
                throw ValidationException::withMessages([
                    'role' => 'The last active Owner role cannot be revoked.',
                ]);
            }

            $target->roles()->detach($selectedRole->id);
            $this->recordAudit($target, $selectedRole, $actor, 'revoke', $reason);

            return true;
        });
    }

    private function lockBusiness(int $businessId): void
    {
        Business::query()->whereKey($businessId)->lockForUpdate()->firstOrFail();
    }

    private function assertActorCanAssignRoles(User $actor, int $businessId): void
    {
        if (! $actor->hasBusinessPermission($businessId, 'roles.assign')) {
            throw new AuthorizationException('The actor cannot assign business roles.');
        }
    }

    private function assertActiveStaffMembership(BusinessMembership $membership): void
    {
        if (
            $membership->status !== 'active'
            || $membership->activated_at === null
            || $membership->suspended_at !== null
            || $membership->business?->status !== 'active'
        ) {
            throw ValidationException::withMessages([
                'membership' => 'Roles can only be granted to an active staff membership in an active business.',
            ]);
        }
    }

    private function assertTargetIsAdmin(BusinessMembership $membership): void
    {
        if (! $membership->user?->isAdmin()) {
            throw ValidationException::withMessages([
                'membership' => 'A staff role can only be assigned to an Admin account.',
            ]);
        }
    }

    private function assertNotSelfAssignment(BusinessMembership $membership, User $actor): void
    {
        if ((int) $membership->user_id === (int) $actor->id) {
            throw new AuthorizationException('Self role assignment or revocation is not allowed.');
        }
    }

    private function activeOwnerCount(int $businessId): int
    {
        return BusinessMembership::query()
            ->where('business_id', $businessId)
            ->where('status', 'active')
            ->whereNotNull('activated_at')
            ->whereNull('suspended_at')
            ->whereHas('business', static fn ($query) => $query->where('status', 'active'))
            ->whereHas('roles', static fn ($query) => $query->where('staff_roles.key', 'owner'))
            ->lockForUpdate()
            ->get(['business_memberships.id'])
            ->count();
    }

    private function recordAudit(
        BusinessMembership $membership,
        StaffRole $role,
        User $actor,
        string $action,
        string $reason,
    ): void {
        BusinessRoleAudit::query()->create([
            'business_id' => $membership->business_id,
            'business_membership_id' => $membership->id,
            'target_user_id' => $membership->user_id,
            'staff_role_id' => $role->id,
            'actor_user_id' => $actor->id,
            'action' => $action,
            'business_code_snapshot' => (string) $membership->business?->code,
            'role_key_snapshot' => $role->key,
            'reason' => $reason,
            'metadata' => [
                'actor_permission' => 'roles.assign',
            ],
        ]);
    }

    private function validatedReason(string $reason): string
    {
        $reason = trim($reason);

        if ($reason === '' || mb_strlen($reason) > 1000) {
            throw ValidationException::withMessages([
                'reason' => 'A role-change reason between 1 and 1000 characters is required.',
            ]);
        }

        return $reason;
    }
}
