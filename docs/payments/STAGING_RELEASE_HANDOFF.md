# Authoritative execution snapshot — 2026-12-31

> This block is the current operating snapshot. Older dated entries below are preserved as audit history and must not override this section. Always refresh GitHub branch/PR/Actions state before execution.

- Current Develop HEAD: `8319bbb22d179ac193f8e748852168b6f08b5d02` (PR #487 merged); product behavior PR #484 merged at `42effe585765f8fae705c7009cb7c8393769f1ba`, diagnostics PR #485 at `52d4f69ac74219058a4d2e26a807f0b399736579`.
- PR #484: Reorder fail-closed hardening. Exact PR-head Backend Quality #52936397573 PASS; Local Browser E2E #52936397994 PASS in Chromium and Firefox, including unavailable-option negative case, immutable source invoice snapshot, no partial order and fixture restoration.
- Post-merge Develop Backend Quality #52937015231 PASS (28 gates); trusted Staging Admin Auth #52937015318 PASS (authentication only).
- PR #485 merged at `52d4f69ac74219058a4d2e26a807f0b399736579`; exact-head Backend #52942923384, Browser #52942923287 and Staging harness #52942923288 PASS. Post-merge Develop Backend #52943607391 PASS (28/28), Browser #52943607469 PASS Chromium/Firefox with zero independent failures, Staging Admin Auth #52943607421 PASS (auth only); prior Firefox AbortError did not reproduce.
- PR #487 merged at `8319bbb22d179ac193f8e748852168b6f08b5d02`: archived customers are rejected before POS Order/Payment creation; customer and menu-item rows are locked within POS transaction; archived menu items and deleted option values are rejected. Exact-head Backend #52945071317 PASS (525 tests / 3373 assertions incl. MySQL/InnoDB), Browser #52945071306 PASS Chromium/Firefox. Post-merge Develop Backend #52945696642 and Browser #52945696628 are queued.
- PR #488 active for #269 at head `0b4c52525f2780a6bba24231f1c2d9cbbef0b303`: confirm before deleting non-empty POS drafts on single close/close-other; cancel preserves state, accept clears only targeted tabs. Includes unit tests and Chromium/Firefox E2E; Backend #52946571194 pending, Browser #52946571186 pending, Staging harness #52946571184 in progress.
- Sprint 0 remains **IN PROGRESS / NOT ACCEPTED**: #357 edge cases open; #378 local Reorder PASS but Staging acceptance pending; #382 local retry/concurrency PASS but Staging acceptance pending; #192 full suite needs clean post-merge browser PASS; #33 official Staging release/QC not run.
- #269 OPEN: multi-POS tabs, independent restore and closed-tab cleanup have E2E evidence; successful-submit cleanup, storage TTL/cap/corruption/fallback, broader workspace duplication and Staging acceptance remain.
- Sprint 1 #372 OPEN; RBAC architecture/business ownership groundwork is not complete route-level runtime enforcement. Parent audit #352 remains OPEN.
- Financial sequence: #360 → #376 → #363 → #367 revalidation → #373/#362 → #368. Later: #366/#374 and #358/#359; then #370/#369; #371 platform readiness; #352 final Admin UX and acceptance.
- Develop vs `deploy/staging` and `deploy/production`: DIVERGED, Develop 992 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. `deploy/staging` and `deploy/production` both remain at `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Develop vs `main`: DIVERGED, Develop 867 ahead / 30 behind; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. `deploy/frontend` has no common ancestor with Develop; do not merge/cherry-pick branch histories.
- No current percentage is published: prior weighting snapshots are stale and no approved current denominator exists. Report per workstream and acceptance evidence instead.
- No Staging dispatch/deployment, business/payment mutation, migration, Cron/secret/config change, real payment/SMS or Production operation. Production and `deploy/production` remain **FROZEN / NO TOUCH**.
- Staging release requires fresh owner screenshot of exact live backend poll/deploy Cron command and original schedule, official artifact/workflow path, explicit exact-SHA approval, and deterministic synthetic behavioral QC. Auth smoke is not business acceptance.

---

# Staging release handoff — وضعیت جاری ۳۱ دسامبر ۲۰۲۶

- Develop: `43c13db9a0c203456b357064e1a197d9e7ac5752`.
- deploy/staging: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`; DIVERGED 988 ahead / 143 behind; merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Security #478 و POS UI #474 بسته شده‌اند؛ PR #480 و #481 merged؛ تمام گیت‌های exact PR-head و post-merge Develop مربوطه PASS.
- PR #482 handoff docs در حال بررسی CI است؛ Backend Quality #52932160899 running.
- گیت انتشار Staging همچنان باز است: تصویر تازه مالک از Cron دقیق و schedule، workflow رسمی، approval exact-SHA و QC رفتاری. هیچ dispatch/deployment انجام نشده.
- Production FROZEN / NO TOUCH؛ بدون Cron/secret change، migration، پرداخت/SMS واقعی.

> تاریخچه پایین‌تر برای ردیابی نگه داشته شده و بیانگر وضعیت فعلی نیست.

---

# Staging release handoff — 2026-12-31 after security and POS merge

- Security PR #480 merged; ws@8.23.4, Issue #478 closed.
- POS UI PR #481 merged; Issue #474 closed after exact-head Backend Quality, Chromium/Firefox E2E and Staging Auth PASS.
- Post-merge Develop SHA `43c13db9a0c203456b357064e1a197d9e7ac5752`: Backend Quality #52931818137, Browser E2E #52931818118 and Staging Auth #52931818156 are still running at last refresh.
- Remaining Staging release blockers unchanged: fresh owner screenshot of exact live Cron command/schedule, official release workflow, exact-SHA approval and business QC. No dispatch/deployment occurred.
- Production FROZEN / NO TOUCH.

---

# Staging release handoff — 2026-12-31 after security merge

- PR #480 merged: Develop now locks `ws@8.23.4`; all exact-head security, Backend Quality, MySQL/InnoDB and Browser gates passed. Issue #478 closed.
- POS follow-up moved to PR #481 on secure Develop; Backend Quality #52931152971 and Browser E2E #52931152963 in progress, Staging Auth #52931152965 queued.
- Docs PR #477 Backend Quality #52930963891 in progress.
- No Staging dispatch/deployment occurred. Existing Cron owner screenshot and exact-SHA release gates remain mandatory.
- Production FROZEN / NO TOUCH.

---

# Staging release handoff — 2026-12-31 progress update

- PR #476 full Local Browser E2E #52930305446 PASS in Chromium and Firefox on exact head `e322730d745e9aec22e5dd3ec74a04dabfc27043`; its Backend Quality #52930305381 failed only the npm production audit due to ws@8.23.1.
- PR #480 candidate ws@8.23.4: dedicated npm verifier, advisory inventory and Backend Quality PASS; its own Browser E2E #52930415917 still in progress.
- No Staging dispatch/deployment occurred. Existing Cron owner screenshot and exact-SHA release gates remain mandatory. Production FROZEN / NO TOUCH.

---

# Release handoff correction — 2026-12-31

- Security PR #480 proposes `ws@8.23.4`. Dedicated npm verification #52930416020 PASS on exact head `9463894bf54454aa9fe68af25b24d5a6794fbafd`; full Backend Quality and Browser E2E still pending.
- PR #476 POS UI E2E assertion and modal cleanup fixes are on head `e322730d745e9aec22e5dd3ec74a04dabfc27043`; new exact-head Backend Quality/Browser runs are pending.
- Neither PR is merged. No Staging deployment/dispatch occurred.
- Existing Staging blockers remain: DIVERGED refs, fresh owner screenshot of exact live Cron command/schedule, official workflow and exact-SHA approval.
- Production FROZEN / NO TOUCH. No manual migrations, real payments, SMS, Cron/secret edits.

---

# Staging release gate — authoritative refresh 2026-12-31

## Current exact refs
- Develop: c6184cece2df249405443a433a3a8a5f5455bffa.
- deploy/staging: 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0.
- deploy/production: 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0.
- Compare Develop → deploy/staging: DIVERGED, 986 ahead / 143 behind; merge base 7a2563019adff4fb4be4410c81bada949dad3f71. No direct merge/broad cherry-pick.

## Current release blockers
1. #478: npm production audit fails on ws@8.23.1 (high=1, critical=0; GHSA-rx28-c24h-x234 and GHSA-w7p6-25gg-jppr; affected <8.23.2). Resolve via dependency/lockfile update and exact-head CI. Do not suppress audit.
2. #476/#474: POS UI Browser scenario fails in both Chromium/Firefox at persisted invoice contract; subsequent Customer Dossier/Invoice SMS actions were blocked by modal overlay. Fix root cause and deterministic cleanup; do not weaken tests.
3. #378/#382: local implementation/E2E evidence exists, but Staging behavioral acceptance is pending and cannot be inferred from local CI or Auth-only tests.
4. #33: owner must provide a fresh screenshot showing the exact currently configured cPanel Staging backend poll/deploy Cron command and original schedule. Existing inventory is historical. No dispatch before this owner gate and exact-SHA approval.

## Release safety
- Only the official Backend cPanel workflow_dispatch from the exact approved Develop SHA may build/publish Staging.
- No direct push/merge/cherry-pick to deploy/staging; no Cron/Scheduler/Queue changes.
- No manual DB migration, write or preflight mutation. phpMyAdmin is read-only.
- No real payment/refund/settlement or real/bulk SMS.
- Production and deploy/production remain FROZEN / NO TOUCH.
- Staging Admin Auth PASS is authentication-only; it does not prove business/payment behavior.
- No Staging release/deployment occurred in this refresh.

---

# Current Staging Release Gate — 2026-12-31 02:35 +03:30

## Exact-SHA catalog E2E completion
- Current `develop`: `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c` (PR #473 merged after #472).
- Post-merge Backend Quality #52853111644 PASS; Local Admin SPA Browser E2E #52853111613 PASS in Chromium/Firefox; Staging Admin SPA Auth E2E #52853111666 PASS (auth only).
- PR #472 adds category sort-order editing and Local CI Browser coverage for Admin category/item CRUD and availability. PR #473 adds fresh API assertions after full page reload for category name/order and item price/description/availability. Issue #471 CLOSED.
- New remaining Local-only POS UI path tracked as #474; parent #192 remains OPEN.

## Current branch alignment
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Read-only compare: DIVERGED, Develop 985 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Do not merge branch histories or broad-cherry-pick. Use only official exact-`develop` Backend cPanel `workflow_dispatch` package path after gates and approval.
- #378 Local Reorder PASS / Staging acceptance pending; #382 Local receipt lost-response retry PASS / Staging mock-data acceptance pending; #357 remains open; #33 remains open.

## Owner Cron gate and operational limits
- Before any Staging release dispatch, owner must provide a fresh cPanel screenshot showing the exact live Staging backend poll/deploy Cron command and original schedule. Existing Cron inventory is historical; do not infer live Cron state.
- Do not modify Cron, Scheduler, Queue, or Production jobs. No package dispatch, deployment, migration, Staging business/payment mutation, real payment/SMS or Production operation was performed.
- Staging Auth PASS is authentication evidence only, not Staging behavioral QC.
- Production and `deploy/production` remain FROZEN / NO TOUCH. Sprint 0 remains IN PROGRESS / NOT ACCEPTED.

---

# Current Staging Release Gate — 2026-12-31 01:55 +03:30

## Exact-SHA implementation evidence
- Current `develop`: `89a2d0a86b8d658890be94f2992d533ef90f2385` (PR #469 merged).
- Post-merge Backend Quality #52846029866 PASS; Local Admin SPA Browser E2E #52846029882 PASS in Chromium/Firefox; Staging Admin SPA Auth E2E #52846029951 PASS (auth only; not business/payment QC).
- PR #469 adds Local CI-only FakeSmsProvider invoice SMS coverage and hides the SMS CTA for cancelled/voided invoices. Both browsers passed the fake send (zero cost, `fake-*` provider ID, no campaign association, safe body, visible success) and the voided-invoice CTA-hidden assertion.
- Issue #468 CLOSED; #192 remains OPEN for other critical workflows.

## Current branch alignment
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Read-only compare: DIVERGED, Develop 982 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Do not merge branch histories or broad-cherry-pick. Use only the official exact-`develop` Backend cPanel `workflow_dispatch` package path after required checks and approval.
- #378 Local Reorder PASS / Staging acceptance pending; #382 Local receipt lost-response retry PASS / Staging mock-data acceptance pending; #357 remains open; #33 remains open.

## Owner Cron gate and operational limits
- Before any Staging release dispatch, the owner must provide a fresh cPanel screenshot showing the exact Staging backend poll/deploy Cron command and original schedule. Existing Cron inventory is historical; do not infer live Cron state.
- Do not modify Cron, Scheduler, Queue, or Production jobs. No package dispatch, deployment, migration, Staging business/payment mutation, real payment/SMS or Production operation was performed.
- Production and `deploy/production` remain FROZEN / NO TOUCH. Staging Auth PASS is authentication evidence only, not Staging behavioral QC.

---

# وضعیت جاری Release Gate — 2026-12-31 00:46 +03:30

## نسخه و گیت انتشار
- `develop` HEAD: `57100fbc86699a9c9af62e24cfa9257697113023`؛ Backend Quality دقیق این SHA: #52834469096 PASS. تغییر آخرین PR #466 مستنداتی است و Browser E2E به‌دلیل path filter روی آن SHA مجدداً اجرا نشده؛ آخرین Browser E2E کددار #52832109099 روی SHA `796c17a2bdceb102233e1a525c103122f7027065` در Chromium/Firefox PASS است.
- `deploy/staging` HEAD: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ DIVERGED، 980 ahead / 143 behind؛ merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- هر دو شاخه را مستقیم merge نکنید و بازه گسترده cherry-pick نکنید. تنها مسیر انتشار، workflow رسمی Backend cPanel با `workflow_dispatch` از ref دقیق `develop` و گیت‌های exact-SHA است.
- گیت مالک پیش از اقدام روی Cron: تصویر تازه cPanel که command دقیق Staging backend poll/deploy و schedule اصلی را نشان دهد. موجودی Cron فعلی Snapshot تاریخی است؛ تا تطبیق تصویر، هیچ Cron دستکاری نشود. Scheduler/Queue و تمام Cronهای Production دست‌نخورده بمانند.
- هیچ dispatch، package publication، deploy، migration، runtime identity check یا behavioral Staging QC در این مرحله انجام نشده است. Production و `deploy/production` FROZEN / NO TOUCH.

## تفکیک شواهد
- #378: Reorder در Local Chromium/Firefox PASS؛ Staging attempt قبلی به‌علت catalog item unavailable و Firefox HTTP 429 inconclusive بود؛ version-aligned deterministic Staging QC لازم است.
- #382: lost-response retry در Local Chromium/Firefox PASS؛ same key و exactly-one Receipt/active Allocation؛ Staging mock-data acceptance pending.
- #458 CLOSED و PAY-05 Local CI-only ثبت شده؛ PASS بودن Staging Auth صرفاً احراز هویت است، نه پرداخت/کسب‌وکار Staging.
- #192 OPEN و #33 OPEN؛ Sprint 0 هنوز پذیرفته نشده است.

---

# Payment Link / Staging release handoff — 2026-12-30 20:26 UTC

## Fake callback implementation accepted on Develop
- Issue #458 CLOSED / COMPLETED.
- PR #463 merged at `796c17a2bdceb102233e1a525c103122f7027065`.
- Exact post-merge Develop: Backend Quality #52832109153 PASS (28/28); Local Admin SPA Browser E2E #52832109099 PASS in Chromium and Firefox; Staging Admin SPA Auth E2E #52832109122 PASS.
- Fake callback and amount-changed scenarios passed in both browsers; callback replay did not create duplicate Payment; public/Admin states matched.
- Diagnostics redaction: zero opaque Payment Link token path occurrences in sanitized browser logs.
- PAY-05 local-only matrix is now in `docs/qc/QC_CHECKLIST_FA.md` via PR #464, merge `6552bbf0b336438567f6886a21545e6c3957fb1f`.
- Staging Auth PASS validates authentication only. It is not Staging business/payment QC and does not authorize a deploy.
- No real payment/SMS, Staging mutation/deployment, or Production operation. Production remains FROZEN / NO TOUCH.

---

## پذیرش Exact-code CI اصلاح Fake Payment Link — 2026-12-30 19:43 UTC

- PR #463 code/test baseline: `1a0704d0bcc5c35e281c4fa487118ae113c5253a`.
- Backend Quality #52825347027: PASS (28/28).
- Local Browser E2E #52825346887: PASS در Chromium و Firefox؛ سناریوی fake callback در هر دو مرورگر Payment و PaymentLink را settle کرد، public/Admin state را یکسان نشان داد و replay بدون Payment تکراری بود. سناریوی amount_changed نیز در هر دو مرورگر PASS شد.
- Staging Auth harness #52825346866: PASS؛ credentialed Staging job عمداً SKIPPED است و این نتیجه Runtime/Business QC نیست.
- GitHub-hosted runner policy step در Browser job PASS شد. هیچ workflow file در PR تغییر نکرد.
- Diagnostics قبل از log شدن opaque token مسیرهای Payment Link را redact می‌کند.
- Issue #458 هنوز برای post-merge Develop CI باز است؛ هیچ Staging deploy/mutation یا Production operation انجام نشده. Production FROZEN / NO TOUCH.

---

## Hardening حریم خصوصی Diagnostics در PR #463 — 2026-12-30

- ممیزی logهای failure در Run #52822789981 نشان داد trace مرورگر می‌تواند token opaque لینک پرداخت را به‌صورت بخشی از pathname چاپ کند.
- در PR #463 helper `redactPaymentLinkPath()` برای مسیرهای API و صفحه عمومی اضافه شده است؛ هم trace و هم currentPath تشخیصی باید قبل از log شدن redact شوند.
- این موضوع به‌عنوان شکاف diagnostics ثبت می‌شود؛ هیچ token واقعی در این سند تکرار نشده است. exact-head E2E باید اجرای جدید را تأیید کند.

---

## اصلاحیه پس از ادغام و رگرسیون Browser E2E — 2026-12-30 19:30 UTC

- PR #460 ادغام شده و Develop روی `96263c123b320db8bb1082e016fdc7200d93a6b5` است.
- Backend Quality پس از ادغام #52822789962 PASS؛ Staging Admin SPA Auth #52822790035 PASS در محدوده harness/auth. این Run اثبات‌کننده Staging business/payment QC یا deployment نیست.
- Local Browser E2E پس از ادغام #52822789981 در Chromium به علت assertion نادرست در harness FAIL شد: تست انتظار داشت JSON شروع پرداخت حتماً `data.next_action.redirect_url` داشته باشد؛ اما trace نشان می‌دهد مرورگر به callback محلی GET زده و 302 دریافت کرده است. چون تست پیش از بررسی نهایی paid state متوقف شد، نتیجه کامل payment flow هنوز NOT VERIFIED است.
- اصلاح تست در branch `fix/458-postmerge-e2e-redirect-observation-2026-12-30`، commit `46075ed3e7592f2537e3e5691c8511bb9848705b`: مشاهده واقعی callback مرورگر با path/method/status سنجیده می‌شود و بررسی callback target، paid state عمومی/Admin و replay حفظ می‌شود.
- گیت پذیرش: همه CIهای exact PR head و سپس post-merge Backend Quality + Local Browser E2E Chromium/Firefox + Staging Auth harness. تا PASS کامل، Issue #458 باز می‌ماند.
- هیچ Staging deploy/mutation، migration، SMS یا پرداخت واقعی انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.

---

## وضعیت جاری Fake Payment Link callback — 2026-12-30 19:11 UTC

- PR #460 current head: `3d2d0796db1287da35fbe2ccb31fc0fabbfc0a59` (docs refresh after validated implementation)؛ implementation code commit: `3c8946133b74d8744bfd43413a0f120e47b7cae4`. PR Draft/Open و هنوز در Develop ادغام نشده است.
- Exact-head Backend Quality #52819841149 PASS (28/28)؛ Local Browser E2E #52819841152 PASS در Chromium و Firefox؛ Staging Admin SPA Auth harness #52819841184 PR-safe PASS و credentialed Staging job SKIPPED.
- Browser E2E واقعی از صفحه عمومی Payment Link آغاز می‌شود؛ callback 302 مشاهده می‌شود، سپس صفحه عمومی روی SPA origin با وضعیت بازگشتی بارگذاری و paid state در صفحه عمومی و Admin تأیید می‌شود. Replay نیز بدون ایجاد Payment تکراری سنجیده می‌شود.
- مسیر Fake callback در route فقط local/testing ثبت می‌شود؛ Controller و PaymentService نیز هر دو environment + driver=fake را enforce می‌کنند. خارج از local/testing یا با driver غیر fake پاسخ 404 است.
- Fake provider authority عددی 18 رقمی تولید می‌کند و callback contract با `trackId`، `success` و `status` سازگار است.
- PaymentService callback را با provider identity مربوطه پردازش می‌کند؛ callback inbox، idempotency، retry و server-side verification حفظ شده‌اند. مسیر Zibal با provider=`zibal` جداست.
- Callback زودرس پس از ثبت authority با provider صحیح دوباره پردازش می‌شود.
- Payment start limiter همچنان 10 درخواست در دقیقه است؛ کلید نام‌دار بر اساس IP + SHA-256 توکن لینک است تا لینک‌های مختلف یکدیگر را محدود نکنند.
- Feature tests: موفقیت، exactly-once، replay، unknown/malformed callback، env/driver guard، amount mismatch و لینک disabled/cancelled/expired.
- هیچ migration یا تغییر runtime/secret عملیاتی وجود ندارد. هیچ Zibal/Sandbox، پرداخت واقعی، SMS واقعی، Staging mutation/deployment یا Production operation انجام نشده است.

### مرز انتشار
- این PR به Staging deploy یا real Zibal sandbox test نیاز ندارد؛ هدف، اثبات local Fake path و عدم دسترسی آن در Staging/Production است.
- Staging deployment فقط از Release Gate #33، package identity، preflight و approval خصوصی برای SHA دقیق مجاز است.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH.

---

## وضعیت جاری Payment Link و Fake callback — 2026-12-30 18:38 UTC

- Develop HEAD: `8b3eefebe4efbe9517e63aa96c6ece844d0336f7`; PR #457 merged; post-merge Backend Quality #52814005404، Local Browser E2E #52814005409، Staging Admin SPA Auth #52814005495 و runner policy #52814005750 PASS.
- PR #457 فقط Browser E2E وضعیت amount_changed را در Chromium و Firefox اثبات می‌کند؛ Staging Auth run صرفاً auth-session بوده و هیچ Payment business scenario اجرا نکرده است.
- Issue #192 باز می‌ماند. Issue #458 برای Fake Payment Link callback و Browser success path در local/testing ایجاد شده است.

### یافته سورس — Fake callback
- `FakePaymentProvider::requestPayment()` در baseline فعلی authority با پیشوند `FAKE...` می‌سازد و callback URL را با queryهای `Authority` و `Status` برمی‌گرداند.
- `ZibalCallbackController` فقط `trackId` عددی را می‌پذیرد و به `PaymentService::handleZibalCallback` می‌رسد.
- `PaymentService::providerName()` برای driver=fake مقدار `fake` برمی‌گرداند؛ اما callback event/lookup فعلی در مسیر Zibal از provider identity=`zibal` استفاده می‌کند.
- بنابراین Fake provider فعلی برای اجرای موفق Browser flow از صفحه عمومی Payment Link تا callback و paid state سازگار نیست. این یافته صرفاً مربوط به test harness محلی است؛ هیچ باگ live/Staging/Production از آن استنتاج نمی‌شود.

### معیار پیاده‌سازی #458
1. تست Red که ناسازگاری callback contract و provider identity را بازتولید کند.
2. callback path مستقل fake با provider identity `fake` و reuse از callback inbox/idempotency و settlement invariants.
3. route در local/testing و driver=fake فعال باشد؛ در Staging/Production یا driver غیر fake همیشه 404.
4. server-side verification با FakePaymentProvider و کنترل amount/order/link snapshot انجام شود؛ callback replay نباید Payment یا attempt تکراری بسازد.
5. Local Browser E2E در Chromium/Firefox: create link → public page → fake payment → callback → paid state؛ همراه با invalid/replay/amount-changed negative cases.
6. هیچ cookie/session/token/OTP/PII ذخیره یا چاپ نشود؛ هیچ provider خارجی، پول واقعی یا SMS واقعی استفاده نشود.

### مرز انتشار
- این تغییر به Staging deploy یا real Zibal sandbox test نیاز ندارد؛ هدف، اثبات local fake path و عدم دسترسی آن در Staging/Production است.
- هر تغییر واقعی در Zibal callback/verify، Payment Link، SMS یا release باید پیش از اقدام با این سند و Owner Access Guide تطبیق داده شود.
- Staging deployment فقط از Release Gate #33، package identity، preflight و approval خصوصی برای SHA دقیق مجاز است. Production و `deploy/production` FROZEN / NO TOUCH.

---

## وضعیت جاری امنیت وابستگی‌ها — 2026-12-10

- Develop snapshot base پیش از این refresh مستنداتی: `1abcc52931d561a3c7eea4edd33d51e88a67a4be` (Merge PR #244)؛ آخرین code-bearing baseline: `95d9c027afbc427a0e6f6ce852246b13aab927e6`.
- PR #243، اصلاح امنیتی Carbon، ادغام شد. `nesbot/carbon` در `backend/composer.lock` برابر 3.15.2 است؛ دو advisory مربوطه در Composer audit برطرف شدند.
- Exact PR CI #48493598755 و Post-merge Develop CI #48494435162 هر دو SUCCESS با ۱۹ مرحله کامل هستند.
- PR #244 اسناد Handoff و Checkout را refresh کرد؛ exact PR CI #48495294261 و Post-merge CI #48495800636 نیز روی headهای دقیق SUCCESS شدند.
- این تغییر فقط Lockfile را در Develop اصلاح کرد؛ هیچ Staging package جدیدی ساخته/منتشر نشده و هیچ Production action انجام نشده است.
- آخرین package ثبت‌شده در `deploy/staging` و `deploy/production` همچنان `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` با source `f4f0c9c19be380e145de57523004a31ec090b365` است. این package را با Develop HEAD جدید اشتباه نگیرید.
- Production و `deploy/production` FROZEN / NO TOUCH هستند. Staging فقط از workflow رسمی و پس از poller control، manifest/package verification، preflight read-only و approval خصوصی برای SHA دقیق قابل انتشار است.

---

## چک‌پوینت نهایی کد پیش از Release Candidate Staging — ۲۰۲۶-۱۲-۰۹

این بخش آخرین وضعیت معتبر را ثبت می‌کند و Snapshotهای قبلی را در موارد متعارض supersede می‌کند.

### وضعیت GitHub

- PR #231 (Snappfood payment-link restrictions) merged؛ merge SHA: `ad21784a85c9d5ba604fa02bf4aae05859e31e28`; exact PR CI #48357869828 SUCCESS.
- PR #232 (JSON 401 for unauthenticated API requests) merged؛ merge SHA: `34387025445f2b94e35dde49ca8224ff5dd5473e`; exact PR CI #48359864079 SUCCESS.
- PR #233 (Release Handoff / AI Context / Owner Guide / Changelog / OpenAPI) merged؛ merge SHA: `fa45580e30565511dcfccfe68c8bbfb83b867f60`; exact PR CI #48362604123 SUCCESS؛ post-merge CI #48363163179 SUCCESS.
- PR #235 (customer session confirmation after OTP) merged؛ merge SHA: `10829fb3981762b20437e9534bc2f00c3d0164bd`; exact PR CI [#48363755717](https://github.com/telar-lab/otragh/actions/runs/48363755717) SUCCESS؛ post-merge CI [#48364449968](https://github.com/telar-lab/otragh/actions/runs/48364449968) SUCCESS.
- PR #235 Test-first Red در Run #48363302604 در Type-check شکست مورد انتظار داشت؛ پس از پیاده‌سازی، exact PR CI و post-merge CI کامل سبز شدند.
- CI پس از ادغام #235 شامل Type-check، Frontend tests/build، Backend quality، MySQL idempotency، payment concurrency، Admin session persistence و dependency audit بود؛ تمام ۱۹ مرحله SUCCESS شدند.
- Source code baseline پس از آخرین تغییر کد: `10829fb3981762b20437e9534bc2f00c3d0164bd`. یک PR مستندات جاری ممکن است HEAD develop را تغییر دهد؛ قبل از Build، SHA زنده develop را دوباره از GitHub بخوانید.

### وضعیت اصلاحات

- Snappfood POS از Card-to-Card مستقل است؛ Card-to-Card خاموش و Snappfood POS روشن باقی می‌ماند. برای فاکتور Snappfood ساخت/ارسال Payment Link اتراق ممنوع است؛ SMS عادی فاکتور مجاز است و پرداخت در خود Snappfood ثبت می‌شود.
- API guest حتی با Accept: text/html پاسخ JSON 401 می‌دهد؛ route login تعریف‌نشده دیگر نباید 500 تولید کند. `auth:sanctum` و customer order protection حفظ شده‌اند.
- Customer OTP پس از ورود، `/api/v1/me` را تأیید می‌کند؛ نقش باید customer و شناسه باید همان شناسه پاسخ OTP باشد. در صورت null اولیه یک retry انجام می‌شود؛ role یا user ID متفاوت رد می‌شود.
- `fetchMe(true)` و hydration آدرس‌ها با `allowDuringTransition` اجرا می‌شوند تا session coordinator deadlock نکند.
- Backend OTP از قبل Auth::login، session regenerate/save و تست roundtrip به /me داشته است. اصلاح فرانت‌اند جلوی false-positive ورود را می‌گیرد؛ اما Runtime cookie/session هنوز باید در Staging مرورگر واقعی تست شود.

### وضعیت فعلی Staging

- آخرین بسته ثبت‌شده در `deploy/staging` هنوز package SHA `82249a83177fbea5917a1f33d876e40b087c867d` و source SHA `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df` / build run `48346757068` را دارد؛ شامل PRهای #231، #232 و #235 نیست.
- هیچ release جدیدی بعد از این PRها روی Staging ساخته/فعال نشده؛ Runtime و QC این اصلاحات هنوز اثبات نشده‌اند.
- Workflow `Backend CI and cPanel release` در `.github/workflows/backend-cpanel.yml` فقط `workflow_dispatch` است و ref باید دقیقاً `develop` باشد. Merge به develop به‌تنهایی Staging یا Production را deploy نمی‌کند.
- Staging Poller ردیف ۱ باید فقط طبق Runbook توسط مالک موقتاً متوقف و بعد از Build/approval به command و schedule اصلی بازگردانده شود. Scheduler، Queue و تمام Cronهای Production دست‌نخورده بمانند.
- پس از Build، source SHA، package SHA، build run، `release-manifest.json` و `public/release.json` تطبیق داده شوند؛ دو DB preflight فقط‌خواندنی Staging باید صفر باشند؛ approval خصوصی باید به package SHA دقیق جدید مقید شود؛ سپس poller بازگردد.

### QC اجباری Staging

1. `/release.json` و manifestها باید source/package/build run دقیق را نشان دهند.
2. `/up`، `/api/v1/meta` و readiness مجاز بررسی شوند.
3. Customer OTP → `GET /api/v1/me` با 200 و همان user ID → refresh → quote → `POST /api/v1/orders`؛ هیچ Unauthenticated/401 نباید رخ دهد.
4. Zibal فقط Sandbox/Mock: ایجاد سفارش، Redirect، callback و ثبت وضعیت پرداخت.
5. Snappfood POS: نشانگر Snappfood، روش پرداخت «پرداخت آنلاین (از طریق اسنپ‌فود)»، بدون لینک Zibal/Payment Link اتراق، با حفظ SMS عادی فاکتور.
6. Card-to-Card در UI خاموش و Snappfood POS مستقل و روشن.
7. Storefront/Admin، refresh، assetها، cache headers، گزارش‌ها و رگرسیون‌های مرتبط بررسی شوند.
8. اگر /me پس از OTP 401 شد، sanitized Staging Debug API sessions/session-trace برای تشخیص cookie/session/stateful domain استفاده شود؛ Cookie، OTP، Token یا PII در چت/GitHub/Notion ثبت نشود.

### مرز Production

- Production و `deploy/production` همچنان FROZEN / NO TOUCH هستند؛ هیچ migration/deploy/Cron change انجام نشده است.
- بکاپ کامل cPanel و SQL export قبلاً توسط مالک تأیید شده‌اند؛ درخواست تکرار آن‌ها ممنوع است.
- Production preflight قدیمی برای candidate SHA `3e14a4392517576991f0b1ac05da0ded0c52fe02` معتبر این release نیست. پس از Staging PASS، فقط preflightهای متأثر از package SHA دقیق جدید refresh شوند.
- Production deploy Cron غیرفعال بماند؛ Queue Cron و سایر Cronهای Production تغییر نکنند.
- Promotion فقط از همان package SHA که روی Staging کامل QC شده و پس از Preflight دقیق و تأیید صریح مالک برای SHA دقیق مجاز است.

### اقدام بعدی

از سمت مخزن، اصلاحات کد و CIهای PR و post-merge کامل شده‌اند. ابزار GitHub متصل امکان dispatch دستی Workflow و دسترسی cPanel Cron/File Manager ندارد. گام مالک: توقف موقت فقط Staging Backend Poller ردیف ۱ طبق Runbook، اجرای دستی Workflow روی ref دقیق develop، اعلام package SHA و build run؛ سپس تطبیق manifest و دو preflight. تا قبل از این اقدامات، هیچ ادعای انتشار Staging یا آمادگی Production مطرح نیست.

---

## ۲۰۲۶-۱۲-۰۹ — اصلاح تأیید نشست مشتری پس از OTP (PR #235)

این چک‌پوینت وضعیت قبلی «علت نشست مشتری نامشخص» را دقیق‌تر می‌کند: یک نقص واقعی در فرانت‌اند پیدا و برای اصلاح ارسال شده است؛ علت Runtime کوکی همچنان نیازمند QC است.

### یافته و شواهد

- Backend در `CustomerOtpController::verify` پس از OTP معتبر، `Auth::login`، `session()->regenerate()` و `session()->save()` را اجرا می‌کند.
- تست Backend موجود `test_customer_session_survives_follow_up_api_requests_and_logout_revokes_it` در `backend/tests/Feature/Auth/CustomerOtpTest.php`، درخواست مستقل `GET /api/v1/me` پس از OTP را 200 و logout بعدی را 401 بررسی می‌کند.
- Admin login در `src/api/admin.ts` با `confirmAdminSession(() => fetchMe(true))` نشست را قبل از پذیرش UI تأیید می‌کند.
- Customer OTP login در نسخه قبلی `src/api/customer.ts` فقط پاسخ OTP را به User تبدیل می‌کرد و `/api/v1/me` را تأیید نمی‌کرد؛ در نتیجه UI می‌توانست مشتری را واردشده نشان دهد، در حالی که درخواست Checkout بعدی در Backend مهمان بود.
- PR #235: [Confirm customer session after OTP login before marking signed in](https://github.com/telar-lab/otragh/pull/235).

### اصلاح در PR #235

- پس از OTP، نشست با `GET /api/v1/me` تأیید می‌شود؛ نقش باید customer و شناسه باید دقیقاً با شناسه پاسخ OTP برابر باشد.
- در صورت null بودن پاسخ اول، یک retry کوتاه انجام می‌شود؛ اگر نشست معتبر نشد، UI ورود موفق را اعلام نمی‌کند.
- نشست متعلق به نقش یا مشتری دیگر پذیرفته نمی‌شود.
- بررسی `/me` و hydration آدرس‌ها با `allowDuringTransition=true` داخل transition موجود اجرا می‌شود تا قفل درخواست نشست deadlock نکند.
- تست‌های واحد `src/api/sessionBootstrap.test.ts` پنج حالت را پوشش می‌دهند: تأیید موفق، retry پس از پاسخ اولیه null، نشست نامعتبر، نقش اشتباه و شناسه مشتری متفاوت.
- Test-first Red: Run [#48363302604](https://github.com/telar-lab/otragh/actions/runs/48363302604) روی Commit اولیه PR با شکست مورد انتظار در Type-check (helper هنوز پیاده‌سازی نشده بود) پایان یافت. سپس پیاده‌سازی اضافه شد؛ CI روی آخرین commit باید دوباره اجرا و سبز شود.
- تست Backend موجود customer session roundtrip حفظ شده است؛ هیچ `auth:sanctum` حذف نشده و endpoint سفارش عمومی نشده است.

### مرز تشخیص

این اصلاح تضمین می‌کند رابط سایت فقط وقتی مشتری را واردشده بداند که Backend همان مشتری را در نشست جاری بشناسد. اگر تأیید `/me` پس از OTP همچنان 401 شود، این دیگر با موفقیت ظاهری UI پنهان نمی‌ماند و باید از Debug API استیجینگ، session/cookie/stateful-domain با داده sanitized ریشه‌یابی شود. بنابراین این PR به‌تنهایی اثبات نمی‌کند مشکل Runtime کوکی حل شده است.

### اثر بر Release

- PR #235 اکنون ادغام شده و CI دقیق آن و Post-merge CI هر دو SUCCESS هستند؛ با این حال بسته Staging جدید تا اجرای QC نهایی و بررسی بسته دقیق ساخته/فعال نشده است.
- آخرین بسته ثبت‌شده Staging همچنان package SHA `82249a83177fbea5917a1f33d876e40b087c867d` و source SHA `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df` / build run `48346757068` است؛ این بسته شامل PRهای #231، #232 و #235 نیست.
- پس از ادغام PR #235، source SHA زنده develop را دوباره بخوانید؛ Build رسمی Staging باید از همان ref انجام شود.
- سپس Staging QC مشتری: OTP → `/api/v1/me` 200 با همان شناسه → refresh → quote → ثبت سفارش → Zibal Sandbox. اگر `/me` تأیید نشد، مسیر Checkout را به‌عنوان PASS علامت نزنید.
- Production و `deploy/production` همچنان FROZEN هستند.

---

## چک‌پوینت معتبر انتشار Staging — ۲۰۲۶-۱۲-۰۹، پس از ادغام PRهای #231 و #232

این بخش وضعیت جاری را ثبت می‌کند و Snapshotهای قدیمی‌تر همین سند را در موارد متعارض supersede می‌کند.

### وضعیت کد و CI

- مخزن: `telar-lab/otragh`؛ شاخه هدف: `develop`.
- PR #231 با عنوان «Prevent Otragh payment links for Snappfood invoices» با روش squash ادغام شد؛ merge commit: `ad21784a85c9d5ba604fa02bf4aae05859e31e28`.
- PR #232 با عنوان «Return JSON 401 for unauthenticated API requests» با روش squash ادغام شد؛ merge commit و کد پایهٔ پس از ادغام اصلاحات: `34387025445f2b94e35dde49ca8224ff5dd5473e`. برای Build نهایی، SHA زندهٔ `develop` را پس از ادغام PR مستندات #233 از GitHub دوباره بخوانید؛ این SHA مرجع Release Candidate خواهد بود.
- CI دقیق PR #231: [Run #48357869828](https://github.com/telar-lab/otragh/actions/runs/48357869828) — **SUCCESS**.
- CI دقیق PR #232: [Run #48359864079](https://github.com/telar-lab/otragh/actions/runs/48359864079) — **SUCCESS**؛ تست‌های Frontend، Build، Backend، MySQL/InnoDB و نشست Admin در MySQL همگی تکمیل شدند.
- Post-merge run مربوط به commit اول (#231)، یعنی [Run #48361242982](https://github.com/telar-lab/otragh/actions/runs/48361242982)، با ورود push بعدی لغو شد؛ این لغو به معنی شکست تست نیست.
- Post-merge run روی commit نهایی فعلی (#232)، [Run #48361266138](https://github.com/telar-lab/otragh/actions/runs/48361266138)، در تاریخ ۲۰۲۶-۱۲-۰۹ با **SUCCESS** پایان یافت. تمام ۱۹ مرحله از جمله type-check، Frontend tests/build، Backend quality، MySQL idempotency، payment concurrency، Admin session persistence و dependency audit موفق شدند.
- هیچ‌یک از PRها Review یا Review Thread حل‌نشده نداشتند؛ هر دو ادغام شده‌اند.

### تغییرات ادغام‌شده

**PR #231 — رفتار سفارش‌های اسنپ‌فود**
- تشخیص Snappfood POS از فلگ Card-to-Card مستقل شد؛ تنظیم جاری Build همچنان `VITE_CARD_TO_CARD=false` و `VITE_SNAPFOOD_POS=true` است.
- نقاط ورود ساخت لینک پرداخت اتراق برای فاکتور Snappfood در UI ادمین پنهان شد.
- Backend ساخت لینک و ارسال SMS لینک پرداخت اتراق برای سفارش Snappfood را رد می‌کند و لینک فعال قدیمی همان سفارش را لغو می‌کند.
- پیامک عادی فاکتور همچنان مجاز است.
- پرداخت سفارش در سامانه Snappfood انجام می‌شود و در گزارش مالی اتراق به‌عنوان روش پرداخت «پرداخت آنلاین (از طریق اسنپ‌فود)» ثبت می‌شود؛ این جریان به Zibal/درگاه اتراق متصل نیست.

**PR #232 — پاسخ API برای مهمان**
- در درخواست API بدون نشست معتبر، حتی اگر مرورگر `Accept: text/html` بفرستد، API باید JSON 401 با کد `UNAUTHENTICATED` بدهد و به مسیر login تعریف‌نشده Redirect نکند.
- `auth:sanctum` روی `/api/v1/me` و `/api/v1/orders` حفظ شده است؛ هیچ مسیر سفارش عمومی یا bypass احراز هویت ایجاد نشده.
- تست‌های رگرسیون برای GET `/api/v1/me` و POST `/api/v1/orders` اضافه شده‌اند.
- این اصلاح علت 500 ناشی از `Route [login] not defined` را رفع می‌کند؛ **علت اصلی اینکه نشست مشتری واردشده در Checkout شناسایی نمی‌شود هنوز اثبات نشده و نباید این باگ را حل‌شده اعلام کرد.**

### وضعیت بسته و Runtime استیجینگ

- آخرین بسته ثبت‌شده در `deploy/staging` همچنان package SHA برابر `82249a83177fbea5917a1f33d876e40b087c867d` است.
- `public/release.json` در همان شاخه source SHA برابر `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df`، ref برابر `develop` و build run برابر `48346757068` را گزارش می‌کند؛ `release-manifest.json` نیز همین Source/Run را تأیید می‌کند.
- بنابراین بسته فعلی شامل PRهای #231 و #232 نیست. **هیچ‌یک از این دو اصلاح هنوز روی Staging منتشر نشده‌اند.**
- Staging در آخرین بررسی قبلی `/up` را با `Application up` و `/api/v1/meta` را سالم پاسخ داده بود؛ اما درخواست مستقیم مرورگری به `/api/v1/me` با خطای 500 روبه‌رو شد و Stack Trace، `Route [login] not defined` را نشان داد. این شواهد علت خطای 500 را مشخص می‌کند، نه علت گم‌شدن نشست مشتری.
- پرداخت و SMS واقعی در QC ممنوع است؛ پرداخت درگاه فقط Sandbox/Mock.

### مسیر کنترل‌شده ساخت و فعال‌سازی Staging

1. ابتدا Post-merge Backend quality روی HEAD نهایی `develop` باید **SUCCESS** شود.
2. فقط Cron مربوط به **Staging Backend Poller ردیف ۱** طبق Runbook و با حفظ command/schedule اصلی، موقتاً متوقف شود؛ Scheduler، Queue و تمام Cronهای Production دست‌نخورده بمانند.
3. از GitHub Actions، Workflow `Backend CI and cPanel release` در فایل `.github/workflows/backend-cpanel.yml` به‌صورت دستی (`workflow_dispatch`) روی ref دقیق `develop` اجرا شود. Workflow شرط می‌کند ref برابر `develop` باشد؛ Push/merge به develop به‌تنهایی بسته Staging را منتشر نمی‌کند.
4. پس از Build، package SHA شاخه `deploy/staging`، source SHA، build run، `release-manifest.json` و `public/release.json` با هم تطبیق داده شوند. تأیید قبلی برای package SHA قدیمی معتبر نیست.
5. دو Query فقط‌خواندنی سازگاری پرداخت روی دیتابیس **Staging** از همین Runbook اجرا شوند و هر دو باید صفر باشند. هیچ SQL write یا Migration دستی انجام نشود.
6. مالک از طریق File Manager، در فایل private مشترک Staging، approval را فقط به package SHA دقیق جدید مقید کند؛ مقدار secret یا محتوای کامل `.env` نباید در چت/GitHub/Notion ارسال شود.
7. فقط Staging Backend Poller ردیف ۱ به command و schedule اصلی خود بازگردد. Scheduler/Queue/Production Cron تغییر نکنند.
8. پس از فعال‌شدن، runtime marker و `/release.json` باید دقیقاً با package/source/run مورد انتظار منطبق باشند؛ سپس `/up`، `/api/v1/meta` و در صورت دسترسی مجاز `/api/v1/health/ready` بررسی شوند.

### QC رفتاری اجباری پس از فعال‌سازی

- ورود مشتری با OTP در همان مرورگر؛ سپس `GET /api/v1/me` باید 200 و پروفایل همان مشتری را برگرداند.
- پس از refresh و جابه‌جایی بین صفحات، `/api/v1/me` همچنان 200 بماند؛ کوکی نشست/XSRF در درخواست‌ها حفظ شود.
- ساخت Quote و سپس `POST /api/v1/orders` با نشست معتبر باید سفارش را یک‌بار بسازد؛ پاسخ 401 یا خطای Unauthenticated قابل قبول نیست.
- ادامه مسیر Checkout تا Redirect به Zibal Sandbox و بازگشت/تأیید callback در محیط آزمایشی؛ بدون تراکنش واقعی.
- اگر `/api/v1/me` پس از OTP همچنان 401 باشد، علت نشست با شواهد sanitized از Staging Debug API (`sessions` و `session-trace`) بررسی شود؛ Cookie، OTP، Token، شماره تلفن یا داده مشتری در چت ثبت نشود.
- یک سفارش Snappfood POS: نشانگر Snappfood و روش پرداخت درست در گزارش مالی ثبت شود؛ هیچ لینک Zibal/Payment Link اتراق در UI/API/SMS ساخته یا ارسال نشود؛ SMS عادی فاکتور همچنان مجاز باشد.
- Card-to-Card در UI خاموش و Snappfood POS مستقل و فعال باشد.
- چک‌های پایه Storefront/Admin، refresh، assetها، cache headers، گزارش‌ها و رگرسیون‌های مرتبط نیز اجرا شوند.

### مرز Production

- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند؛ هیچ Migration یا Deploy تولیدی انجام نشده است.
- بکاپ کامل cPanel و Export SQL قبلاً توسط مالک تأیید شده‌اند؛ از مالک درخواست تکرار بکاپ نکنید.
- DB preflight و داده‌های مبنا قبلاً برای Release Candidate قدیمی انجام شده‌اند، اما به‌دلیل تغییر کد/بسته، نتیجه تأیید SHA قدیمی مجوز Release جدید نیست. پس از Staging PASS فقط بررسی‌های متأثر از package SHA دقیق جدید باید به‌روزرسانی و تأیید شوند؛ از تکرار بی‌دلیل مراحل کامل‌شده پرهیز کنید.
- Candidate قبلی Production با package SHA `3e14a4392517576991f0b1ac05da0ded0c52fe02` مربوط به نسخه قبلی است و نباید برای این Release جدید استفاده شود.
- Production deploy Cron همچنان غیرفعال است؛ Queue Cron و سایر Cronهای Production تغییر نکنند.
- Promotion فقط از همان package SHA که روی Staging کامل QC شده، با Workflow دستی رسمی و پس از Preflight دقیق و تأیید صریح مالک برای SHA دقیق مجاز است.

### وضعیت جاری و گام بعدی

- Post-merge CI run `48361266138` روی `develop` اکنون **SUCCESS** است. گام فعلی: CI مربوط به PR مستندات #233 باید **SUCCESS** شود؛ سپس PR مستندات ادغام و CI پس از ادغام آن نیز بررسی شود.
- پس از آن بسته Staging از HEAD نهایی و مستندشده ساخته شود. دستیار متصل در این مرحله ابزار Dispatch دستی GitHub Actions و دسترسی cPanel Cron/File Manager ندارد؛ بنابراین اجرای دستی Workflow، توقف/بازگرداندن Cron Staging و ثبت approval خصوصی اقدام مالک است. هیچ‌کدام از Cronها یا Production را دستیار تغییر نداده است.
- پایان Staging فقط پس از تطبیق Release SHA، Preflight، فعال‌سازی، Runtime verification و QC رفتاری فوق مجاز است.

---

## چک‌پوینت معتبر انتشار Staging — ۲۰۲۶-۱۲-۰۸ (پس از PR #222)

این بخش مرجع وضعیت فعلی است و هر SHA یا وضعیت قدیمی‌تر در ادامهٔ این سند را در صورت تعارض supersede می‌کند.

- HEAD فعلی `develop`: `8025a7d904180577fa7e545ceb69c9bbb9432c94`؛ PR #222 ادغام شده است.
- اجرای پس از ادغام Backend quality، Run [#48066040126](https://github.com/telar-lab/otragh/actions/runs/48066040126)، روی همین SHA دقیق **SUCCESS** است. تمام Job اصلی و gateهای آن، از جمله Backend quality، تست‌های MySQL/InnoDB و audit، تکمیل شده‌اند.
- HEAD فعلی بستهٔ Staging در زمان این بررسی `deploy/staging`: `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e`. فایل `public/release.json` هنوز source `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را نشان می‌دهد. بنابراین بستهٔ موجود تغییرات PRهای #219 تا #222 را ندارد و Release Candidate جدید هنوز ساخته نشده است.
- مقایسهٔ `develop` با `deploy/staging` وضعیت `diverged` دارد؛ هیچ merge یا push مستقیم بین این شاخه‌ها مجاز نیست. فقط Workflow رسمی بستهٔ Staging را از روی `develop` تولید و fast-forward می‌کند.
- Workflow رسمی `Backend CI and cPanel release` در `.github/workflows/backend-cpanel.yml` فقط `workflow_dispatch` است و شرط اجرای آن ref برابر `develop` است. در اتصال GitHub فعلی ابزار dispatch در دسترس نیست؛ بنابراین این بررسی هیچ workflow، package publication یا deployment جدیدی اجرا نکرده است. اجرای آن باید از GitHub Actions UI انجام شود.
- گام بعدی: مالک فقط Staging Backend Poller ردیف ۱ را طبق دستورالعمل همین اسناد کنترل کند؛ سپس Workflow رسمی را روی ref دقیق `develop` اجرا کند. پس از ساخت بسته، source SHA، package SHA، build run و manifestها تطبیق داده شوند؛ دو DB preflight فقط‌خواندنی هر دو باید صفر باشند؛ approval خصوصی باید به package SHA دقیق جدید متصل شود؛ سپس فقط همان poller به command/schedule اصلی بازگردد.
- بعد از فعال‌شدن بسته، Runtime identity/health، `/release.json`، `/up`، `/api/v1/meta`، cache headers، assetهای واقعی SPA و QC رفتاری/واکنش‌گرا باید بررسی شوند. CI سبز به‌تنهایی اثبات انتشار یا پذیرش Staging نیست.
- پرداخت فقط Sandbox/Mock است؛ پرداخت واقعی، refund، settlement، پیامک انبوه و پیام واقعی مشتری در این روند مجاز نیست.
- این مسیر صرفاً برای انتشار نهایی روی **Staging** است. `deploy/production` و Production همچنان **FROZEN / NO TOUCH** می‌مانند.

---

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۸

- آخرین HEAD تأییدشده شاخه `develop`: `6be8338641a86253c84318755342ffbef8d0e604`.
- PR #220 (اصلاح نوار تب‌های Admin)، PR #219 (دروازه‌های انتشار) و PR #221 (به‌روزرسانی چک‌پوینت) ادغام شده‌اند؛ PR #218 به‌دلیل دامنه ترکیبی و مستندات قدیمی بدون ادغام بسته شد و نباید merge شود.
- Post-merge Backend quality run [#47944965632](https://github.com/telar-lab/otragh/actions/runs/47944965632) روی همین SHA دقیق **SUCCESS** است؛ هر ۱۹ مرحله، شامل type-check، تست‌های Frontend، build، کنترل‌های Backend، تست‌های MySQL/InnoDB و dependency audit موفق شدند.
- بسته فعلی `deploy/staging` همچنان package/source SHA برابر `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e` / `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را دارد؛ manifest شاخه و `public/release.json` با یکدیگر منطبق‌اند. این بسته PRهای #220، #219 و #221 را شامل نمی‌شود.
- هنوز Release Candidate جدید Staging ساخته یا فعال نشده و Runtime یا QC رفتاری نسخه جدید تأیید نشده است. CI سبز به‌تنهایی به معنی deploy یا پذیرش Staging نیست.
- اجرای workflow رسمی Staging دستی است و از ابزار GitHub متصل امکان dispatch ندارم؛ مالک باید پس از کنترل فقط Staging Backend Poller طبق Runbook آن را از Actions روی ref دقیق `develop` اجرا کند. سپس تطبیق manifest/SHA، دو preflight فقط‌خواندنی با نتیجه صفر، approval خصوصی مقید به package SHA دقیق، بازگرداندن poller، Runtime verification و QC کامل الزامی است.
- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند. حتی پس از PASS کامل Staging، هیچ promotion یا deploy تولیدی بدون دستور جداگانه و صریح کاربر مجاز نیست.
- پرداخت واقعی، refund، settlement، پیامک انبوه یا پیام واقعی مشتری انجام نشود؛ تست پرداخت فقط Sandbox/Mock است.

## تحویل به مالک
- workflow رسمی release فقط دستی و روی ref develop اجرا شود؛ ابتدا poller ردیف ۱ Staging کنترل شود.
- پس از build، package SHA و source SHA در manifestها تطبیق داده شوند؛ دو DB preflight فقط‌خواندنی هر دو باید صفر باشند.
- approval خصوصی فقط به SHA دقیق بسته تازه متصل شود؛ سپس poller با command و schedule اصلی بازگردد.
- Runtime release marker، /release.json، /up، /api/v1/meta، cache headers و assetهای SPA بررسی شوند.
- تست پرداخت فقط Sandbox/Mock است؛ charge، refund، settlement یا SMS واقعی در این handoff مجاز نیست.

---

## ۲۰۲۶-۱۲-۰۶ — وضعیت فعال Staging و انتشار اصلاح نشست مدیریت

- runtime فعال `https://dev.otragh3.ir` طبق یادداشت [CUSTOMER_CLUB_STAGING_APPLIED_2026-12-06_FA.md](../release/CUSTOMER_CLUB_STAGING_APPLIED_2026-12-06_FA.md) منبع `e344c5c1dd0bf668ac92e7794bcce298f3b00d5d`، ref برابر `develop` و build run برابر `47668005154` را گزارش می‌کند.
- SHA بستهٔ فعال در شاخهٔ `deploy/staging`: `4ce8b7b1cd1efc6f842da7d0038a730494b43d82`.
- این بسته فعال است و route-level session lock مربوط به PR #196 را دارد؛ اما قبل از ادغام PR #206 ساخته شده و هماهنگ‌کنندهٔ API/CSRF و تغییرات UI logout در PR #206 را شامل نمی‌شود.
- PR #206 با merge commit `70a7fe2221be88c9b15acb2df6ae9afd46992f46` ادغام شده است. Develop فعلی `12d0d9ecff71dc838fed18148380ce06a33e48ef` است و Backend quality پس از ادغام [#47671205410](https://github.com/telar-lab/otragh/actions/runs/47671205410) موفق شده است.
- Live-Origin push run [#47671196903](https://github.com/telar-lab/otragh/actions/runs/47671196903) فقط syntax و response-order validator را اجرا کرد؛ job واقعی مرورگرها به‌علت push skip شد. بنابراین هنوز هیچ پذیرش runtime برای PR #206 ثبت نشده است.
- اجرای Live-Origin شمارهٔ ۳۳ [#47665797954](https://github.com/telar-lab/otragh/actions/runs/47665797954) روی runtime قبلی نشان داد logout موفق است و `/api/v1/me` بلافاصله و پس از مکث ۴۰۱ می‌دهد، اما یک پاسخ دیررس Admin orders پس از logout کوکی نشست و Remember را دوباره نوشت.
- برای آزمودن اصلاح، بستهٔ تازه باید از SHA دقیق Develop یعنی `12d0d9ecff71dc838fed18148380ce06a33e48ef` ساخته شود. بستهٔ فعلی `4ce8b7b1...` شامل PR #206 نیست.
- فرایند مالک برای انتشار: توقف موقت **فقط** Cron poll/deploy ردیف ۱ استیجینگ؛ dispatch دستی workflow **Backend CI and cPanel release** روی ref دقیق `develop`; بررسی SHA و manifest؛ اجرای دو Preflight فقط‌خواندنی دیتابیس (هر دو باید صفر باشند)؛ ثبت تأیید خصوصی در env استیجینگ برای همان SHA بسته؛ بازگرداندن فقط poller ردیف ۱ به فرمان و زمان‌بندی اصلی؛ سپس تأیید runtime identity/health.
- پس از تأیید `/release.json` runtime روی SHA بستهٔ جدید، Live-Origin دستی اجرا شود. معیار پذیرش: ۲۰ چرخهٔ ورود/خروج در Chromium و ۲۰ چرخه در Firefox، ۴۰۱ پایدار پس از logout، نبود پاسخ دیررس Admin با ۲۰۰ یا Set-Cookie، حذف Remember cookie، موفقیت ورود بعدی و نبود page error.
- باشگاه مشتریان در runtime فعلی عمداً خاموش است (`club_settings.is_enabled = false`). این موضوع مستقل است؛ در این انتشار آن را روشن نکنید.
- هیچ پرداخت واقعی یا SMS واقعی در تست مجاز نیست. Production و `deploy/production` **FROZEN / NO TOUCH** هستند.


---

## Final pre-Staging checkpoint — 2026-12-05 (Develop CI #808 PASS)

This checkpoint supersedes earlier release-state entries below wherever they conflict.

- Current Develop HEAD: `e0b726f2729858d4ace47cd7737986e46003135f`; PR #189 exact-head CI #807 / `47564324728` and post-merge Develop CI #808 / `47564625493` both completed **SUCCESS**.
- Dependency parity updates `source-map-js@1.3.0`, `symfony/http-foundation@8.1.13` and `symfony/http-kernel@8.1.13` are integrated. Develop's prior Symfony 8.1.12 was already patched for earlier advisories; no vulnerability in 8.1.12 is asserted.
- Current Staging artifact: `deploy/staging` package SHA `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; source SHA `8f674d3516abff9c72467b3eeb04faafa6cf9838`; build Run `47531045346`. The source is eight commits behind Develop and does not include PR #186/#187/#188/#189. Do not treat it as the release candidate or assume it is active on cPanel.
- No new Staging package dispatch, read-only payment DB preflight for a new package, exact-SHA owner approval, deployment, migration or behavioral QC has occurred.
- Develop vs Main remains diverged 651 ahead / 13 behind. PR #32 remains **BLOCKED — DO NOT MERGE**; do not merge source/artifact histories or import legacy Zarinpal files.
- Branch inventory: 129 refs (5 canonical + 124 working); 122 PR records (89 merged, 32 closed without merge, 1 open #32); three orphan refs. All five canonical branches report `protected=false`; Issue #39 remains owner/Admin configuration work.
- All 35 in-scope Issues remain evidence-gated. CI success confirms source/test gates only; it does not prove live Staging deployment or behavioral acceptance. Retain the Admin tab-strip/cache/session, checkout, payment, POS, SMS, customer-account, dashboard, routing, QR and framework-runtime QC gates.
- Final owner actions only after this checkpoint PR and its exact-head CI pass: pause only Staging poller row 1 (not Scheduler/Queue/Production Cron), dispatch the official backend release from `develop`, verify the exact package SHA and `public/release.json`, run the two read-only Staging DB checks (both zero), set approval bound to the exact package SHA in private `.env`, restore only the poller to its original schedule, then verify runtime identity/health and complete the QC matrix.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment, real SMS, Production DB or deploy action is authorized.

---

## Latest authoritative checkpoint — 2026-12-05 (PR #188 merged; Develop CI #806 PASS; dependency parity follow-up)

This checkpoint supersedes earlier release-state entries below wherever they conflict.

- Current Develop HEAD: `e12f0146c8167d1c00a9497d379c31a6d7ec8e83`; PR #188 exact-head CI #805 / `47563590095` and post-merge Develop CI #806 / `47563871279` both completed **SUCCESS**.
- PR #189 is a lock-only patch parity update for Symfony `http-foundation` and `http-kernel` 8.1.13. The previous 8.1.12 was already patched for earlier advisories; no vulnerability in 8.1.12 is asserted. Wait for exact-head CI before merge.
- Current Staging artifact: `deploy/staging` package SHA `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; source SHA `8f674d3516abff9c72467b3eeb04faafa6cf9838`; build Run `47531045346`. The source is seven commits behind Develop and does not include PR #186, #187, #188 or #189. Do not treat it as the release candidate or assume it is active on cPanel.
- No new Staging package dispatch, read-only payment DB preflight for a new package, exact-SHA owner approval, deployment, migration or behavioral QC has occurred.
- Current Develop vs Main: 650 ahead / 13 behind; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**; its base SHA metadata is stale relative to Main. Do not merge source/artifact histories or import legacy Zarinpal files.
- Branch inventory: 128 refs (5 canonical + 123 working); 121 PR records (88 merged, 32 closed without merge, 1 open #32); three orphan refs. All five canonical branches report `protected=false`; Issue #39 remains owner/Admin configuration work.
- All 35 in-scope Issues remain evidence-gated. CI success confirms source/test gates only; it does not prove live Staging deployment or behavioral acceptance. Retain the Admin tab-strip/cache/session, checkout, payment, POS, SMS, customer-account, dashboard, routing, QR and framework-runtime QC gates.
- Final owner actions only after repository-side implementation/integration and CI are complete: pause only the identified Staging poller row 1 (not Scheduler/Queue/Production Cron), dispatch the official backend release from `develop`, verify the exact package SHA and `public/release.json`, run the two read-only Staging DB checks (both zero), set approval bound to the exact package SHA in private `.env`, restore only the poller to its original schedule, then verify runtime identity/health and complete the QC matrix.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment, real SMS, Production DB or deploy action is authorized.

---

## Latest authoritative checkpoint — 2026-12-05 (Develop CI #800 PASS; no new Staging release)

This checkpoint supersedes earlier release-state entries below wherever they conflict.

- Current Develop HEAD: `89faa5b0cc8b28fde27f13fa03e4f7fc1618f227`. PR #187 exact-head Backend quality Run #799 / `47562508539` and post-merge Develop Run #800 / `47562705006` both completed **SUCCESS**.
- PR #187 updates `source-map-js` to 1.3.0. CVE-2026-93749 is fixed in 1.2.2; previous 1.2.4 was not affected. This was a dependency parity/current-release update.
- Current Staging artifact: `deploy/staging` package SHA `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; source SHA `8f674d3516abff9c72467b3eeb04faafa6cf9838`; package build Run `47531045346`. It is behind Develop and does not include PR #186/#187. Do not treat this artifact as the current release candidate or assume it is active on cPanel.
- No new Staging package dispatch, read-only payment DB preflight for a new package, exact-SHA owner approval, deployment, migration or behavioral QC has occurred.
- Current Develop vs Main: 649 ahead / 13 behind; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**; its base SHA metadata is stale relative to Main. Do not merge source/artifact histories or import the legacy Zarinpal files.
- Branch inventory: 127 refs (5 canonical + 122 working); 120 PR records (87 merged, 32 closed without merge, 1 open #32); three orphan refs. All five canonical branches report `protected=false`; Issue #39 remains owner/Admin configuration work.
- All 35 in-scope Issues remain evidence-gated. CI success confirms code/test gates only; it does not prove live Staging deployment or behavioral acceptance. In particular, retain the Admin tab-strip/cache/session, checkout, payment, POS, SMS, customer-account, dashboard, routing, QR and framework-runtime QC gates.
- Final owner actions must be requested only after repository-side implementation, integration and CI are complete: manual official GitHub Actions `workflow_dispatch` from `develop`, exact package SHA/manifests, two read-only Staging DB checks (both zero), approval bound to the exact package SHA, and restoration of only the identified Staging poller to its original schedule. Scheduler/Queue and every Production Cron remain untouched.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment, real SMS, Production DB or deploy action is authorized.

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

> ## Latest checkpoint — 2026-12-04 (Issue #109 regression isolated; migration candidate under CI)
>
> - Current Develop baseline remains `5332fa6959fc83d982041f03144bdd7dec540014`; PR #167 is a Draft targeting Develop from this baseline.
> - Four owner-reported Staging defects: #158 dashboard date filters, #159 unavailable Admin menu items, #160 Admin tab-strip overflow, and #109 pre-payment storefront order creation failure. PRs #161/#164/#165 are merged and CI-green; all three still require owner Staging retest.
> - Issue mapping correction: #109 is the storefront order-creation/validation defect. GitHub Issue #43 is the separate online-checkout payment lifecycle (start/status/retry/ownership/idempotency) and remains related but distinct.
> - CI #720 on PR #167's dedicated clean-database test completed with 347 passed / 1 failed. The only failure proved that migrations leave `sales_channels` empty and omit `storefront`.
> - PR #167 adds idempotent insert-ignore migration rows for `storefront` and `pos`, preserving existing names and active/inactive state. Tests cover all three storefront payment methods and migration idempotency. Current head `8345d33fc45b0f601d7beeaff8ef8130f520af4d`; CI #721 is in progress, not yet passed.
> - Laravel v13.45.0 is merged and CI-verified in Develop via PR #163; Issue #162 remains open until Staging verification.
> - Live Staging package remains `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Run #140. No new package, preflight, owner approval, deployment, DB operation, or runtime retest has occurred.
> - Issue #33 remains the release gate. Do not dispatch the manual backend release workflow until the owner has provided a fresh screenshot identifying the exact Staging backend poll/deploy Cron command and original schedule. Do not edit unidentified Cron jobs.
> - Production and `deploy/production` remain **FROZEN / NO TOUCH**.
>
> ---
>
> ## Latest authoritative checkpoint — 2026-12-04 (Laravel dependency security fixed; Develop CI #716 passed)
>
> - Current `develop` HEAD: `36b7410fcd4574a56b777c3fe7c934c1d56393a4`; exact post-merge Backend quality Run #716 (`47315279301`) completed **SUCCESS** on this SHA.
> - Laravel Composer audit blocker: previous lockfile v13.43.0 was affected by GHSA-c25c-x5r7-2v5m / CVE-2026-142610. Security PR #163 upgraded `backend/composer.lock` to Laravel v13.45.0 and merged at `760ecfc39d9c71fac2ff55af33dad5bbcd4d699f`. Exact PR-head Run #708 (`47311224195`) passed. Develop Run #716 confirms backend dependency installation with v13.45.0, backend quality including Composer audit, frontend type-check/tests/build, both MySQL/InnoDB gates and frontend dependency audit all passed. No audit bypass.
> - PR #161 / #164 / #165 are merged; Issues #158/#159/#160 have CI-green code fixes and remain open for owner Staging retest. Issue #43 storefront order creation failure for online/POS/cash remains open and unverified; suspected missing `sales_channels.storefront` seed is not confirmed.
> - Five canonical branch HEADs (GitHub refreshed 2026-12-04): `develop` = `36b7410fcd4574a56b777c3fe7c934c1d56393a4`; `main` = `66e4bf1152ea36b46746a607532ce29e835c5ddd`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `0c18ff550776fd5c8476d0eb74c71f86e223773b`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`. GitHub currently reports branch protection false for all five; no protection setting was changed.
> - Current live Staging remains the previously verified package SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, build Run #140. It does **not** contain the fixes in PRs #161/#164/#165 or the Laravel v13.45.0 security update. No new package, Cron change, migration, DB mutation, deployment or new package-SHA owner approval has occurred.
> - Release sequence remains unchanged: refresh Cron and release workflow, control only the identified Staging poller if required, build from exact Develop SHA, verify artifact and package SHA, run read-only DB preflight, obtain owner approval bound to the exact package SHA, restore the poller, then runtime/QC. Never reuse approval from the old package.
> - Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Production Cron, config, DB, files or release branch may be changed without separate explicit approval for that specific operation/deployment. PR #32 remains **BLOCKED — DO NOT MERGE**.
>
> ---

> ## Latest authoritative checkpoint — 2026-12-03 (PR #156 merged; post-merge CI #703 passed)
>
> - Current `develop` HEAD: `d10cd4b9c0d0d12d3223d58bbbd2fec060d9e3bc`. PR #156 merged to this SHA; its exact PR-head Backend quality Run #702 (`47150976919`) passed. Exact post-merge Develop Run #703 (`47151614182`) also completed **SUCCESS** on this exact SHA.
> - Five canonical refs: `develop` = `d10cd4b9c0d0d12d3223d58bbbd2fec060d9e3bc`; `main` = `66e4bf1152ea36b46746a607532ce29e835c5ddd`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `f5229d19c58882a444b51ea32b587bbda7f8af09`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`.
> - Current Develop vs Staging: diverged **751 ahead / 114 behind**, merge base `7a2563019adff4fb4be4410c81bada949dad3f71`; Develop vs Main: diverged **626 ahead / 12 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**. Do not merge artifact histories.
> - Existing `deploy/staging` package is historical: HEAD `f5229d19c58882a444b51ea32b587bbda7f8af09`, manifest source `39b326690feca1e9cc8b03f81d476cf6f2890d34`, build Run #46676382191. It is not the current Develop candidate.
> - Active owner-confirmed cPanel Staging topology is one Backend repository and one Backend poll/deploy Cron. The Backend workflow builds and bundles the SPA inside the Laravel package. No separate Frontend cPanel repository/Cron is confirmed; `deploy/frontend` remains in the five-branch inventory but its standalone publisher is inactive for this host.
> - No new Staging package, preflight, exact-package owner approval, Cron change, deployment, migration, runtime identity verification, or behavioral QC has occurred. Before release dispatch, the owner must provide a fresh Cron Jobs screenshot showing the exact Staging backend poll/deploy command and original schedule. Do not edit any Cron before it is positively identified; Scheduler, Queue and all Production Cron jobs remain untouched.
> - The owner must personally test Staging and explicitly confirm correctness before Production is considered. Production and `deploy/production` remain **FROZEN / NO TOUCH**; every Production deployment requires a separate explicit owner approval for that specific action and release SHA.
>
> ---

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
> ## وضعیت مرجع و قواعد تداوم — Snapshot تأییدشده 2026-12-03
>
> این بخش بر هر Snapshot یا وضعیت جاری قدیمی‌تر در ادامه سند مقدم است. وضعیت واقعی باید در هر اجرای بعدی دوباره از GitHub خوانده شود.
>
> ### وضعیت مخزن و شاخه‌ها
> - مخزن: `telar-lab/otragh`
> - `develop`: `a370bb1fa38a078367f86fb5c0ceee969ed9128c`
> - `main`: `694403f866bbee0032293e263c086481c1d423c3`
> - `deploy/staging`: `f5229d19c58882a444b51ea32b587bbda7f8af09`
> - `deploy/production`: `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`
> - مقایسه GitHub: Develop نسبت به Main برابر 594 جلو / 11 عقب؛ نسبت به deploy/staging برابر 719 جلو / 114 عقب؛ نسبت به deploy/production برابر 719 جلو / 103 عقب. هر سه تاریخچه Diverged هستند؛ Merge مستقیم ممنوع است.
> - Branch protection در بررسی GitHub برای develop، main، deploy/staging و deploy/production فعال نبود و Required Checks ثبت نشده بود. موضوع باید در Issue #39 با اقدام مالک/ادمین تعیین تکلیف شود؛ این بررسی هیچ تنظیمی را تغییر نداده است.
>
> ### PR و CI
> - PR #139 ادغام شده است: Merge commit `63b332c7951352935e8dabce42a968812a022fc0`. آخرین CI روی PR head `3d27313447e66a4c6341d957efbd9f763d5c7f38` در Run #47031543591 موفق بود؛ 110 تست Frontend، 346 تست Backend / 2,122 assertion، Pint، PHPStan، Type-check، Build و دو گیت MySQL/InnoDB همگی موفق شدند.
> - PR #141 برای همسان‌سازی مستندات باز است؛ Head جاری را از GitHub بخوان؛ SHA خودارجاعی در Handoff ثبت نمی‌شود، شامل 8 فایل مستندات و بدون Application Code است. به علت Path Filter فعلی، CI خودکار برای این PR ایجاد نشده؛ CI سبز ادعا نمی‌شود.
> - PR #140 هنوز Open و غیرقابل Merge گزارش شده است (`mergeable=false`, `mergeable_state=dirty`). Head آن `9de6bb22bc855038405dbdc47d00f2476e7b9b9e` و CI خودش در Run #47032844222 موفق است؛ با این حال Branch آن با Develop فعلی Diverged است و محتوای آن در وضعیت فعلی قابل Merge مستقیم نیست. CI سبز، جایگزین تطبیق تاریخچه و Review نیست.
> - PR #32 همچنان **BLOCKED — DO NOT MERGE** است. 11 Commit منحصربه‌فرد Main باید جداگانه بررسی و با Develop reconciled شوند. Main و Production در مسیر Staging release قرار ندارند.
>
> ### Staging و Production
> - آخرین `deploy/staging` HEAD ثبت‌شده: `f5229d19c58882a444b51ea32b587bbda7f8af09`; manifest source ثبت‌شده: `39b326690feca1e9cc8b03f81d476cf6f2890d34`; build run #46676382191. این بسته شامل PR #139 نیست.
> - هیچ Staging workflow dispatch، package build جدید، Preflight جدید، deployment جدید یا Runtime QC جدید در این Snapshot انجام نشده است. Runtime PASS تاریخی به بسته جدید قابل تعمیم نیست.
> - Workflow رسمی `Backend CI and cPanel release` فقط با `workflow_dispatch` از `develop` اجرا می‌شود؛ بسته می‌سازد و آن را در `deploy/staging` منتشر می‌کند. cPanel poller می‌تواند Branch را دریافت و deploy را آغاز کند؛ بنابراین پیش از dispatch باید وضعیت poll/deploy schedule و امکان اجرای زودهنگام بررسی شود.
> - اسکریپت deploy پیش از Migration، `otragh:validate-environment --deploy --release-sha=<exact deploy/staging SHA>` را اجرا می‌کند. Validator وجود `OTRAGH_DB_PREFLIGHT_APPROVED=true` و تطبیق دقیق `OTRAGH_DB_PREFLIGHT_RELEASE_SHA` با SHA همان Release را الزامی می‌کند؛ پس از موفقیت Validator، اسکریپت `php artisan migrate --force` اجرا می‌کند. بنابراین هرگونه آماده‌سازی/انتشار باید با Preflight فقط‌خواندنی، SHA دقیق، کنترل poller و تأیید مالک هماهنگ شود.
> - ما به Cron خصوصی، فایل env خصوصی، دیتابیس Staging یا Runtime میزبان دسترسی تأییدشده نداریم؛ هیچ‌یک را حدس نمی‌زنیم.
> - Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند. هیچ پرداخت واقعی، SMS واقعی، Migration عملیاتی، تغییر Secret یا تغییر داده مالی تاریخی مجاز نیست.
>
> ### قانون تداوم و مستندسازی
> - GitHub منبع حقیقت کد، Branch، Commit، PR، Issue و CI است؛ مستندات مخزن منبع حقیقت دانش فنی و تحویل بین گفت‌وگوها هستند.
> - هیچ وضعیت، تصمیم، تسک، Prompt یا TODO نباید فقط در یک گفت‌وگو باقی بماند.
> - پایان هر تسک/توسعه/اصلاح/Prompt باید اسناد مرتبط، Changelog، گزارش وضعیت، AI Context و معیار پذیرش/اقدام بعدی را در صورت اثرگذاری به‌روزرسانی کند.
> - هر Snapshot باید تاریخ، Branch، SHA، Run ID، شواهد، وضعیت Staging/Runtime، موانع و اقدام بعدی را ثبت کند. Snapshotهای قدیمی حذف نشوند؛ صریحاً Historical علامت‌گذاری شوند.
> - در هر گفت‌وگوی جدید، ابتدا GitHub و مستندات مخزن را دوباره بخوان؛ به تاریخچه چت قبلی وابسته نباش.
>
> ---
>
# تحویل انتشار Staging — مرجع اجرایی

> Snapshotهای پایین سند سوابق تاریخی هستند. برای وضعیت جاری فقط بخش مرجع بالای سند و آخرین شواهد GitHub ملاک است.

## وضعیت اجرایی تازه — 2026-12-03 (مقدم بر Snapshotهای پایین)

مرجع جامع وضعیت: [گزارش توسعه 2026-12-03](../operations/DEVELOPMENT_STATUS_2026-12-03_FA.md).

### PR #139 و CI
- PR #139 با عنوان `[PAYMENTS] Record Snappfood POS orders as Online / Snappfood and Paid` روی `fix/snappfood-online-provider-payment` باز و Merge نشده است.
- SHA کد اصلاحی پس از رفع ایراد PHPStan: `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8`.
- CI روی SHA قبلی `813394d15e25fec19a30f8f64cf050a7ee198ef4` در Pint موفق شد و سپس PHPStan به علت شرط زائد `|| $sourceChanged` شکست خورد. این شرط در SHA کد جاری حذف شده؛ نتیجه CI روی SHA جاری هنوز باید مستقلاً تأیید شود.
- اجرای کامل بعدی روی SHA `aaded9aa...` (Run #47030135798): Type-check، 110 تست Frontend، Build، Pint و PHPStan موفق؛ 345 تست Backend موفق و یک fixture قدیمی InvoiceSmsTest با Snappfood `card_to_card` شکست خورد. Fixture در Commit `f778e28...` به Online اصلاح شده است؛ CI مجدد روی HEAD نهایی لازم است و MySQL/InnoDB gates هنوز باید PASS شوند.
- اجرای نهایی روی SHA `52c4bd621755d61de7c637cfc59cf441d4430b8b` با Run #47030871993 کاملاً PASS شد: Frontend 110 tests؛ Backend 346 tests / 2122 assertions؛ Pint، PHPStan، Type-check، Build؛ MySQL/InnoDB idempotency 4 tests / 22 assertions و payment reservation concurrency 1 test / 9 assertions. PR هنوز Merge نشده؛ Staging package/Preflight/owner approval/Runtime QC همچنان انجام نشده‌اند.
- روی SHA قبلی، Frontend Type-check، 110 تست Frontend، Frontend Build و Pint موفق بودند. دو گیت MySQL/InnoDB به علت توقف Job پیش از رسیدن به آن‌ها اجرا نشدند.
- تا CI کامل و Review موفق، PR Merge نشود.

### وضعیت دقیق Release
- Source فعلی Package ثبت‌شده Staging: `39b326690feca1e9cc8b03f81d476cf6f2890d34`؛ شامل اصلاح PR #139 نیست.
- هیچ Workflow dispatch، Package build جدید، Preflight جدید یا Deployment جدید در این مرحله انجام نشده است.
- Runtime PASS مورخ 2026-12-01 به این Package یا SHAهای جدید قابل تعمیم نیست.
- پس از Merge باید از Workflow رسمی Backend Staging publisher بسته ساخته شود؛ سپس Package SHA، Source SHA و Manifest ثبت، Preflight فقط‌خواندنی اجرا و تأیید مالک برای همان SHA اخذ شود. هر تغییر SHA این گیت را باطل می‌کند.
- PR #32 به Main مسدود باقی می‌ماند تا Divergence و Commitهای منحصربه‌فرد Main تعیین تکلیف شوند. Issue #138 برای حفظ مسیر QR `/255` در Develop باز است؛ `/256` نباید بازگردد.

### محدودیت‌ها
هیچ پرداخت واقعی، ارسال Bulk SMS، تغییر Secret/Cron/DB، Migration یا اقدام روی Production مجاز نیست. `deploy/production` و دامنه Production همچنان **FROZEN / NO TOUCH** هستند.

---

## وضعیت جاری Release و سیاست Payment/SMS QC — 2026-12-02

این بخش بر تمام Snapshotهای تاریخی پایین سند مقدم است. وضعیت Branch/Package/Runtime باید پیش از هر اقدام Release دوباره از GitHub و Runtime Refresh شود.

### تصمیم قطعی مالک

- رابط پرداخت در Staging باید فعال بماند تا تمام مسیرهای پرداخت در QC قابل بررسی باشند.
- `VITE_PAYMENT_LINKS=true`، `VITE_ONLINE_PAYMENT=true` و `VITE_CARD_TO_CARD=true` فقط در build مربوط به Backend Staging فعال می‌شوند؛ همین build، SPA را نیز بسته‌بندی می‌کند. Workflow مستقل و تاریخی Frontend (`deploy/frontend`) خارج از مسیر تأییدشدهٔ Staging است و نباید تغییر کند یا اجرا شود.
- Zibal فقط با Sandbox/Mock در QC آزمایش می‌شود. هیچ پرداخت واقعی، برداشت، Capture، Refund یا تسویه مالی مجاز نیست.
- سرویس SMS فعلی Staging فعال و عملیاتی است و باید همان‌طور باقی بماند. هیچ Agent یا Release نباید Driver را به `fake` برگرداند، قابلیت SMS را خاموش کند یا مقادیر خصوصی SMS.ir را بازنویسی کند.
- QC پیامک محدود به جریان‌های تراکنشی و operator-initiated مانند OTP، Invoice SMS و Payment-link SMS است و فقط به شماره‌های تست تحت کنترل مالک ارسال می‌شود. ارسال ناخواسته به مشتریان و کمپین/Bulk SMS جزو این بسته QC نیست؛ ارسال واقعی ممکن است هزینه Provider داشته باشد.
- تنظیمات SMS و Secrets خصوصی Staging خارج از Git هستند؛ هیچ مقدار کلید، Token، Template ID خصوصی یا شماره مشتری در GitHub/Notion ثبت نشود.
- Production همچنان FROZEN / NO TOUCH است. این تصمیم هیچ مجوزی برای تغییر Flag، Secret، DB، Cron، Release یا ارسال SMS در Production ایجاد نمی‌کند.

### وضعیت Git و Release در شروع این مرحله

- `develop` candidate: `9b26ae4a754ed49ae8e3647803a7b2f0313e07e8` (پس از ادغام PRهای #129، #134 و #135).
- `deploy/staging` package HEAD ثبت‌شده در آخرین Refresh: `f5229d19c58882a444b51ea32b587bbda7f8af09`; manifest source: `39b326690feca1e9cc8b03f81d476cf6f2890d34`; build run `46676382191`.
- مقایسه دقیق Source بسته `39b326690feca1e9cc8b03f81d476cf6f2890d34` با Develop فعلی نشان می‌دهد Develop تعداد 57 Commit جلوتر است؛ این Package نسخه فعلی candidate را شامل نمی‌شود.
- Runtime verification ثبت‌شده در 2026-12-01 برای Package قدیمی‌تر با Source `879680b7b3038b572d2ea131486b32ca5673ade6` PASS شد؛ این نتیجه به Package فعلی `39b326...` منتقل نمی‌شود. هویت Runtime برای Package فعلی هنوز دوباره تأیید نشده است.
- PR #129 در `develop` ادغام شده است (merge commit `39ed8a9e9dbec5e008027fb6ea80090fbd7bd89c`)؛ CI روی PR head `ff63de6e3db161129b999e627f8b6d57e822dc4c` با Run #46921411021 موفق شد. ادغام، workflow dispatch یا انتشار جدید انجام نداده است.

### گیت انتشار و محدودیت‌ها

- PR #129 هیچ Workflow dispatch یا Deployment انجام نداده است.
- Issue #33 همچنان مرجع Release است: Package جدید باید از Develop فعلی ساخته شود؛ سپس SHA دقیق Package، دو Query فقط‌خواندنی Preflight با نتیجه صفر، تأیید مالک مقید به همان SHA، و بررسی مجدد Runtime و QC واقعی لازم است. تأییدهای قبلی برای SHAهای متفاوت معتبر نیستند.
- برای هر Package جدید، تأیید Preflight قبلی خودکار معتبر نیست؛ SHA جدید باید جداگانه بررسی و تأیید شود.
- هیچ Terminal/SSH از مالک درخواست نشود؛ اقدامات مالک فقط از UIهای cPanel و GitHub Actions انجام می‌شوند.
- پس از QC، Issueهای مربوط فقط با شواهد واقعی Staging بسته می‌شوند. CI سبز به‌تنهایی Staging verified نیست.

### مراجع Runtime QC تاريخي

- [STAGING_RUNTIME_VERIFICATION_2026-12-01.md](../operations/STAGING_RUNTIME_VERIFICATION_2026-12-01.md) — نتیجه اولیه mismatch و بررسی health برای Package مورخ 2026-12-01.
- [STAGING_RUNTIME_VERIFICATION_FOLLOWUP_2026-12-01.md](../operations/STAGING_RUNTIME_VERIFICATION_FOLLOWUP_2026-12-01.md) — تأیید نهایی cache-busting و health برای Source `879680b7...`؛ صرفاً تاریخی و غیرقابل تعمیم به Package جدید.

### Rollback

در صورت بروز مشکل UI در Staging، Revert همین PR، بازگشت Flagهای build به وضعیت قبلی و انتشار فقط از مسیر مجاز Issue #33 انجام می‌شود. SMS driver/config فعلی Staging نباید به‌عنوان بخشی از Rollback پرداخت تغییر کند. Production بدون تغییر باقی می‌ماند.

---

# Otragh — Payment Release & Staging Handoff

## وضعیت زنده — ۲۰۲۶-۱۲-۰۱ (این بخش بر تمام بخش‌های پایین مقدم است؛ وضعیت‌ها پیش از اقدام دوباره Refresh شوند)

> **حادثهٔ انتشار خودکار main روی Staging:** ادغام PRهای خط main باعث شد workflow نسخهٔ main با تریگر push یک بستهٔ main را روی deploy/staging منتشر کند و Poller آن را deploy کند. ریشه با PR #104 اصلاح شد؛ Workflow نسخهٔ main اکنون فقط workflow_dispatch دارد و Job آن به refs/heads/develop محدود است. جزئیات: [INCIDENT_2026-12-01_MAIN_PUSH_PUBLISHED_STAGING_FA.md](../operations/INCIDENT_2026-12-01_MAIN_PUSH_PUBLISHED_STAGING_FA.md).

| مورد | مقدار | منبع |
|---|---|---|
| develop application-code baseline | 713545ed597be6c83337c0557203370d625449c7 | آخرین baseline پیش از docs-only PR #106؛ PR #106 در 699d189c8e5f577324887f767606a5044c56730e ادغام شد و فقط docs را تغییر داد |
| main HEAD | 35d9b0b19f2083ac5b1b1dbd19360c1db34c5001 | ادغام PR #104 |
| بستهٔ deploy/staging | f5229d19c58882a444b51ea32b587bbda7f8af09 (source 39b326690feca1e9cc8b03f81d476cf6f2890d34) | run 46676382191 — success |
| Runtime فعلی dev.otragh3.ir پس از Package با source 39b326… | هویت Runtime پس از آخرین Package هنوز تأیید نشده؛ release.json باید دوباره بررسی شود |
| deploy/production | 68ca2ec99a337a714b353e9ebd362bf2b5e5963c — بدون تغییر | GitHub refs |
| Runtime Production طبق آخرین شاهد ثبت‌شده | source e35f414e… | release.json؛ پیش از ادعای زنده Refresh شود |

- بستهٔ Staging از HEAD فعلی develop قدیمی‌تر است؛ source بسته 39b32669… و HEAD فعلی 713545ed… است. پیش از بسته‌بندی جدید، اختلاف commitها را مشخص کنید؛ اگر فقط docs تغییر کرده‌اند، صرفاً برای همگام‌سازی docs انتشار لازم نیست.
- **سیاست Flagهای پرداخت:** تا زمانی که QC کامل Zibal Sandbox و چرخه پرداخت در Staging با شواهد مالک انجام نشده، `VITE_PAYMENT_LINKS`، `VITE_ONLINE_PAYMENT` و `VITE_CARD_TO_CARD` باید در build استیجینگ خاموش باشند. خاموش بودن UI به معنی حذف APIهای Backend نیست. این سیاست بر Snapshotهای تاریخی پایین سند مقدم است.
- **Preflight:** مالک باید دو Query فقط‌خواندنی سازگاری پرداخت را طبق [OWNER_ACCESS_GUIDE_FA.md](../operations/OWNER_ACCESS_GUIDE_FA.md) روی دیتابیس Staging اجرا کند؛ هر دو count باید صفر باشند. سپس در File Manager مقدارهای تأیید را فقط برای SHA دقیق deploy/staging ثبت و QUEUE_CONNECTION=database / CACHE_STORE=database را بررسی کند. SHA بستهٔ فعلی f5229d19c58882a444b51ea32b587bbda7f8af09 است. هیچ مقدار .env یا خروجی خام DB در چت/GitHub/Notion ثبت نشود.
- **منطق فنی گیت:** EnvironmentValidator مقدار تأیید را فقط وقتی می‌پذیرد که OTRAGH_DB_PREFLIGHT_RELEASE_SHA دقیقاً با SHA همان Release برابر باشد. تأیید برای SHA متفاوت معتبر نیست. Deploy ابتدا config را پاک‌سازی و validate می‌کند، سپس Migrationها را اجرا می‌کند و تنها پس از موفقیت Migration، کد و Assetها را publish می‌کند. Rollback سلامت HTTP، symlink کد را به Release قبلی برمی‌گرداند؛ Migrationهای additive را خودکار rollback نمی‌کند.
- Production Freeze مطلق است؛ هیچ Merge/Deploy/Promotion/Workflow/DB/Env/فایل روی Production بدون مجوز صریح و موردی مالک مجاز نیست.

---

**آخرین بازبینی:** 2026-12-01  
**وضعیت جاری:** PR #78 و تغییرات پرداخت/پیامک/گزارش مرتبط در `develop` ادغام شده‌اند؛ Release manifest استیجینگ به Source Commit برابر `29e74cef3fafa7098c308b119e90d4ad46bf8213` اشاره می‌کند، اما QC رفتاری کامل Staging و تأیید مالک برای گیت Preflight هنوز باید جداگانه ثبت شوند.  
**مخاطب:** تمام AI Agentها، توسعه‌دهندگان و مسئولان انتشار Otragh.

> بخش «وضعیت زنده — ۲۰۲۶-۱۲-۰۱» بالاتر از این مقدمه است و بر کل سند تقدم دارد.

> این سند مرجع وضعیت فعلی پرداخت و انتشار Staging است. هر Snapshot قدیمی‌تر درباره Payment Link، Zarinpal، PRهای قبلی، SHA شاخه‌ها یا وضعیت Deploy با این سند جایگزین می‌شود. قبل از هر اقدام، SHAها و Workflowها را دوباره از GitHub بخوانید.

## 0. وضعیت زنده — بازخوانی‌شده در 2026-12-01

| مورد | مقدار | منبع |
|---|---|---|
| بستهٔ زندهٔ Staging (`release.json`) | `5c75e019fca8cd140b1c0fc1ef1cf520d700e78c` (`source_ref: develop`) | `https://dev.otragh3.ir/release.json` — HTTP 200 |
| Build Run استیجینگ | `46421014372` — `success`، `built_at 2026-11-30T12:42:13Z` | GitHub Actions |
| HEAD شاخهٔ `deploy/staging` | `c2f9afcac46ff8c8e9194f7971ded76a73032b05` | GitHub refs |
| بستهٔ زندهٔ Production | `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`، `built_at 2026-11-19T13:59:44Z`، run `44538795233` | `https://otragh3.ir/release.json` |
| HEAD شاخهٔ `develop` | `05b367ca527d0f8198e0977f94a85f3192f06b9b` | GitHub refs |
| HEAD شاخهٔ `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | GitHub refs |

- بستهٔ زندهٔ Staging شامل اصلاح idempotency سوئیچ POS است: کامیت `f0ca2c9d` («make POS idempotency atomic and prefix-safe») و migration `2026_11_29_000001_widen_idempotency_keys_key_column.php` (عرض ۱۲۸، rollback ایمن).
- **QC رفتاری این اصلاح روی `dev.otragh3.ir` انجام نشده است (NOT TESTED)**: ثبت فاکتور جدید در پنل و بازگشت پرداخت باید توسط مالک کلیک شود. CI سبز و SHA بسته، جای تست Runtime را نمی‌گیرد.
- کامیت مستقیم ناخواسته روی `main` (`e47592e`) به هیچ بستهٔ Staging/Production نرسیده است؛ جزئیات و شواهد در [`docs/operations/INCIDENT_2026-11-30_MAIN_DIRECT_COMMIT_FA.md`](../operations/INCIDENT_2026-11-30_MAIN_DIRECT_COMMIT_FA.md).

## 1. وضعیت قطعی GitHub

- Repository: [telar-lab/otragh](https://github.com/telar-lab/otragh)
- PR تجمیعی پرداخت: [PR #64](https://github.com/telar-lab/otragh/pull/64) — **Merged** به `develop` در 2026-11-26.
- Merge commit مربوط به ادغام قابلیت پرداخت PR #64 در `develop`: `2b96125e263c7afecf18331200bf3d73c093ff8f`. پس از آن commitهای مستندسازی برای ثبت همین handoff و اتصال آن به راهنمای Agentها روی `develop` اضافه شده‌اند؛ برای آخرین HEAD همیشه GitHub را تازه‌خوانی کنید.
- PR head که CI روی آن اجرا شد: `088ba9824753c20b1ddffe5eb03cc821c817442a`.
- CI run: [45876253668](https://github.com/telar-lab/otragh/actions/runs/45876253668) — موفق.
- شواهد CI روی PR head: Backend 278 tests / 1445 assertions؛ MySQL 8.4 / InnoDB concurrency: 1 test / 9 assertions؛ frontend lint/type-check/unit/build، secret scan، Pint/PHPStan و migration fresh/rollback موفق.
- این شواهد، **CI روی PR head** هستند؛ آن‌ها را با تست Runtime روی Staging یکی ندانید.
- HEAD فعلی `deploy/staging`: `888e71cf0189b6a6fb0aa6d7159a288c26c2183e`.
- Release manifest فعلی Staging به Source Commit قدیمی `310d7d9d2572044cfaf4e7c94f589b231003855a` اشاره می‌کند (build run قبلی: `45221997249`, زمان ساخت: 2026-11-23 16:57:17 UTC).
- نتیجه: Release جدید پرداخت هنوز روی Staging منتشر نشده است. تست واقعی درگاه، callback، فاکتور و کارت‌به‌کارت روی Staging هنوز تأیید نشده است.

## 2. دامنه قابلیت پرداخت Merge شده

PR #64 مجموعه تغییرات پرداخت قبلی (#48، #52، #54 و #57) را یکپارچه کرده است:

- **Zibal تنها درگاه آنلاین فعال/مورد پشتیبانی این دامنه است. Zarinpal در این پیاده‌سازی درگاه فعال نیست.**
- مبلغ سفارش از داده معتبر سمت سرور گرفته می‌شود؛ تبدیل تومان به ریال در adapter زیبال انجام می‌شود.
- تسویه آنلاین فقط بعد از Verify سمت سرور و تطبیق مبلغ/وضعیت معتبر انجام می‌شود؛ callback یا Inquiry به‌تنهایی اثبات پرداخت نیست.
- برای هر سفارش رزرو پرداخت یکتا و کنترل درخواست‌های تکراری/هم‌زمان وجود دارد.
- callback inbox پایدار، backoff و مسیر بررسی دستی برای وضعیت‌های مبهم وجود دارد.
- Payment Link عمومی فاکتور، امکان انتخاب روش پرداخت و مسیرهای کارت‌به‌کارت پیاده‌سازی شده‌اند.
- ثبت رسید کارت‌به‌کارت فقط `pending_review` ایجاد می‌کند؛ فقط مدیر مجاز پس از بررسی می‌تواند آن را تأیید کند. ارسال رسید به معنی تسویه نیست.
- SMS فاکتور/لینک فقط با اقدام صریح اپراتور ارسال می‌شود؛ ایجاد سفارش یا فاکتور نباید خودکار SMS بفرستد.
- هیچ پرداخت واقعی یا SMS واقعی در CI اجرا نشده است.

## 3. چرا انتشار هنوز انجام نشده؟

Workflow بک‌اند در `.github/workflows/backend-cpanel.yml` انتشار Staging را به‌صورت دستی انجام می‌دهد:

- در نسخه فعلی `develop`، Trigger برابر `workflow_dispatch` است.
- Job فقط وقتی اجرا می‌شود که ref انتخابی دقیقاً `develop` باشد.
- خروجی به `deploy/staging` منتشر می‌شود.
- نسخه workflow روی `develop` برای build این feature flagها را فعال می‌کند: `VITE_PAYMENT_LINKS=true`, `VITE_ONLINE_PAYMENT=true`, `VITE_CARD_TO_CARD=true` و `VITE_SNAPFOOD_FIELDS=true`.
- فایل workflow روی شاخه پیش‌فرض `main` نیز وجود دارد، اما محتوای آن با نسخه `develop` یکسان نیست و build آن flagهای پرداخت را فعال نمی‌کند. هنگام اجرای دستی، در Branch dropdown حتماً `develop` انتخاب شود؛ اجرای workflow روی `main` انتشار موردنظر این کار نیست.
- لینک مستقیم: [Backend CI and cPanel release](https://github.com/telar-lab/otragh/actions/workflows/backend-cpanel.yml).

پس از انتشار شاخه `deploy/staging`، poller سمت cPanel طبق اسکریپت `ops/cpanel/poll-and-deploy-backend.sh` هر دقیقه شاخه را fetch و fast-forward می‌کند و `deploy-backend.sh` را اجرا می‌کند.

## 4. پیش‌بررسی دیتابیس — گیت صریح و قابل اثبات

فایل‌های مرجع:
- `docs/deployment/CPANEL_BACKEND.md`
- `docs/operations/OWNER_ACCESS_GUIDE_FA.md`
- `backend/app/Console/Commands/ValidateEnvironment.php`
- `backend/app/Support/EnvironmentValidator.php`
- Migrationهای `2026_11_26_000001_add_payment_d1_lifecycle_columns.php` و `2026_11_26_000002_add_unique_active_order_id_to_payments.php`

گیت انتشار فقط به این دو مقدار وابسته است:
- `OTRAGH_DB_PREFLIGHT_APPROVED=true`
- `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact 40-character deploy/staging HEAD SHA>`

فیلدهای مبهم Q1 تا Q6 از قرارداد انتشار حذف شده‌اند؛ هیچ تعریف یا منبع معتبر برای Q1 و Q3–Q6 در Repository وجود نداشت. مقداردهی ساختگی یا اتکا به یک preflight record نامشخص، کنترل ایمنی قابل ممیزی محسوب نمی‌شد.

**کنترل واقعی دیتابیس قبل از Migration:**
- در phpMyAdmin روی دیتابیس Staging فقط دو Query خواندنی راهنمای مالک را اجرا کن: تعداد گروه سفارش‌هایی که بیش از یک Payment با وضعیت `pending/redirected` دارند، و تعداد سفارش‌هایی که هم Payment فعال و هم Payment با وضعیت `paid` دارند.
- هر دو نتیجه باید صفر باشند. اگر هرکدام غیرصفر بود، Release متوقف است؛ هیچ رکوردی را دستی حذف یا ویرایش نکن.
- همین دو شرط در Migration پرداخت نیز دوباره قبل از تغییر Schema بررسی می‌شوند؛ در صورت نقض، Migration متوقف می‌شود. Migration دوم نیز یکتایی `active_order_id` را پیش از ساخت Unique Index کنترل می‌کند.
- خروجی SQL شامل شناسه‌ها/PII را در چت، Issue یا Notion قرار نده؛ فقط نتیجه sanitized «هر دو صفر» و زمان بررسی را ثبت کن.

گیت SHA به یک Release خاص متصل است. مقدار `OTRAGH_DB_PREFLIGHT_RELEASE_SHA` باید با HEAD دقیق `deploy/staging` بعد از بسته‌بندی همان Release برابر باشد. SHA را از روی `develop` حدس نزن.

اگر Preflight رد شود، اسکریپت قبل از Migration و انتشار کد/asset متوقف می‌شود. چون poller هر دقیقه retry می‌کند، ممکن است خطا در لاگ تکرار شود؛ تکرار به معنی deploy موفق نیست.

**محدودیت دسترسی:** Agent به فایل private `.env` هاست یا دیتابیس Staging دسترسی ندارد. مالک باید دو Query را از phpMyAdmin اجرا و پس از تأیید نتایج، فقط همان دو مقدار بالا را برای SHA دقیق Release در فایل خصوصی Staging ثبت کند. هیچ Secret یا خروجی خام دیتابیس در چت درخواست نمی‌شود.

## 5. تنظیمات پرداخت و پیامک Staging

- طبق `backend/config/services.php` و `docs/deployment/CPANEL_BACKEND.md`، خارج از Production در صورت نبود Merchant ID، مقدار sandbox پیش‌فرض Zibal برابر `zibal` است. برای تست باید callback URL به آدرس Staging اشاره کند: `https://dev.otragh3.ir/api/v1/payments/zibal/callback`.
- `SMSIR_PAYMENT_LINK_TEMPLATE_ID=548987` قبلاً توسط مالک برای این قابلیت تأیید شده است؛ اما تنظیم بودن آن روی سرور Staging از طریق Repository قابل اثبات نیست.
- placeholderهای قالب SMS نیز باید قبل از هر ارسال واقعی با پنل/قالب تأیید شوند.
- SMS واقعی فقط با اجازه جداگانه مالک و روی شماره تحت کنترل مجاز است. تا آن زمان هیچ SMS ارسال نشود.
- کارت‌به‌کارت در Backend به‌صورت پیش‌فرض غیرفعال است. فعال‌سازی Staging نیازمند اطلاعات بانکی صحیح در private env همان محیط است؛ اطلاعات کارت/شبا/حساب هرگز در چت یا Git ثبت نشود. در صورت عدم پیکربندی، این روش باید غیرفعال بماند.
- هیچ‌کدام از تنظیمات بالا به معنی مجوز فعال‌سازی یا تغییر Production نیست.

## 6. مانع باقی‌مانده: Reconciliation Scheduler

- Commandهای reconciliation و review وجود دارند و dry-run پیش‌فرض دارند.
- `backend/routes/console.php` فعلی فقط prune کردن OTP را schedule می‌کند؛ Reconciliation پرداخت زمان‌بندی نشده است.
- Issue #26 قبلاً برای این وابستگی ثبت شده و باید پیش از ادعای آمادگی کامل Payment Core تعیین تکلیف شود.
- تا زمان تکمیل Scheduler و اثبات اجرای زمان‌بندی‌شده/Queue در Staging، recovery خودکار callbackهای ناموفق اثبات نشده است.
- وضعیت نامشخص نباید خودکار Paid یا Failed شود. عملیات بررسی/اصلاح باید دستی، دارای دلیل و Audit باشد.

## 7. برنامه QC روی Staging (پس از عبور امن از preflight)

1. تأیید Release manifest و SHA منبع؛ اطمینان از اینکه سایت Staging دقیقاً همان Release را اجرا می‌کند.
2. Smoke test صفحه فاکتور و نمایش گزینه‌های مجاز پرداخت.
3. تست شروع Zibal با sandbox، redirect، callback و Verify؛ تطبیق مبلغ و وضعیت سمت سرور.
4. تست callback تکراری، درخواست هم‌زمان، timeout، خطای Provider و وضعیت unknown؛ اطمینان از عدم تسویه اشتباه.
5. اجرای فقط dry-run برای reconciliation و review commandها؛ اجرای عملیاتی فقط با مجوز صریح و دلیل/Audit.
6. کارت‌به‌کارت فقط در صورت تنظیم امن اطلاعات بانکی Staging: ثبت رسید، مشاهده مدیر، رد و تأیید؛ رد/ثبت رسید نباید سفارش را Paid کند.
7. بررسی اینکه هیچ SMS خودکاری بعد از ساخت سفارش/فاکتور ارسال نمی‌شود. ارسال SMS تستی نیازمند مجوز جداگانه است.
8. تست عدم نشت اطلاعات حساس، دسترسی مدیر به رسید، و مسیرهای عمومی فاکتور.
9. ثبت نتیجه هر مورد در Issue/PR و گزارش Staging با SHA و شواهد؛ CI سبز به‌تنهایی QC PASS نیست.

## 8. وضعیت مجوزها و گام بعدی

- `develop`: کد پرداخت Merge شده.
- `deploy/staging`: هنوز Release جدید را ندارد.
- Staging runtime/QC: انجام‌نشده یا تأییدنشده.
- Production: دست‌نخورده؛ هر نوع تغییر ممنوع تا تأیید صریح و جداگانه مالک.
- پرداخت واقعی: ممنوع در این مرحله.
- SMS واقعی: ممنوع مگر با مجوز جداگانه.
- تغییر مستقیم سرور/DB/.env توسط Agent: ممنوع.

**Next step واحد:** ابتدا preflight record اصلی Q1–Q6 و نتیجه sanitized بررسی دیتابیس Staging باید از منبع مجاز سرور بازیابی/تأیید شود؛ سپس با Release SHA دقیق، gate آماده شود و workflow روی ref `develop` اجرا گردد. تا آن زمان انتشار را شروع نکنید.


## 9. Execution audit refresh — 2026-11-26 (after owner authorized Staging path)

### Current branch and PR snapshot

- `develop` was at `03ec3c8b29c9a48bf19b6c6ac5ebe40c15e5a58d` immediately before this audit refresh; this documentation update will create a newer HEAD. Always refresh branch refs before dispatching a release.
- `deploy/staging`: `888e71cf0189b6a6fb0aa6d7159a288c26c2183e`.
- `deploy/frontend`: `bf0df69ced065935a4b543178c9c3fbc9203d709`.
- `deploy/production`: `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` — unchanged in this work.
- Staging manifest on `deploy/staging` still reports `source_commit=310d7d9d2572044cfaf4e7c94f589b231003855a`, `build_run_id=45221997249`, built 2026-11-23. It does not contain PR #64 payment changes.
- PR #64 is merged. Its CI evidence is on PR head `088ba9824753c20b1ddffe5eb03cc821c817442a`; no migration or live Staging test has been executed.
- Open payment-stack PRs remain visible: #48, #52, #54, #57, #59, #60, #61, #62 and #63. PR #64 aggregates the payment code into `develop`; do not merge those old stacked/duplicate PRs independently. Reconcile/close them only after Staging verification and a final diff/ancestry check.
- PR #32 (`develop` → `main`) remains open. It is the broad Develop-to-Main integration path and must not be merged before the payment Staging/Production sequence and a separate review of the whole Develop delta.

### Newly confirmed blockers

1. **Host isolation is not verified.** Issue #24 remains open. The deployment guide states that `deploy/frontend` and `deploy/staging` must not both publish to the same `dev.otragh3.ir` document root. The actual cPanel cron entries, Git hooks, config files, document root and private environment file are not available through the connected GitHub/Notion tools. The current branch refs and example config do not prove the live cPanel target. No server-side changes have been made.
2. **Database preflight record is missing from accessible sources.** Repository and Notion search found no owner preflight record defining Q1 and Q3–Q6. The validator requires all six nonempty, binds approval to exact deploy branch HEAD, and requires Q2 exactly `0`. The D1 migration independently checks active duplicate payments and paid+active conflicts. Do not invent values or mark Q2=0 without a database-backed check.
3. **Workflow dispatch is a manual human action.** The `develop` workflow uses `workflow_dispatch` only, guards `github.ref == refs/heads/develop`, and publishes to `deploy/staging`. The connected GitHub operations available in this session can read GitHub but do not expose a workflow-dispatch action. The workflow has not been triggered from this session.
4. **Live HTTP verification was not available from this session.** Attempts to read `https://dev.otragh3.ir/release.json`, `/up`, and `/api/v1/meta` did not return a usable response through the available browser/network path. The last documented successful smoke checks are from the old 2026-11-23 release; they must not be presented as current verification.
5. **Payment runtime prerequisites are not verified.** Zibal sandbox default is available outside production if `OTRAGH_PAYMENT_DRIVER=zibal` and the Staging callback URL are set. Card-to-card remains disabled until private Staging bank settings are configured. SMS payment template `548987` was approved by the owner but its Staging env setting and exact SMS.ir placeholders remain unverified. No SMS test is authorized by this report.

### GitHub status comments recorded

- Issue #26: blocked pending owner preflight evidence, host isolation check and Staging sandbox QC.
- Issue #33: blocked pending actual cPanel publisher isolation, preflight and manual workflow dispatch.
- Issue #24: host-side inspection remains blocked; sanitized evidence or authorized hosting access is required.

### Execution sequence from here

1. Obtain sanitized read-only evidence of the actual cPanel frontend/backend cron/hooks, target document root and branch mapping. Confirm the frontend publisher is disabled for the shared Staging root before backend cutover.
2. Obtain the real owner preflight record and a sanitized DB preflight result; verify Q2=0 and no conflicting paid+active records. Do not place secrets, DB credentials, bank data or raw customer data in GitHub/Notion.
3. Refresh `develop` HEAD. Run the manual backend workflow with Branch=`develop`; wait for CI and confirm `deploy/staging` advances to the package generated from that exact source SHA.
4. Verify live `release.json`, `/up`, `/api/v1/meta`, admin invoice UI, Zibal sandbox request/redirect/callback/Verify, duplicate and concurrent attempts, timeout/unknown states, dry-run reconciliation, and card-to-card only if safely configured. Keep SMS disabled unless separately authorized.
5. Record evidence on Issues #26/#33/#51/#56/#58. Keep all payment issues open until their runtime acceptance criteria pass.
6. Only after complete Staging QC, prepare the exact packaged `deploy/staging` SHA for Production. Production promotion is a separate manual operation and still requires a fresh explicit owner approval at that point.
7. After Production is confirmed healthy, review the full `develop` delta and PR #32, then integrate the remaining changes in small reviewed batches. Do not merge all of `develop` to `main` as an unreviewed bulk action.

**Current state:** repository-side payment implementation and CI are complete; Staging release is blocked on external host/database evidence and manual workflow execution. Production remains untouched.


## 10. Owner-confirmed operating constraint and updated Staging execution path

### No Terminal/SSH on the hosting account

The owner has confirmed that cPanel provides no usable Terminal/SSH. This is a permanent project constraint for every AI agent, developer and operator:

- Never ask the owner to open Terminal/SSH, run shell commands, or provide CLI output.
- Owner-operated steps must use cPanel UI: File Manager, Git Version Control, Cron Jobs, phpMyAdmin, and GitHub Actions UI.
- Server commands run only through the already-configured Cron/deployment scripts or approved application endpoints. phpMyAdmin is for read-only preflight queries only; never run migrations or destructive SQL there.
- Private env values are edited only through File Manager. Never request the values in chat or store them in GitHub/Notion.

Canonical owner instructions: [docs/operations/OWNER_ACCESS_GUIDE_FA.md](../operations/OWNER_ACCESS_GUIDE_FA.md). This rule is also mandatory in root `AGENTS.md`.

### cPanel publisher inventory correction

Owner confirmed the Git Version Control list contains exactly two repositories:
- `otragh-backend` on `deploy/staging`
- `otragh-production` on `deploy/production`

The owner-provided Cron inventory has Staging backend poll/deploy, scheduler and queue jobs, plus Production backend poll/deploy, scheduler and queue jobs. It does not show a separate frontend poll/deploy Cron. No third frontend repository exists in the Git Version Control list. Therefore the earlier assumption that an active cPanel frontend publisher is a confirmed blocker is withdrawn. The example `frontend-deploy.env` path overlap alone is not proof of an active publisher. Issue #24 remains open only for any remaining unverified deployment hooks/manual path evidence; do not block the backend Staging path solely because of a nonexistent third repository.

### Safe no-Terminal Staging sequence

1. Refresh `develop`, `deploy/staging`, workflow and manifest state from GitHub.
2. Before dispatch, decide how to hold the Staging poll/deploy Cron so it cannot pick up the new package before release-scoped Preflight is configured. If using cPanel Cron Jobs to pause it, change only the first Staging backend poll/deploy entry; do not disable scheduler/queue or any Production Cron. Record the original command and restore it after the preflight/env is ready.
3. Obtain the actual owner preflight record. Use phpMyAdmin against Staging only for the two read-only checks in `docs/operations/OWNER_ACCESS_GUIDE_FA.md`: duplicate active-payment groups and paid+active conflicts. Do not edit payment rows.
4. Q2 must be exactly `0`. Q1 and Q3–Q6 remain undefined in accessible repository sources; do not invent values. If no authoritative record defines them, resolve that ambiguity as a development/documentation gate before release.
5. Run GitHub Actions → **Backend CI and cPanel release** with Branch=`develop`. The connected agent tools do not expose workflow_dispatch, so this click is performed by the owner in GitHub UI.
6. Read the exact packaged `deploy/staging` HEAD SHA from GitHub. Set the approved Preflight values and exact release SHA in the private Staging `.env` through File Manager only after all values are validated. Do not share the values.
7. Restore/enable the Staging backend poll/deploy Cron only when Preflight is ready. Watch the existing deploy log through File Manager and verify `release.json`, `/up`, and `/api/v1/meta`.
8. Run the Staging QC in section 7. Keep SMS real-send and real-money payment tests disabled unless separately authorized.

**Preflight contract:** the undefined Q1–Q6 fields have been removed. The release requires owner approval bound to the exact packaged `deploy/staging` SHA, after both read-only database consistency queries return zero. The migrations independently enforce the same integrity checks.

### Current status

- Payment implementation PR #64 CI: complete. Issues #30, #31 (non-financial scope) and #51 were integrated by PR #78 and merged to `develop` at `8a7a936abe19f60a32303847d904a208fede5bf2`; combined CI run #45973024342 passed. These changes are not yet deployed to Staging.
- Staging package: not yet published; current Staging release is old.
- cPanel Terminal/SSH: unavailable; all owner steps must be UI-only.
- Frontend repository/poller: not present in owner-provided cPanel inventory; no confirmed separate publisher.
- Database preflight: Q1–Q6 removed; two read-only DB consistency checks and exact-SHA owner approval are required.
- Production: untouched; no promotion is authorized.

## 9. زمان‌بندی Reconciliation — غیرفعال تا تأیید Release Readiness

- Job خودکار `ReconcilePendingPaymentsJob` فقط وقتی وارد Scheduler می‌شود که مقدار خصوصی `OTRAGH_PAYMENT_RECONCILIATION_ENABLED=true` باشد.
- مقدار پیش‌فرض در config و `.env.example` برابر `false` است؛ صرف deploy کد، Scheduler را فعال نمی‌کند.
- در صورت فعال‌سازی کنترل‌شده، cadence ثابت **هر ۱۵ دقیقه** است و `withoutOverlapping(30)` از اجرای هم‌پوشان جلوگیری می‌کند.
- `EnvironmentValidator` فعال‌سازی را روی Host رسمی Production رد می‌کند؛ Staging فقط پس از Release دقیق، Preflight و QC اولیه می‌تواند با اقدام صریح مالک فعال شود.
- وضعیت‌های unknown/review_required هرگز خودکار Paid یا Failed نمی‌شوند؛ پس از سقف تلاش خودکار به manual review می‌روند.
- Command دستی `payments:reconcile-pending` همچنان بدون `--confirm` در حالت dry-run است.
- این قابلیت فقط در کد اضافه می‌شود؛ هیچ فایل private `.env`، Cron یا محیط واقعی تغییر نکرده است.

## 10. Snapshot اجرایی — 2026-11-27

- `develop`: `8a7a936abe19f60a32303847d904a208fede5bf2` — PR #78 merged; combined CI green.
- `deploy/staging`: `888e71cf0189b6a6fb0aa6d7159a288c26c2183e` — هنوز Release جدید پرداخت و Issues #30/#31/#51 روی Staging منتشر نشده‌اند.
- `deploy/production`: `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` — بدون تغییر.
- PRهای منبع #66/#67/#69/#70/#73 به‌عنوان superseded بسته شدند؛ PR #78 مرجع ادغام است.
- Issue #30، #31، #51 و #26 تا تکمیل Staging QC و تصمیم‌های باز مالی بسته نمی‌شوند.
- POS `card_to_card` در داشبورد و گزارش فروش به‌صورت روش پرداخت مستقل aggregate می‌شود؛ سیاست Paid/Pending آن همچنان نیازمند تصمیم مالک است.
- هیچ فایل private `.env`، Cron، DB، SMS واقعی، پرداخت واقعی یا Production تغییر نکرده است.


---

## 9. وضعیت جدید Release و Handoff — 2026-11-29 (این بخش بر Snapshotهای قبلی مقدم است)

### 9.1 ادغام‌های بعد از Snapshot قبلی

- PR #77 با Merge Commit `9e628c64a4dcbb07558b1a26120e3a60b1a69d74` در `develop` ادغام شد و قرارداد مبهم Q1–Q6 را با تأیید صریح مالک و SHA دقیق Release جایگزین کرد.
- PR #78 با Merge Commit `8a7a936abe19f60a32303847d904a208fede5bf2` در `develop` ادغام شد و Scopeهای Issue #30، بخش غیرمالی Issue #31 و Scheduler مربوط به Issue #51 را یکپارچه کرد.
- CI تجمیعی PR #78: [Run #45973024342](https://github.com/telar-lab/otragh/actions/runs/45973024342) موفق؛ Backend: 293 tests / 1549 assertions؛ Frontend type-check/unit/build، Pint، PHPStan، secret scan، SQLite migration fresh/rollback و MySQL 8.4/InnoDB concurrency (1 test / 9 assertions) موفق.
- این شواهد CI هستند و جایگزین QC رفتاری روی Staging نیستند.

### 9.2 وضعیت Release manifestها

- آخرین Source Commit کد پیش از Commitهای مستنداتی این مرحله در `develop`: `29e74cef3fafa7098c308b119e90d4ad46bf8213`.
- آخرین `deploy/staging/release-manifest.json` مشاهده‌شده:
  - `source_commit`: `29e74cef3fafa7098c308b119e90d4ad46bf8213`
  - `source_ref`: `develop`
  - `build_run_id`: `46149577343`
  - `built_at`: `2026-11-28T13:27:17Z`
- کاربر پیش‌تر تأیید کرده بود که `https://dev.otragh3.ir/release.json` همین Source Commit را برمی‌گرداند. با این حال، سناریوهای رفتاری و مالی PR #78 هنوز QC PASS کامل ندارند.
- آخرین `deploy/production/release-manifest.json` مشاهده‌شده:
  - `source_commit`: `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`
  - `source_ref`: `main`
  - `build_run_id`: `44538795233`
  - `built_at`: `2026-11-19T13:59:44Z`
- Commitهای بعدی `develop` در این مرحله صرفاً مستنداتی‌اند؛ هیچ انتشار یا تغییری در Staging/Production انجام نشده است. پیش از هر Release، Branchها و Manifestها را دوباره Refresh کنید.

### 9.3 وضعیت Issueهای ادغام‌شده و باقی‌مانده

- **Issue #30 — Invoice SMS:** پیاده‌سازی در PR #78 ادغام شده است. وضعیت Issue باز می‌ماند تا رفتار persisted status، history، sent/unsent filter، pagination و operator-click-only SMS روی Staging تست و ثبت شود. معنای `sent` برابر پذیرش درخواست Verify توسط SMS.ir است، نه اثبات تحویل به گوشی.
- **Issue #31 — Customer Source / Snappfood / Card-to-card:** بخش غیرمالی شامل default/backfill، audit snapshot، مرزهای privacy و گزارش POS در PR #78 ادغام شده است. هنوز تصمیم مالک درباره تسویه سفارش POS با `payment_method=card_to_card` لازم است:
  - A: اپراتور POS با انتخاب این روش تأیید می‌کند وجه را دریافت و بررسی کرده؛ سفارش مانند Cash/POS بلافاصله Paid شود.
  - B: اپراتور فقط روش مورد انتظار را ثبت می‌کند؛ سفارش Pending بماند تا تأیید جداگانه.
  - این تصمیم با آپلود رسید کارت‌به‌کارت توسط مشتری در صفحه عمومی متفاوت است؛ آن مسیر همیشه `pending_review` است و نباید خودکار تسویه شود.
- **Issue #51 — Reconciliation:** Scheduler opt-in هر ۱۵ دقیقه با overlap lock سی‌دقیقه‌ای، پیش‌فرض خاموش و Production guard در PR #78 ادغام شده است. فعال‌سازی روی Staging، اجرای Commandهای واقعی یا تغییر Cron/Environment تا تکمیل Preflight و QC مجاز نیست.
- Issueهای #30، #31 و #51 تا ثبت QC و تصمیمات لازم باز بمانند.

### 9.4 PRهای باز و پاک‌سازی

- PR #32 هنوز Open است و `develop` را به `main` هدف می‌گیرد؛ این PR مسیر تأییدشده انتشار نیست و بدون بازبینی کامل Diff/ریسک‌ها Merge نشود.
- PRهای قدیمی stacked پرداخت مانند #48، #52، #54، #57 و Draftهای #59–#63 هنوز در GitHub باز دیده می‌شوند، در حالی که کارکردهای اصلی آن‌ها در PR #64 و سپس #78 ادغام شده‌اند. هیچ‌کدام را گروهی Merge یا Close نکنید؛ هر PR باید جداگانه از نظر Diff منحصربه‌فرد، ancestry و احتمال حذف کار انجام‌نشده بررسی شود.
- PR #73 وضعیت Closed / Not merged دارد؛ Scheduler آن در PR #78 ادغام شده است. آن را به‌عنوان PR فعال برای Merge تلقی نکنید.
- پاک‌سازی Issue/PR/Branch مرحله‌ای جداگانه و پس از بررسی کامل است.

### 9.5 گیت Preflight جاری

- قرارداد جدید فقط شامل `OTRAGH_DB_PREFLIGHT_APPROVED=true` و `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact deploy/staging HEAD SHA>` است.
- دو Query فقط‌خواندنی سازگاری پرداخت در `docs/operations/OWNER_ACCESS_GUIDE_FA.md` باید روی دیتابیس Staging اجرا شوند و هر دو نتیجه صفر بدهند.
- SHA مورد تأیید باید دقیقاً SHA بسته‌بندی‌شده `deploy/staging` باشد؛ نه Source Commit داخل manifest و نه SHA شاخه `develop`.
- هیچ مقدار Q1–Q6 را حدس نزنید یا دوباره وارد قرارداد نکنید.
- قبل از Workflow/Deployment باید Poller/Cron طبق Runbook کنترل شود تا Migration قبل از ثبت Preflight اجرا نشود. مالک فقط از UIهای cPanel و GitHub Actions استفاده می‌کند؛ Terminal/SSH در دسترس نیست.

### 9.6 گام بعدی و ممنوعیت‌ها

گام بعدی: QC plan را بر اساس Issueهای #30، #31 و #51 و Release دقیق Staging آماده کنید؛ ابتدا وضعیت فعلی Workflow، Branch، Manifest، Cron و Preflight را فقط‌خواندنی Refresh کنید. تصمیم مالک برای POS card-to-card settlement را قبل از تست مالی/گزارش مربوطه دریافت کنید.

تا تأیید صریح مالک:
- Production را Deploy یا تغییر ندهید؛
- هیچ Production migration یا DB mutation اجرا نکنید؛
- هیچ Cron یا private `.env` را تغییر ندهید؛
- SMS واقعی، پرداخت واقعی یا عملیات مالی واقعی اجرا نکنید؛
- هیچ Issue/PR/Branch را برای پاک‌سازی گروهی نبندید یا حذف نکنید.


### 9.7 تکمیل زنجیره Payment Core — شواهد ادغام

- PR #64 با Merge Commit `2b96125e263c7afecf18331200bf3d73c093ff8f` در `develop` ادغام شد و زنجیره Zibal، رزرو یکتای Payment، Payment Links، callback inbox، reconciliation، Commandهای دستی Auditدار و کارت‌به‌کارت عمومی را یکپارچه کرد.
- CI روی head PR #64: [Run #45876253668](https://github.com/telar-lab/otragh/actions/runs/45876253668) موفق؛ Backend: 278 tests / 1445 assertions، MySQL 8.4/InnoDB concurrency: 1 test / 9 assertions، Frontend lint/unit/build، secret scan، Pint، PHPStan و migration fresh/rollback موفق.
- PR #78 بعداً Issueهای #30/#31 (غیرمالی)/#51 scheduler را در `develop` ادغام کرد؛ CI ترکیبی #45973024342 با 293 تست Backend / 1549 Assertion موفق است.
- PR #48، #52، #54، #57 و #63 اکنون PRهای باز/قدیمی‌اند، اما commitهای آن‌ها در تاریخچه `develop` وجود دارند؛ PR #64 مسیر ادغام اصلی بوده است. PRهای جایگزین #59–#62 نیز بدون بازبینی Diff و ancestry بسته نشوند. هیچ PR قدیمی را دوباره Merge نکنید.
- Source Commit فعلی Staging manifest برابر `29e74cef3fafa7098c308b119e90d4ad46bf8213` است و دقیقاً ۶ Commit مستنداتی از `develop` فعلی عقب‌تر است؛ مقایسه Git تأیید کرد این ۶ Commit فقط شامل docs هستند و تغییر Application Code ندارند. بنابراین نیازی به Redeploy صرفاً برای رساندن docs به Staging نیست.
- `deploy/staging` نسبت به `deploy/production` شش Commit جلوتر و صفر Commit عقب‌تر است؛ Promotion از نظر ancestry یک fast-forward است، اما هنوز به معنی آمادگی Production نیست.

### 9.8 تصمیم سیاست کارت‌به‌کارت POS

طبق ADR-019 مورخ 2026-11-29، سیاست B انتخاب شد: انتخاب `card_to_card` در POS به‌تنهایی Paid نمی‌کند؛ تأیید مستقل دریافت وجه توسط کاربر مجاز، با کنترل مبلغ و Audit، لازم است. Issue #31 باید با این سیاست و تست‌های متناظر تکمیل شود؛ هیچ settlement change در Production مجاز نیست.


### 9.9 QC Runbook و شناسه دقیق Package — 2026-11-29

- `deploy/staging` HEAD دقیق: `8f4ac50b2303349a40b05a49fd890275f9128406`.
- `deploy/production` HEAD دقیق: `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`.
- مقایسه Branchها: Staging شش Commit جلوتر و صفر Commit عقب‌تر؛ Promotion از نظر تاریخچه fast-forward است.
- `develop` HEAD پس از مستندات این مرحله: `7ac88f9e7b579648c4458b596ad49c89cf8552b0`.
- مقایسه Source Commit فعلی Staging (`29e74cef...`) با `develop` نشان داد دقیقاً شش Commit مستنداتی جلوتر هستیم؛ Application Code تغییر نکرده است. بنابراین تا زمان تغییر کد/ساخت Release جدید، اجرای مجدد Workflow فقط برای همگام‌کردن docs با Runtime لازم نیست.
- Runbook جامع تست پذیرش: [STAGING_QC_RUNBOOK_FA.md](STAGING_QC_RUNBOOK_FA.md). این سند سناریوهای Health/Auth/Privacy/Storefront/POS/Orders/SMS/Zibal/Card-to-card/Reconciliation/Reports و گیت خروج از Staging را مشخص می‌کند.
- Issue #33 باید باز بماند تا اجرای واقعی QC توسط مالک/تست‌کننده و ثبت PASS/FAIL برای سناریوهای لازم تکمیل شود.


## 2026-12-02 — Snappfood payment classification correction (supersedes earlier Issue #31 snapshots)

Owner-confirmed target: Admin POS source flag `is_snappfood=true`, order `payment_method=online`, Payment provider `Snappfood`, and a Paid ledger row at order registration because the customer pays Snappfood at order time. Periodic platform-to-merchant payouts are not per-invoice customer-payment events.

A read-only code audit found the existing Develop/Staging implementation still forces Snappfood to `card_to_card` and creates a `manual_settled` payment row. Issue #31 has therefore been reopened and the correction is in progress on `fix/snappfood-online-provider-payment`, branched from Develop `0dc325f4667f216baafd54f49d9c7e502149ab84`.

The change must preserve POS Cash/Card Reader manual tender behavior, ordinary Online/Zibal verification, and the public Card-to-Card invoice-link `pending_review` workflow. Historical Snappfood Card-to-Card rows must remain unchanged and must not be manually reconciled or backfilled by this work.

Current Staging package source `39b326690feca1e9cc8b03f81d476cf6f2890d34` does not contain this correction. Do not mark Snappfood Staging QC PASS or promote the behavior until the PR is merged, a new package is built from its exact merged SHA, exact-SHA preflight/owner approval is completed, and runtime identity is verified. Production remains FROZEN / NO TOUCH.

## Current release handoff — 2026-12-03 (after PR #139)

**Develop candidate:** 63b332c7951352935e8dabce42a968812a022fc0 (merge commit for PR #139).  
**PR #139 final head:** 3d27313447e66a4c6341d957efbd9f763d5c7f38.  
**CI:** PASS, Run [#47031543591](https://github.com/telar-lab/otragh/actions/runs/47031543591).  
**Current recorded Staging package source:** 39b326690feca1e9cc8b03f81d476cf6f2890d34 — does not include PR #139.

Develop is currently diverged from deploy/staging (705 ahead / 114 behind in the recorded GitHub comparison). Do not push or merge branch refs directly as a shortcut. Use the approved backend Staging workflow from Develop, verify the generated package/manifest/source SHA, perform exact-release read-only preflight, and obtain owner approval bound to the exact 40-character release SHA before any poller-driven publication.

No new package, Staging deployment, live migration, or runtime verification has occurred as part of this handoff update. A previous Runtime PASS is not transferable to the new candidate. Snappfood QC remains blocked until the runtime reports a release containing the exact merged Develop commit. Production remains FROZEN / NO TOUCH.


### Release workflow implementation note — read-only audit 2026-12-03

The approved backend workflow is explicitly manual (workflow_dispatch) and runs only when the selected ref is develop. It runs secret scan, frontend type-check/tests/build, backend quality gates, creates a release manifest with the source commit/ref/run ID and lockfile hashes, then invokes the publisher. The publisher creates or resets a separate worktree from the current origin/deploy/staging branch, overlays the packaged release, commits the artifact and pushes that commit to deploy/staging. This is an artifact publication flow, not a merge of Develop history into the deploy branch. Therefore the source/deploy branch divergence must not be resolved with a manual merge or direct push; use the workflow and verify its generated manifests. No workflow_dispatch was run during this audit.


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


## 2026-12-14 — Owner bug triage and invoice edit policy update

### Scope
- Owner reported multiple bugs across POS, invoice editing, customer financial history, payment links, dashboard/all-time reporting, table scrolling, item-card layout and interaction latency.
- Existing Issues #97, #83, #27, #29 and #158 were updated; new Issues #269–#275 were created for multi-instance workspace, receivables, table scroll, POS card overflow, performance profiling and delivery scooter icon.

### Invoice edit source correction
- Source review confirmed the Snappfood checkbox was hard-disabled in AdminDashboard and UpdateAdminOrderRequest rejected per-invoice source changes.
- Draft PR #274 now allows reason-required, audited manual source correction independently from payment_method and Payment ledger. Metadata-only edits must preserve subtotal/discount/delivery fee/total and must not trigger legacy payment reconciliation.
- Paid invoice financial edits remain separate: immutable Payment rows require an adjustment/credit/debit ledger. Issue #270 tracks that workflow; the UI must not imply it is already available.

### Legacy customer financials
- Current Order/CustomerFinancialSummary logic classifies historical POS cash/pos without Payment ledger as unreconciled unknown, but POS orders with payment_method=online and no Payment ledger can be counted as outstanding. If that method was used before gateway activation, this may explain false customer debt. Do not guess activation cutoff or backfill. Reconcile with production evidence and a controlled preview/dry-run only after separate authorization.
- Customer account currently lacks a direct, authenticated route to recover an active stored payment-link URL from purchase history. Issue #83 tracks this; no token or PII may be exposed across customer ownership boundaries.

### CI / deployment disposition
- PR #274 is Draft and not merged. Latest Actions job failed before runner allocation (runner_id=0, no steps); this is not evidence that tests passed or failed.
- No Staging package was built/dispatched and no runtime QC was performed. No real payment, SMS, DB mutation, cPanel/Cron/env change or Production action occurred.
- Production and deploy/production remain FROZEN / NO TOUCH. Any Staging dispatch and later Production promotion require exact-SHA gates and separate owner authorization.


### Cross-repository CI runner blocker — 2026-12-14
The same runner_id=0 / steps=[] failure is also observed on central engineering-system PR #28, so it is not isolated to Otragh. GitHub Status reports Actions operational at the time checked; the exact cause remains unresolved and account-level included compute/budget or runner provisioning must be verified. No test suite result is available until a runner executes the workflow.

### Backlog disposition and full triage report — 2026-12-14
- Historical Issue #39 (branch protection) closed as not planned under the current GitHub Free plan; branch protection remains disabled and the governance exception remains documented. This is not a claim of enforcement.
- Historical Issue #56 (customer Zibal/card-to-card choice) closed as not planned for the current release because card-to-card is deferred; the existing implementation remains outside this stabilization scope.
- Detailed mapping, confirmed findings, risk boundaries and release gates: docs/reports/2026-12-14-owner-bug-stabilization-triage.md.

## وضعیت اجرایی Release Gate — 2026-12-31 02:55 +03:30

- Develop: `c6184cece2df249405443a433a3a8a5f5455bffa`; deploy/staging: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Branch comparison DIVERGED: 986 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. No direct merge/broad cherry-pick.
- #33 remains OPEN/BLOCKED. Official backend release workflow is manual workflow_dispatch from exact Develop; no dispatch/package/deploy occurred.
- Owner gate: obtain fresh cPanel screenshot showing exact live Staging backend poll/deploy Cron command and original schedule. Existing inventory is historical. Do not edit Cron before evidence and explicit approval.
- #378/#382 Local Browser evidence is PASS but Staging behavioral acceptance remains pending until official version-aligned package/runtime and deterministic synthetic QC are available.
- #476 current Local-only PR has a dependency-audit failure (1 high severity production frontend dependency); its Browser E2E was still running at last check. This must be resolved before it can enter release candidate.
- Staging Admin Auth harness PASS is not business/payment/financial QC.
- Production and deploy/production remain FROZEN / NO TOUCH. No real SMS/payment, Staging mutation, migration, Cron/secret/config change or deployment has been performed in this refresh.
