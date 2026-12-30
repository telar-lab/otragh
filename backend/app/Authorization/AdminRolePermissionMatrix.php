<?php

namespace App\Authorization;

/**
 * Default role grants for the first single-business release.
 *
 * These are defaults, not an authorization decision: runtime enforcement must
 * resolve an active business membership, its role grants and record scope.
 * High-risk actions remain subject to separation-of-duties checks in services.
 */
final class AdminRolePermissionMatrix
{
    /**
     * @return list<AdminPermission>
     */
    public static function permissionsFor(AdminRole $role): array
    {
        if ($role === AdminRole::Owner) {
            return AdminPermission::cases();
        }

        return self::matrix()[$role->value];
    }

    /**
     * @return array<string, list<AdminPermission>>
     */
    public static function matrix(): array
    {
        return [
            AdminRole::Owner->value => AdminPermission::cases(),

            AdminRole::Manager->value => [
                AdminPermission::DashboardView,
                AdminPermission::ReportsOperationalView,
                AdminPermission::OrdersView,
                AdminPermission::InvoicesView,
                AdminPermission::CommunicationsInvoiceSend,
                AdminPermission::OrdersCreate,
                AdminPermission::OrdersUpdateUnsettled,
                AdminPermission::OrdersCancel,
                AdminPermission::OrdersTransition,
                AdminPermission::PosOpen,
                AdminPermission::PosSell,
                AdminPermission::PosDiscountApply,
                AdminPermission::RegisterView,
                AdminPermission::RegisterOpen,
                AdminPermission::RegisterClose,
                AdminPermission::CustomersView,
                AdminPermission::CustomersSupportView,
                AdminPermission::CustomersCreate,
                AdminPermission::CustomersUpdate,
                AdminPermission::ReceiptsView,
                AdminPermission::CatalogView,
                AdminPermission::CatalogManage,
                AdminPermission::InventoryView,
                AdminPermission::InventoryAdjust,
                AdminPermission::PurchasingView,
                AdminPermission::PurchasingManage,
                AdminPermission::SuppliersManage,
                AdminPermission::RecipesManage,
                AdminPermission::SettingsBusinessView,
                AdminPermission::ClubView,
                AdminPermission::ClubManage,
                AdminPermission::DiscountsView,
                AdminPermission::DiscountsManage,
                AdminPermission::LegalView,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],

            AdminRole::Accountant->value => [
                AdminPermission::DashboardView,
                AdminPermission::ReportsOperationalView,
                AdminPermission::ReportsFinancialView,
                AdminPermission::ReportsExport,
                AdminPermission::ReportsShiftView,
                AdminPermission::OrdersView,
                AdminPermission::InvoicesView,
                AdminPermission::CustomersView,
                AdminPermission::CustomersFinancialView,
                AdminPermission::FinanceReconciliationView,
                AdminPermission::ReceiptsView,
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
                AdminPermission::RegisterView,
                AdminPermission::AuditView,
                AdminPermission::AuditExport,
                AdminPermission::SettingsBusinessView,
                AdminPermission::DataRetentionView,
                AdminPermission::PaymentsLinksView,
                AdminPermission::PaymentsSubmissionsView,
                AdminPermission::PaymentsSubmissionsReview,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],

            AdminRole::Cashier->value => [
                AdminPermission::DashboardView,
                AdminPermission::OrdersCurrentShiftView,
                AdminPermission::InvoicesView,
                AdminPermission::CommunicationsInvoiceSend,
                AdminPermission::OrdersCreate,
                AdminPermission::OrdersUpdateUnsettled,
                AdminPermission::PosOpen,
                AdminPermission::PosSell,
                AdminPermission::PosDiscountApply,
                AdminPermission::RegisterView,
                AdminPermission::RegisterOpen,
                AdminPermission::RegisterClose,
                AdminPermission::CustomersPosLookupView,
                AdminPermission::CustomersCreate,
                AdminPermission::CustomersUpdate,
                AdminPermission::ReceiptsView,
                AdminPermission::ReceiptsCreate,
                AdminPermission::ReceiptsAllocate,
                AdminPermission::CatalogView,
                AdminPermission::InventoryView,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],

            AdminRole::CustomerService->value => [
                AdminPermission::DashboardView,
                AdminPermission::OrdersSupportView,
                AdminPermission::CustomersSupportView,
                AdminPermission::CustomersCreate,
                AdminPermission::CustomersUpdate,
                AdminPermission::ClubView,
                AdminPermission::MarketingConsentView,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],

            AdminRole::InventoryPurchasing->value => [
                AdminPermission::DashboardView,
                AdminPermission::ReportsOperationalView,
                AdminPermission::OrdersFulfilmentView,
                AdminPermission::CatalogView,
                AdminPermission::CatalogManage,
                AdminPermission::InventoryView,
                AdminPermission::InventoryAdjust,
                AdminPermission::PurchasingView,
                AdminPermission::PurchasingManage,
                AdminPermission::SuppliersManage,
                AdminPermission::RecipesManage,
                AdminPermission::AuditView,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],

            AdminRole::Marketing->value => [
                AdminPermission::DashboardView,
                AdminPermission::ReportsOperationalView,
                AdminPermission::MarketingConsentView,
                AdminPermission::MarketingTemplatesView,
                AdminPermission::MarketingTemplatesManage,
                AdminPermission::MarketingCampaignsView,
                AdminPermission::MarketingMessagesView,
                AdminPermission::MarketingCampaignsPreview,
                AdminPermission::MarketingCampaignsManage,
                AdminPermission::MarketingCampaignsSend,
                AdminPermission::MarketingCampaignsCancel,
                AdminPermission::DiscountsView,
                AdminPermission::DiscountsManage,
                AdminPermission::ClubView,
                AdminPermission::ClubManage,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],

            AdminRole::AuditorViewer->value => [
                AdminPermission::DashboardView,
                AdminPermission::ReportsOperationalView,
                AdminPermission::ReportsFinancialView,
                AdminPermission::ReportsShiftView,
                AdminPermission::OrdersView,
                AdminPermission::CustomersView,
                AdminPermission::CustomersFinancialView,
                AdminPermission::FinanceReconciliationView,
                AdminPermission::ReceiptsView,
                AdminPermission::RegisterView,
                AdminPermission::CatalogView,
                AdminPermission::InventoryView,
                AdminPermission::PurchasingView,
                AdminPermission::AuditView,
                AdminPermission::AuditExport,
                AdminPermission::LegalView,
                AdminPermission::DiscountsView,
                AdminPermission::PaymentsLinksView,
                AdminPermission::PaymentsSubmissionsView,
                AdminPermission::AccountSelfManage,
                AdminPermission::AccountSessionsRevoke,
            ],
        ];
    }

    /**
     * Permissions intentionally restricted to the Owner role in the first
     * release. Any change to this list is a security-policy change.
     *
     * @return list<AdminPermission>
     */
    public static function ownerOnlyPermissions(): array
    {
        return [
            AdminPermission::OrdersVoid,
            AdminPermission::RegisterCashAdjust,
            AdminPermission::CustomersArchive,
            AdminPermission::CustomersMerge,
            AdminPermission::MarketingTransactionalSmsSend,
            AdminPermission::SettingsBusinessManage,
            AdminPermission::SettingsPaymentManage,
            AdminPermission::SettingsSecurityManage,
            AdminPermission::UsersView,
            AdminPermission::UsersInvite,
            AdminPermission::UsersManage,
            AdminPermission::RolesAssign,
            AdminPermission::PermissionsGrant,
            AdminPermission::DataRetentionManage,
            AdminPermission::LegalManage,
            AdminPermission::LegalPublish,
            AdminPermission::ClubVouchersRevoke,
            AdminPermission::ClubReferralsReview,
            AdminPermission::PaymentsLinksCreate,
            AdminPermission::PaymentsLinksManage,
            AdminPermission::PaymentsLinksResend,
            AdminPermission::OperationsPrelaunchReset,
        ];
    }

    public static function allows(AdminRole $role, AdminPermission $permission): bool
    {
        return in_array($permission, self::permissionsFor($role), true);
    }
}
