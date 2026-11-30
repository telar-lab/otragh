# Otragh — Execution Status & Continuity Snapshot

**Snapshot date:** 2026-11-30  
**Repository:** https://github.com/telar-lab/otragh  
**Scope:** Read-only repository/release audit and cross-agent continuity.  
**Status:** Audit in progress; no application-code change, merge, deployment, migration, environment mutation, SMS send, or payment operation was performed in this stage.

> This file is a dated evidence snapshot, not a substitute for refreshing GitHub, CI, or runtime state before the next action. GitHub branch/PR/Issue state is authoritative for repository facts; runtime claims require Staging evidence.

## 1. Owner constraints — mandatory

- **Production Freeze:** No change or promotion to Production until every in-scope Issue, PR, and branch has been reviewed, all approved changes are integrated and deployed to Staging, and the complete Staging QC has passed. A separate explicit owner approval is required before any Production action.
- Do not merge PR #32, do not update `main`, and do not update `deploy/production`.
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
| `main` | `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6` |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` |
| `deploy/frontend` | `bf0df69ced065935a4b543178c9c3fbc9203d709` |

### Branch comparison findings

- Repository branch API returned **51 branches at audit start**. This audit then created the additional docs branch `docs/execution-continuity-2026-11-30`; expected current total is therefore **52 branches**. The full inventory still requires content/PR mapping.
- `deploy/staging` is a packaged deployment-artifact branch, so a raw Git comparison of its tree/history with `develop` is not a valid source-release ancestry test. Its current branch HEAD is `c2f9afcac46ff8c8e9194f7971ded76a73032b05`; its committed `release-manifest.json` and `public/release.json` identify Source Commit `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, Release ID `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c`, build run `46421014372`, built at `2026-11-30T12:42:13Z`. That workflow run completed successfully. Comparing the manifest Source Commit `5c75e019...` with current `develop` shows Develop is **61 commits ahead and 0 behind**. Thus the checked-in Staging package is based on an ancestor of current Develop and is 61 commits behind current source. This is repository package evidence only; it does not prove what the live Staging host is currently serving. Do not merge or fast-forward the package branch as if it were the source branch.
- `develop` vs `main`: **diverged**; Develop ahead by 453 commits and behind by 3 commits.
- Existing docs branches `docs/staging-continuity-2026-11-30` and `docs/customer-payment-lifecycle-2026-11-30` are also diverged from current Develop and behind by 66 and 68 commits respectively. They are not safe merge candidates as-is. This snapshot is being committed on a fresh docs-only branch based on the observed Develop SHA.
- Branch inventory and content-to-PR mapping is incomplete. Do not delete, force-update, or merge any working/legacy branch based only on its name or divergence.

## 3. Pull requests

### PR #32 — Develop to Main

- URL: https://github.com/telar-lab/otragh/pull/32
- Open, non-draft, not merged; GitHub currently reports `mergeable=false`.
- Head `develop` = `05b367ca527d0f8198e0977f94a85f3192f06b9b`; base `main` = `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`.
- 453 commits, 192 changed files.
- **Blocked by owner policy. Do not merge.** Full diff/history and preservation of the 3 main-only commits still require review.

### PR #96 — OTP rate-limit hardening

- URL: https://github.com/telar-lab/otragh/pull/96
- Open Draft; 21 commits, 12 changed files; target `develop`.
- Original failing head: `9e7650f5ba00f7acf88c483f5e8d5f480fa8adfe`; formatting-only correction: `15eada3a3b7ef417231da8be1f905e568dda5ac9`; intermediate head after header and test-fixture corrections: `262741d8b2c02a6c09f26661477c5a35ed637d03`; latest head after PHPStan correction: `94be924e25fa369348e82ac708d1a0f817c52ebe`; base SHA: `05b367ca527d0f8198e0977f94a85f3192f06b9b`.
- Intended implementation includes configurable hourly/daily phone and IP limits, shared phone/IP locks, normalized-phone cooldown, Retry-After, atomic invalid-attempt counting, row-locked challenge consumption, and generic unknown-account responses.
- CI run: https://github.com/telar-lab/otragh/actions/runs/46476930984 — **FAILED** on the backend quality-gates step. Frontend type-check, unit tests and production build passed; MySQL/InnoDB gates were skipped after the backend gate failed. Do not describe this PR as CI-passed or merge-ready.
- PR description identifies unresolved requirements: response-time equivalence for admin recovery is not proven while SMS dispatch is synchronous; Staging lock enforcement requires a shared lock-capable cache configuration.
- Run #46485154085 exposed a PHPStan issue in the header-forwarding change after Pint and frontend gates passed; the scope error is fixed in commit `94be924e...`. Current CI run #46485517360 must pass before any merge consideration.

## 4. Open Issues — live search snapshot

GitHub search returned **26 open Issues total**, including excluded #6. Therefore **25 open Issues are in current scope**:

`#20, #21, #22, #23, #26, #27, #28, #29, #30, #31, #33, #36, #37, #39, #41, #42, #43, #49, #50, #51, #56, #79, #82, #83, #97`.

This is an inventory only, not a completed triage. Refresh each Issue and its comments before changing status or claiming implementation/acceptance.

Priority evidence already visible in this audit:
- #23 is linked to Draft PR #96 and its failed CI; keep open.
- #33 is the Staging release/QC gate and must remain open.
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

**Verify CI run #46485517360 on PR #96 head `94be924e25fa369348e82ac708d1a0f817c52ebe`.** If it fails, inspect the exact new failure and correct it without weakening gates. If it passes, review the still-open response-time-equivalence and Staging shared-cache-lock requirements before considering the PR ready for review.

### Next-agent prompt

Continue Otragh from this snapshot. First refresh live GitHub state and read `AGENTS.md`, `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`, `docs/AI_CONTEXT.md`, this file, Issue #23 and PR #96. Verify GitHub Actions run #46485517360 on current PR #96 head `94be924e25fa369348e82ac708d1a0f817c52ebe`. Earlier runs found a Pint style issue, missing Retry-After propagation, two stale validation fixtures, and then a PHPStan scope error in the first header-forwarding edit. The latest correction scopes headers only to error responses; success responses remain unchanged. If the queued run fails, inspect exact logs and fix without weakening tests. Keep PR #96 Draft until full CI, timing/cache requirements and Staging evidence are satisfied. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence.
