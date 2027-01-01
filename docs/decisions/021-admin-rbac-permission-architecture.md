# ADR-021 — Admin RBAC, Permission Manifest and Scoped Access

**Status:** Proposed — dependent on acceptance of ADR-020 (#364); no runtime implementation is authorized by this document alone.  
**Date:** 2026-12-30  
**Related:** #352, #364, #372, #376, #360, #359, #358, #369, #370, #371

## 1. Verified baseline

The current backend has a two-value `UserRole` enum (`admin`, `customer`). Admin API routes are grouped behind `auth:sanctum` and `role:admin`. `EnsureUserRole` converts route role strings with `UserRole::from()` and denies users outside the allow-list. `User::isAdmin()` is used by existing policies. Policies exist for orders, payments, customers, menu, inventory, coupons, campaigns, settings and related resources, but their Admin decisions generally collapse to the single Admin role.

This is a coarse authentication/role boundary, not a granular permission model. The current schema has no verified Business/Branch membership model, and there is no evidence that route-level role checks alone can safely express branch, register, inventory or record-level scope.

## 2. Decision

Adopt a permission-first RBAC model with explicit resource scope. Roles are reusable bundles of permissions; permissions are the authorization contract. Backend authorization is authoritative. UI visibility is derived from the same versioned permission manifest but is never a security boundary.

The first release remains compatible with the current single-business deployment. Business and branch scope are modeled explicitly for future expansion, but no multi-tenant data migration or isolation claim is made until the corresponding schema and isolation tests exist.

### 2.1 Role bundles (proposed defaults)

| Role | Default responsibility | Explicit exclusions |
|---|---|---|
| Owner | All business operations, membership, security, financial policy and high-risk approvals | Cannot bypass audit or immutable financial invariants |
| Manager | Daily operations, orders, customers, catalog, inventory and operational reports | No security administration, bank-account changes or owner-only approvals |
| Accountant | Invoices, receipts, allocations, statements, adjustments, financial reports and exports | No marketing sends or user/security administration |
| Cashier | POS, order creation, permitted tender capture and own/current register operations | No refund, void, adjustment, sensitive export or permission grants by default |
| Customer Service | Customer profile, consent-safe contact context, order support and status | No financial mutation or full sensitive financial export |
| Inventory/Purchasing | Catalog, stock, purchase and supplier workflows when implemented | No customer financial details or marketing campaigns |
| Marketing | Consent-filtered segments, templates and campaign lifecycle | No financial details, tender data or accounting exports |
| Auditor/Viewer | Read-only scoped records and audit history | No create/update/delete, settlement or approval actions |

Roles are not hard-coded authorization checks. A user may hold more than one role only within an explicitly granted business membership; effective permissions are the union after scope intersection and explicit deny rules. Owner-only actions remain separately permissioned even if a user has several operational roles.

## 3. Permission taxonomy

Use stable, namespaced permission identifiers. Initial catalogue (final endpoint mapping must be completed from route/controller inventory before implementation):

- `dashboard.view`, `reports.operational.view`, `reports.financial.view`, `reports.export`
- `orders.view`, `orders.create`, `orders.update_unsettled`, `orders.cancel`, `orders.void`
- `pos.open`, `pos.sell`, `pos.discount.apply`, `register.open`, `register.close`, `register.cash_adjust`
- `customers.view`, `customers.create`, `customers.update`, `customers.archive`, `customers.merge`
- `receipts.view`, `receipts.create`, `receipts.allocate`, `receipts.reverse`
- `refunds.request`, `refunds.approve`, `refunds.complete`
- `adjustments.create`, `adjustments.approve`, `credit_notes.create`, `credit_notes.approve`
- `catalog.view`, `catalog.manage`, `inventory.view`, `inventory.adjust`
- `purchasing.view`, `purchasing.manage`, `suppliers.manage`, `recipes.manage`
- `marketing.consent.view`, `marketing.templates.view`, `marketing.templates.manage`, `marketing.campaigns.view`, `marketing.campaigns.manage`, `marketing.campaigns.preview`, `marketing.campaigns.cancel`, `marketing.campaigns.send`
- `settings.business.view`, `settings.business.manage`, `settings.payment.manage`, `settings.security.manage`
- `users.view`, `users.invite`, `users.manage`, `roles.assign`, `permissions.grant`
- `audit.view`, `audit.export`, `data.retention.manage`

### Canonical key additions required by the current route inventory

The route inventory below uses the following additional keys. These are part of the proposed catalogue and must be registered before any endpoint is switched to permission middleware:

- Club/loyalty: `club.view`, `club.manage`, `club.vouchers.revoke`, `club.referrals.review`.
- Discounts/legal: `discounts.view`, `discounts.manage`, `legal.view`, `legal.manage`, `legal.publish`.
- Customer/finance: `customers.support.view`, `customers.pos_lookup.view`, `customers.financial.view`, `finance.reconciliation.view`.
- Scoped order reads: `orders.current_shift.view`, `orders.support.view`, `orders.fulfilment.view`.
- Order/communications: `orders.transition`, `invoices.view`, `communications.invoice.send`, `marketing.transactional_sms.send`.
- Marketing/SMS: `marketing.templates.view`, `marketing.campaigns.preview`, `marketing.messages.view`.
- Payment links/review: `payments.links.view`, `payments.links.create`, `payments.links.manage`, `payments.links.resend`, `payments.submissions.review`, `payments.submissions.view`.
- Register/account: `register.view`, `reports.shift.view`, `account.self.manage`, `account.sessions.revoke`.
- Data/operations: `data.retention.view`, `operations.prelaunch_reset`.

These keys are additive to the initial taxonomy above; they do not imply that a role currently has access. Unknown or unregistered keys remain denied.

Permission identifiers are versioned API contracts. Renames/removals require compatibility mapping and release notes; unknown identifiers fail closed.

## 3.1 Proposed role-to-permission matrix

Legend: **A** = allow by default; **R** = read-only; **S** = scoped to assigned business/branch/register; **—** = denied by default. Owner permissions are still subject to audit, immutable financial invariants and any second-approver rule.

| Permission group / representative keys | Owner | Manager | Accountant | Cashier | Customer Service | Inventory/Purchasing | Marketing | Auditor/Viewer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Dashboard and operational reports | A | A/S | R/S | R/S | R/S | R/S | R/S | R/S |
| Financial reports and statement view | A | R/S (summary only) | A/S | R/S (own shift only) | — | — | — | R/S |
| Financial report export | A | — | A/S | — | — | — | — | R/S (separately granted) |
| Order list/detail | A | A/S | R/S | S (current shift/register only) | S (support projection only) | S (fulfilment projection only) | — | R/S |
| Create POS/order | A | A/S | A/S | A/S | — | — | — | — |
| Edit unsettled order metadata | A | A/S | A/S (financially relevant fields audited) | S (own draft only) | — | — | — | — |
| Cancel/void order | A | A/S (non-financial only) | A/S (document correction) | — | — | — | — | — |
| POS open/sell | A | A/S | A/S | A/S | — | — | — | — |
| Apply discount | A | A/S (policy limits) | A/S | S (bounded policy only) | — | — | — | — |
| Register open/close | A | A/S | R/S | A/S (assigned register) | — | — | — | R/S |
| Register cash adjustment/withdrawal | A | — | A/S (record/review) | — | — | — | — | R/S |
| Customer profile view/update | A | A/S | A/S (minimum required fields) | S (POS lookup projection only) | S (support projection only) | — | R/S (consent-filtered fields only) | R/S |
| Customer merge/archive | A | — | — | — | — | — | — | R/S |
| Receipt view/create/allocate | A | R/S | A/S | A/S (current shift, allowed tender) | R/S (summary only) | — | — | R/S |
| Receipt reversal | A (approval) | — | A (separate approver) | — | — | — | — | R/S |
| Refund request | A | A/S | A/S | — | — | — | — | R/S |
| Refund approve/complete | A (second actor) | — | A (not own request; second actor) | — | — | — | — | R/S |
| Adjustment / credit / debit create | A | — | A/S | — | — | — | — | R/S |
| Adjustment / credit / debit approve | A (second actor) | — | A (not own request) | — | — | — | — | R/S |
| Catalog view/manage | A | A/S | R/S | R/S | R/S | A/S | R/S | R/S |
| Inventory view/adjust | A | A/S | R/S | R/S | — | A/S | — | R/S |
| Purchasing / supplier / recipe | A | A/S | R/S (cost/financial subset) | — | — | A/S | — | R/S |
| Consent view/update | A | A/S | R/S (evidence only) | — | A/S (capture/revoke only) | — | R/S | R/S |
| Marketing template/campaign manage | A | A/S | — | — | — | — | A/S | R/S |
| Marketing campaign send | A (approval) | A/S (only if separately granted) | — | — | — | — | A/S (explicit send grant) | R/S |
| Business/payment/security settings | A | — | — | — | — | — | — | R/S |
| User invite / role assignment | A | — | — | — | — | — | — | R/S |
| Permission grant/revoke | A | — | — | — | — | — | — | R/S |
| Audit log view | A | R/S (operational subset) | R/S (financial subset) | R/S (own actions) | R/S (own actions) | R/S (own actions) | R/S (own actions) | A/S |
| Audit export | A | — | A/S (financial scope) | — | — | — | — | A/S (separately granted) |
| Self account/session management | A | A/S (own account only) | A/S (own account only) | A/S (own account only) | A/S (own account only) | A/S (own account only) | A/S (own account only) | A/S (own account only) |

This matrix is the proposed default, not an exhaustive route inventory. Before implementation, every route/controller/action, background job, webhook and internal service entry point must be mapped to one or more exact permission keys and record scopes. Any unmapped endpoint remains denied to non-owner roles until reviewed. UI action visibility must use the same permission keys but cannot override server denial.

### Scope rules for the matrix

- **S** never means all records. It means the active business membership plus explicit branch/register/record assignments.
- Cashier POS, tender, register and shift actions are limited to the assigned open register; a UI-selected register is not authorization evidence.
- Customer Service uses customers.support.view and orders.support.view against dedicated redacted projections only; no receipt amount, tender, balance, refund or adjustment details unless a separate explicit permission is granted.
- Cashier uses customers.pos_lookup.view and orders.current_shift.view against the minimum POS identity/lookup and assigned current-shift/register projections only. These permissions do not authorize the full customer or order endpoints.
- Inventory/Purchasing uses orders.fulfilment.view against a fulfillment-only projection; no customer financial details or broad order history.
- Broad customers.view and orders.view are reserved to Owner, Manager, Accountant and Auditor/Viewer, always within business/branch scope. Cashier, Customer Service, Inventory/Purchasing and Marketing must not receive these broad keys.
- Marketing's marketing.consent.view is a consent/purpose-filtered capability, not a grant to read the general customer profile or order endpoints.
- account.self.manage and account.sessions.revoke are self-only capabilities granted to every staff role; they never grant user-list or other-user session access.
- Payment-link create/manage/resend remain Owner-only in the first release until ownership, register scope, audit and idempotent approval rules are implemented.
- Marketing sees only consent-valid, purpose-compatible customer fields. Campaign send permission is independent from template/campaign edit permission.
- Accountant access to financial records is scoped to the business/branches assigned and does not imply user management, security settings or marketing.
- Auditor is read-only. Export is a separate capability because read access does not imply bulk data extraction.
- Legacy Admin is a temporary compatibility state, not an automatic Owner grant. Review each existing account individually; only the verified business owner receives Owner, and other existing Admin accounts receive the least-privilege bundle matching their documented duties. Never infer owner identity from creation order, email or the legacy role; new staff must not inherit Owner automatically.

## 3.2 Current Admin API route inventory and proposed permission mapping

Verified from `backend/routes/api.php` on Develop. All paths below are under `/api/v1/admin` and currently sit inside the `auth:sanctum` + `role:admin` group. The mapping is proposed and must be enforced in both route/policy and service layers where applicable.

| HTTP method + route | Controller action | Proposed permission |
|---|---|---|
| GET /menu/categories | AdminMenuCategoryController@index | `catalog.view` |
| POST /menu/categories | AdminMenuCategoryController@store | `catalog.manage` |
| PATCH /menu/categories/{category} | AdminMenuCategoryController@update | `catalog.manage` |
| DELETE /menu/categories/{category} | AdminMenuCategoryController@destroy | `catalog.manage` |
| GET /menu/items | AdminMenuItemController@index | `catalog.view` |
| GET /menu/items/{item} | AdminMenuItemController@show | `catalog.view` |
| POST /menu/items | AdminMenuItemController@store | `catalog.manage` |
| PATCH /menu/items/{item} | AdminMenuItemController@update | `catalog.manage` |
| DELETE /menu/items/{item} | AdminMenuItemController@destroy | `catalog.manage` |
| POST /media | AdminMediaController@store | `catalog.manage` |
| DELETE /media/{media} | AdminMediaController@destroy | `catalog.manage` |
| GET /inventory, /inventory/movements | AdminInventoryController@index/movements | `inventory.view` |
| PUT /inventory/{date}/{item} | AdminInventoryController@update | `inventory.adjust` |
| POST /inventory/{date}/{item}/adjustments | AdminInventoryController@adjust | `inventory.adjust` |
| GET /settings | AdminStoreSettingController@show | `settings.business.view` |
| PATCH /settings | AdminStoreSettingController@update | `settings.business.manage` |
| GET /club/settings, /club/offers, /club/qr-codes, /club/vouchers, /club/referrals, /club/review-requests, /club/stats | AdminClubController read actions | `club.view` (consent/data minimization still applies) |
| PATCH /club/settings, /club/offers/{offer}, /club/qr-codes/{qrCode} | AdminClubController update actions | `club.manage` |
| POST /club/qr-codes | AdminClubController@storeQrCode | `club.manage` |
| POST /club/vouchers/{voucher}/revoke | AdminClubController@revokeVoucher | `club.vouchers.revoke` |
| POST /club/referrals/{referral}/qualify, /club/referrals/{referral}/reject | AdminClubController referral decisions | `club.referrals.review` |
| POST /operations/prelaunch-reset | AdminPrelaunchResetController@store | `operations.prelaunch_reset` (Owner-only, re-auth + explicit confirmation) |
| GET /coupons, /coupons/{coupon} | AdminCouponController@index/show | `discounts.view` |
| POST /coupons, /coupons/validate | AdminCouponController@store/validateForPos | `discounts.manage` for creation; `pos.discount.apply` for validation/use |
| PATCH /coupons/{coupon}, DELETE /coupons/{coupon} | AdminCouponController@update/destroy | `discounts.manage` (destructive action audited) |
| GET /legal/documents | AdminLegalDocumentController@index | `legal.view` |
| POST /legal/documents, PATCH /legal/documents/{document} | AdminLegalDocumentController@store/update | `legal.manage` |
| POST /legal/documents/{document}/publish | AdminLegalDocumentController@publish | `legal.publish` |
| GET /consents | AdminConsentController@index | `marketing.consent.view` |
| GET /customers, /customers/{customer}, /customers/{customer}/orders | AdminCustomerController index/show/orders | `customers.view` only (Owner/Manager/Accountant/Auditor); narrow roles remain denied until separate redacted projections exist |
| POST /customers | AdminCustomerController@store | `customers.create` |
| PATCH /customers/{customer} | AdminCustomerController@update | `customers.update` |
| DELETE /customers/{customer} | AdminCustomerController@destroy | `customers.archive` |
| POST /customers/{customer}/merge | AdminCustomerController@merge | `customers.merge` (Owner-only approval initially) |
| GET /customers/{customer}/receipts, /customers/{customer}/legacy-unreconciled | AdminCustomerReceiptController@index/legacyUnreconciled | `receipts.view` + scoped financial read |
| POST /customers/{customer}/receipts | AdminCustomerReceiptController@store | `receipts.create` + `receipts.allocate` where allocations are present |
| POST /customers/{customer}/receipts/{receipt}/reverse | AdminCustomerReceiptController@reverse | `receipts.reverse` (separate approver) |
| GET /customers/{customer}/snappfood-discount, /snappfood-discounts | AdminSnappFoodDiscountController customerActive/index | `discounts.view` |
| GET /discount-codes, /discount-codes/templates | AdminDiscountCodeController index/templates | `marketing.templates.view` |
| POST /discount-codes/templates, PATCH /discount-codes/templates/{template}, DELETE /discount-codes/templates/{template} | AdminDiscountCodeController template actions | `marketing.templates.manage` |
| POST /discount-codes/campaign-preview | AdminDiscountCodeController@preview | `marketing.campaigns.preview` |
| POST /discount-codes/campaigns | AdminDiscountCodeController@launch | `marketing.campaigns.send` + consent recheck |
| GET /sms/campaigns, /sms/campaigns/{campaign}, /sms/messages | AdminSmsCampaignController index/show/messages | `marketing.campaigns.view` |
| POST /sms/campaigns | AdminSmsCampaignController@store | `marketing.campaigns.manage` |
| POST /sms/campaigns/{campaign}/cancel | AdminSmsCampaignController@cancel | `marketing.campaigns.cancel` |
| GET /dashboard | AdminDashboardController@show | `dashboard.view` |
| GET /reports/sales, /reports/items, /reports/customers | AdminReportController read actions | `reports.operational.view` or `reports.financial.view` according to returned fields |
| POST /reports/exports | AdminReportController@export | `reports.export` + dataset-specific read permission |
| GET /reports/exports/{export} | AdminReportController@exportStatus | `reports.export` + owner/scope check on export |
| GET /shifts | AdminShiftController@index | `register.view` |
| POST /shifts | AdminShiftController@store | `register.open` |
| POST /shifts/{shift}/close | AdminShiftController@close | `register.close` |
| GET /shifts/{shift}/z-report | AdminShiftController@zReport | `reports.financial.view` + `register.view` |
| GET /audit-logs | AdminAuditLogController@index | `audit.view` |
| PATCH /account | AdminAccountController@update | `account.self.manage` (only authenticated account; not user role grants) |
| POST /account/revoke-other-sessions | AdminAccountController@revokeOtherSessions | `account.sessions.revoke` |
| GET /retention-policy | AdminRetentionPolicyController@show | `data.retention.view` |
| PATCH /retention-policy | AdminRetentionPolicyController@update | `data.retention.manage` |
| POST /orders | AdminOrderController@store | `orders.create` + `pos.sell` when source is POS |
| GET /orders, /orders/summary, /orders/{order}, /orders/{order}/invoice | AdminOrderController read actions | `orders.view` only (Owner/Manager/Accountant/Auditor; financial fields additionally require scoped financial read) |
| PATCH /orders/{order} | AdminOrderController@update | `orders.update_unsettled` or `adjustments.create` according to effective financial state |
| POST /orders/{order}/transitions | AdminOrderController@transitions | `orders.transition` with transition-specific policy |
| POST /orders/{order}/void | AdminOrderController@void | `orders.void`; refund/credit remain separate workflows |
| POST /orders/{order}/invoice-sms, /orders/{order}/snappfood-discount-sms | AdminOrderController SMS actions | `marketing.transactional_sms.send` / `marketing.campaigns.send` respectively, with consent/purpose checks |
| GET /orders/{order}/payment-links | PaymentLinkController@index | `payments.links.view` |
| POST /orders/{order}/payment-links | PaymentLinkController@store | `payments.links.create` |
| POST /payment-links/{paymentLink}/disable, /payment-links/{paymentLink}/resend | PaymentLinkController disable/resend | `payments.links.manage` / `payments.links.resend` |
| POST /card-to-card-submissions/{submission}/review | CardToCardPaymentController@review | `payments.submissions.review` |
| GET /card-to-card-submissions/{submission}/receipt | CardToCardPaymentController@receipt | `payments.submissions.view` |

### Inventory notes

- The inventory covers every route declared inside the current Admin route group in `backend/routes/api.php`. Public, customer, auth, webhook and health routes are intentionally outside this Admin matrix and retain their existing policy/ownership contracts.
- The mapping identifies action intent, not a blanket grant. Controllers with mixed-purpose responses (e.g. reports, customer details, order details) must redact sensitive fields or require the stricter financial permission at the resource/service layer.
- Existing route-level `role:admin` remains a compatibility outer gate until the permission adapter is implemented. Migration must not replace it with a broad `role:any-staff` allow-list.
- New future routes must add a permission key, role matrix row, scope rule and direct API allow/deny test in the same PR; CI should fail if an Admin route is unmapped.
- Permission names added by this inventory include `club.*`, `discounts.*`, `legal.*`, `register.*`, `account.*`, `payments.links.*`, `payments.submissions.*`, `operations.prelaunch_reset`, `marketing.transactional_sms.send` and `orders.transition`. These keys must be added to the canonical registry before any runtime route adopts them.

## 4. High-risk actions and separation of duties

The following permissions must be separate, never implied by general edit access:

1. Refund request, refund approval and refund completion.
2. Adjustment creation and approval.
3. Receipt reversal.
4. Cash drawer adjustment and shift close/reopen.
5. Payment-provider, bank and settlement configuration changes.
6. Bulk marketing send (requires valid consent and a separate send permission).
7. User invitation, role assignment and permission grant/revoke.
8. Customer merge/archive and data export.
9. Financial-period close/reopen (future capability).

For configurable high-risk thresholds, require a second authorized actor distinct from the initiator. Owner may be the only approver for selected settings, but must not be able to erase the audit trail. Emergency break-glass access, if ever introduced, must be time-bound, reasoned, alerted and fully audited.

## 5. Scope model

Authorization decision is the intersection of permission and resource scope:

- Business membership: user is an active member of the business.
- Branch scope: all branches, assigned branches, or an explicitly granted subset.
- Register scope: current/assigned registers for cashier operations.
- Inventory scope: assigned warehouses/locations where those are introduced.
- Record ownership: customer self-service remains restricted to the authenticated customer's own records.
- Consent scope: marketing access is limited to customers with applicable consent and purpose.

Never infer branch/register from request time, current UI selection, order payment intention or a global default. Every financial event must carry explicit source attribution as defined by ADR-020. Until Business/Branch tables and foreign keys exist, the system must not claim tenant isolation; existing single-business Admin behavior remains behind the compatibility adapter.

## 6. Backend enforcement design

- Introduce a permission registry/catalogue with stable keys and descriptions.
- Resolve active membership, assigned roles, permissions and scope server-side.
- Apply policies or dedicated authorization services to every protected endpoint and sensitive service operation; do not rely solely on route grouping.
- Route middleware should authenticate and establish the active business context, then authorize the named permission and scope.
- Service-level authorization is required for operations reachable from jobs, commands, webhooks or internal calls.
- Use default-deny for unknown role, permission, scope, missing membership and malformed context.
- Avoid direct `UserRole::from()` exceptions on unknown stored values; fail with a controlled 403/authorization denial and security audit.
- Prevent mass assignment of role/permission fields. Role grants/revokes require a dedicated audited service, optimistic locking and session revocation where privilege is reduced.
- Cache permission resolution only with explicit versioning/invalidation on membership, role or grant changes.
- Do not use frontend-supplied role/permission arrays as authorization evidence.

## 7. Frontend contract

Expose a server-derived, versioned capability manifest after authentication:

```json
{
  "version": 1,
  "business_id": "opaque-id",
  "branch_ids": ["opaque-id"],
  "permissions": ["orders.view", "pos.sell", "receipts.create"]
}
```

The SPA uses this manifest for navigation, action visibility and explanatory disabled states. It must refresh after role/scope changes and on session revalidation. A hidden button is not a denied API call: every direct API request must still be rejected server-side.

Do not leak permissions for other businesses or branches. Do not send sensitive record data merely because the UI hides it.

## 8. Migration and compatibility

1. Inventory all routes, controllers, policies, jobs, commands and frontend actions; map each to a permission and scope.
2. Add permission/role/membership tables additively, with unique constraints and audit metadata. Avoid destructive enum replacement in the first migration.
3. Preserve existing Admin accounts through an explicit compatibility adapter. Review each account individually: only the verified business owner may receive Owner; all other existing Admin accounts receive the least-privilege bundle matching documented duties. Never infer owner identity from creation order, email or legacy role, and never auto-map future Admin accounts to Owner.
4. Keep existing customer role and customer ownership policies intact.
5. Run a shadow authorization report (log decisions without granting access) against synthetic staging scenarios; compare old Admin access with the proposed matrix.
6. Enable the new authorization path for read-only endpoints first, then low-risk writes, then high-risk workflows behind explicit feature gates.
7. Roll back by disabling the new enforcement adapter while retaining additive tables and audit events. Never delete membership or audit history as rollback.
8. Do not backfill real business memberships or alter Production until a separately approved migration plan and backup/restore rehearsal exist.

## 9. Required test matrix

- Every permission: allow and deny for every role bundle.
- Direct API calls when the UI action is hidden.
- Unauthenticated, customer, unknown role, missing membership and revoked membership.
- Cross-business, cross-branch, cross-register and cross-customer object access.
- Multiple roles, conflicting explicit denies and stale permission cache.
- Grant/revoke, session revocation and concurrent privilege change.
- Initiator cannot approve own refund/adjustment where separation applies.
- Campaign send requires consent scope and send permission.
- Jobs/commands/internal service calls cannot bypass policy.
- Unknown permission keys and malformed scope fail closed.
- Existing Admin compatibility and customer self-service regression suite.
- MySQL/InnoDB concurrency and unique constraints for grants/membership.
- Frontend capability manifest and navigation tests; no frontend-only security assumption.

## 10. Acceptance gates and dependencies

This ADR is not accepted until:
- ADR-020 (#364) is reviewed and accepted for the financial source-event and attribution boundaries.
- Complete route/controller/action inventory is attached, including every Admin endpoint.
- Permission-to-role matrix and scope rules are approved.
- Additive migration and compatibility mapping are reviewed.
- Feature tests prove default-deny and cross-scope isolation.
- Exact-SHA CI passes, then trusted Staging QC passes with synthetic accounts only.

Implementation sequence after ADR approval:
1. Permission catalogue and backend authorization service.
2. Additive membership/role/permission schema and compatibility adapter.
3. Route/policy enforcement, endpoint-by-endpoint.
4. Capability manifest and frontend navigation/action gating.
5. High-risk approvals and audit events.
6. Branch/register scoping and multi-business isolation only after schema and test gates.

## 11. Safety

No Production role changes, user grants, financial operations, real customer-data exports, campaign sends or historical backfills are part of this ADR. Production remains FROZEN / NO TOUCH.

### Narrow projection endpoints required before scoped role activation

The existing broad Admin endpoints return full customer/order resources and must remain restricted to customers.view / orders.view. The scoped permissions above are not an alias for those routes.

**Implemented first projection slice — PR #519 (code SHA `6f5f81b4`; exact-head CI PASS; PR review/merge pending):**

- GET /customers/pos-lookup → customers.pos_lookup.view.
- Requires explicit X-Business-Id (or route-bound business context) and an active, activated, non-suspended membership with the exact permission.
- Queries only customers whose business_id matches the verified context; unassigned legacy rows and other-business rows are excluded.
- Returns only id, name, phone, customer_code and membership_code. Financial totals, notes, birth date, consent and address data are not serialized.
- Direct API tests cover cashier allow, customer-service deny, missing context, customer-role deny, validation and cross-business/legacy-row exclusion.

**Implemented customer projection slices — PR #519 and PR #526 (2027-01-01):**

- `GET /customers/pos-lookup` → `customers.pos_lookup.view`: minimal POS identity projection; explicit business context; cashier only by default.
- `GET /customers/{customerId}/support` → `customers.support.view`: business-scoped customer identity/account-claim projection; excludes financial, address, notes, demographic and consent data.
- `GET /customers/{customerId}/marketing-consent` → `marketing.consent.view`: separate purpose-specific consent state; name/phone/customer codes are exposed only for current consent; not-granted, withdrawn and outdated records omit contact identity; IP, user-agent and content hash are always excluded.
- `GET /consents` → `marketing.consent.view`: legacy consent list is now business-scoped and redacted to marketing-consent metadata only; it no longer exposes raw legal evidence or other legal-document types.

Manager has `customers.support.view` but not `marketing.consent.view`; Marketing has `marketing.consent.view` but not `customers.support.view`; Customer Service has both; Cashier has only `customers.pos_lookup.view`. Every route requires an active, activated, non-suspended membership and explicit business context. Cross-business, archived and legacy-null records are excluded.

**Implemented order projection slices — PR #527 (2027-01-01; exact-head CI PASS, merge/post-merge pending):**

- `GET /orders/support` → `orders.support.view`: business-scoped paginated order state, safe customer identity/contact and item labels/quantities. No totals, payment/receipt/balance, delivery address, internal notes or consent fields.
- `GET /orders/fulfilment` → `orders.fulfilment.view`: business-scoped paginated item/option labels and quantities, preparation/delivery type/date/slot/packaging, and a strict allow-list of delivery snapshot fields. No amounts, payments, receipts, balances, customer dossier or internal notes. Arbitrary snapshot keys are never serialized.
- Both endpoints require active, activated, non-suspended business membership and the exact permission. Queries use `Order::forBusiness()`, require the related customer to belong to the same business and exclude archived customers.
- `GET /orders/current-shift` remains **not implemented**: Order/RegisterShift lack explicit, reliable register assignment. Never infer register from current time, UI selection or global defaults.

These are narrow read projections only. They do not complete RBAC, do not migrate broad existing Admin order endpoints, and do not authorize legacy Admin users without explicit membership.

## Execution update — capability manifest — 2027-01-01

- PR #527 merged to Develop at `af24112c3e7d146452a0192f27b9cdecb9aadb5b`; exact-head Backend Quality #53189103980 and Browser E2E #53189103902 passed, and post-merge runs #53195028903/#53195028932 both passed.
- PR #528 is the next additive slice. `GET /admin/capabilities` requires an authenticated Admin and explicit active business membership; it returns only that membership's known role keys and canonical permission keys, with schema version 1.
- A generic active-membership context middleware was introduced for this read-only manifest. Unknown role keys and unknown permission keys now fail closed in `BusinessMembership::hasPermission()`.
- Test-only red evidence: #53195806292 on SHA `2343f57aad363a02d6f8e7302f5b988c93447a18` reported four expected failures; 561 prior tests passed (3,826 assertions).
- No branch/register scope is claimed; no SPA consumption, migration, Owner bootstrap, legacy-user mapping, Staging acceptance or Production action. PR #528 exact-head CI/review remains pending.


## Execution update — PR #528 merged — 2027-01-01

- PR #528 merged to Develop at `199cea6ede2d356cb224952e8918a61ffd86beb6`.
- Exact-head Backend Quality #53197226210 PASS (565 tests / 3,847 assertions; all MySQL/InnoDB gates and dependency audit passed); Browser E2E #53197226247 PASS in Chromium and Firefox, zero independent scenario failures.
- Second-pass review #6585958539 recorded with no blocking finding.
- `GET /admin/capabilities` returns schema version 1 and only known role/canonical permission keys from the caller's explicit active business membership. Unknown role and permission keys fail closed.
- Post-merge Backend Quality #53197859985 and Browser E2E #53197859906 were running at snapshot time. No Staging acceptance, Owner bootstrap, legacy mapping, migration/backfill, SPA integration or Production action is claimed.
- Issue #372 remains OPEN; the manifest is one implementation slice, not complete runtime RBAC.
