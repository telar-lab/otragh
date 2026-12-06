# Staging Release and QC Checkpoint — 2026-12-04

## Executive status

**Staging package built and preflight-approved; live activation and runtime QC are NOT YET VERIFIED. Production is NOT READY for promotion.**

- Develop source SHA: `52530e744c7360a5ff82fb78b2c2497727dafe67`.
- Develop Backend CI #730 / run `47339630108`: SUCCESS on the exact Develop SHA.
- Official Backend Staging workflow #141 / run `47345985253`: SUCCESS on the exact Develop SHA.
- `deploy/staging` package commit SHA: `cd594d7e7d84e72822129ee27a222b1806202248`.
- `release-manifest.json` and `public/release.json` both identify source `52530e744c7360a5ff82fb78b2c2497727dafe67`, ref `develop`, build run `47345985253`.
- Identity distinction: the Git commit/package SHA on `deploy/staging` is `cd594d7e7d84e72822129ee27a222b1806202248`; the manifest `release_id` and `source_commit` are the source Develop SHA `52530e744c7360a5ff82fb78b2c2497727dafe67`. At runtime, the cPanel active release marker should identify the package SHA, while `/release.json` should report the source SHA and build run.
- Owner confirmed both read-only Staging DB preflight query results were zero and saved `OTRAGH_DB_PREFLIGHT_APPROVED=true` plus `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=cd594d7e7d84e72822129ee27a222b1806202248` in the private Staging shared environment.
- Owner confirmed the Staging poll/deploy Cron row was restored to its canonical combined poller/prune command with schedule `* * * * *`. This is owner-reported; no independent cPanel inspection is claimed.
- The connected browser could not retrieve `https://dev.otragh3.ir/release.json`, `/up`, or `/api/v1/meta`. Therefore the live active release identity, HTTP health and API metadata have not been independently verified in this checkpoint.
- No Production files, database, Cron, secrets, release branch or deployment were changed. Production and `deploy/production` remain **FROZEN / NO TOUCH**.

## Current implementation evidence

- Issues #158, #159 and #160 have code fixes merged through PRs #161, #164 and #165; CI passed. They remain open until owner-led Staging behavior checks pass.
- Issue #109 storefront order-creation regression was fixed through PR #167, merged to Develop at `b03ebcc17c4a9619518f1cee8cc2ffa2c0b22b19`; dedicated red/green test evidence and PR/post-merge CI passed. It remains open until the new package is active and all three order methods are verified on Staging.
- Laravel framework security upgrade to v13.45.0 is integrated through PR #163 and CI passed. Issue #162 remains open until the Staging runtime is verified.
- Snappfood behavior fix is integrated through PR #139; Issue #31 remains open for Staging verification.
- QR landing page `/255` was ported through PR #142; Issue #138 remains open for Staging path/asset/responsive verification. Do not restore `/256`.
- The successful build and CI are not substitutes for live runtime verification or owner acceptance.

## Remaining Staging gates

### A. Runtime identity and health — first priority

- [ ] In a browser, open `https://dev.otragh3.ir/release.json`; confirm `source_commit=52530e744c7360a5ff82fb78b2c2497727dafe67`, `source_ref=develop`, and `build_run_id=47345985253`.
- [ ] In cPanel, read the active `.otragh-release` marker / active release directory and confirm the package release SHA is `cd594d7e7d84e72822129ee27a222b1806202248`. Do not infer this from the manifest's `release_id`.
- [ ] Confirm `https://dev.otragh3.ir/up` returns the expected healthy response.
- [ ] Confirm `https://dev.otragh3.ir/api/v1/meta` returns the expected API metadata/version.
- [ ] If any identity or health check differs, stop behavioral QC and do not attempt manual deployment, migration, or database edits.

### B. Owner-led regression checks on the exact active package

- [ ] #158 Dashboard date filter: exact one-day filter, inclusive custom range, explicit Apply behavior, matching metrics and order list, Today/Yesterday and invalid/reversed range handling.
- [ ] #159 Menu availability: unavailable item remains visible/editable in Admin, is excluded from storefront and POS ordering, and reappears after re-enable without recreation.
- [ ] #160 Admin tabs: no vertical scrollbar at desktop/mobile sizes; horizontal scrolling, close/reorder, focus and active state remain usable.
- [ ] #109 Checkout/order creation: cash, POS/card-reader and online each create exactly one order; order creation is separate from online payment initiation. Use synthetic data; no real charge.
- [ ] #162 Confirm Laravel v13.45.0 Staging runtime compatibility and expected health.
- [ ] #31 Verify Snappfood source/provider/payment snapshot behavior; do not perform per-order manual card-to-card reconciliation.
- [ ] #37 / #26 / #43 Verify payment-link and online checkout lifecycle only with Zibal Sandbox or mocks: start, redirect, callback, server-side verify, status, retry, ownership, idempotency, duplicate/early/late callbacks, amount mismatch, timeout and reconciliation.
- [ ] #56 Verify Zibal vs card-to-card choice, private receipt submission, pending-review state and authorized operator approval.
- [ ] #82 Verify cash, physical card-reader attestation, Snappfood and card-to-card distinctions across POS, Sales History, Dashboard and reports.
- [ ] #83 Verify customer invoice, payment history, account synchronization, session continuity and cross-customer privacy.
- [ ] #36 / #30 Verify invoice SMS status persistence/filtering and delivery diagnostics. Any real SMS must be separately approved per test and sent only to an owner-controlled test number; no bulk/campaign sends.
- [ ] #79 POS cart/customer persistence after refresh.
- [ ] #97 Persian/English invoice edit reasons.
- [ ] #111 protected deep-link return behavior and guest access.
- [ ] #114 route/access policy behavior.
- [ ] #115 customer return URL through payment reservation/callback.
- [ ] #138 `/255` QR landing page path, asset, RTL/Persian content and responsive rendering.
- [ ] Re-run the remaining issue-specific tests in `docs/operations/STAGING_QC_RUNBOOK_FA.md`; record sanitized evidence and the exact active package SHA.

### C. Separate governance and integration work

- Issue #39 remains open: branch protection currently reports `protected=false` for all five canonical branches. Rulesets could not be fully read through the connected API (403); no governance settings were changed. Authorized repository owner/admin action is required to configure and verify rules.
- PR #32 remains **BLOCKED — DO NOT MERGE** while Main-only commits are inventoried and reconciled. This does not block testing the Develop-based Staging package, but it remains a separate Main integration task.
- Other open issues in the #20–#23, #27–#30, #41–#43 and #49–#51 families must be dispositioned against their own acceptance criteria; do not bulk-close them merely because the package built or CI passed.

## Production decision

Production promotion is **not authorized and not yet technically ready**. Required before a separate decision:
1. Exact Staging runtime identity and health PASS.
2. Required Staging QC matrix completed with owner evidence; blocking Issues updated/closed only after their criteria pass.
3. Open implementation scope (especially payment lifecycle #43 and any unmet issue-specific acceptance) explicitly resolved or consciously deferred by the owner.
4. Issue #39 branch/ruleset governance remediated and verified by an authorized admin.
5. Main integration / PR #32 reconciled without merging divergent histories or force-updating branches.
6. Production-specific backup, preflight, release provenance, rollback and compatibility review.
7. A new, explicit owner approval bound to the exact Production release SHA and specific deployment action.

A Staging PASS does not authorize Production. No Production action may occur without the separate approval in step 7.
