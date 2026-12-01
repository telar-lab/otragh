# Issue #110 — Customer Orders First-Load State

**Date:** 2026-12-01  
**Classification:** QC Bug Report  
**Target branch:** `develop`  
**Pull request:** https://github.com/telar-lab/otragh/pull/110

## Owner-reported behavior

The affected surface is the customer's own account / Orders page, not the Admin panel. On first opening the page, the UI displayed the empty-state message (approximately, "You have not placed any orders"). After a manual browser refresh, the customer's existing orders appeared.

The earlier Admin-panel interpretation was incorrect and has been withdrawn. Admin-specific analysis is unrelated to this report.

## Read-only code audit

In `src/components/PublicView.tsx` on `develop`:

- `accountOrders` initializes as an empty array.
- The Orders UI previously rendered the empty state whenever `accountOrders.length === 0`, without waiting for the asynchronous list request to finish.
- The account effect awaited `fetchCustomerAddresses()` before starting the profile and orders requests.
- If the profile/orders `Promise.all` rejected, the catch only logged to the console. The UI had no distinct list-loading error state and could therefore continue to present an empty account.

This establishes a frontend loading/error-state defect and a plausible explanation for the first-open observation. It does **not** establish whether the Staging occurrence was caused by a slow response, a failed request, or another runtime condition. No sanitized live Network evidence or Staging reproduction has been captured.

## Change in PR #110

- Added an explicit customer-orders view-state resolver.
- Keep the loading indicator visible until the initial account orders request succeeds or fails.
- Render the empty state only after a successful response with zero orders.
- Render a distinct failure message and retry action when account/profile loading fails.
- Preserve already-loaded order rows during a background refresh.
- Added focused tests for loading, successful empty, successful non-empty, and failure states.

## Verification

- Test-first red phase: workflow run `46658883147` failed at frontend Type-check because the new test imported the not-yet-implemented resolver. This was the expected red phase; later gates were skipped.
- Implementation commit: `e932e4beac6e5dbcdcf9290a0072a4d5ef1839ac`.
- Full CI for the implementation commit: workflow run `46659481513`; final result pending at the time this note was written.
- Staging behavior remains unverified. After CI and independent review, verify first-open behavior on Staging using an authorized test account and synthetic data.

## Safety and release boundaries

- No Staging or Production deployment was performed.
- No database or manual SQL changes were made.
- No environment, Cron, or scheduler settings were changed.
- No real SMS or payment action was performed.
- Production remains **FROZEN / NO TOUCH**.
- Do not merge or deploy this change until CI passes and independent review is complete.
