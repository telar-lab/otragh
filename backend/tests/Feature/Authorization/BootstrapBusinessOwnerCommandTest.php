<?php

namespace Tests\Feature\Authorization;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\BusinessRoleAudit;
use App\Models\StaffRole;
use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BootstrapBusinessOwnerCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_command_is_dry_run_by_default_and_does_not_create_business_or_membership(): void
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->artisan('otragh:bootstrap-owner', [
            'userId' => $admin->id,
            'businessCode' => 'otragh-dry-run',
            'businessName' => 'Otragh Dry Run',
        ])
            ->expectsOutputToContain('DRY RUN')
            ->expectsOutputToContain('no database changes')
            ->assertExitCode(0);

        $this->assertDatabaseMissing('businesses', ['code' => 'otragh-dry-run']);
        $this->assertDatabaseCount('business_memberships', 0);
        $this->assertDatabaseCount('business_role_audits', 0);
    }

    public function test_confirmed_bootstrap_creates_business_active_owner_membership_and_audit(): void
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->artisan('otragh:bootstrap-owner', [
            'userId' => $admin->id,
            'businessCode' => 'otragh-initial',
            'businessName' => 'Morgh-e Beriyani Otragh',
            '--confirm' => true,
            '--reason' => 'Explicit initial owner bootstrap approved by operator',
        ])->assertExitCode(0);

        $business = Business::query()->where('code', 'otragh-initial')->firstOrFail();
        $membership = BusinessMembership::query()->where('business_id', $business->id)->where('user_id', $admin->id)->firstOrFail();
        $owner = StaffRole::query()->where('key', 'owner')->firstOrFail();

        $this->assertSame('active', $membership->status);
        $this->assertNotNull($membership->activated_at);
        $this->assertTrue($membership->roles()->whereKey($owner->id)->exists());
        $this->assertDatabaseHas('business_role_audits', [
            'business_id' => $business->id,
            'business_membership_id' => $membership->id,
            'target_user_id' => $admin->id,
            'actor_user_id' => null,
            'staff_role_id' => $owner->id,
            'action' => 'bootstrap_owner',
            'reason' => 'Explicit initial owner bootstrap approved by operator',
        ]);
    }

    public function test_bootstrap_refuses_non_admin_accounts(): void
    {
        $this->seed(RbacSeeder::class);
        $customer = User::factory()->create(['role' => UserRole::Customer]);

        $this->artisan('otragh:bootstrap-owner', [
            'userId' => $customer->id,
            'businessCode' => 'otragh-customer',
            'businessName' => 'Otragh Customer',
            '--confirm' => true,
            '--reason' => 'Should be rejected',
        ])->assertExitCode(1);

        $this->assertDatabaseMissing('businesses', ['code' => 'otragh-customer']);
    }

    public function test_bootstrap_refuses_to_elevate_an_existing_non_owner_membership(): void
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $business = Business::query()->create([
            'name' => 'Existing business',
            'code' => 'otragh-existing',
            'status' => 'active',
        ]);
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $admin->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);
        $membership->roles()->attach(StaffRole::query()->where('key', 'cashier')->value('id'));

        $this->artisan('otragh:bootstrap-owner', [
            'userId' => $admin->id,
            'businessCode' => $business->code,
            'businessName' => $business->name,
            '--confirm' => true,
            '--reason' => 'Must not elevate existing cashier',
        ])->assertExitCode(1);

        $this->assertFalse($membership->fresh()->roles()->where('staff_roles.key', 'owner')->exists());
        $this->assertDatabaseCount('business_role_audits', 0);
    }

    public function test_bootstrap_requires_an_audit_reason_when_confirmed(): void
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->artisan('otragh:bootstrap-owner', [
            'userId' => $admin->id,
            'businessCode' => 'otragh-no-reason',
            'businessName' => 'Otragh No Reason',
            '--confirm' => true,
        ])->assertExitCode(1);

        $this->assertDatabaseMissing('businesses', ['code' => 'otragh-no-reason']);
    }
}
