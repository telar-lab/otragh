<?php

namespace Tests\Feature\Authorization;

use App\Authorization\AdminRole;
use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\Permission;
use App\Models\StaffRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class BusinessMembershipPermissionTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function active_membership_in_active_business_with_explicit_role_grant_has_permission(): void
    {
        [$membership] = $this->membershipWithPermission();

        $this->assertTrue($membership->hasPermission('orders.view'));
    }

    #[Test]
    public function user_permission_resolution_matches_membership_suspension_state(): void
    {
        [$membership, , $user] = $this->membershipWithPermission();

        $this->assertTrue($user->hasBusinessPermission($membership->business_id, 'orders.view'));

        $membership->forceFill(['suspended_at' => now()])->save();

        $this->assertFalse($user->fresh()->hasBusinessPermission($membership->business_id, 'orders.view'));
    }

    #[Test]
    public function suspended_at_timestamp_denies_permission_even_if_status_was_not_updated(): void
    {
        [$membership] = $this->membershipWithPermission();
        $membership->forceFill(['suspended_at' => now()])->save();

        $this->assertFalse($membership->fresh()->hasPermission('orders.view'));
    }

    #[Test]
    public function suspended_membership_and_inactive_business_deny_permission(): void
    {
        [$membership, $business] = $this->membershipWithPermission();

        $membership->forceFill(['status' => 'suspended'])->save();
        $this->assertFalse($membership->fresh()->hasPermission('orders.view'));

        $membership->forceFill(['status' => 'active', 'suspended_at' => null])->save();
        $business->forceFill(['status' => 'inactive'])->save();

        $this->assertFalse($membership->fresh()->hasPermission('orders.view'));
    }

    /**
     * @return array{BusinessMembership, Business, User}
     */
    private function membershipWithPermission(): array
    {
        $user = User::factory()->create(['role' => UserRole::Admin]);
        $business = Business::query()->create([
            'name' => 'Authorization Test Business',
            'code' => 'auth-test-'.bin2hex(random_bytes(5)),
            'status' => 'active',
        ]);
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $user->id,
            'status' => 'active',
            'activated_at' => now(),
        ]);
        $role = StaffRole::query()->create([
            'key' => AdminRole::Manager->value,
            'name' => 'Authorization Test Manager Role',
            'description' => 'Known role for explicit permission tests',
            'is_system' => true,
        ]);
        $permission = Permission::query()->create([
            'key' => 'orders.view',
            'group' => 'orders',
            'description' => 'View orders',
        ]);
        $role->permissions()->attach($permission->id);
        $membership->roles()->attach($role->id);

        return [$membership, $business, $user];
    }
}
