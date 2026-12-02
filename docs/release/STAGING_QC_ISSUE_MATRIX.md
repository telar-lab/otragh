# Staging Issue Acceptance Matrix

**Snapshot:** 2026-12-02  
**Develop baseline observed:** `39ed8a9e9dbec5e008027fb6ea80090fbd7bd89c`  
**Release authority:** [Issue #33](https://github.com/telar-lab/otragh/issues/33)

This document separates code delivery from runtime acceptance. A merged PR and green CI do not prove that the same code is deployed or verified on Staging.

## Executive status

- Issues #20–#29 have substantial implementation integrated into `develop`; they should not be reimplemented. Their remaining work is primarily Staging/runtime acceptance.
- #6 is explicitly deferred by the owner. Campaign UI/dry-run/confirm-send remains as-is; real SMS.ir bulk activation is future work and not a current release blocker.
- #30 implementation is integrated; transactional SMS behavior still requires the controlled Staging QC described below.
- #31 is owner-accepted and closed. The owner confirmed the actual Snappfood flow: order flag identifies the source, payment method is `online` with provider `Snappfood`, and the invoice is Paid when the customer pays at order time. Periodic Snappfood merchant payouts are not per-order reconciliation events.
- #130 and #132 are closed as not planned because they were based on the superseded assumption that Snappfood customer payment had not yet been received.
- PR #131 is closed without merge. Its explicit manual-confirmation endpoint, extra reconciliation workflow and related UI must not be merged or deployed.
- PR #129 merged into `develop` as `39ed8a9e9dbec5e008027fb6ea80090fbd7bd89c` after full CI run #46921411021 passed. This only changes Staging build flags/docs; it does not dispatch a release or prove the new package is live.
- No Staging package/deployment was performed by this documentation update. Production remains FROZEN / NO TOUCH.

## Issue matrix

| Issue | Owner | Implementation / evidence | Disposition | Remaining acceptance |
|---|---|---|---|---|
| [#6 Campaign SMS](https://github.com/telar-lab/otragh/issues/6) | Qolzam | Campaign UI/code supports recipient selection, dry-run, confirmation and per-recipient tracking per source audit. | **Deferred — future phase; not a current blocker.** | No further UI/API work now. Real SMS.ir bulk line, credit, provider configuration and live delivery verification are postponed. No campaign/bulk sends during current QC. |
| [#20 Admin session](https://github.com/telar-lab/otragh/issues/20) | Qolzam | PRs #119/#120 merged; CI #46711907555 passed. Admin-only 14-day rolling remember cookie and environment validation implemented. | **Code complete; Staging runtime QC pending.** | Verify private env uses database sessions, exact APP_URL-scoped SESSION_DOMAIN, matching SANCTUM_STATEFUL_DOMAINS, secure cookie attributes, 24-hour persistence and restart/deploy persistence. Do not expose or alter private env. |
| [#21 Order/POS idempotency](https://github.com/telar-lab/otragh/issues/21) | Qolzam | PR #80/#121 merged; CI #46715193095 passed. Customer order creation commits atomically; payment start is separate. | **Code complete; Staging QC pending.** | Same-key replay, changed-payload conflict, concurrent POS/customer submissions, quote single-use and separate payment initiation via Sandbox/mock. |
| [#22 Admin login rate limits](https://github.com/telar-lab/otragh/issues/22) | Qolzam | PR #122 merged; CI #46717797782 passed. Per-IP/account limits and generic 429/Retry-After implemented. | **Code complete; Staging security QC pending.** | Verify shared DB cache, 10 requests/min/IP, 5 failed attempts per normalized identifier+IP/15 min, 10 per identifier across IPs/hour, IP rotation resistance, Retry-After and successful-login reset. |
| [#23 OTP abuse protection](https://github.com/telar-lab/otragh/issues/23) | Qolzam | PR #96 merged; CI #46490948382 passed. Phone/IP limits, locks, cooldown, verification cap, 429/Retry-After and encrypted async Admin recovery delivery implemented. | **Code complete; Staging queue/provider QC pending.** | Verify database queue/cache, worker/Cron execution and lock storage; then owner-controlled transactional OTP QC to test numbers only. No campaign or customer bulk SMS. |
| [#26 Zibal payment core](https://github.com/telar-lab/otragh/issues/26) | Qolzam | Integrated through PR #64 and follow-ups #78/#121/#127; CI #45876253668, #45973024342, #46715193095 and #46908479864 recorded. | **Code integrated; Sandbox matrix pending.** | Verify non-secret Sandbox-mode indicator; Payment Link and Online Checkout Request→redirect→callback→server Verify; duplicate/early/late callbacks, timeout/unknown, amount mismatch, Inquiry, reconciliation/manual review, ownership and reporting. Scheduler stays disabled. No real-money charge. |
| [#27 Orders list/summary](https://github.com/telar-lab/otragh/issues/27) | Qolzam | PR #123 merged; CI #46888509317 passed (338 backend tests / 2,000 assertions plus frontend/security/MySQL gates). | **Code complete; Staging API QC pending.** | Tehran-day boundaries, stable ordering, pagination metadata, customer/date filters, list/detail contract and summary totals against controlled fixtures. |
| [#28 Customer search/stats](https://github.com/telar-lab/otragh/issues/28) | Qolzam | PR #126 merged; CI #46907569464 passed. Normalized Persian/Arabic text/digits, phone normalization, substring search, pagination and ledger summaries integrated. | **Code complete; Staging database/search QC pending.** | Target DB engine/collation, migration/backfill, Persian/Arabic and phone variants, immediate appearance of new web customers, pagination and financial-summary consistency. |
| [#29 Dashboard range=all](https://github.com/telar-lab/otragh/issues/29) | Qolzam | PR #125 merged; CI #46891140503 passed (339 backend tests / 2,008 assertions plus frontend/security/MySQL gates). | **Code complete; Staging dashboard QC pending.** | Compare all/default/today/yesterday/7d/30d/custom against controlled data and verify Asia/Tehran boundaries. |
| [#30 Invoice SMS persistence](https://github.com/telar-lab/otragh/issues/30) | Qolzam | PRs #78/#88 integrated; CI #46442918444 passed. Latest status, last success timestamp, success count, failed-resend preservation, sent/unsent filters and pagination covered by source/tests. | **Code complete; transactional SMS QC pending.** | Verify persistence/list/detail/filter/pagination with mocks or dry-run; confirm operator-click-only dispatch. Real SMS only to owner-controlled test numbers with explicit per-test approval; no campaign/bulk sends. |
| [#31 Customer source/Snappfood](https://github.com/telar-lab/otragh/issues/31) | Qolzam | Feature work integrated through PRs #78/#88/#90; owner confirms current Staging behavior is sufficient for the present operating need. | **Owner accepted; closed 2026-12-02.** | No additional Snappfood card-to-card reconciliation feature. Current rule: Snappfood source flag + `online`/Snappfood provider + Paid at customer payment time. |
| [#130 ADR-019 settlement correction](https://github.com/telar-lab/otragh/issues/130) | Qolzam | Owner clarification established that the assumed Snappfood manual bank-confirmation lifecycle does not match the business process. | **Closed as not planned 2026-12-02.** | No endpoint, manual reconciliation UI, reconcile attempt or legacy ledger audit is required for Snappfood. |
| [#132 Legacy ledger audit](https://github.com/telar-lab/otragh/issues/132) | Qolzam | Audit proposal depended on the superseded assumption that previous Snappfood Paid rows might be false settlements. | **Closed as not planned 2026-12-02.** | No historical Production query, export, correction or backfill is required. |
| [#33 Staging release/QC](https://github.com/telar-lab/otragh/issues/33) | Release gate | Authoritative exact-SHA release sequence. PR #129 is merged into `develop`; owner accepted #31; #130/#132 are no longer blockers. | **Open — release and behavioral QC pending.** | Verify current source/package/runtime SHAs; perform exact-SHA read-only DB preflight; obtain owner approval bound to the exact `deploy/staging` SHA before any action that can publish to the Staging runtime; then run the remaining controlled QC. |

## Required release sequence

1. Do not merge PR #131; it is closed without merge because its proposed Snappfood workflow is not part of the accepted product behavior.
2. PR #129 is merged at `39ed8a9e9dbec5e008027fb6ea80090fbd7bd89c`; its CI passed on the exact PR head.
3. Build the package using the approved backend Staging publisher only. The historical standalone frontend publisher is not the approved Staging publisher.
4. Verify package source SHA, package SHA and manifest; perform exact-release read-only DB preflight.
5. Obtain explicit owner approval bound to the exact 40-character `deploy/staging` SHA. Approval is not reusable for a different SHA.
6. Only then perform separately authorized Staging deployment. Verify `release.json`, `/up`, `/api/v1/meta`, runtime identity and health.
7. Run controlled QC for the still-open feature/security issues as applicable. Snappfood POS is treated as an online Snappfood payment and is not subject to manual bank confirmation. Transaction SMS remains operator-initiated/test-number-only; Zibal remains Sandbox/mock-only; no campaign sends.
8. Keep Production FROZEN / NO TOUCH. No real-money payment, Production DB operation or historical ledger correction is included.

## Status vocabulary

- **Code complete:** implementation is integrated into Develop and supported by CI evidence.
- **Staging QC pending:** live runtime behavior has not been demonstrated on the currently deployed Staging SHA.
- **Release blocker:** publishing before resolution would violate an accepted product, financial or security contract.
- **Deferred:** owner explicitly postponed the work; it is outside this release's acceptance scope.

This matrix is a control document, not deployment authorization. Update it only with evidence tied to exact PR heads, merge commits, package SHAs and Staging runtime observations.
