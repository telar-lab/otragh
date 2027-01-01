# وضعیت جاری و عملیات پروژه — ۱ ژانویه ۲۰۲۷ (پس از Mergeهای #519 و #521)

> این بخش مرجع جاری است؛ بخش‌های پایین‌تر تاریخچه‌اند. پیش از هر اقدام، وضعیت GitHub و CI دوباره بررسی شود.

- Repository: `telar-lab/otragh`; شاخه توسعه canonical: `develop`.
- Branch heads تازه‌خوانی‌شده:
  - `main`: `6667cbd6a646752f4693eef88d5e6910615ce863`
  - `develop`: `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`
  - `deploy/frontend`: `eaf49a524fa6bbfb6c2e0cd4daf842338d518150`
  - `deploy/staging` و `deploy/production`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`
  - هر پنج شاخه در GitHub بدون branch protection هستند.
- PR #520 (adoption of company POL-21) در 2027-01-01 به Develop ادغام شد؛ merge commit `f1eec11e58064d7fcc285c6e605ed46b31bbfa3c`. Exact PR-head Backend Quality #53159722926 PASS.
- PR #519 (scoped POS customer lookup) در 2027-01-01 ادغام شد؛ merge commit `792d0ad81b01c2456bdff68c7ca12e0e5066b6bd`. Exact PR-head Backend #53159775411 و Browser E2E #53159775424 PASS؛ post-merge Backend #53160400316 و Browser E2E #53160400340 هر دو PASS.
- PR #521 (ACDP-01 / POL-20 v1.1.0 adoption) در 2027-01-01 ادغام شد؛ merge commit و Develop HEAD فعلی `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`. Exact PR-head Backend Quality #53160710868 PASS؛ post-merge Backend Quality #53161212368 PASS (completed 2027-01-01 15:52:21Z).
- Issue #372 همچنان OPEN است؛ PR #519 فقط یک projection محدود POS با permission مشخص را اضافه کرد و به‌معنی تکمیل RBAC کامل، ماتریس نقش‌ها، تمام endpointها یا Separation of Duties نیست.
- Issue #368 همچنان OPEN است؛ صورت‌حساب و UI پایه به Develop رسیده‌اند، اما ledger acceptance، سناریوهای کامل Credit/Debit/Adjustment و Staging verification باقی‌اند.
- Issue #376 (Refund integrity) باز است. PR #518 Draft با head `48f8e4deae38d3fef2a2386bf87dae2a38f16dc9`؛ Backend Quality #53152508123 و Browser E2E #53152508121 PASS هستند، اما base آن `c670cafe...` از Develop عقب است و تا تکمیل #372/SoD و rebase روی Develop فعلی نباید ادغام شود.
- Issue #352 ممیزی جامع Admin/Finance باز است. Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED.
- WIP پروژه همچنان 1 و اجرای ترتیبی است؛ ACDP این محدودیت را تغییر نمی‌دهد.
- Production و `deploy/production` FROZEN / NO TOUCH؛ Staging قدیمی و Diverged است و فقط از package workflow رسمی پس از Preflight قابل بررسی است. هیچ Staging acceptance یا Production readiness از CI PR نتیجه‌گیری نشود.
- Company standards: [POL-20 v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/docs/31-agent-operating-and-api-efficiency.md)، [ACDP-01](https://github.com/telar-lab/engineering-system/blob/main/docs/35-autonomous-continuous-development.md)، [POL-21](https://github.com/telar-lab/engineering-system/blob/main/docs/34-project-operations-management.md) و قالب‌های عملیاتی همگی روی central main ادغام شده‌اند؛ central main HEAD فعلی `649501f79ce6862ab81528792f85113907a897f1`.
- Company Portfolio record: [Otragh](https://app.notion.com/p/448b73a448ec81c39902cf583f9cbb2b). Notion فقط نمای مدیریتی است؛ GitHub Issues/PRs منبع اجرای کار است.
- GitHub Project اجرایی Otragh هنوز ایجاد/راستی‌آزمایی نشده است؛ پیگیری مرکزی: [Engineering System Issue #58](https://github.com/telar-lab/engineering-system/issues/58).
- گام بعدی: ادامه تکمیل RBAC کامل، ماتریس نقش‌ها و Separation of Duties در #372 بر اساس صف Ready و WIP=1؛ PR #518 فقط پس از تکمیل #372/SoD و rebase روی Develop فعلی قابل ارزیابی است.

---

## Snapshotهای تاریخی
# وضعیت مرجع جاری — ۳۱ دسامبر ۲۰۲۶ (Develop HEAD ef335c1a9)

> این بخش جای snapshotهای قدیمی‌تر پایین‌تر را می‌گیرد. پیش از ادامه، وضعیت زنده GitHub/Actions را دوباره بررسی کنید.

## هویت مخزن و انتشار
- Develop HEAD: `ef335c1a9fa484f7914a096a0c04239ff56c04a0` (ادغام PR #504).
- Staging `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ طبق compare گیت‌هاب DIVERGED، 1005 Ahead / 143 Behind؛ merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`. `main`: `6667cbd6a646752f4693eef88d5e6910615ce863`. Production و `deploy/production`: FROZEN / NO TOUCH.
- PR #503 (مستندات) با merge commit `6afc29bf49f96eb37e0a6c46f081edf01c175277` ادغام شد؛ Backend Quality #52975571810 PASS.
- PR #504 (جداسازی state نمایشی تب‌های غیر POS برای هر نمونه، #269) با merge commit `ef335c1a9fa484f7914a096a0c04239ff56c04a0` ادغام شد.
  - ماژول `src/api/adminSectionViewState.ts` + ۴ تست واحد؛ سناریوی Browser E2E جدید `admin-duplicate-non-pos-view-state` برای دو تب Customers و دو تب History در Chromium و Firefox.
  - exact head `b6a62c4fb`: Backend Quality #52978762119 PASS؛ Local Admin SPA Browser E2E #52978762123 PASS (Chromium+Firefox)؛ Staging Admin Auth #52978762137 PASS (فقط harness/auth).
  - post-merge روی `ef335c1a9f`: Backend Quality #52979436523 PASS؛ Local Admin SPA Browser E2E #52979436496 PASS در attempt اول.
  - بررسی محلی: ۳۰۴ تست PASS، lint PASS، build PASS. هیچ assertion ضعیف نشد.
- پاک‌سازی شاخه‌ها: در مجموع ۱۴۱ شاخه غیراصلی حذف شد. از ۱۹۶ شاخه remote در شروع ممیزی، ۱۳۶ شاخه با ادغام واقعی (PR merged یا ancestor در develop/main/staging) و ۳ شاخه با patch کاملاً اعمال‌شده حذف شدند؛ ۵۱ شاخه دارای کار یکتا/غیرادغام‌شده یا superseded باقی ماند و شاخه‌های PR #503 و #504 نیز پس از ادغام حذف شدند. ۵ شاخه اصلی (`develop`, `main`, `deploy/staging`, `deploy/production`, `deploy/frontend`) دست‌نخورده‌اند؛ اکنون ۵۶ شاخه remote وجود دارد.
- PR #496 و #486 پیش‌تر superseded بسته شدند؛ در حال حاضر PR باز وجود ندارد.
- رگرسیون Firefox پس از #500 با PR #502 رفع شد؛ post-merge Browser #52973604035 در attempt 2 PASS شد (attempt 1 بدون تغییر کد FAIL شد و علت قابل بازتولید یافت نشد؛ ریسک flake تحت پایش است).

## کارهای باز و باقی‌مانده Sprint 0
- #269 باز است: state نمایشی تب‌های تکراری Customers/History/Reports/Menu اکنون در هر دو مرورگر با E2E تأیید شده؛ باقی‌مانده: Staging QC و بررسی نهایی رفتارهای دیگر issue.
- #192 باز است: ماتریس کامل workflowهای بحرانی، Firefox warm-profile release transition، responsive/visual breadth و پذیرش رفتاری Staging باقی است.
- #357، #378، #382 باز: لبه‌های Reorder و پذیرش Staging با داده mock/synthetic باقی است.
- #33 باز: انتشار رسمی Staging وابسته به گیت مالک است: تصویر تازه از cPanel با دستور دقیق Cron و schedule، preflight روی exact SHA، approval صریح exact-SHA، سپس workflow رسمی. هیچ dispatch/deployment انجام نشده.
- #352، #372، #360، #376، #363، #362، #373، #368، #358، #359، #366، #369، #370، #371، #428 و issueهای قدیمی #97، #83، #27، #158، #29، #273 باز هستند و شواهد کافی برای بستن ندارند؛ هیچ issueای بدون تأیید Staging بسته نشد.
- Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED؛ Production FROZEN / NO TOUCH. هیچ migration، تغییر Cron/secret/config، پرداخت یا SMS واقعی انجام نشده است.

---
> Historical snapshot notice: every dated status section below this block is retained for audit/history. Older PR numbers, SHAs and OPEN/FAIL statuses are historical and must not override this current block. Re-check live GitHub before continuing.

---

# Canonical handoff — 2026-12-31 (security + POS UI merged)

- Security PR #480 merged: `b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6`; Develop locks `ws@8.23.4`. Issue #478 CLOSED after npm verifier, advisory inventory, Backend Quality, MySQL/InnoDB and Browser E2E PASS.
- POS UI PR #481 merged: `43c13db9a0c203456b357064e1a197d9e7ac5752`; Issue #474 CLOSED. Exact-head Backend Quality #52931152971 PASS, Browser E2E #52931152963 PASS in Chromium/Firefox (POS invoice, Dossier, Invoice SMS; zero independent failures), Staging Admin Auth #52931152965 PASS.
- Post-merge Develop checks on exact SHA `43c13db9a0c203456b357064e1a197d9e7ac5752`: Backend Quality #52931818137, Local Browser E2E #52931818118, Staging Admin Auth #52931818156 are IN_PROGRESS at last refresh. Do not treat merged-head validation as complete until these finish.
- Documentation PR #477 is the only active continuity-doc change; its current branch contains six updated canonical documents. Re-run exact-head CI after this snapshot; do not merge on a stale failed run.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED because #357/#378/#382/#192 and formal Staging release/QC remain open.
- Production FROZEN / NO TOUCH. No Staging deployment, Cron edits, manual migration, real payment/SMS or secret changes.

---

# Latest canonical state — 2026-12-31 (security merge complete)

- Security remediation [PR #480](https://github.com/telar-lab/otragh/pull/480) MERGED; merge commit `b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6`. Develop lockfile read-back confirms `ws@8.23.4`, exact npm registry tarball and integrity.
- Issue #478 CLOSED after all exact-head checks: npm verifier #52930416020 PASS, advisory inventory #52930415895 PASS, Backend Quality #52930415913 PASS, Browser E2E #52930415917 PASS in Chromium and Firefox. Four advisories addressed.
- Old PR #476 CLOSED as superseded. Its previous head Browser E2E #52930305446 passed Chromium/Firefox with zero independent failures, but Backend Quality failed only because that head still used ws@8.23.1.
- Authoritative POS follow-up is [PR #481](https://github.com/telar-lab/otragh/pull/481), head `4fedbe0e1595b69fe8fb3f9db07dd07765a7a823`, based on secure Develop. Backend Quality #52931152971 and Browser E2E #52931152963 are running; Staging Admin Auth #52931152965 is queued.
- Documentation PR #477 remains OPEN; latest Backend Quality #52930963891 is running on its updated branch. Do not merge until exact-head gates finish.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED until #481 full gates and remaining staging acceptance are complete.
- Production FROZEN / NO TOUCH. No Staging deployment, Cron changes, migrations or real payment/SMS operations.

---

# CI progress correction — 2026-12-31

- PR #476 Local Browser E2E #52930305446 PASS on exact head `e322730d745e9aec22e5dd3ec74a04dabfc27043`: full Chromium and Firefox suites; POS UI invoice creation, Customer Dossier, Invoice SMS and all other independent scenarios PASS; zero independent failures.
- PR #476 Backend Quality #52930305381 failed only at production npm audit because its tested head still has ws@8.23.1. No other Backend Quality gate failure was reported. It must be revalidated after the secure dependency lands.
- PR #480 candidate ws@8.23.4: dedicated npm verifier #52930416020 PASS; npm advisory inventory #52930415895 PASS; Backend Quality #52930415913 PASS including all MySQL/InnoDB and production audit gates. Its own Local Browser E2E #52930415917 remains IN_PROGRESS at latest refresh.
- Do not merge #480 until its own Browser E2E passes. Then revalidate #476 Backend Quality on the secure base. PR #477 documentation remains open until its exact-head CI is green.
- Production FROZEN / NO TOUCH; no Staging dispatch or data mutation.

---

# Latest continuation correction — 2026-12-31 (post-CI investigation)

- Security path confirmed: `@google/genai@2.10.0` → `ws@^8.18.0`. Original lockfile 8.23.1 was vulnerable.
- Candidate 8.23.2 was rejected by exact-head npm verifier because npm audit still found High ws advisories through 8.23.3. Current candidate is 8.23.4.
- PR #480: [security lockfile remediation](https://github.com/telar-lab/otragh/pull/480), head `9463894bf54454aa9fe68af25b24d5a6794fbafd`. Dedicated verification #52930416020 PASS: zero npm advisories, lockfile stability, npm ci, frontend typecheck/unit/build and canonical production audit. Backend Quality and Browser E2E are still pending at last refresh.
- POS test root cause: the API enum wire value for a deferred invoice with no Payment row is `payment_status=pending` (PaymentStatus::Pending), not `unpaid`. Keep the business invariants: deferred settlement, reconciliation_required=false, paid_amount=0, remaining_amount=total, no receipt/allocation/payment link.
- The Customer Dossier/Invoice SMS downstream failures were caused by the E2E leaving the expected ThermalInvoice preview modal open after order creation. PR #476 now adds an accessible close label and deterministic finally cleanup; latest head `e322730d745e9aec22e5dd3ec74a04dabfc27043`. New Browser E2E/Backend Quality are running.
- PR #479 was closed as duplicate; PR #480 is authoritative.
- Do not merge either PR until exact-head gates are green. Production remains FROZEN / NO TOUCH.

---

# Authoritative continuation snapshot — 2026-12-31 (latest verified GitHub state)

> This block supersedes older snapshots below. Always re-check the live branch/PR/Actions state before starting new work.

## Canonical repository state
- Repository: [telar-lab/otragh](https://github.com/telar-lab/otragh); default branch is main; active product development branch is develop.
- Current Develop HEAD at this refresh: c6184cece2df249405443a433a3a8a5f5455bffa (PR #475 docs closeout after catalog E2E).
- deploy/staging and deploy/production: 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0.
- Fresh compare: DIVERGED, Develop 986 ahead / 143 behind; merge base 7a2563019adff4fb4be4410c81bada949dad3f71. Never merge these histories or broad-cherry-pick. Staging publication is only through the approved exact-SHA package workflow.
- PR #477 (this continuity documentation PR) is OPEN, not merged; head fcc06ddf2f12189c0e233be86b41d0162e1d4fe6. Backend Quality #52857395333 FAILED only at npm production audit; all prior steps, including backend and MySQL/InnoDB gates, passed.
- PR #476 / Issue #474 remain OPEN and unaccepted. PR head 5dea3c0b66706c494798601882d14af1a8727c31; Backend Quality #52856231084 failed npm audit; Local Browser E2E #52856231065 failed POS-UI-01D in Chromium and Firefox, with subsequent Dossier/Invoice-SMS click failures due to modal overlay/cleanup isolation. No assertions may be weakened.

## Sprint 0 — Stabilization
**Status: IN PROGRESS / NOT ACCEPTED.**
- Completed local Browser coverage: Fake Payment Link callback/amount-changed (#458), FakeSmsProvider invoice SMS and voided-invoice CTA guard (#468), catalog CRUD/availability/reload persistence (#471), receipt lost-response idempotency local tests (#382), and Reorder local path (#378). Evidence and exact SHAs are in the Sprint Regression report.
- #474/#476: actual Quick Customer modal → POS selection → draft restore → invoice creation path is still FAIL/NOT ACCEPTED. Fix the persisted invoice contract assertion/root cause, then isolate and close modal state between scenarios; retain full cleanup assertions.
- #478 is the newly opened security blocker for ws@8.23.1 in production dependency graph. Both GHSA-rx28-c24h-x234 and GHSA-w7p6-25gg-jppr affect >=8.0.0 <8.23.2. Update dependency resolution/lockfile to patched >=8.23.2 after tracing the dependency path; no audit suppression.
- #357 remains open for Reorder correctness/edge cases; #378 local PASS but Staging version-aligned acceptance pending; #382 local exactly-once receipt retry PASS but Staging mock-data acceptance pending.
- #192 remains the umbrella for critical Browser E2E. Do not close until all critical scenarios and acceptance gates are complete.
- #33 remains the official Staging release/QC gate. Owner must provide a fresh cPanel screenshot showing the exact live Staging backend poll/deploy Cron command and original schedule before any release dispatch.

## Sprint 1 — Finance/RBAC foundations
- #364 is CLOSED as an architecture/design milestone. ADR-020 was accepted via PR #429; this approves the financial-core architecture only, not ledger/runtime implementation, refunds, adjustments, register attribution or multi-business behavior.
- #372 remains OPEN. ADR-021 / RBAC architecture is documented, but complete backend route enforcement, scoped DTO/projections, branch/register/business scoping, separation-of-duties, audit and runtime acceptance are not complete. Phase 4A business ownership columns/relationship checks must not be mistaken for full Admin route isolation.
- #352 remains OPEN as the comprehensive Admin/Finance audit umbrella. Continue by evidence-backed child issues and preserve dependency order in the Sprint Plan.

## Release / safety boundaries
- Staging is not version-aligned; no dispatch, package publication, deployment or business/payment mutation is authorized by this snapshot.
- Production and deploy/production remain FROZEN / NO TOUCH.
- No real payment, refund, settlement, campaign/bulk SMS, Cron edit, private env/secret change or destructive migration.
- cPanel has no usable Terminal/SSH. Never ask the owner to run shell/CLI commands. Hosting owner actions use cPanel GUI only; phpMyAdmin is read-only for checks.
- PASS means exact evidence at exact SHA. Authentication smoke is not behavioral Staging QC. A local Browser PASS is not Staging acceptance.

## Handoff rule
Read this file, AGENTS.md, Sprint Plan, Sprint Regression report, QC checklist and Staging release handoff first. Then refresh GitHub issues/PRs/Actions and current branch SHAs. Pick the highest-priority unblocked task, avoid duplicating completed tests, test-first, and update all affected records before declaring completion.

---

# Authoritative Sprint 0 update — 2026-12-31 02:35 +03:30

## Admin catalog Browser E2E — completed
- PR #472 merged at `5881a5ec3282a35b2320aceb3249c89392dc9aa0`: added category display-order editing to Admin UI, mapping `sort_order` to `sortOrder`, and Local Browser coverage for category/item CRUD and availability.
- PR #473 merged at `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`: strengthened the test to re-read category name/order and item price/description/availability from fresh API responses after a full page reload.
- Issue #471 CLOSED / COMPLETED. Parent #192 remains OPEN.
- Exact post-merge checks on final Develop SHA `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c` all PASS:
  - Backend Quality #52853111644.
  - Local Admin SPA Browser E2E #52853111613 — Chromium and Firefox.
  - Staging Admin SPA Auth E2E #52853111666 — authentication only, not Staging business/payment QC.
- The Browser scenario passed in both browsers: create/rename category, set sort order, create/edit menu item, unavailable item remains in Admin but disappears from Storefront, re-enable returns it to Storefront, full reload persistence for category and item fields, and synthetic item/category archive cleanup.
- The first PR run exposed real harness issues (mobile viewport leaked from responsive checks; ambiguous Firefox heading selector). They were corrected without weakening assertions. A later audit added the missing after-reload API assertions.

## Next critical E2E gap
- New child #474 OPEN under #192: prove the actual Admin UI path Quick Customer modal → POS customer/item selection → draft restore after reload → invoice creation from the UI.
- Existing Reorder and Invoice SMS tests seed customer/order through API; they do not prove this complete POS UI path. #474 is Local CI-only, synthetic data, deferred/unpaid with zero initial payment, and cleanup by cancellation/archive. No real payment/SMS.

## Current Develop/Staging version gate
- `develop`: `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`.
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Fresh read-only compare: DIVERGED, Develop 985 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Compare output is capped at 300 file entries. Do not merge branch histories or broad-cherry-pick.
- #378 and #382 remain Local PASS / Staging acceptance pending. #357 remains OPEN for remaining Reorder contract/edge cases. #192 remains OPEN for remaining critical workflows. #33 remains OPEN for official Staging release/QC.

## Release gates and safety
- Before any Staging release dispatch, owner must provide a fresh cPanel screenshot showing the exact live Staging backend poll/deploy Cron command and original schedule. Existing Cron inventory is historical. No Cron change.
- Use only the official exact-SHA package workflow after the release gates and owner approval. No dispatch, package publication, Staging deployment, migration, business/payment mutation, real payment/SMS or Production operation occurred in this work.
- Staging Auth PASS is authentication evidence only, not behavioral Staging QC.
- Production and `deploy/production` remain FROZEN / NO TOUCH.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED.

---

# Authoritative Sprint 0 update — 2026-12-31 01:55 +03:30

## Latest merged implementation and exact-SHA evidence
- Current `develop` HEAD: `89a2d0a86b8d658890be94f2992d533ef90f2385` (PR #469). Post-merge Backend Quality #52846029866 PASS; Local Admin SPA Browser E2E #52846029882 PASS in Chromium and Firefox; Staging Admin SPA Auth E2E #52846029951 PASS (authentication only, not Staging business/payment QC).
- PR #469 merged: [fix(admin): guard invoice SMS on voided orders and cover fake provider E2E](https://github.com/telar-lab/otragh/pull/469). Issue #468 CLOSED / COMPLETED. Parent #192 remains OPEN.
- New `invoice-sms-fake-provider` Browser scenario passed in both Chromium and Firefox: synthetic customer/order, UI invoice SMS action, `status=sent`, `invoice_sms_status=sent`, count=1, zero cost, `fake-*` provider message ID, `sms_campaign_id=null`, invoice-safe body and visible success state. It then voids the synthetic invoice, reloads the dossier and confirms the SMS CTA is hidden. No real SMS provider was used.
- Customer checkout/profile and checkout idempotency passed in both browsers. Playwright customer checkout uses `Asia/Tehran` to match product/server timezone; the prior UTC mismatch was correctly rejected by backend pre-order horizon validation. No backend validation was weakened.
- PR #467 docs closeout merged at `1697b2406b560568ae2d43fafe3ed4e22de86ea5`.

## Current Develop/Staging version gate
- `develop`: `89a2d0a86b8d658890be94f2992d533ef90f2385`.
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Fresh read-only compare: DIVERGED, Develop 982 commits ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Do not merge these histories or broad-cherry-pick.
- #378 local Reorder remains PASS; Staging acceptance remains pending version-aligned runtime + deterministic synthetic fixture. Prior Staging attempt was inconclusive and did not commit an order.
- #382 local lost-response retry remains PASS with same key and exactly one Receipt + active Allocation; Staging mock-data acceptance remains pending.
- #357 remains OPEN for Reorder contract/edge-case acceptance. #192 remains OPEN for remaining critical workflow coverage; child #468 is complete. #33 remains OPEN for official Staging release/QC.

## Release gates and safety
- Before any Staging release dispatch, the owner gate in #33 still requires a fresh cPanel screenshot showing the exact Staging backend poll/deploy Cron command and original schedule. Existing Cron inventory is historical. No Cron change.
- Release only through the official exact-SHA `workflow_dispatch` package path after all release gates and approval. No dispatch, package publication, Staging deployment, migration, business/payment mutation, real payment/SMS or Production operation occurred in this work.
- Production and `deploy/production` remain FROZEN / NO TOUCH.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED until remaining critical E2E, approved Staging package identity/runtime checks and behavioral QC are complete.

---

# Sprint 0 authoritative status — 2026-12-31 00:46 +03:30

## Revalidation after PR #466
- Current `develop` HEAD: `57100fbc86699a9c9af62e24cfa9257697113023` (docs-only PR #466 merge). Latest exact-head Backend Quality evidence for #466: Run #52834469096 PASS; because the final changes were documentation-only, the Local Browser E2E path filter did not run again on this SHA. Latest code-bearing post-merge Browser E2E remains Run #52832109099 on `796c17a2bdceb102233e1a525c103122f7027065`, PASS in Chromium and Firefox.
- Current `deploy/staging` HEAD: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`. Fresh read-only compare: DIVERGED, Develop 980 ahead / 143 behind, merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Compare output is capped; do not merge histories or broad-cherry-pick.
- #378: local Reorder is accepted in Chromium/Firefox on Develop, but Staging acceptance remains blocked by version alignment and deterministic fixture readiness. Prior Staging attempt was inconclusive (mutable catalog availability + HTTP 429); no order was committed. Keep open.
- #382: local lost-response retry is accepted in Chromium/Firefox with the same idempotency key and exactly one Receipt + one active Allocation linked to Payment. Staging mock-data acceptance remains pending. Keep open.
- #192 remains OPEN. The current local browser suite has verified the completed flows recorded below, including Payment Link fake callback, amount-changed, checkout idempotency, customer OTP/profile, customer dossier, POS reorder, receipt retry and Admin session. Remaining acceptance still includes broader customer/invoice/catalog workflows, SMS Mock, multi-workspace lifecycle edges and warm-profile Firefox release transition; map each remaining scenario to an isolated deterministic fixture before implementation.
- #33 remains OPEN. No package dispatch, Staging deployment, migration, business/payment mutation, real payment/SMS or Production operation occurred. Production and `deploy/production` remain FROZEN / NO TOUCH.

## Next safe execution gates
1. Continue independent Local CI-only #192 coverage where no Staging credentials or business mutation are needed; do not duplicate already passing scenarios.
2. For #378/#382 Staging acceptance, wait for the official package path and version-aligned runtime; preserve fail-closed behavior.
3. Before any Staging release dispatch, resolve the owner gate in #33: a fresh screenshot identifying the exact Staging backend poll/deploy Cron command and original schedule is required. Existing Cron inventory is a historical snapshot, not live verification. Do not edit any Cron; Scheduler, Queue and all Production Cron jobs stay untouched.
4. Release workflow is manual `workflow_dispatch` on exact `develop`; it checks the exact-SHA Backend Quality push run, secret scan, frontend tests/build, backend quality, package manifests, and fast-forward publication. This note does not authorize dispatch or deployment.
5. Sprint 0 stays IN PROGRESS / NOT ACCEPTED until remaining E2E, approved Staging package identity, runtime checks and behavioral QC are complete.

---

# Sprint 0 authoritative status — 2026-12-30 20:32 UTC

## #458 closeout and new cross-workstream evidence
- #458 CLOSED / COMPLETED. PR #463 merged at `796c17a2bdceb102233e1a525c103122f7027065`; exact post-merge Develop Backend Quality #52832109153 PASS (28/28), Local Admin SPA Browser E2E #52832109099 PASS in Chromium/Firefox, Staging Admin SPA Auth #52832109122 PASS.
- PAY-05 Local CI-only Payment Link matrix merged via PR #464 at `6552bbf0b336438567f6886a21545e6c3957fb1f`; docs PR Backend Quality #52832843947 PASS.
- PR #465 superseded AI_CONTEXT, CHANGELOG, Payment/Staging handoff and Sprint Plan snapshots; merged at `cff2aace4a5bcbd69dbce47b5e50bbee612b1ffb`.
- The same full Local Browser E2E run #52832109099 also passed `pos-reorder` and `customer-receipt-lost-response-retry` in Chromium and Firefox. For receipt retry: first response lost after commit, same idempotency key reused, exactly one Receipt and one active Allocation linked to Payment. This is new Develop/local evidence for #378/#382, not Staging business acceptance.

## Current version gate — read-only evidence
- Current Develop: `cff2aace4a5bcbd69dbce47b5e50bbee612b1ffb`.
- Current `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- GitHub compare result: DIVERGED, Develop 979 commits ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Compare response capped at 300 changed files.
- Do not merge branch histories or cherry-pick broad ranges. Only the official artifact/package workflow may publish a release candidate after dependency gates and required approval.
- Prior Staging Reorder attempt #52774028660 was inconclusive (synthetic menu item not currently orderable in Chromium; Firefox hit HTTP 429). It did not commit a new order. #378 remains OPEN until deterministic fixture + version-aligned Staging QC pass.
- #382 remains OPEN: Develop/local lost-response retry is now verified in both browsers, but Staging mock-data acceptance remains outstanding.
- #357 remains OPEN for full Reorder contract/edge-case acceptance. #192 remains OPEN for remaining critical workflow coverage. #33 remains OPEN; no package dispatch or Staging deployment.

## Safe continuation order
1. #378 version-aligned Staging acceptance (read-only preparation only until official release gate allows it; preserve fail-closed behavior).
2. #382 Staging mock-data acceptance; local browser retry and Backend Quality evidence are already green.
3. #357 remaining Reorder edge cases/contract gaps, coordinated with #378.
4. #192 remaining critical workflow matrix.
5. #33 official Staging release/QC.
No Staging business/payment mutation, real payment/SMS, or Production operation. Production remains FROZEN / NO TOUCH.

---

# Authoritative continuation update — 2026-12-30 20:26 UTC

## Payment Link Fake Callback (#458) — CLOSED / COMPLETED
- Implementation PR #463 squash-merged to `develop`: `796c17a2bdceb102233e1a525c103122f7027065`.
- Exact post-merge Develop CI on that SHA: Backend Quality #52832109153 PASS (28/28); Local Admin SPA Browser E2E #52832109099 PASS in Chromium and Firefox; Staging Admin SPA Auth E2E #52832109122 PASS.
- Both browsers passed `payment-link-fake-callback` (callback verification, Payment/PaymentLink settlement, public/Admin state parity, replay without duplicate Payment) and `payment-link-amount-changed`; full profile also passed POS reorder, customer dossier, lost-response receipt retry, checkout idempotency, OTP/profile and Admin session.
- GitHub-hosted runner policy step PASS; sanitized Browser logs had zero opaque Payment Link token path occurrences.
- Canonical QC checklist PAY-05 added by PR #464, merged at `6552bbf0b336438567f6886a21545e6c3957fb1f`; Backend Quality #52832843947 PASS.
- #458 CLOSED. Umbrella #192 remains OPEN for remaining critical workflow coverage.

## Safety / release boundary
No Staging deployment or business/payment mutation, real payment/SMS, live migration, Cron/secret/config change or Production operation occurred. Production and `deploy/production` remain FROZEN / NO TOUCH. Do not infer Staging business/payment QC from the Staging Auth E2E pass.

## Current continuation
Re-read current Sprint 0 dependency graph before selecting the next task. Latest plan: #378 version gate → #382 backend idempotency/Staging acceptance → #270 final reconciliation/acceptance → #192 remaining coverage → #33 Staging release/QC. #357/#378 are the Reorder workstream; #378 code is in Develop, while version-aligned Staging acceptance remains blocked by stale `deploy/staging`. Do not weaken fail-closed behavior or mutate Staging to bypass the gate.

---

## پذیرش Exact-code CI برای اصلاح Fake Payment Link E2E — 2026-12-30 19:43 UTC

- PR #463: `https://github.com/telar-lab/otragh/pull/463`; کد/test baseline دقیق `1a0704d0bcc5c35e281c4fa487118ae113c5253a`.
- Backend Quality #52825347027: PASS، 28/28 steps.
- Local Admin SPA Browser E2E #52825346887: PASS در Chromium و Firefox. در هر دو مرورگر سناریوی `payment-link-fake-callback` با callbackVerified، paymentLinkSettled، publicAndAdminStateMatched و replayDidNotDuplicatePayment موفق شد؛ سناریوی `payment-link-amount-changed` نیز PASS شد.
- Staging Admin SPA Auth #52825346866: PASS برای harness/auth؛ job دارای credential برای Staging عمداً اجرا نشد. این نتیجه Staging business/payment QC یا deployment نیست.
- گیت `Enforce GitHub-hosted runner policy` در Browser job PASS شد؛ هیچ فایل workflow در PR تغییر نکرده است.
- Browser diagnostics مسیرهای `/api/v1/payment-links/{token}` و `/pay/{token}` را پیش از log به `[redacted]` تبدیل می‌کند.
- کد روی SHA بالا تأیید شده است؛ اگر صرفاً مستندات این PR تغییر کند، باید exact final PR head نیز دوباره CI شود. هیچ Merge/Release/Deploy انجام نشده؛ Issue #458 تا post-merge Develop CI باز می‌ماند و Sprint 0 هنوز NOT ACCEPTED است.

---

## تکمیل Hardening لاگ‌های Browser E2E — 2026-12-30 19:38 UTC

- در بررسی failure قبلی مشخص شد trace مرورگر، opaque token لینک پرداخت را در pathname لاگ می‌کرد؛ این یک شکاف privacy در diagnostics تست بود، نه افشای runtime credential.
- در شاخه PR #463، helper `redactPaymentLinkPath()` مسیرهای `/api/v1/payment-links/{token}` و `/pay/{token}` را پیش از ثبت trace/error به `[redacted]` تبدیل می‌کند. currentPath تشخیصی نیز از همین helper عبور می‌کند.
- هیچ مقدار token در مستندات یا گزارش جدید کپی نشده است. PR #463 باید پس از CI روی head نهایی، عدم رگرسیون پرداخت و عدم ثبت token را نیز اثبات کند.

---

## اصلاحیه پس از ادغام Fake Payment Link — 2026-12-30 19:30 UTC

- Develop HEAD فعلی: `96263c123b320db8bb1082e016fdc7200d93a6b5`؛ PR #460 ادغام شده و PR #458 هنوز OPEN است.
- Post-merge Backend Quality #52822789962 روی همین SHA: PASS؛ Staging Admin SPA Auth #52822790035: PASS (فقط auth-session/harness؛ job دارای credential برای Staging در این رویداد اجرا نشد).
- Post-merge Local Admin SPA Browser E2E #52822789981: FAIL در سناریوی Chromium برای fake Payment Link. لاگ sanitized نشان می‌دهد POST شروع پرداخت با HTTP 201 انجام و مرورگر واقعاً GET به callback محلی زده و HTTP 302 دریافت کرده است؛ شکست در assertion تست بود که وجود `data.next_action.redirect_url` در JSON پاسخ start را الزام می‌کرد، در حالی که navigation واقعی callback مشاهده شده بود. بنابراین این شواهد، failure تست/قرارداد مشاهده را ثابت می‌کند؛ نه failure settlement و نه PASS کامل پرداخت را.
- اصلاح test harness در شاخه `fix/458-postmerge-e2e-redirect-observation-2026-12-30` و commit `46075ed3e7592f2537e3e5691c8511bb9848705b`: پاسخ start فقط از نظر status معتبر بررسی می‌شود؛ مسیر واقعی مرورگر با URL/method/status پاسخ callback (GET، مسیر fake callback، HTTP 302) assert می‌شود. سپس redirect target، paid state عمومی/Admin و replay همچنان جداگانه بررسی خواهند شد.
- پذیرش #458 منوط به Backend Quality، Local Browser E2E Chromium/Firefox، runner policy و PR-safe Staging harness روی exact PR head و سپس هر سه post-merge Develop CI روی exact merge SHA است. تا آن زمان #458 و Sprint 0 باز/NOT ACCEPTED می‌مانند.
- PR #461 یک مسیر تکراری است؛ کامنت‌های ثبت‌شده در آن مسیر canonical را #460 اعلام کرده‌اند. هیچ Merge از #461 انجام نشود؛ بستن آن به‌عنوان duplicate پس از حفظ ارجاع انجام می‌شود.
- هیچ Staging deployment/mutation، real payment/SMS، migration، Cron یا Production operation انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.

---

## آخرین گیت انتشار PR #460 — 2026-12-30

- PR #460 همچنان Draft/Open است؛ آخرین تغییر E2E، APP_URL را به SPA/Vite origin تغییر داده و مرورگر باید redirect و replay را به همان Payment Link دنبال کند.
- شواهد قطعی قبلی روی implementation code SHA `3c8946133b74d8744bfd43413a0f120e47b7cae4`: Backend Quality #52819841149 (28/28) و Local Browser E2E #52819841152 (Chromium + Firefox) PASS؛ Staging Auth harness #52819841184 PR-safe PASS و credentialed Staging job SKIPPED.
- Commitهای بعدی شامل refinement مسیر browser redirect و مستندات‌اند؛ exact current SHA را فقط از PR #460 بخوانید و پیش از Merge، Backend Quality، Local Browser E2E، runner policy و PR-safe Staging harness را روی همان SHA تأیید کنید.
- Issue #458 تا post-merge Develop CI باز می‌ماند؛ Issue #192 و Sprint 0 نیز باز/NOT ACCEPTED هستند.

---

## Snapshot اجرایی معتبر — 2026-12-30 19:11 UTC

- **Develop HEAD:** `8ff4c90ae1d0cf538969a4ea78b2a074733f4ae5`؛ PR #459 مستندات تداوم را با موفقیت ادغام کرد.
- **Issue #458 / PR #460:** پیاده‌سازی Fake Payment Link callback آماده است؛ PR #460 هنوز Draft/Open و ادغام‌نشده است. Current PR head و same-origin E2E refinement commit: `3d2d0796db1287da35fbe2ccb31fc0fabbfc0a59`؛ implementation commit: `3c8946133b74d8744bfd43413a0f120e47b7cae4`. Backend/Browser exact-code CI روی implementation commit PASS شده؛ latest-head CI پس از callback Browser E2E validation و docs refresh گیت نهایی Merge است.
- **Backend Quality #52819841149:** SUCCESS، 28/28 steps.
- **Local Admin SPA Browser E2E #52819841152:** SUCCESS؛ Chromium و Firefox هر دو PASS. سناریوهای amount_changed و Fake callback موفق‌اند؛ paid state در صفحه عمومی و Admin یکسان، replay بدون duplicate Payment.
- **Staging Admin SPA Auth E2E #52819841184:** PR-safe harness PASS؛ credentialed Staging job عمداً SKIPPED. این run به معنی Staging runtime QC یا deploy نیست.
- **Fake callback safety:** route فقط در local/testing ثبت می‌شود؛ Controller و PaymentService هر دو Environment + driver=fake را enforce می‌کنند. Fake authority عددی 18 رقمی است. Callback inbox از provider identity خودش استفاده می‌کند و server-side Fake verification/settlement مشترک و idempotent است.
- **Rate limit:** سقف 10/min حفظ شده؛ named limiter برای شروع پرداخت با کلید IP + SHA-256 توکن لینک مستقل است تا لینک‌های متفاوت یکدیگر را محدود نکنند.
- **Regression coverage:** success، exactly-once، replay، unknown/malformed callback، driver/env guard، amount mismatch، disabled/cancelled/expired links و Browser E2E Chromium/Firefox.
- **No migration** و هیچ تغییر runtime/secret/config عملیاتی انجام نشده است. هیچ Zibal/Sandbox، پول واقعی یا SMS واقعی استفاده نشده است.
- **Issue #192:** OPEN؛ فقط این child task تکمیل شده و کل ماتریس E2E و Release Gate/Staging QC هنوز تمام نشده است. **Sprint 0 = IN PROGRESS / NOT ACCEPTED**.
- **Sprint 1 / #372:** همچنان فعال؛ permission registry، middleware foundation، scoped-read matrix، audited role lifecycle و business ownership spine ادغام شده‌اند؛ write propagation، scoped DTO، route enforcement، branch/register scope، SoD و UI context باقی‌اند.
- **Canonical branches:** `main` = `6667cbd6a646752f4693eef88d5e6910615ce863`; `develop` = `8ff4c90ae1d0cf538969a4ea78b2a074733f4ae5`; `deploy/frontend` = `eaf49a524fa6bbfb6c2e0cd4daf842338d518150`; `deploy/staging` و `deploy/production` = `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- **Divergence:** Develop نسبت به Staging/Production برابر 975 ahead / 143 behind؛ نسبت به main برابر 850 ahead / 30 behind؛ هر دو diverged. هیچ sync/merge مستقیم انجام نشود.
- آخرین Branch API پنج شاخه canonical را `protected=false` گزارش کرده است؛ protection فعال فرض نشود.
- **Staging:** هیچ package/build/deploy/migration/business QC در این نوبت انجام نشده؛ فقط harness PR-safe اجرا شد. **Production و deploy/production = FROZEN / NO TOUCH**.

### گام بعدی
پس از افزودن این Snapshot و اجرای مجدد exact-head CI، PR #460 با squash در Develop ادغام شود؛ post-merge Develop CI بررسی گردد؛ Issue #458 بسته شود. PR #461 نسخه موازی/تکراری همین task است و پس از تثبیت PR #460 با ارجاع به آن بسته شود. Issue #192 و Sprint 0 باز می‌مانند تا بقیه ماتریس و Gate #33 تکمیل شود.

---

## آخرین وضعیت اجرایی Otragh — 2026-12-30 18:38 UTC

این Snapshot بر وضعیت‌های قبلی این فایل اولویت دارد؛ برای وضعیت زنده همیشه GitHub را Refresh کنید.

- **Develop HEAD:** `8b3eefebe4efbe9517e63aa96c6ece844d0336f7`؛ PR #457 با squash merge ادغام شده است.
- **PR #457 / Issue #192:** سناریوی Browser E2E برای Payment Link با مبلغ تغییرکرده در Chromium و Firefox ادغام شد. Post-merge CI روی Develop SHA بالا: Backend Quality #52814005404 PASS؛ Local Browser E2E #52814005409 PASS؛ Staging Admin SPA Auth E2E #52814005495 PASS؛ hosted-runner policy #52814005750 PASS.
- Staging Auth E2E فقط پروفایل `auth-session` را اجرا کرد؛ ورود Admin، dashboard، reload/session recovery و logout. هیچ business/payment/SMS scenario در آن اجرا نشد و این Run به معنی Staging deployment یا Payment QC نیست.
- **Issue #192:** OPEN؛ باقی ماتریس Browser E2E و Release Gate هنوز کامل نیست.
- **Issue #458:** ایجاد شد تا Fake Payment Link callback فقط در local/testing تکمیل شود. بررسی سورس نشان داد Fake provider فعلی authority/query contract و provider identity سازگار با Zibal callback handler ندارد؛ این شکاف، local E2E موفق را مسدود می‌کند. هنوز هیچ کدی برای آن تغییر نکرده است.
- **Sprint 0:** IN PROGRESS / NOT ACCEPTED؛ #192 و Staging QC وابسته باقی‌اند.
- **Sprint 1 / #372:** فعال؛ permission registry، middleware foundation، scoped-read matrix، audited role lifecycle و business ownership spine ادغام شده‌اند؛ write propagation، scoped DTO، route enforcement، branch/register scope، SoD و UI context هنوز باقی‌اند.
- **شاخه‌های canonical:** `develop` = `8b3eefebe4efbe9517e63aa96c6ece844d0336f7`؛ `main` = `6667cbd6a646752f4693eef88d5e6910615ce863`؛ `deploy/frontend` = `eaf49a524fa6bbfb6c2e0cd4daf842338d518150`؛ `deploy/staging` = `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ `deploy/production` = `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- **Divergence:** Develop نسبت به Staging/Production برابر 974 ahead / 143 behind؛ نسبت به main برابر 849 ahead / 30 behind؛ هر دو diverged هستند. هیچ merge/sync مستقیم انجام نشود.
- آخرین Branch API هر پنج شاخه canonical را `protected=false` گزارش کرده است؛ branch protection فعال فرض نشود.
- هیچ Staging package/build/deployment، migration یا payment/SMS واقعی انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.

### گام بعدی واحد
اجرای Issue #458 test-first: callback محلی Fake provider با provider identity مستقل، idempotent callback inbox و server-side fake verification؛ route باید خارج از local/testing یا با driver غیر fake همیشه 404 بدهد. سپس Local Browser E2E موفق/ناموفق/replay در Chromium و Firefox و exact-SHA CI. Issue #192 تا تکمیل کل ماتریس باز می‌ماند.

---

## آخرین وضعیت اجرایی Otragh — 2026-12-30 18:28 UTC

این Snapshot بر وضعیت‌های قدیمی‌تر این فایل اولویت دارد؛ GitHub همچنان مرجع SHA، PR و CI است.

- **Develop HEAD:** `ff90408938f46a44992dd45820f1c5c2587ac46e`؛ آخرین تغییر ادغام‌شده PR #456 است. PR #457 هنوز ادغام نشده و روی شاخه مستقل قرار دارد.
- **PR #457 / Issue #192:** Branch `test/192-payment-link-amount-changed-browser-e2e-2026-12-30`، exact head `f9426f13cd8d7210a72bbeeee042a97d2c1919f9`. سناریوی Browser E2E برای Payment Link با وضعیت `amount_changed` در Chromium و Firefox PASS شد.
- **CI دقیق همین SHA:** Backend Quality #52812376689 PASS؛ Local Admin SPA Browser E2E #52812376547 PASS؛ Staging Auth harness #52812376533 PASS؛ GitHub-hosted runner policy #52812376512 PASS.
- **اصلاح Harness:** صفحه عمومی پرداخت در Browser Context ناشناس مستقل اجرا می‌شود؛ Admin context احراز‌شده برای بررسی وضعیت persisted link و نبود attempt حفظ می‌شود. هیچ cookie/session/token کپی یا ذخیره نمی‌شود.
- **Issue #192:** همچنان OPEN؛ این PR فقط یک سناریو را پوشش می‌دهد. Payment Link callback/Sandbox، SMS Mock، سایر گردش‌های حیاتی و Firefox warm-profile release transition هنوز باقی‌اند.
- **Issue #372 / Sprint 1:** Phaseهای permission registry، middleware foundation، scoped-read matrix، audited role lifecycle و business ownership spine ادغام شده‌اند. write-path propagation، scoped/redacted DTO، route-by-route enforcement، branch/register scope، SoD و UI business context هنوز تکمیل نشده‌اند.
- **Sprint 0:** هنوز NOT ACCEPTED؛ CI محلی به‌تنهایی جایگزین Staging runtime QC و Release Gate #33 نیست.
- **پنج شاخه Canonical:** `develop` = `ff90408938f46a44992dd45820f1c5c2587ac46e`؛ `main` = `6667cbd6a646752f4693eef88d5e6910615ce863`؛ `deploy/frontend` = `eaf49a524fa6bbfb6c2e0cd4daf842338d518150`؛ `deploy/staging` = `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ `deploy/production` = `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- **Divergence:** Develop نسبت به Staging/Production برابر 973 ahead / 143 behind و diverged است؛ Develop نسبت به main برابر 848 ahead / 30 behind و diverged است. هیچ sync یا merge مستقیم انجام نشود.
- تمام شاخه‌های canonical در آخرین Branch API خوانش‌شده `protected=false` بودند؛ enforcement حفاظتی فعال ادعا نمی‌شود.
- **Staging/Production:** هیچ dispatch، package، deploy، migration، QC یا عملیات داده انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.

### گام بعدی واحد
پس از مستندسازی و بازبینی PR #457، ادامه ماتریس #192 با سناریوی Payment Link callback و server-side verification فقط با fake/sandbox provider و assertions منفی برای replay، amount mismatch و لینک‌های terminal؛ سپس CI دقیق SHA و regression. Staging فقط از Gate #33 و پس از preflight و تأیید مالک برای Package SHA دقیق؛ Production فقط با مجوز مستقل.

---

## آخرین تحویل Otragh — 2026-12-30 16:47 UTC

- **Develop HEAD:** `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`; PRهای #450، #451 و #452 ادغام شده‌اند.
- **PR #450:** OTP debug retrieval فقط در Local/Testing و با token مجاز؛ تست‌های invalid-token و 404 در Staging/Production. Merge SHA: `f50f44549e8fb2f07abf820bc7403267ab99568f`. Exact-head `7bea196034b48004457ccba0ceb54cb0df8cb970`: Backend Quality #52789617471 PASS و Local Browser E2E #52789617157 PASS.
- **PR #451:** Customer OTP Browser E2E با دو fixture مصنوعی مستقل. Merge SHA: `50c375e50eb7961d13a10811c5a1fc0e1642cb89`. Exact-head `3de4e4a69c82d0ce4ba92920c94ec54b3af9bdd8`: Backend Quality #52792475829 PASS (514 tests / 3,303 assertions + MySQL/InnoDB gates)؛ Local Admin + Customer E2E #52792475683 PASS در Chromium/Firefox؛ harness #52792475487 و runner policy #52792475599 PASS.
- **PR #452:** تفکیک پروفایل Local `full` از Staging `auth-session`. Merge SHA و Develop HEAD: `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`. Exact-head `d32ab147f2247da1d8e66211d3a7ef7084f912b8`: Backend #52793790511، Local Browser #52793790392 و Staging harness #52793790377 PASS.
- **Post-merge Develop:** Backend Quality #52794380035 PASS؛ Local Admin + Customer Browser E2E #52794380125 PASS؛ Staging Admin Auth #52794380150 PASS. Local OTP scenario در Chromium و Firefox PASS؛ Staging `auth-session` در Chromium و Firefox PASS و Customer OTP Debug API را اجرا نمی‌کند.
- رگرسیون ثبت‌شده: اجرای Staging Auth پس از #451 در #52793126617 به‌علت اجرای ناخواسته Customer OTP در پروفایل `auth-session` fail شد. #452 فراخوانی OTP را فقط به `scenarioProfile === 'full'` محدود کرد؛ اجرای Post-merge جدید #52794380150 این مرزبندی را تأیید کرد.
- **وضعیت Issue #192:** Customer OTP login/claim و browser acceptance محلی تکمیل شده‌اند؛ Issue همچنان OPEN. باقی‌مانده: customer account/profile UI، storefront checkout exactly-once، guest-cart persistence/merge طبق scope ثبت‌شده، Payment Link/Sandbox callback، SMS Mock acceptance و Firefox warm-profile release transition. سایر جریان‌های invoice/customer/catalog و Release identity نیز باید در trancheهای مستقل پوشش داده شوند.
- **Staging/Production:** اجرای محدود Staging Admin Auth فقط Runtime auth/session را تأیید می‌کند، نه QC کامل محصول یا Release SHA جدید. هیچ package dispatch/deploy/migration، پرداخت یا SMS واقعی انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.
- **Next:** ادامه Issue #192 از Customer account/profile و Checkout exactly-once با تست‌اول و exact-SHA CI؛ سپس Payment Link/Sandbox و SMS Mock. Issue #33 جداگانه و باز می‌ماند.

---
## آخرین تحویل Otragh — 2026-12-30 15:31 UTC

- **Develop HEAD:** f16002cfc132c54b02e93b50e67d9f385e009be2؛ PR #448 با موفقیت ادغام شد.
- **PR #448 exact-head:** ee6caba10b921548e9d21e9e19654499da85c43f. Backend Quality #52779986519 PASS؛ Local Browser E2E #52779986488 PASS در Chromium و Firefox؛ Staging Auth harness #52779986501 PASS؛ hosted-runner policy #52779986611 PASS.
- **Post-merge Develop:** Backend Quality #52780737185 PASS؛ Local Browser E2E #52780737070 PASS در Chromium و Firefox؛ Staging Auth harness #52780737183 PASS؛ hosted-runner policy #52780737192 PASS.
- Backend در exact-head و post-merge: 508 تست / 3,292 assertions؛ MySQL/InnoDB gates نیز PASS: idempotency storage 4/22، receipt concurrency 1/11، payment reservation 1/9، Owner revocation 1/5، session persistence 2/14. مجموع این مجموعه‌ها: 517 تست و 3,353 assertions.
- Browser E2E هر دو مرورگر: سه POS tab و Draft recovery، Reorder و option/fulfillment fidelity، پرونده 360 درجه، پیش‌نمایش حرارتی فاکتور، lost-response receipt retry با همان idempotency key و دقیقاً یک Receipt/Allocation فعال، scroll و recovery/cleanup نشست PASS.
- Staging authenticated Chromium/Firefox در PR context عمداً SKIPPED است؛ harness syntax/policy موفق بودن به‌معنی Staging behavioral acceptance نیست.
- PR #447 در بررسی زنده برخلاف Snapshot قبلی OPEN/DRAFT بود؛ به‌عنوان مسیر superseded بسته شد و هیچ Commit آن ادغام نشد. مسیر canonical #448 است.
- Issueها: #269 OPEN (باقی‌مانده: submit-success draft cleanup، cap/TTL/warnings، workspace sectionهای غیر-POS، corruption/expiry و Staging QC)؛ #270 CLOSED؛ #358 OPEN؛ #360 OPEN؛ #364 CLOSED (ADR-020، طراحی نه ledger runtime)؛ #367 CLOSED (پس از #363 revalidation لازم)؛ #372 OPEN (Phase 1/2/2A/3/4A merged؛ write path، projection، route enforcement، multi-branch، SoD و UI business context باقی)؛ #373 OPEN؛ #374 CLOSED؛ #376 OPEN؛ #378 OPEN (Local Chromium/Firefox PASS، Staging version gate باقی)؛ #381 CLOSED؛ #382 OPEN (backend fingerprint/concurrency و Local retry دو مرورگر PASS؛ post-merge CI PASS، Mock/Staging acceptance باقی)؛ #192 و #33 OPEN.
- **ممیزی وزنی 12 Workstream:** پیاده‌سازی **67.5%**؛ پذیرش مبتنی بر شواهد **55.8%**. روش: میانگین حسابی هم‌وزن همان 12 Issue در گزارش canonical؛ تخمین محافظه‌کارانه بر اساس Acceptance، نه خطوط کد یا تعداد PR. این عدد دامنه Admin/Finance است، نه درصد کل محصول Otragh؛ همچنین به معنی پذیرش Sprint 0 یا Staging نیست.
- Breakdown پیاده‌سازی/پذیرش: #269 75/65، #270 100/100، #358 70/30، #360 0/0، #367 100/85، #372 70/40، #373 15/0، #374 100/100، #376 0/0، #378 90/75، #381 100/100، #382 90/75.
- **پنج شاخه canonical:** main 6667cbd6a646752f4693eef88d5e6910615ce863؛ develop f16002cfc132c54b02e93b50e67d9f385e009be2؛ deploy/frontend eaf49a524fa6bbfb6c2e0cd4daf842338d518150؛ deploy/staging و deploy/production هر دو 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0.
- Branch comparison: develop نسبت به deploy/staging و deploy/production دارای 964 commit جلو و 143 عقب است (diverged)؛ main نسبت به develop دارای 839 جلو و 30 عقب است؛ deploy/frontend با develop common ancestor ندارد. هیچ merge مستقیم یا sync بین این شاخه‌ها انجام نشود.
- Staging manifest همچنان source d00fe3924e74dfe21c14129ae89a64cd772fa9f2 / build #52346956274 با built_at برابر 2026-12-28 است. هیچ Staging dispatch/deploy/migration/QC در این نوبت انجام نشده است. Production و deploy/production همچنان **FROZEN / NO TOUCH**.
- Branch protection روی پنج شاخه غیرفعال است؛ این وضعیت باید به‌عنوان governance exception ثبت بماند، نه اینکه enforcement ادعا شود.

### ترتیب اجرایی بعدی
1. تکمیل #192: customer login، guest-cart merge، checkout exactly-once، payment-link/callback با Sandbox/Mock، SMS Mock و warm-profile Firefox transition.
2. تکمیل #372: propagation در write path، scoped customer/order projections، route/service allow/deny، business/branch/register scope، separation-of-duties و Admin business-context UI؛ bootstrap Owner همچنان dry-run و اجرا‌نشده.
3. سپس #360 → #376 → #363 → #367 revalidation → #373/#362 → #368.
4. Sprint 2: #366 → #374 و #358 → #359؛ Sprint 3: #370 → #369؛ Sprint 4: #371؛ Sprint 5: #352 و پذیرش نهایی #192/#33.
5. Staging فقط از Release Gate #33، پس از package identity، exact-SHA preflight، مجوز مالک و QC نسخه هم‌تراز. Production فقط با مجوز صریح جداگانه؛ تا آن زمان FROZEN.

---
## Latest Otragh handoff — 2026-12-30 12:50 UTC

- Develop HEAD: `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf` (PR #424 merged).
- PR #424 exact-head `54eeece400e60ceb925c889599930e5522578bc1`, Backend Quality #52750169505 SUCCESS, including dedicated MySQL/InnoDB two-process receipt concurrency.
- Post-merge Develop Backend Quality #52752546813 SUCCESS. #382 remains open only for applicable mock/Staging acceptance.
- #382 implementation is merged: canonical request fingerprint, changed-payload conflict, legacy-row safe fallback and concurrent exactly-once MySQL test. No duplicate frontend idempotency work is needed.
- Sprint 1 order is authoritative: #364 → #372 → #360 → #376 → #363 → #367 (closed; revalidate after upstream changes) → #373/#362 → #368. #373 was audited but not prematurely patched.
- #364 is the active design task. Proposed ADR-020 on branch `docs/364-financial-core-domain-adr` records financial source-event boundaries, invariants, register/branch attribution, KPI definitions, migration/rollback, diagrams and regression matrix. It is a proposal, not an accepted or implemented accounting ledger.
- #269/#367/#374/#381 are closed with issue-specific evidence. #270 is closed after the legacy-online unknown classification slice. #378 remains open pending Staging runtime acceptance. #192 and #33 remain open; no Staging package has been dispatched.
- #373 source audit: ShiftService still calculates tender totals from invoice totals/payment_method, refunds=0, net_sales=gross_sales; RegisterShift has no reliable link to order/payment/receipt events. Wait for #364/#376/#367 event model and explicit register attribution.
- No Staging release/deployment, real payment/refund/SMS, historical backfill or Production write. Production and deploy/production remain FROZEN / NO TOUCH.
- Next: finish ADR-020 and its review/CI, then proceed to #372 per Sprint 1 dependency order. Keep Notion and repository docs synchronized with exact SHA/run evidence.


## اصلاح Snapshot — 2026-12-30 (پس از بررسی run #52711098747)

**Develop HEAD:** `53d202462c378dd670655c6421ec8d47ec44d422`  
**deploy/staging HEAD:** `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`  
**Branch comparison:** `develop` نسبت به `deploy/staging` دارای 926 commit جلوتر و 143 commit عقب‌تر؛ وضعیت `diverged`. ادغام مستقیم این دو شاخه ممنوع است.

### نتیجه قطعی بررسی #378
- Backend quality run **#52711098686 — SUCCESS**؛ تمام 22 مرحله شامل TypeScript، unit، build، backend quality، MySQL/InnoDB idempotency، payment concurrency و session persistence موفق شدند.
- Trusted Staging Admin SPA E2E run **#52711098747 — FAILURE**؛ Chromium workspace tabs PASS و سه POS tab مستقل ساخته/بازیابی شدند؛ سپس Reorder به‌درستی fail-closed شد چون API سفارش مبنا فیلدهای `delivery_type` و `packaging_type` را در پاسخ runtime ارائه نکرد.
- سورس `develop` این فیلدها را در `OrderResource` برمی‌گرداند و migration `2026_12_30_071500_add_pos_fulfillment_snapshot_to_orders.php` را دارد؛ فایل Migration در `deploy/staging` موجود نیست و مسیر Resource نیز در آن شاخه resolve نمی‌شود. پس مشکل مشاهده‌شده ناشی از عقب‌ماندگی نسخه Backend/Staging از قرارداد جدید است، نه مجوزی برای تضعیف fail-closed یا حذف تست.
- Run فوق fixture مصنوعی مشتری/کالا و سفارش POS بدون پرداخت را ایجاد و سفارش را لغو کرد؛ هیچ پرداخت، SMS یا Refund واقعی اجرا نشد. این run پذیرش #378 نیست.
- **#378 همچنان OPEN / NOT ACCEPTED** تا پس از انتشار رسمی نهایی Staging و اجرای QC کامل روی نسخه دارای migration و API جدید، Reorder در Chromium و Firefox PASS شود.
- هیچ release/deployment یا migration روی Staging در این مرحله اجرا نشود. انتشار نهایی همچنان بعد از تکمیل همه Issueها، Sprintها و PRهای لازم انجام خواهد شد. Production همچنان FROZEN / NO TOUCH است.

### وضعیت Sprint و Regression
- Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED؛ Backend quality سبز، اما Staging runtime E2E به‌دلیل عدم هم‌ترازی نسخه Staging با develop قرمز است.
- این شکست به‌عنوان **environment/version gate** ثبت می‌شود و نباید به‌عنوان PASS کد یا به‌عنوان مجوز بستن Issue گزارش شود.
- اقدام بعدی: ادامه تکمیل Issueهای باز روی `develop` با exact-head CI و تست‌های محلی/ایزوله؛ اجرای Staging E2E نهایی فقط در مرحله release/QC مجاز است.

---

## وضعیت اجرایی معتبر — 2026-12-30 (پس از ادغام PR #404)

**Develop head:** `53d202462c378dd670655c6421ec8d47ec44d422`  
**Sprint 0:** در حال اجرا؛ هنوز پذیرفته نشده است.  
**برآورد پیشرفت پیاده‌سازی:** حدود **52%** (تخمین وزنی ۱۲ Workstream؛ نه درصد تست یا کد).  
**برآورد پذیرش مبتنی بر شواهد:** حدود **48%**؛ مسیرهای مالی، RBAC، گزارش شیفت و چند E2E هنوز باقی است.

### وضعیت Issueها
- **#381 — CLOSED / COMPLETED:** Post-merge Staging E2E run #52703839904 موفق؛ Chromium desktop/mobile و Firefox desktop، احراز هویت، workspace tabs، horizontal pan، scrollbar sync و page-level vertical scroll همگی PASS.
- **#378 — OPEN / حدود 80% پیاده‌سازی:** snapshot آدرس/نوع تحویل/بسته‌بندی، تعرفهٔ بسته‌بندی سمت سرور، اعتبارسنجی گزینه‌ها، fail-closed برای schedule/notes و hydration مشتری خارج از صفحهٔ جاری پیاده شده‌اند. E2E واقعی Reorder هنوز پذیرش نشده است.
- **#269 — 75%، #270 — 65%، #358 — 70%، #360 — 0%، #367 — 60%، #372 — 0%، #373 — 15%، #374 — 50%، #376 — 15%، #382 — 100% (merged).**

### PRهای مهم
- ادغام‌شده: **#383، #387، #389، #391، #392، #395، #396، #397، #398، #399، #400، #402، #404**.
- #401 و #394 به‌عنوان مسیرهای superseded بسته شدند؛ #380 نیز مسیر مستنداتی قدیمی و superseded است؛ #353 بدون merge بسته شده است.
- PR مستندات #403 باز است و وضعیت فعلی را در Notion و GitHub همگام می‌کند.

### شواهد و رگرسیون
- #381: run #52703839904 — SUCCESS.
- #396: exact-head run #52704750971 — SUCCESS؛ post-merge backend run #52705177978 — SUCCESS.
- #398: exact-head run #52705845186 — SUCCESS؛ post-merge run #52706243273 — SUCCESS.
- #400: exact-head run #52707583164 — SUCCESS؛ post-merge run #52707983328 — SUCCESS.
- #399: exact-head CI #52708108580 — SUCCESS؛ اولین trusted Staging E2E run #52708909776 به‌دلیل نبود menu item قابل‌فروش با option فعال در Staging متوقف شد. Workspace tabs PASS بود و هیچ سفارش/پرداختی در آن اجرا ساخته نشد.
- #402: exact-head Backend quality #52709624424 — SUCCESS؛ E2E harness #52709624425 — SUCCESS؛ PR ادغام شد.
- Trusted run #52710056059 پس از #402، fixture مصنوعی مشتری/کالا و یک سفارش unpaid را ساخت و لغو کرد؛ workspace tabs PASS بود اما نمایش مشتری در collection فعلی UI timeout شد. هیچ پرداخت، SMS یا refund اجرا نشد.
- #404: exact-head quality #52710633101 — SUCCESS؛ PR ادغام شد. Reorder اکنون مشتری را در صورت نبودن در collection صفحه‌بندی‌شده با ID از API hydrate می‌کند و در صورت شکست fail-closed است.
- پس از #404، trusted Backend quality #52711098686 در حال اجرا و Staging Admin SPA E2E #52711098747 در صف/در حال اجرا است. پذیرش #378 منوط به PASS کامل Chromium و Firefox است.

### مرز انتشار و داده
- **Staging release/deployment نهایی انجام نشده و تا تکمیل همه Issueها، Sprintها و PRهای لازم متوقف است.**
- Production دست‌نخورده و FROZEN است.
- Staging fixtureهای مصنوعی شامل یک مشتری، یک MenuItem با option اجباری و یک سفارش unpaid/cancelled هستند؛ Reorder باید فقط Draft بسازد و تا Submit سفارش دوم ایجاد نکند.

> این Snapshot بر هر جدول/وضعیت تاریخی پایین‌تر در همین سند اولویت دارد؛ بخش‌های بعدی سابقهٔ ممیزی و برنامهٔ پایه را حفظ می‌کنند و نباید به‌عنوان وضعیت امروز تفسیر شوند.

---

## Snapshot اجرای جاری Admin/Finance — 2026-12-29

Sprint Plan به‌روزشده: docs/roadmap/ADMIN_FINANCE_REMEDIATION_SPRINT_PLAN_2026-12-29_FA.md

- Sprint 0 در جریان؛ PR #353 باز/Draft.
- Reorder با Draft جدید unpaid/deferred و بدون tender قبلی؛ fidelity کامل options/fulfillment در #357/#378 باقی است.
- CustomerReceipt idempotency race و customer-scoped replay در شاخه PR اصلاح شده؛ تست cross-customer اضافه شده.
- #270 legacy online/unreconciled هنوز نیازمند reconciliation کنترل‌شده است؛ هیچ روش پرداخت تاریخی به‌تنهایی اثبات وصول نیست.
- آخرین PR #353 SHA: 8edbc057473746e6c814efab2697b804621fb927؛ Run #52588215087 در حال اجرا است. Exact-head green هنوز وجود ندارد.
- 0 Sprint پذیرفته‌شده روی Staging؛ ممیزی Browser کامل نشده؛ Production FROZEN / NO TOUCH.

---

## Snapshot جاری برنامه اصلاحات Admin/Finance — 2026-12-29

برنامه اجرایی و وابستگی‌های کار در [Sprint Plan جامع](roadmap/ADMIN_FINANCE_REMEDIATION_SPRINT_PLAN_2026-12-29_FA.md) ثبت شده است. این برنامه به شش Sprint وابسته تقسیم شده؛ Sprint 0 در جریان و Sprintهای بعدی Planned هستند. هیچ Sprint هنوز با Staging QC بسته نشده است.

- Parent: Issue #352؛ PR فعال: #353؛ معماری مالی: #364.
- وضعیت ممیزی: PRELIMINARY / IN PROGRESS؛ ممیزی Browser واقعی هنوز کامل نشده است.
- وضعیت پذیرش: 0 Sprint پذیرفته‌شده روی Staging.
- PR #353 هنوز باز و Draft است؛ CI اخیر Frontend typecheck/unit/build را سبز کرده، اما Backend quality gate در Pint/style fail شده است. تا سبز شدن exact-head CI و تکمیل تست‌های رفتاری Merge/Deploy انجام نمی‌شود.
- پنج شاخه Canonical باید در هر handoff از GitHub Refresh شوند. Snapshot برنامه در سند Sprint Plan ثبت شده است.
- Production و deploy/production همچنان FROZEN / NO TOUCH هستند. هیچ پیامک واقعی، پرداخت/Refund واقعی یا mutation داده Production مجاز نیست.
- Release Staging نیازمند Workflow رسمی، package/manifest دقیق، preflight و approval خصوصی مقید به Package SHA و Runtime QC است. ابزار متصل dispatch workflow و cPanel poller control را انجام نمی‌دهد؛ در صورت باقی‌ماندن این محدودیت، اقدام UI مشخص از مالک لازم خواهد بود.


---

# Snapshot تکمیلی — 2026-12-29 (ممیزی مالی و PR جاری)

- Current Develop HEAD هنگام ثبت: `0295d1f574c88d424e1bbc00118b6e97313dabe8`.
- Current PR #353 branch: `fix/admin-ux-financial-entry-touch-scroll`; آخرین SHA مشاهده‌شده در 2026-12-29 17:24 UTC `c663a195ad6046446d5af2a1b3e3d1be92002ac4`. برای این exact head هنوز run کامل ثبت نشده؛ آخرین full workflow run #52573215297 روی SHA `e826a4816e87bf951658194342a221aa92687b42` بعد از typecheck در دو structural frontend tests fail شد. Exact head فعلی هنوز full CI PASS ندارد.
- TypeScript narrowing fix در commit `6a45c431...` اعمال شد، اما Actions run برای آن commit از GitHub API trigger نشد؛ نیازمند push عادی/synchronize.
- Merge blockers PR #353: explicit positive SMS consent (not only opt-out), preserving OrderItem options/delivery/packaging in reorder, touch-drag/reorder behavioral E2E, full exact-head CI.
- Critical financial findings: #367 (actual tender vs invoice method), #373 (Z-report expected cash incorrectly uses full order totals and refunds=0), #368 (customer running statement).
- Product architecture gaps: #372 RBAC; #364 tenant/branch, ledger/AP/expenses/cash-bank/tax/COGS.
- Customer list issue: #374 gender null, hard-coded churn/O(N×M), missing use of financial_summary. POS tab registry refresh root cause in #269.
- Production and deploy/production FROZEN / NO TOUCH. No staging deploy, database writes, backfill, real SMS, payment or refund.

---

# وضعیت جاری و Handoff مرجع — Snapshot مورخ 2026-12-29

> این بخش مرجع جاری است و بر Snapshotهای تاریخی پایین‌تر اولویت دارد. SHAها و وضعیت‌ها را در هر نشست از GitHub refresh کنید.

- Repository: `telar-lab/otragh`.
- Develop HEAD: `213affba02802457b395f6a25ce57bb5f3871bbb` (PR #361؛ تغییر فقط registry image و حفظ digest MySQL 8.4).
- `deploy/staging` و `deploy/production`: هر دو `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ manifest source قبل از PR #361 برابر `d00fe3924e74dfe21c14129ae89a64cd772fa9f2`. Deploy جدید انجام نشده است.
- CI recovery: PR #361 merged؛ exact-SHA run [#52571056626](https://github.com/telar-lab/otragh/actions/runs/52571056626) SUCCESS؛ frontend typecheck/unit/build، backend quality، MySQL/InnoDB idempotency/replay، payment concurrency و Admin session persistence کامل اجرا شدند.
- Issue مادر جاری: [#352](https://github.com/telar-lab/otragh/issues/352). PR محصولی Draft: [#353](https://github.com/telar-lab/otragh/pull/353)، branch `fix/admin-ux-financial-entry-touch-scroll`; head هنگام ثبت snapshot `e63d7bdee7c6edf53449f1154727992d3f1b4800` (همیشه قبل از ادامه refresh شود).
- Issueهای فرعی: #357 ثبت مجدد فاکتور، #358 کمپین/پیامک/رضایت، #364 معماری حسابداری کامل.
- Audit report: [docs/audits/ADMIN_PANEL_AUDIT_2026-12-29_FA.md](audits/ADMIN_PANEL_AUDIT_2026-12-29_FA.md). Notion continuity log: https://www.notion.so/422b73a448ec81f2a8a6fbc8e5d9efd9
- PR #353 هنوز merge/deploy نشده؛ touch-drag و reorder behavioral E2E، فیلتر مثبت `sms_marketing_consent_at` و `sms_marketing_opt_out_at`، حفظ item options/notes/delivery semantics، و exact-head CI/review لازم‌اند.
- Production و `deploy/production` FROZEN / NO TOUCH. Staging deployment فقط پس از تکمیل کد، exact-SHA CI، read-only preflight، package-scoped owner approval و QC کامل.
- هیچ real SMS، payment/Refund، DB write، backfill، migration یا cPanel/Cron/env change بدون مجوز مستقل انجام نشود.

---

# آخرین Snapshot اجرایی — خاتمه Handoff در 2026-12-10

> این بخش، وضعیت ثبت‌شده در زمان خاتمه Handoff را نشان می‌دهد. در نشست‌های بعدی، HEADها و وضعیت‌های جاری را از GitHub Refresh کنید.

- Repository: `telar-lab/otragh`
- Develop HEAD در زمان شروع ممیزی: `d9093efef0b6f9e90f70f14b6dec0d1736956bb6`
- Merge commit خاتمه Handoff، PR #246: `e3caa4a4d614fd0c3dbea8b0d0702a0675f68690`
- PR #246: [docs: close Otragh engineering handoff and control pilot](https://github.com/telar-lab/otragh/pull/246) — MERGED.
- Exact-head CI PR #246: [Run #48509677365](https://github.com/telar-lab/otragh/actions/runs/48509677365) — SUCCESS.
- Post-merge Develop CI روی merge commit: [Run #48510240448](https://github.com/telar-lab/otragh/actions/runs/48510240448) — SUCCESS؛ Check دقیق `Format, analyse, migrate, test`.
- آخرین baseline کد/Dependency پیش از PR مستنداتی: `95d9c027afbc427a0e6f6ce852246b13aab927e6`.
- Dependency snapshot: `laravel/framework v13.45.0` و `nesbot/carbon 3.15.2`؛ Composer audit در CI موفق است. Issue #162 به‌عنوان source fix بسته شد؛ این به معنی Deploy روی Runtime نیست.
- Branches در Snapshot شروع ممیزی: `main=4384f04ef1d15c49d7907fb74c78710365d78b42`; `develop=d9093efef0b6f9e90f70f14b6dec0d1736956bb6`; `deploy/frontend=eaf49a524fa6bbfb6c2e0cd4daf842338d518150`; `deploy/staging=bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`; `deploy/production=bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`.
- هر پنج Branch در Branch API مقدار `protected=false` دارند. بنا به تصمیم مالک، Issue #39 و اجرای Branch Protection به چت دیگری موکول شده‌اند؛ در این فاز تغییر ندهید.
- PR #32 از Develop به Main همچنان BLOCKED — DO NOT MERGE است؛ مقایسه: 699 ahead / 16 behind؛ merge-base `fe48031cdb4fdd158759512e991655fcd14b2368`. Merge/Rebase/Force Update انجام ندهید.
- Staging و Production هنوز روی package branch SHA `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` با source ثبت‌شده `f4f0c9c19be380e145de57523004a31ec090b365` هستند؛ Release جدید Staging و Runtime QC انجام نشده است.
- Issue #229 یک Release blocker محصولی باز است؛ Issue #33 Staging QC و #192 Playwright E2E نیز باز هستند. این موارد خارج از خاتمه مستندات Handoff هستند.
- وضعیت Repository پس از PR #246: **HANDOFF COMPLETE — PAUSED** برای محدوده مستندات/Context/Architecture/Control Inventory؛ این وضعیت پایان توسعه محصول، تأیید Runtime یا SaaS readiness نیست.
- Production و `deploy/production` همواره FROZEN / NO TOUCH هستند؛ هیچ Deploy، Migration، DB write، Cron/env/restore یا تغییر Runtime بدون مجوز مستقل مالک انجام نشود.

## مراجع Handoff نهایی

1. [نقشه معماری سیستم و جریان‌های حیاتی](architecture/SYSTEM_ARCHITECTURE_AND_CRITICAL_FLOWS_FA.md)
2. [ماتریس کنترل‌های مهندسی](operations/ENGINEERING_CONTROL_MATRIX_FA.md)
3. [گزارش خاتمه Handoff](operations/HANDOFF_CLOSURE_2026-12-10_FA.md)
4. [رجیستری زیرساخت و دسترسی](operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md)
5. [پروتکل تحویل به عامل‌های هوش مصنوعی](operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md)

---

# وضعیت جاری و Handoff مرجع — Snapshot مورخ 2026-12-10

> این بخش مرجع جاری است و بر تمام Snapshotهای تاریخی پایین‌تر اولویت دارد. SHAها و وضعیت‌ها باید در هر نشست جدید از GitHub Refresh شوند.

## Current engineering handoff — 2026-12-10 (post Carbon remediation)

این بخش مرجع جاری است و Snapshotهای تاریخی پایین‌تر را در موارد متعارض supersede می‌کند.

### Develop و CI
- مخزن: `telar-lab/otragh`; Develop snapshot base پیش از این refresh مستنداتی: `1abcc52931d561a3c7eea4edd33d51e88a67a4be` (Merge PR #244)؛ آخرین code-bearing baseline: `95d9c027afbc427a0e6f6ce852246b13aab927e6`. این PR نیز docs-only است؛ SHA جاری را در آغاز نشست بعد از Branch API refresh کنید.
- PR #241 (Engineering & Operations Handoff) با merge commit `9517e626167ec3b5be55b13347ce4c2afef3251c` ادغام شد؛ Post-merge آن به دلیل دو advisory در Carbon شکست خورد.
- PR #243 رفع امنیتی Carbon را با تغییر فقط `backend/composer.lock` ادغام کرد: `nesbot/carbon` از 3.15.1 به 3.15.2؛ سه dependency سازگار Symfony نیز به‌روزرسانی شدند. `backend/composer.json` ثابت ماند.
- Exact-head CI برای PR #243: [Run #48493598755](https://github.com/telar-lab/otragh/actions/runs/48493598755) SUCCESS؛ Post-merge Develop CI روی SHA دقیق بالا: [Run #48494435162](https://github.com/telar-lab/otragh/actions/runs/48494435162) SUCCESS؛ هر دو ۱۹ مرحله را کامل کردند.
- Composer update/validate/audit و assertion نسخه patched در [Run #48493446018](https://github.com/telar-lab/otragh/actions/runs/48493446018) موفق شد. Issue #242 بسته شده است.
- PR #234 به‌عنوان PR مستنداتی قدیمی و دارای Snapshotهای superseded بدون Merge بسته شد. محتوای مستقل Checkout Session Investigation به PR #244 منتقل و در `1abcc52931d561a3c7eea4edd33d51e88a67a4be` ادغام شد. Exact-head CI #48495294261 و Post-merge Develop CI #48495800636 هر دو با ۱۹ مرحله SUCCESS شدند.

### پنج شاخه مرجع و حاکمیت
| Branch | HEAD SHA | GitHub protected |
|---|---|---|
| `develop` (snapshot base) | `1abcc52931d561a3c7eea4edd33d51e88a67a4be` | false |
| `main` | `4384f04ef1d15c49d7907fb74c78710365d78b42` | false |
| `deploy/frontend` | `eaf49a524fa6bbfb6c2e0cd4daf842338d518150` | false |
| `deploy/staging` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | false |
| `deploy/production` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | false |
- Issue #39 باز است. GitHub Branch API هر پنج شاخه را `protected=false` گزارش می‌کند؛ Rulesets read API با دسترسی متصل 403 داده و وجود Ruleset سازمانی مستقل قابل تأیید نیست. Connector فعلی عملیات نوشتن Branch Protection/Ruleset ندارد؛ Owner/Admin باید تنظیم و سپس از API/UI تأیید کند. هیچ تنظیمی تغییر نکرده است.
- PR #32 همچنان BLOCKED — DO NOT MERGE؛ مقایسه فعلی `develop` با `main`: Develop با 698 commit جلو و 16 commit عقب است؛ merge-base برابر `fe48031cdb4fdd158759512e991655fcd14b2368`. این تاریخچه بدون طرح مستقل reconciliation ادغام یا force-update نشود.

### Release و Production
- Mergeهای #241/#243/#244 فقط مستندات و lockfile توسعه را تغییر داده‌اند؛ هیچ Staging package جدید یا Production deploy از این تغییرات انجام نشده است.
- آخرین package ثبت‌شده Staging و Production همچنان `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` با source `f4f0c9c19be380e145de57523004a31ec090b365` است؛ runtime identity پس از این checkpoint دوباره بررسی نشده است.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH هستند. هیچ deploy، migration، DB write، Cron یا env تغییر نکند مگر مجوز مستقل مالک.

### نقطه شروع بعدی
1. اقدام Owner/Admin برای Issue #39: تنظیم و تأیید Branch Protection و Required Checks روی پنج شاخه canonical.
2. حفظ PR #32 در وضعیت BLOCKED تا طراحی مستقل reconciliation تاریخچه main/develop؛ هیچ merge یا force-update انجام نشود.
3. Staging release handoff فقط در صورت تصمیم مستقل مالک و از workflow رسمی، با poller/dispatch/preflight/approval و QC؛ Merge به develop مجوز انتشار نیست.
4. پس از تعیین تکلیف handoff و governance، آغاز طراحی نظام مهندسی Telar Lab.

---


## Release Production

- Release فعال طبق شواهد مالک مستقر و Runtime/Browser بررسی شده است؛ PRهای مستنداتی #237، #238، #239 و #240 همگی ادغام شده‌اند.
- PR #240: https://github.com/telar-lab/otragh/pull/240 — Merge commit: `3be9d32e2b8bd5785de3ce61eb6036ecd3bb81c0`.
- آخرین HEAD شاخه `develop`: `3be9d32e2b8bd5785de3ce61eb6036ecd3bb81c0`. این SHA شامل مستندات نهایی است و با Source SHA بسته Production یکی نیست.
- Package مستقر: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` از Source `f4f0c9c19be380e145de57523004a31ec090b365`; Build Run `48371115257`; Promotion Run `48378607199`.
- مالک خروجی‌های `/up`، `/release.json`، `/api/v1/meta` و Assetها را برای هر دو دامنه گزارش کرده؛ Chrome و Firefox پس از پاک‌سازی Site Data در Firefox درست گزارش شدند. Root cause دقیق Firefox اثبات نشده است.
- DB snapshot فقط‌خواندنی 2026-12-10 ثبت شده؛ مقایسه pre/post و اثبات عدم کاهش داده‌ها به علت نبود Baseline پیش از Deploy **NOT VERIFIABLE** است.
- Follow-upها: Issue #192 برای Firefox warm-profile E2E و بررسی مستقل SMS کمپینی/SMS.ir line. این موارد مانع بستن مستندات Release نیستند، اما وضعیت عملیاتی‌شان نباید PASS فرض شود.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH؛ هیچ Deploy، Migration، DB write، Cron یا env تغییر نکند مگر مجوز مستقل مالک.

## وضعیت GitHub و توسعه

Snapshot Branch API:
- `develop`: `3be9d32e2b8bd5785de3ce61eb6036ecd3bb81c0`
- `main`: `4384f04ef1d15c49d7907fb74c78710365d78b42`
- `deploy/frontend`: `eaf49a524fa6bbfb6c2e0cd4daf842338d518150`
- `deploy/staging`: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`
- `deploy/production`: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`

- `main` و `develop` diverged هستند: Develop با 695 commit جلو و 16 commit عقب؛ merge-base برابر `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 **BLOCKED — DO NOT MERGE**؛ هیچ merge مستقیم یا force-update انجام نشود.
- PRهای باز در Snapshot: #234 (handoff مستندات Staging) و #32 (ادغام شاخه‌ها، Blocked). پیش از هر تصمیم درباره #234، head/diff/CI آن را Refresh کنید.
- Issue #39 برای Branch protection/Required Checks باز است؛ در Branch API هر پنج شاخه `protected=false` دیده شدند.
- Combined commit status برای develop HEAD در زمان Snapshot `pending` بود، با وجود یک Check Run موفق؛ بنابراین CI کلی را PASS اعلام نکنید تا تمام Status contexts بررسی شوند.

## سرور و cPanel

مرجع مسیرها، فایل‌های private، ساختار runtime، DB، Cron، لاگ‌ها، Lockها، endpointها و قوانین دسترسی:
`docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md`.

- cPanel home: `/home/ybvjnaiu`; دسترسی Terminal/SSH برای مالک وجود ندارد.
- رابط‌های مجاز: File Manager، Git Version Control، Cron Jobs، phpMyAdmin فقط read-only و GitHub Actions UI.
- مسیرها و دستورات Cron شناخته‌شده در رجیستری و `docs/operations/CPANEL_CRON_INVENTORY.md` ثبت شده‌اند؛ از مالک نخواهید اطلاعات تکراری بدهد، مگر شواهد تغییر یا عملیات جدید وجود داشته باشد.
- مقادیر Secret هرگز در GitHub/Notion/chat ثبت یا از مالک درخواست نشوند؛ فقط نام متغیر و مسیر فایل مستند است.
- Staging publisher رسمی، Backend workflow است که SPA را همراه Laravel package می‌کند؛ Frontend clone/Cron جداگانه در هاست فعلی تأیید نشده است.

## نقطه شروع بعدی

Release Production بسته شده است. کار بعدی، انتخاب یک Issue/feature مشخص از Backlog و شروع آن با پروتکل Test-first و Staging-only است. تا زمانی که Scope و Acceptance Criteria از Issue/مالک روشن نشده، کدنویسی یا انتشار جدید را حدس نزنید.

---

## آخرین Snapshot معتبر — 2026-12-09، Production مستقر و مرورگرها بررسی شدند

- Develop Source SHA: `f4f0c9c19be380e145de57523004a31ec090b365`.
- Package SHA مشترک `deploy/staging` و `deploy/production`: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`. GitHub compare دو branch را identical نشان داد.
- Backend CI/Build #48371115257: SUCCESS. Promotion workflow #48378607199: SUCCESS؛ `deploy/production` fast-forward شد.
- لاگ ارسالی مالک Deploy موفق روی سرور را در `2026-12-09T19:00:57Z` ثبت می‌کند؛ Poll بعدی Release را already deployed دیده است.
- مالک خروجی‌های `/up`، `/release.json` و `/api/v1/meta` را برای هر دو دامنه ارسال کرد؛ هر دو Source SHA، ref، Build Run و API metadata یکسان دارند. Asset JS با نام `index-CJKYvL-O.js` در هر دو دامنه قابل بازشدن گزارش شد.
- Chrome درست کار کرد. Firefox پس از پاک‌کردن Cookies و Site Data نیز درست شد. علت دقیق این recovery مشخص نیست؛ Cookie، Storage و Cache هم‌زمان پاک شده‌اند. آن را Root Cause قطعی تلقی نکنید.
- کد بستهٔ Production شامل SPA shell با `Cache-Control: no-store, no-cache, must-revalidate`، سیاست `public/.htaccess` برای no-store بودن `index.html` و `release.json` و immutable بودن Assetهای fingerprinted، و میدل‌ور `SuppressUnauthenticatedSessionCookie` است. تست‌های مرتبط در سورس `SpaShellCacheTest` و `SessionCookieStabilityTest` هستند. در درخت Repository فایل Service Worker پیدا نشد.
- Issue #192 پیگیری E2E روی پروفایل warm مرورگر را در بر می‌گیرد؛ این تست باید Site Data/cache قدیمی، release transition و session behavior را بدون ثبت Cookie/Token/HAR پوشش دهد.
- HTTP/Asset/Browser acceptance بر اساس گزارش مالک PASS است. مقایسهٔ Baseline aggregate دیتابیس پس از Deploy با Baseline پیش از Deploy هنوز PENDING است و فقط از طریق Queryهای read-only در phpMyAdmin قابل تکمیل است. هیچ SQL write یا Migration جدید انجام ندهید.
- Production پس از Release فعلی NO TOUCH است مگر مجوز مستقل مالک. Cron اصلی Production طبق command و log تأیید شده؛ schedule مستقلاً بررسی نشده. Scheduler/Queue تغییر نکرده‌اند. SMS کمپینی هنوز به پیکربندی خط SMS.ir و تست جداگانه نیاز دارد.

جزئیات کامل: `docs/release/PRODUCTION_RELEASE_CHECKPOINT_2026-12-09_FA.md` و `docs/operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md`.

---

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۹، همه اصلاحات کد ادغام شده‌اند

- PR #231 (Snappfood payment-link restrictions): merged SHA `ad21784a85c9d5ba604fa02bf4aae05859e31e28`; exact PR CI #48357869828 SUCCESS.
- PR #232 (JSON 401 for unauthenticated API requests): merged SHA `34387025445f2b94e35dde49ca8224ff5dd5473e`; exact PR CI #48359864079 SUCCESS.
- PR #233 (Release Handoff / AI Context / Owner Guide / Changelog / OpenAPI): merged SHA `fa45580e30565511dcfccfe68c8bbfb83b867f60`; exact PR CI #48362604123 SUCCESS؛ post-merge #48363163179 SUCCESS.
- PR #235 (customer session confirmation after OTP): merged SHA `10829fb3981762b20437e9534bc2f00c3d0164bd`; exact PR CI #48363755717 SUCCESS؛ post-merge #48364449968 SUCCESS. تمام ۱۹ مرحله از جمله Frontend, Backend, MySQL idempotency, payment concurrency, Admin session persistence و dependency audit سبز شدند.
- Customer OTP اکنون قبل از اعلام ورود موفق، `/api/v1/me` را می‌خواند و نقش customer و شناسه همان کاربر را تأیید می‌کند؛ یک retry کوتاه برای پاسخ اولیه null دارد؛ role/ID اشتباه را رد می‌کند. `fetchMe(true)` و address hydration داخل session transition مجازند.
- PR #232 guest API را به JSON 401 اصلاح می‌کند، اما `auth:sanctum` را حفظ می‌کند. PR #231 ساخت/ارسال Otragh Payment Link برای Snappfood را مسدود و POS را از Card-to-Card مستقل می‌کند.
- آخرین بسته ثبت‌شده Staging هنوز package SHA `82249a83177fbea5917a1f33d876e40b087c867d` و source SHA `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df` / build run `48346757068` است؛ هیچ‌یک از اصلاحات جدید روی Runtime Staging نیستند.
- Workflow `.github/workflows/backend-cpanel.yml` فقط `workflow_dispatch` روی ref دقیق develop است. ابزار dispatch و دسترسی cPanel Cron/File Manager در اتصال فعلی وجود ندارد؛ مالک باید فقط Staging Backend Poller ردیف ۱ را طبق Runbook کنترل و workflow را دستی اجرا کند.
- پس از Build، package/source/build run و manifestها تطبیق داده شوند؛ دو DB preflight فقط‌خواندنی Staging باید صفر باشند؛ approval خصوصی برای package SHA دقیق تنظیم و همان poller به command/schedule اصلی بازگردانده شود.
- Staging QC: OTP → /me 200 با همان user ID → refresh → quote → order → Zibal Sandbox؛ سپس Snappfood POS، Payment Link، Card-to-Card و رگرسیون‌های Storefront/Admin.
- Production و `deploy/production` FROZEN هستند. Candidate قدیمی SHA `3e14a4392517576991f0b1ac05da0ded0c52fe02` برای release جدید معتبر نیست؛ backupهای قبلی تأیید شده‌اند و تکرار نمی‌خواهند. Production فقط پس از Staging PASS و Preflight دقیق package SHA با تأیید صریح مالک مجاز است.

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۹، Customer OTP Session

- PR #235 در حال اصلاح تفاوت مهم Customer OTP و Admin login است: OTP مشتری قبلاً بدون تأیید مستقل `/api/v1/me` در UI موفق تلقی می‌شد؛ Admin login این تأیید را داشت.
- پس از OTP، `confirmCustomerSession` باید نقش customer و شناسه همان کاربر را از `/api/v1/me` تأیید کند؛ در صورت null اولیه یک retry انجام می‌دهد و نشست با نقش/شناسه اشتباه را رد می‌کند.
- `fetchMe(true)` داخل `withSessionTransition` اجرا می‌شود؛ `hydrateCustomerAddresses` نیز باید `allowDuringTransition` را به API call خود منتقل کند تا deadlock رخ ندهد.
- Backend OTP flow از قبل `Auth::login`, session regenerate/save دارد؛ تست موجود `test_customer_session_survives_follow_up_api_requests_and_logout_revokes_it` در `backend/tests/Feature/Auth/CustomerOtpTest.php` درخواست مستقل `/api/v1/me` را بعد از ورود بررسی می‌کند.
- PR #235: [GitHub](https://github.com/telar-lab/otragh/pull/235). Test-first Red: Run `48363302604` در Type-check شکست مورد انتظار داشت؛ implementation پس از آن اضافه شده و باید CI نهایی را بررسی کرد.
- این اصلاح UI را از اعلام ورود کاذب بازمی‌دارد؛ اگر `/me` پس از OTP همچنان 401 باشد، مشکل Runtime cookie/session باقی است و باید از Debug API استیجینگ ریشه‌یابی شود.
- تا PR #235 و CI دقیق/post-merge آن سبز نشوند، Staging package جدید ساخته نشود. Production و `deploy/production` FROZEN باقی بمانند.

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۹، Otragh Release

- PR #231 (Snappfood payment-link restriction) و PR #232 (JSON 401 for unauthenticated API requests) در `develop` ادغام شده‌اند؛ merge SHAs: `ad21784a85c9d5ba604fa02bf4aae05859e31e28` و `34387025445f2b94e35dde49ca8224ff5dd5473e`.
- Exact PR CI: #231 Run `48357869828` SUCCESS؛ #232 Run `48359864079` SUCCESS. Post-merge Develop CI run `48361266138` روی SHA نهایی **SUCCESS** است؛ تمام گیت‌های ۱۹مرحله‌ای تکمیل شدند.
- Staging package branch هنوز SHA `82249a83177fbea5917a1f33d876e40b087c867d` با source `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df` و build run `48346757068` را دارد؛ بنابراین PR #231/#232 روی Staging فعال نیستند.
- PR #232 فقط رفتار API guest را از خطای 500 ناشی از نبود route `login` به JSON 401 اصلاح می‌کند. نشست مشتری که بعد از OTP در Checkout شناسایی نمی‌شود هنوز root-cause حل‌شده محسوب نمی‌شود.
- Workflow `.github/workflows/backend-cpanel.yml` فقط `workflow_dispatch` دارد و ref باید دقیقاً `develop` باشد. Backend quality روی Pull Request و Push به develop اجرا می‌شود. Merge به develop باعث انتشار Staging یا Production نمی‌شود.
- Staging release فقط پس از CI نهایی، توقف موقت Staging Backend Poller row 1 توسط مالک، dispatch دستی workflow، تطبیق package/source SHA و manifest، دو DB preflight فقط‌خواندنی با نتیجه صفر، approval خصوصی مقید به package SHA دقیق و بازگرداندن همان poller انجام می‌شود.
- پس از انتشار Staging، customer OTP → `GET /api/v1/me` 200 → quote → `POST /api/v1/orders` → Zibal Sandbox و QC رفتار Snappfood/Payment Link اجباری است.
- Production و `deploy/production` FROZEN هستند. Candidate قبلی `3e14a4392517576991f0b1ac05da0ded0c52fe02` برای این release جدید معتبر نیست. Backupهای قبلی مالک تأیید شده‌اند و نباید درخواست تکرار شوند. هیچ Production migration/deploy مجاز نیست.
- مرجع جزئیات و گام بعد: `docs/payments/STAGING_RELEASE_HANDOFF.md` و Notion Execution Control & Continuity Log.

## گام بعدی
1. CI مربوط به PR مستندات #233 را تا SUCCESS پایش کن.
2. PR مستندات جاری را با CI سبز ادغام کن و CI پس از ادغام را نیز بررسی کن.
3. بسته Staging را از SHA نهایی develop بساز و منتظر اقدام دستی مالک برای poller/dispatch/preflight/approval بمان.
4. پس از فعال‌شدن Staging، Checkout نشست مشتری را از ابتدا تا انتهای Sandbox تست کن.
5. فقط بعد از Staging PASS، Production preflight را برای package SHA دقیق جدید refresh کن.

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۸

- آخرین HEAD تأییدشده شاخه `develop`: `6be8338641a86253c84318755342ffbef8d0e604`.
- PR #220 (اصلاح نوار تب‌های Admin)، PR #219 (دروازه‌های انتشار) و PR #221 (به‌روزرسانی چک‌پوینت) ادغام شده‌اند؛ PR #218 به‌دلیل دامنه ترکیبی و مستندات قدیمی بدون ادغام بسته شد و نباید merge شود.
- Post-merge Backend quality run [#47944965632](https://github.com/telar-lab/otragh/actions/runs/47944965632) روی همین SHA دقیق **SUCCESS** است؛ هر ۱۹ مرحله، شامل type-check، تست‌های Frontend، build، کنترل‌های Backend، تست‌های MySQL/InnoDB و dependency audit موفق شدند.
- بسته فعلی `deploy/staging` همچنان package/source SHA برابر `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e` / `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را دارد؛ manifest شاخه و `public/release.json` با یکدیگر منطبق‌اند. این بسته PRهای #220، #219 و #221 را شامل نمی‌شود.
- هنوز Release Candidate جدید Staging ساخته یا فعال نشده و Runtime یا QC رفتاری نسخه جدید تأیید نشده است. CI سبز به‌تنهایی به معنی deploy یا پذیرش Staging نیست.
- اجرای workflow رسمی Staging دستی است و از ابزار GitHub متصل امکان dispatch ندارم؛ مالک باید پس از کنترل فقط Staging Backend Poller طبق Runbook آن را از Actions روی ref دقیق `develop` اجرا کند. سپس تطبیق manifest/SHA، دو preflight فقط‌خواندنی با نتیجه صفر، approval خصوصی مقید به package SHA دقیق، بازگرداندن poller، Runtime verification و QC کامل الزامی است.
- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند. حتی پس از PASS کامل Staging، هیچ promotion یا deploy تولیدی بدون دستور جداگانه و صریح کاربر مجاز نیست.
- پرداخت واقعی، refund، settlement، پیامک انبوه یا پیام واقعی مشتری انجام نشود؛ تست پرداخت فقط Sandbox/Mock است.

## گام بعدی
1. مالک Staging طبق Runbook، workflow رسمی دستی را روی `develop` اجرا می‌کند؛ منبع باید دقیقاً SHA بالا باشد.
2. پس از ساخت بسته، manifestها و package SHA بررسی می‌شوند؛ دو preflight فقط‌خواندنی باید صفر باشند و approval خصوصی به همان SHA مقید شود.
3. پس از تأیید Runtime، اجرای QC کامل انجام می‌شود؛ Production همچنان خارج از محدوده است.
---

# وضعیت فعلی مخزن و پروژه — ۲۰۲۶-۱۲-۰۶

> **این بخش وضعیت معتبر فعلی است.** چک‌پوینت‌های پایین‌تر صرفاً تاریخچه‌اند. مستندات جدید و گزارش‌های وضعیت به فارسی نگهداری می‌شوند.

## مخزن و نسخه‌ها

- مخزن: `telar-lab/otragh`.
- HEAD فعلی `develop`: `12d0d9ecff71dc838fed18148380ce06a33e48ef`.
- PR #206 با merge commit `70a7fe2221be88c9b15acb2df6ae9afd46992f46` ادغام شد و اصلاح هماهنگی درخواست‌های API/CSRF در Develop قرار دارد.
- CI پس از ادغام روی HEAD فعلی: Backend quality run [#47671205410](https://github.com/telar-lab/otragh/actions/runs/47671205410) **SUCCESS**.
- Live-Origin workflow پس از push ادغام [#47671196903](https://github.com/telar-lab/otragh/actions/runs/47671196903) برای syntax و response-order validation موفق شد؛ job واقعی `live-origin-auth` به‌علت رویداد push عمداً **SKIPPED** بود. این run پذیرش واقعی مرورگر روی Staging محسوب نمی‌شود.

## وضعیت واقعی Staging

- طبق یادداشت runtime [CUSTOMER_CLUB_STAGING_APPLIED_2026-12-06_FA.md](docs/release/CUSTOMER_CLUB_STAGING_APPLIED_2026-12-06_FA.md)، runtime فعلی `https://dev.otragh3.ir` منبع `e344c5c1dd0bf668ac92e7794bcce298f3b00d5d`، ref برابر `develop` و build run برابر `47668005154` را گزارش می‌کند.
- شاخهٔ `deploy/staging` در این بسته SHA `4ce8b7b1cd1efc6f842da7d0038a730494b43d82` دارد.
- این بسته فعال است و اصلاح route-level session locking از PR #196 را شامل می‌شود؛ اما قبل از merge شدن PR #206 ساخته شده و **اصلاح فرانت‌اند PR #206 را ندارد**.
- باشگاه مشتریان در همین بسته عمداً با Feature Flag خاموش است (`club_settings.is_enabled = false`). این وضعیت مستقل از باگ نشست مدیریت است و در این کار نباید تغییر کند.
- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند.

## باگ نشست مدیریت و اصلاح ادغام‌شده

- Live-Origin run #33 ([#47665797954](https://github.com/telar-lab/otragh/actions/runs/47665797954)) روی runtime قبلی شکست خورد: logout با ۲۰۰ تمام شد، `/api/v1/me` بلافاصله و پس از مکث ۴۰۱ بود، اما پاسخ درخواست قبلی `GET /api/v1/admin/orders` پس از logout رسید و کوکی نشست و Remember را دوباره نوشت.
- این شواهد race در ترتیب رسیدن پاسخ HTTP و کوکی را نشان می‌دهد، نه احراز هویت مجدد سمت سرور. اصلاح route lock در PR #196 از قبل در runtime `e344c5c1` وجود دارد؛ بنابراین نبودن route lock علت این run نبود.
- PR #206 اکنون در Develop ادغام شده است. هماهنگ‌کنندهٔ درخواست‌های هم‌مبدأ API و CSRF، Web Locks اشتراکی برای ترافیک عادی و قفل انحصاری برای ورود/خروج (به‌همراه fallback محلی) را اضافه می‌کند. ورود/خروج مدیر و مشتری از آن عبور می‌کنند و پنل مدیریت با شروع logout فوراً از نمای محافظت‌شده خارج می‌شود.
- Live-Origin E2E دکمهٔ واقعی خروج پنل را کلیک می‌کند، صفحهٔ قبلی را باز نگه می‌دارد و بلافاصله در صفحهٔ جدیدِ همان Browser Context ورود بعدی را انجام می‌دهد؛ سپس پاسخ‌های دیررس درخواست‌های شروع‌شده پیش از logout و Set-Cookie دیررس را با timestamp تشخیص می‌دهد، بدون ثبت مقدار کوکی.
- CI دقیق پیش از ادغام: Backend quality #47670747163 و Live-Origin validator #47670747079 هر دو موفق بودند. CI پس از ادغام روی Develop نیز #47671205410 موفق شد.

## گام بعدی — انتشار نسخهٔ اصلاح‌شده روی Staging

- بستهٔ فعلی Staging از منبع `e344c5c1` است و PR #206 را ندارد. باید بستهٔ تازه از HEAD فعلی Develop یعنی `12d0d9ecff71dc838fed18148380ce06a33e48ef` ساخته و فعال شود.
- انتشار فقط از مسیر مالک: توقف موقت **فقط** Cron poll/deploy ردیف ۱ استیجینگ؛ dispatch دستی workflow **Backend CI and cPanel release** روی ref دقیق `develop`؛ بررسی SHA و manifest بسته؛ اجرای دو Preflight فقط‌خواندنی (هر دو باید صفر باشند)؛ ثبت تأیید خصوصی برای همان SHA؛ بازگرداندن فقط poller ردیف ۱ به فرمان و زمان‌بندی اصلی؛ سپس تأیید runtime identity/health.
- پس از تأیید اینکه `/release.json` دقیقاً SHA بستهٔ جدید را نشان می‌دهد، Live-Origin Admin auth E2E را دستی اجرا کنید. معیار پذیرش: ۲۰ چرخه در Chromium و ۲۰ چرخه در Firefox، logout پایدار، نبود پاسخ دیررس Admin با ۲۰۰ یا Set-Cookie، حذف Remember cookie، ورود بعدی موفق و بدون page error.
- به Scheduler/Queue استیجینگ یا Cronهای Production دست نزنید. هیچ پرداخت واقعی یا SMS واقعی اجرا نشود.


---

# Current Repository & Admin Session Checkpoint — 2026-12-06

> **This section is the current status.** Older release checkpoints below are historical snapshots; in particular, the old SHA `1ff748a288e23055334a16c0139675a5665cfde2` is the source recorded by the current Staging manifest, not the current Develop HEAD.

## Current repository and Admin session status

- Repository: `telar-lab/otragh`.
- Current Develop HEAD at this checkpoint: `7a35d0e726eae942a66c81ca1c7fd62fefe73d29`.
- Admin session race fix PR #196 is merged at `bd2a84174ffdfba777d94234275f8999a88b0e72`. It serializes session-sensitive Admin/auth routes using Laravel route-level session blocking backed by the shared database cache lock store.
- PRs #197, #198 and #199 are merged documentation/continuity updates.
- PR #200 is merged at `7a35d0e726eae942a66c81ca1c7fd62fefe73d29`. The live-origin acceptance harness now records all Admin API responses relative to logout, even if a response does not set cookies. Four focused Node tests passed locally. Exact-head Backend quality CI [#47646575776](https://github.com/telar-lab/otragh/actions/runs/47646575776) passed; live-origin validator [#47646575763](https://github.com/telar-lab/otragh/actions/runs/47646575763) passed syntax and unit tests. Post-merge Develop CI [#47646853819](https://github.com/telar-lab/otragh/actions/runs/47646853819) completed **SUCCESS**. Post-merge live-origin workflow [#47646853848](https://github.com/telar-lab/otragh/actions/runs/47646853848) completed **SUCCESS** for syntax and response-order unit validation; the actual live-origin job correctly **SKIPPED** until approved Staging deployment.
- Current Staging manifest source: `1ff748a288e23055334a16c0139675a5665cfde2`; package SHA: `d2df8b106554f206f086fefc98bc570c5abc8954`; build run: `47576082332`. Current Develop is 8 commits ahead of this Staging source. The currently identified Staging package predates the Admin route-lock fix.
- Live Staging acceptance of the Admin session fix is **PENDING**. Do not claim runtime resolution from CI alone.

## Next release gate

After exact-head and post-merge CI are green, the only owner-controlled work is the approved Staging release: pause only Staging Cron poll/deploy row 1, manually dispatch `Backend CI and cPanel release` on ref `develop`, verify the package SHA/manifest, run the two read-only DB preflight counts (both must be zero), bind the private Staging approval to that exact package SHA, restore only Staging row 1 to `* * * * *`, and verify runtime identity/health and QC. Do not touch Staging Scheduler/Queue or any Production Cron.

Then manually dispatch the live-origin Admin auth E2E workflow against the exact deployed SHA. Acceptance requires 20 login/logout cycles each in Chromium and Firefox, logout durability, no late Admin 200 responses after logout, no surviving Remember cookie, and no uncaught page errors.

**Production and `deploy/production` remain FROZEN / NO TOUCH.** No Production deployment or mutation is authorized by this checkpoint.

---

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
## Final pre-Staging repository checkpoint — 2026-12-05 (Develop CI #808 PASS; dependency parity complete)

- Exact current Develop HEAD at this checkpoint: `e0b726f2729858d4ace47cd7737986e46003135f`. PR #189 exact-head Backend quality Run #807 / `47564324728` and post-merge Develop Run #808 / `47564625493` both completed **SUCCESS**.
- Dependency parity updates are integrated: `source-map-js@1.3.0`, `symfony/http-foundation@8.1.13`, `symfony/http-kernel@8.1.13`. The previous Symfony 8.1.12 already met the fixed-version floor for earlier advisories; this was patch parity, not a vulnerability claim.
- Package-by-package comparison is complete. Develop is newer than Main on Laravel 13.45.0 vs 13.43.0, Guzzle 8.6.0 vs 8.5.2, dotenv 5.8.1 vs 5.8.0, Tailwind/Autoprefixer/Motion and has Leaflet dependencies absent from Main. Main's `tsx@4.22.4` was not copied because Develop explicitly pins 4.20.6 for its dev/test scripts. No whole lockfile copy.
- Current Staging artifact branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `public/release.json` source: `8f674d3516abff9c72467b3eeb04faafa6cf9838`, ref `develop`, build run `47531045346`. The source is **8 commits ahead / 0 behind** this Develop baseline. The package does not include PR #186, #187, #188 or #189 and is not the release candidate; live activation has not been independently verified.
- Canonical heads: `develop` = `e0b726f2729858d4ace47cd7737986e46003135f`; `main` = `865dcb119ecf14039e07e7c0af5f2e41df41f7f3`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` (FROZEN / NO TOUCH).
- Develop vs Main remains diverged **651 ahead / 13 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**; its base SHA metadata is stale relative to Main's actual HEAD.
- Branch inventory after PR #189: 129 refs (5 canonical + 124 working); 122 PR records (89 merged, 32 closed without merge, 1 open #32); three working refs have no PR association. Fresh Branch API reports `protected=false` for all five canonical branches. Issue #39 remains owner/Admin configuration work.
- 37 Issues remain open, with #6 and provisionally #174 excluded by owner direction; 35 are in scope. All in-scope Issues have current implementation/CI vs Staging acceptance status comments. CI PASS does not close an issue.
- PR #186 Admin tab-strip, PR #187 source-map-js 1.3.0 and PR #189 Symfony 8.1.13 are integrated. PR #188 refreshed the QC/owner/release docs. QC covers 1/5/6/7/8/10+ tabs, normal reload/cache headers, 24-hour session and restart persistence, plus checkout, payment, POS, SMS, customer account, dashboard, routes, QR and runtime acceptance.
- No new Staging package dispatch, DB preflight, exact-SHA owner approval, deployment, migration or behavioral QC has occurred. Official backend release remains manual `workflow_dispatch` from `develop`; cPanel Cron is owner-operated. Final owner controls must be requested only after this documentation PR and its exact-head CI pass.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**.

---

## Latest authoritative checkpoint — 2026-12-05 (PR #188 merged; Develop CI #806 PASS; Symfony parity PR pending)

- Current Develop HEAD at this checkpoint: `e12f0146c8167d1c00a9497d379c31a6d7ec8e83`. PR #188's exact-head Backend quality Run #805 / `47563590095` passed; post-merge Develop Backend quality Run #806 / `47563871279` also completed **SUCCESS** on this exact SHA.
- PR #189 is an isolated Composer lock-only parity update: `symfony/http-foundation` and `symfony/http-kernel` move from 8.1.12 to 8.1.13, matching Main. `composer.json` and lock `content-hash` are unchanged; package requirements are identical. CI must re-run Composer install/audit, PHPStan, PHPUnit, migrations and all quality gates before merge.
- Security clarification: the earlier Symfony advisories affecting 8.1.11/older were fixed in 8.1.12; Develop's previous 8.1.12 was already patched and its Composer audit passed. The 8.1.13 update is patch-version parity, not a claim that 8.1.12 was vulnerable.
- Dependency parity was checked package-by-package. Develop is newer than Main on Laravel 13.45.0 vs 13.43.0, Guzzle 8.6.0 vs 8.5.2, dotenv 5.8.1 vs 5.8.0, Tailwind/Autoprefixer/Motion and has Leaflet dependencies absent from Main. `source-map-js` is aligned at 1.3.0 by PR #187. Main's `tsx@4.22.4` was not copied: Develop explicitly pins 4.20.6 and uses it in dev/test scripts, while Main has a different Vite-only script set; current Develop npm audit/CI passes. Do not copy whole lockfiles.
- Current Staging artifact branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `public/release.json` source: `8f674d3516abff9c72467b3eeb04faafa6cf9838`, ref `develop`, build run `47531045346`. The source is **7 commits behind** this Develop baseline. The package does not include PR #186, #187, #188 or the pending PR #189 dependency patch; it is not the release candidate and has not been proven active on cPanel.
- Canonical branch heads: `develop` = `e12f0146c8167d1c00a9497d379c31a6d7ec8e83`; `main` = `865dcb119ecf14039e07e7c0af5f2e41df41f7f3`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` (FROZEN / NO TOUCH).
- Develop vs Main remains diverged **650 ahead / 13 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains the only open PR before #189 and is **BLOCKED — DO NOT MERGE**; its recorded base SHA `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6` is stale relative to Main's actual HEAD.
- Branch inventory after PR #188: 128 refs (5 canonical + 123 working); 121 PR records (88 merged, 32 closed without merge, 1 open #32); three working refs have no PR association. Fresh Branch API reports `protected=false` for all five canonical branches. The connected integration cannot write branch protection/rulesets or delete refs; Issue #39 remains owner/Admin work.
- Open issue inventory: 37 Issues, with #6 and provisionally #174 excluded by owner direction; 35 remain in scope. Issue comments distinguish implementation/CI from live Staging acceptance. CI PASS does not close an issue.
- PR #186 Admin tab-strip, PR #187 source-map-js 1.3.0 and PR #188 release/owner/QC documentation are integrated. Current Develop CI #806 passed. Staging QC now explicitly covers 1/5/6/7/8/10+ tabs, normal reload/cache headers, 24-hour session and restart persistence, plus payment/POS/SMS/customer/dashboard/routes/QR/runtime acceptance.
- No new Staging package dispatch, DB preflight, exact-SHA owner approval, deployment, migration or behavioral QC has occurred. Official backend release remains manual `workflow_dispatch` from `develop`; cPanel Cron is owner-operated. Complete repository-side dependency parity and CI first; then request only final owner controls.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**.

---

## Latest authoritative checkpoint — 2026-12-05 (PR #187 merged; post-merge CI PASS)

- Exact current Develop HEAD at this checkpoint: `89faa5b0cc8b28fde27f13fa03e4f7fc1618f227`. PR #187's exact PR-head Backend quality Run #799 / `47562508539` completed **SUCCESS**; post-merge Develop Backend quality Run #800 / `47562705006` also completed **SUCCESS** on this exact merge SHA.
- PR #187 updates the transitive `source-map-js` lock entry from 1.2.4 to 1.3.0 and refreshes the release context. CVE-2026-93749 affects versions before 1.2.2 and is fixed in 1.2.2; 1.2.4 was already outside the affected range. The update is dependency parity/current-release maintenance, not remediation of a vulnerability in 1.2.4.
- Current `deploy/staging` package HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; package manifest source: `8f674d3516abff9c72467b3eeb04faafa6cf9838`; official build Run `47531045346`. The package source is six commits behind the current Develop baseline and does not include PR #186 or #187. It has not been proven deployed to the live Staging document root. A fresh official package is required.
- Canonical branch heads: `develop` = `89faa5b0cc8b28fde27f13fa03e4f7fc1618f227`; `main` = `865dcb119ecf14039e07e7c0af5f2e41df41f7f3`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` (FROZEN / NO TOUCH).
- Develop vs Main remains diverged **649 ahead / 13 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 is the only open PR and remains **BLOCKED — DO NOT MERGE**. Its recorded base SHA `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6` is stale relative to Main's actual HEAD. Do not merge divergent source/artifact histories or import legacy Zarinpal files.
- Branch inventory after PR #187: 127 refs (5 canonical + 122 working); 120 PR records (87 merged, 32 closed without merge, 1 open #32); three working refs have no PR association. Fresh Branch API reports `protected=false` for all five canonical branches. The connected integration cannot write branch protection/rulesets or delete refs; Issue #39 remains owner/Admin work.
- Open issue inventory: 37 Issues, with #6 and provisionally #174 excluded by owner direction; 35 remain in scope. Issue comments now distinguish source implementation/CI from Staging runtime acceptance. CI PASS does not close an issue.
- PR #186's Admin tab-strip correction and PR #187's dependency update are integrated. Current Develop CI #800 passed. Remaining Staging checks include Admin visual 1/5/6/7/8/10+ tabs and normal reload/cache behavior, Admin/customer session persistence, checkout/order/payment lifecycle, Zibal Sandbox callbacks, POS tender and Snappfood source, invoice SMS persistence, dashboard/date filters, customer account/ledger consistency, routes/deep links, /255 and Laravel runtime compatibility.
- The official backend release workflow remains manual `workflow_dispatch` from `develop` to `deploy/staging`; the connected GitHub integration cannot dispatch it. No cPanel Cron editor is connected. No new Staging package, read-only DB preflight for a new package, exact-SHA owner approval, deployment, migration or behavioral QC has occurred in this checkpoint. Continue repository-side implementation/audit and CI first; ask the owner only for the final unavoidable release controls.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment, real SMS, private environment mutation, Production DB operation or Production deploy is authorized.

---

## Latest authoritative checkpoint — 2026-12-05 (Develop CI green; Staging package remains behind)

- Exact current `develop` HEAD: `741e46edf3f94c0982a236ba78ac024d51ddae69`. Backend quality Run #798 / `47558007085` completed **SUCCESS** on this exact SHA. PR #186 (Admin tab-strip alignment) is merged; exact PR-head Run #797 / `47557325597` also passed. This proves CI only, not Staging visual acceptance.
- Current `deploy/staging` package HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; package manifest source: `8f674d3516abff9c72467b3eeb04faafa6cf9838`, official package build Run `47531045346`. The source is five commits behind Develop. A new official package is required to include the latest Develop changes.
- Five canonical refs: `develop` = `741e46edf3f94c0982a236ba78ac024d51ddae69`; `main` = `865dcb119ecf14039e07e7c0af5f2e41df41f7f3`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` (unchanged; FROZEN / NO TOUCH).
- The current open-issue inventory is 37. Owner exclusions are #6 and provisionally #174, leaving 35 in scope. Only open PR before this dependency update is #32 (`develop` → `main`); it remains **BLOCKED — DO NOT MERGE**. Develop vs Main is diverged 648 ahead / 13 behind, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`.
- Main-only commits were enumerated. The content-level tree comparison shows only the two legacy Zarinpal provider files absent from Develop; they are intentionally excluded because Otragh uses Zibal. Main's `/255` page is identical to Develop, Main's `PaymentReturnUrl` is older than Develop's allowlist implementation, and Develop's release/quality/auth-smoke workflows are more advanced. Do not merge the divergent artifact/source histories or copy Main lockfiles wholesale.
- Branch inventory: 126 refs (five canonical + 121 working); 119 PR records: 86 merged, 32 closed without merge, one open (#32); three working refs have no PR. No bulk merge or deletion is authorized. All five canonical branches were previously reported `protected=false`; fresh API reads directly confirmed `develop` and `main` remain unprotected. Branch-protection read returns 403 to the connected integration; repository rulesets read returns 403 due GitHub plan/repository visibility. Issue #39 remains owner/admin work.
- Issues #20–#23 have implementation and automated coverage in Develop; they remain open for exact-current-package Staging runtime acceptance (session persistence/24-hour idle, idempotency/concurrency, admin rate-limit/cache, OTP queue/cache/controlled test delivery). Payment, order, customer, dashboard, invoice-SMS, Snappfood, storefront and Admin visual issues likewise must not be closed from CI alone.
- Official Staging workflow remains manual `workflow_dispatch` from `develop`, publishing to `deploy/staging`; connected GitHub tools cannot dispatch it. No cPanel Cron editor is connected. No new package, exact-SHA DB preflight, owner approval, deployment, migration or behavioral QC has occurred in this checkpoint. The owner action must be a final release handoff only after the remaining Develop work and CI are complete.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Production change, payment, SMS or data operation is authorized.

---

## Latest authoritative checkpoint — 2026-12-04 (cache-policy fix merged; Staging retest pending)

This checkpoint supersedes older statements below wherever they conflict.

- Current `develop` HEAD: `e62ebac89301dd8f8d01fd8c45f93007f4174923` (PR #170 merged). Exact PR-head Backend quality Run #734 (`47359590106`) completed **SUCCESS**, including the final-package cache-policy regression test, both MySQL/InnoDB gates and production frontend dependency audit. Exact post-merge Develop CI Run #735 (`47360380012`) is **IN_PROGRESS** at this checkpoint; do not claim post-merge CI PASS until it completes.
- PR #170 adds `no-store, no-cache, must-revalidate` to the Laravel `backend/public/.htaccess` for `index.html` and `release.json`, plus one-year immutable caching only for fingerprinted assets. It preserves the cPanel PHP handler, Authorization/XSRF forwarding and Laravel front-controller rewrite. The package smoke test explicitly passed against the final packaged `public/.htaccess`.
- Current Staging package remains `deploy/staging` SHA `cd594d7e7d84e72822129ee27a222b1806202248`, built from source `52530e744c7360a5ff82fb78b2c2497727dafe67`, workflow Run #141 (`47345985253`). It does **not** contain PR #170. Do not treat Develop HEAD `e62ebac...` as already deployed.
- Owner supplied `/release.json` with source SHA `52530e...` / run #141, `/up` = `Application up`, and healthy `/api/v1/meta`. These owner-supplied responses confirm API health and backend source/build identity. The exact active cPanel `.otragh-release` package marker and exact HTML/JS bundle served to the browser have not been independently inspected.
- Owner reports the two approved read-only Staging DB preflight counts were zero and the private shared Staging `.env` approval is bound to package SHA `cd594d7e7d84e72822129ee27a222b1806202248`. This approval applies only to that package SHA and must never be reused for a new package. Owner confirms Staging poller Cron row 1 was restored to the canonical combined poller/prune command at `* * * * *`; this is owner-reported.
- Latest owner behavioral retest supersedes the earlier report that all four defects still reproduced: #158, #159 and #160 now appear corrected on iPhone/Safari and macOS/Firefox after a hard reload. Normal reload behavior and live Cache-Control headers are still unverified, so keep these issues open. #109 customer-account storefront order creation remains unresolved.
- #162 Laravel security update to v13.45.0 is merged and CI-green; its Staging runtime acceptance remains tied to the current approved package and owner QC.
- Develop vs Main is diverged **635 ahead / 12 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE** until all 12 Main-only commits are inventoried and deliberately reconciled. Never merge artifact branch histories.
- Next: wait for exact Develop CI #735 PASS; then create a fresh Staging package only through the official `workflow_dispatch` workflow on `develop`. Verify source SHA, package SHA and manifests; rerun both read-only DB preflight queries; obtain owner approval bound to the new package SHA; then verify the active marker, `/release.json`, `/up`, `/api/v1/meta`, live Cache-Control headers, normal reload and issue-specific behavior.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Staging CI/build/package authorizes Production promotion. Production requires full owner-accepted Staging QC and separate explicit approval for the exact Production release SHA/action.

---

## Latest authoritative checkpoint — 2026-12-04 (Staging runtime verified; four owner-reported defects persist)

This checkpoint supersedes earlier statements in this document that live Staging identity/health had not yet been verified.

- Owner supplied the live `https://dev.otragh3.ir/release.json` response: source `52530e744c7360a5ff82fb78b2c2497727dafe67`, ref `develop`, build run `47345985253`, built at `2026-12-04T13:41:09Z`.
- Owner supplied `/up` response: `Application up`.
- Owner supplied `/api/v1/meta`: API `1.0.0`, minimum frontend `0.0.0`, timezone `Asia/Tehran`, display money unit `toman`.
- These owner-supplied responses confirm Staging API health and backend source/build identity. The exact cPanel active `.otragh-release` marker and exact HTML/JS bundle actually served to the browser have not been independently inspected.
- Owner then retested the four previously reported defects on this Staging environment and confirms **all four still reproduce**: #158 custom/specific-date report filtering; #159 unavailable menu item disappears from Admin after setting unavailable; #160 unwanted vertical scrolling in opened Admin menu/section/tab windows; #109 customer-account storefront order creation fails.
- Therefore behavioral QC for #158/#159/#160/#109 is **FAIL / NOT ACCEPTED**. Do not close these issues, do not claim the fixes successful, and do not proceed to Production.
- Read-only artifact inspection of `deploy/staging` found the compiled AdminDashboard chunk includes the Persian labels `تاریخ مشخص`, `بازه دلخواه`, `اعمال فیلتر`, and the `h-12` layout marker; the main bundle includes the Admin catalog endpoint `/api/v1/admin/menu/items?per_page=100`. This proves these markers are present in the published Git artifact, not that the browser necessarily served/ran those exact files or that runtime behavior is correct.
- For #109, PR #167 added migration `2026_12_04_000001_seed_required_sales_channels.php` and a test using a claimed customer factory. Actual Staging migration-table status and the customer's exact failing request/validation response are not yet captured. Do not assume missing sales-channel rows are the only cause.
- Next work is root-cause diagnosis against the exact browser-served assets and real customer-account flow. Capture sanitized request path, HTTP status, response field names/messages, and whether failure occurs at quote creation or order creation. Never collect cookies, CSRF/session tokens, OTPs, credentials, phone numbers, names, addresses, or payment secrets.
- Develop CI #730 and Staging workflow #141 remain green; these are not behavioral acceptance.
- Documentation PR #169 has CI #731 passed on its prior head. This updated checkpoint will trigger a new CI run before merge.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Production action is authorized.

---

## Latest authoritative checkpoint — 2026-12-04 (Staging package #141 built; runtime verification pending)

This checkpoint supersedes older release-status statements below wherever they conflict.

- Develop source: `52530e744c7360a5ff82fb78b2c2497727dafe67`; exact Develop CI #730 / run `47339630108` passed.
- Official Staging workflow #141 / run `47345985253` passed on that source SHA. `deploy/staging` package commit SHA is `cd594d7e7d84e72822129ee27a222b1806202248`.
- Both package manifests identify source `52530e744c7360a5ff82fb78b2c2497727dafe67`, ref `develop`, build run `47345985253`. Do not confuse manifest `release_id` (source SHA) with the deploy-branch package SHA (`cd594d...`) used by the cPanel active release marker and exact-SHA DB preflight.
- Owner reports both read-only Staging preflight counts were zero and the private shared `.env` contains approval bound to package SHA `cd594d7e7d84e72822129ee27a222b1806202248`.
- Owner confirms Staging Poller Cron row 1 has been restored to the canonical combined poller/prune command at `* * * * *`. This is owner-reported; no independent cPanel inspection is claimed.
- Live active release marker, `/release.json`, `/up`, `/api/v1/meta`, and behavioral QC are still **NOT VERIFIED**. The connected browser could not retrieve those Staging endpoints. Do not call Staging deployed/accepted until exact runtime identity and health are checked.
- PRs #161/#164/#165/#167 and #163 are merged with passing CI; Issues #158/#159/#160/#109 and #162 remain open pending Staging runtime acceptance. Issue #31 (Snappfood) and #138 (/255 QR) also need Staging checks. Payment/POS/SMS/customer-account QC remains open under #26/#30/#31/#36/#37/#43/#56/#82/#83 and related issues.
- Issue #39 remains open for branch/ruleset governance; five canonical branches report `protected=false`, and Rulesets API read was unavailable (403). PR #32 remains **BLOCKED — DO NOT MERGE** pending Main-only commit reconciliation.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Staging CI/build/preflight result authorizes Production promotion. Production requires complete Staging PASS and a separate explicit owner approval for the exact Production SHA/action.

---

## Latest authoritative checkpoint — 2026-12-04 (owner Cron inventory recorded; docs PR follow-up)

This checkpoint supersedes older status statements below wherever they conflict.

- Develop HEAD: `b03ebcc17c4a9619518f1cee8cc2ffa2c0b22b19`. PR #167 is merged; exact post-merge Develop CI #725 / run `47334472810` completed **SUCCESS** on this SHA.
- PR #168 is the documentation continuity PR. Its previous head `4a1c1d7d9ec7550102dde5c23c4b3d8e6b10060c` passed CI #726 / run `47335049052`. This Cron inventory update is being added to PR #168 and will trigger a new CI run; do not treat the new head as verified until that run passes.
- **Canonical Cron inventory:** `docs/operations/CPANEL_CRON_INVENTORY.md`. This records all six owner-supplied cPanel Cron commands, their five-field schedules, Staging/Production separation, locks, logs and operational boundaries. Read it before asking the owner to repeat Cron details.
- Owner-supplied Staging poll/deploy Cron is row 1 only: `/bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-backend-deploy.log 2>&1; /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/prune-backend-releases.sh >> /home/ybvjnaiu/logs/otragh-backend-prune.log 2>&1`, schedule `* * * * *`. Staging Scheduler and Queue are separate Cron rows and must not be stopped or edited as part of release control.
- Production has three separate Cron rows using `/home/ybvjnaiu/repositories/otragh-production` and the private config path `/home/ybvjnaiu/.config/otragh/production-deploy.env`. They are **FROZEN / NO TOUCH** for all Staging work.
- No Cron was changed by this inventory capture. The owner-supplied five-field expressions are authoritative as of 2026-12-04; re-check only if a configuration change is suspected.
- Live Staging remains historical package SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Build Run #140. No new package, preflight, exact-SHA approval, deployment, live DB operation, payment/SMS test or runtime retest has occurred.
- Issue #109 and #158/#159/#160 remain open pending Staging runtime QC. Issue #162 remains open pending Laravel v13.45.0 Staging verification. Issue #33 remains the release gate; PR #32 remains BLOCKED — DO NOT MERGE. Production and `deploy/production` remain FROZEN / NO TOUCH.

---

---

## Latest verified checkpoint — 2026-12-04 (PR #167 CI #722 PASS)

This checkpoint supersedes older PR #167 / Issue #109 status statements below wherever they conflict.

- PR #167 remains **OPEN / DRAFT / NOT MERGED**, targeting `develop` at baseline `5332fa6959fc83d982041f03144bdd7dec540014`. Current reviewed head before this documentation refresh: `b5cf6d8e539f1511cababc7b945da7eff0f5d69b`.
- Exact PR-head Backend quality workflow Run #722 (`47332568066`) completed **SUCCESS** on `b5cf6d8e539f1511cababc7b945da7eff0f5d69b` (workflow `.github/workflows/backend-quality.yml`). The single job completed every step successfully: secret scan; PHP/Node setup; backend/frontend dependency installation; frontend type-check, unit tests and production build; backend quality gates; MySQL/InnoDB idempotency/replay; MySQL/InnoDB payment reservation concurrency; and production frontend dependency audit.
- PR #167 implementation adds migration `2026_12_04_000001_seed_required_sales_channels.php` with idempotent insert-ignore reference rows for `storefront` and `pos`; it preserves existing channel names and active/inactive states. Rollback intentionally retains these system reference rows because existing orders may reference them.
- Dedicated regression tests cover both required channel rows, customer storefront order creation with `online`, `pos`, and `cash`, and migration idempotency/preservation of an existing customized inactive channel. CI PASS is code/test evidence, not Staging runtime acceptance.
- GitHub PR review and inline-comment collections were empty at this checkpoint. The PR still requires final human/code review and explicit transition out of Draft before any merge.
- Four owner-reported Staging defects remain #158, #159, #160 and #109. PRs #161/#164/#165 are merged and CI-green; all four Issues remain open until verified on a new exact-SHA Staging package. Issue #43 is the separate online-payment lifecycle (start/status/retry/ownership/idempotency), related but distinct from #109.
- Laravel v13.45.0 is integrated through PR #163; Issue #162 remains open pending Staging package/runtime verification.
- Live Staging remains historical `deploy/staging` package SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Build Run #140. No new package, preflight, exact-SHA owner approval, deployment, live DB operation, Cron/cPanel change, real payment/SMS, or runtime retest has occurred.
- Before any Staging release, obtain a fresh owner screenshot identifying the exact Staging backend poll/deploy Cron command and original schedule. Do not edit unidentified Cron jobs or dispatch the manual release workflow before the documented release gates. Issue #33 remains the release gate.
- PR #32 remains **BLOCKED — DO NOT MERGE** pending reconciliation of Main-only commits. Production and `deploy/production` remain **FROZEN / NO TOUCH**.

---

## Latest authoritative state — 2026-12-04 14:45 Europe/Berlin

### Laravel dependency update / security gate
- The apparent dependency-update block was caused by the mandatory Composer audit, not a hung Composer download: CI Run #707 failed because `backend/composer.lock` pinned `laravel/framework v13.43.0`, affected by GHSA-c25c-x5r7-2v5m / CVE-2026-142610.
- Dedicated security PR #163 upgraded the lockfile to `laravel/framework v13.45.0`, merged to Develop at `760ecfc39d9c71fac2ff55af33dad5bbcd4d699f`. Root `backend/composer.json` constraint remains `^13.8`; no audit bypass was made.
- Exact PR-head security CI Run #708 (`47311224195`) passed. The current Develop post-merge CI Run #716 (`47315279301`) passed on exact HEAD `36b7410fcd4574a56b777c3fe7c934c1d56393a4`. Its backend dependency-install step succeeded and installed Laravel v13.45.0; frontend type-check, 113 unit tests, production build, backend quality/Pint/PHPStan/PHP tests, Composer audit, both MySQL/InnoDB gates and frontend dependency audit all passed.
- This is code/dependency CI only. No Staging package, deploy, migration, DB operation or runtime verification has occurred. Security Issue #162 remains open for Staging verification.

### Five canonical branch heads — refreshed 2026-12-04
| Branch | HEAD SHA | GitHub protected |
|---|---|---|
| `develop` | `36b7410fcd4574a56b777c3fe7c934c1d56393a4` | false |
| `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | false |
| `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | false |
| `deploy/staging` | `0c18ff550776fd5c8476d0eb74c71f86e223773b` | false |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | false |

### Current work and release status
- PR #161 / Issue #158: exact-date dashboard filters and Apply action merged at `6324500d32c6ddfd3d1cb52a7b486987cfdf1473`; PR CI #710 and post-merge CI #711 passed.
- PR #164 / Issue #159: Admin catalog retains non-archived unavailable items separately from public catalog; merged at `26fd795a553408d48896b0e96672a29b463a3757`; PR CI #712 and post-merge CI #713 passed.
- PR #165 / Issue #160: Admin tab strip fixed at 48px with vertical overflow hidden and horizontal scrolling preserved; merged at current Develop HEAD `36b7410fcd4574a56b777c3fe7c934c1d56393a4`; PR CI #714 and post-merge CI #716 passed.
- Issues #158, #159, #160 remain open for owner Staging retest; the current live package does not contain these changes.
- Issue #43 remains open. Online checkout code exists (PRs #64/#121/#127); owner reports order creation fails for online, POS and cash. A missing seeded `sales_channels.storefront` row is a plausible shared failure because cPanel deploy migrates but does not seed; it is not confirmed. No DB mutation/seed or payment action.
- Current live Staging package remains `deploy/staging` SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Run #140. No new package/deployment or fresh package-SHA preflight/approval has occurred.
- Next: continue read-only/test-first investigation of Issue #43; before any release, refresh the exact release gates and obtain owner approval bound to the new package SHA. Production and `deploy/production` remain **FROZEN / NO TOUCH**.

---

## 2026-12-04 — Issue #160 Admin tab strip layout

- Root cause: tablist used overflow-x-auto while overflow-y remained at the CSS computed auto behavior, and its parent had no fixed height. Slight vertical overflow therefore produced an unwanted vertical scrollbar.
- Branch: fix/issue-160-admin-tab-strip-height-2026-12-04, based on Develop 26fd795a553408d48896b0e96672a29b463a3757.
- Added a shared layout class contract with a fixed 48px strip height, overflow-y-hidden on container and tablist, and overflow-x-auto/overscroll-x-contain retained on the tablist.
- Added a regression test for the layout class contract. CI and owner Staging visual retest pending.
- No backend/API, DB, migration, Cron, cPanel, payment/SMS or Production operation.

---

## 2026-12-04 — Issue #159 Admin catalog separation

- Root cause confirmed: App previously used one shared menuItems state loaded from fetchStorefrontSnapshot() for both PublicView and AdminDashboard. The public endpoint intentionally filters with MenuItem::available(), so Admin could not see unavailable items after catalog refresh.
- Backend MenuCatalogService::updateItem already changes is_available without setting archived_at. Admin GET /api/v1/admin/menu/items returns all non-archived items by default, including unavailable; public storefront and POS order creation apply the available guard.
- Remediation branch: fix/issue-159-admin-unavailable-menu-items-2026-12-04, based on Develop SHA 6324500d32c6ddfd3d1cb52a7b486987cfdf1473.
- Added fetchAdminMenuItems() with pagination over the authenticated Admin endpoint; App maintains separate adminMenuItems and public menuItems states and passes each only to its corresponding view.
- Test-first backend coverage and frontend API pagination/status coverage are being added. CI not yet run.
- Production and deploy/production remain FROZEN / NO TOUCH. No data deletion, migration, DB mutation, payment/SMS, Cron/cPanel or Production action.

---

## Current owner-reported Staging follow-up — 2026-12-04

- Latest live Staging package remains `deploy/staging` SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Build Run #140. The owner previously verified release identity and health endpoints (QC-01 PASS); this package does not contain the three UI fixes or Laravel v13.45.0.
- Four owner-reported runtime defects are tracked as #158 (Dashboard date filters), #159 (Admin unavailable menu visibility), #160 (Admin tab-strip vertical overflow), and #109 (pre-payment customer storefront order creation/validation failure).
- PR #161/#164/#165 are merged and their exact CI plus post-merge Develop CI gates passed. These three issues remain open for owner retest on a new Staging package.
- Important issue mapping: GitHub Issue #43 is the broader customer online-checkout payment lifecycle (start/status/retry/ownership/idempotency), related to #109 but not the same pre-payment order-creation defect. Keep #43 open independently.
- #109 investigation: PR #167 uses a dedicated clean-database regression test. CI #720 on head `42b93adfb5f750230b750471ed17db65d104e0aa` produced exactly 1 failed / 347 passed; the sole failure proved that a fresh migrated `sales_channels` table had no `storefront` row, while existing tests passed.
- PR #167 added migration `2026_12_04_000001_seed_required_sales_channels.php` with insert-ignore rows for `storefront` and `pos`. Existing names and active/inactive state are preserved; rollback intentionally retains system reference rows because existing orders may reference them. Tests now cover all three storefront payment_method values and idempotent preservation of an existing customized inactive row.
- Current PR #167 head: `8345d33fc45b0f601d7beeaff8ef8130f520af4d`. CI #721 / run `47332192333` is IN_PROGRESS at this snapshot; do not claim PASS until complete. PR #167 remains Draft/unmerged.
- Laravel dependency security: PR #163 merged Laravel v13.45.0; exact PR CI #708 and Develop CI #716 passed. Issue #162 remains open pending Staging package/runtime verification.
- No new Staging package, preflight, exact-SHA owner approval, deployment, live DB operation, Cron/cPanel change, real payment/SMS, or Production operation has occurred. Production and `deploy/production` remain FROZEN / NO TOUCH.

---

## 2026-12-04 — Laravel dependency security remediation

- CI Run #707 on dashboard PR #161 failed the mandatory Composer audit because backend/composer.lock pinned laravel/framework v13.43.0, affected by high-severity CVE-2026-142610 / GHSA-c25c-x5r7-2v5m.
- Laravel v13.44.1 is the minimum patched release for that advisory; v13.45.0 is the latest inspected 13.x release and also fixes GHSA-jrc9-gpx2-4p3r (distinct validation DoS). The package's production require/replace metadata matches v13.43.0; only its own require-dev jasonmccreary/double constraint changed.
- Separate security branch: security/laravel-13-45-0-cve-2026-142610, from Develop dcb67153fc3b966c141bfa31a6d843d9ee7e47d2. Candidate lock commit 9907372d9d40e9cf0b68186348890f73978df551 updates Laravel framework lock metadata to v13.45.0; Composer audit/CI verification pending.
- No Composer audit bypass, application behavior, schema, DB, migration, Cron, cPanel, payment/SMS or Production operation. Production remains FROZEN / NO TOUCH.


---

> ## Latest verified checkpoint — 2026-12-03 (PR #154 post-merge CI)
>
> - PR #154 (documentation-only continuity update) is merged. Merge commit and exact current Develop candidate: `0dd7f1dbdc45ab216c893436a5e7bb3dbf605ef1`.
> - Exact post-merge push workflow Run #47109711963 (Backend quality gates, run 697) completed **SUCCESS** on that exact SHA. All steps passed: secret scan; PHP/Node setup; backend/frontend dependency installation; frontend type-check, unit tests and production build; backend quality gates; MySQL/InnoDB idempotency storage/replay; MySQL/InnoDB payment reservation concurrency; production frontend dependency audit; cleanup.
> - This verifies CI only. It does **not** establish a Staging package, deployment, runtime identity, migration, or behavioral QC.
> - Canonical branches remain: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`. Preserve all five in every inventory and governance record.
> - No cPanel Cron/Poller change, release workflow dispatch, package publication, Staging SQL preflight, exact-package owner approval, deployment, migration, Runtime QC, real payment/SMS, or Production operation has occurred.
> - **Next owner gate:** inspect cPanel Cron Jobs and identify only the Staging backend poll/deploy job by its exact command `poll-and-deploy-backend.sh`. Record the complete command and original schedule. Do not edit or disable anything until the job is unambiguously identified and its schedule/command are recorded. Do not stop Scheduler, Queue, any Production Cron, or any unidentified job.
> - Once identified, pause/control only that Staging Poller as instructed, then manually dispatch the official Backend CI and cPanel release workflow from `develop`. Verify Source SHA, Package/Release SHA, manifest, Build Run ID, and package identity at `deploy/staging`; then run the two read-only Staging SQL preflight checks (both counts must be zero), obtain approval bound to the exact package SHA, restore the Poller, and perform runtime identity and QC.
> - PR #32 remains blocked; `main` reconciliation remains separate. Production and `deploy/production` remain **FROZEN / NO TOUCH**.
>
> ---


> ## Latest verified checkpoint — 2026-12-03 (PR #152 post-merge CI)
>
> - PR #152 (documentation-only) is merged. Its merge commit / post-merge Develop candidate is `923f5148abfe43f96f019102aac88442847bc395`.
> - Exact post-merge Push CI Run #`47102912630` completed **SUCCESS** on that exact SHA. Verified job `Format, analyse, migrate, test`; all steps passed, including frontend type-check/unit tests/build, backend quality gates, MySQL/InnoDB idempotency/replay and payment-reservation concurrency gates, and production frontend dependency audit.
> - This closes the CI verification gate for this SHA only. It does **not** establish a new Staging package, deployment, runtime identity, or behavioral QC.
> - Canonical branches remain exactly: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`. Frontend must remain in every branch inventory and governance record.
> - No cPanel Cron/Poller change, release workflow dispatch, new package publication, Staging SQL preflight, exact-package owner approval, deployment, migration, Runtime QC, real payment/SMS, or Production operation has occurred in this checkpoint.
> - Next gate: owner reviews and records the original schedule/command for **only** the Staging backend poll/deploy Cron in cPanel and temporarily controls that Cron if required. Do not stop Scheduler, Queue, or any Production Cron. Do not dispatch the release workflow before this gate is confirmed.
> - PR #32 remains blocked; `main` reconciliation remains separate. All five canonical branches still require Owner/Admin branch-protection configuration and verification. Production remains **FROZEN / NO TOUCH**.
>
> ---

> ## Current authoritative snapshot — 2026-12-03 (supersedes older status blocks below)
>
> Fresh GitHub verification after PR #151 merge:
>
> ### Five canonical branches
> | Branch | HEAD SHA | GitHub protection |
> |---|---|---|
> | `develop` | `2dc1dccb3a03f28abcf0ebeb1e9f85601a3bff9f` | `false` |
> | `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | `false` |
> | `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | `false` |
> | `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | `false` |
> | `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | `false` |
>
> These are the only five canonical long-lived branches. Keep Frontend in every branch inventory and governance policy.
>
> ### Exact CI evidence
> - Current Develop HEAD: `2dc1dccb3a03f28abcf0ebeb1e9f85601a3bff9f`.
> - Exact post-merge Push CI Run #`47100612176`: **SUCCESS** on that exact SHA.
> - PR #151 was documentation-only and merged; its exact PR-head CI Run #`47100178203` also succeeded.
> - CI PASS proves checks on this SHA only. It does not prove a new Staging package, deployment, runtime identity or behavioral QC.
>
> ### Current divergence
> - Develop vs Main: diverged, **603 ahead / 12 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**.
> - Develop vs deploy/staging: diverged, **728 ahead / 114 behind**, merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
> - Develop vs deploy/production: diverged, **728 ahead / 103 behind**, same merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
> - Never merge artifact branch history into Develop or push Develop directly to an artifact branch. Use the official artifact workflow.
>
> ### Staging package provenance
> - Current `deploy/staging` HEAD: `f5229d19c58882a444b51ea32b587bbda7f8af09`.
> - Its `release-manifest.json` identifies release/source `39b326690feca1e9cc8b03f81d476cf6f2890d34`, build Run #`46676382191`, built `2026-12-01T15:14:01Z`.
> - This is a historical package, not the current Develop candidate.
> - No new Staging workflow dispatch, package publication, poller change, DB preflight, owner approval for a new package, deployment, migration, Runtime QC, real payment/SMS or Production operation has occurred.
>
> ### Release workflow and mandatory order
> - `.github/workflows/backend-cpanel.yml` is manual (`workflow_dispatch`) and its job runs only when the selected ref is `develop`.
> - It builds/tests the Frontend SPA and Backend, creates the release manifest, then publishes an artifact commit to `deploy/staging`; this is not a history merge.
> - The cPanel Staging backend poll/deploy Cron can fetch the new branch and start deployment. The repository script runs the release-scoped environment validator, then `php artisan migrate --force`, and only afterwards switches application code/assets. Therefore do not dispatch until the owner has safely controlled the Staging backend poll/deploy Cron.
> - Owner must pause/control **only the Staging backend poll/deploy Cron** if required, recording its original schedule/command and restoration plan. Do not stop Scheduler, Queue, or any Production Cron.
> - After package publication, read the exact `deploy/staging` package HEAD and manifest. Do not substitute Develop source SHA for package SHA.
> - Run the two read-only SQL checks in `OWNER_ACCESS_GUIDE_FA.md` against Staging only. Both counts must equal zero. If either is nonzero, stop; no manual data edits.
> - Only after both results are zero, owner sets `OTRAGH_DB_PREFLIGHT_APPROVED=true` and `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact 40-character deploy/staging package SHA>` in the private Staging environment. Any new package SHA invalidates the approval. Never put secrets, raw DB output, or customer data in GitHub/Notion/chat.
> - Restore/enable the Staging backend poll/deploy Cron only after the exact-SHA approval is in place; then verify `release.json`, `/up`, `/api/v1/meta`, and exact runtime identity before running the QC matrix.
>
> ### Inventory and governance
> - GitHub currently lists **97 branch refs**: five canonical plus 92 non-canonical. No non-canonical branch was deleted.
> - Only open PR: #32 (Develop → Main), blocked. Its 12 Main-only commits require a separate inventory/reconciliation; no merge or force-push.
> - Open Issues: 32 including deferred #6; **31** remain in current scope when #6 is excluded. Issue #33 is the release authority; #39 is branch governance.
> - All five canonical branches currently report `protected=false`; Owner/Admin must configure and verify rulesets/required checks.
> - Production and `deploy/production` remain **FROZEN / NO TOUCH**.
>
> ### Handoff rule
> Every assistant must refresh GitHub state before acting, preserve historical snapshots, and keep the status report, release handoff, AI Context, QC runbook/matrix, Owner guide, Changelog and Notion continuity log aligned. Do not claim a gate passed without exact evidence.
>
> ---
>
> ## آخرین Snapshot معتبر — 2026-12-03 15:18 +03:30
>
> این Snapshot جایگزین مقادیر جاری قدیمی‌تر در ادامه سند است. هر دستیار باید پیش از اقدام، SHAها و وضعیت CI را دوباره از GitHub بخواند.
>
> ### پنج شاخه اصلی و وضعیت حفاظت
> | شاخه | HEAD | GitHub branch protection |
> |---|---|---|
> | `develop` | `4099ccaa205e41dd4b79883435d209e2096cfb97` | غیرفعال |
> | `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | غیرفعال |
> | `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | غیرفعال |
> | `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | غیرفعال |
> | `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | غیرفعال |
>
> این پنج شاخه تنها شاخه‌های Canonical و بلندمدت هستند؛ هیچ‌یک از پنج شاخه نباید از اسناد یا سیاست حفاظت حذف شود.
>
> ### Develop و CI
> - Develop candidate: `4099ccaa205e41dd4b79883435d209e2096cfb97`.
> - اجرای Push CI شماره `47095263239` روی همین SHA دقیقاً `SUCCESS` است.
> - گیت‌های ثبت‌شده در این Run شامل Secret Scan، Frontend type-check، 110 تست Frontend، Build، Backend quality، هر دو MySQL/InnoDB gate و Production npm audit هستند.
> - این نتیجه فقط CI همان SHA را ثابت می‌کند؛ Staging deployment، runtime identity و behavioral QC هنوز PASS نیستند.
>
> ### مقایسه شاخه‌ها
> - `develop` در برابر `main`: Diverged؛ 602 جلو / 12 عقب؛ merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 همچنان **BLOCKED — DO NOT MERGE** است.
> - `develop` در برابر `deploy/staging`: Diverged؛ 727 جلو / 114 عقب؛ merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
> - `develop` در برابر `deploy/production`: Diverged؛ 727 جلو / 103 عقب؛ merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
> - تاریخچه شاخه‌های Artifact را با Develop ادغام نکنید؛ انتشار Backend فقط از Workflow رسمی انجام می‌شود.
>
> ### وضعیت بسته Staging
> - `deploy/staging` HEAD: `f5229d19c58882a444b51ea32b587bbda7f8af09`.
> - فایل `release-manifest.json` در همین شاخه تأیید می‌کند: release/source `39b326690feca1e9cc8b03f81d476cf6f2890d34`، build run `46676382191`، زمان build `2026-12-01T15:14:01Z`.
> - بسته فعلی شامل Develop candidate `4099ccaa205e41dd4b79883435d209e2096cfb97` نیست و باید بسته جدید از مسیر رسمی ساخته شود.
> - Workflow `.github/workflows/backend-cpanel.yml` فقط `workflow_dispatch` دارد و فقط وقتی Ref برابر `develop` است کار می‌کند؛ سپس artifact را در `deploy/staging` منتشر می‌کند.
> - cPanel poller شاخه `deploy/staging` را fetch و fast-forward می‌کند و در صورت نیاز deploy را اجرا می‌کند؛ انتشار Branch می‌تواند عملاً deployment را آغاز کند.
>
> ### گیت‌های اجباری و وضعیت انجام
> - [ ] کنترل و در صورت نیاز توقف موقت Poller مربوط به deploy در cPanel، با حفظ زمان‌بندی و امکان فعال‌سازی مجدد.
> - [ ] اجرای Workflow رسمی از Ref برابر `develop` و ثبت دقیق source SHA، package/release SHA، manifest و Run ID.
> - [ ] اجرای دو Query فقط‌خواندنی Preflight روی دیتابیس Staging و تأیید صفر بودن هر دو شمارش؛ هیچ داده‌ای را دستی تغییر ندهید.
> - [ ] ثبت تأیید مالک برای همان SHA دقیق بسته در تنظیم خصوصی Staging؛ تأیید SHA دیگر معتبر نیست.
> - [ ] فعال‌سازی Poller فقط پس از تکمیل Preflight و تأیید دقیق SHA.
> - [ ] تأیید Runtime identity با release manifest و endpointهای Staging، سپس اجرای ماتریس QC و ثبت شواهد.
>
> در این Snapshot هیچ Workflow dispatch، بسته جدید، تغییر Poller، Preflight، deployment، migration، Runtime QC، پرداخت واقعی، SMS واقعی یا عملیات Production انجام نشده است.
>
> ### صف و محدودیت‌ها
> - تنها PR باز #32 است و ادغام آن ممنوع است تا 12 Commit منحصربه‌فرد Main بررسی و reconcile شوند.
> - 31 Issue باز (با احتساب Issue #6) وجود دارد؛ 30 مورد از Scope جاری باقی می‌ماند و #6 همچنان Deferred است. Issue #33 مرجع Staging و #39 مرجع Branch protection است.
> - 96 شاخه در GitHub دیده می‌شود: 5 شاخه Canonical و 91 شاخه غیراصلی برای ممیزی/پاک‌سازی. در این مرحله هیچ شاخه‌ای حذف نشده است.
> - Branch protection برای هر پنج شاخه غیرفعال گزارش شده؛ پیکربندی آن نیازمند Owner/Admin است و از طریق اتصال فعلی قابل اعمال نیست.
> - Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند.
>
> ### اقدام بعدی
> پس از تکمیل مستندات، از مالک فقط اطلاعات و اقدام‌های UI لازم برای کنترل Poller و سپس اجرای کنترل‌شده Workflow/Preflight/تأیید SHA درخواست شود. هیچ‌گاه از مالک Terminal/SSH یا افشای Secret درخواست نشود.
>
> ---
>
> # Current Agent Handoff — 2026-12-03
>
> **Read this block first on every new conversation.** Do not rely on the previous chat transcript for project state.
>
> - Repository: `telar-lab/otragh`; current `develop` HEAD: `a370bb1fa38a078367f86fb5c0ceee969ed9128c`.
> - PR #139 is merged at `63b332c7951352935e8dabce42a968812a022fc0`; its final CI passed in Run #47031543591.
> - PR #140 is open but non-mergeable/dirty; CI #47032844222 passed on its own stale/diverged head. Do not merge it directly.
> - PR #141 is the current documentation-only continuity PR, targeting develop; head SHA را در لحظه از GitHub بخوان؛ SHA خودارجاعی در این سند ثبت نمی‌شود; it changes 8 documentation files and has no backend-quality CI run because the workflow path filter excludes those paths. Review it before merge; do not claim CI PASS.
> - PR #32 remains BLOCKED — DO NOT MERGE. Develop/Main are 594 ahead / 11 behind; Develop/Staging 719 ahead / 114 behind; Develop/Production 719 ahead / 103 behind.
> - Current Staging branch package HEAD: `f5229d19c58882a444b51ea32b587bbda7f8af09`; recorded package source: `39b326690feca1e9cc8b03f81d476cf6f2890d34`. It does not contain PR #139.
> - No new Staging dispatch/build/preflight/deployment/Runtime QC occurred in this snapshot. Runtime evidence for older packages must not be reused.
> - The manual Staging workflow publishes to `deploy/staging`; cPanel poller may deploy automatically. Inspect the poller schedule and owner-controlled preflight gate before any dispatch. Exact package SHA approval is required before migration; deployment then runs `migrate --force`.
> - Branch protection was disabled in GitHub reads for develop/main/deploy/staging/deploy/production; Issue #39 needs owner/admin attention.
> - Production and `deploy/production` are FROZEN / NO TOUCH.
>
> ## Non-negotiable continuity and task-completion rules
> 1. No project knowledge, decision, TODO, prompt, or next step may exist only in a chat. GitHub is the source of truth for code/PR/Issue/CI; repository docs are the source of truth for architecture, decisions, operations and handoff.
> 2. At the end of every task, development, fix, TODO or prompt change, update all affected docs, changelog, status report and this AI context where relevant. Include exact SHA, tests/CI evidence, risks, remaining work and acceptance criteria.
> 3. On every new conversation, re-read live GitHub and repository docs before acting; never assume a previous conversation's state is current.
> 4. Keep feature work on short-lived branches targeting develop; require CI and review before merge. Do not merge directly into main or deployment branches.
> 5. CI PASS is not package PASS, deployment PASS, Runtime PASS or behavioral QC PASS.
> 6. Never run real payments, customer SMS, bulk SMS, destructive migrations, manual financial backfills or Production operations without explicit per-action authorization.
> 7. Production remains FROZEN / NO TOUCH. PR #32 remains BLOCKED — DO NOT MERGE until the 11 Main-only commits and branch strategy are reconciled.
> 8. Staging release must use the official artifact-based workflow, exact Source/Package SHA, owner-approved read-only preflight, poller timing control, exact-SHA approval, runtime identity checks and controlled QC.
>
> ---
>
# Project AI Context (راهنمای هوش مصنوعی و توسعه‌دهندگان)

این فایل به عنوان مرجع اصلی برای هوش مصنوعی (AI Code Agents) و توسعه‌دهندگان جدید طراحی شده است تا ساختار، پشته فناوری، معماری و اصول حاکم بر پروژه را به سرعت درک کنند.

---

## ۱. پشته فناوری (Tech Stack)

- **Frontend Core:** React 18+ (با Vite به عنوان ابزار ساخت)
- **Programming Language:** TypeScript (رعایت شدید انضباط تایپ‌ها)
- **Styling & UI:** Tailwind CSS (طراحی کاملاً سفارشی، بدون کتابخانه‌های سنگین کامپوننت خارجی نظیر Material UI یا Ant Design)
- **Animations:** Motion (وارد شده از کتابخانه `motion/react` برای ترانزیشن‌های روان و انیمیشن‌های باز شدن مودال‌ها)
- **Icons:** Lucide React (تمام آیکون‌ها بدون استثنا از این کتابخانه هستند)
- **Typography:** فونت‌های هماهنگ فارسی به همراه اعداد فارسی و فونت مونو اسپیس عددی برای فاکتورها.

---

## ۲. معماری برنامه و جریان داده (Architecture & State Flow)

- **ساختار پروژه:** یک اپلیکیشن Single-Page Application (SPA) بسیار غنی با دو نمای اصلی:
  - **PublicView (نمای مشتری):** منوی آنلاین سفارش‌گیری، حساب کاربری، سوابق فاکتورها، سبد خرید، کدهای تخفیف، سیستم پیش‌سفارش و پیگیری زنده سفارش.
  - **AdminDashboard (پنل مدیریت و صندوق‌داری):** پنل POS ثبت سفارش سریع، مدیریت منوی غذا، موجودی روزانه، پرونده الکترونیکی مشتریان (CRM)، پنل پیامک، گزارشات مالی، مدیریت پیش‌سفارش‌ها و گزارش انتهای روز صندوق‌دار.
- **معماری ذخیره‌سازی و جریان داده دوگانه (Dual Architecture: API + Resilient LocalStorage):**
  - ارتباط با بک‌اند از طریق لایه سرویس‌های مستقل در `/src/api/*` با پشتیبانی از CSRF، اعتبارسنجی توکن و مدیریت خطای استاندارد `ApiError`.
  - وضعیت کلی سیستم در صورت اتصال به سرور از API دریافت شده و همزمان با `localStorage` به عنوان پشتیبان آفلاین (Offline-first Fallback) همگام‌سازی می‌شود.
  - در صورت قطعی اینترنت یا در دسترس نبودن سرور، سیستم با پایداری کامل از طریق کش لوکال به فعالیت خود ادامه می‌دهد.
  - مکانیزم هیدراتاسیون هوشمند (Smart Hydration) برای سفارشات: در زمان ویرایش فاکتور یا پیش‌نمایش چاپ، اقلام سفارش به صورت چند لایه‌ای (آبجکت محلی ➔ استیت سراسری ➔ حافظه لوکال ➔ واکشی زنده از API) تجمیع و بارگذاری می‌شوند.

---

## ۳. نگاشت فایل‌های کلیدی (Core File Map)

```bash
/src
├── App.tsx                    # کامپوننت ریشه، مدیریت استیت‌های سراسری، روتینگ و سوئیچ بین نمای کاربر و ادمین
├── types.ts                   # تعاریف و اینترفیس‌های جامع TypeScript (شامل Order, Customer, MenuItem, StoreSettings)
├── index.css                  # فایل استایل اصلی حاوی تعاریف تم‌ها، متغیرهای Tailwind و استایل‌های چاپ فاکتور
├── main.tsx                   # نقطه ورود اصلی اپلیکیشن
├── utils.ts                   # ابزارهای کمکی (تبدیل تاریخ‌های شمسی به وقت ایران، محاسبات مالی، نرمال‌سازی کدها)
├── api/                       # لایه تعاملی REST API با سرور
│   ├── client.ts              # کلاینت مرکزی HTTP با پشتیبانی از توکن، CSRF و هندلینگ خطا
│   ├── adminOrders.ts         # مدیریت سفارشات ادمین، واکشی، تغییر وضعیت، ویرایش و حذف
│   ├── adminCustomers.ts      # مدیریت پایگاه مشتریان CRM ادمین
│   ├── adminOps.ts            # مدیریت منو، دسته‌بندی‌ها، موجودی روزانه و تنظیمات فروشگاه
│   ├── customer.ts            # پروفایل و آدرس‌های سمت کاربر
│   └── orders.ts              # ثبت سفارش و پیگیری سفارشات سمت کاربر
├── data/
│   └── initialData.ts         # منوی پیش‌فرض، داده‌های نمایشی مشتریان و تنظیمات اولیه
└── components/
    ├── PublicView.tsx         # سیستم سمت مشتری، سبد خرید، حساب کاربری و سیستم پیگیری زنده سفارش
    ├── AdminDashboard.tsx     # پنل صندوق‌داری POS، تعریف غذا، CRM مشتریان، ویرایش فاکتور و گزارش صندوق‌دار
    ├── AuthModal.tsx          # مودال ورود/عضویت هوشمند با پیامک OTP
    ├── ThermalInvoice.tsx     # کامپوننت تخصصی ساختار فاکتور حرارتی ۸۰ میلی‌متری
    ├── OrderStatusBadge.tsx   # بج نشان‌دهنده وضعیت رنگی سفارشات
    └── PersianBirthDatePicker.tsx # انتخابگر تقویم شمسی تاریخ تولد مشتری
```

---

## ۴. قوانین حیاتی توسعه (Rules of the Codebase)

1. **طراحی ریسپانسیو و کنترل شکستگی خطوط:** تمامی کامپوننت‌ها باید به طور کامل روی دسکتاپ، تبلت (iPad) و موبایل تست شوند. استفاده از کلاس‌های منعطف با ویژگی `whitespace-nowrap` و `truncate` همراه با عرض مناسب جهت جلوگیری از سرریز یا شکست نامتقارن متون در کارت‌ها.
2. **عدم استفاده از کتابخانه‌های موک یا ساختگی:** برای تعاملات خارجی (مانند چاپ یا کپی)، از کدهای استاندارد وب (نظیر `window.print` به همراه استایل‌های `@media print` یا کلاس `no-print`) استفاده کنید.
3. **فرمت یکپارچه تاریخ و زمان بر پایه افق رسمی ایران و ایزولاسیون BiDi:** تمامی تاریخ‌ها و ساعات باید با توابع `formatIranDateTimeParts` و `formatOrderDateTime` بر اساس منطقه زمانی `Asia/Tehran` و تقویم هجری شمسی نمایش داده شوند. همچنین تاریخ‌های تولد در مودال‌ها با `formatBirthDateDisplay` به فرمت خوانای جلالی (روز ماه سال) همراه با صفت صریح `dir="rtl"` تبدیل می‌شوند تا از باگ معکوس شدن روز و سال در موتورهای متن دوجهته جلوگیری شود.
4. **بارگذاری و هیدراتاسیون چندمرحله‌ای اقلام فاکتور:** قبل از باز کردن مودال ویرایش سفارش یا فاکتور حرارتی، از وجود لیست کامل اقلام (`items`) اطمینان حاصل کرده و در صورت نیاز از اندپوینت API یا حافظه لوکال بازخوانی کنید.
5. **استایل‌دهی یکپارچه:** از پالت رنگی گرم برند (نارنجی متمایل به قرمز برای غذاها و طعم‌ها، خاکستری تیره برای تایپوگرافی) استفاده کنید. هیچ استایل CSS مستقیم یا Inline مجاز نیست و همه باید از ابزارهای Tailwind پیاده‌سازی شوند.

---

## ۵. آخرین وضعیت وظیفه (Current Context / Active Task)

- آخرین تغییرات کاربردی ادغام‌شده در develop: PR #96 / Issue #23 (محدودیت نرخ OTP و تحویل رمزنگاری‌شدهٔ OTP ادمین از صف دیتابیس؛ CI #46490948382 سبز)، PR #100 / Issue #97 (اعتبارسنجی دلیل ویرایش فاکتور فارسی/انگلیسی و نگاشت خطاهای متمایز؛ CI #46495739371 سبز). این شواهد CI هستند و جای QC رفتاری Staging را نمی‌گیرند.
- وضعیت GitHub بازخوانی‌شده در 2026-12-01: baseline کد کاربردی develop = 483d2a5248e5c24de00f6d41e145433e781ed603؛ PR مستنداتی #106 پس از آن با commit 699d189c8e5f577324887f767606a5044c56730e در develop ادغام شد و فقط docs را تغییر داد. main = 35d9b0b19f2083ac5b1b1dbd19360c1db34c5001؛ deploy/staging = bd15bf2cc25448656458b057112fd8da852d8b36؛ deploy/production = 68ca2ec99a337a714b353e9ebd362bf2b5e5963c.
- بستهٔ Staging آماده: HEAD بسته bd15bf2cc25448656458b057112fd8da852d8b36، ساخته‌شده از source 879680b7b3038b572d2ea131486b32ca5673ade6 در run 46598548275 (success). این source دو commit از HEAD فعلی develop عقب‌تر است؛ مقایسهٔ Git نشان داد هر دو commit فقط مستندات را در چهار فایل docs تغییر داده‌اند و هیچ Application Code یا Migration تغییر نکرده است؛ بنابراین برای همگام‌سازی مستندات نیازی به بسته‌بندی مجدد Staging نیست.
- Runtime Staging طبق آخرین شاهد ثبت‌شده: release.json هنوز source 5a1b6cfa… / ref main / run 46598471714 را نشان می‌دهد. بستهٔ develop هنوز روی میزبان نصب نشده است؛ UI/QC روی نسخهٔ فعلی برای پذیرش تغییرات develop معتبر نیست.
- Production: deploy/production روی 68ca2ec99a337a714b353e9ebd362bf2b5e5963c و release.json ثبت‌شده روی source e35f414e… است. Production Freeze مطلق برقرار است.
- اصلاح حادثهٔ main: PR #103 و #101 ادغام شده‌اند؛ PR #104 نیز ادغام شده و Workflow نسخهٔ main دیگر push trigger ندارد و Job فقط روی refs/heads/develop مجاز است. حادثه و شواهد: docs/operations/INCIDENT_2026-12-01_MAIN_PUSH_PUBLISHED_STAGING_FA.md.
- PRهای باز: #32 (ادغام main مسدود و خارج از مسیر انتشار)، #98 (Snapshot مستنداتی superseded)، #99 (خاموش‌کردن Flagهای پرداخت در Staging؛ Draft و ناسازگار با سیاست QC فعلی). طبق دستور مالک، همه قابلیت‌های develop از جمله پرداخت باید روی Staging تست شوند؛ بنابراین Flagهای پرداخت در Staging باید فعال بمانند و PR #99 نباید ادغام شود.
- Preflight: دو Query read-only راهنمای مالک باید روی دیتابیس Staging اجرا و هر دو count صفر شوند؛ سپس مالک تأیید OTRAGH_DB_PREFLIGHT_APPROVED=true را با SHA دقیق بسته bd15bf2c… در فایل خصوصی Staging ثبت کند. Validator مقدار تأیید را با SHA همان Release تطبیق می‌دهد؛ این مجوز برای SHA متفاوت معتبر نیست. QUEUE_CONNECTION=database و CACHE_STORE=database نیز الزام deploy هستند. Agent به .env و دیتابیس خصوصی دسترسی ندارد.
- گام بعدی واحد: تکمیل Preflight مالک برای بستهٔ دقیق bd15bf2c… و سپس تأیید release.json/Health روی Staging؛ پس از نصب، QC رفتاری مرحله‌ای طبق Issueها و Runbook. هیچ Workflow/تغییر/Promotion روی Production مجاز نیست.

## ۶. مرجع جاری پرداخت و انتشار Staging

تمام Agentها و توسعه‌دهندگان، پیش از هر تغییر یا اقدام در حوزه پرداخت/انتشار بک‌اند، باید docs/payments/STAGING_RELEASE_HANDOFF.md و docs/operations/OWNER_ACCESS_GUIDE_FA.md را مطالعه کنند. PR #64 و Q1–Q6 صرفاً تاریخچه‌اند؛ گیت فعلی شامل دو Query فقط‌خواندنی سازگاری پرداخت و تأیید مالک مقید به SHA دقیق بستهٔ deploy/staging است. مقدارهای سرور، DB و .env را حدس نزنید. وضعیت Staging و Production را فقط با شواهد محیطی/Release manifest اعلام کنید؛ CI سبز به معنی Staging verified نیست.

---

## ۷) نقطه ورود الزامی برای همه دستیارها و تحویل مرحله‌ای

پیش از هر کار، سند [docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md](operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md) و سپس آخرین بخش «وضعیت جاری و گام بعدی» در Notion با عنوان **Otragh — Execution Control & Continuity Log** را بخوانید. این پروتکل برای تمام Agentها الزام‌آور است و روند مطالعه، Refresh شواهد GitHub، Test-first، مستندسازی docs، کامنت Issue/PR، ثبت Notion و گزارش قابل‌کپی برای دستیار بعدی را مشخص می‌کند.

**هشدار اعتبار محتوا:** بخش‌های قدیمی‌تر همین فایل ممکن است Snapshot تاریخی باشند و بعضی توصیف‌های معماری/قابلیت‌ها با کد فعلی همگام نباشند. هیچ توصیف فنی را بدون تطبیق با کد، OpenAPI، تست‌ها و اسناد تخصصی جاری حقیقت قطعی فرض نکنید. اگر مغایرتی یافتید، در همان مرحله این فایل را با شواهد به‌روز کنید و تاریخ/Commit مبنا را درج کنید.

در پایان هر Prompt/مرحله، گزارش Handoff باید در Notion ثبت شود و شامل Branch/SHA، Issue/PR، فایل‌های تغییرکرده، تست و CI واقعی، وضعیت Staging (یا عدم تأیید)، docs به‌روزشده، محدودیت‌ها، بلاکرها و دقیقاً یک گام بعدی به‌همراه Prompt آماده برای دستیار بعدی باشد.


---

## ۸) مدل عملیاتی و راهبرد محصول (2026-11-29)

سند مرجع سیاست کسب‌وکار، دامنه محصول، مدل استقرار، نقش‌ها، سیاست مالی، AI و Release در [docs/operations/PRODUCT_OPERATING_MODEL_FA.md](operations/PRODUCT_OPERATING_MODEL_FA.md) است. Otragh یک محصول عمودی برای کسب‌وکارهای غذا/رستوران است؛ معماری فعلی Modular Monolith + Laravel API + React/TypeScript SPA حفظ می‌شود و مدل استقرار تجاری فعلی Single-tenant per deployment است. Multi-tenant SaaS، Microservices و بازنویسی فناوری تا زمان اثبات نیاز در اولویت نیستند.

ADR-019 در 2026-12-02 برای Snappfood POS با تصمیم مالک superseded شده است: سفارش Snappfood با نشانگر منبع، روش online و Provider=Snappfood در زمان پرداخت مشتری Paid است. جریان عمومی Card-to-Card invoice link مستقل است و رسید آن تا تأیید مجاز اپراتور pending_review می‌ماند.

PRD و ROADMAP قدیمی در بخش‌هایی Snapshot تاریخی‌اند؛ شرح آن‌ها را بدون تطبیق با کد، تست، OpenAPI و مستندات جاری، حقیقت قطعی فرض نکنید.


## مرجع جاری Release و QC — 2026-12-02

- ماتریس Issueها و وضعیت پذیرش: [STAGING_QC_ISSUE_MATRIX.md](release/STAGING_QC_ISSUE_MATRIX.md)
- گیت انتشار و وضعیت SHAهای جاری: [Issue #33](https://github.com/telar-lab/otragh/issues/33)
- Runbook رفتارهای Staging: [STAGING_QC_RUNBOOK_FA.md](operations/STAGING_QC_RUNBOOK_FA.md)
- Handoff انتشار و Preflight: [STAGING_RELEASE_HANDOFF.md](payments/STAGING_RELEASE_HANDOFF.md)
- ADR-019 برای Snappfood POS با تصمیم مالک 2026-12-02 superseded شده است؛ مرجع جاری در ADR و Payment System ثبت شده.
- Production remains FROZEN / NO TOUCH. هر اقدام Release باید به SHA دقیق و مجوز مالک مقید باشد.


## 2026-12-02 — Snappfood payment implementation correction

Owner-confirmed target: Admin POS Snappfood flag + `payment_method=online` + Payment provider `Snappfood` + Paid at order registration. The platform's later merchant payout is not a per-invoice reconciliation event.

Code audit found the previous implementation still forced Snappfood POS orders to `card_to_card` and wrote `manual_settled`. Issue #31 is reopened; correction is in progress on branch `fix/snappfood-online-provider-payment`, based on Develop `0dc325f4667f216baafd54f49d9c7e502149ab84`. The current Staging package source `39b326690feca1e9cc8b03f81d476cf6f2890d34` does not include the fix. Never claim the target behavior is live on Staging until exact-SHA release and QC prove it.

Preserve ordinary POS Cash/Card Reader, Zibal server-side Verify, and public Card-to-Card invoice-link `pending_review`. Do not backfill or manually reconcile legacy Snappfood Card-to-Card records. No Staging dispatch or Production action is included; Production remains FROZEN / NO TOUCH.


---

## وضعیت اجرایی جاری — 2026-12-03 (مرجع مقدم بر Snapshotهای قبلی)

پیش از هر اقدام توسعه یا Release، گزارش [DEVELOPMENT_STATUS_2026-12-03_FA.md](operations/DEVELOPMENT_STATUS_2026-12-03_FA.md) را بخوانید. این گزارش مرجع وضعیت جاری PR #139، SHA، CI، Issueها و ترتیب کار است.

- PR #139 هنوز باز و Merge نشده است؛ Branch: `fix/snappfood-online-provider-payment`.
- آخرین SHA هنگام ثبت این بخش: `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8`.
- اجرای قبلی روی SHA `813394d...` بعد از موفقیت Type-check، 110 تست Frontend، Build و Pint در PHPStan به علت شرط زائد `|| $sourceChanged` شکست خورد. این شرط در SHA جاری حذف شده؛ نتیجه CI روی SHA جاری باید مستقلاً بررسی شود.
- اجرای کامل بعدی روی SHA `aaded9aa...` (Run #47030135798): Type-check، 110 تست Frontend، Build، Pint و PHPStan موفق؛ 345 تست Backend موفق و یک fixture قدیمی `InvoiceSmsTest` با `card_to_card` شکست خورد. Fixture در Commit `f778e28...` به Online اصلاح شده؛ CI نهایی روی HEAD پس از اصلاح باید کامل PASS شود.
- CI نهایی روی SHA `52c4bd621755d61de7c637cfc59cf441d4430b8b` (Run #47030871993) کاملاً PASS شد: Frontend 110 tests؛ Backend 346 tests / 2122 assertions؛ Pint/PHPStan، Type-check/Build و MySQL/InnoDB idempotency (4/22) و payment concurrency (1/9) همگی PASS. PR #139 هنوز open/unmerged است؛ Staging QC و انتشار همچنان انجام نشده‌اند.
- CI قبلی دو گیت MySQL/InnoDB را اجرا نکرد؛ تا موفقیت آن‌ها، PR آماده Merge نیست.
- قرارداد مالک برای Snappfood: source marker + `payment_method=online` + Provider=`Snappfood` + Paid در زمان ثبت سفارش. واریز دوره‌ای پلتفرم تسویه پذیرنده است، نه پرداخت دوم مشتری.
- Legacy Snappfood `card_to_card` نباید backfill یا دستی reconcile شود.
- Staging package source ثبت‌شده `39b326690feca1e9cc8b03f81d476cf6f2890d34` این اصلاح را ندارد؛ هیچ QC مربوط به Snappfood تا انتشار و شناسایی SHA دقیق مجاز نیست.
- Issue #138 برای حفظ مسیر QR `/255` در Develop باز است؛ `/256` نباید بازگردد. PR #32 به Main همچنان مسدود است.
- Production: **FROZEN / NO TOUCH**. هیچ dispatch، deployment، migration، پرداخت واقعی یا ارسال Bulk SMS انجام نشده است.

نتیجه CI، Merge، بسته‌بندی Staging، انتشار و Runtime QC را جداگانه ثبت کنید. CI سبز به‌تنهایی مجوز Release نیست.

## Current verified repository state — 2026-12-03

- PR #139 (Snappfood POS payment classification) merged into develop at 63b332c7951352935e8dabce42a968812a022fc0; final PR head 3d27313447e66a4c6341d957efbd9f763d5c7f38 passed CI Run #47031543591.
- CI evidence: 110 frontend tests; 346 backend tests / 2,122 assertions; Pint 387 files; PHPStan; frontend type-check/build; MySQL/InnoDB idempotency 4 tests / 22 assertions; payment reservation concurrency 1 test / 9 assertions.
- New Snappfood POS orders: immutable order-time source flag, payment_method=online, provider Snappfood, exactly one Paid payment record at customer order time. No per-invoice bank confirmation; no historical legacy Card-to-Card conversion/backfill.
- Current recorded Staging package source remains 39b326690feca1e9cc8b03f81d476cf6f2890d34; it does not contain PR #139. No new Staging deployment or Runtime QC has occurred.
- GitHub comparison at this snapshot: Develop vs deploy/staging = 705 ahead / 114 behind (diverged); Develop vs main = 580 ahead / 11 behind (diverged). PR #32 remains blocked; Issue #138 tracks only the approved /255 QR landing page port (never restore /256).
- Next priority: read-only Staging release-integrity audit, exact-SHA package/preflight/owner-approval sequence, then controlled Staging QC. Do not directly push to deploy/staging or merge Develop to Main as a shortcut.
- Production and deploy/production remain FROZEN / NO TOUCH. No real payment, bulk SMS, production DB/migration, secrets, or cPanel changes without separate explicit owner authorization.


## مرجع رسمی پنج شاخه اصلی و نهایی Otragh

از این پس ساختار شاخه‌های اصلی پروژه دقیقاً شامل **پنج شاخه** زیر است؛ هر پنج شاخه باید در همه گزارش‌های وضعیت، Handoffها، Release checklistها و مستندات معماری/عملیاتی ذکر شوند. حذف یا نادیده‌گرفتن شاخه Frontend از گزارش‌ها مجاز نیست:

| شاخه اصلی | دامنه و مسئولیت |
|---|---|
| `develop` | شاخه یکپارچه‌سازی و توسعه اصلی؛ مبنای توسعه بک‌اند و تغییرات یکپارچه، با CI و بازبینی PR. |
| `main` | شاخه اصلی کد/مرجع ادغام نهایی؛ ادغام فقط پس از ممیزی کامل Divergence و تأیید مالک. |
| `deploy/frontend` | شاخه انتشار Frontend؛ باید مستقل از مسیر انتشار Backend ردیابی، CI، بسته‌بندی و Runtime/QC خودش را داشته باشد. |
| `deploy/staging` | شاخه بسته/انتشار Backend Staging؛ فقط از مسیر رسمی artifact-based و با Source SHA و Package SHA دقیق، Preflight، تأیید مالک و QC کنترل‌شده. |
| `deploy/production` | شاخه انتشار Backend Production؛ همواره FROZEN / NO TOUCH تا مجوز صریح و گیت مستقل Production. |

**قواعد گزارش‌دهی و انتشار:**
- در هر پایش، هر پنج HEAD و SHA کامل، آخرین Commit، CI دقیق همان SHA، اختلاف با شاخه‌های مرتبط، PRها و وضعیت Runtime مربوطه جداگانه بررسی و ثبت شوند. اگر شاخه‌ای قابل‌خواندن یا CI آن قابل‌تأیید نبود، «نامشخص/بررسی‌نشده» درج شود؛ مقدار حدسی ممنوع است.
- Frontend یک مسیر انتشار مستقل و الزامی است؛ موفقیت CI یا QC بک‌اند، وضعیت Frontend را اثبات نمی‌کند و برعکس. هیچ‌یک از دو مسیر را با دیگری یکی نگیرید.
- پیش از هر Release نهایی Staging، هر دو مسیر Frontend و Backend باید با Source SHA/Artifact یا Package SHA مشخص، Preflightهای مربوط، تأیید مالک و تست‌های Runtime/QC متناسب بررسی شوند. وابستگی‌ها و سازگاری نسخه‌های Frontend/API باید ثبت شوند.
- پس از تکمیل Staging و PASS مستند و تأیید مالک، آماده‌سازی Production صرفاً به‌عنوان مرحله‌ای جداگانه انجام می‌شود؛ انتشار واقعی Production بدون مجوز صریح جدید ممنوع است.
- PR #32 تا پایان ممیزی Divergence و حل تمام commitهای اختصاصی Main همچنان **BLOCKED — DO NOT MERGE** است. هیچ Merge مستقیم بین شاخه‌های Diverged انجام نشود.

این جدول تعریف ساختاری پنج شاخه اصلی است، نه ادعای سلامت یا آمادگی انتشار آن‌ها. SHA و وضعیت هر شاخه باید در هر اجرای پایش از GitHub دوباره خوانده شود.


### تفکیک مسیرهای واقعی CI و انتشار پنج شاخه — بازبینی 2026-12-03

- **Frontend:** `main` → `.github/workflows/frontend-cpanel.yml` (روی push به main یا اجرای دستی) → build/test/package → fast-forward انتشار Artifact به `deploy/frontend`. آخرین HEAD خوانده‌شده `deploy/frontend`: `bf0df69ced065935a4b543178c9c3fbc9203d709`. پیام همان Commit منبع `bd49d08f684c8b85ccf8e7e1bf730adad09098b9` را ذکر می‌کند. در این پایش برای SHA منبع، Workflow Run یا Check سبز قابل بازیابی نشد؛ بنابراین CI Frontend را PASS اعلام نکنید. Compare بین `main` و `deploy/frontend` پاسخ «No common ancestor» داد؛ این شاخه را به‌عنوان شاخه Artifact انتشار در نظر بگیرید و Merge تاریخچه‌ای با main انجام ندهید.
- **Backend Staging:** `develop` → `.github/workflows/backend-cpanel.yml` با `workflow_dispatch` فقط روی ref `develop` → بسته‌سازی Backend و انتشار Artifact به `deploy/staging`. اجرای آن بدون بررسی Cron/poller، Preflight، Source SHA و Package SHA دقیق، و تأیید مالک ممنوع است.
- **Production:** `deploy/staging` → `.github/workflows/promote-production.yml` با `workflow_dispatch` و ورودی اجباری SHA کامل ۴۰ کاراکتری از Commit بسته‌بندی‌شده روی `deploy/staging` → fast-forward به `deploy/production`. این مسیر فقط پس از PASS کامل Staging QC و مجوز صریح و جداگانه مالک قابل استفاده است؛ تا آن زمان Production FROZEN / NO TOUCH باقی می‌ماند.

در نتیجه، «پنج شاخه اصلی» شامل سه شاخه کد/یکپارچه‌سازی (`develop` و `main`) و سه شاخه انتشار (`deploy/frontend`، `deploy/staging`، `deploy/production`) است؛ این در واقع **دو شاخه کد + سه شاخه انتشار = پنج شاخه**. Frontend و Backend مسیرهای build، CI، artifact و QC مستقل دارند؛ موفقیت یکی جایگزین دیگری نیست.


## Current integration checkpoint — 2026-12-03 10:44 UTC

This section supersedes earlier snapshots in this file where they conflict. It records GitHub state after the owner-approved merge of PRs #141, #142 and #143. It does not authorize deployment.

### Develop integration and exact-SHA CI

- Current `develop` HEAD: `b87f802e38b3e810347175eda225c35c4cb26826`.
- PR #141 (five-branch continuity/release documentation) merged at `885af86279bf81088e3911a35bc877864679a26f`.
- PR #142 (approved QR `/255` page/assets, release package inclusion and package smoke test; explicitly rejects retired `/256`) merged at `81770d0025c41f6608e1a3ee3b9f58e732e0d105`. Exact PR-head CI Run #47082780636 passed.
- PR #143 (non-deploying quality gate on relevant pushes to Develop) merged at `b87f802e38b3e810347175eda225c35c4cb26826`. Exact PR-head CI Run #47084345828 passed.
- The resulting Develop push triggered Run #47088578652 on exact HEAD `b87f802e38b3e810347175eda225c35c4cb26826`; final conclusion **SUCCESS**. Secret scan, PHP/Node setup, dependency installs, frontend type-check, 110 frontend tests, frontend production build, backend quality gates, MySQL/InnoDB idempotency/replay and payment-reservation concurrency gates all passed.
- PR #140 (stale documentation branch) was closed without merge as superseded. PR #32 remains the only open PR and is **BLOCKED — DO NOT MERGE** pending separate Main divergence reconciliation.

### Five canonical branch HEADs

| Branch | HEAD SHA | Current role/status |
|---|---|---|
| `develop` | `b87f802e38b3e810347175eda225c35c4cb26826` | Integrated code baseline; exact-SHA CI PASS |
| `main` | `694403f866bbee0032293e263c086481c1d423c3` | Main integration target; Frontend release CI currently fails audit |
| `deploy/frontend` | `bf0df69ced065935a4b543178c9c3fbc9203d709` | Historical Frontend artifact; not current Main |
| `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | Historical Backend Staging artifact; source `39b326690feca1e9cc8b03f81d476cf6f2890d34` |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | Historical Production artifact; **FROZEN / NO TOUCH** |

### Divergence and release evidence

- Develop vs Main: diverged; Develop is 597 commits ahead and Main is 11 commits ahead; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains blocked. Do not merge or force-update Main.
- Develop vs deploy/staging: diverged; Develop is 722 commits ahead and deploy/staging is 114 commits ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Do not merge histories or push directly; use the approved artifact workflow only.
- Develop vs deploy/production: diverged; Develop is 722 commits ahead and deploy/production is 103 commits ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Production remains frozen.
- Main vs deploy/frontend has no common ancestor; treat deploy/frontend as an artifact branch, never history-merge it with Main.
- Staging manifest/run #46676382191 identifies historical source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain the current Develop integrations.
- Production manifest/run #44538795233 identifies historical source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; this is provenance only, not authorization.
- Current Main Frontend Run #46857761521 failed `npm audit --omit=dev` with 4 high and 1 critical findings; no newer Frontend artifact was published. Issue #144 tracks remediation.

### Remaining issue acceptance

The open issue inventory contains 32 issues including deferred #6. Excluding #6, 31 issues remain open; the code-vs-runtime split is:

- **Primarily Staging/runtime acceptance after implementation/CI:** #20–#23, #26–#31, #36–#37, #41–#43, #49–#51, #56, #79, #82–#83, #97, #109, #111, #114–#115, and #138. These are not to be reimplemented without a newly demonstrated code defect. Verify them on the exact new Staging runtime and close only with recorded evidence.
- **Release authority / full QC:** #33. It remains open until exact package provenance, read-only preflight, owner approval, deployment, runtime identity and the acceptance matrix are complete.
- **Repository governance:** #39. All five canonical branches currently report `protected=false`; an authorized repository owner/admin must configure and verify rulesets/required checks. CI PASS alone does not enforce protection.
- **Frontend release blocker:** #144. Resolve the 4 high / 1 critical production dependency findings, rerun Frontend CI on exact Main candidate and publish only through its separate approved pipeline.
- **Deferred:** #6 is excluded from this release by owner decision; no campaign/bulk SMS work or sending is part of this release.

### Non-core branch inventory

At this checkpoint GitHub lists 85 branch refs beyond the five canonical branches: 51 are heads of merged PRs (cleanup candidates), 32 are associated with closed-but-unmerged PRs (each needs supersession/unique-commit review), and 2 have no PR association (`fix/issue-109-checkout-validation-rebased-2026-12-01`, `review/zibal-core-f6d35e2`). The closed #140 branch is included among closed/unmerged refs. No non-core branch has been deleted in this checkpoint. Preserve all five canonical branches. Do not delete the 32 closed-unmerged or 2 unassociated refs until their unique work and references are audited.

### Release safety

No Staging workflow dispatch, package publication, cPanel poller deployment, read-only DB preflight, Runtime QC, migration, real payment, real SMS or Production operation occurred. The owner-provided cPanel inventory records an automatic Backend poller for `deploy/staging`; publication can trigger deployment. Prior approval for a different package SHA is not reusable. Build a new package from the exact current Develop SHA, verify manifests and package SHA, complete read-only preflight, and obtain owner approval bound to that exact package before any publication that can reach Staging. Production and `deploy/production` remain **FROZEN / NO TOUCH**.


## Current integration checkpoint — 2026-12-03 11:09 UTC

This checkpoint supersedes earlier dated snapshots above where they conflict. It records GitHub state after PR #147 merged and the post-merge Develop quality run completed. It does not authorize Staging or Production deployment.

### Five canonical branch HEADs

| Branch | HEAD SHA | Verified state |
|---|---|---|
| `develop` | `e03ee05f1a07203ec04409bc493a942cbefbb619` | Current Backend integration baseline; exact push CI Run #47092679795 SUCCESS |
| `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | Frontend dependency security fix merged; Frontend release run #47091869113 SUCCESS |
| `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | New Frontend artifact; manifest source `66e4bf1152ea36b46746a607532ce29e835c5ddd`, run #47091869113 |
| `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | Historical Backend Staging artifact; source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; does not include current Develop candidate |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | Historical Production artifact; source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; **FROZEN / NO TOUCH** |

All five canonical branches were checked and report `protected=false`. Issue #39 remains open for an authorized repository owner/admin to configure and verify rulesets and required checks. No protection settings were changed.

### Exact-SHA CI and dependency security

- PR #141 merged to Develop: five-branch continuity/release documentation.
- PR #142 merged to Develop: approved QR `/255` page/assets, release package inclusion and package smoke test; exact PR-head Run #47082780636 PASS. Retired `/256` remains excluded.
- PR #143 merged to Develop: non-deploying push-to-Develop quality gate; exact PR-head Run #47084345828 PASS.
- PR #145 merged to Develop: current release-readiness/issue matrix documentation snapshot.
- PR #146 merged to Main: production dependency remediation. Main Frontend Run #47091869113 SUCCESS on exact source SHA `66e4bf1152ea36b46746a607532ce29e835c5ddd`; type-check, build, cPanel packaging tests, production npm audit, package and publish all passed. Issue #144 is CLOSED.
- PR #147 merged to Develop: `ws@8.23.1` and production npm audit gate. Exact PR-head Run #47092170241 PASS; post-merge Develop push Run #47092679795 also **SUCCESS** on exact HEAD `e03ee05f1a07203ec04409bc493a942cbefbb619`. This includes frontend type-check/tests/build, backend quality, both MySQL/InnoDB gates and production npm audit.
- Main's patched production dependencies: `proxy-addr@2.0.8`, `body-parser@1.20.9`, `source-map-js@1.3.0`, `vite@6.4.6`, `ws@8.23.1`. Develop's outstanding `ws` advisory is now patched to `8.23.1`.

### PR and divergence status

- PR #32 is the only open PR: `develop` → `main`; **BLOCKED — DO NOT MERGE**. Current comparison: Develop 599 commits ahead, Main 12 commits ahead; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. The 12 Main-only commits require dedicated reconciliation. Backend Staging can be prepared from Develop independently of PR #32.
- PR #140 is closed without merge as a stale documentation branch, superseded by PRs #141 and #145.
- Develop vs `deploy/staging`: Develop 724 commits ahead; Staging artifact branch 114 ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Develop vs `deploy/production`: Develop 724 commits ahead; Production artifact branch 103 ahead; same merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Main vs `deploy/frontend`: no common ancestor. Treat Frontend branch as artifact-only; never history-merge it with Main.

### Remaining open issue inventory

There are 31 open issues in total; excluding deferred Issue #6, **30 issues remain**:

- **Staging/runtime acceptance after implementation and CI:** #20–#23, #26–#31, #36–#37, #41–#43, #49–#51, #56, #79, #82–#83, #97, #109, #111, #114–#115, #138. These require evidence from the exact Staging runtime and must not be closed based on CI alone.
- **Release gate:** #33 remains open until the exact Backend package/manifest, poller control, read-only preflight, owner approval, runtime identity and complete QC matrix are satisfied.
- **Repository governance:** #39 remains open; all five canonical branches are currently unprotected.
- **Frontend security:** #144 is closed after the Main Frontend artifact release. It does not imply cPanel runtime deployment.
- **Deferred:** #6 remains excluded by owner decision; no bulk/campaign SMS work is in this release.

### Non-core branch cleanup inventory

GitHub currently lists 88 refs beyond the five canonical branches:
- 54 heads belong to merged PRs and are cleanup candidates after retention/reference checks. Merged PR numbers: #40, #44, #46, #64, #77, #78, #80, #81, #84–#96, #100–#107, #110, #112, #117–#127, #129, #134–#137, #139, #141–#143, #145–#147.
- 32 refs belong to closed-but-unmerged PRs and require unique-work/supersession review before deletion: #45, #47, #48, #52, #54, #55, #57, #59–#63, #65–#76, #98, #99, #108, #113, #116, #131, #133, #140.
- 2 orphan refs have no PR: `fix/issue-109-checkout-validation-rebased-2026-12-01` and `review/zibal-core-f6d35e2`.
- No non-core branch was deleted in this checkpoint. Preserve all five canonical branches. Do not delete the 32 closed-unmerged or 2 orphan refs until their work and references are audited.

### Staging release boundary

No Backend Staging workflow dispatch, package publication, cPanel poller action, read-only database preflight, Runtime QC, migration, real payment, real SMS or Production operation occurred. The owner-provided cPanel inventory records an automatic Backend poller for `deploy/staging`; publication can trigger deployment. Prior approval for a different package SHA is not reusable.

Next release candidate must be built from exact Develop SHA `e03ee05f1a07203ec04409bc493a942cbefbb619`. Verify its source/package identity in the generated manifests, confirm/temporarily control the poller, run the approved read-only preflight, and obtain owner approval bound to the exact package SHA before any publication. Then deploy to Staging, verify runtime identity and execute the full Issue #33 QC matrix. Production and `deploy/production` remain **FROZEN / NO TOUCH** until Staging PASS and a separate explicit Production approval.


## Final exact Develop source checkpoint — 2026-12-03 11:18 UTC

This correction supersedes the earlier Develop HEAD in the 11:09 UTC checkpoint above. PR #149 has now merged and the post-merge exact-SHA workflow completed successfully.

- Current `develop` HEAD and verified Backend Staging source candidate: `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`.
- Exact push CI Run #47094059125: **SUCCESS** on that exact SHA. Secret scan, frontend type-check, 110 frontend tests, frontend build, backend quality, both MySQL/InnoDB gates and production npm audit all passed.
- PR #149 merged at `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`; `docs/**` now triggers the same non-deploying quality gate so future documentation changes are checked on exact SHAs.
- Main remains `66e4bf1152ea36b46746a607532ce29e835c5ddd`; Frontend artifact remains `970bd6b177375ca8bc548126e2073ac0c69e7460`, source-bound to Main and Run #47091869113.
- Staging remains historical at `f5229d19c58882a444b51ea32b587bbda7f8af09`, source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain this candidate.
- Production remains historical at `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`, source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; **FROZEN / NO TOUCH**.
- Open issues: 31 total including deferred #6; 30 remain when #6 is excluded. Open PR: #32 only, still BLOCKED — DO NOT MERGE. Issue #144 is closed; #33 and #39 remain open.
- Non-core branch inventory at this checkpoint: 90 refs (56 heads of merged PRs, 32 heads of closed-unmerged PRs, 2 orphan refs). No non-core ref has been deleted.

No Backend Staging workflow dispatch, artifact publication, cPanel poller operation, read-only preflight, runtime QC, migration, real payment/SMS or Production operation occurred. Before Staging publication, verify the package manifest and package SHA for source `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`, control the automatic cPanel poller, run the approved read-only preflight, and obtain owner approval bound to the exact package SHA. Then execute Issue #33's Staging runtime identity and QC matrix. Production remains FROZEN / NO TOUCH.


## 2026-12-06 — Admin session reliability investigation (active; not resolved)

Cross-agent handoff and detailed test evidence: [ADMIN_SESSION_RELIABILITY_HANDOFF.md](operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md).

- PR #193 bounded `/me` confirmation and PR #194 SPA recovery E2E are merged to `develop`; neither proves the original intermittent Firefox failure is fixed.
- PR #196 is the active live-origin investigation. Latest known head: `b10f8405284731b12cd758a1d1899a0646bdaef4`.
- Earlier real-origin run #47635116339 passed 17 Chromium login/logout cycles, then at cycle 18 saw `/api/v1/me` return 200 and the Admin dashboard render after a preceding logout roundtrip returned 401. This indicates possible post-logout reauthentication; the root cause is not yet confirmed.
- The UI's `adminLogin` defaults `remember=true`. The current investigation adds a backend regression test for persistent recaller invalidation and a real-origin check for late remember-cookie resurrection after logout. Exact-head runs #47636494389 (Backend quality) and #47636494453 (live-origin E2E) must be checked before further conclusions.
- Investigate SessionGuard logout/token rotation, `RefreshAdminRememberCookie`, concurrent authenticated API responses, cookie response ordering, and the same web-guard identity used by Sanctum. Treat any race as a hypothesis until reproduced and fixed by regression tests.
- Login rate limits are intentional security controls; respect `Retry-After`, never disable or weaken them.
- No Production or `deploy/production` changes. Staging publication/deployment remains subject to existing owner-controlled cPanel/poller/preflight/approval procedures. CI is not runtime acceptance.
- All agents must continue ordinary implementation/test/CI iterations without asking the owner for repeated “continue” confirmations. Do not request F12/HAR/cookies/tokens. Update the handoff, this context, AGENTS.md, GitHub issue/PR notes, and Notion continuity log as evidence changes.


## 2026-12-06 later checkpoint — session concurrency fix implemented; CI green

- Active PR #196: https://github.com/telar-lab/otragh/pull/196
- Latest exact code head: `4eb8e5d3c7abede32eee8a35e89155fdfe9602ed`.
- Real-origin evidence: an authenticated `/api/v1/admin/orders` response arrived after logout and reissued session + remember cookies; separate runs sometimes saw a later `/api/v1/me` 200 after an immediate 401. This supports a same-session concurrent response/write race.
- Fix: `AppServiceProvider` marks Admin/auth/CSRF routes with Laravel route-level session blocking (`block(30,30)`); `session.block_store` defaults to database using the existing `cache_locks` table.
- Test environment uses the array lock store for SQLite tests; the MySQL group explicitly tests the database lock store. The backend-quality workflow includes both the MySQL Admin session persistence and cache-lock tests.
- Exact-head Backend quality run #47638114442 passed: frontend type-check/unit/build, backend quality, feature tests, MySQL idempotency, payment concurrency, Admin session persistence, MySQL session lock acquisition, and dependency audit.
- Live-origin workflow #47638114435 passed syntax validation and correctly skipped the actual Staging job on PR. The live acceptance job is manual-only after approved Staging deployment, because the PR backend code is not yet deployed to Staging.
- No deployment occurred. Production remains FROZEN / NO TOUCH. Do not claim final runtime resolution until post-deployment Chromium and Firefox live-origin tests pass.
- Full cross-agent handoff: [ADMIN_SESSION_RELIABILITY_HANDOFF.md](operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md).


## 2026-12-06 — post-merge status

- PR #196 merged to `develop` at `bd2a84174ffdfba777d94234275f8999a88b0e72`.
- Post-merge Backend quality CI #47638649788: SUCCESS, including MySQL session persistence and database cache-lock tests.
- Post-merge live-origin workflow #47638649871: syntax validation SUCCESS; deployed-Staging acceptance skipped because it is manual-only after approved Staging deployment.
- The Admin session concurrency fix is merged and CI-verified. It is not yet runtime-verified on the new Staging backend. No Staging deployment occurred; Production remains FROZEN / NO TOUCH.
- Cross-agent handoff and full history: [ADMIN_SESSION_RELIABILITY_HANDOFF.md](operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md).


## Release execution checkpoint — 2026-12-07 19:50 UTC

### Current repository and CI state
- User explicitly clarified on 2026-12-07: Production may be deployed only after final Staging testing and QC, and only after a separate, explicit instruction from the user. No earlier request is authorization to deploy Production. Production remains FROZEN / NO TOUCH.
- Develop at latest verified checkpoint: `b5ff7dc208e99c29c63ac8ff354c016964d6e560` (Backend quality run #47905011196 SUCCESS).
- Original mixed-scope PR #218 is superseded for the code change and must not be merged. Clean code-only PR #220 is OPEN at head `3096d1df56058a333fc5019be3cdffd089850b65`; its exact-head CI result is pending. PR #219 contains the release-gate documentation updates.
- The previous mixed-scope PR #218 had a corrected exact-head Backend quality run #47904699811 SUCCESS, but it included stale/overlapping documentation changes and was not merged. The same four code/test files were isolated into clean PR #220; its exact-head CI must pass before merge. The old failure #47903421334 applies only to its earlier head.
- Current Staging artifact branch: `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e`; manifest source `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21`; build run `47888102570`. It does not contain PR #218 or subsequent Develop changes.
- Production artifact branch remains `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` (published source recorded in commit message: `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`). No Production branch, cPanel configuration, database, or runtime action has been performed.

### Staging release gates still required
- The official `.github/workflows/backend-cpanel.yml` is manual and only runs when dispatched from `develop`. It builds/tests, packages and fast-forwards `deploy/staging`; it is not safe to publish before exact-head CI is green.
- Per the existing owner access guide, the cPanel owner must control only the known Staging backend poll/deploy Cron (row 1) before dispatch, preserving its original command and schedule; do not touch Scheduler, Queue, or Production Cron.
- After packaging, verify both manifests, exact source SHA, package SHA and build run. Then run the two approved read-only Staging payment consistency queries and require both counts to be zero. Owner must bind private Staging shared `.env` approval to the exact new 40-character package SHA. Restore the Staging poller to its original schedule.
- Verify the live active release marker, cache-busting `/release.json`, `/up`, `/api/v1/meta`, Cache-Control behavior and exact served SPA assets. The connected web reader cannot access the Staging endpoints; do not claim independent live verification.
- Full product QC is not complete: latest authoritative matrix records desktop/laptop QA PENDING; payment charge/callback/server verification/settlement/reconciliation NOT TESTED; one unreproduced session anomaly. The matrix also keeps issue-specific behavior open pending exact-release acceptance. Do not equate prior mobile smoke or Admin auth E2E with full product acceptance.
- Use sandbox/mock payment only. No real charge, refund, settlement, bulk SMS or customer messaging. Any real transactional SMS needs separate explicit approval for each test.

### Production promotion gates
- `.github/workflows/promote-production.yml` is manual and requires the exact 40-character `deploy/staging` package SHA. `ops/ci/promote-backend-production.sh` rejects a SHA not reachable from `deploy/staging`, a missing manifest, or a non-fast-forward promotion.
- Production deployment is NOT authorized by the current instruction. Even after Staging QC passes, do not promote or deploy Production until the user gives a separate, explicit go-ahead for Production.
- After promotion, the Production cPanel deploy process is separate and uses `ops/cpanel/production-deploy.env` (private owner-managed configuration). Verify Production release identity and health, smoke-test only approved non-destructive flows, and monitor. Do not copy Staging secrets or edit Production Cron without identifying the exact deployment gate and preserving the original configuration.

### Current disposition
**BLOCKED — NOT READY TO DEPLOY STAGING OR PRODUCTION.** First obtain green exact-head Backend quality CI for PR #218, merge only after that result, verify post-merge Develop CI, then complete owner-controlled Staging package/preflight/approval/runtime/QC. Production follows only after complete Staging acceptance and exact-SHA promotion.


## Owner-reported stabilization program — 2026-12-14

Owner requested a focused bug-fix/stabilization cycle. Current open work is tracked in GitHub Issues #97, #83, #27, #29, #158 and new Issues #269–#275. Key requirements: independent multi-instance workspace tabs (especially POS drafts), invoice editability with reason/audit and safe paid-invoice adjustments, customer debt/receipt ledger, customer-account access to active payment links without relying on SMS, historical online/no-ledger reconciliation, stable customer identity in sales history, both-axis table scrolling, POS item-card overflow fixes, and performance profiling of invoice creation/modal transitions.

### Confirmed source findings
- Existing admin tab model uses a unique tab type; duplicate POS instances are not supported. POS draft persistence currently uses a single admin-scoped draft key.
- Paid invoice edit is blocked by both UI and backend; the Snappfood source checkbox was hard-disabled and Request validation rejected source changes. The owner now authorizes per-invoice manual source correction with reason/audit; it must not change payment_method or Payment ledger.
- OrderService previously recomputed subtotal/total even for metadata-only edits. PR #274 changes this to recalculate totals only for financial edits and adds regression tests.
- CustomerFinancialSummary classifies legacy POS cash/pos without Payment rows as unknown, but historical POS online/no-ledger records can be counted as outstanding. Issue #270 must reconcile with evidence; no guessed cutoff/backfill.
- CustomerPaymentHistory currently fetches payment status/attempt history but does not expose a stored active payment-link URL to the customer account. Issue #83 tracks authenticated, owner-scoped link access.
- Sales history table wrapper has horizontal overflow only, no bounded vertical scroll; customer code is looked up from a separate customers array instead of a stable nested order identity snapshot.
- Dashboard all-time date range is server-side; payment breakdown remains ledger-only. All-time top-items query returns all groups. Performance profiling must measure full-history fetch, query/response payload, React render and modal lifecycle; do not assume root cause.

### Current engineering state
- PR #274: Draft, branch fix/97-invoice-editability-audit-corrections; manual source correction path is being changed with Payment ledger immutability preserved. It is not merged and not Staging-tested.
- Latest GitHub Actions job for PR #274 failed before runner allocation (runner_id=0, no steps recorded). This is not a test failure result; no quality gate can be considered passed until a real runner executes the workflow.
- PR #274 temporarily carries the exact Composer lockfile content from security PR #255 so the quality gate can be evaluated against the patched dependency set. Do not merge #274 before #255 is merged and exact-head CI is green; after #255 merges, recheck diff and remove any redundant lockfile delta if present.
- No Staging dispatch/runtime QC, real payment, SMS, DB write, cPanel/Cron/env change or Production deployment is authorized by this triage. Production remains FROZEN / NO TOUCH.


### Cross-repository CI runner blocker — 2026-12-14
The same runner_id=0 / steps=[] failure is also observed on central engineering-system PR #28, so it is not isolated to Otragh. GitHub Status reports Actions operational at the time checked; the exact cause remains unresolved and account-level included compute/budget or runner provisioning must be verified. No test suite result is available until a runner executes the workflow.

### Backlog disposition and full triage report — 2026-12-14
- Historical Issue #39 (branch protection) closed as not planned under the current GitHub Free plan; branch protection remains disabled and the governance exception remains documented. This is not a claim of enforcement.
- Historical Issue #56 (customer Zibal/card-to-card choice) closed as not planned for the current release because card-to-card is deferred; the existing implementation remains outside this stabilization scope.
- Detailed mapping, confirmed findings, risk boundaries and release gates: docs/reports/2026-12-14-owner-bug-stabilization-triage.md.


## Current Admin/Finance execution snapshot — 2026-12-30
- Canonical live execution report: `docs/admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md`. This is the current snapshot; older dated sections below/above remain historical evidence and must not override it.
- Active code PR #387 is OPEN / DRAFT. Latest assessed implementation head before documentation-only follow-ups: `c535f3496aaa35c5c513252e52edd26c247f2ca3`; its 22-step Backend quality run #52617793703 passed. The report file and subsequent docs commits advance the PR head; always verify CI against the newest exact SHA before merge.
- PR #383 is merged; #353 is closed without merge; #380 remains an older documentation PR and is not the current source of truth.
- Overall tracked remediation estimate: 47.5% implementation across 12 issues; evidence-backed acceptance about 40%. Per-issue and per-PR estimates and all outstanding acceptance criteria are in the canonical report.
- Production is frozen. No real SMS/payment/refund, Production data mutation, or deployment is allowed for this audit. Staging-authenticated browser E2E and physical-device gesture tests remain outstanding.


## Latest correction — 2026-12-30
- This addendum supersedes earlier same-day percentage snapshots: overall implementation is now **46.7%** across 12 tracked workstreams; evidence-backed acceptance remains about **40%**.
- #374 is **50%** after the demo-mode unknown-gender reset and regression test. #378 is **45%** after discovering missing API/DB round-trip for delivery type, packaging and address/schedule; reorder now fails closed when fulfillment metadata is unknown.
- Latest exact assessed code SHA `55a5a98ed47c758ff57dc488d2c596e69890d978`: Backend quality run #52630745161 PASS 22/22. SPA harness syntax run #52630745195 PASS; authenticated Staging Chromium/Firefox E2E SKIPPED.
- Canonical current report: `docs/admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md`. Documentation-only follow-up advances PR head; always recheck CI on latest exact SHA.


## 2026-12-30 — Otragh Admin/Finance continuation checkpoint

PR #387 (`fix/admin-panel-audit-consolidated-2026-12-29`) exact head `f1339d6f45b1eeeb56abb3175310b91ccd864373` was verified after the prior report synchronization:
- Backend quality run #52631769767: SUCCESS, all 22 quality steps passed.
- Staging Admin SPA run #52631769811: workflow SUCCESS; harness syntax PASS; authenticated Chromium/Firefox Staging E2E SKIPPED (no Staging credentials in pull_request context). Do not describe this as authenticated browser acceptance.
- PR #387 remains OPEN/DRAFT/unmerged. Sprint 0 remains unaccepted. No Staging/Production deployment; Production FROZEN / NO TOUCH.

Continuation priority is #378 fulfillment contract/persistence round-trip (address, delivery date/slot, order type, packaging, fee and notes), then #269 independent POS-draft behavioral E2E, then #270/#367 financial reconciliation. Keep payment/receipt/refund history out of reorder drafts. Any new commit requires exact-head CI.


## 2026-12-30 — Latest Otragh execution continuity

- PR #390 merged to develop at `56df3725c2e0861827957762fe5a83abfbf3e722` after exact-head Backend quality run #52701856853 passed. POS delivery/packaging snapshots and packaging fee in server total are now in develop.
- #378 remains open: API-level create/persistence coverage is being added in PR #392; reorder E2E and authoritative packaging-price configuration are still unaccepted.
- #381 post-merge E2E run #52701275588 failed because the test checked document.scrollingElement while the actual page-level scroll owner is Admin <main>. PR #391 fixes the target and reacquires the table geometry after resetting the shell.
- PR #391 exact head `c55e97204614f9880340dadb7c75ceef8723d677` passed Backend quality #52702478930 and merged at `7130b5e5b2d614f029ccfee3985e2ded5072e37e`. PR #392 exact-head Backend quality #52702346037 passed and merged at `f52fa382a795be1d660368be27b91dacf8ef796f`. Post-merge trusted Develop Backend quality #52702880867 is in progress. Staging Admin SPA E2E #52702880862 failed only at Firefox desktop horizontal mouse-drag; Chromium desktop/mobile table checks and Chromium authenticated Admin login/dashboard/reload passed, and Firefox workspace tabs passed. PR #395 changes the Firefox desktop interaction to native horizontal wheel while preserving Chromium drag and mobile touch drag. PR-context authenticated Staging E2E was skipped; this is not acceptance.
- No Staging release/deployment. Production remains frozen and untouched. Canonical Sprint & Regression report: `docs/admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md`.


## Latest Otragh execution handoff — 2026-12-30 12:58 UTC

- Develop after PR #426: `bc04a2ab2b7854f470821b93025ae81e6b4fc7ea`. PR #426 exact head `d7e2ecf14e943f3e0a3ea546cfe93138679d3fe5`, Backend Quality #52754223743 SUCCESS; merge SHA equals the Develop head above.
- ADR-020 is the accepted financial-core design baseline for #364 after review. This is architecture acceptance only: no accounting ledger, refund/adjustment service, register attribution, RBAC or multi-business runtime implementation is claimed.
- PR #429 updates ADR-020 status and the canonical Sprint Plan/Regression report. Exact head before this handoff refresh: `894f3fda12ad6a236ce3b28cc80cb0305be77dac`; the follow-up commit adds this AI_CONTEXT/Changelog continuity. Exact-head CI must run on the final updated head.
- PR #427 / #372 proposes ADR-021 RBAC. Head `57a017b8ed79f222d141f6a3ad49d58b50f38253`; Backend Quality #52754379761 was in progress. This is design only and requires a complete role-permission matrix before #372 can be accepted or runtime work can start.
- Canonical Sprint 1 sequence: #364 accepted design → #372 RBAC design and endpoint matrix → #360 adjustment-backed invoice editing → #376 refund/void/credit separation → #363 partial/reversal reconciliation → #367 report regression revalidation → #373/#362 register/Z-report/accounting reports → #368 customer statement.
- Sprint 0 release gates #378/#192/#33 remain open. Staging `public/release.json` and `release-manifest.json` identify source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2`, build run `52346956274`; current Develop is 55 commits ahead of that source at `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`. No Staging dispatch or deployment occurred.
- No real payment/refund, SMS/campaign send, historical backfill or Production mutation. Production and `deploy/production` remain FROZEN / NO TOUCH.


## Latest Sprint 1 / Browser E2E handoff — 2026-12-30 13:06 UTC

- Develop HEAD: `e6e3ea24218c0327a2d764c375ed10fbb351da05`.
- ADR-020 accepted baseline merged via PR #429 at `7e04f35497dfb43a92bfa8c14b244b27763582de`; exact-head Backend Quality #52754853853 SUCCESS.
- ADR-021 RBAC design merged via PR #427 at `e6e3ea24218c0327a2d764c375ed10fbb351da05`; exact-head Backend Quality #52755654216 SUCCESS. The merged design contains role-permission matrix and full current Admin API route/controller mapping. It is not runtime RBAC.
- #372 runtime implementation remains open: canonical permission registry, membership/role/permission schema, audited grants, service-level default-deny, route enforcement and direct API allow/deny tests.
- PR #430 / #192 latest observed head `63a41cda84422520235d5bbf7316a082f78a51bb`; local browser E2E #52755864037 and Backend Quality #52755863994 IN_PROGRESS; Staging harness #52755863974 PASS; runner policy #52755864172 PASS. Earlier local run failed because the test identifier did not match the supported Admin login trigger; later commits corrected the synthetic login identifier. Check exact-head results before merge.
- PR #431 / #428 finance UX validation protocol is in progress on head `cfbd65971a7b89fda5b3ceea0d117504f2bc91cb`; CI #52755799325 IN_PROGRESS. No human participant research has been conducted.
- Staging manifest remains on source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2`, build #52346956274; no deployment or runtime QC.
- Next dependency order: complete #192 → implement #372 RBAC → #360 adjustment ledger → #376 refund/void/credit → #363 partial/reversal reconciliation → #367 report regression revalidation → #373/#362 register/Z-report → #368 statement.
- Production remains FROZEN / NO TOUCH. No real payment/refund, SMS/campaign send, historical backfill or Production mutation.


## Correction — 2026-12-30 13:09 UTC

- PR #431 / #428 finance UX protocol merged at `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`; exact-head Backend Quality #52755799325 PASS. No human participant sessions/findings have been completed; #428 remains open.
- PR #430 / #192 latest observed head `5f8a490e81b3cb50ad905d3784101d4800f28059`; local E2E #52756541129 and Backend Quality #52756541208 IN_PROGRESS; Staging harness #52756541157 and runner policy #52756541149 PASS. Previous head #52755864037 failed with HTTP 500 on Admin login; new commits added local API exception diagnostics. Current result remains pending.
- PR #433 / #372 permission catalog tranche latest head `a13dc74c87ba18a946090bbb8bb051ac46e61a32`; Backend Quality #52756672581 IN_PROGRESS. Typed permission/role enums and unit-tested default matrix are added; no membership persistence or route enforcement yet.
- PR #432 docs handoff exact head `64b6782e0ffd52b9e70e367c003bd4dede536336`; Backend Quality #52756240059 PASS. Current follow-up corrects the #431 merge and latest #430/#433 state.


---

## Otragh continuity handoff — 2026-12-30 16:42 Asia/Tehran

- Current Develop HEAD: `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`.
- ADR-020 financial domain design and ADR-021 RBAC design are accepted/merged baselines; neither means runtime finance/RBAC is complete.
- PR #430 / #192: head `a843f314dd94de708b24daf5805dd3d3de4f8e26`; local isolated Admin SPA Browser E2E #52757102387 and Backend Quality #52757102411 are in progress. Staging auth harness #52757102393 and hosted-runner policy #52757102377 passed. At this checkpoint Playwright installation is still in progress; no browser E2E pass claim.
- PR #433 / #372: head `26f70207d3e5966e335e0557bd01b041952b776e`; Backend Quality #52757571836 in progress. Adds typed permission/role catalog, additive membership/role/permission tables and explicit membership resolution. No existing Admin role mapping, grants, route enforcement or UI capability manifest is complete yet.
- RBAC review fix: `BusinessMembership::hasPermission()` now denies a non-null `suspended_at` even if status remains active. Feature tests assert the User and Membership permission resolvers agree. Exact-head CI pending.
- Canonical order: finish #192 Browser E2E foundation → finish #372 RBAC route/service enforcement and direct API tests → #360 → #376 → #363 → #367 revalidation → #373/#362 → #368. Then Sprint 2 #366/#374 and #358/#359; Sprint 3 #370/#369; Sprint 4 #371; Sprint 5 #352/#192/#33 acceptance.
- PR #432 is the docs-only continuity update. Refresh its exact-head CI after this snapshot.
- Staging release manifest remains source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2`, build #52346956274; no staging dispatch/deploy/QC. Production and `deploy/production` remain FROZEN / NO TOUCH.


## Snapshot اجرایی جدید — 2026-12-30 13:20 UTC

**این Snapshot بر تمام وضعیت‌های تاریخی پایین‌تر تقدم دارد.**

- PR #433 / Issue #372: اولین فاز اجرایی RBAC در شاخه `feat/372-rbac-permission-catalog` است. پس از شکست exact-head run #52757571836، تنها blocker مشاهده‌شده Pint بود: import order در `User.php` و import کامل‌شده در `RbacRegistryTest.php`. اصلاح style انجام شد؛ head فعلی `4aa92ad55d5e18fd9125929f3d3eb7306c4a13bc` و run جدید #52758007400 در صف است. هنوز PASS/merge نیست.
- دامنه PR #433 محدود به typed permission/role registry، role matrix، schema additive، seeder idempotent و resolver صریح membership است. هیچ legacy Admin خودکار Owner نمی‌شود؛ route middleware، user assignment، role grants عملیاتی، UI capability manifest و route-by-route enforcement هنوز انجام نشده‌اند. #372 باز می‌ماند.
- PR #430 / Issue #192: شاخه `test/192-local-admin-spa-e2e-foundation` روی head `410dbda756d5ab6a75fa41e380074ee0e050018e` است. run #52758029598 (Local Admin SPA Browser E2E) و #52758029991 (Backend Quality) روی همین SHA در حال اجرا هستند؛ PR-safe Staging auth syntax run #52758029651 و hosted-runner policy #52758029635 موفق‌اند. این دو موفقیت، PASS مرورگر محلی نیستند.
- اجرای قبلی Local E2E روی SHAهای قدیمی به‌علت concurrency supersede/cancel شد؛ هیچ شکست تستی از آن runهای لغوشده استنتاج نشود.
- PR #432 مستندات Sprint/RBAC handoff در head `0abd9c7bf685919ab45e21ce7003541d6d71c2c8` بوده و CI #52757704885 در حال اجراست؛ پس از ثبت Snapshot جدید، exact-head CI تازه لازم است.
- Sprint 0 هنوز پذیرفته نشده است. #378 همچنان به Staging version gate وابسته است؛ #270 implementation merged اما reconciliation/acceptance باز است؛ #192 coverage foundation در حال ساخت است؛ #33 release/QC بعد از تکمیل Sprint 0 و گیت exact-SHA باقی می‌ماند.
- ترتیب Sprint 1 بدون تغییر: #364 → #372 → #360 → #376 → #363 → #367 → #373/#362 → #368. PR #433 فقط فاز اول #372 است و پایان Issue محسوب نمی‌شود.
- هیچ Staging dispatch/deployment، Production mutation، real payment/refund یا SMS واقعی انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.


## رگرسیون جدید و اصلاح در حال بررسی — 2026-12-30 13:22 UTC

- PR #430 Local Admin SPA Browser E2E run **#52758029598 — FAILURE** روی SHA `410dbda756d5ab6a75fa41e380074ee0e050018e`. Chromium workspace isolation، draft restore/cleanup، logout cleanup، desktop/mobile table scrolling PASS شدند؛ Reorder بعد از reload شکست خورد. API source snapshot شامل delivery type، packaging، address و option snapshot بود، اما UI draft این مقادیر را پس از navigation به اولین POS tab از دست داد. Firefox نیز سناریوی بعدی را timeout کرد.
- ریشه از روی ترتیب اجرا در `AdminDashboard.tsx` مشخص شد: اولین POS hydration effect بعد از اجرای handleAdminReorder می‌توانست draft خالی تب مقصد را روی state جدید reorder اعمال کند.
- PR #436 برای #378 ایجاد شد: `fix/378-preserve-reorder-on-first-pos-hydration`, head `ec42a3974d8cdae91664e267b77ed08f527aa9d9`; exact-head Backend Quality run **#52758751968** در حال اجراست. تغییر، hydration اولیه را قبل از navigation تمام‌شده علامت می‌زند و draft persistence را فعال می‌کند، سپس state جدید Reorder را اعمال می‌کند. تست‌ها تضعیف نشده‌اند.
- #378 همچنان OPEN / NOT ACCEPTED است. پس از PR #436 CI/merge، PR #430 باید با Develop head جدید دوباره اجرا شود تا Chromium و Firefox Reorder را PASS کنند.
- PR #433/#372: head فعلی `134ee154a3c63759825fddb6e81f1f713157ba6d`; exact-head run #52758462625 در حال اجراست. اجرای قبلی #52758244298 روی SHA قدیمی‌تر است و نباید به‌عنوان نتیجه head فعلی استفاده شود.
- PR #430 Backend Quality run #52758029991 و Local Browser run #52758029598 روی head #430 هستند؛ Backend quality به گیت‌های MySQL/InnoDB رسیده است، اما E2E شکست ثبت‌شده دارد.
- PR #432 docs branch head `8775f3d5d03c992c38bf14a07e28d3be61fb0a1b`; run #52758279196 در حال اجراست.
- هیچ Staging deployment یا Production operation انجام نشده است. Production FROZEN / NO TOUCH.


## اصلاح MySQL در RBAC و وضعیت Runهای جدید — 2026-12-30 13:24 UTC

- Run #52758462625 روی PR #433 head `134ee154a3c63759825fddb6e81f1f713157ba6d`، بعد از 482 تست / 3,198 assertion موفق، در MySQL idempotency gate به علت نام شاخص بیش از حد طولانی در pivot `business_membership_roles` شکست خورد.
- Migration اصلاح شد و نام constraint به `bm_role_unique` تغییر یافت؛ commit `5818f92003427cf7b887f16e5c74948807a35ded`. Exact-head run #52758943987 برای همین SHA در حال اجراست؛ تا نتیجه نهایی ادغام نشود.
- PR #436 / #378: branch head اکنون `11741684a097cc7f1623982c1c50875fb105c2e3`; run #52758900340 در حال اجراست. این head supersedes commit اولیه `ec42a397...`; نتیجه فقط روی head جاری معتبر است.
- PR #430 / #192: head `b826334ed777a5fe088a2e92f2e90243481f015e`; Local E2E #52758762942 و Backend Quality #52758762919 در حال اجرا هستند. Run قبلی #52758029598 شکست Reorder را بازتولید کرد و ریشه‌یابی/اصلاح آن در #436 ثبت شده است.
- PR #432: docs head `d480c208021438b4f4d48af95a8614880cb134a5`; Backend Quality #52758869125 در حال اجراست.
- هیچ Staging/Production release یا mutation انجام نشده؛ Production FROZEN / NO TOUCH.


## Refresh دقیق شاخه‌ها — 2026-12-30 13:25 UTC

- PR #433 current head: `f0225aa7c8727ce645ef11dfc816c74134dafb36`; exact-head Backend Quality run **#52759128722** در حال اجراست. Migration index correction `bm_role_unique` در history شاخه وجود دارد؛ run #52758943987 روی SHA قبل‌تر superseded شده و run #52759091167 نیز cancelled است.
- PR #436 current head: `11741684a097cc7f1623982c1c50875fb105c2e3`; exact-head Backend Quality **#52758900340** در حال اجراست. علاوه بر fix hydration، test فایل `src/adminReorder.test.ts` ترتیب mark-hydrated → workspace-ready → navigation را بررسی می‌کند. E2E browser proof همچنان باید در #430 انجام شود.
- PR #430 current head: `18820028916fb1da770067e5686cf9048cbe3969`; Local Browser E2E **#52759080660** در صف/در حال اجرا و Backend Quality **#52759080595** در حال اجراست. Staging-auth syntax #52759080588 و hosted-runner policy #52759080754 موفق‌اند.
- PR #432 current head: `814adeb0fe6b5d9a630263d928d70764f7c434bd`; exact-head Backend Quality **#52759093691** در حال اجراست.
- نتیجه هیچ‌یک از Runهای in-progress هنوز PASS محسوب نمی‌شود. Sprint 0 و Issueهای #378/#192 همچنان OPEN/NOT ACCEPTED؛ Production FROZEN / NO TOUCH.


## Snapshot وضعیت Issues و PRها — 2026-12-30 13:27 UTC

- #270 اکنون در GitHub **CLOSED / completed** است (PR #420 merged). Snapshotهای قدیمی که آن را OPEN نشان می‌دهند superseded هستند.
- #382 همچنان **OPEN / reopened** است؛ PR #424 merged و Backend Quality exact-head #52750169505 و post-merge Develop #52752546813 هر دو PASS هستند. شکاف کد fingerprint رفع شده؛ فقط mock/Staging end-to-end retry acceptance باقی است. هیچ UI idempotency جدیدی لازم نیست.
- #378 همچنان OPEN؛ PR #436 current head `ccf02e5c0e1d059d480526bbd57b800dfe2fb4d1`, Backend Quality #52759346843 in progress. PR #430 قبلاً race را با E2E بازتولید کرده؛ merge و rerun روی Develop جدید الزامی است.
- #372 / PR #433 current head `f92733c922c027db9c207e3e57c3c9f7f17d7f22`; exact-head Backend Quality #52759461170 in progress. Index نام‌گذاری کوتاه و Pint operator spacing اصلاح شده؛ runهای قدیمی #52758462625/#52759128722 superseded هستند.
- #192 / PR #430 current head `18820028916fb1da770067e5686cf9048cbe3969`; Local Browser E2E #52759080660 و Backend Quality #52759080595 در حال اجرا. Run #52758029598 یک Reorder regression واقعی را نشان داد؛ follow-up #436 در جریان است. #192 همچنان فقط با پوشش کامل invoice/customer/catalog/checkout/payment-link/SMS و release transition پذیرفته می‌شود.
- #432 docs PR current head `8ac9b4abbbbdce87cc302463d0b2322b60f2e9ca`; exact-head CI #52759244895 in progress.
- Sprint 0 هنوز NOT ACCEPTED؛ #33 release/QC هنوز باز است. هیچ Staging deployment انجام نشده؛ Production FROZEN / NO TOUCH.


## Firefox first-POS navigation diagnostic — 2026-12-30 13:29 UTC

- PR #430 run #52759080660 completed FAILURE. Chromium: workspace tabs, draft restore/cleanup, Reorder (including option/address/delivery/packaging/unpaid draft), desktop/mobile scrolling and logout cleanup all PASS. The previous #378 hydration race is no longer reproduced in Chromium on this head.
- Firefox failed at the first sidebar activation of POS: tab registry contained Dashboard + POS, but active tab/path remained Dashboard at `/admin`. This is a separate navigation/state activation regression from the Reorder hydration race.
- Diagnostic-only update committed to PR #430 branch: `a96b24eff2cce362a08b0e3219bb01c449f10157`. It traces same-origin `history.pushState`, `replaceState`, `approutechange` and `popstate`, plus sanitized sidebar button state when first POS navigation fails. No assertions were relaxed and no PII/session data is logged.
- A new exact-head PR #430 run must execute on the diagnostic commit; only its trace can distinguish missed click, missing route event or subsequent state reset. Do not patch navigation speculatively.
- PR #436 current head remains `ccf02e5c0e1d059d480526bbd57b800dfe2fb4d1`; Backend Quality #52759346843 running.
- PR #433 current head `f92733c922c027db9c207e3e57c3c9f7f17d7f22`; Backend Quality #52759461170 running.
- #270 is CLOSED; #382 remains OPEN for Staging retry acceptance; #378 and #192 remain OPEN. No Staging deploy. Production FROZEN / NO TOUCH.


## Merge and post-merge status — 2026-12-30 13:36 UTC

- PR #436 merged to Develop at `fd49e3b3b4b0e1d318aae6a394449c223b2b4cb6`; exact-head Backend Quality #52759346843 SUCCESS. The older post-merge run #52760170924 was cancelled by subsequent merges.
- PR #433 merged to Develop at `64586dff238a6d85a1fbaf483e89d86282f66a00`; exact-head Backend Quality #52759857831 SUCCESS. This is only RBAC Phase 1 registry/schema/default matrix/explicit membership. Issue #372 stays OPEN for scoped read permissions, separation-of-duties, assignment/audit lifecycle, and route-by-route enforcement. No Admin route has been switched to the new permission checks.
- PR #437 merged to Develop at `952f94541d044543b8c54fad35abf727e648d259`; exact-head Backend Quality #52760094575 SUCCESS. It moves SPA route subscription to `useLayoutEffect` to avoid missing early `approutechange` events. Post-merge Develop Backend Quality #52760753228 is running.
- PR #430 current head `553caf0c2a2f272792337418b116d2bd401716ec`; Local Browser E2E #52760949454 and Backend Quality #52760949436 are running. This branch carries the merged route/hydration fixes for validation. No exact-head browser conclusion yet.
- PR #432 docs branch head `3d03dd318461e540f4c4f35e2ccb7031fb1ec6cd`; exact-head Backend Quality #52760021777 SUCCESS. It is ready for final review/merge, but a further snapshot update will require a fresh exact-head CI.
- #270 CLOSED; #382 OPEN for mock/Staging retry acceptance; #378 OPEN pending full cross-browser Reorder proof; #192 OPEN pending wider critical workflow coverage; #33 OPEN release/QC gate.
- No Staging deployment. Production FROZEN / NO TOUCH.

---

## Authoritative continuation checkpoint — 2026-12-30 16:55 Asia/Tehran

### Develop baseline and merged fixes
- Develop HEAD: `952f94541d044543b8c54fad35abf727e648d259`.
- PR #436 / #378 merged at `fd49e3b3b4b0e1d318aae6a394449c223b2b4cb6`: first-POS hydration race fix, per-tab persistence enablement and stale restore guard cleanup. Exact-head Backend Quality #52759346843 passed. Post-merge quality was subsequently superseded by later Develop runs; latest relevant post-merge run #52760753228 is in progress.
- PR #433 / #372 Phase 1 merged at `64586dff238a6d85a1fbaf483e89d86282f66a00`: typed role/permission catalog, role matrix and explicit business membership persistence. Exact-head Backend Quality #52759857831 passed. No route enforcement or existing-user role assignment is included.
- PR #437 / #269 merged at `952f94541d044543b8c54fad35abf727e648d259`: useAppRoute listener registration moved to useLayoutEffect after Firefox E2E screenshot showed first workspace navigation could lose the approutechange event. Exact-head Backend Quality #52760094575 passed. #269 was reopened because browser acceptance exposed the regression; it remains open pending E2E.

### Active PRs and exact evidence
- **#438 / #372 Phase 2 middleware foundation:** branch `feat/372-business-permission-middleware`, head `81cfc6e392e03b86497c2dccf0b1f6aa0f106c82`. Backend Quality #52760705810 has passed frontend typecheck/unit/build, backend quality, MySQL idempotency, receipt concurrency and payment reservation gates; MySQL-backed session persistence is in progress at this checkpoint. The middleware requires an explicit route-bound business or X-Business-Id context and fails closed. It is intentionally not applied to existing Admin routes yet: controlled Owner bootstrap and frontend business-context selection must precede rollout.
- **#430 / #192 Local Browser E2E foundation:** latest branch head `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; latest Local Admin SPA Browser E2E run #52761040475 is pending. The branch now includes merged Develop Reorder and route-listener fixes, and the POS locator uses the actual complete accessible name. Earlier run #52759978584 failed before navigation because the locator searched for an exact incomplete accessible name; that was a harness selector mismatch, not a new product failure. The earlier run #52759080660 did pass Chromium Reorder and exposed Firefox's first route event race, now fixed in #437.
- **Develop post-merge quality:** run #52760753228 is in progress. Do not claim post-merge pass until completion.

### Remaining sprint sequence
1. Complete #192 Local Browser E2E foundation, then extend the same harness to the remaining acceptance flows (invoice/customer/catalog/checkout/payment-link/SMS mock); keep #192 open until full acceptance.
2. Complete #372 middleware, controlled Owner bootstrap/business context, audited grant/revoke, route/service permission mapping, direct API allow/deny and cross-business scope tests.
3. Continue #360 → #376 → #363 → #367 revalidation → #373/#362 → #368.
4. Sprint 2: #366 → #374 and #358 → #359; Sprint 3: #370 → #369; Sprint 4: #371; Sprint 5: #352 and final #192/#33 acceptance.

### Release boundary
- Staging manifest remains stale at source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No new Staging dispatch, deployment, migration or behavioral QC has occurred.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment/refund, SMS/campaign send or historical backfill.


## Latest regression root cause and parallel Sprint 1 slices — 2026-12-30 13:45 UTC

- PR #438 merged to Develop at 8bc506e562fb6fe7f5259a53790e9bfa37825b53: business-scoped permission middleware/alias foundation. No current Admin route has been switched to it.
- PR #440 / #372 Phase 2B: audited role grant/revoke + explicit Owner bootstrap command. Latest head 4b77bd3e212fd8b2800ad10aa3e72dbd58afee70; exact-head Backend Quality #52762693408 running. Security review identified a last-owner concurrency race; service now locks the shared Business row before membership changes and a sequential retention test proves one active Owner remains. The bootstrap command is dry-run by default and has not been executed. CI must pass before merge.
- PR #441 / #372 Phase 2A: scoped customer/order read permissions and role defaults. Latest head 68e76caf59981035d966daff19d69f7a1b8f0a9b; exact-head Backend Quality #52762545525 running. It removes broad customer/order reads from narrow roles and defines proposed redacted projection endpoints; no runtime route access is granted.
- PR #443 / #192: duplicate Admin login success navigation guard. Latest head 63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97; Backend Quality #52762624822 running. Firefox trace proved POS pushState succeeds, then a later second AuthModal success callback replaces path with /admin. The fix blocks duplicate manual/automatic submission during the 400ms success hand-off and retains the attempt key until reset.
- PR #430 / #192: current Local E2E evidence on head 383fccf8dac10e351c31c90751fbe6e73d17d8f9, run #52761040475 failed in Firefox only. Chromium Reorder/workspace/scroll/logout scenarios all passed. Firefox trace: pushState /admin/pos → approutechange /admin/pos → replaceState /admin → approutechange /admin; root cause is duplicate AuthModal success, not route listener. Rerun after #443 merge.
- PR #432 docs head 486b11c77e4ed8f56ba6a2ff04fca23ae601a24a; exact-head Backend Quality #52761188106 SUCCESS. A new snapshot update will trigger fresh CI.
- PR #436 and #437 merged and exact-head quality passed; PR #433 RBAC Phase1 merged and quality passed. #372 remains OPEN until Phase2 scoped projections, audited lifecycle, route enforcement and separation-of-duties complete.
- #270 CLOSED; #382 OPEN for mock/Staging retry acceptance; #378 OPEN pending Reorder cross-browser and staging version gate; #192 OPEN pending full critical workflow coverage; #33 OPEN release/QC.
- No Staging deployment. Production FROZEN / NO TOUCH.

---

## Superseding sprint checkpoint — 2026-12-30 17:05 Asia/Tehran

### Merged Develop baseline
- Develop HEAD: `8bc506e562fb6fe7f5259a53790e9bfa37825b53`.
- PR #436 / #378: first-POS hydration/persistence race fix merged; exact-head Backend Quality #52759346843 passed.
- PR #433 / #372 Phase 1: RBAC permission/role catalog and explicit membership registry merged; exact-head Backend Quality #52759857831 passed.
- PR #437 / #269: pre-paint route event subscription hardening merged; exact-head Backend Quality #52760094575 passed. Later Firefox trace proved this was not sufficient for the observed late /admin overwrite; do not claim #269 fixed yet.
- PR #438 / #372 Phase 2 middleware foundation: explicit business-scoped permission middleware merged; exact-head Backend Quality #52760705810 passed. Post-merge Develop Backend Quality #52761274476 passed.

### Active PRs
- **#441 / #372 Phase 2A:** scoped read permission matrix. Latest head `68e76caf59981035d966daff19d69f7a1b8f0a9b`; Backend Quality #52762545525 in progress after a Pint-only failure was corrected. The change removes broad customer/order read permissions from operational roles and adds narrow projection-specific capabilities; no route enforcement is included yet.
- **#440 / #372 Phase 3:** immutable role audit ledger, grant/revoke service and dry-run-first explicit Owner bootstrap command. Latest head `4b77bd3e212fd8b2800ad10aa3e72dbd58afee70`; Backend Quality #52762693408 in progress after Pint import issues were corrected. The command has not been run; no existing Admin user has been assigned Owner.
- **#443 / #269 and #192:** duplicate Admin login success prevention. Latest head `63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97`; Backend Quality #52762624822 pending. Root cause: AuthModal cleared the successful attempt key before its 400ms success hand-off completed, allowing auto/manual duplicate login and a second success callback to replace /admin/pos with /admin.
- PR #442 was closed as a less precise duplicate; PR #443 is the canonical login race fix.
- **#430 / #192:** Local Admin SPA Browser E2E foundation. Latest exact head at last completed run `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; run #52761040475 failed in Firefox after route trace showed successful push to /admin/pos followed by late replacement to /admin. Chromium passed the complete currently implemented scenario, including Reorder hydration, source-order safety, POS persistence, table scrolling and logout cleanup. Re-run after PR #443 merges and the branch is synchronized with Develop.

### Remaining #372 sequence
1. Merge #441 after exact-head CI; keep role read capabilities narrow and projection-scoped.
2. Merge #440 after exact-head CI; bootstrap command remains dry-run by default and must not be executed without an explicit user-provided Admin user ID and approval.
3. Add controlled Owner/business bootstrap only after operator selection; then expose a current-business context contract to the Admin SPA.
4. Map route/service permission keys, enforce them on Admin API endpoints, add direct API allow/deny and cross-business scope tests. Do not blanket-enable middleware before the initial Owner and business context are established.

### Remaining #192/#269 and next finance work
- Merge #443 after exact-head CI; synchronize PR #430 with latest Develop and rerun Chromium + Firefox. #269 stays open until both pass.
- #192 remains open beyond this foundation: full customer/invoice/catalog/checkout/payment-link/SMS-mock flows are still required.
- After #192/#372 gates: #360 → #376 → #363 → #367 revalidation → #373/#362 → #368; then Sprint 2 #366/#374 and #358/#359, Sprint 3 #370/#369, Sprint 4 #371, Sprint 5 #352 and final #192/#33 acceptance.

### Release boundary
- Staging manifest remains stale at source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No new Staging deployment, migration or behavioral QC.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment/refund, SMS/campaign send or historical backfill.


## Exact-head refresh — 2026-12-30 13:47 UTC

- PR #440 / audited role management: current head `4b77bd3e212fd8b2800ad10aa3e72dbd58afee70`; Backend Quality #52762693408 still running after shared Business-row lock and owner-retention test.
- PR #441 / scoped read matrix: current head `bf8abdd47bd4729cf8dd471637b2de9c1bbd0ae0`; Backend Quality #52762912777 running. Earlier head #68e Pint failure was fixed and superseded.
- PR #443 / duplicate AuthModal success guard: current head `63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97`; Backend Quality #52762624822 running.
- PR #430 / local E2E: current head `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; run #52761040475 remains the diagnostic failure: Chromium passes, Firefox route is overwritten by a duplicate Admin login success. Rerun after #443 merge.
- PR #432 docs branch current head `440f583d730926b7e8c1b60caba72bf5e484e112`; the last known exact-head run #52761188106 passed on an earlier docs SHA, so a new run for this head is required.

---

## Latest execution handoff — 2026-12-30 17:15 Asia/Tehran

### Develop baseline
- Develop HEAD: `a46ff119a470350f5a0346f16ab7fc037e3d218b`.
- PR #436 / #378 merged: first-POS hydration and per-tab persistence fix.
- PR #433 / #372 Phase 1 merged: permission/role registry and explicit membership schema.
- PR #437 / #269 merged: pre-paint route event subscription hardening. This is not sufficient by itself for the observed late route reset.
- PR #438 / #372 Phase 2 middleware merged: explicit business-scoped permission middleware, direct API allow/deny tests; Develop quality #52761274476 passed.
- PR #443 / #192 and #269 merged at `54fc5f6af9b86520aa94c4854e8c807e24e7fec3`: AuthModal duplicate Admin login success guard. Exact-head Backend Quality #52762624822 passed, including MySQL idempotency, receipt concurrency, payment reservation and session persistence gates. The successful attempt key and pending guard remain set through the 400ms hand-off, preventing a second auto/manual success callback.

### Active PRs
- **#441 / #372 Phase 2A:** scoped read permission matrix merged at `a46ff119a470350f5a0346f16ab7fc037e3d218b` after exact-head Backend Quality #52762912777 passed. Operational roles now receive narrow customer/order projection capabilities rather than broad read permissions. No route mapping or resource projection implementation yet.
- **#440 / #372 Phase 3:** immutable role audit ledger, grant/revoke service and dry-run-first explicit Owner bootstrap. Latest head `991907e436b05eea92ea6c69f9542f60a70dd7dd`; Backend Quality #52763165144 is in progress. Previous run identified Pint/PHPStan issues; import order, unused import, final newline and nullsafe output have been corrected. The command has not been run; no existing Admin user is assigned Owner.
- **#430 / #192:** latest head `ab7e32462132ca7cee5cecbfc96cf6b5b14eef0b`; Local Admin SPA Browser E2E #52763251132 and Backend Quality #52763251175 are in progress. The branch now includes merged Develop AdminDashboard, route listener and duplicate-login fixes, plus the corrected POS accessible-name locator. Do not infer pass until both browsers finish.
- **Develop post-merge quality:** run #52763347842 is in progress after PR #441 merge.

### #269 Firefox route diagnosis
- The Firefox trace showed a successful push to /admin/pos followed by a late replace to /admin.
- PR #442 was closed as a less precise duplicate. PR #443 fixed the actual cause: duplicate Admin login success callbacks during the delayed success hand-off.
- #269 remains open until the synchronized #430 Browser E2E passes in Chromium and Firefox.

### #372 remaining work
- The permission catalog/matrix, explicit middleware and audited role management/bootstrap are separate phases. Existing Admin routes are not blanket-switched yet.
- After #440 merges, the remaining work is controlled initial Owner selection (command is dry-run by default and not executed), Admin business-context selection, route/service permission mapping, redacted projection endpoints, record/register scoping, separation-of-duties and direct API cross-business tests.
- No existing user has been silently promoted; no membership backfill or bootstrap has run.

### Release and next sprint
- #192 is still a foundation only; customer/invoice/catalog/checkout/payment-link/SMS-mock flows remain in its acceptance matrix.
- After #192/#372 gates: #360 → #376 → #363 → #367 revalidation → #373/#362 → #368; then Sprint 2 #366/#374 and #358/#359, Sprint 3 #370/#369, Sprint 4 #371, Sprint 5 #352 and final #192/#33 acceptance.
- Staging manifest remains stale at source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No new Staging deployment/QC. Production remains FROZEN / NO TOUCH.


## Durable handoff — 2026-12-30 14:00 UTC

### Merged and verified
- PR #430 merged to Develop at `a9925b18aab320f1d9712708e16a29c88bd5aac6`. Exact head `8b9746745f5af8a249f3cb10e233b85b2dcee7bd`: Local Admin SPA Browser E2E #52764127695 PASS in Chromium and Firefox; Backend Quality #52764127696 PASS; protected Staging Auth syntax/policy #52764127669 PASS; hosted-runner policy #52764127583 PASS. It is an isolated local harness with ephemeral MySQL and fake payment/SMS only.
- PR #443 merged at `54fc5f6af9b86520aa94c4854e8c807e24e7fec3`; exact-head Backend Quality #52762624822 PASS. Prevents duplicate Admin login success callbacks from replacing an active POS route.
- PR #436 merged at `fd49e3b3b4b0e1d318aae6a394449c223b2b4cb6`; exact-head Backend Quality #52759346843 PASS. Fixes first-POS hydration race during Reorder.
- PR #437 merged at `952f94541d044543b8c54fad35abf727e648d259`; exact-head Backend Quality #52760094575 PASS. Registers SPA route listener in layout effect.
- PR #438 merged at `8bc506e562fb6fe7f5259a53790e9bfa37825b53`; business-scoped permission middleware/alias foundation. No current Admin route has been switched to it.
- PR #433 merged at `64586dff238a6d85a1fbaf483e89d86282f66a00`; exact-head Backend Quality #52759857831 PASS. Typed permission catalog + initial role matrix.
- PR #441 merged at `a46ff119a470350f5a0346f16ab7fc037e3d218b`; exact-head Backend Quality #52762912777 PASS. Scoped read permission keys and narrow role defaults; proposed redacted projection routes remain unimplemented.
- PR #432 docs merged at `c5bafb61a6297a54729f472bdc735f8ac76a9d61`; exact-head Backend Quality #52763483979 PASS.

### Active PR / next exact gate
- PR #440 / #372 audited role management + explicit Owner bootstrap. Current head `21bafd91a08b504ee5a5801f5ffd3439ba721a9e`; Backend Quality #52764527242 running. It now locks the shared Business row before role mutations, has a sequential last-Owner retention test, and a dedicated MySQL/InnoDB two-process concurrent revocation test. Bootstrap is dry-run by default, requires explicit confirmation/reason/user ID, and has NOT been executed. Merge only after exact-head full quality and MySQL concurrency gate pass.
- PR #440 earlier failures are superseded: Pint unused import fixed; duplicate Business model import fixed; current head must be checked, not historical runs.
- The next RBAC work after #440: implement dedicated redacted customer/order projection endpoints and record/register/business scope checks; only then map narrow permissions to routes. Add separation-of-duties checks and append-only grant/revoke audit. No current broad Admin route should be granted to narrow roles.

### Open issue and sprint state
- #270 CLOSED / completed.
- #269 OPEN / reopened: multi-POS E2E foundation passes, but owner acceptance for submit-success draft cleanup, cap/TTL/warnings, broader section duplication and full Staging QC remains.
- #378 OPEN: local Chromium/Firefox Reorder acceptance passes; Staging version-aligned QC remains required by issue acceptance.
- #382 OPEN: PR #424 and Backend Quality passed; mock/Staging end-to-end retry acceptance remains.
- #372 OPEN: Phase 1 registry/middleware/matrix and Phase 2A narrow-read defaults merged; Phase 2B PR #440 active; route/projection/audit/separation-of-duties not complete.
- #192 OPEN: E2E foundation merged; remaining invoice/customer/catalog/checkout/payment-link/sandbox callback/idempotency/SMS mock and warm-profile Firefox release-transition workflows remain.
- #33 OPEN: Staging release/QC gate; no Staging deployment has occurred in this work. Production FROZEN / NO TOUCH.

### Execution order
1. Finish PR #440 exact-head Backend Quality + MySQL last-Owner concurrency test; merge only on pass.
2. Complete #372 narrow projection DTOs, scope enforcement, route-by-route allow/deny tests, separation-of-duties and audited lifecycle.
3. Extend #192 independent critical workflow E2E coverage and integrate it into Develop/Staging release gates.
4. Execute version-aligned Staging acceptance for #378 and #382 using synthetic fixtures and fake providers.
5. Only after all #33 preflight checks pass, run protected Staging deployment and post-deploy QC. Production remains frozen.

## Authoritative handoff — 2026-12-31 02:55 +03:30 (supersedes older status snapshots)

### Canonical repository state
- Repository: `telar-lab/otragh`.
- Develop HEAD at documentation refresh start: `c6184cece2df249405443a433a3a8a5f5455bffa` (PR #475 docs closeout).
- deploy/staging HEAD: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Read-only compare: DIVERGED, Develop 986 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Do not merge branch histories or broad-cherry-pick.
- Current code-bearing PR #476 is OPEN/DRAFT, head `5dea3c0b66706c494798601882d14af1a8727c31`, base Develop `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`. Do not assume its tests passed.

### Latest authoritative workstream status
- #458 Payment Link Fake Callback: CLOSED after PR #463 and post-merge CI; local fake callback, server verification, replay, amount mismatch, state consistency and diagnostics redaction are covered.
- #468 Invoice SMS FakeSmsProvider: CLOSED after PR #469; post-merge Backend Quality, Local Browser E2E Chromium/Firefox and Staging Auth harness passed. No real SMS.
- #471 Catalog CRUD/availability: CLOSED after PR #472/#473; category create/rename/sort order, item create/edit, availability/storefront visibility, reload persistence and archive cleanup passed in Chromium/Firefox. Develop evidence SHA `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`; runs #52853111644, #52853111613, #52853111666 PASS. Staging Auth is authentication-only.
- #474 POS UI invoice/draft path: OPEN; implementation PR #476 OPEN/DRAFT. Scenario covers Quick Customer UI, POS customer/item selection, deferred draft persistence after reload, UI invoice creation, same-key replay and no receipt/payment link; only synthetic Local CI.
- PR #476 exact-head Backend Quality #52856231084 FAILED at production frontend dependency audit: npm reports 1 high severity vulnerability. Earlier steps (runner policy, fail-closed gate, secrets scan, PHP/Node setup, frontend typecheck/unit/build, backend quality, MySQL idempotency/concurrency/session gates) passed. This is a dependency-security gate failure, not a PHP/test failure. Do not run blanket `npm audit fix`; identify the exact vulnerable production dependency and compatible remediation first.
- PR #476 Local Browser E2E #52856231065 was IN_PROGRESS at last read; no browser PASS/FAIL is claimed. Staging Admin Auth #52856231073 PASS is auth harness only and does not establish behavioral Staging QC.
- #192 parent E2E matrix remains OPEN.
- #357 Reorder contract remains OPEN: preserve/validate options, address, delivery type/date/slot, packaging and notes in a new draft; do not copy old payment/receipt/allocation/coupon/discount or settled status. Local proof exists; remaining contract and acceptance must be tracked separately from Staging gate #378.
- #378 Reorder and #382 receipt lost-response retry: Local Chromium/Firefox evidence is PASS, but both remain OPEN pending version-aligned Staging acceptance.
- #33 Staging release/QC remains OPEN/BLOCKED. Owner gate still requires fresh cPanel screenshot of exact live Staging backend poll/deploy Cron command and original schedule. Do not edit Cron, dispatch workflow, publish package, migrate or deploy before required gate and explicit owner authorization.
- #352 comprehensive Admin/Finance audit remains OPEN. Other finance backlog includes #360, #362, #363, #367, #368, #373, #376; #372 RBAC remains OPEN; #269 Workspace remains OPEN. Consult issue bodies and dependency map before taking work.
- #364 architecture decision is complete; it is not implementation of a full double-entry ledger.

### Sprint / regression disposition
- Sprint 0: IN PROGRESS / NOT ACCEPTED. Catalog, Invoice SMS and Payment Link local children are closed; POS Quick Customer → Draft Restore → Invoice UI (#474/#476) is current active local child. Reorder (#357/#378), receipt retry (#382), remaining parent matrix (#192), and official release/QC (#33) remain gates.
- Sprint 1: RBAC/business ownership foundation is partially implemented; #372 still requires redacted projection DTOs, write propagation, record/register/business scoping, route-by-route allow/deny tests, separation of duties and append-only grant/revoke audit. No Owner bootstrap/backfill was executed.
- Sprint 2: Customer 360/marketing; proceed only after Sprint 1 dependencies and current finance integrity sequence are resolved.
- Sprint 3: Accounting operations, shift/Z-report, refunds/void and inventory/costing.
- Sprint 4: Business platform readiness.
- Sprint 5: Admin UX completion, comprehensive audit and release acceptance.
- Historical percentage snapshots are superseded. Do not repeat 67.5%/55.8% as current; there is no freshly approved weighting model. Report status by workstream and acceptance evidence, and label any future percentages with formula and denominator.

### Required continuation order
1. Resolve PR #476 dependency audit finding and wait for Local Browser E2E; fix the root cause without weakening tests. Re-run exact-head gates.
2. Complete #474/#476; only close #474 after exact-head quality + Chromium/Firefox E2E + cleanup all pass and post-merge checks pass if merged.
3. Continue #192 only with uncovered workflows; maintain a scenario-to-evidence matrix to prevent duplicate work.
4. Finish #357 Reorder options/fulfillment contract in Develop and Local E2E; keep #378 open until version-aligned Staging QC.
5. Keep #382 Local PASS / Staging pending; do not repeat already-green local retry tests without a code change.
6. Continue #372 RBAC scope/projection/audit work in its dependency order.
7. Only then complete financial work in existing dependency order (#360 → #376 → #363 → #367 revalidation → #373/#362 → #368), and Sprint 2–5 per the canonical plan.
8. Resolve #33 owner/release gates, then official Staging package, deploy and full QC; Production remains separately frozen.

### Standing safety boundary
- Production and `deploy/production`: FROZEN / NO TOUCH.
- No Staging business/payment mutation, migration, Cron/secret/config change, package dispatch or deployment without the release gate and explicit owner authorization.
- Use only Local CI ephemeral MySQL + synthetic fixtures + fake providers for current E2E work.
- Never claim Staging Auth PASS as behavioral/payment/financial QC.
- No issue/PR complete without exact-head required tests, cleanup, and post-merge evidence where applicable.
- Branch protection is disabled on canonical branches (GitHub Free constraint); do not assume protected-branch enforcement.

## Correction — PR #476 first full Browser run completed with failures (2026-12-31 03:00 +03:30)

The earlier statement that Local Browser E2E was still in progress is superseded by completed run #52856231065:
- Run result: **FAIL** on head `5dea3c0b66706c494798601882d14af1a8727c31`.
- Both Chromium and Firefox completed the scenario set, but `admin-pos-ui-invoice-creation` failed in both browsers at the persisted order contract assertion: `persisted POS UI invoice did not match the synthetic deferred/unpaid order contract`.
- After that primary scenario failure, Customer Dossier and Invoice SMS scenarios also failed because a modal overlay intercepted clicks. This is a downstream harness-state/cleanup symptom until proven otherwise; do not claim a product defect or dismiss it as harmless without reproducing and fixing isolation.
- Existing independent scenarios still logged PASS in both browsers: `pos-reorder`, `admin-catalog-crud-availability`, `customer-receipt-lost-response-retry`, `payment-link-amount-changed`, `payment-link-fake-callback`, `customer-checkout-idempotency`, and `customer-otp-login-and-account-profile`. The full suite nevertheless FAILS.
- Backend Quality #52856231084 also FAILS because npm production dependency audit reports `high=1 critical=0`. All preceding typecheck/unit/build/backend/MySQL gates passed. Exact vulnerable dependency/advisory is not yet identified in the retained log evidence.
- Next: inspect the persisted order's safe non-PII fields (settlement_terms, payment_status, payment_method, paid_amount, remaining_amount, total_amount and item snapshot) and the response/resource mapping; identify whether the mismatch is implementation or assertion. Then fix the actual cause, ensure modal closure and per-scenario isolation in `finally`, and separately identify/remediate the exact production dependency advisory. Do not weaken assertions, use blanket `npm audit fix`, or mark #474 complete.

## RBAC / Workspace correction — 2026-12-31 03:10 +03:30

- #372 remains OPEN. Phase 4A (#445) added nullable indexed business_id to customers/orders and explicit same-business relation enforcement; historical rows remain NULL and no backfill was run. Existing monolithic Admin routes are not yet all business-scoped.
- Remaining #372 work: propagate business context into every write path; redacted/scoped customer/order projections and direct API allow/deny tests; route-by-route permission enforcement; branch/location/register scope; separation-of-duties; append-only grant/revoke audit; Admin business-context/capability manifest. Owner bootstrap remains dry-run-only and unexecuted.
- #269 remains OPEN after multi-POS browser foundation. Still required: clear only the submitted tab's draft after successful submit, storage cap/TTL/warning/fallback, corruption/expiry handling, broader non-POS workspace section duplication and full Staging QC.
- Do not treat #445 as full RBAC completion or #430/#448 multi-POS foundation as complete #269 acceptance.


## Firefox AbortError regression — 2026-12-31 (supersedes any assumption that PR #485 fixed it)
- PR #485 merged, but exact-head Browser E2E #52941985587 FAILS at the final uncaught-page-error guard: Firefox reports one sanitized `The operation was aborted.` runtime error. Exact-head Backend Quality #52941985562 PASS; PR-safe harness validation #52941985555 PASS.
- All recorded functional scenarios completed in Chromium and Firefox before Firefox failed the final guard; Chromium had zero independent scenario failures. This remains a real required-gate failure, not a PASS.
- PR #485 improved sanitized diagnostics only. It did not identify/fix the source cancellation or make Browser E2E green. Do not suppress AbortError or relax fail-on-any-unhandled-page-error.
- Next: add sanitized stack trace; trace the originating request/effect and cancellation lifecycle; fix expected cancellation at its owner while preserving visibility of unexpected failures; add deterministic cross-browser regression; rerun exact-head quality + full Browser E2E.
- Evidence: https://github.com/telar-lab/otragh/actions/runs/52941985587 and screenshot artifact https://github.com/telar-lab/otragh/actions/runs/52941985587/artifacts/18319419314.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED; #192 remains OPEN. No Staging dispatch/deployment or Production action is authorized by this evidence. Production remains FROZEN / NO TOUCH.


## Post-merge browser regression verification — 2026-12-31

- PR #485 merge commit `52d4f69ac74219058a4d2e26a807f0b399736579`: exact post-merge Local Admin SPA Browser E2E #52943607469 **PASS**; Backend Quality #52943607391 **PASS**; Staging Admin SPA Auth E2E #52943607421 **PASS**.
- Full local browser profile passed in both Chromium and Firefox; all logged functional scenarios passed and the uncaught-page-error guard emitted no errors. PR #485 head checks also passed: Browser E2E #52942923287, Backend Quality #52942923384, and Auth E2E #52942923288.
- The prior #52941985587 Firefox `The operation was aborted.` failure is not reproduced by the post-merge full run. It is not a confirmed source-level fix: the new stack-trace diagnostic path was not exercised because no page errors occurred. Keep the fail-closed page-error guard; do not suppress AbortError.
- Scope warning: the Develop push workflow automatically ran the `auth-session` profile against `https://dev.otragh3.ir` with configured Staging credentials. It performed Admin login/session/dashboard/reload recovery in Chromium and Firefox; business scenarios were explicitly not run. No deployment, migration, business/payment mutation, real SMS or Production operation is evidenced. This happened automatically on merge because the workflow watches the E2E harness path; it was not a manually requested Staging release. Future Staging dispatch/deployment remains blocked on the release gate and explicit owner authorization.
- PR #489 documentation update is still open; its Backend Quality #52952276823 passed. Update its evidence before merge. Sprint 0 / #192 remain OPEN / NOT ACCEPTED. Production remains FROZEN / NO TOUCH.


## Latest POS/Reorder safety baseline — 2026-12-31

- PR #487 merged as Develop SHA `8319bbb22d179ac193f8e748852168b6f08b5d02`. It adds transactional guards/locks for archived customer and catalog state, Admin archived-customer mapping, and backend regressions for archived customer, archived item and deleted option value with no Order/Payment side effects.
- Exact PR-head Backend Quality #52945071317 and Local Browser E2E #52945071306 both PASS. Post-merge Develop Backend Quality #52945696642 and Local Browser E2E #52945696628 both PASS.
- #357 remains OPEN for deterministic stale-version/concurrent catalog conflict acceptance; archived-customer/catalog-race slice is implemented and green. #378 remains pending Staging acceptance, separately gated by #33.
- The post-merge full Browser E2E on latest product-code head 8319bbb passed in Chromium and Firefox, so the prior Firefox AbortError is currently not reproduced. Its original root cause remains unproven; do not weaken the uncaught-page-error guard.
- No Staging release/migration/business-payment mutation, real SMS or Production operation was part of PR #487's local test gates. Production remains FROZEN / NO TOUCH.


## Continuity update — 2027-01-01 (refreshed after exact-head CI)

- Canonical Develop HEAD: `c670cafe85b79b0d82ea6057df84734c07f3a432` (verified from GitHub; PR #517 merge). The earlier roadmap snapshot naming `f4c25131...` is historical and not the current branch head.
- PR #517 / Issue #368 initial Customer Statement UI is merged. Post-merge Backend Quality #53151819001 PASS and Local Admin SPA Browser E2E #53151819032 PASS; PR-head browser E2E also passed in Chromium and Firefox. #368 remains OPEN; adjustments, credit/debit notes, receipt reversals and full reconciliation are not complete.
- PR #518 / Issue #376 Refund operations UI remains intentionally Draft/Open pending #372 permission-specific enforcement and separation-of-duties. Exact code head `48f8e4deae38d3fef2a2386bf87dae2a38f16dc9`: Backend Quality #53152508123 PASS; Local Admin SPA Browser E2E #53152508121 PASS (Chromium + Firefox). Staging Auth harness #53152508173 validated only the harness; credentialed Staging job was SKIPPED. The UI records only a previously completed refund and never initiates money movement. Pending/failed/reversed lifecycle, customer credit and Refund concurrency tests remain open.
- PR #519 / Issue #372 first scoped POS customer read projection is Draft/Open on branch `feat/issue-372-customer-pos-lookup-projection`. Code SHA `6f5f81b4cb08924e8882d8d0d97c36625b8c1e00`: Backend Quality #53154229531 PASS (553 tests / 3,652 assertions; MySQL/InnoDB gates passed) and Local Admin SPA Browser E2E #53154229582 PASS (Chromium + Firefox). The endpoint requires `business.permission:customers.pos_lookup.view`, explicit business context and an active/activated/non-suspended membership; it scopes to the verified business and returns only id/name/phone/customer_code/membership_code. Other-business and legacy null-business records are excluded; LIKE wildcards are escaped. API tests cover cashier allow, customer-service/customer deny, missing context, validation, wildcard and business isolation.
- A documentation accuracy refresh is being added to PR #519 after discovering stale SHA/run references in the prior AI_CONTEXT/CHANGELOG/ADR snapshot. The above CI runs prove code SHA `6f5f81b...`; any subsequent documentation-only head must pass its own exact-head CI before merge.
- #372 remains OPEN; this is one projection slice, not full RBAC. Existing broad Admin endpoints and current POS UI remain unchanged. Owner bootstrap remains dry-run-only/unexecuted; no legacy user memberships or customer/order ownership were backfilled.
- Dependency order remains: complete #372 RBAC/context/projection gates before #360 Adjustment/Credit/Debit ledger and #376 remaining Refund workflow; then #363 receipt reversal and #368 full statement acceptance. Issue #367 is already CLOSED / COMPLETED (verified from GitHub on 2027-01-01) and is not an outstanding task.
- No Staging deployment, Production operation, real payment/refund, real SMS, migration, cron/config mutation or historical backfill occurred. Sprint 0 remains IN PROGRESS / NOT ACCEPTED. Production remains FROZEN / NO TOUCH.


## ACDP-01 — توسعه خودگردان و پیوسته (2027-01-01)

مرجع مرکزی: [ACDP](https://github.com/telar-lab/engineering-system/blob/main/docs/35-autonomous-continuous-development.md)، ذیل [POL-20 v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/docs/31-agent-operating-and-api-efficiency.md).

- پس از هر کار، صف زنده Issueها/PRها و وابستگی‌ها را بازخوانی کن و کار بعدی Ready را انتخاب کن؛ پایان یک Issue یا PR پایان مأموریت نیست.
- قاعده محلی Otragh یعنی WIP=1 و اجرای ترتیبی حفظ می‌شود؛ ACDP مجوز اجرای موازی چند کار اصلی نمی‌دهد.
- از Issue/PR تکراری و شکستن مصنوعی کار به PRهای متعدد خودداری کن.
- موانع را ثبت کن و کارهای مستقل مجاز را ادامه بده.
- در مرز واقعی نشست، Handoff دقیق و قابل بازیابی با SHA، وضعیت کار، تست‌ها، صف بعدی و گیت‌های انسانی بنویس.
- ACDP اجرای پس‌زمینه، اختیار Production، تغییر داده واقعی یا عبور از مجوزهای پروژه را ایجاد نمی‌کند.


## ACDP-01 — RBAC Phase 5C order projections (2027-01-01)

- PR #527: https://github.com/telar-lab/otragh/pull/527 — Draft/Open; branch `feat/372-scoped-order-projections`; base Develop `b5b5ff598e98e5b0b9b6f2c28cfc48e821bf11f8`.
- Current implementation SHA `b7ee687e9f19addea2282845c7078e6140510b87`: Backend Quality #53187239532 **PASS** (561 tests / 3,822 assertions; Pint/PHPStan, frontend typecheck/unit/build, migrations, secret scan, all MySQL/InnoDB idempotency/concurrency/session gates, dependency audit high=0 critical=0); Local Admin SPA Browser E2E #53187239535 **PASS** in Chromium and Firefox, full profile, zero independent scenario failures.
- Second-pass security/code review recorded as review #6585581042. Merge and post-merge gates remain pending.
- Scope: `GET /api/v1/admin/orders/support` (`orders.support.view`) and `GET /api/v1/admin/orders/fulfilment` (`orders.fulfilment.view`). Both require explicit active business context and exact membership permission, scope through `Order::forBusiness()`, require the related customer to belong to the same business, and exclude archived customers.
- Support projection includes only order state/reference, delivery schedule/type, customer identity/contact and item labels/quantities; it excludes amounts, payment/receipt/balance, delivery address, notes and consent.
- Fulfilment projection includes order state/reference, preparation/delivery schedule, packaging, item/option labels/quantities and only allow-listed delivery snapshot keys; it excludes all financial/payment/receipt/balance fields, customer dossier, notes and arbitrary snapshot keys.
- `orders.current_shift.view` remains unimplemented: Order/RegisterShift have no reliable explicit register assignment. Do not infer shift from current time or UI selection.
- Test-first evidence: pre-implementation exact-head Backend Quality #53185561176 on SHA `d1a0fd18c6ced3eca777bb85ece979c0be8c4e2b` failed exactly two new endpoint tests with 404; 557 existing tests passed (3,784 assertions). Follow-up test-fixture failures (retained request header and duplicate synthetic phone) were corrected without weakening product/security assertions.
- No migration, ownership backfill, Owner bootstrap, Staging/Production release, real payment/refund, SMS or external side effect. Issue #372 remains OPEN and is not complete.


## ACDP-01 — وضعیت زنده RBAC و تحویل — 2027-01-01

### PR #527 — سفارش‌های پشتیبانی و آماده‌سازی
- PR #527 ادغام شد: https://github.com/telar-lab/otragh/pull/527
- Merge commit / Develop HEAD در زمان ثبت: `af24112c3e7d146452a0192f27b9cdecb9aadb5b`.
- Exact PR head `3a2368757ab51a90791e192ac54cc0871fe27d29`: Backend Quality #53189103980 PASS؛ Local Admin SPA Browser E2E #53189103902 PASS در Chromium و Firefox.
- Post-merge روی merge SHA: Backend Quality #53195028903 PASS؛ Local Admin SPA Browser E2E #53195028932 PASS.
- Staging Auth harness #53189103968 فقط validation را PASS کرد؛ credentialed Staging verification به‌علت نبود credential در context SKIPPED است؛ هیچ Staging acceptance/deploy ادعا نمی‌شود.
- دو Projection جدید: `GET /admin/orders/support` با `orders.support.view` و `GET /admin/orders/fulfilment` با `orders.fulfilment.view`. هر دو business-scoped و redacted هستند؛ #372 همچنان OPEN است.

### PR #528 — Capability Manifest
- PR #528: https://github.com/telar-lab/otragh/pull/528 — Draft/Open؛ branch `feat/372-business-capability-manifest`.
- Base: Develop `af24112c3e7d146452a0192f27b9cdecb9aadb5b`.
- Test-first red روی test-only SHA `2343f57aad363a02d6f8e7302f5b988c93447a18`: Backend Quality #53195806292 در تست جدید **۴ مورد FAIL مورد انتظار** نشان داد؛ 561 تست موجود PASS شدند (3,826 assertions). سه مورد 404 به‌دلیل route/controller هنوز ایجادنشده و یک مورد نشان داد role ناشناخته می‌توانست permission را مؤثر کند.
- پیاده‌سازی فعلی در زمان ثبت شامل middleware عضویت فعال، endpoint `GET /admin/capabilities`، نسخه schema برابر 1، roles/permissions مرتب‌شده برای همان business و default-deny برای role/permission ناشناخته است.
- OpenAPI و API_CONTRACT به‌روز شده‌اند. تست exact-head نهایی و second-pass review هنوز pending هستند.
- Manifest فقط اطلاعات عضویت انتخاب‌شده را برمی‌گرداند؛ branch/register scope را ادعا نمی‌کند و هنوز به SPA متصل نیست.
- هیچ Owner bootstrap، mapping کاربر قدیمی، migration، backfill، Staging/Production یا عملیات مالی/SMS واقعی اجرا نشده است.

### مسیر بعدی
- تکمیل exact-head CI و second-pass review برای PR #528، سپس merge به Develop و post-merge CI.
- پس از آن ادامه route/service permission enforcement و بررسی controlled legacy Admin compatibility تحت Issue #372. Owner identity از روی داده حدس زده نمی‌شود و bootstrap همچنان اجرا نشده است.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH؛ Staging فقط طبق Preflight و Runbook.


## ACDP-01 — وضعیت زنده پس از ادغام PR #528 — 2027-01-01

- PR #528 ادغام شد: https://github.com/telar-lab/otragh/pull/528
- Develop / merge SHA: `199cea6ede2d356cb224952e8918a61ffd86beb6`.
- Exact PR head `264e0d1726570983b242bf76880f21978854efaa`: Backend Quality #53197226210 PASS (565 tests / 3,847 assertions؛ Pint/PHPStan، typecheck/unit/build، migrations، secret scan، MySQL/InnoDB idempotency/concurrency/session gates و dependency audit)؛ Browser E2E #53197226247 PASS در Chromium و Firefox، full profile و صفر independent failure.
- Second-pass review #6585958539 روی exact head ثبت شد و finding مسدودکننده نداشت.
- Post-merge Backend Quality #53197859985 و Browser E2E #53197859906 در زمان این Snapshot در حال اجرا هستند؛ تا PASS آن‌ها ادغام از نظر post-merge تأیید نهایی ندارد.
- Manifest فقط عضویت فعال کسب‌وکار صریح را نمایش می‌دهد. schema version=1؛ role و permission ناشناخته fail-closed؛ هنوز به SPA متصل نیست و branch/register scope را پوشش نمی‌دهد.
- Issue #372 همچنان OPEN است. هیچ Owner bootstrap، legacy mapping، migration/backfill، Staging deployment/acceptance، Production action یا عملیات واقعی پرداخت/SMS انجام نشده است.
- گام بعد: post-merge gates را تکمیل کن؛ سپس endpoint/service enforcement و controlled compatibility rollout را از Issue #372 ادامه بده.
