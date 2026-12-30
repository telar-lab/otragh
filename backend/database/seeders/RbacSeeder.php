<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\StaffRole;
use Illuminate\Database\Seeder;

class RbacSeeder extends Seeder
{
    /**
     * Canonical keys from ADR-021. Seeding the registry grants nothing to users:
     * a permission becomes effective only through an explicit active membership
     * and an explicitly assigned staff role.
     */
    public function run(): void
    {
        $permissions = [
            'dashboard.view' => ['dashboard', 'View operational dashboard'],
            'reports.operational.view' => ['reports', 'View operational reports'],
            'reports.financial.view' => ['reports', 'View scoped financial reports'],
            'reports.export' => ['reports', 'Export an explicitly authorized report'],
            'orders.view' => ['orders', 'View scoped orders'],
            'orders.create' => ['orders', 'Create orders'],
            'orders.update_unsettled' => ['orders', 'Edit eligible unsettled orders'],
            'orders.cancel' => ['orders', 'Cancel eligible orders'],
            'orders.void' => ['orders', 'Void an order without implying a refund'],
            'orders.transition' => ['orders', 'Apply an allowed order status transition'],
            'pos.open' => ['pos', 'Open the POS workspace'],
            'pos.sell' => ['pos', 'Create a POS sale'],
            'pos.discount.apply' => ['pos', 'Apply a policy-bounded POS discount'],
            'register.view' => ['register', 'View assigned register and shift'],
            'register.open' => ['register', 'Open an assigned register shift'],
            'register.close' => ['register', 'Close an assigned register shift'],
            'register.cash_adjust' => ['register', 'Record an audited cash adjustment'],
            'customers.view' => ['customers', 'View permitted customer profile fields'],
            'customers.support.view' => ['customers', 'View customer support context'],
            'customers.financial.view' => ['customers', 'View scoped customer financial details'],
            'customers.create' => ['customers', 'Create a customer'],
            'customers.update' => ['customers', 'Update permitted customer fields'],
            'customers.archive' => ['customers', 'Archive a customer'],
            'customers.merge' => ['customers', 'Merge customer identities'],
            'receipts.view' => ['receipts', 'View permitted receipt details'],
            'receipts.create' => ['receipts', 'Record a customer receipt'],
            'receipts.allocate' => ['receipts', 'Allocate a receipt to invoices'],
            'receipts.reverse' => ['receipts', 'Reverse a receipt under separation of duties'],
            'finance.reconciliation.view' => ['finance', 'View reconciliation and unreconciled events'],
            'refunds.request' => ['refunds', 'Request a refund'],
            'refunds.approve' => ['refunds', 'Approve a refund as a separate actor'],
            'refunds.complete' => ['refunds', 'Complete an approved refund'],
            'adjustments.create' => ['adjustments', 'Create an audited financial adjustment'],
            'adjustments.approve' => ['adjustments', 'Approve an adjustment as a separate actor'],
            'credit_notes.create' => ['adjustments', 'Create a customer credit note'],
            'credit_notes.approve' => ['adjustments', 'Approve a customer credit note'],
            'catalog.view' => ['catalog', 'View catalog'],
            'catalog.manage' => ['catalog', 'Manage catalog'],
            'inventory.view' => ['inventory', 'View inventory'],
            'inventory.adjust' => ['inventory', 'Adjust inventory with audit'],
            'purchasing.view' => ['purchasing', 'View purchasing records'],
            'purchasing.manage' => ['purchasing', 'Manage purchasing records'],
            'suppliers.manage' => ['purchasing', 'Manage suppliers'],
            'recipes.manage' => ['inventory', 'Manage recipes and cost inputs'],
            'marketing.consent.view' => ['marketing', 'View consent evidence'],
            'marketing.templates.view' => ['marketing', 'View marketing templates'],
            'marketing.templates.manage' => ['marketing', 'Manage marketing templates'],
            'marketing.campaigns.view' => ['marketing', 'View campaigns and messages'],
            'marketing.campaigns.manage' => ['marketing', 'Manage campaign drafts'],
            'marketing.campaigns.preview' => ['marketing', 'Preview a consent-filtered campaign'],
            'marketing.campaigns.cancel' => ['marketing', 'Cancel an eligible campaign'],
            'marketing.campaigns.send' => ['marketing', 'Send a consent-checked campaign'],
            'marketing.transactional_sms.send' => ['marketing', 'Send a permitted transactional message'],
            'club.view' => ['club', 'View loyalty program data'],
            'club.manage' => ['club', 'Manage loyalty program settings'],
            'club.vouchers.revoke' => ['club', 'Revoke a loyalty voucher'],
            'club.referrals.review' => ['club', 'Review loyalty referrals'],
            'discounts.view' => ['discounts', 'View discounts'],
            'discounts.manage' => ['discounts', 'Manage discounts'],
            'legal.view' => ['legal', 'View legal documents'],
            'legal.manage' => ['legal', 'Manage legal documents'],
            'legal.publish' => ['legal', 'Publish a legal document'],
            'settings.business.view' => ['settings', 'View business settings'],
            'settings.business.manage' => ['settings', 'Manage business settings'],
            'settings.payment.manage' => ['settings', 'Manage payment provider settings'],
            'settings.security.manage' => ['settings', 'Manage security settings'],
            'users.view' => ['users', 'View staff accounts'],
            'users.invite' => ['users', 'Invite staff'],
            'users.manage' => ['users', 'Manage staff accounts'],
            'roles.assign' => ['users', 'Assign staff roles'],
            'permissions.grant' => ['users', 'Grant or revoke permissions'],
            'audit.view' => ['audit', 'View audit events'],
            'audit.export' => ['audit', 'Export scoped audit events'],
            'data.retention.view' => ['data', 'View data retention policy'],
            'data.retention.manage' => ['data', 'Manage data retention policy'],
            'account.self.manage' => ['account', 'Manage own account profile'],
            'account.sessions.revoke' => ['account', 'Revoke other account sessions'],
            'payments.links.view' => ['payments', 'View payment links'],
            'payments.links.create' => ['payments', 'Create payment links'],
            'payments.links.manage' => ['payments', 'Manage payment links'],
            'payments.links.resend' => ['payments', 'Resend a payment link'],
            'payments.submissions.view' => ['payments', 'View card-to-card submissions'],
            'payments.submissions.review' => ['payments', 'Review card-to-card submissions'],
            'operations.prelaunch_reset' => ['operations', 'Run the protected prelaunch reset'],
        ];

        $permissionIds = [];
        foreach ($permissions as $key => [$group, $description]) {
            $permission = Permission::query()->updateOrCreate(
                ['key' => $key],
                ['group' => $group, 'description' => $description],
            );
            $permissionIds[$key] = $permission->id;
        }

        $roles = [
            'owner' => ['مالک کسب‌وکار', array_keys($permissionIds)],
            'manager' => ['مدیر', [
                'dashboard.view', 'reports.operational.view', 'orders.view', 'orders.create',
                'orders.update_unsettled', 'orders.cancel', 'orders.transition', 'pos.open', 'pos.sell',
                'pos.discount.apply', 'register.view', 'register.open', 'register.close',
                'customers.view', 'customers.support.view', 'customers.create', 'customers.update',
                'catalog.view', 'catalog.manage', 'inventory.view', 'inventory.adjust',
                'purchasing.view', 'purchasing.manage', 'suppliers.manage', 'recipes.manage',
                'marketing.consent.view', 'club.view', 'club.manage', 'discounts.view', 'discounts.manage',
                'legal.view', 'legal.manage', 'marketing.campaigns.view', 'marketing.campaigns.manage',
                'marketing.campaigns.preview', 'marketing.campaigns.cancel',
                'data.retention.view', 'audit.view',
            ]],
            'accountant' => ['حسابدار', [
                'dashboard.view', 'reports.operational.view', 'reports.financial.view', 'reports.export',
                'orders.view', 'orders.create', 'orders.update_unsettled', 'orders.cancel',
                'customers.view', 'customers.financial.view', 'receipts.view', 'receipts.create',
                'receipts.allocate', 'receipts.reverse', 'finance.reconciliation.view',
                'refunds.request', 'refunds.approve', 'refunds.complete',
                'adjustments.create', 'adjustments.approve', 'credit_notes.create', 'credit_notes.approve',
                'register.view', 'inventory.view', 'purchasing.view', 'audit.view', 'audit.export',
                'payments.links.view', 'payments.submissions.view', 'payments.submissions.review',
            ]],
            'cashier' => ['صندوق‌دار', [
                'dashboard.view', 'reports.operational.view', 'orders.view', 'orders.create',
                'pos.open', 'pos.sell', 'pos.discount.apply', 'register.view', 'register.open',
                'register.close', 'customers.view', 'receipts.view', 'receipts.create', 'receipts.allocate',
                'catalog.view', 'inventory.view',
            ]],
            'customer_service' => ['پشتیبانی مشتری', [
                'dashboard.view', 'orders.view', 'customers.view', 'customers.support.view',
                'customers.create', 'customers.update', 'catalog.view', 'receipts.view',
            ]],
            'inventory_purchasing' => ['انبار و خرید', [
                'dashboard.view', 'reports.operational.view', 'orders.view', 'catalog.view', 'catalog.manage',
                'inventory.view', 'inventory.adjust', 'purchasing.view', 'purchasing.manage',
                'suppliers.manage', 'recipes.manage',
            ]],
            'marketing' => ['بازاریابی', [
                'dashboard.view', 'customers.view', 'marketing.consent.view', 'marketing.templates.view',
                'marketing.templates.manage', 'marketing.campaigns.view', 'marketing.campaigns.manage',
                'marketing.campaigns.preview', 'marketing.campaigns.cancel', 'marketing.campaigns.send',
                'marketing.transactional_sms.send', 'club.view', 'club.manage', 'discounts.view',
            ]],
            'auditor' => ['ممیز / مشاهده‌گر', [
                'dashboard.view', 'reports.operational.view', 'reports.financial.view', 'reports.export',
                'orders.view', 'customers.view', 'customers.financial.view', 'receipts.view',
                'finance.reconciliation.view', 'register.view', 'inventory.view', 'purchasing.view',
                'marketing.consent.view', 'marketing.templates.view', 'marketing.campaigns.view',
                'club.view', 'discounts.view', 'legal.view', 'audit.view', 'audit.export',
                'data.retention.view', 'payments.links.view', 'payments.submissions.view',
            ]],
        ];

        foreach ($roles as $key => [$name, $rolePermissionKeys]) {
            $role = StaffRole::query()->updateOrCreate(
                ['key' => $key],
                ['name' => $name, 'description' => 'System role defined by ADR-021.', 'is_system' => true],
            );
            $role->permissions()->syncWithoutDetaching(
                array_values(array_intersect_key($permissionIds, array_flip($rolePermissionKeys))),
            );
        }
    }
}
