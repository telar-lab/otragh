# Staging Issue Acceptance Matrix

**Snapshot:** 2026-12-02  
**Develop baseline observed:** `4ce82cb6825e8297321845feefa30c47faa42b2e`  
**Release authority:** [Issue #33](https://github.com/telar-lab/otragh/issues/33)

This document separates code delivery from runtime acceptance. A merged PR and green CI do not prove that the same code is deployed or verified on Staging.

## Executive status

- Issues #20–#29 have substantial implementation integrated into `develop`; they should not be reimplemented. Their remaining work is primarily Staging/runtime acceptance.
- #6 is explicitly deferred by the owner. Campaign UI/dry-run/confirm-send remains as-is; real SMS.ir bulk activation is future work and not a current release blocker.
- #30 and #31 have their principal feature implementation in `develop`, but Staging QC remains outstanding. #31 is additionally blocked by ADR-019 correction #130 / PR #131.
- PR #131 contains the ADR-019 correction and remains Draft. Full CI ran on `d7e6b579b28ffe38cda9ad3f24b4bfb275c19a21` (run #46928115698) and failed at frontend TypeScript union narrowing in `AdminDashboard.tsx:1939`. The explicit discriminant fix is in `2903f322eaaf8cf50cde981723b46f95afaa98b9`. Independent review then found a stale legacy regression test that still expected invoice tender re-selection to create a Paid payment; this contradicted ADR-019. The test now asserts that re-selecting card-to-card remains unknown and only the explicit bank-transfer confirmation endpoint creates the ledger entry, with matching AuditLog and PaymentAttempt assertions. Follow-up commits: `5fca7dfd6fa109afce0b28b552e6ae9f65dec56b` and `ad3645023150cd7d3c7c6f66501e896ccf18b445`. Latest branch head: `ad3645023150cd7d3c7c6f66501e896ccf18b445`. No Actions workflow run/checks are yet visible for the latest head. It is not merge-ready.
- PR #129 has successful CI on head `ff63de6e3db161129b999e627f8b6d57e822dc4c`, but remains Draft/unmerged. Reconcile and rerun CI if its head changes after #131.
- No Staging package, workflow dispatch, deployment, runtime operation, DB migration, SMS send or payment operation was performed in this snapshot. Production remains FROZEN / NO TOUCH.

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
| [#31 Customer source/Snappfood/card-to-card](https://github.com/telar-lab/otragh/issues/31) | Qolzam | Main feature integrated through PRs #78/#88/#90. PR #90's implicit Paid settlement conflicts with ADR-019 Option B. | **Feature baseline integrated; blocked by #130/#131 and Staging QC.** | Corrected explicit confirmation must pass CI/review and merge. Then verify source/notes privacy, Snappfood order snapshot, explicit Admin confirmation, exact amount and paid-ledger reporting on Staging. |
| [#130 ADR-019 settlement correction](https://github.com/telar-lab/otragh/issues/130) | Qolzam | [PR #131](https://github.com/telar-lab/otragh/pull/131) contains explicit Admin confirmation, order lock, atomic Payment/reconcile/audit, lifecycle/edit serialization, UI, ledger-derived totals, regression/concurrency tests and docs. Initial full CI #46928115698 failed at `AdminDashboard.tsx:1939` due to TypeScript union narrowing; fix commit `2903f322eaaf8cf50cde981723b46f95afaa98b9`, payment-comment correction, and the corrected legacy regression test are on the branch; latest head is `ad3645023150cd7d3c7c6f66501e896ccf18b445`. | **Implementation on PR branch; new-head CI pending. Not merged. Release blocker.** | Confirm an automatic full CI run on the exact new head and pass all gates; then final review. Legacy Paid rows are not proof of receipt. |
| [#132 Legacy ledger audit](https://github.com/telar-lab/otragh/issues/132) | Qolzam | Separate read-only audit issue opened by ADR-019 work. | **Awaiting owner-authorized query scope; no DB access.** | Owner must approve exact environment and read-only query window. No Production access/export, PII, updates, backfill, reversal or refund. |
| [#33 Staging release/QC](https://github.com/telar-lab/otragh/issues/33) | Release gate | Authoritative exact-SHA release sequence. | **Blocked.** | Resolve #130; reconcile #129; build exact package; inspect manifest; run read-only release-scoped DB preflight; obtain owner approval bound to exact `deploy/staging` SHA; then approved deploy and runtime/QC. |

## Required release sequence

1. Complete PR #131 on a stable head; full backend/frontend/security/MySQL-InnoDB CI must pass; perform final review.
2. Reconcile PR #129 with the resulting Develop SHA. Its prior CI success is not transferable if its head changes.
3. Build the package using the approved backend Staging publisher only. The historical standalone frontend publisher is not the approved Staging publisher.
4. Verify package source SHA, package SHA and manifest; perform exact-release read-only DB preflight.
5. Obtain explicit owner approval bound to the exact 40-character `deploy/staging` SHA. Approval is not reusable for a different SHA.
6. Only then perform separately authorized Staging deployment. Verify `release.json`, `/up`, `/api/v1/meta`, runtime identity and health.
7. Run controlled QC for #20–#32 as applicable. Transaction SMS remains operator-initiated/test-number-only; Zibal remains Sandbox/mock-only; no campaign sends.
8. Keep Production FROZEN / NO TOUCH. No real-money payment, Production DB operation or historical ledger correction is included.

## Status vocabulary

- **Code complete:** implementation is integrated into Develop and supported by CI evidence.
- **Staging QC pending:** live runtime behavior has not been demonstrated on the currently deployed Staging SHA.
- **Release blocker:** publishing before resolution would violate an accepted product, financial or security contract.
- **Deferred:** owner explicitly postponed the work; it is outside this release's acceptance scope.

This matrix is a control document, not deployment authorization. Update it only with evidence tied to exact PR heads, merge commits, package SHAs and Staging runtime observations.
