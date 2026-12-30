<?php

namespace Tests\Unit\Authorization;

use App\Authorization\AdminPermission;
use App\Authorization\AdminRole;
use App\Authorization\AdminRolePermissionMatrix;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AdminRolePermissionMatrixTest extends TestCase
{
    #[Test]
    public function owner_has_every_registered_permission(): void
    {
        $this->assertEqualsCanonicalizing(
            AdminPermission::cases(),
            AdminRolePermissionMatrix::permissionsFor(AdminRole::Owner),
        );
    }

    #[Test]
    public function every_registered_permission_is_either_granted_to_a_non_owner_role_or_explicitly_owner_only(): void
    {
        $assignedToStaff = [];

        foreach (AdminRole::cases() as $role) {
            if ($role === AdminRole::Owner) {
                continue;
            }

            foreach (AdminRolePermissionMatrix::permissionsFor($role) as $permission) {
                $assignedToStaff[$permission->value] = true;
            }
        }

        $ownerOnly = array_map(
            static fn (AdminPermission $permission): string => $permission->value,
            AdminRolePermissionMatrix::ownerOnlyPermissions(),
        );

        $registered = array_map(
            static fn (AdminPermission $permission): string => $permission->value,
            AdminPermission::cases(),
        );

        $this->assertEqualsCanonicalizing(
            $registered,
            array_values(array_unique([...array_keys($assignedToStaff), ...$ownerOnly])),
        );
    }

    #[Test]
    public function owner_only_permissions_are_not_granted_to_any_staff_role(): void
    {
        foreach (AdminRole::cases() as $role) {
            if ($role === AdminRole::Owner) {
                continue;
            }

            foreach (AdminRolePermissionMatrix::ownerOnlyPermissions() as $permission) {
                $this->assertFalse(
                    AdminRolePermissionMatrix::allows($role, $permission),
                    $role->value.':'.$permission->value,
                );
            }
        }
    }

    #[Test]
    public function cashier_cannot_perform_high_risk_financial_or_security_actions(): void
    {
        foreach ([
            AdminPermission::ReceiptsReverse,
            AdminPermission::RefundsApprove,
            AdminPermission::RefundsComplete,
            AdminPermission::AdjustmentsApprove,
            AdminPermission::CreditNotesApprove,
            AdminPermission::RegisterCashAdjust,
            AdminPermission::PermissionsGrant,
            AdminPermission::RolesAssign,
            AdminPermission::SettingsSecurityManage,
            AdminPermission::MarketingCampaignsSend,
        ] as $permission) {
            $this->assertFalse(
                AdminRolePermissionMatrix::allows(AdminRole::Cashier, $permission),
                $permission->value,
            );
        }
    }

    #[Test]
    public function cashier_and_customer_service_do_not_receive_sensitive_customer_financial_fields(): void
    {
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::Cashier, AdminPermission::CustomersView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::Cashier, AdminPermission::CustomersFinancialView),
        );
        $this->assertTrue(
            AdminRolePermissionMatrix::allows(AdminRole::CustomerService, AdminPermission::CustomersSupportView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::CustomerService, AdminPermission::CustomersView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::CustomerService, AdminPermission::CustomersFinancialView),
        );
    }

    #[Test]
    public function auditor_viewer_has_no_write_or_approval_permissions(): void
    {
        $writePermissions = [
            AdminPermission::OrdersCreate,
            AdminPermission::OrdersUpdateUnsettled,
            AdminPermission::OrdersCancel,
            AdminPermission::OrdersVoid,
            AdminPermission::PosSell,
            AdminPermission::RegisterOpen,
            AdminPermission::RegisterClose,
            AdminPermission::RegisterCashAdjust,
            AdminPermission::CustomersCreate,
            AdminPermission::CustomersUpdate,
            AdminPermission::CustomersArchive,
            AdminPermission::CustomersMerge,
            AdminPermission::ReceiptsCreate,
            AdminPermission::ReceiptsAllocate,
            AdminPermission::ReceiptsReverse,
            AdminPermission::RefundsRequest,
            AdminPermission::RefundsApprove,
            AdminPermission::RefundsComplete,
            AdminPermission::AdjustmentsCreate,
            AdminPermission::AdjustmentsApprove,
            AdminPermission::CreditNotesCreate,
            AdminPermission::CreditNotesApprove,
            AdminPermission::CatalogManage,
            AdminPermission::InventoryAdjust,
            AdminPermission::PurchasingManage,
            AdminPermission::SuppliersManage,
            AdminPermission::RecipesManage,
            AdminPermission::MarketingCampaignsManage,
            AdminPermission::MarketingCampaignsSend,
            AdminPermission::SettingsBusinessManage,
            AdminPermission::SettingsPaymentManage,
            AdminPermission::SettingsSecurityManage,
            AdminPermission::UsersInvite,
            AdminPermission::UsersManage,
            AdminPermission::RolesAssign,
            AdminPermission::PermissionsGrant,
            AdminPermission::DataRetentionManage,
            AdminPermission::ClubManage,
            AdminPermission::LegalManage,
            AdminPermission::LegalPublish,
            AdminPermission::DiscountsManage,
            AdminPermission::PaymentsLinksCreate,
            AdminPermission::PaymentsLinksManage,
            AdminPermission::PaymentsLinksResend,
            AdminPermission::PaymentsSubmissionsReview,
            AdminPermission::OperationsPrelaunchReset,
        ];

        foreach ($writePermissions as $permission) {
            $this->assertFalse(
                AdminRolePermissionMatrix::allows(AdminRole::AuditorViewer, $permission),
                $permission->value,
            );
        }
    }

    #[Test]
    public function role_permission_matrix_has_no_duplicate_grants(): void
    {
        foreach (AdminRole::cases() as $role) {
            $permissions = AdminRolePermissionMatrix::permissionsFor($role);
            $values = array_map(
                static fn (AdminPermission $permission): string => $permission->value,
                $permissions,
            );

            $this->assertCount(count(array_unique($values)), $values, $role->value);
        }
    }

    #[Test]
    public function sensitive_approval_permissions_are_not_granted_to_manager_or_marketing(): void
    {
        $sensitive = [
            AdminPermission::RefundsApprove,
            AdminPermission::RefundsComplete,
            AdminPermission::ReceiptsReverse,
            AdminPermission::AdjustmentsApprove,
            AdminPermission::CreditNotesApprove,
            AdminPermission::RegisterCashAdjust,
            AdminPermission::SettingsPaymentManage,
            AdminPermission::SettingsSecurityManage,
            AdminPermission::PermissionsGrant,
            AdminPermission::RolesAssign,
        ];

        foreach ([AdminRole::Manager, AdminRole::Marketing] as $role) {
            foreach ($sensitive as $permission) {
                $this->assertFalse(
                    AdminRolePermissionMatrix::allows($role, $permission),
                    $role->value.':'.$permission->value,
                );
            }
        }
    }

    #[Test]
    public function scoped_read_permissions_do_not_grant_broad_customer_or_order_access(): void
    {
        $this->assertTrue(
            AdminRolePermissionMatrix::allows(AdminRole::Cashier, AdminPermission::CustomersPosLookupView),
        );
        $this->assertTrue(
            AdminRolePermissionMatrix::allows(AdminRole::Cashier, AdminPermission::OrdersCurrentShiftView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::Cashier, AdminPermission::CustomersView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::Cashier, AdminPermission::OrdersView),
        );

        $this->assertTrue(
            AdminRolePermissionMatrix::allows(AdminRole::CustomerService, AdminPermission::OrdersSupportView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::CustomerService, AdminPermission::OrdersView),
        );

        $this->assertTrue(
            AdminRolePermissionMatrix::allows(AdminRole::InventoryPurchasing, AdminPermission::OrdersFulfilmentView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::InventoryPurchasing, AdminPermission::OrdersView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::InventoryPurchasing, AdminPermission::CustomersView),
        );

        $this->assertTrue(
            AdminRolePermissionMatrix::allows(AdminRole::Marketing, AdminPermission::MarketingConsentView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::Marketing, AdminPermission::CustomersView),
        );
        $this->assertFalse(
            AdminRolePermissionMatrix::allows(AdminRole::Marketing, AdminPermission::OrdersView),
        );
    }

    #[Test]
    public function every_staff_role_can_manage_only_its_own_account_and_sessions(): void
    {
        foreach ([
            AdminRole::Manager,
            AdminRole::Accountant,
            AdminRole::Cashier,
            AdminRole::CustomerService,
            AdminRole::InventoryPurchasing,
            AdminRole::Marketing,
            AdminRole::AuditorViewer,
        ] as $role) {
            $this->assertTrue(
                AdminRolePermissionMatrix::allows($role, AdminPermission::AccountSelfManage),
                $role->value.':account.self.manage',
            );
            $this->assertTrue(
                AdminRolePermissionMatrix::allows($role, AdminPermission::AccountSessionsRevoke),
                $role->value.':account.sessions.revoke',
            );
        }
    }

}
