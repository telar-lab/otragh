# Staging Release & Quality Checkpoint — 2026-12-06

## Executive status

**Current Staging package identity and basic backend health: PASS by owner-supplied runtime evidence. Functional smoke: PARTIAL PASS. Payment settlement: NOT TESTED. Desktop QA: PENDING. Production: FROZEN / NO TOUCH.**

## Exact repository and release evidence

- Repository: `telar-lab/otragh`.
- Current Develop HEAD at checkpoint: `1ff748a288e23055334a16c0139675a5665cfde2`.
- Official Backend CI and cPanel release workflow #146 / run `47576082332`: **SUCCESS**, event `workflow_dispatch`, source ref `develop`, exact source SHA above.
- Staging package branch HEAD: `d2df8b106554f206f086fefc98bc570c5abc8954`.
- `public/release.json`: source commit `1ff748a288e23055334a16c0139675a5665cfde2`, source ref `develop`, build run `47576082332`, built at `2026-12-05T22:19:49Z`.
- Owner reports both read-only Staging DB preflight counts were zero and private Staging environment approval was bound to this exact package SHA. No private environment values were requested or recorded.
- Owner confirms Staging Cron Poller row 1 was restored to its original command and `* * * * *` schedule. Staging Scheduler/Queue rows were not changed. Production Cron was not touched.
- Owner supplied `/release.json`, `/up` = `Application up`, and healthy `/api/v1/meta` output. Backend reports API version `1.0.0`, timezone `Asia/Tehran`, display money unit `toman`.
- These are owner-supplied runtime responses. They do not independently prove the active cPanel release marker, the exact frontend asset hashes served to the browser, or full application behavior.

## Owner-reported mobile Staging smoke — 2026-12-06

Repeated iPhone/mobile-browser testing was reported across multiple attempts:

| Scenario | Status | Evidence / qualification |
|---|---|---|
| Admin login, logout, re-login | PASS with one transient anomaly | Repeated cycles generally succeeded |
| Admin data loading | PASS | Owner reports complete data load |
| Create invoice | PASS | Owner completed flow |
| Create customer | PASS | Owner completed flow |
| Invoice SMS send | PASS as owner-reported | Provider delivery diagnostics not independently inspected |
| Create payment gateway link | PASS | Link creation succeeded |
| Open actual gateway payment page | PASS | Redirect/page opened successfully |
| Complete payment and server-side verification | NOT TESTED | Owner explicitly did not pay; no settlement/callback/verify claim |
| Create food categories and menu items | PASS | Owner completed flows |
| Refresh invoice form after selecting customer/items | PASS | Selected data remained after refresh |
| Customer login and storefront order creation | PASS | Owner completed order flow |
| Customer account data synchronization | PASS | Owner reports current account data |
| Transient `session is not valid` on login page | OBSERVED ONCE / UNREPRODUCED | Refresh + retry succeeded; did not recur in later repeated tests; cause unknown |
| Desktop/laptop smoke | PENDING | Owner plans to test when laptop is available |

The session message is a one-off anomaly, not a confirmed defect and not proven fixed. Do not diagnose it by guess or change code without reproducible evidence. Prefer automated auth/session regression and the existing Staging Admin Auth smoke workflow.

## Automated quality and delivery policy — new mandatory rule

The project policy is now being formalized: no feature, fix, refactor or configuration change may be merged into Develop or published to Staging without appropriate automated tests and successful CI on the exact SHA.

- Test-first is mandatory: Bug = reproducing regression test first; Feature = acceptance tests before implementation.
- CI must run for every Pull Request and every Push to `develop`, without path filters.
- Staging publishing must run all quality gates before packaging/publishing; a failed test blocks the release.
- No weakening/skipping/removing tests, assertions, secret scans, security gates or dependency audits to obtain a green result.
- Each change must include tests at the appropriate layer (PHPUnit/API, frontend unit/component, browser E2E/Playwright, DB/MySQL integration, payment/SMS mocks/contracts).
- CI success is not Staging runtime acceptance and does not authorize Production.
- All AI agents must read root `AGENTS.md` and `docs/operations/QUALITY_GATE_POLICY_FA.md`, perform implementation and automated testing themselves, and document evidence.
- No agent may routinely ask the owner to open F12 or inspect Console/Network/HAR/Cookies/Tokens. Agents must use CI, automated browser tests, API tests, safe Staging diagnostics and sanitized logs first.
- Branch protection/rulesets must require the CI check before merge. Issue #39 remains the governance dependency until an authorized Owner/Admin enables and verifies required checks; until then CI runs, but GitHub does not technically block a merge with pending/failed checks.

## Open acceptance and limits

- Mobile functional smoke is encouraging and owner-reported, but does not close all open Issues or replace issue-specific acceptance.
- Payment-link creation and gateway redirect are accepted; actual payment, callback, server verification, settlement, retry/idempotency and reconciliation remain untested.
- Desktop/laptop layout and browser smoke remain pending.
- The one-off session anomaly remains monitor-only unless reproduced; automated session regression should be used.
- Do not close Issues solely because CI or a generic smoke test passed; match each Issue's own acceptance criteria.
- PR #32 Develop→Main remains **BLOCKED — DO NOT MERGE** until Main-only history is inventoried and reconciled.
- Issue #39 branch protection / required CI checks remains an Owner/Admin action.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**.

## Next actions

1. Add mandatory all-PR/all-Develop CI triggers and the cross-agent quality policy to the repository; validate via PR CI and post-merge CI.
2. Require the Backend quality check in GitHub branch protection/rulesets through an authorized Owner/Admin, tracked under Issue #39.
3. Continue repository Issue/Branch audit only after refreshing live GitHub state; do not close behavior-dependent Issues without exact acceptance evidence.
4. Complete desktop smoke when owner has laptop access; keep the request to simple user-visible behavior only, never DevTools.
5. Test payment lifecycle with Zibal Sandbox/mocks and no real-money charge before claiming end-to-end payment acceptance.

## Safety boundary

No Production files, DB, Cron, secrets, release branch or deployment were changed. No real payment was made. No manual database writes/migrations were performed.
