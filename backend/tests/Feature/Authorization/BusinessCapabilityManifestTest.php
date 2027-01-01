<?php

namespace Tests\Feature\Authorization;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\Permission;
use App\Models\StaffRole;
use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Tests\TestCase;

class BusinessCapabilityManifestTest extends TestCase
{
    use DatabaseMigrations;

    public function test_manifest_returns_only_the_selected_active_business_membership_capabilities(): void
    {
        $this->seed(RbacSeeder::class);
        $firstBusiness = $this->business('capability-manifest-a');
        $secondBusiness = $this->business('capability-manifest-b');
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($admin, $firstBusiness, 'manager');
        $this->membership($admin, $secondBusiness, 'marketing');

        $firstResponse = $this->actingAs($admin)
            ->withHeader('X-Business-Id', (string) $firstBusiness->id)
            ->getJson('/api/v1/admin/capabilities');
        $firstResponse->assertOk()
            ->assertJsonPath('data.version', 1)
            ->assertJsonPath('data.business_id', $firstBusiness->id)
            ->assertJsonPath('data.roles', ['manager']);
        $this->assertContains('customers.support.view', $firstResponse->json('data.permissions'));
        $this->assertNotContains('marketing.campaigns.send', $firstResponse->json('data.permissions'));

        $secondResponse = $this->actingAs($admin)
            ->withHeader('X-Business-Id', (string) $secondBusiness->id)
            ->getJson('/api/v1/admin/capabilities');
        $secondResponse->assertOk()
            ->assertJsonPath('data.business_id', $secondBusiness->id)
            ->assertJsonPath('data.roles', ['marketing']);
        $this->assertContains('marketing.campaigns.send', $secondResponse->json('data.permissions'));
        $this->assertNotContains('customers.support.view', $secondResponse->json('data.permissions'));
    }

    public function test_manifest_fails_closed_for_missing_invalid_or_inactive_business_context(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('capability-manifest-context');
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $suspended = User::factory()->create(['role' => UserRole::Admin]);
        $unactivated = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($admin, $business, 'manager');
        $suspendedMembership = $this->membership($suspended, $business, 'manager');
        $suspendedMembership->update(['status' => 'suspended', 'suspended_at' => now('UTC')]);
        $unactivatedMembership = $this->membership($unactivated, $business, 'manager');
        $unactivatedMembership->update(['activated_at' => null]);

        $this->actingAs($admin)
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');

        $this->actingAs($admin)
            ->withHeader('X-Business-Id', '1.5')
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');

        $this->actingAs($suspended)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden();

        $this->actingAs($unactivated)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden();

        $inactiveBusiness = $this->business('capability-manifest-inactive', 'suspended');
        $inactiveAdmin = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($inactiveAdmin, $inactiveBusiness, 'manager');

        $this->actingAs($inactiveAdmin)
            ->withHeader('X-Business-Id', (string) $inactiveBusiness->id)
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden();
    }

    public function test_customer_and_admin_without_membership_cannot_read_staff_capabilities(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('capability-manifest-no-membership');
        $customer = User::factory()->create(['role' => UserRole::Customer]);
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($customer, $business, 'owner');

        $this->actingAs($customer)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden();

        $this->actingAs($admin)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/capabilities')
            ->assertForbidden();
    }

    public function test_unknown_role_keys_cannot_contribute_permissions_to_the_manifest_or_authorization(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('capability-manifest-unknown-role');
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $membership = $this->membership($admin, $business, 'manager');
        $unknownRole = StaffRole::query()->create([
            'key' => 'unknown_future_role',
            'name' => 'Unknown future role',
            'description' => 'Synthetic unknown role for default-deny test.',
            'is_system' => false,
        ]);
        $permission = Permission::query()->where('key', 'settings.security.manage')->firstOrFail();
        $unknownRole->permissions()->attach($permission->id);
        $membership->roles()->attach($unknownRole->id);

        $this->assertFalse($membership->fresh()->hasPermission('settings.security.manage'));
        $this->assertFalse($membership->fresh()->hasPermission('unknown.permission'));

        $response = $this->actingAs($admin)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/capabilities');
        $response->assertOk()->assertJsonPath('data.roles', ['manager']);
        $this->assertNotContains('settings.security.manage', $response->json('data.permissions'));
    }

    private function business(string $code, string $status = 'active'): Business
    {
        return Business::query()->create([
            'name' => 'Synthetic capability manifest business',
            'code' => $code,
            'status' => $status,
        ]);
    }

    private function membership(User $user, Business $business, string $roleKey): BusinessMembership
    {
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $user->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);
        $membership->roles()->attach(StaffRole::query()->where('key', $roleKey)->value('id'));

        return $membership;
    }
}
