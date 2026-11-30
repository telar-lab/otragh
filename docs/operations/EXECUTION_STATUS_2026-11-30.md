# Otragh — Execution Status & Continuity Snapshot

**Snapshot date:** 2026-11-30  
**Repository:** https://github.com/telar-lab/otragh  
**Scope:** Repository/release audit, PR #96 OTP review, PR #99 Staging payment-flag correction, and cross-agent continuity.  
**Status:** Changes are confined to Draft PR branches #96 and #99 plus the docs continuity branch. No merge, workflow dispatch, deployment, migration, private environment mutation, SMS send, payment operation, or Production change was performed.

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

- GitHub REST `/branches?per_page=100` returned **53 branches** at the latest refresh. This includes the docs continuity branch and PR #99's `fix/staging-payment-flags-off-2026-11-30` branch. The full inventory still requires content/PR mapping.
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
- Open Draft; base `develop` at `05b367ca527d0f8198e0977f94a85f3192f06b9b`; current head `7639c281539b223aa19ce992435502d04d0c77a7`; 21 changed files.
- Core controls: configurable hourly/daily phone and IP limits, shared phone/IP cache locks, normalized-phone cooldown, Retry-After, atomic invalid-attempt counting, row-locked challenge consumption and generic unknown-account responses.
- **New timing correction:** admin password-recovery requests now enqueue the same `SendAdminPasswordOtpJob` for known and unknown/ineligible accounts. The job implements Laravel `ShouldBeEncrypted`, and only delivers when the challenge is active, has `user_id`, belongs to an admin with a verified phone matching the normalized challenge destination. Dummy challenges have `user_id=null` and cannot dispatch. One attempt avoids duplicate sends after ambiguous provider timeouts; terminal failure removes the unconsumed challenge and logs sanitized metadata.
- Deploy validation now requires `QUEUE_CONNECTION=database` and `CACHE_STORE=database`, matching the cPanel worker script and shared `cache_locks` table. This is a deployment guard; actual Staging private env values and live worker execution remain unverified.
- Added tests for same queue job count on known/unknown responses, encrypted job marker, dummy non-delivery, verified-admin delivery and database queue/cache deployment requirements.
- Earlier CI run [#46485517360](https://github.com/telar-lab/otragh/actions/runs/46485517360) passed on the earlier head `94be924e...`; it does **not** validate the new queue implementation. Fresh CI [#46489637824](https://github.com/telar-lab/otragh/actions/runs/46489637824) is **in progress** on current head `7639c281...`. No pass claim yet.
- Keep PR #96 Draft and Issue #23 open until current CI passes, Staging queue/cache/worker runtime is verified, and controlled OTP QC passes.

### PR #99 — Staging payment UI flags disabled

- URL: https://github.com/telar-lab/otragh/pull/99
- Open Draft; base `develop` at `05b367ca527d0f8198e0977f94a85f3192f06b9b`; head `375c66533537b1fe4355ad2d023fe62f1adcf4bf`; 6 changed files.
- Backend Staging package flags: `VITE_PAYMENT_LINKS=false`, `VITE_ONLINE_PAYMENT=false`, `VITE_CARD_TO_CARD=false`; standalone frontend: `VITE_CARD_TO_CARD=false`.
- CI script now asserts these flags remain disabled, preventing regression.
- First CI [#46488153317](https://github.com/telar-lab/otragh/actions/runs/46488153317) failed because the old assertion required payment links enabled. Corrected gate passed in [run #46488560305, attempt 2](https://github.com/telar-lab/otragh/actions/runs/46488560305): **SUCCESS** across frontend checks/build, backend quality and both MySQL/InnoDB gates.
- PR remains Draft pending review. Do not dispatch Staging until the fix is integrated and the exact resulting Develop SHA is separately approved.

## 4. Open Issues — live search snapshot

GitHub search returned **26 open Issues total**, including excluded #6. Therefore **25 open Issues are in current scope**:

`#20, #21, #22, #23, #26, #27, #28, #29, #30, #31, #33, #36, #37, #39, #41, #42, #43, #49, #50, #51, #56, #79, #82, #83, #97`.

This is an inventory only, not a completed triage. Refresh each Issue and its comments before changing status or claiming implementation/acceptance.

Priority evidence already visible in this audit:
- #23 is linked to Draft PR #96. The initial CI is green, and an encrypted asynchronous queue correction is now on the branch; latest CI #46489637824 is still running. Staging queue/cache runtime evidence remains outstanding. Keep open.
- #33 is the Staging release/QC gate and must remain open. PR #99's disabled-payment-flag correction passed CI, but is still Draft. No Staging workflow dispatch until integrated and exact SHA approval is refreshed.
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

Continue Otragh from this snapshot. First refresh live GitHub state and read `AGENTS.md`, `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`, `docs/AI_CONTEXT.md`, this file, Issue #23 and PR #96. Verify GitHub Actions run #46489637824 on current PR #96 head `7639c281539b223aa19ce992435502d04d0c77a7`. PR #96 now uses an encrypted `ShouldBeEncrypted` job for admin OTP delivery, enqueues the same job for known and unknown accounts, prevents dummy challenges from dispatching, and requires database queue/cache on deploy. Tests cover queue-path parity, encryption marker, dummy non-delivery, verified-admin delivery and deploy configuration. If CI fails, inspect exact logs and correct without weakening tests. If green, verify Staging queue/cache private config and worker health using sanitized diagnostics; do not send SMS until the owner-controlled Staging test is approved. PR #99's payment flags correction passed CI run #46488560305 attempt 2 and remains Draft pending review. Do not dispatch Staging until the payment-flag fix is integrated and the exact source SHA is approved. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence. Do not dispatch Staging until the payment-flag fix is integrated and the exact source SHA is approved. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence. Do not merge PR #32, change `main`, touch `deploy/production`, or deploy to Staging/Production. Production Freeze remains active. After the stage, update relevant docs, append a dated record to Notion page “Otragh — Execution Control & Continuity Log”, and return one next step with exact evidence.
