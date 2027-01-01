## رگرسیون مرجع — ۳۱ دسامبر ۲۰۲۶ (پس از PR #504)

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

### باقی‌مانده Sprint 0 / Staging
- #269 (باقی‌مانده Staging QC)، #357، #378، #382، #192، #33 باز هستند.
- Sprint 0: IN PROGRESS / NOT ACCEPTED. Production FROZEN / NO TOUCH.

> Historical regression snapshots below are retained for audit. They describe the state at their original timestamps, not the current state.

---
> Historical regression snapshots below are retained for audit. They describe the state at their original timestamps, not the current state.

---

> Historical regression snapshots below are retained for audit. They describe the state at their original timestamps, not the current state.

---

## Regression snapshot — 2026-12-31 (merged implementation state)

### Completed / merged
- SEC-DEP-01: PR #480 merged at `b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6`; ws@8.23.4. Issue #478 CLOSED. Dedicated npm verifier #52930416020, advisory inventory #52930415895, Backend Quality #52930415913 and Browser E2E #52930415917 PASS.
- POS-UI-01: PR #481 merged at `43c13db9a0c203456b357064e1a197d9e7ac5752`; Issue #474 CLOSED. Backend Quality #52931152971 PASS; Browser E2E #52931152963 PASS in Chromium and Firefox, including POS invoice creation, Dossier and Invoice SMS; Staging Auth #52931152965 PASS.
- POS API contract: PaymentStatus::Pending serializes as `pending`; deferred/zero-paid/full-remaining/no-receipt invariants remain asserted. ThermalInvoice modal has accessible close action and deterministic E2E cleanup.

### Post-merge verification pending at last refresh
- Develop exact SHA `43c13db9a0c203456b357064e1a197d9e7ac5752`: Backend Quality #52931818137, Browser E2E #52931818118 and Staging Admin Auth #52931818156 all IN_PROGRESS.
- Do not mark post-merge verification complete until exact run conclusions are PASS.

### Remaining Sprint 0
- #357 Reorder edge cases OPEN.
- #378 Staging acceptance PENDING.
- #382 Staging mock-data acceptance PENDING.
- #192 umbrella critical workflow matrix OPEN.
- #33 formal Staging release/QC OPEN; owner Cron screenshot required.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED.

---

## Regression state — 2026-12-31 (security merged)

### SEC-DEP-01
- PR #480 merged at `b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6`; Develop lockfile verified at `ws@8.23.4`.
- npm verifier #52930416020, advisory inventory #52930415895, Backend Quality #52930415913 and Browser E2E #52930415917 all PASS; Issue #478 CLOSED.

### POS-UI-01
- Previous PR #476 head Browser E2E #52930305446 PASS in Chromium/Firefox, zero independent failures; its Backend Quality was blocked only by vulnerable old ws lockfile.
- Authoritative revalidation PR #481 uses secure Develop base; exact head `4fedbe0e1595b69fe8fb3f9db07dd07765a7a823`.
- Current checks: Backend Quality #52931152971 IN_PROGRESS; Browser E2E #52931152963 IN_PROGRESS; Staging Admin Auth #52931152965 QUEUED.
- #474 remains NOT ACCEPTED until all exact-head gates are green.

---

## Regression status correction — 2026-12-31

- PR #476 Browser E2E #52930305446: PASS on exact head `e322730d745e9aec22e5dd3ec74a04dabfc27043`, full Chromium and Firefox, zero independent scenario failures. POS-UI-01 and downstream Customer Dossier/Invoice SMS all pass.
- PR #476 Backend Quality #52930305381: FAIL only at production npm audit on vulnerable ws@8.23.1; other gates passed.
- PR #480 ws@8.23.4: dedicated verifier #52930416020 PASS; advisory inventory #52930415895 PASS; Backend Quality #52930415913 PASS; Local Browser E2E #52930415917 still IN_PROGRESS.
- #474 remains NOT ACCEPTED until #476 Backend Quality is green on the secure dependency and exact-head CI passes.

---

## Regression update — 2026-12-31

### SEC-DEP-01
- Dependency path: `@google/genai@2.10.0` → `ws@^8.18.0`.
- 8.23.2 was rejected: dedicated exact-head audit found High advisories through 8.23.3.
- Current candidate `ws@8.23.4` in PR #480, head `9463894bf54454aa9fe68af25b24d5a6794fbafd`.
- Dedicated verification #52930416020 PASS: npm audit zero advisories, lockfile stable, npm ci, frontend typecheck, unit, build, canonical production audit. Backend Quality and Browser E2E pending.
- No merge until all exact-head checks pass.

### POS-UI-01D / modal cleanup
- Previous failure in run #52856231065 was partly an invalid expected API enum: `PaymentStatus::Pending` serializes as `pending`; there is no `unpaid` enum. The expected contract now uses pending plus reconciliation_required=false, paid=0, remaining=total and no receipt/allocation/payment link.
- Modal overlay cause: `setSelectedInvoiceOrder(newOrder)` intentionally opens ThermalInvoice after successful POS submission. The E2E now closes it in finally; ThermalInvoice close button has accessible label.
- PR #476 current head `e322730d745e9aec22e5dd3ec74a04dabfc27043`; new Browser E2E and Backend Quality pending.
- This is not PASS yet. Do not mark #474 accepted until both browsers pass and cleanup evidence is clean.

---

## Regression snapshot — 2026-12-31 (latest verified state)

**Develop:** c6184cece2df249405443a433a3a8a5f5455bffa  
**deploy/staging:** 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0  
**Compare:** DIVERGED; 986 ahead / 143 behind; merge-base 7a2563019adff4fb4be4410c81bada949dad3f71.

### New FAIL evidence / blockers
- PR #476 head 5dea3c0b66706c494798601882d14af1a8727c31: Local Browser E2E #52856231065 FAIL in Chromium and Firefox at POS-UI-01D; persisted invoice did not satisfy expected deferred/unpaid contract. Customer Dossier and Invoice SMS later failed because a modal overlay intercepted clicks; investigate modal cleanup and test isolation rather than treating downstream failures as independent product defects.
- Backend Quality #52856231084 FAIL: npm production audit high=1, critical=0.
- Documentation PR #477 head fcc06ddf2f12189c0e233be86b41d0162e1d4fe6: Backend Quality #52857395333 FAIL at the same npm audit step. Runner policy, secret scan, frontend typecheck/unit/build, backend quality, Composer audit and MySQL/InnoDB gates passed before the npm audit failure.
- Root package finding: lockfile package-lock.json resolves ws@8.23.1; advisories GHSA-rx28-c24h-x234 and GHSA-w7p6-25gg-jppr affect >=8.0.0 <8.23.2. Issue #478 tracks dependency-path investigation and safe patched upgrade. Do not suppress or bypass audit.
- #474/#476 remain OPEN / NOT ACCEPTED; no code merge or successful full POS-UI scenario is claimed.

### Existing PASS evidence retained
- #458 Fake Payment Link callback, server verification, exactly-once replay and amount-changed non-payable behavior: Local Browser PASS in Chromium/Firefox.
- #468 Invoice SMS via FakeSmsProvider: Local Browser PASS in Chromium/Firefox; zero cost, fake provider ID, no campaign association, safe body, visible success, and CTA hidden after void.
- #471 catalog CRUD, category sort order, item availability/Storefront visibility and after-reload API persistence: post-merge Local Browser PASS in Chromium/Firefox; Backend Quality PASS.
- #378 Reorder local scenario: PASS in Develop CI; Staging acceptance remains pending.
- #382 lost-response receipt retry: PASS locally with same idempotency key and exactly one Receipt + active Allocation; Staging mock-data acceptance pending.
- Customer checkout/profile, checkout idempotency, customer OTP/profile and relevant Admin session tests have prior PASS evidence at their exact SHAs; do not transfer these results to an unrelated code head without path-aware and exact-SHA justification.

### BLOCKED / NOT VERIFIED
- Staging behavioral acceptance for #378/#382: BLOCKED pending official version-aligned artifact and deterministic synthetic fixture.
- #33 Staging release/QC: BLOCKED pending fresh owner screenshot of exact live backend poll/deploy Cron command and original schedule, then exact-SHA release gates and approval.
- #357 remaining Reorder option/fulfillment edge cases: OPEN / NOT COMPLETE.
- #192 full critical workflow matrix: OPEN / NOT ACCEPTED.
- #372 RBAC full runtime route/data-scope enforcement: OPEN / NOT COMPLETE.
- Production: FROZEN / NO TOUCH; no release or transaction.

### Regression decision
Do not call Sprint 0 accepted. Do not treat Staging Auth PASS as Staging business QC. Do not treat local CI PASS as live Staging acceptance. Do not close #474/#192/#33 based on partial scenarios. Next order: #478 security audit → #476 POS UI failure → #357/#378 → #382 → remaining #192 → #33 release gate.

---

## Regression snapshot — 2026-12-31 02:35 +03:30

**Develop:** `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`  
**Deploy/Staging:** `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`  
**Compare:** DIVERGED; 985 ahead / 143 behind; merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`.

### Exact post-merge evidence for PR #472/#473
- PR #472 merged at `5881a5ec3282a35b2320aceb3249c89392dc9aa0`; added category sort-order editing and catalog CRUD/availability Browser scenario.
- PR #473 merged at `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`; adds fresh API reads after full reload for category name/order and item price/description/availability.
- Backend Quality #52853111644 PASS.
- Local Admin SPA Browser E2E #52853111613 PASS in Chromium and Firefox.
- Staging Admin SPA Auth E2E #52853111666 PASS; authentication only, not business/payment QC.
- Catalog scenario passed in both browsers: category create/rename/sort order; item create/edit; unavailable item retained in Admin and hidden from Storefront; re-enable restores visibility; category/item fields remain persisted after full page reload; synthetic item/category archive cleanup.
- Issue #471 CLOSED. #474 OPEN for full Quick Customer → POS selection → draft reload → UI invoice creation.

### Remaining release/acceptance gaps
- #378: Local Reorder PASS; Staging version alignment and deterministic synthetic QC pending.
- #382: Local lost-response retry PASS with same idempotency key and exactly one Receipt + active Allocation; Staging mock-data acceptance pending.
- #357: remaining Reorder contract/edge cases open.
- #192: remaining critical workflow matrix open; #474 is next Local-only child.
- #33: official Staging release/QC open; fresh owner cPanel Cron screenshot is required before dispatch.

No Staging package dispatch/deployment, migration, business/payment mutation, real SMS/payment or Production operation. Production FROZEN / NO TOUCH.

## Regression snapshot — 2026-12-31 01:55 +03:30

**Develop:** `89a2d0a86b8d658890be94f2992d533ef90f2385`  
**Deploy/Staging:** `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`  
**Compare:** DIVERGED; 982 ahead / 143 behind; merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`.

### Exact post-merge evidence for PR #469
- Backend Quality #52846029866 PASS.
- Local Admin SPA Browser E2E #52846029882 PASS in Chromium and Firefox.
- Staging Admin SPA Auth E2E #52846029951 PASS; scope is authentication only.
- Invoice SMS FakeSmsProvider scenario passed in both browsers: HTTP 200, sent state, count 1, zero cost, fake provider ID, no campaign association, safe message body, visible UI success.
- After voiding the synthetic invoice, the reloaded invoice preview did not expose the SMS action in either browser.
- Customer checkout/profile and checkout idempotency passed; Playwright customer checkout timezone is `Asia/Tehran` to match the product/server timezone.
- PR #469 merged at `89a2d0a86b8d658890be94f2992d533ef90f2385`; Issue #468 closed. #192 remains open.

### Remaining release/acceptance gaps
- #378: Local Reorder PASS; Staging version alignment and deterministic synthetic QC pending.
- #382: Local lost-response retry PASS with same idempotency key and exactly one Receipt + active Allocation; Staging mock-data acceptance pending.
- #357: remaining Reorder contract/edge cases open.
- #192: remaining critical workflow matrix open.
- #33: official Staging release/QC open; fresh owner cPanel Cron screenshot is required before dispatch.

No Staging package dispatch/deployment, migration, business/payment mutation, real SMS/payment or Production operation. Production FROZEN / NO TOUCH.

---

## Snapshot معتبر — 2026-12-31 00:46 +03:30 — Version gate و E2E revalidation

**Develop HEAD:** `57100fbc86699a9c9af62e24cfa9257697113023`  
**Deploy/Staging HEAD:** `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`  
**Compare:** DIVERGED؛ 980 ahead / 143 behind؛ merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`.

### شواهد و محدودیت‌ها
- Backend Quality #52834469096 برای SHA فعلی Develop PASS؛ آخرین PR #466 فقط docs بود، بنابراین Browser E2E با path filter مجدداً اجرا نشد.
- آخرین Local Browser E2E کددار #52832109099 روی SHA `796c17a2bdceb102233e1a525c103122f7027065` در Chromium/Firefox PASS؛ شامل Payment Link Fake callback، amount-changed، POS reorder، customer dossier، receipt lost-response retry، checkout idempotency، OTP/profile و Admin session.
- Staging Auth E2E #52832109122 فقط auth harness است؛ Staging business/payment QC نیست.
- #378 و #382 Local PASS هستند ولی Staging acceptance ندارند. تلاش قبلی Reorder در Staging به‌علت داده کاتالوگ غیرقابل سفارش و HTTP 429 نتیجه قطعی نداد و سفارش جدیدی ثبت نکرد.
- #192/#33 باز؛ Sprint 0 IN PROGRESS / NOT ACCEPTED.
- هیچ Staging dispatch/deploy/migration/business-payment mutation، SMS/پرداخت واقعی یا Production operation انجام نشد. Production FROZEN / NO TOUCH.

### گام بعدی
ادامه Local-only E2E coverage در #192 با fixture مستقل و سناریوهای باقی‌مانده؛ برای Staging فقط پس از تکمیل Release Gate #33 و نسخه هم‌تراز. پیش از هر Cron action باید تصویر تازه cPanel با command دقیق و schedule اصلی Staging backend poller ارائه شود.

---

## Snapshot معتبر — 2026-12-30 19:11 UTC — Fake Payment Link callback E2E PASS

**Develop HEAD:** `8ff4c90ae1d0cf538969a4ea78b2a074733f4ae5`  
**PR #460 current head:** `3d2d0796db1287da35fbe2ccb31fc0fabbfc0a59` (docs refresh after validated implementation)  
**Implementation code commit:** `3c8946133b74d8744bfd43413a0f120e47b7cae4`  
**Issue #458:** implementation/validation complete; PR pending merge  
**Issue #192:** OPEN  
**Sprint 0:** IN PROGRESS / NOT ACCEPTED

### Exact-head evidence
- Backend Quality #52819841149 — SUCCESS, 28/28 steps.
- Local Admin SPA Browser E2E #52819841152 — SUCCESS; full suite in Chromium and Firefox.
- Staging Admin SPA Auth E2E #52819841184 — PR-safe harness SUCCESS; credentialed Staging job SKIPPED.
- In both browsers, `payment-link-amount-changed` PASS: CTA hidden, start rejected HTTP 409, no Payment/attempt.
- In both browsers, `payment-link-fake-callback` PASS: actual public Payment Link start → Fake callback → server-side verification → paid state; public and Admin state matched; callback replay did not create duplicate Payment.
- No browser failures or 429 after the payment-start rate-limit key was scoped by IP + hashed link token.

### Implementation / regression coverage
- Fake callback route is registered only in local/testing; controller and PaymentService independently require environment local/testing and configured driver fake. Staging/Production are fail-closed.
- Fake provider uses 18-digit numeric trackId and compatible callback query contract.
- Callback inbox, provider identity, retry processing, server-side verification and settlement remain idempotent. Zibal provider path stays separate.
- Payment-start limiter remains 10/min per IP+link token hash.
- Feature tests cover success/exactly-once/replay, unknown/malformed IDs, environment/driver guards, amount mismatch, and disabled/cancelled/expired links.
- No migration, real provider, real payment/SMS, Staging mutation/deploy, or Production operation.

### Remaining release gates
- PR #460 still needs docs refresh, exact-head CI re-run and squash merge.
- Post-merge Develop CI must pass before closing #458.
- Issue #192 remains open until the broader E2E matrix and Gate #33/Staging QC are independently complete. Production remains FROZEN / NO TOUCH.

---

## Snapshot معتبر — 2026-12-30 18:38 UTC (PR #457 merged; post-merge CI PASS)

**Develop HEAD:** `8b3eefebe4efbe9517e63aa96c6ece844d0336f7`  
**PR #457:** MERGED (squash)  
**Issue #192:** OPEN  
**Next child task:** Issue #458 — Fake Payment Link callback, local/testing only.

### Post-merge exact Develop evidence
- Backend Quality #52814005404 — SUCCESS.
- Local Admin SPA Browser E2E #52814005409 — SUCCESS in Chromium and Firefox.
- Staging Admin SPA Auth E2E #52814005495 — SUCCESS; only protected `auth-session` profile (Admin login/dashboard/reload/session recovery/logout). No payment/SMS/business scenario ran.
- GitHub-hosted runner policy #52814005750 — SUCCESS.
- Local Browser logs explicitly show `payment-link-amount-changed` PASS in Chromium and Firefox: `amount_changed`, hidden payment action, HTTP 409 and no Payment created/attempted.

### Current E2E gap identified after merge
- Existing backend `PaymentLinkTest::test_public_payment_start_binds_the_payment_to_the_link_and_uses_server_order_amount` exercises Payment Link callback, server-side verification and settlement at Feature-test level.
- The current Fake provider is not compatible with that callback path for a browser success flow: it emits a non-numeric `FAKE...` authority and `Authority/Status` query fields, while the callback controller expects numeric `trackId`; PaymentService persists provider identity as `fake`, while the existing callback handler processes `zibal`.
- This is a Local Fake test-harness integration gap, not evidence of a live payment defect. No code change for this gap has been made yet.
- Issue #458 was created to implement an isolated local/testing-only fake callback path, retain callback inbox/idempotency and server-side fake verification, deny access outside local/testing, and add Browser E2E for success/replay/negative states.
- Issue #192 remains OPEN. No Staging package/build/deployment, migration, real payment/SMS, or Production operation occurred. Production remains FROZEN / NO TOUCH.

---

## Snapshot معتبر — 2026-12-30 18:28 UTC (PR #457 exact-head CI PASS)

**Develop HEAD:** `ff90408938f46a44992dd45820f1c5c2587ac46e`  
**PR #457 HEAD:** `f9426f13cd8d7210a72bbeeee042a97d2c1919f9`  
**PR:** https://github.com/telar-lab/otragh/pull/457  
**Issue:** #192 — OPEN

### شواهد exact-head
- Backend Quality #52812376689: SUCCESS.
- Local Admin SPA Browser E2E #52812376547: SUCCESS؛ سناریوهای موجود و Payment Link amount-changed در Chromium و Firefox اجرا شدند.
- Staging Auth harness #52812376533: SUCCESS در validation؛ authenticated Staging behavior در PR context عمداً اجرا/اثبات نشده است.
- GitHub-hosted runner policy #52812376512: SUCCESS.
- هر چهار نتیجه به SHA دقیق PR #457 متصل‌اند؛ این‌ها post-merge یا Staging QC نیستند.

### سناریوی جدید Payment Link
- ساخت فاکتور synthetic آنلاین با settlement deferred و بدون Payment اولیه.
- ایجاد Payment Link با SMS خاموش؛ تغییر مبلغ فاکتور از Admin API.
- بازکردن صفحه عمومی در Browser Context ناشناس مستقل از نشست Admin.
- تأیید وضعیت عمومی `amount_changed`، نمایش مبلغ جاری در برابر snapshot لینک، مخفی بودن CTA پرداخت، رد شروع پرداخت با HTTP 409 و صفر بودن payment attempts.
- نشست Admin در context اصلی حفظ می‌شود تا بررسی persisted state و cleanup مستقل از صفحه عمومی باشد.
- فقط Local isolated MySQL و fake providers؛ هیچ cookie/session/token/OTP ذخیره یا چاپ نمی‌شود.

### ریشه‌یابی و اصلاحات این PR
1. Exact head قبلی `33f478933922bcc125f64c27a406735153a67741` در Backend Quality و Staging Auth harness موفق بود، اما Local Browser E2E پس از بازکردن صفحه عمومی، در هر دو مرورگر برای Admin payment-link attempts پاسخ 401 گرفت.
2. شواهد failure فقط نشان‌دهنده از دست‌رفتن احراز هویت درخواست نهایی در همان Browser Context بود؛ باگ محصول یا علت ریشه‌ای session rotation اثبات نشد.
3. Harness اصلاح شد تا صفحه عمومی در Context ناشناس مستقل اجرا شود و Context احراز‌شده Admin برای بررسی نهایی باقی بماند. هیچ cookie یا session بین Contextها منتقل نمی‌شود.
4. یک failure قبلی نیز ناشی از غیرفعال بودن feature flag در Vite test runtime بود؛ `VITE_PAYMENT_LINKS=true` فقط در Local Browser E2E workflow تنظیم شد، نه در Production/Staging.

### وضعیت باقیمانده
- PR #457 OPEN و هنوز merge نشده است.
- #192 همچنان OPEN: Payment Link callback/server verification/Sandbox، replay/idempotency و amount mismatch منفی، SMS Mock، سایر گردش‌های حیاتی و Firefox warm-profile release transition باقی‌اند.
- Sprint 0 هنوز NOT ACCEPTED تا تکمیل #192، #378/#382 و Gate #33 با package identity و Staging QC.
- هیچ Staging package/deployment/migration/QC، پرداخت/SMS واقعی، backfill یا Production operation انجام نشده است. Production و `deploy/production` FROZEN / NO TOUCH هستند.

---

## Snapshot معتبر — 2026-12-30 15:31 UTC (پس از ادغام PR #448)

**Develop HEAD:** f16002cfc132c54b02e93b50e67d9f385e009be2
**PR #448:** MERGED؛ exact-head ee6caba10b921548e9d21e9e19654499da85c43f.
**Post-merge Develop:** Backend Quality #52780737185 PASS؛ Local Admin SPA Browser E2E #52780737070 PASS در Chromium/Firefox؛ Staging Auth harness #52780737183 PASS؛ hosted-runner policy #52780737192 PASS.
**Staging/Production:** هیچ dispatch/deploy/migration/QC انجام نشده؛ Production FROZEN / NO TOUCH.

### نتیجه دقیق regression

- Exact-head Backend Quality #52779986519 PASS: 508 tests / 3,292 assertions؛ dedicated MySQL/InnoDB gates PASS برای idempotency storage/replay (4 tests/22 assertions)، receipt concurrency (1/11)، payment reservation (1/9)، last-Owner revocation (1/5)، session persistence (2/14). مجموع این مجموعه‌ها: 517 tests / 3,353 assertions.
- Exact-head Local Browser E2E #52779986488 و post-merge #52780737070: Chromium و Firefox هر دو PASS؛ صفر failure مستقل.
- Staging Auth harness #52779986501 و post-merge #52780737183 PASS در syntax/policy validation؛ authenticated Staging Chromium/Firefox در PR context عمداً SKIPPED و این SKIPPED هرگز PASS رفتاری محسوب نمی‌شود.
- Runner policy #52779986611 و post-merge #52780737192 PASS.
- Reorder در هر دو مرورگر: option snapshot، delivery type، packaging، address، deferred settlement و new unsubmitted Draft حفظ شدند؛ source invoice unchanged/cancelled only in isolated fixture.
- Customer 360: identity، financial summary، invoice history، thermal preview و settlement/invoice tab navigation PASS؛ no customer/financial mutation.
- Receipt retry در هر دو مرورگر: first POST upstream 201 commit و response loss مصنوعی، POST دوم واقعی، همان idempotency key، دقیقاً یک Receipt و یک Allocation فعال با Payment معتبر.
- Workspace: سه POS tab مستقل، Draft recovery، session /me transient 401 recovery و logout cleanup PASS.
- Scroll: Chromium desktop pointer-drag و mobile touch-drag؛ Firefox desktop horizontal wheel؛ top scrollbar sync، document vertical scroll و no nested vertical scroll PASS.

### ریشه‌یابی شکست‌های superseded

- شکست retry در head اولیه ناشی از Race تست بود؛ تست پیش از مشاهده POST دوم، کلیدها را assert می‌کرد. اکنون منتظر پاسخ واقعی retry است.
- شکست Firefox Reorder ناشی از selector مبهم تست بود؛ شماره فاکتور به‌تنهایی یکتا نبود و تست ردیف مشتری دیگر را انتخاب می‌کرد. selector اکنون شماره فاکتور + نام مشتری + نام کالا را می‌سنجد و فقط یک ردیف یکتا را کلیک می‌کند. رفتار محصول تغییر نکرد.
- PR #447 در GitHub زنده OPEN/DRAFT بود؛ به‌عنوان مسیر جایگزین‌شده بسته شد، بدون merge. PR #448 مسیر canonical و merged است.

### Progress audit — 12 Admin/Finance workstreams

روش: میانگین حسابی هم‌وزن ۱۲ Issue canonical، برآورد محافظه‌کارانه بر اساس scope و Acceptance. این شاخص نه line coverage است و نه درصد کل محصول Otragh.

| Issue | پیاده‌سازی | پذیرش مبتنی بر شواهد | وضعیت |
|---|---:|---:|---|
| #269 | 75% | 65% | OPEN؛ submit-success draft cleanup، cap/TTL/warnings، non-POS workspace sections، corruption/expiry و Staging QC باقی |
| #270 | 100% | 100% | CLOSED؛ legacy online در legacy_online_unreconciled؛ بدون backfill |
| #358 | 70% | 30% | OPEN؛ IA/UX و provider/consent/mock acceptance باقی |
| #360 | 0% | 0% | OPEN؛ Adjustment/Credit/Debit ledger شروع نشده |
| #367 | 100% | 85% | CLOSED؛ پس از #363 revalidation semantics لازم |
| #372 | 70% | 40% | OPEN؛ Phase 1/2/2A/3/4A merged؛ write propagation، scoped DTO، route enforcement، branch/register scope، SoD و UI context باقی |
| #373 | 15% | 0% | OPEN؛ Shift/Z-report هنوز invoice total/payment_method را مبنا می‌گیرد |
| #374 | 100% | 100% | CLOSED |
| #376 | 0% | 0% | OPEN؛ Refund/Void immutable ledger شروع نشده |
| #378 | 90% | 75% | OPEN؛ Local Reorder PASS دو مرورگر؛ Staging version/migration gate باقی |
| #381 | 100% | 100% | CLOSED؛ browser scroll evidence |
| #382 | 90% | 75% | OPEN؛ backend fingerprint + MySQL concurrency و Local browser retry PASS؛ Mock/Staging acceptance باقی |

- **میانگین پیاده‌سازی: 67.5%.**
- **میانگین پذیرش مبتنی بر شواهد: 55.8%.**
- این پیشرفت Admin/Finance است، نه کل Otragh storefront/Academy/commerce. Sprint 0 هنوز NOT ACCEPTED چون full #192 coverage، #378/#382 Staging acceptance و #33 release/QC gate باقی است.

### وضعیت شاخه‌ها و release identity

- main: 6667cbd6a646752f4693eef88d5e6910615ce863
- develop: f16002cfc132c54b02e93b50e67d9f385e009be2
- deploy/frontend: eaf49a524fa6bbfb6c2e0cd4daf842338d518150
- deploy/staging و deploy/production: 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0
- Develop در قیاس با Staging/Production: 964 ahead / 143 behind، diverged؛ main در قیاس با develop: 839 ahead / 30 behind، diverged؛ deploy/frontend با develop common ancestor ندارد. هیچ sync/merge مستقیم انجام نشود.
- Staging manifest source: d00fe3924e74dfe21c14129ae89a64cd772fa9f2، build #52346956274، built_at 2026-12-28T17:25:37Z. Release candidate فعلی Develop هنوز به Staging منتشر نشده.
- Branch protection روی شاخه‌های canonical غیرفعال است؛ governance exception ثبت شود و ادعای enforcement نشود.

### ترتیب بعدی

1. #192: customer login، guest cart merge، checkout exactly-once، payment-link/callback Sandbox، SMS Mock و warm-profile Firefox.
2. #372: write path business ownership، scoped customer/order projections، route/service allow/deny، branch/register scope، SoD و UI business context.
3. سپس #360 → #376 → #363 → #367 revalidation → #373/#362 → #368.
4. Sprint 2 #366 → #374 و #358 → #359؛ Sprint 3 #370 → #369؛ Sprint 4 #371؛ Sprint 5 #352 و final #192/#33.
5. Staging فقط از Gate #33 پس از package identity، exact-SHA preflight، مجوز مالک و QC. Production همچنان FROZEN / NO TOUCH.

---
## Snapshot معتبر — 2026-12-30 12:20 UTC (پس از PR #420/#421/#422 و بازگشایی #382)

**Develop HEAD:** `c1e878c13a89512067738184c85042bf67ca5dce`  
**deploy/staging HEAD:** `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`  
**Post-merge Backend Quality:** run #52746069889 — SUCCESS، 22/22 مراحل.  
**Trusted Develop E2E:** run #52744430869 (rerun job #163251258603 روی Develop SHA بالا) — workflow FAILURE فقط به‌دلیل سناریوی مستقل Reorder در #378؛ نتایج هر سناریو جداگانه ثبت شده‌اند.  
**Staging release/deployment:** انجام نشده؛ Production FROZEN / NO TOUCH.

### وضعیت Issueها و PRهای اخیر
- **#269 — CLOSED / COMPLETED.** Workspace/POS draft persistence، isolation، close cleanup و logout/session cleanup در Chromium و Firefox PASS شده‌اند.
- **#374 — CLOSED / COMPLETED.** PR #414 merged؛ exact-head CI #52742335871 و post-merge CI #52742841261 PASS.
- **#367 — CLOSED / COMPLETED.** PRهای #408/#412 و post-merge CI #52734312360/#52734884068 PASS.
- **#381 — CLOSED / COMPLETED.** PR #421 merged at `01aa3d439def099e1f981acd93c1334090495dbb`; trusted run #52744430869 rerun روی Develop فعلی تمام سناریوهای مستقل #381 را PASS کرد: Chromium desktop pointer-drag، Chromium mobile touch-drag، Firefox desktop horizontal wheel/keyboard fallback، scrollbar sync، document-level vertical scroll و no nested vertical scroll. Workflow کلّی به علت #378 fail شد، نه #381.
- **#270 — OPEN / IMPLEMENTATION MERGED.** PR #420 merged at `2d6eab4208851ceb68d3d0b31120124aa2ae8d67`; exact-head CI #52743823476 و post-merge CI #52744562886 PASS. Legacy POS-online بدون Payment ledger اکنون bucket مستقل `legacy_online_unreconciled` دارد و از بدهی/وصول قطعی جداست. هیچ backfill یا تغییر داده تاریخی انجام نشده است. Staging acceptance و بررسی کامل reconciliation هنوز لازم است.
- **#378 — OPEN / DEVELOP IMPLEMENTATION MERGED / STAGING VERSION GATE.** PR #418 merged at `26309ade5afb4b8129d7050941fac9b121268a87`; exact-head CI #52741663647 PASS. PR #422 برای hydrate کردن MenuItem جاری با ID پیش از availability check merged at `c1e878c13a89512067738184c85042bf67ca5dce`; exact-head CI #52745251507 و post-merge CI #52746069889 PASS. Trusted Reorder همچنان fail-closed است، اما علت واقعی در نسخه Staging مشخص شد: `deploy/staging` در `OrderService::createPosOrder()` گزینه‌های POS را با `options => []` دور می‌اندازد و migration `2026_12_30_071500_add_pos_fulfillment_snapshot_to_orders.php` را ندارد. Develop گزینه‌ها را validate و snapshot می‌کند. این شکست version/deployment gate است؛ تست یا fail-closed تضعیف نمی‌شود.
- **#382 — REOPENED / BACKEND IDEMPOTENCY GAP.** ممیزی سورس نشان داد frontend attempt key پایدار دارد، اما backend در replay فقط customer_id را تطبیق می‌دهد و same key + different payload را بی‌صدا replay می‌کند. تست‌های جدید در PR #424 draft اضافه شده‌اند؛ exact-head CI باید red را اثبات کند، سپس request fingerprint پایدار در backend پیاده شود. PR #424 فعلاً test-first و unmerged است.
- **#423 — CLOSED / DUPLICATE.** هیچ تغییری از آن merge نشده؛ مسیر واحد #422 نگه داشته شد.

### وضعیت Trusted E2E دقیق
Run #52744430869 پس از merge PR #422 با checkout واقعی `origin/develop` روی SHA `c1e878c13a89512067738184c85042bf67ca5dce` اجرا شد. Chromium و Firefox workspace/logout و تمام #381 scroll checks PASS شدند؛ Reorder در هر دو مرورگر fail شد. بررسی read-only سورس `deploy/staging` ثابت کرد نسخه Backend قدیمی، option snapshots را در POS نمی‌نویسد؛ بنابراین منبع سفارش مبنا فاقد گزینه اجباری است و Reorder مطابق طراحی fail-closed می‌شود. هیچ پرداخت، SMS یا Refund اجرا نشد.

### Sprint ledger / ترتیب جاری
1. **Sprint 0.2 — #378:** کد در Develop و CI سبز؛ Staging acceptance تا package مجاز شامل POS option persistence و migration fulfillment مسدود است.
2. **Sprint 0.4 — #270/#382:** classification #270 merged؛ تکمیل backend idempotency fingerprint در #382 فعال و در PR #424 test-first است. این مورد قبل از پذیرش نهایی #270 تکمیل شود.
3. **Sprint 0.5 — #192:** پس از تثبیت #378/#270/#382، تکمیل browser coverage مستقل برای invoice/customer/catalog، customer auth/account، guest-cart merge، exactly-once checkout، payment-link sandbox/mock و SMS mock.
4. **Sprint 0.5 — #33:** فقط پس از تکمیل Sprint 0، exact-head/post-merge CI، manifest/source/package identity، read-only payment preflight و approval مقید به package SHA، Staging release/QC طبق runbook. ابزار متصل dispatch دستی workflow را انجام نمی‌دهد؛ مسیر رسمی GitHub Actions UI باقی است.
5. **Sprint 1:** #364 → #372 → #360 → #376 → #363 → #367 (بسته) → #373/#362 → #368. تا پایان Sprint 0 و release acceptance وارد #373 نشوید.

**Handoff:** در ادامه ابتدا PR #424 و runهای آن، Develop HEAD، #378/#270/#382/#192/#33 را refresh کنید. PRهای #420/#421/#422 و issueهای #269/#374/#367/#381 تکرار نشوند. هیچ Staging/Production deployment، backfill، real payment/refund یا SMS انجام نشده است.

---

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

# Otragh Admin & Finance Audit — Sprint / Regression Report

**Snapshot:** 2026-12-30  
**Repository:** `telar-lab/otragh`  
**Active PR:** [#387](https://github.com/telar-lab/otragh/pull/387)  
**Base:** `develop`  
**Initial code baseline head:** `c535f3496aaa35c5c513252e52edd26c247f2ca3`  
**Develop base:** `1c01447c70feec621f14e3c7c315daecfb8f50a1`

## Executive status

- Overall remediation progress across the 12 tracked workstreams: **46.7% implementation progress (estimated, equally weighted by issue)**.
- Evidence-backed acceptance progress is lower: **approximately 38–40%**. Code present is not equivalent to user-acceptance completion; staging/browser/device evidence remains outstanding.
- PR #387 is **OPEN / DRAFT / unmerged**, 77 changed files, 73 commits.
- Initial code-baseline Backend quality workflow on `c535f3496aaa35c5c513252e52edd26c247f2ca3`: **PASS**. All 22 quality steps passed, including frontend type-check, unit tests, production build, backend quality, MySQL/InnoDB idempotency/replay, payment concurrency, Admin session persistence, and dependency audit.
- Initial code-baseline Staging Admin SPA workflow: E2E harness syntax validation **PASS**; authenticated Chromium/Firefox against Staging **SKIPPED** because the pull-request workflow has no Staging credentials. This is not a browser E2E pass.
- A previous Backend quality run (#52614621913) failed at an older head `5db12fc18b2de9c8ffb96d966cf7569422019887` with TypeScript parser errors. It is superseded by the successful exact-current-head run #52617793703; do not report the old failure as current.
- No merge, Staging deployment, Production deployment, real SMS, real payment/refund, or Production data mutation was performed in this snapshot.

## Workstream progress

Percentages are conservative implementation estimates against the tracked acceptance scope. “Acceptance evidence” is separate and remains incomplete unless explicitly stated.

| Issue | Workstream | Implementation | Acceptance / regression status | Current truth |
|---|---|---:|---|---|
| #269 | Multiple independent Admin/POS workspace tabs | 75% | Partial; real authenticated refresh E2E not yet run | Versioned user-scoped tab registry and active tab persistence added; per-tab POS drafts remain isolated. Need real refresh test with 2–3 tabs, close/logout cleanup and corruption/expiry cases. |
| #270 | Customer receipt allocation / invoice financial ledger | 65% | Partial | Multi-invoice allocation UI and amount normalization are in the bundle; legacy invoices without authoritative Payment/Receipt evidence still require safe classification/reconciliation. Reversed receipt/allocation and partial-payment semantics require dedicated closure. |
| #358 | Marketing campaign / SMS template information architecture | 70% | Partial | Campaign title and template name separation is included. Provider-specific promotional vs service-line/template requirements and end-to-end send preview remain to verify; no real SMS test. |
| #360 | Editing settled invoices with adjustment ledger | 0% | Not started | Must implement auditable debit/credit adjustments and customer credit; never rewrite historical settlement silently. |
| #367 | Actual tender method in financial reports | 60% | Partial | Report logic uses actual Payment/CustomerReceipt events in the bundle. Needs post-merge reconciliation tests across partial payments, unknown providers, reversals, refunds and date boundaries. |
| #372 | Role-based access control | 0% | Not started | Owner, manager, accountant, cashier and operator permissions remain open; backend authorization must be authoritative, not UI-only. |
| #373 | Shift / Z-report based on actual collections | 15% | Not implemented | Design/audit groundwork only. Shift/register identity and immutable financial-event reconciliation are still required. |
| #374 | Customer directory, unknown gender, churn and financial columns | 50% | Partial | Unknown gender handling and some directory/report pagination changes are included. Churn definitions, cohort/summary metrics and accountant-grade customer financial views remain. |
| #376 | Refund versus void and immutable refund ledger | 15% | Not implemented | Audit/design groundwork only. Refund must be a separate financial event with provider evidence and linkage; void must not masquerade as refund. |
| #378 | Faithful reorder of options and fulfillment data | 45% | Partial / fail-closed safety guard added | Option snapshots, backend ownership/required/max-selection validation and current catalog pricing are included. Reorder now blocks when delivery type or packaging snapshots are unknown instead of silently converting to pickup. API mapping/persistence for delivery type, packaging, address/date/slot and real POS acceptance still need completion. Prior payment must never be copied. |
| #381 | Scroll/touch behavior and browser regression | 65% | Partial | CSS touch-pan and source-level regression coverage are included. Actual Chromium/Firefox and iOS/Android touch/drag validation is still required; harness syntax success is not gesture validation. |
| #382 | Customer receipt idempotency on retry | 100% | Merged / CI passed | Implemented and merged via PR #383. Stable idempotency across retry/refresh in the same tab and multi-invoice allocation groundwork are in develop. |

**Calculation:** arithmetic mean of the 12 implementation estimates above = **46.7%**. This is a planning indicator, not a measured percentage of lines or tests. Evidence-backed acceptance is estimated at 38–40% because multiple flows have not been exercised against Staging or physical mobile devices.

## Pull request register

| PR | State | Current assessment |
|---|---|---|
| #383 | MERGED | Receipt idempotency / multi-allocation tranche merged. |
| #353 | CLOSED, not merged | Superseded/conflicting path; do not count as delivered. |
| #380 | OPEN | Sprint 0 documentation PR remains unmerged; reconcile its content with this current snapshot before merge. |
| #387 | OPEN / DRAFT | Consolidated implementation PR; exact-head Backend quality PASS; Staging-auth browser E2E skipped; remains unmerged. |

## Sprint plan

### Sprint 0 — Stabilize Admin entry and safe financial operations
**Status: implementation in progress; not accepted.**

- [x] Receipt idempotency/retry foundation merged (#382 / PR #383).
- [x] Multi-invoice allocation implementation added to PR #387.
- [x] Touch-scroll CSS/source regression coverage added to PR #387.
- [x] Versioned workspace registry and per-tab draft restoration added to PR #387.
- [x] Option snapshot mapping and server-side validation added to PR #387.
- [ ] Verify legacy invoice classification and full-amount receipt submission without Production writes.
- [ ] Complete reorder fulfillment fidelity (address, delivery date/slot, notes, packaging and channel); never copy prior payment.
- [ ] Run authenticated Staging Admin E2E and real desktop/mobile interaction tests.
- [ ] Merge only after exact-head checks, review, evidence and release gates are green.

### Sprint 1 — Finance integrity and accountant-grade controls
- [ ] #360: settled-invoice Adjustment/Credit/Debit ledger with audit trail.
- [ ] #376: separate immutable refund and void events; provider evidence and reversal accounting.
- [ ] #367: reconcile tender reporting to immutable payment/receipt/refund events.
- [ ] #373: shift/register model and Z-report from actual tender events.
- [ ] #270: complete legacy classification, reversed allocation behavior and customer debt/credit ledger.

### Sprint 2 — Roles, customer intelligence and marketing operations
- [ ] #372: backend-enforced RBAC and role-specific capabilities.
- [ ] #374: customer directory, unknown gender, churn/cohort logic and financial summaries.
- [ ] #358: finish campaign/template UX and verify SMS.ir service/promotional line constraints without sending real SMS in tests.

## Regression matrix — mandatory before acceptance

1. **Workspace/POS:** open 2–3 POS tabs with different customers, products, options, discounts and payment modes; refresh; verify each tab and active tab restore independently; close one; refresh; verify it remains closed; logout/user switch; expired/corrupt storage fallback.
2. **Reorder:** reorder old orders with options and all fulfillment variants; verify options are either faithfully restored or explicitly blocked; validate required/max selections and current price on backend; verify address/date/slot/notes/packaging; verify old payment, receipt, refund and invalid coupon are not copied.
3. **Receipts:** Persian/Arabic/English digits; Rial/Toman configuration; exact full amount and partial amount; multi-invoice allocation; over-allocation rejection; timeout/retry/refresh with same idempotency key; duplicate click; cross-customer isolation; reversed receipt/allocation excluded from active balance.
4. **Legacy invoices:** classify missing financial evidence as Unknown, never infer Paid from legacy payment_method; verify allowed reconciliation and receipt behavior in isolated Staging fixtures only. No Production mutation/backfill.
5. **Reports:** cash/card/online/provider-unknown/mixed tender; payment and receipt timestamps; partial payment; reversed allocation; refund/void; date and shift boundaries; no duplicate manual_receipt aggregation.
6. **Marketing/SMS:** campaign title independent from template name; preview exact payload; provider line/template eligibility; fake provider only in CI; never send real SMS in tests.
7. **Tables/scroll:** vertical document scroll, horizontal table pan, touch momentum, drag, sticky headers, top-scroll synchronization, pagination counts; Chromium/Firefox desktop and mobile viewport; physical iOS/Android verification remains a manual gate.
8. **RBAC:** direct API authorization tests for every role and forbidden action; UI visibility is not a security boundary.
9. **Financial integrity:** immutable ledger, audit history, idempotency, concurrent requests, decimal/unit normalization, no silent mutation of settled invoices.

## Next execution order

1. Keep PR #387 Draft while reviewing current exact-head diff and all acceptance gaps.
2. Complete #269/#270/#358/#367/#374/#378/#381 implementation and add missing tests; re-run all workflows on the new exact head.
3. Resolve the legacy receipt / reversed allocation / partial payment findings before claiming financial correctness.
4. Split or sequence #360/#376/#373/#372 into independently reviewable PRs with schema, migration, API, authorization, UI, tests and rollback evidence.
5. Run authenticated Staging E2E and smoke only after CI passes; deploy Staging only. Production remains frozen.
6. Merge to develop only after required gates pass; deploy Staging via the authorized cPanel workflow and record deployed package SHA. Never treat a skipped deployment/E2E as PASS.

## Standing reporting rule for every subsequent task prompt

At the **end of every next execution prompt/mission**, include a section titled **Sprint & Regression Snapshot** with:
- current sprint and task scope;
- overall implementation and evidence-backed acceptance percentages;
- percentage per affected Issue and PR;
- completed / in-progress / blocked / not-started items;
- exact current branch, PR, head SHA, CI run IDs and pass/fail/skipped status;
- regression tests run, not run, and results;
- staging/production safety status;
- next ordered tasks and dependencies.

At the end of each work session, update this report, GitHub Issues/PR descriptions or comments, the relevant repository docs, and the Otragh Notion Execution Control & Continuity Log. Do not mark an item complete without evidence.

## Safety boundary

Production must remain untouched. No real SMS, payment, refund, settlement, data backfill or operational mutation may be used for tests. Use isolated CI fixtures and authorized Staging only.

## PR-level progress register (2026-12-30)

| PR | Progress | State / interpretation |
|---|---:|---|
| #383 | 100% | Merged; receipt idempotency tranche delivered to develop. |
| #353 | 0% delivered by this PR | Closed without merge; superseded path. Its intended surviving work is tracked in #387 and must not be double-counted. |
| #380 | 65% | Documentation tranche is present in its branch but remains OPEN/unmerged and its snapshot is stale relative to current #387. Do not treat it as current source of truth. |
| #387 | 75% implementation | Consolidated Admin/Finance code and tests are present; exact-head CI is green, but Staging-authenticated E2E, manual browser/device QA, several feature gaps and merge/deploy gates remain. |

## Latest exact-head CI after report commit

- PR head after adding this report: `d997edf71f7cd3c4a07c36a0312c1b9c37b633c7`.
- Backend quality run [#52629063030](https://github.com/telar-lab/otragh/actions/runs/52629063030): **PASS, all 22 steps**. The completed steps include frontend type-check, unit tests, production build, backend quality, MySQL/InnoDB idempotency/replay, payment reservation concurrency, Admin session cookie persistence and dependency audit.
- Staging Admin SPA run [#52629063019](https://github.com/telar-lab/otragh/actions/runs/52629063019): harness syntax validation **PASS**; authenticated Chromium/Firefox Staging E2E **SKIPPED** because Staging credentials are unavailable in pull_request context.
- This is the latest exact-head result at the time of this update. Any subsequent code or documentation commit changes the head and requires a fresh exact-SHA check.


## Latest code + exact-head regression update — 2026-12-30 (supersedes earlier same-day snapshot)

- Latest PR head: `55a5a98ed47c758ff57dc488d2c596e69890d978`.
- Backend quality run [#52630745161](https://github.com/telar-lab/otragh/actions/runs/52630745161): **PASS, all 22 steps**. Frontend type-check, unit tests, production build, backend quality, MySQL/InnoDB idempotency/replay, payment concurrency, Admin session persistence and dependency audit all passed.
- Staging Admin SPA run [#52630745195](https://github.com/telar-lab/otragh/actions/runs/52630745195): E2E harness syntax **PASS**; authenticated Chromium/Firefox Staging E2E **SKIPPED** because the pull_request workflow has no Staging credentials. No claim of authenticated Staging browser acceptance.
- #374 advanced to **50% implementation** after fixing the demo-mode customer form to reset gender to unknown, with regression coverage for API and demo creation paths.
- #378 revised to **45% implementation** after source inspection found the Admin API mapper/create contract and backend POS service do not fully round-trip delivery type, packaging, address and schedule metadata. Reorder now fails closed if delivery type or packaging cannot be restored; full persistence/mapping remains open.
- Recalculated overall implementation across the 12 tracked workstreams: **46.7%** (equal-weight conservative estimates). Evidence-backed acceptance remains approximately **40%** because authenticated Staging E2E and physical-device regression are outstanding.
- Current branch refs verified: `develop=1c01447c70feec621f14e3c7c315daecfb8f50a1`; `deploy/staging=3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`; `deploy/production=3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`. No merge or deployment occurred; Production untouched.


## Latest PR head verification before this report synchronization — 2026-12-30

- PR #387 head: `9ef6809c50ceab3c2ca81cf67ff7cc6efc1e018a`; 77 changed files, 73 commits (2,830 additions / 720 deletions). State: OPEN / DRAFT / unmerged.
- Exact-head Backend quality [#52631279771](https://github.com/telar-lab/otragh/actions/runs/52631279771): **PASS, all 22 steps**. This exact PR head passed type-check, unit tests, production build, backend quality, MySQL idempotency/replay, payment concurrency, Admin session persistence and dependency audit.
- Exact-head Staging Admin SPA [#52631279762](https://github.com/telar-lab/otragh/actions/runs/52631279762): workflow **SUCCESS**; E2E harness syntax **PASS**; authenticated Chromium/Firefox Staging E2E **SKIPPED** (no Staging credentials in pull_request context).
- This report synchronization itself advances the PR head; the new report-only head must receive its own exact-SHA CI check before merge. No code change is implied by this report-only commit.


## Exact-head CI confirmation — 2026-12-30 (continuation)

The previously pending exact-head checks for PR #387 head `f1339d6f45b1eeeb56abb3175310b91ccd864373` have now completed:

- Backend quality run [#52631769767](https://github.com/telar-lab/otragh/actions/runs/52631769767): **SUCCESS — all 22 quality steps passed**, including GitHub-hosted runner policy, fail-closed Staging release gate, committed-secret scan, ephemeral MySQL readiness, frontend type-check, frontend unit tests, production build, backend quality, MySQL/InnoDB idempotency/replay, payment reservation concurrency, Admin session cookie persistence, and production dependency audit.
- Staging Admin SPA run [#52631769811](https://github.com/telar-lab/otragh/actions/runs/52631769811): **workflow SUCCESS**; E2E harness syntax validation **PASS**; authenticated Chromium/Firefox Staging E2E **SKIPPED** because pull_request context has no Staging credentials. This is not authenticated browser acceptance.
- This confirms CI for `f1339d6f45b1eeeb56abb3175310b91ccd864373` only. Any subsequent commit, including this documentation synchronization, requires new exact-head CI.
- PR #387 remains OPEN / DRAFT / unmerged. No Staging or Production deployment; Production remains FROZEN / NO TOUCH.

### Immediate continuation / blocking work

1. Continue #378 from the API contract and persistence gap: preserve `delivery_address`, delivery date/slot, `order_type`, packaging, delivery fee and notes through API DTO → validation → backend persistence/resource → frontend mapper → POS draft/reorder. Do not invent semantics or reuse payment/receipt/discount history. Add database-backed and API round-trip tests plus invalid/legacy-data fail-closed cases.
2. Prove independent POS drafts in #269 with a behavioral authenticated browser test across 2–3 tabs, refresh, tab close, logout/user isolation and corrupted/expired storage.
3. Reconcile #270/#367 financial event semantics (partial allocation, reversals, legacy unknown tender, date boundaries) before claiming finance acceptance.
4. Run authenticated Staging Chromium/Firefox E2E only through the trusted Develop/Staging workflow after merge/release gates; physical touch/drag QA remains separate. No Staging dispatch is authorized by this snapshot.
5. Keep #360/#372/#373/#376 in their planned independently reviewable workstreams; no silent settlement edits, refund/void conflation, UI-only RBAC or order-total-based Z reconciliation.

**Current accepted evidence boundary:** exact-head CI green; authenticated Staging E2E not run; Sprint 0 not accepted; no merge/deployment; Production untouched.


## 2026-12-30 — Continuation checkpoint: fulfillment persistence and scroll E2E

- PR [#390](https://github.com/telar-lab/otragh/pull/390) was merged to `develop` after exact-head Backend quality run [#52701856853](https://github.com/telar-lab/otragh/actions/runs/52701856853) passed. Merge commit: `56df3725c2e0861827957762fe5a83abfbf3e722`. It adds persisted POS delivery type, packaging type/fee, delivery-address snapshot, optional schedule metadata and server-side inclusion of packaging fee in order total.
- #378 remains OPEN / NOT ACCEPTED. Existing option snapshot mapping and server-side option validation are present in develop, but complete reorder E2E, legacy/invalid-option behavior, end-to-end fulfillment restoration, and authoritative packaging-price configuration still need evidence. PR [#392](https://github.com/telar-lab/otragh/pull/392) added an API-level create/persistence regression test and merged after exact-head Backend quality PASS (#52702346037); merge commit `f52fa382a795be1d660368be27b91dacf8ef796f`.
- Post-merge Staging Admin SPA run [#52701275588](https://github.com/telar-lab/otragh/actions/runs/52701275588) failed in the vertical-wheel assertion after Chromium workspace-tab checks passed. Root cause: the test inspected `document.scrollingElement`, but Admin uses its `main` element (`max-h-screen overflow-y-auto`) as the page-level scroll container. This was an assertion target/geometry issue, not evidence that the table itself needs nested vertical scrolling.
- PR [#391](https://github.com/telar-lab/otragh/pull/391) corrected the test to inspect the Admin `main` scroll owner and reacquire table geometry after resetting the page shell. Exact head `c55e97204614f9880340dadb7c75ceef8723d677` passed Backend quality run [#52702478930](https://github.com/telar-lab/otragh/actions/runs/52702478930) and merged at `7130b5e5b2d614f029ccfee3985e2ded5072e37e`. PR-context Staging SPA workflow [#52702479008](https://github.com/telar-lab/otragh/actions/runs/52702479008) passed harness checks but skipped authenticated Staging E2E. Post-merge trusted Develop Backend quality [#52702880867](https://github.com/telar-lab/otragh/actions/runs/52702880867) is still IN PROGRESS. Staging Admin SPA E2E [#52702880862](https://github.com/telar-lab/otragh/actions/runs/52702880862) FAILED only at Firefox desktop horizontal mouse-drag: Chromium desktop/mobile table checks and Chromium authenticated Admin login/dashboard/reload passed; Firefox workspace-tab flow passed. PR [#395](https://github.com/telar-lab/otragh/pull/395) changes Firefox desktop to native horizontal wheel validation while preserving Chromium drag and mobile touch drag.
- #381 remains OPEN pending successful post-merge trusted Chromium/Firefox E2E and real-device touch gesture verification. PR #391 is merged; acceptance remains blocked on post-merge runtime evidence.
- No Staging release/deployment has occurred. Production remains untouched.


---

## Superseding snapshot — 2026-12-30 12:50 UTC

### Repository and CI

- Develop HEAD: `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`.
- PR #424 merged: [receipt idempotency payload binding](https://github.com/telar-lab/otragh/pull/424).
- Exact PR head `54eeece400e60ceb925c889599930e5522578bc1`, Backend Quality run [#52750169505](https://github.com/telar-lab/otragh/actions/runs/52750169505) SUCCESS. All 23 job steps passed, including frontend typecheck/unit/build, backend tests, MySQL idempotency/replay, dedicated two-process receipt concurrency, payment reservation concurrency, Admin session persistence and dependency audit.
- Post-merge Develop run [#52752546813](https://github.com/telar-lab/otragh/actions/runs/52752546813) SUCCESS; all required steps 1–23 passed, including MySQL receipt concurrency, payment reservation concurrency, Admin session persistence and dependency audit.
- No Staging release/deployment or Production activity.

### Issue state and ordered work

- #382: implementation merged; remains open pending post-merge Develop CI and applicable mock/Staging acceptance.
- #364: next Sprint 1 task. Proposed ADR-020 is in `docs/decisions/020-financial-core-domain-architecture.md` on branch `docs/364-financial-core-domain-adr`. It is explicitly PROPOSED, not an accepted architecture or implemented ledger.
- #372 → #360 → #376 → #363 → #367 → #373/#362 → #368 remains the canonical Sprint 1 order. #367 is already closed; its tender semantics must still be regression-checked against later financial model changes.
- #373 was re-audited but no premature code patch was started. Current ShiftService still uses invoice totals/payment_method for tender, refunds=0, net_sales=gross_sales; reliable register/shift attribution is absent. It must wait for upstream event and refund models.
- #269/#367/#374/#381 closed with evidence. #378 remains open for Staging runtime acceptance. #192/#33 remain open; no Staging package has been dispatched. #270 is closed after the legacy-online classification slice; this does not close the broader accounting architecture.

### ADR-020 design baseline

- `Order` remains the current sales-document aggregate until a specific workflow justifies a separate Invoice entity.
- Payment, CustomerReceipt, Allocation, Refund, Void, Credit, Adjustment and Journal Posting are distinct.
- A manual receipt is counted once at receipt level; child Payment rows linked through allocations are not separately counted as cash events.
- Reversed receipt/allocation is not automatically a cash refund.
- Register context must be explicit; no inference from order creation time, payment intent or current operator.
- Financial unknown/legacy events remain in a reconciliation bucket.
- Amount unit semantics must be audited before conversion; current integer values must not be reinterpreted.
- Proposed double-entry invariants, KPI dictionary, migration/rollback strategy, Mermaid domain/event-flow diagrams and test matrix are recorded in ADR-020.

### Regression status

- Receipt idempotency changed-payload regression: PASS on PR exact head; concurrent identical MySQL retries: PASS.
- Legacy receipt row replay fallback: PASS.
- Post-merge Develop MySQL concurrency gate: PASS in run #52752546813.
- Staging authenticated E2E, full Reorder runtime acceptance, #192 critical-flow coverage and #33 release QC: NOT RUN / NOT ACCEPTED in this checkpoint.
- Production remains FROZEN / NO TOUCH; no real financial operation, SMS, backfill or deployment.



---

## Superseding architecture checkpoint — 2026-12-30 12:57 UTC

- PR #426 merged ADR-020 at `bc04a2ab2b7854f470821b93025ae81e6b4fc7ea`; exact-head Backend Quality #52754223743 SUCCESS. The ADR defines accepted financial domain boundaries and invariants only; no runtime ledger/refund/adjustment/multi-business implementation was introduced.
- Follow-up PR #428 changes ADR-020 status to Accepted design baseline and updates the Sprint Plan with the corrected dependency order. Its exact-head CI is pending at this checkpoint.
- PR #427 / #372 proposes ADR-021 RBAC. Exact head `57a017b8ed79f222d141f6a3ad49d58b50f38253`; Backend Quality #52754379761 was in progress at checkpoint. It must remain gated on ADR-020 and must not be interpreted as runtime access control.
- Next runtime order: #372 design acceptance → #360 adjustment-backed invoice editing → #376 refund/void/credit separation → #363 partial/reversal reconciliation → #367 regression verification → #373/#362 register and Z-report event accounting → #368 customer statement.
- Sprint 0 release gates #378/#192/#33 remain open. Staging manifest source is `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` (build run `52346956274`), while Develop was `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`; no Staging package dispatch or deployment occurred.
- Production remains FROZEN / NO TOUCH. No real financial operations, SMS, backfill, or Production mutation.


---

## Superseding RBAC / Browser E2E checkpoint — 2026-12-30 13:06 UTC

- PR #427 merged ADR-021 RBAC design at `e6e3ea24218c0327a2d764c375ed10fbb351da05`; exact-head Backend Quality #52755654216 SUCCESS on `57674b0f50a545d5a5ae4bb30e644b217867252c`. Design includes role-permission matrix and all current Admin API route/controller mappings. No runtime RBAC schema or middleware was introduced.
- Issue #372 remains open for implementation of the canonical permission registry, membership/role/permission schema, audited grants, service-level default-deny enforcement and direct API allow/deny tests.
- PR #430 / #192 latest observed head `63a41cda84422520235d5bbf7316a082f78a51bb`: local Admin SPA E2E #52755864037 IN_PROGRESS; Backend Quality #52755863994 IN_PROGRESS; Staging harness #52755863974 SUCCESS; runner policy #52755864172 SUCCESS. A prior local run on `a738b3b3...` failed because the test identifier was not a supported Admin login trigger; the screenshot confirmed customer OTP mode. Later commits corrected the synthetic login trigger. Do not mark the latest run green until its exact-head browser result completes.
- PR #431 / #428 finance UX protocol #52755799325 IN_PROGRESS. No participant research is claimed; role-based task walkthroughs remain a human validation gate.
- Staging remains on package source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No release or behavioral Staging acceptance.
- Next: complete #192 local Admin E2E, implement #372 backend RBAC test-first, then #360/#376/#363 and dependent reporting. Production remains FROZEN / NO TOUCH.


## Correction — UX protocol and latest E2E evidence — 2026-12-30 13:09 UTC

- PR #431 / #428 merged the finance UX validation protocol at `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`; exact-head Backend Quality #52755799325 SUCCESS. Human role-based walkthroughs have not occurred; issue #428 remains open.
- PR #430 / #192 latest observed head `5f8a490e81b3cb50ad905d3784101d4800f28059`: Local Admin SPA E2E #52756541129 IN_PROGRESS, Backend Quality #52756541208 IN_PROGRESS, Staging harness #52756541157 SUCCESS and runner policy #52756541149 SUCCESS. Previous exact head #52755864037 failed at Admin login with HTTP 500; diagnostic steps were added in subsequent commits. Current exact-head browser result is pending.
- PR #433 / #372 permission catalog tranche latest head `a13dc74c87ba18a946090bbb8bb051ac46e61a32`; Backend Quality #52756672581 IN_PROGRESS. No RBAC runtime enforcement yet.
- PR #432 docs handoff exact head `64b6782e0ffd52b9e70e367c003bd4dede536336`, Backend Quality #52756240059 SUCCESS; this follow-up records the later #431 merge and exact latest run states.


---

## Superseding regression and delivery checkpoint — 2026-12-30 16:42 Asia/Tehran

### Exact repository baseline
- Develop HEAD: `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`.
- ADR-020 / #364 and ADR-021 design / #427 are merged design baselines. Runtime RBAC is not yet complete.
- PR #433 / #372 latest exact head: `26f70207d3e5966e335e0557bd01b041952b776e`; Backend Quality #52757571836 is **IN_PROGRESS**. Earlier runs on superseded heads were cancelled and are not acceptance evidence.
- PR #430 / #192 exact head: `a843f314dd94de708b24daf5805dd3d3de4f8e26`; Local Admin SPA Browser E2E #52757102387 and Backend Quality #52757102411 are **IN_PROGRESS**. Staging Auth E2E syntax/harness #52757102393 and hosted-runner policy #52757102377 are **SUCCESS**. The browser suite has not reached its Playwright test step yet at this checkpoint.
- PR #432 documentation branch current head before this update: `8478c58e64fafc1e66b2879889909eb6d4944a76`; its current quality run #52756885450 was still in progress before this documentation refresh.

### Security review addition in #372
- Code review found inconsistent suspension handling: `BusinessMembership::hasPermission()` previously checked status/business only, while `User::hasBusinessPermission()` also checked `suspended_at IS NULL`.
- PR #433 now denies membership-level permission when `suspended_at` is set and adds feature regression coverage for active, suspended and inactive-business states plus parity with the User resolver.
- This is a targeted fail-closed hardening; no route has yet switched to this registry and no existing Admin user received a role. Do not treat PR #433 as complete RBAC.

### Sprint and release status
- Sprint 0.5 #192 remains in progress; required invoice/customer/catalog/checkout/payment-link/SMS-mock flows are not yet all covered.
- Sprint 1 #372 remains in progress; route mapping, audited grant/revoke, middleware/service enforcement, record scope and direct API tests remain required.
- The next financial order remains #360 → #376 → #363 → #367 revalidation → #373/#362 → #368, after RBAC contract completion.
- Staging manifest remains source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No release dispatch or runtime QC.
- Production remains FROZEN / NO TOUCH; no live payment/refund, SMS or historical backfill.


## Snapshot تکمیلی — 2026-12-30 13:20 UTC

- **#372 / PR #433:** Runtime RBAC foundation در head `4aa92ad55d5e18fd9125929f3d3eb7306c4a13bc`. Run قبلی #52757571836 به علت دو مورد Pint fail شد؛ style اصلاح شده و exact-head run #52758007400 در صف است. هنوز merge یا پذیرش Issue انجام نشده.
- دامنه فاز فعلی: permission/role catalog typed، default matrix، schema برای Business/Membership/StaffRole/Permission، seeder idempotent و resolver صریح membership. هیچ کاربر قدیمی به Owner تبدیل نمی‌شود و هیچ Admin route هنوز به permission middleware منتقل نشده. فازهای بعدی شامل audited grants، migration mapping با تأیید مالک، route-by-route enforcement، mixed DTO field redaction، UI capability manifest، branch/register scope و direct API matrix tests هستند.
- **#192 / PR #430:** head `410dbda756d5ab6a75fa41e380074ee0e050018e`; Local Browser E2E run #52758029598 و Backend Quality #52758029991 در حال اجرا هستند. Staging auth syntax #52758029651 و runner-policy #52758029635 PASS هستند؛ اینها جایگزین Browser E2E محلی نیستند.
- اجرای Local E2E قبلی روی SHAهای superseded به‌علت concurrency لغو شد؛ نتیجه آن‌ها نه PASS و نه regression failure محسوب نمی‌شود.
- PR #432 مستندات با Snapshot جدید به‌روزرسانی شد؛ commit docs `15a0f04b074a135622bd1ea0ed3485111e8cde5f`. exact-head quality مجدداً لازم است.
- ترتیب معتبر Sprint 0 و Sprint 1 حفظ می‌شود. هیچ Staging release/deployment یا Production mutation انجام نشده؛ Production FROZEN / NO TOUCH.


## Reorder hydration race — 2026-12-30 13:22 UTC

- Local isolated Browser E2E #52758029598 on PR #430 SHA `410dbda756d5ab6a75fa41e380074ee0e050018e` failed in Reorder. The API source order had the expected delivery, packaging, address and option snapshot; Chromium's new draft lost those fields after first navigation to POS. Other Chromium checks in the run (workspace isolation, persistence/cleanup, desktop/mobile table scrolling, logout cleanup) passed. Firefox's next scenario timed out after the preceding browser flow.
- Root cause: first-time POS hydration effect can run after `handleAdminReorder` and restore an empty destination draft over the newly copied reorder state.
- Follow-up PR #436, head `ec42a3974d8cdae91664e267b77ed08f527aa9d9`, marks initial hydration complete and enables draft persistence before programmatic POS navigation. Exact-head Backend Quality #52758751968 is running.
- Required proof: merge only after exact-head quality passes, then rerun PR #430 against the updated Develop SHA and require Reorder PASS in Chromium and Firefox. #378/#192 remain open.
- No payment, receipt, refund, SMS, Staging deployment or Production mutation occurred.


## RBAC MySQL migration fix and current exact-head runs — 2026-12-30 13:24 UTC

- PR #433 run #52758462625 failed only after the backend suite passed 482 tests / 3,198 assertions; MySQL rejected the generated unique index name for `business_membership_roles` (identifier >64 chars).
- The migration now names the pivot unique index `bm_role_unique`; commit `5818f92003427cf7b887f16e5c74948807a35ded`. Exact-head run #52758943987 is in progress.
- PR #436 current head `11741684a097cc7f1623982c1c50875fb105c2e3`; exact-head Backend Quality #52758900340 is in progress.
- PR #430 current head `b826334ed777a5fe088a2e92f2e90243481f015e`; Local Browser E2E #52758762942 and Backend Quality #52758762919 are in progress. Previous Local E2E #52758029598 failed the Reorder hydration scenario and supplied the root-cause evidence recorded above.
- PR #432 docs head `797a87ed0e83d055811712ce3bb59f7310eea85c`; exact-head Backend Quality run must be refreshed after this documentation commit.
- No Staging/Production release or real financial/SMS action.


## Latest exact-head refresh — 2026-12-30 13:25 UTC

- PR #433 current head `f0225aa7c8727ce645ef11dfc816c74134dafb36`; exact-head Backend Quality #52759128722 is running. Migration's pivot unique index uses explicit short name `bm_role_unique`; previous runs on earlier heads are superseded/cancelled.
- PR #436 current head `11741684a097cc7f1623982c1c50875fb105c2e3`; exact-head Backend Quality #52758900340 is running. Includes hydration ordering fix plus `src/adminReorder.test.ts` regression assertion.
- PR #430 current head `18820028916fb1da770067e5686cf9048cbe3969`; Local Browser E2E #52759080660 is pending/in progress and Backend Quality #52759080595 is running. Staging-auth syntax #52759080588 and hosted-runner policy #52759080754 passed.
- PR #432 current head `814adeb0fe6b5d9a630263d928d70764f7c434bd`; exact-head Backend Quality #52759093691 is running.
- No current run is treated as PASS until its exact head and final conclusion are verified.


## Issue state reconciliation — 2026-12-30 13:27 UTC

- #270 is **CLOSED / completed** in GitHub after PR #420; historical snapshots calling it OPEN are superseded.
- #382 remains **OPEN / reopened**. PR #424 is merged and exact-head + post-merge Backend Quality passed (#52750169505, #52752546813); only mock/Staging end-to-end retry acceptance remains.
- #378 remains OPEN. PR #436 current head `ccf02e5c0e1d059d480526bbd57b800dfe2fb4d1`, Backend Quality #52759346843 running.
- #372 PR #433 current head `f92733c922c027db9c207e3e57c3c9f7f17d7f22`, Backend Quality #52759461170 running; prior MySQL index/Pint failures are superseded by fixes on the current head.
- #192 PR #430 current head `18820028916fb1da770067e5686cf9048cbe3969`; Local E2E #52759080660 and Backend Quality #52759080595 running. Earlier #52758029598 exposed the Reorder hydration race; #436 is its follow-up.
- #432 docs PR current head `8ac9b4abbbbdce87cc302463d0b2322b60f2e9ca`, Backend Quality #52759244895 running.
- Sprint 0 and release #33 remain not accepted; no Staging deployment. Production FROZEN / NO TOUCH.


## Firefox first-POS activation failure — 2026-12-30 13:29 UTC

- PR #430 Local Browser E2E run #52759080660: Chromium workspace/POS isolation, reorder restoration, desktop/mobile table scrolling and logout cleanup all PASS. The #378 hydration race is no longer reproduced in Chromium.
- Firefox failed before workspace scenarios: clicking the POS sidebar created a POS tab, but the selected tab/path remained Dashboard at `/admin`; expected `/admin/pos`.
- PR #430 diagnostic commit `a96b24eff2cce362a08b0e3219bb01c449f10157` traces history push/replace and SPA route events and captures non-PII sidebar state. New exact-head run is required. Do not treat this as an app fix or weaken the assertion until route trace identifies the failure stage.
- #378 remains open pending PR #436 quality and cross-browser proof; #192 remains open pending full browser coverage. No Staging deploy.


## Merge record — 2026-12-30 13:36 UTC

- PR #436 merged at `fd49e3b3b4b0e1d318aae6a394449c223b2b4cb6`; exact-head quality #52759346843 SUCCESS.
- PR #433 merged at `64586dff238a6d85a1fbaf483e89d86282f66a00`; exact-head quality #52759857831 SUCCESS. #372 remains open: no route enforcement; scoped read/DTO permissions, separation-of-duties and audited membership lifecycle remain.
- PR #437 merged at `952f94541d044543b8c54fad35abf727e648d259`; exact-head quality #52760094575 SUCCESS. Route event listeners now register in layout effect. Post-merge Develop Backend Quality #52760753228 is running.
- PR #430 current head `553caf0c2a2f272792337418b116d2bd401716ec`; Local Browser E2E #52760949454 and Backend Quality #52760949436 running. It carries the product fixes for E2E validation; no final browser result yet.
- PR #432 docs head `3d03dd318461e540f4c4f35e2ccb7031fb1ec6cd`; exact-head Backend Quality #52760021777 SUCCESS.
- #270 closed; #382, #378, #192 and #33 remain open for their distinct acceptance gates. No Staging deploy; Production FROZEN / NO TOUCH.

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


## Duplicate Admin login route reset and current parallel slices — 2026-12-30 13:45 UTC

- PR #430 run #52761040475: Chromium passed Reorder/workspace/scroll/logout. Firefox trace proves the POS route was pushed and event emitted, then a later replaceState to /admin reset the active workspace.
- Root cause: AuthModal's successful auto-login clears the attempt key before its delayed success hand-off/reset; an automatic or manual duplicate login can schedule a second onSuccess and replace the POS route.
- PR #443 head 63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97; exact-head Backend Quality #52762624822 running. Fix adds a success-pending guard and holds the attempt key until resetForm.
- PR #438 merged business-scoped permission middleware foundation; no current route enforcement.
- PR #440 audited role grant/revoke + explicit Owner bootstrap head 4b77bd3e212fd8b2800ad10aa3e72dbd58afee70; CI #52762693408 running. Shared business-row lock added to serialize last-owner invariant; bootstrap remains dry-run by default.
- PR #441 scoped read permissions head 68e76caf59981035d966daff19d69f7a1b8f0a9b; CI #52762545525 running.
- PR #432 docs head 486b11c77e4ed8f56ba6a2ff04fca23ae601a24a; exact-head quality #52761188106 passed; next docs commit requires a new run.
- No Staging/Production release. #270 closed; #382/#378/#192/#372/#33 remain open for their distinct gates.


## Exact-head refresh — 2026-12-30 13:47 UTC

- PR #440 head `4b77bd3e212fd8b2800ad10aa3e72dbd58afee70`; Backend Quality #52762693408 running after business-row lock for last-owner serialization.
- PR #441 head `bf8abdd47bd4729cf8dd471637b2de9c1bbd0ae0`; Backend Quality #52762912777 running after Pint correction.
- PR #443 head `63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97`; Backend Quality #52762624822 running.
- PR #430 head `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; run #52761040475: Chromium passed, Firefox failed because duplicate Admin login success replaced /admin/pos with /admin. Rerun after #443 merge.
- PR #432 docs head `440f583d730926b7e8c1b60caba72bf5e484e112`; last known passing CI #52761188106 was on an earlier docs head; refresh CI required.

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


## Verified resolution and remaining acceptance — 2026-12-30 14:00 UTC

- PR #430 merged at `a9925b18aab320f1d9712708e16a29c88bd5aac6`; exact-head Local Browser E2E #52764127695 passed Chromium + Firefox, Backend Quality #52764127696 passed. The Reorder hydration race and duplicate AuthModal route-reset race are no longer reproduced.
- PR #443 merged at `54fc5f6af9b86520aa94c4854e8c807e24e7fec3`; exact-head quality #52762624822 passed. Success-pending guard prevents duplicate login success navigation.
- PR #436/#437/#438/#433/#441 merged with their exact-head quality runs passed; #432 continuity docs merged at `c5bafb61a6297a54729f472bdc735f8ac76a9d61`.
- PR #440 current head `21bafd91a08b504ee5a5801f5ffd3439ba721a9e`; Backend Quality #52764527242 running. Includes Business row lock, last-Owner retention test and MySQL/InnoDB two-process concurrent revocation test. Bootstrap remains dry-run only.
- #378 local browser proof passed, but Staging version-aligned QC remains. #382 still requires mock/Staging retry acceptance. #269 remains open for broader workspace acceptance. #192 remains open for invoice/customer/catalog/checkout/payment-link/SMS and warm-profile Firefox transition coverage.
- No Staging deployment, real payment, real SMS or Production operation.

## Regression snapshot — 2026-12-31 02:55 +03:30 (authoritative continuation)

### Repository / environment identity
- Develop at refresh start: `c6184cece2df249405443a433a3a8a5f5455bffa`.
- deploy/staging: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Compare: DIVERGED, 986 ahead / 143 behind, merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. No direct merge or broad cherry-pick.
- Production remains FROZEN / NO TOUCH.

### Newly closed local regression slices
| Workstream | Evidence | Result / boundary |
|---|---|---|
| Payment Link Fake Callback | PR #463 merged; post-merge Backend #52832109153 and Browser #52832109099 PASS (Chromium/Firefox) | Local fake callback/server verification/replay/amount mismatch; no real payment |
| Invoice SMS | PR #469 merged; post-merge #52846029866, #52846029882, #52846029951 PASS | FakeSmsProvider only; no real SMS; auth run is auth-only |
| Catalog CRUD/availability | PR #472/#473 merged; post-merge #52853111644, #52853111613, #52853111666 PASS | category name/order, item price/description, availability/storefront, reload and archive cleanup; Staging Auth is not behavioral QC |

### Active POS UI path — #474 / PR #476
- PR #476 is OPEN/DRAFT, head `5dea3c0b66706c494798601882d14af1a8727c31`.
- Backend Quality #52856231084 FAILED at production frontend dependency audit: `npm audit production: high=1 critical=0`. The workflow steps before the audit passed: typecheck, unit tests, production build, backend quality, MySQL idempotency/concurrency/session gates. Do not mark the overall quality workflow PASS. Exact vulnerable package/advisory still needs to be identified from lockfile/audit output; no package update or broad `npm audit fix` is authorized by this evidence.
- Local Browser E2E #52856231065 was IN_PROGRESS at last read. No final result may be inferred.
- Staging Admin Auth #52856231073 PASS only for the PR-safe auth harness; credentialed behavioral Staging scenarios are not run.
- Browser scenario scope: synthetic Local CI only; Quick Customer UI creation, POS item/customer selection, deferred draft restore after reload, invoice creation via UI, same-key replay, unpaid/zero-paid state, no receipt/payment link, cancel/archive cleanup. It is not Staging acceptance.

### Existing regression evidence that must not be rerun without a relevant code change
- #458 fake payment callback + replay + amount mismatch.
- #468 fake invoice SMS, zero cost and voided invoice CTA guard.
- #471 catalog CRUD/availability/reload and cleanup.
- #378 Reorder local proof (options/fulfillment snapshot) and #382 lost-response receipt retry local proof. Both still require separate Staging acceptance; local green is not a reason to repeat the same test.
- Customer OTP/profile, checkout idempotency, Customer 360 dossier, receipt retry and payment link scenarios from prior exact-SHA runs remain valid for the SHA on which they ran; rerun only for changed affected code or post-merge required gates.

### Regression decision matrix
- PASS: exact run conclusion=success and relevant browser scenario logged passed in Chromium and Firefox.
- FAIL: any required workflow fails, assertion fails, cleanup fails, or security/dependency gate fails.
- BLOCKED: environment/version/owner gate prevents safe execution; do not convert to skipped/pass.
- SKIPPED: only a deliberately excluded scenario; never evidence of acceptance.
- Staging Auth PASS is authentication evidence only.
- Any test-created order/customer/item must be synthetic, scoped to the run, and cleanup verified; cleanup error makes the scenario FAIL.

### Remaining regression order
1. Resolve PR #476 production dependency audit and finish Browser run; then exact-head re-run required workflows.
2. #192 uncovered Local UI workflows only; no duplicate scenarios.
3. #357 Reorder contract options/fulfillment plus regression; #378 Staging gate remains separate.
4. #382 Staging mock-data acceptance only after version alignment.
5. #372 RBAC scope, projection, route and SoD matrix.
6. Finance integrity #360/#376/#363/#367/#373/#362/#368.
7. #33 official Staging package/deployment/QC after owner gates; Production stays frozen.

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


## Firefox uncaught AbortError follow-up — 2026-12-31

- PR #485 merged, but exact-head Browser E2E run #52941985587 is **FAIL**. Exact-head Backend Quality #52941985562 is **PASS**; PR-safe harness validation #52941985555 is **PASS**.
- The full recorded functional scenario set completed in Chromium and Firefox, but Firefox failed the final fail-closed uncaught-page-error guard with one sanitized runtime message: `The operation was aborted.` (count=1; category=other-runtime-error).
- Chromium completed with zero independent scenario failures. Firefox passed the multi-POS workspace, Reorder positive/negative, table scrolling, payment-link amount-changed and fake-callback scenarios before the final guard.
- Sanitized screenshot artifact: https://github.com/telar-lab/otragh/actions/runs/52941985587/artifacts/18319419314
- This proves PR #485 improved observability but did **not** close the Firefox regression. Do not suppress AbortError or weaken the uncaught-error guard.
- Next: capture a sanitized stack trace; correlate with the last route transition, fetch/XHR cancellation, component unmount and AbortController lifecycle; identify the owning request/effect; handle only expected cancellation at its source; add deterministic Firefox + Chromium regression; rerun exact-head Backend Quality and full Browser E2E.
- No Staging/Production deployment, mutation, real payment or real SMS occurred. #192 and Sprint 0 remain OPEN / NOT ACCEPTED.


## Post-merge verification — 2026-12-31 (supersedes prior pending diagnosis)

- PR #485 merge commit `52d4f69ac74219058a4d2e26a807f0b399736579` completed exact post-merge gates successfully: Local Admin SPA Browser E2E run #52943607469 **PASS**; Backend Quality #52943607391 **PASS**; Staging Admin SPA Auth E2E #52943607421 **PASS**.
- The full local Browser E2E run completed in Chromium and Firefox with `scenarioProfile=full`, zero independent scenario failures, and all logged POS/Reorder/catalog/invoice/customer/receipt-retry/payment-link/customer-checkout/OTP scenarios passing. The final uncaught-page-error guard did not emit an error in either browser. This is the first passing full browser run after PR #485; the earlier #52941985587 failure remains historical evidence and was not a post-merge run.
- Exact PR-head checks for #485 also completed successfully on head `16395b4289541ba8b3f98cbed221a15af18f140b`: Local Browser E2E #52942923287 PASS; Backend Quality #52942923384 PASS; Staging Admin SPA Auth E2E #52942923288 PASS.
- Important scope distinction: the automatic Develop push workflow also ran its `auth-session` profile against `https://dev.otragh3.ir` using configured Staging credentials. It performed real Admin login/session/dashboard/reload-recovery checks in Chromium and Firefox; business scenarios were explicitly `not-run`. No deployment, migration, business/payment mutation, real SMS or Production operation is evidenced by this run. This was an automatic workflow consequence of merging a change to the watched E2E harness path, not a manually requested Staging release. Preserve this distinction in future reports; do not dispatch or deploy Staging without the release gate and explicit owner authorization.
- PR #485's sanitized stack-trace path was not exercised by the passing run because there were no uncaught page errors. The earlier failure's root cause was therefore not diagnosed; record it as a regression not reproduced in the subsequent full run, not as a confirmed source-level fix. Keep the fail-on-any-uncaught-page-error guard intact.
- PR #489 remains a documentation-only PR and has Backend Quality #52952276823 PASS. Its changes must be updated to include this superseding evidence before merge; no Staging/Production deployment is requested.
- Sprint 0 and parent E2E matrix #192 remain OPEN / NOT ACCEPTED pending the remaining acceptance gates; Production remains FROZEN / NO TOUCH.


## Reorder safety follow-up — PR #487 merged (2026-12-31)

- PR #487 merged to Develop as `8319bbb22d179ac193f8e748852168b6f08b5d02`. It closes the archived-customer/catalog-race slice: reject archived customers before Order/Payment creation; re-read and lock the customer in the transaction; lock MenuItem rows before current availability/options validation; preserve `archivedAt` in Admin mapping; block archived-customer Reorder before destination draft mutation.
- Added backend regressions for archived customer, archived menu item and deleted option value; each asserts no Order/Payment side effects.
- Exact PR head `11d592f98286c688b54bde89b9905838f8d2b8c3`: Backend Quality #52945071317 PASS; Local Browser E2E #52945071306 PASS.
- Post-merge Develop head `8319bbb22d179ac193f8e748852168b6f08b5d02`: Backend Quality #52945696642 PASS; Local Browser E2E #52945696628 PASS.
- #357 remains OPEN only for deterministic stale-version/concurrent catalog conflict contract and any uncovered edge acceptance; do not close based solely on #487. #378 Staging acceptance remains pending under #33.
- The full browser PASS on this latest product-code head supersedes the earlier Firefox AbortError non-reproduction evidence on 52d4f69. No Staging release, migration, business/payment mutation, real SMS or Production operation occurred in PR #487's local test gates. Production remains FROZEN / NO TOUCH.


## RBAC POS projection and current execution refresh — 2027-01-01

- PR #517 / Issue #368 initial Customer Statement UI is merged at Develop SHA `c670cafe85b79b0d82ea6057df84734c07f3a432`. Post-merge Backend Quality #53151819001 and Local Admin SPA Browser E2E #53151819032 PASS. #368 remains OPEN; this is not full statement acceptance.
- PR #518 / Issue #376 Refund UI remains Draft/Open. Exact code head `48f8e4deae38d3fef2a2386bf87dae2a38f16dc9`: Backend Quality #53152508123 PASS and Local Browser E2E #53152508121 PASS in Chromium/Firefox. The UI only records a refund that an operator confirms already happened outside the system; no money movement occurs. Remaining pending/failed/reversed lifecycle, customer credit integration, permission-specific enforcement and concurrency acceptance remain open.
- PR #519 / Issue #372 adds the first scoped POS customer read projection. Code SHA `6f5f81b4cb08924e8882d8d0d97c36625b8c1e00`: Backend Quality #53154229531 PASS (553 tests / 3,652 assertions; MySQL/InnoDB gates PASS) and Local Admin SPA Browser E2E #53154229582 PASS (Chromium + Firefox). It enforces `customers.pos_lookup.view` with explicit active business membership, limits results to the verified business, redacts financial/contact-sensitive fields, excludes legacy unassigned rows and escapes SQL LIKE wildcards.
- Documentation was refreshed to remove stale head/run references and to reflect Issue #367 as CLOSED / COMPLETED. Latest PR documentation head at the time of this report is subject to fresh exact-head CI; do not reuse code-SHA test runs as proof for a later documentation commit.
- #372 remains OPEN and incomplete: this is one read projection only. Remaining: other scoped projections, write-context propagation, route-by-route enforcement, business/branch/register scope, audit/grant-revoke integrity, separation-of-duties, UI business context/capability manifest and controlled legacy Admin compatibility. Owner bootstrap remains dry-run-only/unexecuted; no historical backfill.
- Current dependency override: finish #372 security gates before #360 Adjustment/Credit/Debit ledger and remaining #376 Refund workflow; then #363 receipt reversal and remaining #368 statement acceptance. #367 is already closed and is not an outstanding task. This dependency override is recorded because high-risk financial actions must not proceed without the required permission and separation-of-duties model.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED. No Staging release, Runtime acceptance, migration, Owner bootstrap, backfill, real payment/refund, real SMS or Production operation occurred. Production remains FROZEN / NO TOUCH.


## Post-merge and governance refresh — 2027-01-01

- PR #519 / Issue #372 merged at `792d0ad81b01c2456bdff68c7ca12e0e5066b6bd`. Exact PR-head Backend Quality #53159775411 PASS (553 tests / 3,657 assertions) and Browser E2E #53159775424 PASS in Chromium/Firefox. Post-merge Backend Quality #53160400316 and Browser E2E #53160400340 both PASS on that Develop SHA. This remains one scoped POS read projection only; #372 stays OPEN.
- PR #520 / POL-21 adoption merged at `f1eec11e58064d7fcc285c6e605ed46b31bbfa3c`; exact PR-head Backend Quality #53159722926 PASS. Post-merge #53160120800 was cancelled by the subsequent Develop push and is not counted as PASS.
- PR #521 / ACDP-01 + POL-20 v1.1.0 adoption merged at current Develop HEAD `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`; exact PR-head Backend Quality #53160710868 PASS and post-merge Backend Quality #53161212368 PASS.
- Canonical branch heads refreshed: `main=6667cbd6a646752f4693eef88d5e6910615ce863`; `develop=9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`; `deploy/frontend=eaf49a524fa6bbfb6c2e0cd4daf842338d518150`; `deploy/staging=deploy/production=3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`. Staging is DIVERGED from Develop (1054 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`).
- Current #372 next work: customer-support projection under `customers.support.view` and separate consent projection under `marketing.consent.view`; do not expose IP address, user-agent, content hash or financial/address/note fields to support projection. Manager has support permission but not marketing-consent permission; CustomerService has both. Keep this permission boundary explicit in route and tests.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED. No Staging release, runtime acceptance, migration, Owner bootstrap, legacy backfill, real payment/refund, real SMS or Production operation occurred. Production remains FROZEN / NO TOUCH.
