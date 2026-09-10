<?php

namespace Tests\Feature\Console;

use App\Enums\UserRole;
use App\Models\Customer;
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

        $this->artisan('otragh:reset-operational-data', ['--force' => true])
            ->assertSuccessful();

        $this->assertSame(0, Customer::query()->count());
        $this->assertSame(0, User::query()->where('role', UserRole::Customer->value)->count());
        $this->assertTrue(User::query()->whereKey($admin->id)->exists());
    }
}
