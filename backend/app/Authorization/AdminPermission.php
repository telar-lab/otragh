<?php

namespace App\Authorization;

/**
 * Stable permission identifiers used by backend authorization and the Admin
 * capability manifest. Adding a key here is not sufficient by itself: route
 * mapping, role defaults and direct API tests must be updated in the same PR.
 */
enum AdminPermission: string
{
    case DashboardView = 'dashboard.view';
    case ReportsOperationalView = 'reports.operational.view';
    case ReportsFinancialView = 'reports.financial.view';
    case ReportsExport = 'reports.export';
    case ReportsShiftView = 'reports.shift.view';

    case OrdersView = 'orders.view';
    case OrdersCurrentShiftView = 'orders.current_shift.view';
    case OrdersSupportView = 'orders.support.view';
    case OrdersFulfilmentView = 'orders.fulfilment.view';
    case OrdersCreate = 'orders.create';
    case OrdersUpdateUnsettled = 'orders.update_unsettled';
    case OrdersCancel = 'orders.cancel';
    case OrdersVoid = 'orders.void';
    case OrdersTransition = 'orders.transition';
    case InvoicesView = 'invoices.view';
    case CommunicationsInvoiceSend = 'communications.invoice.send';

    case PosOpen = 'pos.open';
    case PosSell = 'pos.sell';
    case PosDiscountApply = 'pos.discount.apply';

    case RegisterView = 'register.view';
    case RegisterOpen = 'register.open';
    case RegisterClose = 'register.close';
    case RegisterCashAdjust = 'register.cash_adjust';

    case CustomersView = 'customers.view';
    case CustomersPosLookupView = 'customers.pos_lookup.view';
    case CustomersSupportView = 'customers.support.view';
    case CustomersFinancialView = 'customers.financial.view';
    case FinanceReconciliationView = 'finance.reconciliation.view';
    case CustomersCreate = 'customers.create';
    case CustomersUpdate = 'customers.update';
    case CustomersArchive = 'customers.archive';
    case CustomersMerge = 'customers.merge';

    case ReceiptsView = 'receipts.view';
    case ReceiptsCreate = 'receipts.create';
    case ReceiptsAllocate = 'receipts.allocate';
    case ReceiptsReverse = 'receipts.reverse';

    case RefundsRequest = 'refunds.request';
    case RefundsApprove = 'refunds.approve';
    case RefundsComplete = 'refunds.complete';

    case AdjustmentsCreate = 'adjustments.create';
    case AdjustmentsApprove = 'adjustments.approve';
    case CreditNotesCreate = 'credit_notes.create';
    case CreditNotesApprove = 'credit_notes.approve';

    case CatalogView = 'catalog.view';
    case CatalogManage = 'catalog.manage';
    case InventoryView = 'inventory.view';
    case InventoryAdjust = 'inventory.adjust';
    case PurchasingView = 'purchasing.view';
    case PurchasingManage = 'purchasing.manage';
    case SuppliersManage = 'suppliers.manage';
    case RecipesManage = 'recipes.manage';

    case MarketingConsentView = 'marketing.consent.view';
    case MarketingTemplatesView = 'marketing.templates.view';
    case MarketingTemplatesManage = 'marketing.templates.manage';
    case MarketingCampaignsView = 'marketing.campaigns.view';
    case MarketingCampaignsPreview = 'marketing.campaigns.preview';
    case MarketingCampaignsManage = 'marketing.campaigns.manage';
    case MarketingCampaignsSend = 'marketing.campaigns.send';
    case MarketingCampaignsCancel = 'marketing.campaigns.cancel';
    case MarketingMessagesView = 'marketing.messages.view';
    case MarketingTransactionalSmsSend = 'marketing.transactional_sms.send';

    case SettingsBusinessView = 'settings.business.view';
    case SettingsBusinessManage = 'settings.business.manage';
    case SettingsPaymentManage = 'settings.payment.manage';
    case SettingsSecurityManage = 'settings.security.manage';

    case UsersView = 'users.view';
    case UsersInvite = 'users.invite';
    case UsersManage = 'users.manage';
    case RolesAssign = 'roles.assign';
    case PermissionsGrant = 'permissions.grant';

    case AuditView = 'audit.view';
    case AuditExport = 'audit.export';
    case DataRetentionView = 'data.retention.view';
    case DataRetentionManage = 'data.retention.manage';

    case ClubView = 'club.view';
    case ClubManage = 'club.manage';
    case ClubVouchersRevoke = 'club.vouchers.revoke';
    case ClubReferralsReview = 'club.referrals.review';

    case LegalView = 'legal.view';
    case LegalManage = 'legal.manage';
    case LegalPublish = 'legal.publish';

    case DiscountsView = 'discounts.view';
    case DiscountsManage = 'discounts.manage';

    case PaymentsLinksView = 'payments.links.view';
    case PaymentsLinksCreate = 'payments.links.create';
    case PaymentsLinksManage = 'payments.links.manage';
    case PaymentsLinksResend = 'payments.links.resend';
    case PaymentsSubmissionsView = 'payments.submissions.view';
    case PaymentsSubmissionsReview = 'payments.submissions.review';

    case OperationsPrelaunchReset = 'operations.prelaunch_reset';
    case AccountSelfManage = 'account.self.manage';
    case AccountSessionsRevoke = 'account.sessions.revoke';
}
