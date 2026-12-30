<?php

namespace Database\Seeders;

use App\Authorization\AdminPermission;
use App\Authorization\AdminRole;
use App\Authorization\AdminRolePermissionMatrix;
use App\Models\Permission;
use App\Models\StaffRole;
use Illuminate\Database\Seeder;

class RbacSeeder extends Seeder
{
    private const ROLE_NAMES = [
        'owner' => 'مالک کسب‌وکار',
        'manager' => 'مدیر',
        'accountant' => 'حسابدار',
        'cashier' => 'صندوق‌دار',
        'customer_service' => 'پشتیبانی مشتری',
        'inventory_purchasing' => 'انبار و خرید',
        'marketing' => 'بازاریابی',
        'auditor_viewer' => 'ممیز / مشاهده‌گر',
    ];

    /**
     * Seed the typed ADR-021 catalog and default role matrix.
     * This creates no business, membership or user-role assignment.
     */
    public function run(): void
    {
        $permissionIds = [];

        foreach (AdminPermission::cases() as $permission) {
            $key = $permission->value;
            $group = explode('.', $key, 2)[0];
            $description = ucfirst(str_replace(['.', '_'], ' ', $key));
            $record = Permission::query()->updateOrCreate(
                ['key' => $key],
                ['group' => $group, 'description' => $description],
            );
            $permissionIds[$key] = $record->id;
        }

        foreach (AdminRole::cases() as $roleEnum) {
            $role = StaffRole::query()->updateOrCreate(
                ['key' => $roleEnum->value],
                [
                    'name' => self::ROLE_NAMES[$roleEnum->value],
                    'description' => 'System role defined by ADR-021.',
                    'is_system' => true,
                ],
            );

            $ids = [];
            foreach (AdminRolePermissionMatrix::permissionsFor($roleEnum) as $permission) {
                if (isset($permissionIds[$permission->value])) {
                    $ids[] = $permissionIds[$permission->value];
                }
            }

            $role->permissions()->syncWithoutDetaching($ids);
        }
    }
}
