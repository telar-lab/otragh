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
- Profile and orders requests were coupled, so a profile failure could prevent a successful orders response from being rendered.
- A failed request had no distinct customer-facing list error or retry state.

This establishes a frontend loading/error-state defect and a plausible explanation for the first-open observation. It does **not** establish whether the Staging occurrence was caused by a slow response, a failed request, or another runtime condition. No sanitized live Network evidence or Staging reproduction has been captured.

## Change in PR #110

- Added an explicit customer-orders view-state resolver.
- Keep the loading indicator visible until the initial account orders request succeeds or fails.
- Render the empty state only after a successful response with zero orders.
- Render a distinct failure message and retry action when the orders request fails.
- Start address, profile, and orders requests independently so slow or failed secondary requests cannot block a successful orders response.
- Handle address/profile failures independently; a successful orders response remains displayable if either secondary request fails.
- Preserve already-loaded order rows during a background refresh.
- Added focused tests for loading, successful empty, successful non-empty, failure, and preserving existing rows during refresh/failure.
- Invoice lookup failure is kept distinct from a confirmed missing invoice.

## Verification and self-review

- Test-first red phase: workflow run `46658883147` failed at frontend Type-check because the new test imported the not-yet-implemented resolver. This was the expected red phase; later gates were skipped.
- Intermediate source-reconstruction attempts failed Type-check and were superseded. The current source was restored from a full-file baseline and the bounded implementation was reapplied.
- Current PR head: `be041aa2d5b3a9a1571e6cdc57d68b21e3ea6a0e`.
- Full CI on the exact current head: workflow run [`46665384042`](https://github.com/telar-lab/otragh/actions/runs/46665384042) — **SUCCESS**. Type-check, frontend unit tests, production build, backend quality gates, MySQL/InnoDB idempotency/replay, and payment reservation concurrency all passed.
- Self-review of the current PR diff and relevant account-loading/rendering code completed. No blocking code issue was identified in the reviewed scope.
- PR is open, Ready for Review, and not merged. The owner has waived the independent-review requirement; no reviewer request is pending.
- Staging first-open behavior remains unverified. It must be tested with an authorized test account and synthetic data after the change is safely available on Staging.

## Safety and release boundaries

- No Staging or Production deployment was performed.
- No database or manual SQL changes were made.
- No environment, Cron, or scheduler settings were changed.
- No real SMS or payment action was performed.
- Production remains **FROZEN / NO TOUCH**.
- No merge or deployment is included in this change of review process; promotion remains a separate explicit authorization step.
