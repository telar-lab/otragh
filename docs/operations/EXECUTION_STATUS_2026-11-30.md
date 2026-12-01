## Production dependency baseline vs Staging security fixes — 2026-12-01

This is a **separate pre-existing release/security gap**, not an effect of the accidental `main` commit.

- Current checked-in Production artifact `deploy/production` has release manifest source SHA `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`, build run #44538795233, built 2026-11-19.
- Its actual packaged `vendor/composer/installed.json` contains:
  - `symfony/http-kernel v8.1.11`
  - `symfony/mailer v8.1.10`
  - `symfony/routing v8.1.11`
  These versions match the five advisories reported by Composer Audit (CVE-2026-133743, CVE-2026-133751, CVE-2026-133755, CVE-2026-133746, CVE-2026-133754).
- Current checked-in Staging artifact `deploy/staging` contains `v8.1.12` for all three packages. Issue #53 is correctly closed: its security remediation is present in Develop/Staging. Issue #34 is correctly closed: its npm production audit gate was restored to `high=0 critical=0` on Develop without lowering the threshold.
- Current Develop lockfile also resolves the three Symfony packages to `v8.1.12`. The current Production artifact has not yet received those fixes because Production remains frozen.
- This is evidence about the checked-in release artifacts, not proof of the live Production host's active release; live endpoints remain inaccessible to the available connection.
- Required disposition: keep the Production Freeze. The eventual approved release must include the already-patched Composer/npm dependency state and pass all current audits on the exact Staging candidate before any separate Production approval. Do not patch Production directly.

---

## CI root-cause correction — 2026-12-01

A full review of the failed GitHub Actions job logs corrected the preliminary diagnosis above: the monitoring configuration message is a **warning**, followed by `Environment validation passed`; it is not the failure cause.

- Backend runs #46494390128 and #46502983543 both reached `composer audit`, which failed on 5 Symfony security advisories across 3 packages:
  - `symfony/http-kernel v8.1.11`: CVE-2026-133743.
  - `symfony/mailer v8.1.10`: CVE-2026-133751 and CVE-2026-133755.
  - `symfony/routing v8.1.11`: CVE-2026-133746 and CVE-2026-133754.
- Frontend run #46494390002 completed type-check, production build and the local cPanel deployment simulation, then failed `npm audit --omit=dev --audit-level=high`: 3 high and 1 critical production advisories. The initial `npm ci` summary showed 5 total findings (1 moderate, 3 high, 1 critical).
- The accidental commit changed exactly one source file and did not modify either lockfile; these dependency findings are not introduced by that one-file commit. They are pre-existing release/security blockers that must be investigated and fixed on the appropriate development branches without suppressing audit gates.
- Do not change the monitoring validator, suppress Composer/npm audit, or run `npm audit fix` blindly. Identify affected transitive packages, select safe patched versions, update lockfiles in a dedicated reviewed change, and rerun full tests/audits.
- Corrective PR #101 remains Draft/unmerged. Backend CI is **FAIL** due Composer security audit; frontend type-check/build are **PASS** on the PR head, but full frontend release workflow is **FAIL** due production npm audit findings.

---

## Accidental `main` commit — expanded impact audit — 2026-12-01

### Exact change and correction status
- Commit `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` is the current `main` HEAD. Its parent is `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; GitHub reports exactly one added file: `src/utils/adminOrderEdit.ts`, 61 additions, 0 deletions.
- The file remains present on `main`. Therefore the corrective action is **not complete**.
- Draft PR [#101](https://github.com/telar-lab/otragh/pull/101) proposes only the deletion of that file (0 additions / 61 deletions), on branch `revert/accidental-main-admin-order-edit-2026-11-30`, head `f5b98cecc1497997cfb8fd727e1a95efc89378c0`. It is open, Draft, unmerged, and based on the accidental `main` head. The intended implementation remains in PR #100 and is not deleted there.

### Push-triggered workflows — exact outcome
- Backend release workflow run [#46494390128](https://github.com/telar-lab/otragh/actions/runs/46494390128), event `push`, branch `main`, SHA `e47592ee...`: **FAIL** at backend quality gates. Production Composer install, package cPanel release, and publish deploy branch steps were **SKIPPED**.
- Frontend release workflow run [#46494390002](https://github.com/telar-lab/otragh/actions/runs/46494390002), event `push`, branch `main`, same SHA: **FAIL** at high-severity production dependency audit. Package cPanel release and publish deploy branch steps were **SKIPPED**.
- The Production promotion workflow `.github/workflows/promote-production.yml` is configured for `workflow_dispatch` only and requires a full Staging release SHA. A push to `main` does not trigger this workflow.
- PR #101 backend CI run [#46502983543](https://github.com/telar-lab/otragh/actions/runs/46502983543): frontend type-check and production frontend build **PASS**; backend quality gate **FAIL/BLOCKED** before tests due to missing CI readiness configuration for `/api/v1/health/ready` (`OTRAGH_MONITORING_TOKEN` or `OTRAGH_MONITORING_ALLOWED_IPS`). Do not weaken the readiness check or expose/request secrets to bypass it.

### Production artifact/ref evidence
- Current refs observed: `deploy/staging=c2f9afcac46ff8c8e9194f7971ded76a73032b05`, `deploy/frontend=bf0df69ced065935a4b543178c9c3fbc9203d709`, `deploy/production=68ca2ec99a337a714b353e9ebd362bf2b5e5963c`.
- The checked-in Production `release-manifest.json` identifies source/release SHA `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`, build run #44538795233, built at `2026-11-19T13:59:44Z). This is the parent of the accidental commit, not the accidental commit itself.
- `src/utils/adminOrderEdit.ts` returns 404 on `deploy/production`; it is present on `main`.
- These repository and CI facts show that the accidental commit was **not packaged into the currently checked-in Production release artifact** and did not move the Production deployment ref during the incident.
- **Live Production runtime verification: NOT TESTED / BLOCKED.** The available web connection could not access `https://otragh3.ir/release.json`, `/up`, or `/api/v1/meta`. Do not claim a live-server SHA or runtime state from repository evidence alone.

### Current incident disposition
- Production release impact from this commit: **PASS — no GitHub Production promotion/deployment was triggered; Production deployment ref and checked-in artifact source remain on the pre-incident SHA.**
- Live Production host state: **NOT TESTED / BLOCKED** by endpoint access.
- Main correction: **FAIL / OPEN** — file still exists on `main`; PR #101 is Draft and unmerged.
- PR #101 CI: **BLOCKED** by the backend readiness-environment gate; frontend type-check/build passed.
- No merge, workflow dispatch, Staging/Production deployment, branch deletion, force update, SMS, payment, migration, or runtime mutation was performed during this audit.

### Required next sequence
1. Keep the absolute Production Freeze and PR #32 block in force.
2. Diagnose the CI readiness gate on PR #101 without weakening production validation and without asking for or exposing secrets.
3. Review the one-file deletion and rerun required CI; do not merge while the required gate is failing.
4. Only after corrective PR checks/review are satisfactory, complete the correction through the reviewed PR path; verify the exact resulting `main` state and re-check that no release workflow published a new artifact.
5. Continue the full Issue/PR/branch audit and Staging release-candidate process. No Staging dispatch without exact-SHA owner approval; no Production action without the later separate explicit approval.
6. Obtain live Production release evidence through an authorized owner/cPanel view if an end-to-end runtime assertion is required; never infer it from the GitHub branch alone.

---

## Staging release candidate drift — refreshed 2026-12-01

- Current `develop` HEAD: `05b367ca527d0f8198e0977f94a85f3192f06b9b`.
- Current `deploy/staging` HEAD: `c2f9afcac46ff8c8e9194f7971ded76a73032b05`.
- Both `deploy/staging/release-manifest.json` and `deploy/staging/public/release.json` identify packaged source/release SHA `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, build run #46421014372, built at `2026-11-30T12:42:13Z`.
- GitHub compare confirms current Develop is **61 commits ahead, 0 behind**, with **49 changed files** relative to the packaged Staging source.
- Staging is therefore not at current Develop. This is expected drift during development, not a deployment failure. No Staging workflow was dispatched.
- Issue #33 received this exact preflight evidence. Before Staging dispatch: finish the PR/Issue/branch audit, integrate approved work, review one exact candidate SHA and all release gates, then obtain explicit owner approval for that exact Staging SHA.
- Production remains absolutely frozen.

---

## Critical exception — accidental main commit and corrective PR — refreshed 2026-12-01

- A GitHub `create_file` call for `src/utils/adminOrderEdit.ts` omitted the branch parameter and committed the file directly to `main`.
- Accidental commit: `e47592ee2c8079e9340aaa70aee4fb5f2611ca31`; the file is 61 lines.
- The owner has now explicitly authorized corrective development while reaffirming an absolute Production Freeze. A correction branch `revert/accidental-main-admin-order-edit-2026-11-30` was created from `main`, and the file was deleted on that branch only.
- Draft corrective PR #101: https://github.com/telar-lab/otragh/pull/101
  - Head commit: `f5b98cecc1497997cfb8fd727e1a95efc89378c0`
  - Base `main` remains at `e47592ee2c8079e9340aaa70aee4fb5f2611ca31`.
  - Scope: one file deletion (0 additions / 61 deletions).
  - No merge was performed. No direct write to `main` occurred.
  - PR-triggered Backend quality run [#46502983543](https://github.com/telar-lab/otragh/actions/runs/46502983543) completed with failure: frontend type-check and production build passed, then backend quality stopped at the readiness-environment gate because `OTRAGH_MONITORING_TOKEN` or `OTRAGH_MONITORING_ALLOWED_IPS` must be set for `/api/v1/health/ready`. This is a CI/environment gate, not evidence that the one-file deletion caused a regression. The PR remains Draft and unmerged.
- The original accidental push triggered backend run [#46494390128](https://github.com/telar-lab/otragh/actions/runs/46494390128), which failed at backend quality before package/publish, and frontend run [#46494390002](https://github.com/telar-lab/otragh/actions/runs/46494390002), which failed the high-severity dependency audit before package/publish.
- Previously verified deploy refs remain unchanged: `deploy/staging=c2f9afcac46ff8c8e9194f7971ded76a73032b05`, `deploy/frontend=bf0df69ced065935a4b543178c9c3fbc9203d709`, `deploy/production=68ca2ec99a337a714b353e9ebd362bf2b5e5963c`. No Staging or Production release occurred.
- The intended helper remains on the Issue #97 feature branch / PR #100. Do not remove it there.

---
---

# Otragh — Execution Status & Continuity Snapshot

**Snapshot date:** 2026-12-01  
**Repository:** https://github.com/telar-lab/otragh  
**Scope:** Repository/release audit, PR #96 OTP review, PR #99 Staging payment-flag correction, and cross-agent continuity.  
**Status:** Open PRs are #32, #96, #98, #99, #100 and #101; all except #32 are Draft. The accidental one-file commit remains at the current `main` head pending corrective PR #101. PR #101 frontend type-check/build passed; backend quality failed at the monitoring readiness environment gate. No Staging/Production release, SMS, payment, migration or private environment mutation occurred.

> This file is a dated evidence snapshot, not a substitute for refreshing GitHub, CI, or runtime state before the next action. GitHub branch/PR/Issue state is authoritative for repository facts; runtime claims require Staging evidence.

## 1. Owner constraints — mandatory

- **Absolute Production Freeze:** No Production deployment, release, merge/promotion to a Production deployment ref, code/config/environment/secret/database/migration change, or other Production mutation is permitted until every in-scope Issue, PR, and branch has been audited and finalized; approved changes have been integrated into one coherent release, deployed to Staging, and all Staging integration/regression/security/payment/SMS/user-behavior QC has passed. Only after a final readiness report and a separate explicit owner approval may a Production release be planned.
- Until then, do not touch `deploy/production`, do not dispatch any Production workflow, and do not make any direct Production change. No approval to develop or correct code implies Production release approval.
- PR #32 (`develop` → `main`) remains blocked. `main` must not be changed directly; changes targeting it must go through reviewed PRs and must not trigger or authorize a Production deployment.
- Staging is the only permitted environment for release validation: https://dev.otragh3.ir. Production: https://otragh3.ir is out of scope.
- `OTRAGH_DEBUG_TOKEN` is already configured on Staging. Never ask the owner to recreate it or reveal it. Use only sanitized diagnostics.
- Issue #6 is explicitly excluded from the current scope.
- Real SMS requires a controlled destination and the owner's explicit go-ahead for the specific send. Payment testing must use a confirmed Zibal Sandbox; never perform a live charge.
- Do not request shell/SSH access or commands from the owner; cPanel Terminal/SSH is unavailable.

## 2. Live Git refs observed

| Ref | SHA |
|---|---|
| `develop` | `05b367ca527d0f8198e0977f94a85f3192f06b9b` |
| `deploy/staging` | `c2f9afcac46ff8c8e9194f7971ded76a73032b05` |
| `main` | `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` |
| `deploy/frontend` | `bf0df69ced065935a4b543178c9c3fbc9203d709` |

### Branch comparison findings

- GitHub REST `/branches?per_page=100` returned **55 branches**; `/pulls?state=all&per_page=100` returned **50 PRs**: 6 open (#32, #96, #98, #99, #100, #101) and 44 closed (20 merged, 24 closed unmerged). Of the 55 branches, 5 are long-lived refs, 49 are PR-specific branch heads (PR #32 uses `develop`), and one orphan branch has no PR: `review/zibal-core-f6d35e2`. The 24 closed-unmerged branch audit remains as previously documented: six zero-ahead candidates and 18 stale/superseded unique-commit branches; none has been deleted.
- The 24 closed-unmerged PR branches were compared against current `develop`: six have **0 unique commits** (PR #63, #62, #61, #59, #57, #54); the other 18 have unique commits. Content review shows these are stale/superseded rather than merge candidates:
  - PRs #76/#75/#74: old Q1–Q6/DB preflight implementation and tests; superseded by merged PR #77's exact release approval + SHA contract.
  - PRs #73/#72/#71: old reconciliation scheduler/guard; current `routes/console.php` is identical to the branch version and current Develop contains the later gated implementation via PR #64.
  - PRs #70/#69/#68/#67: customer-source and Snappfood tests; current Develop contains the source migration and stronger privacy/settlement guards via PRs #78/#90. Old branch tests that allowed changing a settled Snappfood order back to cash conflict with current protection.
  - PRs #66/#65: invoice SMS persistence; current Develop contains the migration, job and tests via PR #78. Old branch test rejecting unpaid online invoice SMS conflicts with the current explicit policy allowing manual send for unpaid online orders; current tests add concurrency and privacy coverage.
  - PRs #60/#55/#52: older payment reconciliation/callback/D1 core work; current Develop has later settlement lock-order, callback retry and payment safety behavior via PR #64. #55 callback-inbox tests are superseded by broader current tests; #52 adds only an old composer.lock delta.
  - PRs #48/#45: old Zibal review/amount hardening; current Develop via PRs #46/#64 has stricter parsing, inquiry and review-required handling. #47 is an unrelated connector smoke-test branch with an extra public image/index artifact; not product release material.
- These 18 branches are **retirement candidates only**, not safe to merge. Do not delete/force-update any branch automatically.
- Orphan `review/zibal-core-f6d35e2` is 1 commit ahead / 439 behind `develop`, with 12 changed files around Zibal/Zarinpal provider and reconciliation logic. Its unique commit has no PR and uses an older status classification that treats refund/reversal/merchant states as terminal failures, whereas current Develop keeps refund/reversal/configuration cases reviewable. It also contains Zarinpal fallback code, contrary to the owner's Zibal-primary/Zarinpal-unsupported decision. Do not merge or delete it.
- `deploy/staging` is a packaged deployment-artifact branch, so a raw Git comparison of its tree/history with `develop` is not a valid source-release ancestry test. Its current branch HEAD is `c2f9afcac46ff8c8e9194f7971ded76a73032b05`; its committed `release-manifest.json` and `public/release.json` identify Source Commit `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, Release ID `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, build run `46421014372`, built at `2026-11-30T12:42:13Z`. That workflow run completed successfully. Comparing the manifest Source Commit `5c75e019...` with current `develop` shows Develop is **61 commits ahead and 0 behind**. Thus the checked-in Staging package is based on an ancestor of current Develop and is 61 commits behind current source. This is repository package evidence only; it does not prove what the live Staging host is currently serving. Do not merge or fast-forward the package branch as if it were the source branch.
- `develop` vs `main`: **diverged**; Develop ahead by 453 commits and behind by 3 commits.
- Existing docs branches `docs/staging-continuity-2026-11-30` and `docs/customer-payment-lifecycle-2026-11-30` are also diverged from current Develop and behind by 66 and 68 commits respectively. They are not safe merge candidates as-is. This snapshot is being committed on a fresh docs-only branch based on the observed Develop SHA.
- Branch inventory is now mapped to 48 PR heads plus one orphan branch. Content review of all 18 unique-commit closed branches found their work superseded or incompatible with newer merged behavior; keep them as retirement candidates pending owner authorization. Do not delete, force-update, or merge any working/legacy branch based only on its name or divergence.

## 3. Pull requests

### PR #32 — Develop to Main

- URL: https://github.com/telar-lab/otragh/pull/32
- Open, non-draft, not merged; GitHub currently reports `mergeable=false`.
- Head `develop` = `05b367ca527d0f8198e0977f94a85f3192f06b9b`; base `main` = `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`.
- 453 commits, 192 changed files.
- **Blocked by owner policy. Do not merge.** Full diff/history and preservation of the 3 main-only commits still require review.

### PR #96 — OTP rate-limit hardening

- URL: https://github.com/telar-lab/otragh/pull/96
- Open Draft; base `develop` at `05b367ca527d0f8198e0977f94a85f3192f06b9b`; current head `75c36a5cc75502eb09493ede60dd91a1ce962ca1`; 18 changed files.
- Core controls: hourly/daily phone and IP request caps, shared phone/IP locks, normalized-phone cooldown, Retry-After, atomic invalid-attempt counting, row-locked challenge consumption and generic unknown-account responses.
- Admin password-recovery delivery is moved off HTTP: both known and unknown/ineligible requests enqueue the same `SendAdminPasswordOtpJob`. It implements Laravel `ShouldBeEncrypted`; it delivers only for an active challenge linked to an admin whose verified phone still matches the normalized destination. Dummy challenges (`user_id=null`) cannot deliver.
- The job uses one attempt to avoid duplicate SMS after ambiguous provider timeouts; terminal failure removes the unconsumed challenge and logs sanitized metadata.
- Deploy validation requires `QUEUE_CONNECTION=database` and `CACHE_STORE=database`, matching the cPanel database worker and shared `cache_locks` table.
- Tests cover queue-path parity, encrypted job marker, dummy non-delivery, verified-admin delivery and deploy queue/cache requirements.
- Run [#46490602761](https://github.com/telar-lab/otragh/actions/runs/46490602761) on the prior code head passed backend quality (Pint/PHPStan and **315 tests / 1,788 assertions**) and both MySQL/InnoDB gates, but the workflow was cancelled at the end when later commits superseded it.
- Fresh run [#46490948382](https://github.com/telar-lab/otragh/actions/runs/46490948382) completed **SUCCESS** on the current head `75c36a5c...`: frontend type-check/tests/build, Pint/PHPStan, all 315 Backend tests / 1,788 assertions, and both MySQL/InnoDB concurrency gates passed.
- Keep PR #96 Draft and Issue #23 open until current CI passes, Staging queue/cache/worker runtime is verified, and controlled OTP QC passes.

### PR #99 — Staging payment UI flags disabled

- URL: https://github.com/telar-lab/otragh/pull/99
- Open Draft; base `develop` at `05b367ca527d0f8198e0977f94a85f3192f06b9b`; head `92ecf14b5da1020c7d9fd9ac94a04b8d40603f4b`; 6 changed files.
- Backend Staging package flags: `VITE_PAYMENT_LINKS=false`, `VITE_ONLINE_PAYMENT=false`, `VITE_CARD_TO_CARD=false`; standalone frontend: `VITE_CARD_TO_CARD=false`.
- CI script asserts these flags remain disabled, preventing regression.
- Full CI [#46490301218](https://github.com/telar-lab/otragh/actions/runs/46490301218) passed on latest head: frontend checks/build, backend quality, MySQL/InnoDB idempotency and payment reservation concurrency gates.
- PR remains Draft pending review. Do not dispatch Staging until the fix is integrated and the exact resulting Develop SHA is separately approved.

### Issue #97 / PR #100 — invoice edit reason reliability

- Category: **QC Bug Report**.
- Issue: https://github.com/telar-lab/otragh/issues/97
- Draft PR: https://github.com/telar-lab/otragh/pull/100
- Branch: `fix/issue-97-invoice-edit-reason-2026-11-30`; current head `ea09dffe26f079c89e501a6581748fcba27777bd`.
- Static trace of current Develop and Staging package source `5c75e019...` found no language-specific backend rule: frontend checks only trim/length (but misleadingly says Persian), backend requires string min 3 / max 500, and service stores the reason in history/audit.
- Non-editable order/payment state is a 422 `errors.order`; invalid reason is 422 `errors.reason`; stale optimistic version is HTTP 409. Existing frontend mapping did not distinguish these validation keys.
- Test-first red phase confirmed: initial test-only CI [#46494047008](https://github.com/telar-lab/otragh/actions/runs/46494047008) failed TypeScript because the planned helper was absent. Final implementation CI [#46495739371](https://github.com/telar-lab/otragh/actions/runs/46495739371) passed: frontend checks/build, Pint/PHPStan, 310 Backend tests / 1,769 assertions, and both MySQL/InnoDB gates.
- Backend tests confirm Persian, English and mixed reasons are accepted; audit/history preserves the exact trimmed text. Frontend now uses Unicode code-point length and distinct error messages for reason validation, non-editable status/payment, and 409 stale version. The exact intermittent Staging rejection remains unreproduced; no root cause claimed.
- No Staging/Production invoice was modified. Do not weaken paid/cancelled/voided restrictions or optimistic locking. Exact runtime rejection remains unreproduced without a failing request/response.

## 4. Open Issues — live search snapshot

GitHub search returned **26 open Issues total**, including excluded #6. Therefore **25 open Issues are in current scope**:

`#20, #21, #22, #23, #26, #27, #28, #29, #30, #31, #33, #36, #37, #39, #41, #42, #43, #49, #50, #51, #56, #79, #82, #83, #97`.

This is an inventory only, not a completed triage. Refresh each Issue and its comments before changing status or claiming implementation/acceptance.

Priority evidence already visible in this audit:
- #23 is linked to Draft PR #96. Encrypted asynchronous queue correction passed full CI in #46490948382 (315 Backend tests / 1,788 assertions plus both MySQL/InnoDB gates). Staging queue/cache runtime evidence and controlled OTP QC remain outstanding. Keep open.
- #33 is the Staging release/QC gate and must remain open. PR #99's disabled-payment-flag correction passed full CI (#46490301218) but is still Draft. No Staging workflow dispatch until integrated and exact SHA approval is refreshed.
- #36 is invoice SMS failure; Staging diagnostics are still needed. Debug token is already configured.
- #37 is the Zibal gateway issue; user decision is Zibal as the required gateway. Sandbox end-to-end evidence remains necessary.
- #97 is the reported Persian/English invoice edit reason QC bug; do not infer root cause.
- #6 remains excluded.

## 5. Runtime and release evidence

- The committed Staging package manifests were read from `deploy/staging` and identify source `5c75e019...` / build run `46421014372` (workflow success). The live host endpoints `https://dev.otragh3.ir/release.json`, `/up` and `/api/v1/meta` could not be accessed through the available web connection; live runtime SHA, health, API metadata, migration status and sanitized debug diagnostics therefore remain unverified.
- No current Staging UI walkthrough was performed.
- No SMS was sent and no payment was initiated.
- No workflow_dispatch was run and no branch was promoted.
- The latest Develop SHA in this snapshot is not proven to be deployed on Staging.
- The prior owner confirmation of Staging preflight/exact-SHA approval applies only to the previously approved SHA. It must not be assumed to authorize the current Develop or a newly packaged Staging SHA.

## 6. Documentation and continuity rules

- Read `AGENTS.md`, `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`, `docs/AI_CONTEXT.md`, the relevant domain runbook, and the latest Notion entry before continuing.
- At the end of every Prompt/stage, update the relevant Repository docs and append a dated Notion handoff record. In chat, provide a concise report and a copy-ready next-step prompt.
- Keep source-of-truth boundaries clear: GitHub for code/Issue/PR/CI; `docs/` for technical contracts/runbooks; Notion for cross-chat coordination and decision history; chat for the immediate handoff.
- Never record secrets, full phone numbers, OTPs, cookies, credentials, or raw environment values.

## 7. Single next step

**Verify CI run #46488560305 on PR #99 head `375c66533537b1fe4355ad2d023fe62f1adcf4bf`.** If it fails, inspect the exact assertion and update the CI gate without weakening the owner's feature-flag policy. If it passes, review the config/doc diff and then proceed to the encrypted asynchronous admin OTP delivery work tracked in PR #96 / Issue #23.

### Next-agent prompt

Continue Otragh from this snapshot. First refresh live GitHub state and read `AGENTS.md`, `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`, `docs/AI_CONTEXT.md`, this file, Issue #23 and PR #96. PR #96 head `75c36a5cc75502eb09493ede60dd91a1ce962ca1` passed full CI in run #46490948382: frontend checks/build, Pint/PHPStan, 315 Backend tests / 1,788 assertions and both MySQL/InnoDB concurrency gates. PR #99 payment flags correction passed full CI run #46490301218. PR #100 / Issue #97 is active with a confirmed test-first red run and current implementation CI pending. One accidental file commit is on main; no deploy refs changed, and owner approval is required before reverting it. Do not dispatch Staging until the payment-flag fix is integrated and the exact source SHA is approved. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence. Do not dispatch Staging until the payment-flag fix is integrated and the exact source SHA is approved. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence. Do not dispatch Staging until the payment-flag fix is integrated and the exact source SHA is approved. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence.
