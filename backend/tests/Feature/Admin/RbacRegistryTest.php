<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\Permission;
use App\Models\StaffRole;
use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RbacRegistryTest extends TestCase
{
    use RefreshDatabase;

    public function test_registry_seeds_canonical_roles_and_permission_keys_without_assigning_any_user(): void
    {
        $this->seed(RbacSeeder::class);

        $this->assertDatabaseHas('staff_roles', ['key' => 'owner']);
        $this->assertDatabaseHas('staff_roles', ['key' => 'accountant']);
        $this->assertDatabaseHas('staff_roles', ['key' => 'cashier']);
        $this->assertDatabaseHas('permissions', ['key' => 'receipts.reverse']);
        $this->assertDatabaseHas('permissions', ['key' => 'refunds.approve']);
        $this->assertDatabaseHas('permissions', ['key' => 'marketing.campaigns.send']);

        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $this->assertDatabaseCount('business_memberships', 0);
        $this->assertFalse($admin->hasBusinessPermission(1, 'users.manage'));
    }

    public function test_system_role_permissions_are_reconciled_to_the_canonical_matrix(): void
    {
        $this->seed(RbacSeeder::class);

        $cashier = StaffRole::query()->where('key', 'cashier')->firstOrFail();
        $sensitive = Permission::query()->where('key', 'refunds.approve')->firstOrFail();
        $cashier->permissions()->attach($sensitive->id);

        $this->seed(RbacSeeder::class);

        $this->assertFalse($cashier->fresh()->permissions()->whereKey($sensitive->id)->exists());
    }

    public function test_permission_requires_active_explicit_business_membership_and_role_assignment(): void
    {
        $this->seed(RbacSeeder::class);

        $business = Business::query()->create([
            'name' => 'Synthetic RBAC Test',
            'code' => 'rbac-test',
            'status' => 'active',
        ]);
        $cashier = User::factory()->create(['role' => UserRole::Admin]);

        // Legacy Admin role is not implicitly promoted to Owner or Cashier.
        $this->assertFalse($cashier->hasBusinessPermission($business->id, 'pos.sell'));

        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $cashier->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);
        $membership->roles()->attach(StaffRole::query()->where('key', 'cashier')->value('id'));

        $this->assertTrue($cashier->fresh()->hasBusinessPermission($business->id, 'pos.sell'));
        $this->assertTrue($membership->fresh()->hasPermission('pos.sell'));
        $this->assertFalse($cashier->fresh()->hasBusinessPermission($business->id, 'refunds.approve'));
        $this->assertFalse($cashier->fresh()->hasBusinessPermission($business->id, 'permissions.grant'));

        $otherBusiness = Business::query()->create([
            'name' => 'Other Synthetic Business',
            'code' => 'rbac-other',
            'status' => 'active',
        ]);
        $this->assertFalse($cashier->fresh()->hasBusinessPermission($otherBusiness->id, 'pos.sell'));

        $membership->update(['activated_at' => null]);
        $this->assertFalse($cashier->fresh()->hasBusinessPermission($business->id, 'pos.sell'));
        $this->assertFalse($membership->fresh()->hasPermission('pos.sell'));

        $membership->update(['activated_at' => now('UTC'), 'status' => 'suspended', 'suspended_at' => now('UTC')]);
        $this->assertFalse($cashier->fresh()->hasBusinessPermission($business->id, 'pos.sell'));
        $this->assertFalse($membership->fresh()->hasPermission('pos.sell'));
    }

    public function test_customer_account_cannot_use_staff_membership_permissions(): void
    {
        $this->seed(RbacSeeder::class);

        $business = Business::query()->create([
            'name' => 'Customer Isolation Test',
            'code' => 'rbac-customer',
            'status' => 'active',
        ]);
        $customer = User::factory()->create(['role' => UserRole::Customer]);
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $customer->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);
        $membership->roles()->attach(StaffRole::query()->where('key', 'owner')->value('id'));

        $this->assertFalse($customer->fresh()->hasBusinessPermission($business->id, 'users.manage'));
        $this->assertFalse($membership->fresh()->hasPermission('users.manage'));
    }

    public function test_permission_resolution_fails_closed_for_unknown_keys_and_inactive_business(): void
    {
        $this->seed(RbacSeeder::class);

        $business = Business::query()->create([
            'name' => 'Inactive RBAC Test',
            'code' => 'rbac-inactive',
            'status' => 'suspended',
        ]);
        $user = User::factory()->create(['role' => UserRole::Admin]);
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $user->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);
        $membership->roles()->attach(StaffRole::query()->where('key', 'owner')->value('id'));

        $this->assertFalse($user->fresh()->hasBusinessPermission($business->id, 'users.manage'));
        $this->assertFalse($user->fresh()->hasBusinessPermission($business->id, 'unknown.permission'));
        $this->assertFalse($user->fresh()->hasBusinessPermission(0, 'users.manage'));
    }
}
