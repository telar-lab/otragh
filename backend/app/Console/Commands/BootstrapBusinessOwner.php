<?php

namespace App\Console\Commands;

use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\BusinessRoleAudit;
use App\Models\StaffRole;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

final class BootstrapBusinessOwner extends Command
{
    protected $signature = 'otragh:bootstrap-owner
        {userId : Existing Admin user ID}
        {businessCode : Stable lowercase business code}
        {businessName : Business display name}
        {--confirm : Apply the bootstrap; without this option the command is a dry run}
        {--reason= : Required audit reason when --confirm is supplied}';

    protected $description = 'Safely bootstrap one explicitly selected existing Admin as the initial business Owner.';

    public function handle(): int
    {
        $userId = filter_var($this->argument('userId'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $businessCode = trim((string) $this->argument('businessCode'));
        $businessName = trim((string) $this->argument('businessName'));

        if ($userId === false || ! preg_match('/^[a-z0-9][a-z0-9_-]{1,63}$/', $businessCode)) {
            $this->error('A valid positive user ID and lowercase business code are required.');

            return self::FAILURE;
        }

        if ($businessName === '' || mb_strlen($businessName) > 160) {
            $this->error('Business name must contain between 1 and 160 characters.');

            return self::FAILURE;
        }

        $user = User::query()->find($userId);
        if ($user === null || ! $user->isAdmin()) {
            $this->error('The selected user must exist and already have the Admin account role.');

            return self::FAILURE;
        }

        $ownerRole = StaffRole::query()->where('key', 'owner')->first();
        if ($ownerRole === null) {
            $this->error('The RBAC registry is not seeded. Run the RbacSeeder before bootstrapping an Owner.');

            return self::FAILURE;
        }

        $business = Business::query()->where('code', $businessCode)->first();
        if ($business !== null && $business->status !== 'active') {
            $this->error('The existing business is not active; refusing to bootstrap an Owner into it.');

            return self::FAILURE;
        }

        $membership = $business === null
            ? null
            : BusinessMembership::query()->with('roles')->where('business_id', $business->id)->where('user_id', $user->id)->first();

        if ($membership !== null && ($membership->suspended_at !== null || ! in_array($membership->status, ['invited', 'active'], true))) {
            $this->error('The existing membership is suspended; restore it through the audited membership workflow first.');

            return self::FAILURE;
        }

        $existingRoleKeys = $membership?->roles->pluck('key')->all() ?? [];
        if (in_array('owner', $existingRoleKeys, true)) {
            $this->info('The selected Admin already has the Owner role for this business. No changes are needed.');

            return self::SUCCESS;
        }

        if ($existingRoleKeys !== []) {
            $this->error('The existing membership already has another role. Refusing to silently elevate or replace it.');

            return self::FAILURE;
        }

        if (! $this->option('confirm')) {
            $this->warn('DRY RUN — no database changes were made.');
            $this->line('Business: '.($business !== null ? $business->code : $businessCode).' / '.($business !== null ? $business->name : $businessName));
            $this->line('Target Admin user ID: '.$user->id);
            $this->line('Action: create or activate membership and assign the initial Owner role.');
            $this->line('Re-run with --confirm --reason="..." to apply and record an audit entry.');

            return self::SUCCESS;
        }

        $reason = trim((string) $this->option('reason'));
        if ($reason === '' || mb_strlen($reason) > 1000) {
            $this->error('A non-empty --reason between 1 and 1000 characters is required with --confirm.');

            return self::FAILURE;
        }

        DB::transaction(function () use ($businessCode, $businessName, $user, $ownerRole, $reason): void {
            $business = Business::query()->firstOrCreate(
                ['code' => $businessCode],
                ['name' => $businessName, 'status' => 'active'],
            );

            if ($business->status !== 'active') {
                throw new \RuntimeException('The business is not active.');
            }

            $membership = BusinessMembership::query()->firstOrNew([
                'business_id' => $business->id,
                'user_id' => $user->id,
            ]);

            if ($membership->exists && ($membership->suspended_at !== null || ! in_array($membership->status, ['invited', 'active'], true))) {
                throw new \RuntimeException('The existing membership is suspended.');
            }

            if ($membership->exists && $membership->roles()->exists()) {
                throw new \RuntimeException('The existing membership already has a role; refusing implicit elevation.');
            }

            $membership->status = 'active';
            $membership->activated_at ??= now('UTC');
            $membership->suspended_at = null;
            $membership->save();
            $membership->roles()->syncWithoutDetaching([$ownerRole->id]);

            BusinessRoleAudit::query()->create([
                'business_id' => $business->id,
                'business_membership_id' => $membership->id,
                'target_user_id' => $user->id,
                'staff_role_id' => $ownerRole->id,
                'actor_user_id' => null,
                'action' => 'bootstrap_owner',
                'business_code_snapshot' => $business->code,
                'role_key_snapshot' => $ownerRole->key,
                'reason' => $reason,
                'metadata' => [
                    'source' => 'artisan',
                    'confirmation_required' => true,
                ],
            ]);
        });

        $this->info('Initial Owner membership bootstrapped and audit record created.');

        return self::SUCCESS;
    }
}
