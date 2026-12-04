# Otragh execution and release checkpoint — 2026-12-04

## Purpose

Conversation-independent checkpoint for the current Staging stabilization and Production release decision. This record distinguishes confirmed repository/CI facts from owner-reported runtime results and outstanding acceptance gates.

## Current repository baseline

- Repository: `telar-lab/otragh`.
- Develop HEAD at checkpoint creation: `3380995a5cad1b1a52a9bb413635b069f7143145`.
- This includes documentation-only PR #173, squash-merged as `3380995a5cad1b1a52a9bb413635b069f7143145`.
- PR #173 CI run: [47379045750](https://github.com/telar-lab/otragh/actions/runs/47379045750), completed successfully.
- Post-merge Develop quality run: [47381576868](https://github.com/telar-lab/otragh/actions/runs/47381576868), observed IN_PROGRESS at checkpoint time. Recheck before any release packaging.
- The previous successful Staging release manifest supplied by owner identified source SHA `e80a738fa2b9121bbf75302ee7bb1a408cab3b34`, ref `develop`, build run `47365592891`. The current Deploy/Staging package branch previously identified was `730447b59425b09ed1b3c9dcfc50b628c5e8d859`. Do not assume the live release changed after that observation without a fresh manifest/active-release check.

## Checkout status

- Owner confirms the immediate checkout rejection was resolved after correcting the Staging store availability setting.
- The error `Online ordering is currently unavailable` is the store availability guard, not proof of a Zibal failure.
- Issue #109 remains open pending end-to-end owner acceptance: quote → order create → payment initiation → Zibal Sandbox callback/verification → customer account order/payment history, plus failure/retry cases.
- Issue #109 received an owner-confirmation comment on 2026-12-04; do not close based solely on the store setting being corrected.

## Deferred product work — scheduled pre-orders and SMS lifecycle

- Tracked in [Issue #174](https://github.com/telar-lab/otragh/issues/174).
- This work is explicitly outside the current release stabilization scope.
- Current store-open state must govern immediate orders only. Future-dated order eligibility must be evaluated using the chosen fulfillment date/time slot, schedule exceptions, cutoff, lead time, capacity, inventory and fulfillment policy.
- Scope includes business calendar, holidays/exceptions, pickup/delivery slots, concurrency-safe capacity reservation, payment/reservation expiry, admin fulfillment operations, customer order history, rescheduling/cancellation and automated tests.
- SMS lifecycle should be event-driven: received, payment confirmed, accepted, preparation started where useful, ready, handed to courier/out for delivery, completed, and exception events. Delivery must be idempotent, logged and retryable; messages must reflect actual persisted order/payment state.
- Open design decisions include separate pickup/delivery calendars, slot capacity model, booking horizon, payment timing, unpaid reservation expiry, staff rescheduling policy, and SMS provider/sender/template configuration.

## Pull request and branch inventory snapshot

- GitHub PR listing returned 109 PR records across two pages: 76 merged, 32 closed without merge, and one open PR (#32).
- PR #32 targets `main` from `develop` and must not be merged blindly.
- Current comparison at checkpoint: `main...develop` is `diverged`, Develop ahead by 639 commits and behind by 12 commits, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. The 12 Main-only commits require explicit inventory/reconciliation.
- Branch listing returned 116 branches across two pages. This is an inventory count, not proof that every branch has been ancestry-audited or safely deleted. Preserve branches until their commits are mapped to merged PRs or otherwise classified.
- No blanket branch deletion or force update is authorized.

## Open issue snapshot

At checkpoint time GitHub returned 36 open issues, including the new #174. Important Staging/release candidates include:
- #109 customer storefront checkout / end-to-end order payment acceptance.
- #158 dashboard date-range behavior.
- #159 Admin unavailable menu visibility.
- #160 Admin tabs-strip scrolling/layout.
- #162 Laravel security/dependency upgrade verification.
- #37 Zibal provider round-trip.
- #36 SMS provider/configuration verification.
- #31 Snappfood POS payment/source behavior.
- #30 invoice SMS status/history.
- #26 Zibal/payment core.
- #43 customer online checkout payment lifecycle.
- #82 POS tender settlement.
- #83 customer invoice/payment/session lifecycle.
- #33 Staging full QC.
- #39 release branch protection and required checks.
- #138 QR landing page integration.
- #115 payment return URL.
- #111 protected deep-link behavior.
- #97 invoice edit reason handling.
- #114 hierarchical route access policy.
- #174 scheduled pre-orders (deferred; not a current release blocker).

Issue states must be evaluated against each issue's acceptance criteria. A merged PR or passing CI does not constitute live Staging acceptance.

## Staging acceptance gates

1. Recheck post-merge Develop CI for exact SHA `3380995a5cad1b1a52a9bb413635b069f7143145`.
2. Read the current Staging `/release.json` and active cPanel release marker. Record source SHA, source ref, workflow run, package SHA, and active release ID separately.
3. Verify runtime health endpoints `/up` and `/api/v1/meta`, plus homepage and asset cache headers.
4. Run owner-led browser QC for #158/#159/#160 on supported browsers. Prior evidence: iPhone/Safari appeared PASS after hard reload, while macOS/Firefox had a stale-content discrepancy; do not globally close without retest.
5. Complete customer checkout on Staging: customer authentication/session, quote, order create, payment start, Zibal Sandbox callback/verify/inquiry, payment/order state, account history, failed payment and retry/idempotency.
6. Verify SMS (invoice and relevant order events) with provider configuration, delivery logs and failure/retry behavior; do not send real customer messages during test.
7. Verify POS cash/card-reader, Snappfood online/paid classification and ledger, customer account isolation/session continuity, payment links, QR /255, dashboard/report date ranges, and admin permissions.
8. Verify migrations and Staging-only DB preflight against the exact package SHA. Do not expose credentials or execute destructive SQL.
9. Close issues only when their own acceptance criteria have evidence; update issue comments and this checkpoint with test date, exact package SHA and sanitized evidence.

## Production gate — blocked

Production remains **FROZEN / NO TOUCH**.

Do not promote until all of the following are true:
- exact Develop SHA and Staging package SHA are known;
- post-merge CI and all required security/test workflows pass;
- live Staging identity/health and behavioral acceptance pass;
- all release-blocking issues are closed or explicitly waived by the owner;
- the 12 Main-only commits are inventoried and reconciled; PR #32 is safely mergeable;
- deployment, migration, rollback and monitoring plan are reviewed;
- owner explicitly approves the exact Production SHA and deployment action.

A general request to eventually publish is not a substitute for approval bound to the exact SHA after the above gates pass.
