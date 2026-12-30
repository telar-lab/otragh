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
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Process\Process;
use Tests\TestCase;

#[Group('mysql')]
class MySqlBusinessRoleAssignmentConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    public function test_parallel_owner_revocations_cannot_remove_all_active_owners(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This concurrency test must run against MySQL/InnoDB.');
        $this->seed(RbacSeeder::class);

        $business = Business::query()->create([
            'name' => 'Synthetic concurrent Owner test',
            'code' => 'rbac-owner-race-'.bin2hex(random_bytes(3)),
            'status' => 'active',
        ]);

        $actor = User::factory()->admin()->create();
        $actorMembership = $this->membership($business, $actor, 'manager');
        $rolesAssign = Permission::query()->where('key', 'roles.assign')->firstOrFail();
        $actorMembership->roles()->firstOrFail()->permissions()->attach($rolesAssign->id);

        $firstOwner = $this->membership($business, User::factory()->admin()->create(), 'owner');
        $secondOwner = $this->membership($business, User::factory()->admin()->create(), 'owner');
        $ownerRole = StaffRole::query()->where('key', 'owner')->firstOrFail();

        $barrier = tempnam(sys_get_temp_dir(), 'otragh-owner-barrier-');
        $readyOne = tempnam(sys_get_temp_dir(), 'otragh-owner-ready-');
        $readyTwo = tempnam(sys_get_temp_dir(), 'otragh-owner-ready-');
        if ($barrier === false || $readyOne === false || $readyTwo === false) {
            $this->fail('Could not create temporary Owner concurrency coordination files.');
        }
        unlink($barrier);
        unlink($readyOne);
        unlink($readyTwo);

        $worker = base_path('tests/Support/business_role_revoke_worker.php');
        $processes = [
            new Process([PHP_BINARY, $worker, (string) $firstOwner->id, (string) $actor->id, (string) $ownerRole->id, $readyOne, $barrier], base_path()),
            new Process([PHP_BINARY, $worker, (string) $secondOwner->id, (string) $actor->id, (string) $ownerRole->id, $readyTwo, $barrier], base_path()),
        ];

        try {
            foreach ($processes as $process) {
                $process->setTimeout(30);
                $process->start();
            }

            $deadline = microtime(true) + 15;
            while (! is_file($readyOne) || ! is_file($readyTwo)) {
                foreach ($processes as $process) {
                    if (! $process->isRunning() && ! $process->isSuccessful()) {
                        $this->fail('An Owner worker exited before reaching the barrier: '.$process->getErrorOutput());
                    }
                }
                if (microtime(true) >= $deadline) {
                    $this->fail('Owner workers did not reach the concurrency barrier.');
                }
                usleep(10000);
            }

            touch($barrier);
            foreach ($processes as $process) {
                $process->wait();
                $this->assertSame(0, $process->getExitCode(), $process->getErrorOutput());
            }

            $results = array_map(
                static fn (Process $process): array => json_decode($process->getOutput(), true, 512, JSON_THROW_ON_ERROR),
                $processes,
            );
            $statuses = array_column($results, 'status');
            sort($statuses);

            $this->assertSame(['blocked', 'revoked'], $statuses);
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
        } finally {
            foreach ($processes as $process) {
                if ($process->isRunning()) {
                    $process->stop(1);
                }
            }
            @unlink($barrier);
            @unlink($readyOne);
            @unlink($readyTwo);
        }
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
