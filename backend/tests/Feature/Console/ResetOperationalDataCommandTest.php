<?php

namespace Tests\Feature\Console;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\MenuItem;
use App\Models\User;
use Tests\ApiTestCase;

class ResetOperationalDataCommandTest extends ApiTestCase
{
    public function test_requires_dry_run_or_force(): void
    {
        $this->artisan('otragh:reset-operational-data')
            ->assertFailed();
    }

    public function test_dry_run_does_not_delete(): void
    {
        Customer::factory()->create();
        $this->artisan('otragh:reset-operational-data', ['--dry-run' => true])
            ->assertSuccessful();
        $this->assertSame(1, Customer::query()->count());
    }

    public function test_force_removes_customers_and_keeps_admins(): void
    {
        $admin = User::factory()->admin()->create();
        Customer::factory()->claimed()->create();
        MenuItem::factory()->create();
        Coupon::factory()->create();
        AuditLog::query()->create([
            'request_id' => 'test-login',
            'actor_user_id' => $admin->id,
            'action' => 'admin.login',
            'resource_type' => 'user',
            'resource_id' => (string) $admin->id,
            'created_at' => now('UTC'),
        ]);

        $this->artisan('otragh:reset-operational-data', ['--force' => true])
            ->assertSuccessful();

        $this->assertSame(0, Customer::query()->count());
        $this->assertSame(0, User::query()->where('role', UserRole::Customer->value)->count());
        $this->assertSame(0, MenuItem::query()->count());
        $this->assertSame(0, Coupon::query()->count());
        $this->assertTrue(User::query()->whereKey($admin->id)->exists());
        $this->assertDatabaseHas('audit_logs', ['action' => 'admin.login']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'admin.prelaunch_reset']);
    }
}
