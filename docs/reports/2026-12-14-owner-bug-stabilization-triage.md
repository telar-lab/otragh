# Owner Bug Stabilization — Otragh Triage Report

**Date:** 2026-12-14  
**Project:** OTRAGH-CORE  
**Repository:** https://github.com/telar-lab/otragh  
**Execution log:** https://app.notion.com/422b73a448ec81f2a8a6fbc8e5d9efd9  
**Develop baseline observed:** 59e0292d3c8a03f98f8b68ff7249ac6f78b7a1d3  
**Production source baseline:** f4f0c9c19be380e145de57523004a31ec090b365  
**Production package baseline:** bcf21678f2268abaea0b6fdab5a3d7e8663bc81a

## 1. Owner authorization and safety boundary

The owner authorized a focused stabilization cycle:
- reconcile reported bugs with existing Issues;
- update matching Issues and avoid duplicate records;
- close issues only when resolved, duplicate or explicitly deferred/not planned with an accurate reason;
- implement on branches based on develop, with regression tests and full CI;
- prepare Staging verification after development and quality gates;
- consider Production only after Staging acceptance and separate exact-action approval.

Production and deploy/production remain FROZEN / NO TOUCH. No live SMS, real payment, operational DB write, cPanel/Cron/env mutation, Staging dispatch or Production deployment was performed during this triage.

## 2. Issue mapping

| Owner report | Primary issue(s) | Related dependencies |
|---|---|---|
| Multiple independent admin windows, especially several POS orders | #269 | #79 draft persistence, #21 idempotency, #192 E2E |
| Invoice edit blocked / Snappfood checkbox cannot be changed | #97 | #31 new Snappfood POS contract, #270 paid financial adjustments |
| Customer name/code disappears in sales history | #27 | #273 performance/cache investigation |
| All-time dashboard and report values incomplete/inaccurate | #29, #158 | #270 legacy payment reconciliation, #273 |
| Customer purchase totals, paid/unpaid and debt incorrect | #83, #270 | #51 reconciliation state, #29 dashboard |
| Customer deletes SMS and cannot recover active payment link | #83 | #41 admin link lifecycle, #42 public link, #43 customer checkout |
| Long sales-history tables cannot scroll through all rows/columns | #271 | responsive layout and table virtualization if needed |
| POS quantity/weight controls overflow item cards | #272 | ADR-005 mobile-first, ADR-006 responsive POS |
| Customer pays later; staff cannot trace and allocate receipt | #270 | immutable Payment ledger and allocation design |
| Delivery icon shows truck instead of motorcycle | #275 | POS UI |
| Delays in order creation, invoice modal and general admin interactions | #273 | #192 E2E/performance instrumentation |

## 3. Confirmed source findings

### 3.1 Invoice editing
- The Snappfood source checkbox was hard-disabled in AdminDashboard.
- UpdateAdminOrderRequest rejected source changes after POS order creation.
- OrderService recalculated subtotal and total even for metadata-only changes.
- Draft PR #274 changes the source correction path to require reason/version/audit, keeps payment_method independent, sends only changed fields, and recalculates totals only for financial edits.
- Paid invoice amount/item changes remain blocked until an immutable adjustment/credit/debit ledger is implemented under #270.

### 3.2 Historical financial reconciliation
- Order::hasUnreconciledLegacyPosTender and CustomerFinancialSummary currently classify legacy POS cash/pos without Payment rows as unknown.
- Historical POS orders with payment_method=online and no Payment ledger may be counted as outstanding. If online was used before the gateway was active and customers paid offline, this can create false debt.
- This is a confirmed classification gap, not proof that every affected order was paid. No activation cutoff or bulk paid/unpaid backfill may be guessed.

### 3.3 Customer payment link recovery
- CustomerPaymentHistory fetches payment status and attempts but does not expose a stored active payment-link URL from customer purchase history.
- PaymentLinkService stores an encrypted token and can construct the public URL; a customer-facing endpoint must authenticate the customer, authorize ownership, validate link status/expiry/amount/order/payment state, and return only a safe URL/status payload.
- No link should be actionable for paid, expired, disabled, cancelled/voided, amount-changed or pending-review states.

### 3.4 Customer identity in order history
- OrderResource's nested customer payload contains id/name/phone but not customer_code or membership_code.
- Admin sales history looks up codes from a separate customers array, so display can depend on client cache/pagination timing.
- The order response should carry a stable, eagerly loaded nested customer identity snapshot; frontend should render from the order snapshot first.

### 3.5 Dashboard and all-time reporting
- DashboardService resolves range=all server-side from earliest relevant created/paid timestamp through now.
- sales.total_amount is order-value based; payments.paid_amount and by_method are Payment-ledger based. Historical orders without Payment rows are therefore absent from paid method breakdowns.
- This is a completeness/reconciliation distinction, not proof that the date window itself is wrong. The exact UI request, returned range and loading/fallback state still require verification.
- ReportHistoryTest covers unfiltered report history, but a dedicated all-time DashboardService regression test is still needed.

### 3.6 Scrolling and POS cards
- Sales-history table wrapper currently provides horizontal overflow only and no bounded vertical scroll; table min-width and visible scrollbar behavior need correction.
- POS weight/count controls use fixed minimum widths inside cards with overflow-visible in some paths; responsive min-width/flex-wrap behavior must be tested at narrow viewports.

### 3.7 Performance
- AdminDashboard fetches full order history in 100-record pages; this can increase payload/hydration cost.
- DashboardService returns all grouped top-item rows for range=all; this can grow with catalog/history size.
- The POS create handler adds the returned order to local state and sets the invoice modal without awaiting refreshAllOrders. Therefore, the invoice-modal delay cannot be attributed to history refresh without measurement.
- Root cause must be measured by network/API duration, database transaction/locks, React render/commit and modal mount separately.

### 3.8 Multi-instance workspace
- Current tab model stores unique tab types, so duplicate instances of the same menu are not represented.
- POS draft persistence uses one admin-scoped draft key, not independent per-tab draft identities.
- Multi-instance implementation must isolate customer/cart/quantities/delivery/discount/notes/idempotency key and must not overwrite one draft when another opens.

## 4. Current implementation and CI

- Draft PR #274: https://github.com/telar-lab/otragh/pull/274
- Branch: fix/97-invoice-editability-audit-corrections
- It includes invoice source correction, totals-preservation guard, regression tests, payment/financial documentation and a UX/UI review record.
- The branch temporarily carries the exact composer.lock content from security PR #255 to make Composer Audit evaluate against the patched dependency set. Do not merge #274 before #255 is merged; recheck and remove any redundant lockfile delta afterward.
- PR #274 Actions jobs repeatedly complete as failure before runner allocation: runner_id=0, runner_name empty, steps=[]. A rerun produced the same result.
- Central Engineering System PR #28 exhibits the same no-runner pattern. GitHub Status reports Actions operational at the time checked. Exact root cause remains unresolved; included compute/budget or runner provisioning must be verified.
- These jobs are not test failures and not test passes. No automated test result is currently available.
- UX/UI review: docs/ux/2026-12-14-invoice-edit-ux-review.md — BLOCKED pending actual CI and Staging walkthrough.

## 5. Backlog disposition

- #39 Branch Protection: closed as not planned under the current GitHub Free plan; branch protection remains disabled and the governance exception remains documented. This is not a claim that enforcement is active.
- #56 Zibal/card-to-card customer choice: closed as not planned for the current release because card-to-card is deferred; the existing implementation remains outside this stabilization scope.
- Matching unresolved issues remain open: #21, #27, #29, #31, #33, #41, #42, #43, #51, #79, #83, #97, #158, #192, #269, #270, #271, #272, #273, #275 and other release/security items that still have unverified acceptance.
- No issue is closed merely because code appears implemented; Staging/runtime acceptance and evidence remain required.

## 6. Priority order

1. Restore actual CI runner execution; complete #97 and preserve financial integrity.
2. Design and implement #270 reconciliation/receivables without inventing historical paid states.
3. Implement #83/#42/#43 authenticated customer access to active payment links.
4. Correct #27 customer identity and #29/#158 all-time/report completeness.
5. Implement #269 independent workspace instances with #21 idempotency and #79 draft isolation.
6. Fix #271/#272 UI layout and #275 icon.
7. Profile and optimize #273 based on measured baselines.

## 7. Release gates

- Dedicated branch based on verified develop.
- Test-first where practical; never claim an unexecuted test is red/green.
- Exact-head CI and independent review.
- Pinned Staging candidate and synthetic data; real SMS/payment disabled.
- Manual Staging acceptance recorded by workflow and evidence.
- Production promotion only after exact-action owner approval, rollback plan and release evidence.
