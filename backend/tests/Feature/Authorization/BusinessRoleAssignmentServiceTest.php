<?php

namespace Tests\Feature\Authorization;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\BusinessRoleAudit;
use App\Models\Permission;
use App\Models\StaffRole;
use App\Models\User;
use App\Services\Authorization\BusinessRoleAssignmentService;
use Database\Seeders\RbacSeeder;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use LogicException;
use Tests\TestCase;

class BusinessRoleAssignmentServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_grant_a_role_to_another_active_admin_and_audit_it(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]));
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();

        $changed = app(BusinessRoleAssignmentService::class)->grantRole($target, $cashier, $owner, 'Initial cashier assignment');

        $this->assertTrue($changed);
        $this->assertTrue($target->fresh()->roles()->whereKey($cashier->id)->exists());
        $this->assertDatabaseHas('business_role_audits', [
            'business_id' => $business->id,
            'business_membership_id' => $target->id,
            'target_user_id' => $target->user_id,
            'actor_user_id' => $owner->id,
            'staff_role_id' => $cashier->id,
            'action' => 'grant',
            'reason' => 'Initial cashier assignment',
        ]);
    }

    public function test_duplicate_role_grant_is_idempotent_and_does_not_duplicate_audit(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]));
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();
        $service = app(BusinessRoleAssignmentService::class);

        $this->assertTrue($service->grantRole($target, $cashier, $owner, 'Grant cashier'));
        $this->assertFalse($service->grantRole($target, $cashier, $owner, 'Duplicate grant'));
        $this->assertSame(1, BusinessRoleAudit::query()->where('action', 'grant')->count());
    }

    public function test_actor_without_roles_assign_permission_cannot_grant_a_role(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-role-service-denied');
        $actor = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($business, $actor, 'cashier');
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]));
        $manager = StaffRole::query()->where('key', 'manager')->firstOrFail();

        $this->expectException(AuthorizationException::class);

        app(BusinessRoleAssignmentService::class)->grantRole($target, $manager, $actor, 'Unauthorized role grant');
    }

    public function test_self_role_assignment_is_rejected(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $membership = BusinessMembership::query()->where('business_id', $business->id)->where('user_id', $owner->id)->firstOrFail();
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();

        $this->expectException(AuthorizationException::class);

        app(BusinessRoleAssignmentService::class)->grantRole($membership, $cashier, $owner, 'Self assignment attempt');
    }

    public function test_customer_account_cannot_receive_a_staff_role(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Customer]));
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();

        $this->expectException(ValidationException::class);

        app(BusinessRoleAssignmentService::class)->grantRole($target, $cashier, $owner, 'Customer must not receive staff role');
    }

    public function test_owner_can_revoke_another_members_role_and_audit_it(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]), 'cashier');
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();

        $changed = app(BusinessRoleAssignmentService::class)->revokeRole($target, $cashier, $owner, 'Cashier role removed');

        $this->assertTrue($changed);
        $this->assertFalse($target->fresh()->roles()->whereKey($cashier->id)->exists());
        $this->assertDatabaseHas('business_role_audits', [
            'business_id' => $business->id,
            'business_membership_id' => $target->id,
            'actor_user_id' => $owner->id,
            'staff_role_id' => $cashier->id,
            'action' => 'revoke',
            'reason' => 'Cashier role removed',
        ]);
    }

    public function test_last_active_owner_cannot_be_revoked_even_if_actor_has_explicit_assignment_permission(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-last-owner');
        $actor = User::factory()->create(['role' => UserRole::Admin]);
        $actorMembership = $this->membership($business, $actor, 'manager');
        $rolesAssign = Permission::query()->where('key', 'roles.assign')->firstOrFail();
        $actorMembership->roles()->firstOrFail()->permissions()->attach($rolesAssign->id);

        $lastOwner = User::factory()->create(['role' => UserRole::Admin]);
        $target = $this->membership($business, $lastOwner, 'owner');
        $owner = StaffRole::query()->where('key', 'owner')->firstOrFail();

        $this->expectException(ValidationException::class);

        app(BusinessRoleAssignmentService::class)->revokeRole($target, $owner, $actor, 'Attempt to remove final owner');
    }

    public function test_business_keeps_one_active_owner_after_sequential_owner_revocations(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-owner-retention');
        $actor = User::factory()->create(['role' => UserRole::Admin]);
        $actorMembership = $this->membership($business, $actor, 'manager');
        $rolesAssign = Permission::query()->where('key', 'roles.assign')->firstOrFail();
        $actorMembership->roles()->firstOrFail()->permissions()->attach($rolesAssign->id);

        $firstOwner = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]), 'owner');
        $secondOwner = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]), 'owner');
        $ownerRole = StaffRole::query()->where('key', 'owner')->firstOrFail();
        $service = app(BusinessRoleAssignmentService::class);

        $this->assertTrue($service->revokeRole($firstOwner, $ownerRole, $actor, 'Remove first owner'));

        try {
            $service->revokeRole($secondOwner, $ownerRole, $actor, 'Attempt to remove final owner');
            $this->fail('The last active Owner must not be revoked.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('role', $exception->errors());
        }

        $this->assertSame(
            1,
            BusinessMembership::query()
                ->where('business_id', $business->id)
                ->where('status', 'active')
                ->whereNotNull('activated_at')
                ->whereNull('suspended_at')
                ->whereHas('roles', static fn ($query) => $query->where('staff_roles.key', 'owner'))
                ->count(),
        );
    }

    public function test_role_audit_records_cannot_be_updated_or_deleted(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]));
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();

        app(BusinessRoleAssignmentService::class)->grantRole($target, $cashier, $owner, 'Immutable audit test');
        $audit = BusinessRoleAudit::query()->firstOrFail();

        try {
            $audit->update(['reason' => 'tampered']);
            $this->fail('Audit updates must throw.');
        } catch (LogicException $exception) {
            $this->assertSame('Business role audit records are immutable.', $exception->getMessage());
        }

        try {
            $audit->delete();
            $this->fail('Audit deletion must throw.');
        } catch (LogicException $exception) {
            $this->assertSame('Business role audit records are immutable.', $exception->getMessage());
        }

        $this->assertDatabaseHas('business_role_audits', [
            'id' => $audit->id,
            'reason' => 'Immutable audit test',
        ]);
    }

    public function test_role_change_requires_a_reason(): void
    {
        $this->seed(RbacSeeder::class);
        [$business, $owner] = $this->businessAndOwner();
        $target = $this->membership($business, User::factory()->create(['role' => UserRole::Admin]));
        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();

        $this->expectException(ValidationException::class);

        app(BusinessRoleAssignmentService::class)->grantRole($target, $cashier, $owner, '  ');
    }

    private function businessAndOwner(): array
    {
        $business = $this->business('rbac-role-service-'.bin2hex(random_bytes(3)));
        $owner = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($business, $owner, 'owner');

        return [$business, $owner];
    }

    private function business(string $code): Business
    {
        return Business::query()->create([
            'name' => 'Synthetic role service test',
            'code' => $code,
            'status' => 'active',
        ]);
    }

    private function membership(Business $business, User $user, ?string $roleKey = null): BusinessMembership
    {
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $user->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);

        if ($roleKey !== null) {
            $membership->roles()->attach(StaffRole::query()->where('key', $roleKey)->value('id'));
        }

        return $membership;
    }
}
