## [Unreleased] - Production dependency baseline gap verified — 2026-12-01

- Checked-in Production artifact `deploy/production` source SHA `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6` (build run #44538795233, 2026-11-19) contains Symfony http-kernel v8.1.11, mailer v8.1.10, routing v8.1.11 in `vendor/composer/installed.json`; these match the five Composer advisories.
- Checked-in Staging artifact contains v8.1.12 for all three packages. Issue #53 is correctly closed (Symfony remediation on Develop/Staging); Issue #34 is correctly closed (npm production audit high=0 critical=0 on Develop, threshold unchanged).
- This is a pre-existing Production artifact security gap, not caused by the accidental one-file commit. Keep Production frozen; eventual release must include patched dependency state and pass full Staging gates plus separate owner approval.
- Live Production runtime SHA remains NOT TESTED because the host endpoints are inaccessible from the available connection.

---

## [Unreleased] - Corrected CI failure diagnosis — 2026-12-01

- Full job logs show the monitoring configuration message was a warning, followed by `Environment validation passed`; it was not the failure cause.
- Backend runs #46494390128 and #46502983543 failed at Composer audit on five Symfony advisories: http-kernel v8.1.11 (CVE-2026-133743), mailer v8.1.10 (CVE-2026-133751, CVE-2026-133755), routing v8.1.11 (CVE-2026-133746, CVE-2026-133754).
- Frontend run #46494390002 passed type-check/build and local deployment simulation, then failed `npm audit --omit=dev --audit-level=high` with 3 high and 1 critical production advisories (5 total findings including 1 moderate).
- The accidental commit changed only one source file and neither lockfile; the dependency findings are pre-existing blockers, not introduced by this commit.
- Keep audit gates intact. Investigate transitive dependency paths and apply reviewed patched lockfile updates in dedicated development changes; do not blindly run `npm audit fix` or suppress audits.

---

## [Unreleased] - Accidental main commit impact audit — 2026-12-01

- Confirmed commit `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` changed exactly one file on `main`: `src/utils/adminOrderEdit.ts` (61 additions). The file is still present on `main`; correction is not complete.
- Draft PR #101 proposes only deleting that file; remains open/unmerged. Its CI run #46502983543 passed frontend type-check/build but backend quality is blocked by the readiness-environment gate for `/api/v1/health/ready`.
- The accidental push triggered backend run #46494390128 and frontend run #46494390002. Both failed before package/publish; all package and deploy-branch publish steps were skipped.
- Production promotion workflow is manual-only (`workflow_dispatch`) and requires a full Staging SHA; the push to `main` did not trigger it.
- Production deployment ref remains `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`; Production release manifest source remains parent SHA `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`, build run #44538795233 (2026-11-19). The accidental helper file is absent from `deploy/production`.
- GitHub artifact/ref evidence: **PASS — accidental commit was not included in the currently checked-in Production artifact and did not move the Production ref.** Live Production host endpoints were inaccessible: runtime SHA remains **NOT TESTED / BLOCKED**.
- No merge, deployment, workflow dispatch, environment mutation, SMS, payment, or database change was performed. Keep Production Freeze and PR #32 block active.

---

## [Unreleased] - Full PR and branch inventory refreshed — 2026-12-01

- GitHub returned 55 branches and 50 PRs: 6 open (#32, #96, #98, #99, #100, #101), 44 closed (20 merged, 24 closed unmerged).
- Branch composition: 5 long-lived refs, 49 PR-specific branch heads (PR #32 uses `develop`), and one orphan `review/zibal-core-f6d35e2`.
- Existing closed-unmerged branch audit remains valid: six zero-ahead retirement candidates and 18 unique-commit stale/superseded branches. No branch deletion, force update, or mass cleanup was performed.
- All 55 branches currently report `protected=false`; Issue #39 remains blocked on GitHub ruleset/branch-protection read permissions and repository plan capability.

---

## [Unreleased] - Staging candidate drift verified — 2026-12-01

- Verified `deploy/staging` package manifest and `public/release.json`: source/release SHA `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, build run #46421014372, built at `2026-11-30T12:42:13Z`.
- Current Develop HEAD `05b367ca527d0f8198e0977f94a85f3192f06b9b` is 61 commits ahead and 0 behind the packaged source; comparison reports 49 changed files.
- Issue #33 updated with this exact evidence. No Staging workflow dispatch occurred. Complete the release audit, integrate approved work, choose and review one exact candidate SHA, then obtain explicit owner approval before Staging deployment.
- Production remains frozen.

---

## [Unreleased] - Repository refresh and PR #101 CI diagnosis — 2026-12-01

### Live repository refresh
- Current refs: `develop=05b367ca527d0f8198e0977f94a85f3192f06b9b`, `main=e47592ee2c8079e9340aaa70aee4fb5f2611ca31`, `deploy/staging=c2f9afcac46ff8c8e9194f7971ded76a73032b05`, `deploy/frontend=bf0df69ced065935a4b543178c9c3fbc9203d709`, `deploy/production=68ca2ec99a337a714b353e9ebd362bf2b5e5963c`.
- Branch inventory refreshed: 55 branches. Open PRs: #32, #96, #98, #99, #100 and #101. #32 remains blocked; the other five are Draft. No merge or deployment performed.
- PR #96, #99 and #100 latest recorded full CI runs remain successful on their exact heads (#46490948382, #46490301218 and #46495739371 respectively). Runtime Staging acceptance remains outstanding.
- PR #98 is docs-only; the latest continuity snapshot was refreshed on its branch.

### PR #101 corrective CI evidence
- PR [#101](https://github.com/telar-lab/otragh/pull/101) remains Draft and unmerged; head `f5b98cecc1497997cfb8fd727e1a95efc89378c0`.
- Backend quality run [#46502983543](https://github.com/telar-lab/otragh/actions/runs/46502983543): frontend type-check and production frontend build passed; backend quality failed at the readiness-environment gate because `OTRAGH_MONITORING_TOKEN` or `OTRAGH_MONITORING_ALLOWED_IPS` must be set for `/api/v1/health/ready`.
- This failure is an environment/CI readiness configuration gate and is not evidence that the one-file deletion caused a code regression. No secrets were requested or exposed.
- PR conversation was updated with the sanitized diagnosis. No merge, Staging deployment, Production action, or runtime mutation occurred.

### Release governance blockers
- Issue #33 remains the Staging release gate; its criteria require all relevant changes integrated, exact packaged Develop SHA matching `deploy/staging` and `/release.json`, health checks, and owner-led flow QC.
- Issue #39 remains open. Branch listing currently reports all 55 branches as `protected=false`; ruleset read returns HTTP 403 (repository plan limitation), and branch-protection read returns HTTP 403 (integration permission limitation). No branch-protection settings were changed.
- Absolute Production Freeze remains active. No workflow dispatch, deployment, merge, or branch deletion was performed.

---

## [Unreleased] - Absolute Production Freeze reaffirmed; corrective PR #101 opened — 2026-11-30

### Release governance
- Owner reaffirmed that **no Production deployment or mutation of any kind** is allowed until every in-scope Issue, PR, and miscellaneous branch is audited and finalized, all approved changes are integrated, the complete release is deployed and fully tested on Staging, and a final readiness report is reviewed.
- Any Production action requires a separate explicit owner approval after the Staging gates pass. Development authorization is not Production authorization.
- PR #32 remains blocked. No Production workflow dispatch, deployment, merge/promotion, environment/configuration/secret/database/migration change is permitted during the freeze.

### Accidental main commit correction
- Created branch `revert/accidental-main-admin-order-edit-2026-11-30` from current `main` and deleted only `src/utils/adminOrderEdit.ts` on that branch.
- Opened Draft PR #101: https://github.com/telar-lab/otragh/pull/101
- Head `f5b98cecc1497997cfb8fd727e1a95efc89378c0`; base `main` remains `e47592ee2c8079e9340aaa70aee4fb5f2611ca31`.
- One file / 61 deletions. No merge or direct `main` mutation occurred. No PR workflow runs were returned for this draft at snapshot time.
- The intended implementation remains on Issue #97 / PR #100 branch. No Staging or Production release occurred.

---

## [Unreleased] - Issue #97 multilingual invoice reason QC passed — 2026-11-30

### Issue #97 / PR #100
- Test-first red phase confirmed by initial TypeScript failure before helper implementation.
- Implemented Unicode code-point validation (3–500), neutral language copy, and distinct frontend mapping for 422 reason validation, 422 non-editable order/payment state, and 409 stale version.
- Backend tests confirm Persian, English and mixed reasons are accepted and exact trimmed text persists in audit/history; blank/length boundaries, non-editable paid invoice and stale-version no-mutation covered.
- Full CI run #46495739371 passed: frontend type-check/tests/build, Pint/PHPStan, 310 Backend tests / 1,769 assertions, MySQL idempotency 4 tests and payment concurrency 1 test.
- Exact intermittent Staging rejection remains unreproduced; no root cause claimed. PR #100 remains Draft and Issue #97 open pending sanitized runtime evidence.

### Main branch incident
- Accidental file commit `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` remains on main; both triggered workflows failed before packaging/publish. Deploy refs unchanged; no Staging/Production release. Revert requires explicit owner approval.

---

## [Unreleased] - Issue #97 test-first implementation and main incident record — 2026-11-30

### Issue #97 / PR #100
- QC Bug Report classified and investigated. Static code shows no Persian-only backend rule; UI wording was misleading and error mapping collapsed reason vs order eligibility errors.
- Test-first PR #100 added backend tests for English/mixed reason persistence, 3/500 boundaries, whitespace, non-editable state and stale version 409; frontend tests cover Unicode codepoint validation and distinct error mapping.
- Test-only CI #46494047008 failed at TypeScript because the planned helper was absent (expected red state). Implementation is on branch `fix/issue-97-invoice-edit-reason-2026-11-30`; current CI #46494988032 in progress.

### Critical main branch incident
- Accidental file commit `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` landed on `main` after a create-file call omitted the branch parameter.
- Backend run #46494390128 failed backend quality before packaging; frontend run #46494390002 failed high-severity dependency audit before packaging.
- Verified `deploy/staging`, `deploy/frontend`, and `deploy/production` refs did not move. No Staging/Production release occurred.
- No further main/deploy mutation. Revert requires explicit owner approval.

---

## [Unreleased] - Closed branch content mapping — 2026-11-30

### Closed-unmerged branch review
- Six branches have zero unique commits vs current Develop: PR #63, #62, #61, #59, #57, #54.
- Reviewed the 18 closed-unmerged branches with unique commits:
  - #76/#75/#74 old Q1–Q6 preflight superseded by PR #77.
  - #73/#72/#71 reconciliation scheduler/guard superseded by PR #64; current console route matches.
  - #70/#69/#68/#67 customer-source/Snappfood work superseded by PRs #78/#90; old tests allowing settled Snappfood order tender edits conflict with current protections.
  - #66/#65 invoice SMS persistence superseded by PR #78; old unpaid-online rejection test conflicts with current manual-send policy; current tests add concurrency/privacy coverage.
  - #60/#55/#52 older reconciliation/callback/D1 core superseded by PR #64; #55 tests superseded by current broader callback tests; #52 only has old composer.lock delta.
  - #48/#45 old Zibal hardening superseded by PRs #46/#64; #47 is unrelated connector smoke-test material with an extra public image/index artifact.
- All 24 closed-unmerged branches are retirement candidates, not merge candidates. No branch was deleted or force-updated.

### Orphan branch
- `review/zibal-core-f6d35e2` is 1 ahead / 439 behind Develop and contains older Zibal/Zarinpal logic. Its old classification fails to keep refund/reversal/configuration cases in review, unlike current Develop, and it includes Zarinpal fallback contrary to the owner's decision. No PR; do not merge or delete.

---

## [Unreleased] - Repository branch and PR inventory — 2026-11-30

### Inventory
- GitHub REST returned 53 branches and 48 PRs.
- Four PRs open (#32, #96, #98, #99); 44 closed (20 merged, 24 closed unmerged).
- Branch mapping: 5 long-lived refs, 47 PR-head refs (including #32's develop head), and one orphan branch `review/zibal-core-f6d35e2`.
- Of 24 closed-unmerged PR branches, six have zero unique commits against current Develop (#63, #62, #61, #59, #57, #54); 18 contain unique commits and need content mapping before any retirement decision.
- Orphan Zibal review branch is 1 ahead / 439 behind Develop and touches Zibal/Zarinpal provider/reconciliation files. No merge/delete action; compare against merged PR #64 and the Zarinpal unsupported decision first.

### Current work
- PR #96 full CI passed (#46490948382); Staging queue/cache/worker runtime and owner-controlled OTP QC remain.
- PR #99 full CI passed (#46490301218); payment UI flags disabled in Staging workflows; no dispatch.
- PR #98 continuity snapshot updated; all PRs remain Draft except blocked PR #32 remains open.

### Safety
- No branch deletion, force update, merge, workflow dispatch, deployment, SMS, payment, migration or Production action.

---

## [Unreleased] - Full CI passed for encrypted OTP queue and payment flags — 2026-11-30

### OTP / Issue #23
- PR #96 head `75c36a5c...` passed full CI in run #46490948382: frontend type-check/tests/build, Pint/PHPStan, 315 Backend tests / 1,788 assertions, and both MySQL/InnoDB concurrency gates.
- Encrypted asynchronous admin OTP job uses identical enqueue path for known/unknown requests; dummy challenges cannot deliver. Deploy validation requires database queue/cache.
- Remaining gates are live Staging queue/cache configuration, cache_locks presence, worker Cron execution, repeated response-time samples, and owner-controlled SMS QC.

### Staging payment UI flags / Issue #33
- PR #99 head `92ecf14b...` passed full CI in run #46490301218 across frontend, backend and MySQL/InnoDB gates.
- Payment UI flags remain disabled in both Staging workflows. PR remains Draft.

### Safety
- No merge, workflow dispatch, deployment, migration, SMS, payment or private environment mutation. Production Freeze remains active.
- Live Staging release SHA, queue/cache env and worker health remain unverified.

---

## [Unreleased] - Current OTP queue validation and payment flag CI pass — 2026-11-30

### OTP / Issue #23
- PR #96 current head `75c36a5c...` implements encrypted asynchronous admin OTP delivery with identical queue-job path for known and unknown/ineligible requests; dummy challenges cannot deliver.
- Deploy validation requires database queue/cache. Run #46490602761 on prior code head passed Pint/PHPStan and 315 Backend tests / 1,788 assertions plus both MySQL/InnoDB gates, but was cancelled at workflow end after subsequent commits.
- Latest run #46490948382 on current head is in progress; only its completion can establish current CI status.

### Staging payment UI flags / Issue #33
- PR #99 current head `92ecf14b...` disables payment links, online payment and card-to-card UI flags in both Staging workflows and adds CI regression assertions.
- Full CI run #46490301218 passed on current head across frontend, backend and MySQL/InnoDB gates. PR remains Draft; Staging workflow undispatched.

### Safety
- No merge, workflow dispatch, deployment, migration, SMS, payment or private environment mutation. Production Freeze remains active.
- Live Staging queue/cache env, worker execution and served release SHA remain unverified.

---

## [Unreleased] - Encrypted OTP queue implementation and payment flag CI pass — 2026-11-30

### OTP / Issue #23
- Added `SendAdminPasswordOtpJob` implementing Laravel `ShouldBeEncrypted`; known and unknown admin recovery requests enqueue the same job.
- Dummy challenges have no linked user and cannot dispatch. Delivery requires an active admin recovery challenge and a currently verified matching admin phone.
- Deploy validation now requires database queue and database cache for cPanel worker and shared OTP request locks.
- Tests added for queue-path parity, encryption marker, dummy non-delivery, verified-admin delivery and deployment config guard.
- Current PR #96 head `7639c281...`; CI #46489637824 is in progress. Earlier green run #46485517360 applies only to the pre-queue head.

### Staging payment UI flags / Issue #33
- PR #99 disables payment links, online payment and card-to-card UI flags in Staging build workflows and adds CI regression assertions.
- Full CI passed on head `375c6653...` in run #46488560305, attempt 2. PR remains Draft; Staging workflow not dispatched.

### Release safety
- Production Freeze remains active. No merge, deploy, migration, SMS, payment or private environment mutation was performed.
- Current branch inventory: 53. Live Staging runtime SHA, health, private queue/cache settings and worker execution remain unverified.

---

## [Unreleased] - PR #96 CI pass and PR #99 payment flag guard — 2026-11-30

### OTP / Issue #23
- PR #96 CI passed on `94be924e25fa369348e82ac708d1a0f817c52ebe` in run #46485517360, including backend quality and MySQL/InnoDB concurrency gates.
- Review found the explicit timing-equivalence requirement is still not met: known admin recovery synchronously calls OTP provider fan-out; unknown/ineligible requests skip delivery. PR #96 and Issue #23 remain open/Draft.
- Repository supports database queue/cache defaults and a cache_locks migration; live Staging env/worker state remains unverified.

### Staging payment feature flags / Issue #33
- Current Develop workflows enabled payment UI flags, conflicting with owner policy.
- PR #99 proposes disabling payment links, online payment and card-to-card UI flags; its first CI run found an outdated quality-script assertion requiring payment links enabled.
- The CI assertion was corrected to require the flags disabled and to guard the standalone frontend workflow. Fresh run #46488560305 is in progress on head `375c66533537b1fe4355ad2d023fe62f1adcf4bf`.
- Staging release workflow remains undispatched; no Staging/Production deployment, SMS, payment or migration.

### Continuity
- Latest GitHub branch inventory: 53 branches. Full content/PR mapping is still incomplete.
- PR #98 execution snapshot updated with the current CI/blocker/next-step evidence.

---

## [Unreleased] - ApiResponse header forwarding PHPStan correction — 2026-11-30

### Fixed
- Corrected the header-forwarding implementation so `ApiResponse::success()` remains unchanged and only `ApiResponse::error()` passes its optional headers to the JSON response.

### Validation
- Run #46485154085 passed Pint and frontend gates but PHPStan reported one undefined `$headers` variable in the success method.
- Correction committed as `94be924e25fa369348e82ac708d1a0f817c52ebe`; new CI run #46485517360 is queued. No green result claimed.

### Safety
- Error header forwarding remains narrowly scoped; no success response behavior, OTP limits, tests or security controls were weakened.

---

## [Unreleased] - OTP retry-after header and validation fixture correction — 2026-11-30

### Fixed
- Forward original HTTP exception headers through the standardized API error response so OTP 429 responses retain `Retry-After`.
- Updated two failed-API logging test fixtures to submit a genuinely invalid phone value; valid unknown customer login requests continue to receive generic accepted responses.
- Documented `Retry-After` on customer OTP request/verify and admin password-recovery OTP request/reset in OpenAPI.

### Validation
- Run #46484383643 passed Pint but failed 7 backend tests (306 passed): five missing Retry-After headers and two stale 422 validation fixtures.
- Latest head `262741d8b2c02a6c09f26661477c5a35ed637d03`; CI run #46485154085 is queued. No green result claimed.

### Safety
- OTP limits, assertions, account-enumeration protections and security guards remain intact. No real SMS/payment or Staging/Production operation.

---

## [Unreleased] - Staging package provenance audit — 2026-11-30

### Documentation
- Read `deploy/staging/release-manifest.json` and `public/release.json`: package source/release ID is `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, build run #46421014372, built at 2026-11-30T12:42:13Z.
- Confirmed the package workflow completed successfully and current `develop` is 61 commits ahead / 0 behind that source commit.
- Clarified that raw Git comparison against `deploy/staging` is misleading because it is a packaged deployment-artifact branch; live host release.json/health/API metadata remain unverified.

### Safety
- Read-only GitHub inspection only. No workflow dispatch, deployment, database, environment, SMS or payment operation.

---

## [Unreleased] - PR #96 Pint formatting diagnosis — 2026-11-30

### Fixed
- Identified the exact failure in CI run #46476930984: Laravel Pint `class_attributes_separation` in `backend/tests/Feature/Auth/AdminPasswordResetTest.php`.
- Applied a formatting-only correction on PR #96 head `15eada3a3b7ef417231da8be1f905e568dda5ac9`; no test assertions, OTP behavior or security controls changed.

### Validation
- The original run passed frontend type-check, all 78 frontend tests and the production frontend build; backend quality gates stopped at Pint and the MySQL/InnoDB gates were skipped.
- Fresh CI run #46484383643 on the corrected head is in progress. No green result is claimed.

---

## [Unreleased] - Repository execution continuity snapshot — 2026-11-30

### Documentation
- Added `docs/operations/EXECUTION_STATUS_2026-11-30.md` as a dated, evidence-based handoff for current branch refs, PR/Issue inventory, release blockers, owner constraints and the single next action.
- Linked the current execution snapshot from `docs/AI_CONTEXT.md`.
- Recorded that `develop` and `deploy/staging` are diverged, PR #32 remains blocked, and PR #96 CI is failing; no deployment or Production change was performed.

### Safety
- Documentation-only branch based on the observed Develop SHA. No application code, database, environment, SMS, payment, Staging deployment or Production state was changed.

---

## [Unreleased] - Customer account state isolation on identity change — 2026-11-30

### Fixed
- Customer-scoped UI state is cleared when the authenticated identity changes or logs out, including invoice expansion/details, loading/errors, payment verification/retry state, profile/address fields, checkout terms and idempotency key.

### Tests
- Added a shared-device feature test covering OTP login as Customer A, cross-customer order/payment denial, logout, and OTP login as Customer B in the same browser session.

---

## [Unreleased] - Customer account isolation and session-switch regression — 2026-11-30

### Tests
- Added a feature test proving customer A cannot read customer B's order or payment-status resource, and that logout followed by OTP login as customer B returns only B's orders and payment state.

### Safety
- Test-only authentication/session coverage; no remember-window, cookie lifetime, or production authentication policy change.

---

## [Unreleased] - Payment link synchronization after external settlement — 2026-11-30

### Tests
- Added a regression proving that a public payment link is synchronized to Paid when its invoice is settled through the customer's normal checkout path, and that the admin API blocks creation of another link.

### Safety
- Test fixture only; no provider call, real payment/SMS, migration, Staging or Production operation.

---

## [Unreleased] - Customer session continuity regression coverage — 2026-11-30

### Tests
- Added a feature test proving OTP login authenticates a subsequent API request through the first-party session and that server-side logout invalidates that session.
- No session lifetime, browser-close behavior, cookie scope or remember-window policy was changed.

---

## [Unreleased] - Customer invoice payment UI synchronization — 2026-11-30

### Fixed
- A fresh payment-history response is now propagated to the parent customer invoice state, including payment status, paid/remaining amounts and server-authorized retry eligibility.
- The account-level financial summary is refreshed after payment-history reads, preventing a settled invoice from retaining a stale retry CTA in the expanded invoice view.

### Tests
- Added a regression test for applying a fresh paid ledger snapshot and immediately suppressing customer payment actions.

### Safety
- Read-only status refresh only; no payment initiation, session policy change, real payment/SMS, Staging or Production operation.

---

## [Unreleased] - Customer invoice payment history accuracy — 2026-11-30

### Added
- Customer invoice detail now loads an authenticated payment-history panel from the authoritative payment-status endpoint, showing current ledger state, invoice/paid/remaining amounts and payment attempt chronology.
- Payment attempt API records now include `attempt_type` (`request`, `verify`, `reconcile`) and stable chronological ordering.

### Fixed
- A successful gateway Request is labelled as `redirected`, not `verified`; only a successful Verify attempt is labelled as verified settlement.
- A successful Inquiry/Reconcile response with provider state `paid` is labelled as `processing` until a separate Verify confirms the exact amount. Ambiguous and review-required states remain distinct.
- Request authority values are not exposed as customer-facing reference numbers; verified reference values remain available when safe.

### Tests
- Added API regression assertions for Request → Reconcile → Verify lifecycle semantics and frontend tests for payment-history labels and formatting.

### Safety
- Customer ownership authorization and server-side ledger source of truth are unchanged. No session policy, payment initiation, real payment/SMS, Staging or Production behavior was changed.

---

## [Unreleased] - Snappfood POS card-to-card ledger settlement — 2026-11-30

### Added
- POS Snappfood card-to-card orders now create one Paid manual-tender Payment ledger row, with exact amount, server settlement timestamp and operator audit.
- Dashboard and sales reports now expose paid ledger totals grouped by order payment method, distinct from sales/order value.
- Historical Snappfood POS card-to-card invoices without ledger evidence remain unknown until explicit operator re-confirmation through an audited invoice edit.

### Preserved
- Public customer Card-to-Card invoice submissions remain pending review until authorized operator approval.
- No automatic payment-link creation/SMS, historical ledger backfill, real payment operation or Production deployment.

---

## [Unreleased] - Customer invoice status and safe retry eligibility — 2026-11-30

### Added
- Added the authenticated customer `GET /api/v1/orders/{order}/payment-status` endpoint. It returns the ledger-derived payment state, paid/remaining amounts, latest safe payment summary, and server-authorized `can_retry_payment` flag.
- Customer invoice list and detail resources now expose `can_retry_payment`; detail also exposes the ledger-derived payment amounts and reconciliation state.

### Fixed
- Customer invoice detail refreshes payment state from the API instead of retaining stale cached amounts/status.
- The customer account no longer offers a Zibal action for Card-to-Card invoices. A retry button is rendered only when the backend explicitly reports that a new online attempt is safe; an active/ambiguous reservation exposes status-check only.

### Tests
- Added backend ownership, Card-to-Card retry denial, online retry eligibility and frontend payment-action policy regression tests.

---

## [Unreleased] - Admin customer summary unavailable-state consistency — 2026-11-30

### Fixed
- The customer detail UI no longer falls back to legacy `totalOrders` when rendering the active-invoice count. If the authoritative ledger-backed summary is missing, the count is shown as unavailable, matching the paid, outstanding and invoice-value metrics.

---

## [Unreleased] - Admin customer summary static-analysis correction — 2026-11-30

### Fixed
- Replaced the unsupported Eloquent `modelKeys()` call on the paginator's base Support Collection with `pluck('id')->all()` before grouped financial-summary calculation. This resolves the PHPStan failure found in CI run [46441057420](https://github.com/telar-lab/otragh/actions/runs/46441057420).
- Validation is pending on the updated PR head; this correction is not yet considered CI-passed.

---

## [Unreleased] - Invoice SMS, card-to-card payment links and customer ledger alignment — 2026-11-30

### Fixed
- Manual invoice SMS can now be requested for active invoices regardless of payment method; cancelled and voided invoices remain blocked. No automatic SMS dispatch was introduced.
- Payment links can now be created for unpaid Online and Card-to-Card invoices. Card-to-Card links remain active through public-link synchronization and support manual receipt submission and operator approval.
- Card-to-Card invoice links expose only the configured Card-to-Card flow; they do not offer Zibal checkout. Online invoices retain the existing Zibal and optional Card-to-Card choices.
- Payment-link SMS can be manually dispatched or resent for Card-to-Card invoices while retaining template, expiry, amount-snapshot, paid-state, idempotency and resend-limit guards.
- Admin customer profile and invoice history now expose the same ledger-derived paid, outstanding and reconciliation information used by customer account summaries. Historical POS reconciliation remains explicit; no automatic payment backfill is performed.

### Tests
- Added coverage for manual invoice SMS on unpaid Online invoices.
- Added coverage for creating and manually sending a Card-to-Card payment link, public Card-to-Card receipt submission, and rejection of Zibal start for Card-to-Card invoices.
- Extended card-to-card approval coverage to verify admin customer financial summary and invoice history consistency.

### Safety
- Existing operator-driven workflow is preserved: no automatic invoice SMS, no automatic payment-link creation, and no automatic link SMS.
- Develop branch only. No Staging/Production deployment, live migration, real SMS or real payment operation.

---

## [Unreleased] - PR #88 review corrections — 2026-11-30

### Fixed
- Admin customer financial cards no longer substitute legacy `total_spent` or a fabricated zero when the ledger-backed financial summary is unavailable; financial values remain explicitly unavailable until the authoritative summary is present.
- Admin customer invoice history eager-loads payment rows once for the page, avoiding per-invoice payment queries while serializing payment status, paid amount and remaining amount.
- Admin customer list financial summaries are calculated in one grouped query per page, avoiding per-customer payment aggregate queries.

### Tests
- Added a multi-invoice query-count regression test requiring one payment-row query for the customer invoice-history response.

### Safety
- Develop-only PR correction. No automatic invoice SMS, payment-link creation or link SMS; no Staging/Production deployment, live migration, real SMS or real payment.

---

## [Unreleased] - Customer financial summary and invoice payment state — 2026-11-30

### Added
- Customer profile API now returns a ledger-derived financial summary: order count, active invoice value, paid amount, outstanding balance and a separately identified legacy POS reconciliation amount.
- Customer invoice list returns payment status, paid/remaining amounts and an explicit reconciliation flag. Legacy POS cash/card-reader invoices without a Payment ledger row are marked unknown rather than incorrectly paid or counted as customer debt.
- Customer account overview now renders server-backed invoice/paid/outstanding totals and refreshes the summary after server-side payment verification.

### Fixed
- Customer-facing «مجموع خریدها» no longer treats every valid order total as money already paid.
- Historical `customers.total_spent` is preserved as a legacy field; no unsafe historical rewrite or automatic payment-ledger backfill is performed.

### Tests
- Added backend coverage for online invoice state before/after exact-amount Verify, customer summary refresh, and legacy POS reconciliation state.
- Extended card-to-card approval coverage to assert ledger-derived customer financial totals.

### Staging approval record
- Owner confirmed that Staging backup/preflight and exact release-SHA approval were completed on 2026-11-29. This is not evidence that the latest Develop package was deployed or passed Staging QC; any later publish must compare the approved SHA with its source SHA.

### Status and safety
- PR #87 merged to `develop` as squash commit `0262497e96a0ffd0a18d3d4c1e3cd6f72bde24db`; CI run [46413102186](https://github.com/telar-lab/otragh/actions/runs/46413102186) passed frontend type-check/unit/build, backend quality gates, secret scan and both MySQL/InnoDB concurrency gates. Staging QC and the remaining #83 scope are still pending.
- No Staging/Production deployment, live migration, real payment or real SMS operation.

---

## [Unreleased] - POS tender implementation merged to Develop - 2026-11-30

### Delivery evidence
- PR #85 merged: https://github.com/telar-lab/otragh/pull/85
- Merge commit: 1988b24070f6a11e9a8b2f6e92b318f18f6e217a
- Source branch head tested: 07e916829a65b2829d343c8c73b7af75d5744a3f
- CI: https://github.com/telar-lab/otragh/actions/runs/46386504900 — SUCCESS.
- Frontend type-check, unit tests/build, backend quality gates, MySQL idempotency and payment reservation concurrency all passed.

### Release status
- Develop only. Staging package has not been rebuilt or deployed for this merge.
- Issue #82 remains open pending Staging owner QC of Cash, Card Reader, Card-to-card, Snapp Pay, ledger, sales history, dashboard and reports.
- No real payments/SMS, live migrations or Production changes.

---

## [Unreleased] - POS cash/card-reader tender settlement semantics - 2026-11-30

### Fixed
- POS order creation records a paid manual tender ledger row for Cash and POS card-reader only after successful order submission. The record uses the exact order amount in IRT, manual_settled state and a paid timestamp; the write is inside the existing POS DB transaction and idempotent replay cannot create a duplicate.
- POS payment badge receives payment method context: card-to-card pending is labelled awaiting card-to-card review, online pending awaiting bank verification, and cash/POS pending as a manual tender confirmation state rather than bank confirmation.
- Card-to-card remains unpaid until separate authorized review/approval. Online/Zibal remains unpaid until exact-amount server-side Verify.

### Audit
- payment.pos_tender_settled records order, method, amount and actor for manual Cash/POS tender.

### Tests
- Backend regression coverage for Cash and card-reader POS paid ledger records and idempotent replay.
- Frontend unit coverage for method-specific pending labels.

### Safety
- No provider HTTP, real payment, real SMS, Staging, Production, migration, cPanel or Cron operation.

---

## [Unreleased] - Customer account, invoice and payment lifecycle specification - 2026-11-30

### Added
- ثبت محدوده تجربه مشتری برای چرخه کامل فاکتور و پرداخت: قبل از پرداخت، شروع/انتظار، بازگشت از درگاه، Verify قطعی، شکست/انصراف/انقضا و review_required.
- الزام همگام‌سازی idempotent وضعیت سفارش، Payment Ledger، فاکتور، تاریخچه مشتری، خلاصه مالی و گزارش‌ها پس از تسویه قطعی.
- الزام حذف اقدام پرداخت از فاکتور/لینک پرداخت پس از تسویه و تازه‌سازی اطلاعات حساب از API معتبر.
- ثبت نیازمندی تداوم نشست امن مشتری با Cookie/Session سمت سرور، remember window تعریف‌شده، Logout و revocation؛ عدم ذخیره Token/OTP/Cookie در Web Storage.
- Issue #83 برای پیگیری پیاده‌سازی Frontend/Backend و QC این محدوده ایجاد شد.

### Documentation
- مشخصات مرجع: `docs/CUSTOMER_ACCOUNT_PAYMENT_LIFECYCLE.md`
- Wireframeهای متنی Frontend و قرارداد Backend و ماتریس QC به اسناد تخصصی اضافه می‌شوند.
- این تغییر مستنداتی است؛ به کد اجرایی، دیتابیس، Cron، SMS، پرداخت یا محیط Staging/Production دست زده نشده است.

### Release note
- CI success با Staging runtime verification یکسان نیست. تمام رفتارهای جدید تا PASS مالک در Staging، NOT VERIFIED باقی می‌مانند.

---

## [Unreleased] - مدل عملیاتی و سیاست‌های محصول - 2026-11-29

### Added
- مدل عملیاتی محصول Otragh شامل تمرکز بازار، بسته‌بندی ماژولار، مدل درآمد، نقش‌ها، معماری منتخب، استقرار Single-tenant، روش مدیریت کار، سیاست Release، پرداخت، پیامک، AI، امنیت و نقشه راه P0 تا P5.
- ADR-019: انتخاب سیاست محافظه‌کارانه کارت‌به‌کارت POS؛ انتخاب روش پرداخت به‌تنهایی تسویه محسوب نمی‌شود و تأیید مستقل Auditدار لازم است.

### Documentation
- PRD و ROADMAP اولیه به‌عنوان اسناد دارای محتوای تاریخی علامت‌گذاری شدند و به منابع مرجع جاری لینک داده شدند.
- AI_CONTEXT به مدل عملیاتی و ADR-019 متصل شد.

### Notes
- این تغییرات مستنداتی‌اند؛ هیچ کد اجرایی، دیتابیس، Cron، SMS، پرداخت یا محیطی تغییر نکرده است.

---

# تاریخچه تغییرات (CHANGELOG)

تمام تغییرات برجسته، اصلاحات فنی، و بهبودهای اعمال شده در سامانه **مرغ بریان اتراق** در این سند ثبت شده‌اند.

---

## [3.5.8] - ساده‌سازی Preflight انتشار پرداخت - نوامبر ۲۰۲۶

### Fixed
- **گیت انتشار مبهم حذف شد:** فیلدهای تعریف‌نشده Q1 تا Q6 از EnvironmentValidator، config و نمونه env حذف شدند. انتشار اکنون به تأیید صریح مالک و SHA دقیق همان Release وابسته است.
- **کنترل واقعی دیتابیس:** Migration پیش از تغییر Schema، وجود چند Payment فعال برای یک سفارش و تعارض Paid+Active را مستقیماً بررسی می‌کند؛ Unique Index نیز تکرار `active_order_id` را کنترل می‌کند.

### Operations
- راهنمای مالک دو Query خواندنی phpMyAdmin را به‌عنوان Preflight قابل مشاهده ثبت می‌کند؛ هر دو شمارش باید صفر باشند. خروجی خام یا شناسه‌ها نباید در چت/Issue ذخیره شوند.

### Tests
- تست‌های EnvironmentValidator تأیید Release و تطبیق دقیق SHA را بدون نیاز به Qهای نامشخص بررسی می‌کنند.

---

## [3.5.7] - زمان‌بندی کنترل‌شده تطبیق پرداخت - نوامبر ۲۰۲۶

### Added
- **Scheduler محدود و غیرفعال به‌صورت پیش‌فرض:** Job تطبیق پرداخت فقط با `OTRAGH_PAYMENT_RECONCILIATION_ENABLED=true` زمان‌بندی می‌شود؛ cadence برابر ۱۵ دقیقه و اجرای هم‌پوشان ممنوع است.

### Safety
- تا پیش از Preflight معتبر و QC روی Staging، هیچ تغییری در فایل خصوصی `.env` یا Cron محیط واقعی اعمال نمی‌شود. وضعیت‌های unknown و review_required همچنان نیازمند بررسی دستی‌اند.

### Tests
- تست می‌کند Scheduler در تنظیم پیش‌فرض غیرفعال است و Command دستی بدون `--confirm` همچنان dry-run می‌ماند.

---
## [3.5.6] - تثبیت منبع مشتری و backfill داده‌های قدیمی - نوامبر ۲۰۲۶

### Fixed
- **منبع مشتری:** مقادیر قدیمی `NULL` به `direct` تبدیل می‌شوند؛ ستون `customer_source` اکنون non-null با default برابر `direct` است و API ادمین مقدارهای null یا خارج از `direct|snappfood` را رد می‌کند.
- **ثبت ممیزی:** تغییر `customer_source` در snapshot قبل/بعد Audit مشتری ثبت می‌شود.

### Tests
- تست default، رد مقدار null/نامعتبر، حفظ مرز API مشتری و migration fresh/rollback.

---
## [3.5.5] - وضعیت پایدار و تاریخچه پیامک فاکتور - نوامبر ۲۰۲۶

### Added
- **وضعیت پیامک روی سفارش:** فیلدهای مدیریتی `invoice_sms_status`، `invoice_sms_sent_at` و `invoice_sms_count` در سفارش ذخیره و در لیست، جزئیات و پاسخ ارسال پیامک فاکتور برگردانده می‌شوند.
- **فیلتر پیامک فاکتور:** فیلتر `invoice_sms=sent|unsent` در فهرست سفارش‌های مدیریت اضافه شد؛ سفارش ناموفق که هیچ ارسال موفقی نداشته، در `unsent` قرار می‌گیرد.
- **تاریخچه تلاش‌ها:** هر کلیک صریح اپراتور یک رکورد مستقل پیامک می‌سازد؛ ارسال موفق قبلی با تلاش ناموفق بعدی حذف یا بازنویسی نمی‌شود. Migration تاریخچه تک‌رکوردی قبلی را حفظ و وضعیت قابل اتکای آن را backfill می‌کند.

### Changed
- **تعریف موفقیت پیامک:** وضعیت `sent` یعنی SMS.ir درخواست Verify را پذیرفته است؛ این وضعیت ادعای تحویل قطعی روی گوشی مشتری نیست. زمان و شمارنده فقط بر اساس پاسخ موفق Provider ثبت می‌شوند.
- **ایمنی ارسال:** ایجاد سفارش/فاکتور همچنان پیامک خودکار ارسال نمی‌کند؛ هر ارسال فقط از endpoint صریح اپراتور انجام می‌شود و تست‌ها از Provider ساختگی استفاده می‌کنند.

### Tests
- تست موفقیت و شکست Provider، ارسال مجدد پس از تلاش قبلی، حفظ آخرین زمان/تعداد موفق پس از شکست، فیلتر sent/unsent و صفحه‌بندی.

---
## [3.5.4] - سخت‌سازی چرخه Verify/Inquiry پرداخت - نوامبر ۲۰۲۶

### Added
- **Reconciliation مبتنی بر Inquiry برای زیبال:** متد `inquiryPayment` به قرارداد `PaymentProvider` اضافه شد؛ آداپتور زیبال `POST /v1/inquiry` را با طبقه‌بندی کامل status پیاده می‌کند و Provider ساختگی `supported = false` برمی‌گرداند تا مسیر Verify جایگزین حفظ شود.
- **وضعیت `verify_required` برای status = 2 زیبال:** پرداخت انجام‌شده اما تأییدنشده اکنون باعث فراخوانی سرور-به-سرور `/v1/verify` می‌شود؛ Inquiry به‌تنهایی (حتی status = 1) هرگز تسویه نمی‌کند و ثبت `paid` فقط با Verify معتبر و مبلغ ریالی دقیق انجام می‌شود.

### Fixed
- **`orderId` درخواست زیبال:** پیش‌تر متن `description` به‌عنوان `orderId` ارسال می‌شد؛ اکنون `orders.order_number` (شناسه پایدار و یکتا) در `orderId` و متن فارسی سفارش در `description` ارسال می‌شود (تغییر محدود در امضای `requestPayment`).
- **اعتبارسنجی نوع داده پاسخ زیبال:** `result`/`amount`/`status` دیگر با cast مستقیم به عدد تبدیل نمی‌شوند؛ مقادیر اعشاری (`100.0`, `2.0`)، بولین، آرایه و رشته‌های نامعتبر `unknown` می‌شوند و امکان تسویه ندارند.
- **وضعیت‌های استرداد و پذیرنده نامعتبر زیبال:** status های ۱۵ (استرداد شده)، ۱۶ (در حال استرداد) و ۱۸ (ریورس شده) دیگر `Failed` نمی‌شوند و در وضعیت `review_required` برای بررسی مالی باقی می‌مانند؛ status ۲۱ (پذیرنده نامعتبر) به‌عنوان خطای پیکربندی `unknown` است. فقط status های ۳ تا ۱۲ (لغو/رد تراکنش) شکست قطعی‌اند.
- **مغایرت مبلغ در Verify زیبال:** وقتی `result` برابر ۱۰۰/۲۰۱ و `status = 1` است اما مبلغ گزارش‌شده با مبلغ سفارش مغایرت دارد، نتیجه `review_required` است: پرداخت نه تسویه و نه `Failed` می‌شود و مبلغ گزارش‌شده/انتظاری در `payment_attempts.meta` ثبت می‌شود.
- **`result = 202` همراه با وضعیت استرداد در Verify زیبال:** طبق OpenAPI رسمی، پاسخ Verify فیلد `status` را برمی‌گرداند و نتیجهٔ ۲۰۲ برای جزئیات به «جدول وضعیت‌ها» ارجاع می‌دهد. بنابراین ترکیب `202` با status های ۱۵/۱۶/۱۸ دیگر `unpaid`/`Failed` نمی‌شود و مانند Inquiry در `review_required` برای بررسی مالی می‌ماند؛ `status` ۲۱ یا `-2` و status متناقض/نامعلوم با نتیجهٔ ۲۰۲ به `unknown` تبدیل می‌شود. status گزارش‌شدهٔ Verify نیز در `payment_attempts.meta` ثبت می‌شود.
- **خطای شبکه/موقت در Callback:** استثنای اتصال یا پاسخ ۵xx دیگر پرداخت را `Failed` نمی‌کند؛ پرداخت `redirected/pending` می‌ماند و برای Reconciliation بعدی ثبت می‌شود.

### Tests
- تست‌های واحد Payload درخواست (`orderId` در برابر `description`), اعتبارسنجی نوع داده، طبقه‌بندی کامل status های Inquiry (شامل ۱۵/۱۶/۱۸/۲۱) و کدهای Verify زیبال.
- تست‌های واحد مغایرت مبلغ Verify (کمتر/بیشتر/ناقص) و `review_required`.
- تست‌های Feature سناریوی «Inquiry status 2 → Verify موفق → Paid»، عدم تسویه با Verify ناموفق/مبلغ مغایر/پاسخ ناقص، عدم تسویه و عدم شکست برای status های ۱۶/۲۱، عدم تسویه با Inquiry تنها و حفظ وضعیت در خطای اتصال.
- تست‌های واحد مستقل برای `result = 202` با status های ۱۵/۱۶/۱۸ (به‌عنوان `review_required`)، status های ۳/۶/۱۲ (به‌عنوان `unpaid`) و status های ۲۱/`-2`/`-1`/`1` (به‌عنوان `unknown`)؛ و تست‌های Feature برای Callback و Reconciliation که پرداخت استردادشده را نه تسویه و نه `Failed` می‌کنند و `status` را در `payment_attempts.meta` ثبت می‌کنند.

## [3.5.3] - سخت‌گیری تطبیق مبلغ و وضعیت پرداخت زیبال - نوامبر ۲۰۲۶

### Fixed
- پاسخ Verify زیبال فقط وقتی معتبر است که نتیجه ۱۰۰ یا ۲۰۱، مبلغ ریالی دقیقاً مطابق مبلغ سفارش و وضعیت تراکنش صریحاً برابر ۱ (پرداخت تأییدشده) باشد؛ نبودن مبلغ یا وضعیت، یا وضعیت ۲/سایر مقادیر، پرداخت را رد می‌کند.

### Tests
- تست‌های رگرسیون برای نتیجه ۱۰۰/۲۰۱ بدون مبلغ یا بدون وضعیت و برای وضعیت غیرپرداختی؛ تطبیق مبلغ صحیح/دست‌کاری‌شده حفظ شده است.

## [3.5.2] - مسدودسازی ریست پیش‌راه‌اندازی در Production - نوامبر ۲۰۲۶

### Security
- **جلوگیری از حذف داده‌های واقعی:** عملیات مخرب Prelaunch Reset در هر دو Controller و Service با `APP_ENV=production` پاسخ 403 می‌دهد؛ بررسی پیش از اجرای Idempotency نیز انجام می‌شود تا پاسخ ذخیره‌شده باعث عبور از گارد نشود.

### Tests
- تست Feature ثابت می‌کند در محیط Production درخواست Reset رد می‌شود و داده‌های مشتری و مدیر باقی می‌مانند.

## [3.5.1] - اصلاح حریم خصوصی API و اعتبارسنجی پرونده مشتری - نوامبر ۲۰۲۶

### Fixed
- **محدودیت یادداشت مشتری:** اعتبارسنجی ایجاد و ویرایش مشتری به سقف ۵۰۰ کاراکتر یکسان شد.
- **مرزبندی داده داخلی سفارش:** فیلد داخلی `is_snappfood` از Resource عمومی سفارش حذف و فقط از طریق `AdminOrderResource` در APIهای مدیریت ارائه می‌شود؛ جزئیات سفارش مشتری دیگر این طبقه‌بندی را افشا نمی‌کند.

### Tests
- تست مرزی یادداشت مشتری برای مقدار ۵۰۰ و رد مقدار ۵۰۱ کاراکتر در ایجاد/ویرایش.
- تست عدم افشای `is_snappfood` در جزئیات سفارش مشتری و حفظ دسترسی ادمین به این فیلد.

---

## [3.5.0] - یکپارچه‌سازی جستجو، بارگذاری کامل صفحه‌بندی، ایمن‌سازی Demo Mode و بارگذاری تنبل ادمین - ۱۴۰۵/۰۸ (نوامبر ۲۰۲۶)

### Added
- **پشتیبانی واقعی بک‌اند از اسنپ‌فود و کارت‌به‌کارت:** ستون `orders.is_snappfood` و `customers.customer_source` با migration بازگشت‌پذیر، مقدار `card_to_card` در `PaymentMethod`، اعتبارسنجی هم‌خوانی «اسنپ‌فود ⇔ کارت‌به‌کارت» در ثبت/ویرایش فاکتور، و بازگرداندن این فیلدها در API ادمین. فلگ‌های `VITE_SNAPFOOD_FIELDS` و `VITE_CARD_TO_CARD` در بیلد CI روشن شدند تا تیک «مشتری اسنپ‌فود» در ثبت سفارش دیده شود.
- **درگاه پرداخت زیبال در بک‌اند:** آداپتور `ZibalPaymentProvider` (درخواست/verify با تبدیل یک‌باره تومان به ریال و تطبیق مبلغ) و مسیر بازگشت `GET /api/v1/payments/zibal/callback`؛ مسیر زرین‌پال برای سازگاری حفظ شد و انتخاب درگاه با `OTRAGH_PAYMENT_DRIVER` انجام می‌شود.
- **بارگذاری همه‌ی صفحه‌های سفارش و مشتری با حذف تکراری:** واکشی کامل صفحات سفارش‌ها (`refreshAllOrders`) و مشتریان (`refreshAllCustomers`) با `per_page=100` و ادغام در `Map` بر اساس `id` تا سقف ایمن ۱۰۰ صفحه، همراه با حفظ کش اقلام سفارش (`orderItemsCacheRef`).
- **سوابق مشتری با `customer_id` و فیلتر مجدد:** دریافت سوابق سفارش در پرونده مشتری (`fetchOrderItemsForCustomer`) با پارامتر `customer_id` همراه با فیلتر کلاینت‌ساید روی شناسه‌ی مشتری یا شماره تلفن و واکشی اقلام حداکثر ۱۰ سفارش بدون اقلام با صف همزمانی ۴ تایی.
- **جستجوی مشتریان با state ایزوله و ادغام محلی+سروری:** جداسازی نتایج CRM (`crmSearchResults`) و POS (`posServerResults` و `selectedPosCustomer` / `selectedPosCustomerResolved`) بدون دست‌کاری آرایه `customers`؛ ادغام نتایج سرور و تطبیق‌های محلی در CRM (`mergeCustomerSearchResults`) و POS.
- **نرمال‌سازی متن فارسی/عربی و شماره تلفن:** یکسان‌سازی ارقام فارسی/عربی، حروف `ي`/`ك`/`ة`/الف و کاراکترهای نامرئی (`normalizePersianString`) و تطبیق موبایل با پشتیبانی از پیش‌شماره‌های `+98`/`0098`/`98` و ۴ رقم آخر با حذف صفر پیشرو (`normalizePhoneForSearch` و `customerMatchesSearchQuery`).
- **کنترل رقابت درخواست‌ها و راهنمای UI جستجو:** اعمال `AbortController`، شمارنده ترتیبی درخواست (`RequestSeq`) و تاخیر ۳۰۰ میلی‌ثانیه‌ای در جستجوی CRM و POS به همراه دکمه پاک‌کردن (`X`)، نشانگر لودینگ و پیام راهنمای جستجوی نام غذا در سوابق فروش هنگام وجود سفارش‌های بدون اقلام.
- **بارگذاری تنبل پنل مدیریت و بازیابی خطای Chunk:** تفکیک باندل `AdminDashboard` با `React.lazy` و مکانیزم رفرش خودکار یک‌باره (`otragh_admin_chunk_reloaded` در `sessionStorage`) و `AdminChunkErrorBoundary`.
- **اعلام پوشش ناقص داده‌ها (`isHistoryCoverageIncomplete`):** نمایش هشدار در آمار داشبورد هنگام کمتر بودن تعداد سفارش‌های واکشی‌شده از `serverOrdersMeta.total` یا شکست واکشی.
- **تست‌های واحد جستجو با داده‌های ساختگی (`src/search.test.ts`):** پوشش رفتاری نرمال‌سازی، جستجوی ۴ رقم آخر، نام چندبخشی و ادغام نتایج CRM/POS با نام‌ها و شماره‌های ساختگی.

### Changed
- **امنیت حالت دمو (`VITE_DEMO_MODE=false` پیش‌فرض):** خواندن پویای متغیرهای `VITE_DEMO_ADMIN_*` فقط هنگام فعال بودن `DEMO_MODE_ENABLED`، خالی نگه‌داشتن آن‌ها در `.env.example` و پاکسازی `otragh_customers`/`otragh_orders` در زمان راه‌اندازی غیر-دمو.
- **رفتار قطع ارتباط در حالت غیر-دمو:** نمایش صفحه «ارتباط با سرور برقرار نیست. دوباره تلاش کن.» به همراه دکمه «تلاش مجدد» به جای بازگشت به داده‌های نمایشی.

### Fixed
- **تایپ نام کاربری مدیر در فرم ورود:** فیلد شناسه از `type="tel"` (کیبورد عددی موبایل) به فیلد متنی با `autoComplete="username"` تغییر کرد و نرمال‌سازی فقط ارقام فارسی/عربی را تبدیل می‌کند؛ اکنون `admin`، `ادمین` و `Admin` قابل تایپ هستند و همچنان شماره مدیر (`09117400281` / `۰۹۱۱۷۴۰۰۲۸۱`) پذیرفته می‌شود.
- **پیامک فاکتور کارت‌به‌کارت:** فاکتورهای پرداخت‌شده با `card_to_card` هم مثل نقدی/کارت‌خوان مشمول ارسال پیامک فاکتور شدند (پیش‌تر خطای ۴۲۲ «فقط نقد یا کارت‌خوان» می‌داد).
- **ورود مدیر با شماره موبایل مدیر:** در فرم ورود، وارد کردن شماره موبایل مدیر (`09117400281`) اکنون مثل نسخه پروداکشن همیشه با نام کاربری واقعی سرور (`admin`) احراز هویت می‌شود؛ پیش‌تر خود شماره به‌عنوان نام کاربری ارسال می‌شد و رمز صحیح رد می‌شد. منطق تشخیص/تبدیل به `src/auth/adminLoginInput.ts` منتقل و با تست واحد محافظت شد؛ اجرای تست‌های فرانت‌اند (`npm test`) هم به هر سه ورک‌فلوی CI اضافه شد.
- **اصلاح جدول مشتریان:** تغییر `colSpan` سطر خالی جدول مشتریان از `7` به `8` متناسب با تعداد ستون‌های واقعی جدول.
- **رفع مشکل انتخاب و ویرایش مشتری سروری در POS:** استفاده از `selectedPosCustomer` / `selectedPosCustomerResolved` در ثبت سفارش POS، کارت مشتری انتخاب‌شده، دکمه ویرایش و همگام‌سازی هنگام ویرایش یا آرشیو.
- **حذف نشت اعتبارنامه ورود نمایشی در باندل production:** اطمینان از عدم تزریق ایستا هنگام `VITE_DEMO_MODE=false`.

### Removed
- **حذف کد مرده خروجی CSV:** حذف تابع `handleExportCSV` و متعلقات صرفاً وابسته به آن که هیچ دکمه فعالی در رابط کاربری نداشت.

---

## [3.4.0] - پایداری و خودکارسازی پنل ادمین، قفل عملیات و گزارش روزانه - ۱۴۰۵/۰۸ (نوامبر ۲۰۲۶)

### Added
- **قفل همزمان دکمه‌ها و Idempotency-Key:** پیاده‌سازی هوک و کامپوننت `AsyncAction` برای جلوگیری از کلیک‌های ناخواسته همزمان و قفل دکمه‌ها در حین ارسال درخواست به همراه ایجاد و ارسال هدر یکتای `Idempotency-Key` در عملیات ثبت و ویرایش سفارش.
- **ورود خودکار ادمین:** ورود و بازیابی مستقیم نشست مدیریت بدون نیاز به ورود مجدد رمز در صورت معتبر بودن وضعیت احراز هویت.
- **وضعیت پیامک فاکتور در لیست و پیش‌نمایش:** نمایش ستون و نشانگرهای رنگی وضعیت ارسال پیامک صورتحساب (`sent` / `failed` / `unsent`) در جدول سوابق فروش و پیش‌نمایش فاکتور.
- **فیلدهای اسنپ‌فود و توضیحات مشتری:** اضافه شدن فیلد منبع مشتری (`customer_source`: `snappfood` یا `direct`) و توضیحات ۵۰۰ کاراکتری در فرم‌های ثبت و ویرایش مشتری تحت کلید ایمنی.
- **روش پرداخت کارت به کارت و اسنپ‌فود روی فاکتور:** پشتیبانی از روش پرداخت `card_to_card` و انتساب نشانگر اسنپ‌فود در ثبت سریع صندوق POS و ویرایش فاکتور (هر دو پشت کلید ایمنی).
- **انتخاب تاریخ در گزارش پایان روز:** امکان انتخاب تاریخ‌های گذشته در مودال گزارش پایان روز با اعتبارسنجی فرمت تقویم خورشیدی و ممانعت از ثبت تاریخ آینده.
- **تازه‌سازی خودکار سفارش‌ها (Auto-Polling):** دریافت دوره‌ای صفحه اول سفارش‌ها هر ۳۰ ثانیه در پس‌زمینه پنل مدیریت همراه با توقف در تب پنهان، عقب‌نشینی خطایی تصاعدی و اعلان فاکتورهای جدید.
- **ردیف اسنپ‌فود به‌عنوان زیرمجموعه:** تفکیک سفارش‌های اسنپ‌فود به عنوان ردیف اطلاع‌رسانی از مجموع فروش («از مجموع بالا: سفارش‌های اسنپ‌فود») بدون احتساب در تراز روش‌های پرداخت مالی.

### Changed
- **معیار گزارش روزانه:** محاسبه گزارش صرفاً بر اساس سفارش‌های همان روز (تاریخ ثبت فاکتور به وقت تهران) که تحویل شده (`completed`) یا پرداخت شده‌اند (`paid`) و حذف فاکتورهای باطل‌شده و لغوشده.
- **مبنای همه‌ی تاریخ‌ها به وقت تهران:** انتقال محاسبات تاریخ، فیلترهای سوابق، آمار داشبورد و بررسی زادروزها به `getTehranTodayDate` با منطقه زمانی رسمی تهران (`Asia/Tehran`).
- **نوار جمع سوابق روی همه‌ی نتایج فیلتر:** محاسبه مجموع فروش، تخفیف، مالیات و هزینه ارسال بر اساس کلیه فاکتورهای فیلترشده در جدول سوابق.
- **ورود مستقیم ادمین با نشست منقضی:** هدایت سریع و مستقیم مدیر به فرم ورود در صورت انقضای نشست (خطای ۴۰۱ یا ۴۰۳) بدون نمایش پیام‌های سردرگم‌کننده.
- **عدم نمایش نشانگر اسنپ‌فود روی چاپ و پیامک:** حذف هرگونه برچسب یا نشانگر اسنپ‌فود از فیش حرارتی چاپی مشتری و پیامک صورتحساب جهت حفظ یکپارچگی رسید مشتری.

### Fixed
- **پرش دکمه‌ها در پیش‌نمایش فاکتور:** تثبیت ابعاد و حداقل ارتفاع دکمه‌های چاپ و پیامک بدون ایجاد پرش چیدمان (CLS = 0).
- **پیام تکراری شکست ارسال پیامک:** جلوگیری از ارسال مضاعف و عدم نمایش هشدارهای تکراری خطا در زمان عدم اتصال سرویس پیامک.
- **پیام «نشست مدیریت معتبر نیست» در اول روز:** برطرف شدن خطای زودهنگام اعتبارسنجی پیش از لود کامل نشست در بارگذاری اولیه روزانه.
- **بازنشانی فرم ویرایش مشتری هنگام بارگذاری لیست:** جلوگیری از پاک شدن مقادیر در حال تایپ در فرم ویرایش مشتری با تصحیح وابستگی‌های `useEffect`.

### Removed
- **فایل‌های مرده:** پاکسازی کدهای استفاده‌نشده شامل `hooks/useAsyncAction.ts`، `CourierDispatchModal` و `LocationPicker`.
- **دکمه آزمایشی:** حذف دکمه آزمایشی «امروز» از بخش فیلترهای سوابق فروش.

---

## [3.3.16] - پایداری آدرس مشتری پس از رفرش - ۱۴۰۵/۰۸ (اکتبر ۲۰۲۶)

### Fixed
- **آدرس پس از رفرش/ورود مجدد:** `/me` منابع را resolve می‌کند؛ اگر آدرس در `/me` نبود از `/customer/addresses` هیدرات می‌شود. لود آدرس حساب دیگر با خطای سفارش‌ها از بین نمی‌رود. لیست ادمین آدرس‌ها را eager-load می‌کند و جزئیات مشتری را دوباره از API می‌گیرد. آدرس ثبت‌نام اجباری است و روی ردیف پیش‌فرض ذخیره/بازنویسی می‌شود.

## [3.3.15] - ذخیره واقعی ویرایش فاکتور و آدرس ثبت‌نام - ۱۴۰۵/۰۸ (اکتبر ۲۰۲۶)

### Fixed
- **ویرایش فاکتور ادمین:** دکمه «ثبت تغییرات سفارش» دیگر فقط state محلی را عوض نمی‌کند؛ تغییرات اقلام/تخفیف/ارسال/روش پرداخت با `PATCH /api/v1/admin/orders/{id}` و دلیل فارسی اجباری روی سرور ذخیره می‌شوند. سفارش‌های `completed` بدون پرداخت موفق (`payment_status != paid`) قابل اصلاح کنترل‌شده‌اند؛ فاکتور تکمیل‌شده و پرداخت‌شده قفل می‌ماند.
- **آدرس مشتری:** پاسخ ثبت‌نام/`/me`/پروفایل آدرس‌ها را برمی‌گرداند و مپ فرانت دیگر آدرس را خالی نمی‌کند. ویرایش ادمین فقط وقتی کلید `address` فرستاده شود آدرس را به‌روز می‌کند و آن را بی‌صدا پاک نمی‌کند.

---

## [3.3.14] - مسیر انتشار جدا برای Production - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Added
- **انتشار Production:** پوش به `main` فقط `deploy/staging` را می‌سازد. `deploy/production` فقط با تأیید دستیِ یک commit که از قبل روی `deploy/staging` است جلو می‌رود. محیط `otragh3.ir` پایگاه‌داده، ریشهٔ برنامه و پوشهٔ انتشار جدا از staging می‌خواهد و توکن دیباگ روی آن رد می‌شود.

---

## [3.3.13] - فروشگاه پس از بازنشانی دسته‌های دمو نشان نمی‌دهد - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Fixed
- **فروشگاه عمومی:** وقتی کاتالوگ سرور خالی است (از جمله بعد از بازنشانی پیش از افتتاح)، نوار دسته‌ها دیگر نام‌های دمو مثل «برشته و زغالی» را نشان نمی‌دهد. همان کاتالوگ پنل مدیر استفاده می‌شود؛ دستهٔ تازه ساخته‌شده همچنان ظاهر می‌شود.
- **کش فروشگاه:** بازنشانی پیش از افتتاح کش کاتالوگ را پاک می‌کند تا `/api/v1/storefront` دسته‌های حذف‌شده را برنگرداند.

---

## [3.3.12] - ادغام خط سبد کیلوگرم و خوانایی کارت صندوق - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Fixed
- **سبد فروشگاه:** افزودن دوباره همان غذای کیلوگرم خط تکراری نمی‌سازد؛ مقدار به خط موجود اضافه می‌شود. گزینه‌های سفارشی واقعی (برشتگی/افزودنی/یادداشت) همچنان خط جدا می‌مانند.
- **کارت صندوق کیلوگرم:** کنترل وزن و موجودی دیگر داخل کارت بریده نمی‌شود و روی عرض‌های مختلف دیده می‌شود.

---

## [3.3.11] - دکمه بازنشانی پیش از افتتاح در تنظیمات مدیر - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Added
- **بازنشانی داده عملیاتی از پنل مدیر:** در تنظیمات، پس از پشتیبان cPanel، تیک «پشتیبان پایگاه‌داده گرفته شد» و تایپ `RESET` / `ریست`، سرور مشتریان، سفارش‌ها، منو، کوپن‌ها و داده عملیاتی مرتبط را حذف می‌کند. حساب مدیر، تنظیمات فروشگاه و لاگ حسابرسی باقی می‌مانند. فاکتور بعدی `101` و کد اشتراک بعدی `1001` است. درخواست تکراری با همان `Idempotency-Key` دوباره حذف نمی‌کند.

### Security
- **بسته‌های PHP:** `laravel/framework`، `league/commonmark` و `league/flysystem` برای عبور از `composer audit` به‌روزرسانی شدند.

---

## [3.3.10] - ورود وزن کیلوگرم روی کارت محصول، نه با ۱۶ بار لمس - ۱۴۰۵/۰۷ (سپتامبر ۲۰۲۶)

### Changed
- **کارت‌های کیلوگرم در صندوق و فروشگاه:** برای `unit = kg` مقدار روی خود کارت با `[ − ] [ ۴.۰۰۰ ] [ + ]` وارد می‌شود و همان مقدار سبد/سفارش است. موجودی، انتخاب‌شده و باقی‌مانده جداگانه با واحد کیلوگرم دیده می‌شوند. `+` / `−` همچنان میانبر ۰٫۲۵۰ کیلوگرم هستند. اقلام `portion` همان لمس برای +۱ می‌مانند.

---

## [3.3.9] - متن پیامک فاکتور با لینک قابل‌لمس، بدون خط دامنه جدا - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Changed
- **قالب ذخیره‌شده پیامک فاکتور:** بعد از «کد اشتراک» خط «جزئیات فاکتور در سایت» می‌آید و سپس همان نشانی قابل‌لمس `https://{host}/orders?invoice={شماره}`. خط جداگانهٔ فقط دامنه (مثل `dev.otragh3.ir`) در متن ذخیره‌شده نیست. قالب Verify در پنل SMS.ir باید همین ساختار را داشته باشد تا پیامک روی گوشی هم همین باشد.

---

## [3.3.8] - ورود مستقیم وزن کیلوگرم در صندوق و سبد - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Fixed
- **ورود وزن دقیق برای `kg`:** در POS، سبد مشتری و ویرایش سفارش، مقدار کیلوگرم در فیلد اعشاری قابل تایپ است (`۳.۸۰۰`) و دکمه‌های +/− فقط میانبر ۰٫۲۵۰ کیلوگرم هستند، نه محدودیت روی مقادیر مجاز. وزن‌هایی مثل `0.075` / `1.125` / `2.400` معتبرند. بیش از ۳ رقم اعشار، صفر و منفی رد می‌شوند. `portion` همچنان فقط عدد صحیح است.

---

## [3.3.7] - بازگشت به فاکتور بعد از ورود از لینک پیامک - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Fixed
- **مقصد فاکتور بعد از ورود:** بستن مودال ورود دیگر مسیر `/orders?invoice=` را پاک نمی‌کند. مشتری واردنشده از لینک فاکتور به `/login?invoice=` می‌رود و بعد از ورود موفق همان فاکتور در حساب → سفارشات باز می‌شود. نشانی برگشت فقط شماره فاکتور معتبر است (بدون open redirect). `/login` فقط یک مودال ورود نشان می‌دهد (مودال حساب عمومی دیگر روی آن سوار نمی‌شود).

---

## [3.3.6] - مقدار کیلوگرم روی فاکتور و سفارش، نه تعداد قلم - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **واحد فروش روی هر ردیف سفارش:** `unit` روی `order_items` ذخیره می‌شود و در سفارش، فاکتور POS و جزئیات حساب مشتری برمی‌گردد تا مقدار کیلوگرم به‌صورت وزن (مثلاً `۲٫۴۰۰ کیلوگرم`) دیده شود، نه «۵ عدد» یا `۵×`.
- **کسر موجودی وزنی:** چند سفارش کیلوگرمی متوالی (مثلاً ۵ + ۲٫۴۰۰ + ۱٫۷۰۰ از ۱۰ کیلو) موجودی را به‌صورت وزن کم می‌کنند. `portion` همچنان فقط عدد صحیح است.

---

## [3.3.5] - واحد فروش در بک‌اند و مقدار اعشاری کیلوگرم - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **واحد فروش روی سرور:** فیلد canonical `unit` با مقادیر `portion` و `kg` روی اقلام منو ذخیره و برگردانده می‌شود. `sales_unit` فقط به‌عنوان alias در نوشتن پذیرفته می‌شود.
- **مقدار اعشاری کیلوگرم تا سه رقم:** موجودی روزانه، سبد مشتری، صندوق POS و اقلام سفارش برای `kg` اعشار می‌پذیرند (مثلاً `0.25` / `0.001`). `portion` همچنان فقط عدد صحیح است. جمع خط = قیمت واحد × مقدار، گرد شده به تومان صحیح.

---

## [3.3.4] - لینک فاکتور در پیامک مشتری به سفارش حساب کاربری - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **لینک مشاهده فاکتور در پیامک صورتحساب:** متن ذخیره‌شده پیامک فاکتور شامل نشانی ` /orders?invoice={شماره فاکتور} ` است. پس از ورود، حساب کاربری روی تب سفارشات باز می‌شود و همان فاکتور با جزئیات کامل نمایش داده می‌شود.
- **ادامه مسیر پس از ورود:** اگر مشتری وارد نشده باشد، لینک ابتدا ورود پیامکی را نشان می‌دهد و پس از تأیید به همان فاکتور برمی‌گردد. مشتری دیگر نمی‌تواند با تغییر شماره فاکتور در نشانی، سفارش شخص دیگری را ببیند.
- **قالب SMS.ir:** پارامتر Verify به نام `DOMAIN` (میزبان `APP_URL`) اضافه شد. به‌خاطر سقف ۲۵ نویسه مقدار پارامترها، قالب پنل باید حاوی `https://#DOMAIN#/orders?invoice=#PRICE#` باشد تا نشانی در پیامک واقعی قابل لمس شود.

---

## [3.3.3] - افزودن فیلد «واحد فروش/اندازه‌گیری» به مودال تعریف غذای جدید منو - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **افزودن فیلد واحد فروش/اندازه‌گیری به مودال تعریف و ویرایش غذای جدید:**
  - افزوده شدن فیلد انتخابی (Dropdown) «واحد فروش / اندازه‌گیری» با دو گزینه استاندارد و شفاف «عددی (پرسی/عدد)» و «کیلوگرم» (با قابلیت ثبت مقادیر اعشاری برای وزن‌های زیر یک کیلو مانند ۰.۲۵ یا ۰.۵ کیلوگرم، به جای شلوغ کردن فرم با واحد گرم).
  - مقدار پیش‌فرض فیلد روی گزینه «عددی (پرسی/عدد)» تنظیم شده است.
  - **تغییر پویای برچسب و راهنمای فیلد قیمت:** برچسب فیلد قیمت متناسب با واحد فروش انتخابی بلافاصله به «قیمت هر عدد (به تومان):» یا «قیمت هر کیلوگرم (به تومان):» تغییر می‌یابد.
  - **تغییر پویای برچسب و راهنمای فیلد موجودی روزانه:** متناسب با واحد فروش، فیلد موجودی به همراه گام‌های پیشنهادی اندازه‌گیری (گام‌های ۰.۲۵ یا ۰.۵ کیلوگرم برای کیلوگرم) نمایش داده می‌شود.
- **همگام‌سازی دوطرفه با API و لایه داده:**
  - اضافه شدن نوع داده `SalesUnit = 'portion' | 'kg'` و پیکربندی `SalesUnitConfig` به مدل داده `src/types.ts`.
  - پشتیبانی از فیلدهای `unit` و `sales_unit` در `ApiMenuItem` و نگاشت خودکار در `src/api/mappers.ts`.
  - ارسال واحد فروش در توابع ایجاد (`createMenuItem`) و ویرایش (`updateMenuItem`) به سرور.
  - نگهداری و بارگذاری واحد فروش هنگام ویرایش آیتم و ریست اصولی فرم هنگام انصراف یا ثبت موفق.
- **نمایش واحد فروش در جدول فهرست غذاهای منو:**
  - اضافه شدن نشانگر واحد فروش برای اقلام وزنی (مانند `/ کیلوگرم`) در ستون قیمت و ستون موجودی روز.

---

## [3.3.2] - همگام‌سازی فیلد جنسیت (Gender) در API مشتریان و استانداردسازی کد اشتراک - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **همگام‌سازی کامل فیلد جنسیت (`gender: 'male' | 'female' | null`):**
  - گسترش تایپ‌های `ApiCustomer` و توابع تبدیل داده در لایه سرویس‌های کلاینت (`/src/api/adminCustomers.ts`, `/src/api/customer.ts`, `/src/api/session.ts`, `/src/api/types.ts`).
  - ارسال مقدار `gender` هنگام ایجاد یا ویرایش مشتری در پنل مدیریت (`AdminDashboard.tsx`).
  - ارسال و به‌روزرسانی `gender` در ویرایش پروفایل کاربری توسط خود مشتری (`PublicView.tsx`).
- **استانداردسازی نمایش کد اشتراک مشتری (`displaySubscriptionCode`):**
  - تعریف تابع کمکی `displaySubscriptionCode` در `src/utils.ts` با اولویت‌بندی هماهنگ با پنل ادمین (`customerCode` سپس `membershipCode`).
  - استفاده از تابع مذکور در بخش‌های منوی کاربری، هدر و پروفایل عمومی در `PublicView.tsx`.

---

## [3.3.1] - اصلاح نمایش تاریخ تولد و رفع برش تاریخ پیوستن در پرونده مشتری - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Fixed & Enhanced
- **رفع کامل برش و سه‌نقطه در تاریخ پیوستن پرونده مشتری (`Customer Detail Modal`):**
  - حذف کلاس‌های محدودکننده `truncate` و `overflow-hidden` از کارت تاریخ پیوستن در نمای موبایل.
  - اعمال `whitespace-nowrap` و متناسب‌سازی ابعاد فونت مونو اسپیس (`text-[10px] sm:text-xs`) به همراه بهینه‌سازی گپ ستون‌ها و پدینگ کانتینر جهت تضمین نمایش کامل و یکدست تاریخ و ساعت بدون ایجاد علامت سه‌نقطه (`...`).
- **اصلاح جهت‌گیری و برعکس‌شدگی تاریخ تولد مشتری (BiDi RTL Birthdate Fix):**
  - توسعه تابع کمکی `formatBirthDateDisplay` جهت تجزیه اجزای تاریخ تولد و نمایش طبیعی و رسمی آن در تقویم جلالی با ذکر نام ماه (نظیر «**۱۲ مرداد ۱۳۶۵**»).
  - تفکیک لیبل و مقدار تاریخ در المان‌های مجزا با جهت‌دهی دقیق `dir="rtl"` و ایزولاسیون استایل جهت جلوگیری از تداخل موتور دوزبانه مرورگرها.

---

## [3.3.0] - همگام‌سازی کامل API ادمین، اصلاح بارگذاری اقلام در ویرایش سفارش، زمان‌بندی رسمی ایران و بهبود گزارش صندوق - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Updated
- **اصلاح بارگذاری اقلام سفارش در مودال ویرایش (Edit Order Items Hydration):**
  - بازنویسی کامل متد `handleStartEditOrder` برای بارگذاری چندلایه‌ای اقلام سفارش: خواندن اولیه از آبجکت سفارش، بازیابی از استیت محلی `orders` و کش `localStorage`، و در صورت اتصال به API (`isApiConnected`) دریافت نسخه جامع و دسته‌بندی‌شده از اندپوینت `fetchAdminOrder(id)`.
  - اضافه شدن وضعیت انیمیشنی لودینگ (`editingOrderLoading`) همراه با اسپینر ظریف و متن وضعیت جهت جلوگیری از مشاهده صفحه خالی یا هشدار «اقلامی در فاکتور وجود ندارد».
  - پشتیبانی از نگاشت نامتقارن پاسخ سرور با انعطاف‌پذیری روی کلیدهای `items` ، `order_items` و `lines` در تابع `mapAdminOrder`.
- **همگام‌سازی پیش‌نمایش و چاپ فاکتور حرارتی (`handleOpenInvoice`):**
  - تضمین دریافت اقلام سفارش قبل از نمایش مودال چاپ فاکتور؛ بازخوانی از حافظه محلی یا استعلام از سرور در صورت خالی بودن لیست اقلام.
- **فرمت استاندارد تاریخ و ساعت به وقت رسمی ایران (Asia/Tehran):**
  - توسعه و پیاده‌سازی توابع `formatIranDateTimeParts` و `formatOrderDateTime` در `src/utils.ts` با پشتیبانی کامل از تقویم هجری شمسی، ارقام فارسی و انگلیسی، و فرمت‌های مختلف تاریخ ورودی (ISO UTC، رشته‌های شمسی).
  - اصلاح کارت «تاریخ پیوستن» در پرونده الکترونیکی و سوابق مشتری (`AdminDashboard`): تفکیک تاریخ و ساعت در دو سطر منظم بدون ایجاد سرریز، شکست نامنظم متن یا به‌هم‌ریختگی تقارن کارت‌های بالایی.
  - اعمال فرمت استاندارد تاریخ شمسی در جدول مشتریان CRM (`joinDate`).
- **فارسی‌سازی و بهینه‌سازی عناوین گزارش انتهای روز صندوق‌دار (EOD Report Polish):**
  - تغییر عنوان مودال از «گزارش انتهای روز صندوق‌دار (Z-Report)» به «گزارش انتهای روز صندوق‌دار».
  - تغییر عنوان دکمه چاپ از «چاپ گزارش (Z)» به «چاپ گزارش».
- **لایه سرویس‌های تعاملی REST API (`/src/api/*`):**
  - سازماندهی و اتصال کامل ماژول‌های `adminOrders.ts` ، `adminCustomers.ts` ، `adminOps.ts` ، `orders.ts` و `customer.ts` به کلاینت مرکزی `client.ts` با هندلینگ خطای استاندارد (`ApiError`) و CSRF.

---

## [3.2.0 - Router] - سیستم مسیریابی استاندارد و همگام‌سازی URL با مرورگر - ۱۴۰۵/۰۵

### Added & Updated
- **سیستم مسیریابی مدرن و سریع SPA (Client-Side Dynamic URL Routing):**
  - همگام‌سازی کامل آدرس مرورگر (URL Bar) با کلیه بخش‌های اپلیکیشن با استفاده از HTML5 History API و پشتیبانی از Hash fallback (`/` , `/login` , `/account` , `/orders` , `/admin/*`).
  - به‌روزرسانی زنده آدرس URL هنگام ورود به پنل مدیریت (`/admin`) و سوئیچ بین زبانه تب‌های ادمین (`/admin/pos` ، `/admin/customers` ، `/admin/menu` ، `/admin/sms` ، `/admin/settings` ، `/admin/history` ، `/admin/reports`).
  - تغییر پویای آدرس هنگام باز شدن مودال ورود (`/login`) و حساب کاربری مشتری (`/account` ، `/orders` ، `/club` ، `/addresses`).
  - پشتیبانی کامل از دکمه‌های بازگشت (Back) و جلو (Forward) مرورگر جهت بازگشت به صفحه یا تب قبلی بدون ریلود.
  - پشتیبانی از لینک‌دهی مستقیم (Deep Linking)؛ باز شدن مستقیم همان صفحه یا تب با وارد کردن یا رفرش آدرس مستقیم.
- **اصلاح چیدمان و راست‌چین‌سازی لیبل فرم‌های ورود، ثبت‌نام و پیامک یکبارمصرف (RTL Fix):**
  - تنظیم دقیق صفت `dir="rtl"` روی کانتینر اصلی مودال ورود و همه گروه‌های ورودی فرم.
  - راست‌چین‌سازی کامل تمامی لیبل‌ها (شماره همراه، رمز عبور، کد تایید ۴ رقمی، نام و نام خانوادگی، آدرس تحویل) به همراه آیکون‌های متناظر در سمت راست.

---

## [3.1.0 - Final] - بهینه‌سازی لحظه‌ای موجودی روزانه و به‌روزرسانی مستندات - ۱۴۰۵/۰۵

### Added & Updated
- **بازطراحی و بهینه‌سازی فرم ورود و ثبت‌نام (Auth Modal Flow):**
  - رفع مشکل عدم نمایش کد اشتراک کاربر بلافاصله پس از ثبت‌نام اولیه (همگام‌سازی فیلد `membershipCode` و `customerCode` در تمامی جریان‌های ثبت‌نام، ورود با رمز و SMS).
  - تغییر عنوان بخش عضویت به «ثبت نام در اتراق» و حذف متون راهنمای زیر عنوان.
  - حذف خط جداکننده (Border) بین هدر و بخش اصلی فرم برای یکپارچگی کامل ظاهر مودال.
  - مینیمال‌سازی هدر با لوگوی رسمی اتراق (`otragh.jpg`) و حذف متون اضافی.
  - نمایش اولیه فرم «ورود به حساب کاربری» با لینک مستقیم به ثبت‌نام جدید در پایین فرم.
  - تعبیه لینک‌های دوطرفه بین فرم ثبت‌نام و ورود، به‌همراه امکان ورود سریع با SMS.
- **محاسبه و کسر لحظه‌ای موجودی روزانه (Real-time Stock Allocation):**
  - کسر آنی موجودی روزانه (`dailyStock`) هنگام اضافه کردن غذا به سبد خرید در هر دو بخش سایت مشتری (`PublicView`) و صندوق‌داری ادمین (`POS / AdminDashboard`).
  - نمایش متحرک تعداد موجودی باقی‌مانده واقعی + تعداد رزرو شده در سبد خرید روی کارت‌های منو و مودال جزئیات محصول.
  - بازگشت و اصلاح فوری موجودی روزانه در صورت حذف اقلام یا انصراف/خالی کردن سبد خرید.
  - افزودن دکمه «خالی کردن سبد» به بخش صندوق POS جهت آزادسازی سریع موجودی‌های در حال ثبت.
- **پاکسازی کامل کد و ارتقای تایپ‌های TypeScript:**
  - حذف تمامی `console.log` و `console.error` غیرضروری در پروژه.
  - جایگزینی تمامی `any` type‌ها با تایپ‌های دقیق TypeScript (`User`, `Customer`, `Order`, `StoreSettings`, `HTMLImageElement`).
  - به‌روزرسانی نسخه پایگاه‌داده/LocalStorage همگام‌سازی به `v7_otragh_final`.
- **بهینه‌سازی کارایی و تصاویر (Image Optimization):**
  - تنظیم `loading="eager"` برای لوگوی هدر/ناوبری و نوار ادمین جهت بارگذاری آنی.
  - تنظیم `loading="lazy"` برای تمامی کارت‌های غذایی، عکس‌های مودال جزئیات، عکس‌های جدول مدیریت و فاکتور حرارتی.
- **سئو و متاتگ‌های پایه (SEO & Meta Tags):**
  - افزودن عنوان کامل به زبان فارسی، توضیحات متاسئو، کلمات کلیدی، متاتگ‌های OpenGraph (`og:title`, `og:description`) و `theme-color` استاندارد برند (`#D32F2F`) در `index.html`.
  - ایجاد فایل استاندارد `public/robots.txt` جهت هدایت موتورهای جستجو و محافظت از مسیر ادمین (`Disallow: /admin`).
- **مستندسازی کامل نهایی:**
  - به‌روزرسانی جامع `docs/CHANGELOG.md` شامل تاریخچه تمامی فازها.
  - به‌روزرسانی کامل `docs/WIKI.md` شامل لیست کامپوننت‌ها، مسیر مشتری (Customer Journey)، مسیر ادمین (Admin Journey) و نقشه راه تکمیلی (Roadmap).
  - به‌روزرسانی نهایی سند تعاملی `docs/WIREFRAME.html` تطبیق‌یافته با آخرین بخش‌های پروژه.

---

## [2.4.0] - فاز ششم: پیاده‌سازی کامل سیستم پیش‌سفارش (Pre-Order) - ۱۴۰۵/۰۴

### Added
- **مدل داده پیش‌سفارش (ADR-004):**
  - افزودن فیلدهای `isPreOrder` (بولین)، `preOrderTargetDate` (تاریخ شمسی تحویل) و `preOrderTargetSlot` (بازه زمانی تحویل) به مدل داده Order.
  - افزودن فیلد `dailyCapacity` (ظرفیت پذیرش سفارشات روزانه) به تنظیمات فروشگاه (StoreSettings).
- **تجربه کاربری مشتری (PublicView):**
  - نوار هوشمند وضعیت ظرفیت: در صورت تکمیل ظرفیت روزانه یا بسته‌بودن فروشگاه، بنر هوشمند تکمیل ظرفیت همراه با دکمه مستقیم ثبت پیش‌سفارش نمایش داده می‌شود.
  - انتخاب‌گر دوگانه نوع سفارش در سبد خرید: امکان انتخاب بین «سفارش همین الان» و «پیش‌سفارش برای روزهای آینده (تا ۳ روز بعدی)».
  - تقویم داینامیک انتخاب روز تحویل (فردا، پس‌فردا، ۳ روز دیگر) به همراه انتخاب بازه زمانی تحویل (۱۷:۰۰ الی ۱۸:۳۰، ۱۸:۳۰ الی ۲۰:۰۰، ۲۰:۰۰ الی ۲۱:۳۰).
  - نمایش مشخصات کامل پیش‌سفارش در فاکتور و مودال رهگیری آنلاین سفارش.
- **امکانات پنل مدیریت و گزارشات (Admin POS):**
  - افزودن فیلد تنظیم ظرفیت پذیرش روزانه در تب تنظیمات فروشگاه.
  - افزودن بخش «پیش‌سفارش‌های رزرو شده روزهای آینده» در تب گزارشات/داشبورد ادمین، دسته‌بندی‌شده بر اساس تاریخ تحویل جهت تدارک آشپزخانه و مواد اولیه.
  - افزودن فیلتر نوع سفارش (عادی / پیش‌سفارش) به همراه نشانگرهای بصری `📅 پیش‌سفارش` و تاریخ تحویل در جدول سوابق کل فروش.

---

## [2.2.0] - فاز چهارم: پیگیری زنده سفارشات و بهبودهای ریسپانسیو تبلت - 1405/04

### Added
- **پیگیری زنده سفارش (Live Order Tracking):**
  - بازطراحی مودال تایید سفارش در قالب سه لایه منظم (هدر ثابت، بدنه اسکرول‌شونده و فوتر ثابت).
  - طراحی استپر زنده متحرک (`pending` ➔ `confirmed` ➔ `completed`) با رنگ قرمز برند و افکت‌های پالس.
  - نمایش پیام‌های متنی پویای منطبق بر وضعیت‌های جدید سفارش برای ارتقای شفافیت روند تحویل.
  - نمایش خلاصه‌ی سفارش (شامل غذاها، مقادیر، هزینه کل و روش پرداخت) به علاوه آدرس و راه‌های ارتباطی با پشتیبانی در بدنه مودال.
  - قابلیت کپی کردن خودکار شماره فاکتور با طراحی مدرن.
- **ارتقای پنل سوابق خرید مشتریان:**
  - سفارشات فعال (`pending` و `confirmed`) به ابتدای لیست سوابق منتقل می‌شوند تا دسترسی سریع‌تر صورت پذیرد.
  - اختصاص نشانگر متحرک «در جریان» به فاکتورهای فعال و افزودن دکمه «مشاهده وضعیت» جهت بررسی زنده استپر پیگیری.
- **اتصال وضعیت به داده‌های واقعی (Real-time Local Sync):**
  - مودال تایید سفارش و رهگیری آن مستقیماً با آرایه کل سفارشات (`orders`) سینک شده است. هرگونه تغییر در وضعیت سفارش توسط ادمین در پنل POS فوراً روی صفحه مشتری منعکس خواهد شد.

### Fixed
- **اصلاح ریسپانسیو و چینش المان‌ها در تبلت:**
  - رفع مشکل شکست متن و دوتایی شدن خطوط در دکمه‌ها و فیلترهای کاتالوگ غذا و کارت سبد خرید در بخش POS ادمین.
  - رفع تداخل چینش فیلترهای CRM مشتریان (همه مشتریان، در خطر ریزش) و بهینه‌سازی فرم سرچ با گریدهای شناور.
  - رفع دوتایی شدن دکمه‌های پیامک گروهی و تنظیمات باز/بسته بودن فروشگاه با استفاده از `whitespace-nowrap` و تصحیح ارتفاع المان‌ها.
  - یکپارچه‌سازی ساختار دکمه‌ها و سایز فونت‌ها در تمامی بخش‌های مدیریت جهت تضمین پایداری بصری ۱۰۰٪ روی آی‌پد و تبلت‌ها.

---

## [2.1.0] - بهبود تعاملات و یکپارچه‌سازی منوی پروفایل و مودال‌ها - 1405/04

### Added
- **یکپارچه‌سازی منوی پروفایل کاربر (ProfileDropdown):** رفتار و ساختار منوی کشویی پروفایل در تمامی دستگاه‌ها (موبایل، تبلت و دسکتاپ) کاملاً یکسان شد. با حذف وابستگی به سایز پنجره، کاربران موبایل نیز مانند دسکتاپ مستقیماً به منوی کشویی هدر دسترسی دارند.
- **تفکیک و بهینه‌سازی دسترسی‌های منو:**
  - **نقش ادمین (Admin):** شامل هدر مشخصات و کد اشتراک غیرکلیکی، دکمه میانبر "پنل مدیریت" با آیکون چرخ‌دنده (Settings) (که متد `onEnterAdmin()` را اجرا می‌کند) و دکمه خروج قرمز رنگ (LogOut).
  - **نقش مشتری (Customer):** شامل هدر مشخصات و کد اشتراک غیرکلیکی، دکمه میانبر "سفارشات من" با آیکون ShoppingBag، دکمه "حساب کاربری" با آیکون User و دکمه خروج قرمز رنگ (LogOut).
- **قابلیت Backdrop Dismissal (بستن هوشمند مودال‌ها):** پیاده‌سازی مکانیزم واکنش‌گرا و ارگونومیک برای بستن تمامی مودال‌های برنامه با کلیک بر روی ناحیه بیرونی یا پس‌زمینه تاریک (Backdrop)، شامل:
  - مودال احراز هویت عمومی (AuthModal)
  - فاکتور حرارتی POS ادمین (ThermalInvoice)
  - مودال افزودن مشتری جدید در تب مشتریان
  - مودال سوابق خرید و پرونده الکترونیکی CRM مشتریان
  - مودال ثبت سریع مشتری جدید در بخش POS ادمین
  - مودال گزارش حسابداری انتهای روز (Z-Report / EOD)
  - مودال ویرایش سفارشات ثبت‌شده
  - مودال تایید حذف مشتری
  - مودال ویرایش جزئیات اطلاعات مشتری
  - مودال تایید ریست پایگاه داده کل سیستم
  - مودال تایید حذف فاکتور / سفارش
  - مودال افزودن یا ویرایش غذاها (Menu Items)
  - مودال تایید حذف غذا از منو

### Changed
- دکمه پروفایل هدر در نسخه موبایل به جای باز کردن مستقیم مودال حساب کاربری، منوی کشویی پروفایل را باز می‌کند تا تجربه لمسی و مدیریت حساب برای موبایل و دسکتاپ کاملاً متقارن باشد.

---

## [2.0.0] - فاز اول PublicView - 1405/04

### Added
- Navbar شفاف و sticky با backdrop-blur
- Hero section با CTA اصلی و Trust Badges
- Bottom Sheet برای جزئیات محصول روی موبایل
- Dropdown پروفایل کاربر با امتیاز، سفارشات و تنظیمات
- سبد خرید دو مرحله‌ای (Cart → Delivery & Payment)
- Toast notification برای افزودن به سبد بدون باز شدن خودکار
- آپلود عکس محصول در پنل ادمین (دوربین/گالری/URL)
- لینک‌های واقعی فوتر (واتساپ، اینستاگرام، تماس مستقیم)
- Design System یکپارچه با رنگ‌های برند

### Changed
- نام برند از "پاچینی اتراق ساری (برشته و سوخاری)" به "مرغ بریان اتراق ساری"
- سیستم وضعیت سفارش از ۵ مرحله به ۳ مرحله (confirmed/completed/cancelled)
- SMS فقط در لحظه تایید سفارش ارسال میشه (نه هر مرحله)
- فوتر یکپارچه شد، بخش Contact Section جداگانه حذف شد
- نقشه iframe حذف شد، جایگزین با لینک مستقیم Google Maps

### Removed
- بخش نظرات hardcode شده
- کدهای تخفیف placeholder (BERYOON1405 و غیره)
- خط کپیرایت شخصی از فوتر
- باز شدن خودکار سبد خرید بعد از افزودن آیتم

---

## [نسخه ۱.۳.۰] - ۲۰۲۶-۰۷-۰۵ (تغییرات اخیر و نهایی)

### اصلاحات رابط کاربری و ریسپانسیو (UI/UX Refining)
- **کاهش عرض سایدبار:** عرض سایدبار منوی مدیریت (Sidebar) برای بهینه‌سازی فضا و نمایش عریض‌تر جداول به `w-60` (۲۴۰ پیکسل) کاهش یافت.
- **اصلاح سوابق کل فروش:** اصلاح فیلدهای فیلتر زمانی، جستجوی پیشرفته و وضعیت‌های فاکتور به یک ساختار گرید چهارستونه پایدار و شکیل (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
- **کنترل اقلام سفارش در جدول:** فیلد مربوط به اقلام سفارش در جدول تاریخچه سفارشات به حداکثر عرض `140px` با خاصیت `truncate` مجهز گردید تا از کشیدگی افقی جدول جلوگیری کند و اسکرول چپ و راست در تمام صفحات به زیباترین شکل برطرف شود.

### اصلاح رفتار مودال‌های تو در تو (Nested Modals Logic)
- **رفع مشکل بسته شدن زنجیره‌ای مودال‌ها:** در بخش پرونده الکترونیکی مشتریان (CRM)، پیش از این با ویرایش یک سفارش قبلی و بستن یا ذخیره آن، تمام مودال‌ها (از جمله پرونده مشتری) بسته می‌شدند. این مشکل به طور کامل برطرف گردید. اکنون پس از ویرایش موفق یا انصراف فاکتور، پرونده و سوابق مشتری کماکان باز مانده و مدیر می‌تواند به کار خود ادامه دهد.
- **تراز لایه‌های نمایش (z-index):** با ارتقای لایه مودال ویرایش سفارش به `z-[60]` نسبت به پرونده مشتری (`z-50`)، تعامل چندلایه مودال‌ها به شکلی ارگونومیک و کاملاً حرفه‌ای بدون هرگونه تداخل بصری اصلاح شد.

---

## [نسخه ۱.۲.۰] - ۲۰۲۶-۰۷-۰۴

### بهبودهای عملکردی و منطقی
- **یکپارچه‌سازی سیستم حسابداری انتهای روز (Z-Report):** شبیه‌سازی سیستم بررسی دخل و تطبیق مانده واقعی صندوق با مانده سیستمی به همراه ثبت نام صندوق‌دار شیفت.
- **تکمیل باشگاه مشتریان:** امکان تخصیص خودکار امتیاز بر اساس الگوریتم خرید و کسر امتیازهای وفاداری به صورت داینامیک از مبلغ سبد خرید مشتریان.
- **بهینه‌سازی چاپ حرارتی:** افزودن کدهای CSS اختصاصی `@media print` جهت تنظیم خودکار عرض کاغذ فاکتور و پنهان‌سازی دکمه‌ها و عناصر ناخواسته در خروجی چاپگر.

---

## [نسخه ۱.۱.۰] - ۲۰۲۶-۰۷-۰۲

### امکانات پایه و توسعه اولیه
- **طراحی منوی عمومی (Public View):** پیاده‌سازی صفحه فرود و منوی آنلاین مشتریان با قابلیت جستجوی درجا، فیلتر دسته‌بندی‌ها و بخش سفارش آسان.
- **ایجاد سیستم سبد خرید:** سبد خرید پویا به همراه محاسبه خودکار سهم مالیات و عوارض، هزینه تحویل و آفر تحویل رایگان برای خریدهای بالای حد معین.
- **سامانه مدیریت (Admin POS):** پنل پیشرفته صندوق‌دار با امکان مدیریت محصولات، به‌روزرسانی لحظه‌ای قیمت‌ها، وضعیت موجودی انبار روزانه و مدیریت وضعیت سفارشات (تحویل شده، در حال پخت، لغو شده و غیره).
