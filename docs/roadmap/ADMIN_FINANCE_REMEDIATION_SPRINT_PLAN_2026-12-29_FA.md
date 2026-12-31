# Authoritative execution snapshot — 2026-12-31

> This block is the current operating snapshot. Older dated entries below are preserved as audit history and must not override this section. Always refresh GitHub branch/PR/Actions state before execution.

- Current Develop HEAD: `8319bbb22d179ac193f8e748852168b6f08b5d02` (PR #487 merged); product behavior PR #484 merged at `42effe585765f8fae705c7009cb7c8393769f1ba`, diagnostics PR #485 at `52d4f69ac74219058a4d2e26a807f0b399736579`.
- PR #484: Reorder fail-closed hardening. Exact PR-head Backend Quality #52936397573 PASS; Local Browser E2E #52936397994 PASS in Chromium and Firefox, including unavailable-option negative case, immutable source invoice snapshot, no partial order and fixture restoration.
- Post-merge Develop Backend Quality #52937015231 PASS (28 gates); trusted Staging Admin Auth #52937015318 PASS (authentication only).
- PR #485 merged at `52d4f69ac74219058a4d2e26a807f0b399736579`; exact-head Backend #52942923384, Browser #52942923287 and Staging harness #52942923288 PASS. Post-merge Develop Backend #52943607391 PASS (28/28), Browser #52943607469 PASS Chromium/Firefox with zero independent failures, Staging Admin Auth #52943607421 PASS (auth only); prior Firefox AbortError did not reproduce.
- PR #487 merged at `8319bbb22d179ac193f8e748852168b6f08b5d02`: archived customers are rejected before POS Order/Payment creation; customer and menu-item rows are locked within POS transaction; archived menu items and deleted option values are rejected. Exact-head Backend #52945071317 PASS (525 tests / 3373 assertions incl. MySQL/InnoDB), Browser #52945071306 PASS Chromium/Firefox. Post-merge Develop Backend #52945696642 and Browser #52945696628 are queued.
- PR #488 active for #269 at head `0b4c52525f2780a6bba24231f1c2d9cbbef0b303`: confirm before deleting non-empty POS drafts on single close/close-other; cancel preserves state, accept clears only targeted tabs. Includes unit tests and Chromium/Firefox E2E; Backend #52946571194 pending, Browser #52946571186 pending, Staging harness #52946571184 in progress.
- Sprint 0 remains **IN PROGRESS / NOT ACCEPTED**:
  - #357 OPEN: #484 hardening merged; remaining edge cases include deleted/archived customer/item/option, version conflicts and full contract coverage.
  - #378 OPEN: Local Reorder positive/negative scenarios PASS; Staging business/fulfillment acceptance pending official version alignment.
  - #382 OPEN: Local lost-response retry and MySQL/InnoDB concurrency PASS; Staging mock-data acceptance pending.
  - #192 OPEN: full browser suite still requires clean post-merge Chromium/Firefox PASS and remaining coverage.
  - #33 OPEN/BLOCKED: official Staging release and behavioral QC not run.
- #269 OPEN: multi-POS tabs, independent restore and closed-tab cleanup have E2E evidence; per-instance successful-submit cleanup, storage TTL/cap/corruption/fallback, broader workspace duplication and Staging acceptance remain.
- Sprint 1 #372 OPEN: RBAC architecture/business ownership groundwork is not complete route-level runtime enforcement. Parent audit #352 remains OPEN.
- Financial dependency sequence remains #360 → #376 → #363 → #367 revalidation → #373/#362 → #368. Later scope: #366/#374 and #358/#359; then #370/#369; #371 platform readiness; #352 final Admin UX and acceptance.
- Develop vs `deploy/staging` and `deploy/production`: DIVERGED, Develop 992 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. `deploy/staging` and `deploy/production` both remain at `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- Develop vs `main`: DIVERGED, Develop 867 ahead / 30 behind; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. `deploy/frontend` has no common ancestor with Develop; do not merge/cherry-pick branch histories.
- No current percentage is published: prior weighting snapshots are stale and no approved current denominator exists. Report per workstream and acceptance evidence instead.
- No Staging dispatch/deployment, business/payment mutation, migration, Cron/secret/config change, real payment/SMS or Production operation. Production and `deploy/production` remain **FROZEN / NO TOUCH**.
- Staging release requires fresh owner screenshot of exact live backend poll/deploy Cron command and original schedule, official artifact/workflow path, explicit exact-SHA approval, and deterministic synthetic behavioral QC. Auth smoke is not business acceptance.

---

# وضعیت جاری و اولویت Sprint — ۳۱ دسامبر ۲۰۲۶

- Develop HEAD: `43c13db9a0c203456b357064e1a197d9e7ac5752`.
- Staging: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ DIVERGED، 988 Ahead / 143 Behind؛ merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`. ادغام مستقیم ممنوع.
- امنیت #478 بسته شد؛ PR #480 merged و ws@8.23.4؛ همه گیت‌های امنیتی، Backend، MySQL/InnoDB و Browser PASS.
- POS UI #474 بسته شد؛ PR #481 merged؛ Backend Quality، Browser Chromium/Firefox و Staging Auth PASS؛ post-merge Develop checks نیز PASS.
- PR #482 مرجع جاری مستندات است؛ Backend Quality #52932160899 برای exact docs head در حال اجراست.
- Sprint 0 هنوز IN PROGRESS / NOT ACCEPTED؛ #357، #378، #382، #192 و #33 باز یا منتظر پذیرش محیطی هستند.
- Production FROZEN / NO TOUCH؛ Staging release فقط با گیت رسمی، Cron screenshot تازه مالک و approval exact-SHA.

> بخش‌های تاریخی پایین‌تر برای ردگیری نگه داشته شده‌اند؛ وضعیت قدیمی آن‌ها مرجع جاری نیست.

---

# وضعیت نهایی تغییرات اجراشده — ۳۱ دسامبر ۲۰۲۶

## موارد تکمیل‌شده
- امنیت npm: PR #480 با commit `b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6` ادغام شد؛ ws@8.23.4 در Develop؛ Issue #478 CLOSED. npm verifier، advisory inventory، Backend Quality، MySQL/InnoDB و Browser E2E همگی PASS.
- POS UI: PR #481 با commit `43c13db9a0c203456b357064e1a197d9e7ac5752` ادغام شد؛ Issue #474 CLOSED. Backend Quality، Browser E2E در Chromium/Firefox و Staging Auth روی exact PR head PASS.
- تست‌های post-merge روی Develop exact SHA `43c13db9a0c203456b357064e1a197d9e7ac5752`: Backend Quality #52931818137، Browser E2E #52931818118 و Staging Auth #52931818156 در آخرین بررسی IN_PROGRESS هستند.

## موارد باز Sprint 0
- #357: Reorder edge cases.
- #378: Staging version-aligned acceptance.
- #382: Staging mock-data acceptance.
- #192: ماتریس کامل workflowهای بحرانی.
- #33: release/QC رسمی Staging، نیازمند تصویر تازه Cron از مالک و approval exact-SHA.
Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED تا تکمیل موارد بالا.

## Continuity
PR #477 تنها PR مستندات باز است؛ شش سند مرجع در branch آن همگام شده‌اند. CI باید روی آخرین head بعد از این تغییرات دوباره PASS شود. Production FROZEN / NO TOUCH.

---

# وضعیت مرجع Sprint — ۳۱ دسامبر ۲۰۲۶ (رفع امنیت ادغام شد)

## Security #478
- PR #480 MERGED با commit `b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6`.
- Develop lockfile: `ws@8.23.4`؛ زنجیره @google/genai@2.10.0 → ws@^8.18.0 حفظ شده.
- npm verifier، advisory inventory، Backend Quality، MySQL/InnoDB و Browser E2E همگی PASS روی exact head؛ Issue #478 CLOSED.

## POS UI #474
- PR #476 قدیمی CLOSED as superseded؛ Browser E2E قبلی PASS در Chromium/Firefox اما Backend Quality به علت lockfile قدیمی fail بود.
- PR جایگزین [#481](https://github.com/telar-lab/otragh/pull/481)، head `4fedbe0e1595b69fe8fb3f9db07dd07765a7a823`، روی Develop امن ایجاد شد.
- Backend Quality #52931152971 و Browser E2E #52931152963 در حال اجرا؛ Staging Auth #52931152965 در صف.
- #474 تا PASS تمام گیت‌های #481 و پذیرش لازم باز می‌ماند.

## Documentation PR #477
- شش سند مرجع در branch مستندات به‌روز شده‌اند؛ Backend Quality #52930963891 در حال اجراست. پس از پایان گیت‌ها PR را نهایی کن.

## ترتیب
1. تکمیل #481 exact-head gates.
2. Merge #481 پس از PASS و update Issue #474.
3. نهایی‌سازی PR #477 docs.
4. #357/#378/#382، سپس #192 و گیت #33.
Production FROZEN / NO TOUCH؛ Staging release gate #33 همچنان owner Cron screenshot و exact-SHA approval می‌خواهد.

---

# اصلاح وضعیت CI — ۳۱ دسامبر ۲۰۲۶

- PR #476 Browser E2E شماره #52930305446 روی head `e322730d745e9aec22e5dd3ec74a04dabfc27043` در Chromium و Firefox کامل PASS شد؛ POS UI invoice، پرونده مشتری، Invoice SMS و سایر سناریوها موفق؛ zero independent failures.
- Backend Quality همان PR در #52930305381 فقط در مرحله npm production audit به علت ws@8.23.1 fail شد؛ سایر گیت‌های گزارش‌شده مشکل نداشتند.
- PR #480 با ws@8.23.4: verifier #52930416020 PASS، npm advisory inventory #52930415895 PASS، Backend Quality #52930415913 PASS شامل MySQL/InnoDB. Browser E2E شماره #52930415917 هنوز در حال اجراست.
- ادغام #480 تا PASS شدن Browser خودش ممنوع؛ سپس Backend Quality #476 روی base امن دوباره اجرا شود.
- PR #477 مستندات باز می‌ماند تا CI exact-head سبز شود. Production FROZEN / NO TOUCH.

---

# اصلاح اولویت و وضعیت Sprint — ۳۱ دسامبر ۲۰۲۶

## Security blocker #478
- Dependency trace: `@google/genai@2.10.0` → `ws@^8.18.0`.
- `ws@8.23.2` candidate رد شد: npm audit در exact-head CI هنوز High برای بازه تا 8.23.3 گزارش کرد.
- Candidate فعلی `ws@8.23.4` در PR #480، head `9463894bf54454aa9fe68af25b24d5a6794fbafd`.
- Dedicated verifier #52930416020: PASS برای zero advisories، npm ci، typecheck، unit، production build و production audit. Backend Quality و Browser E2E هنوز در حال اجرا هستند.
- #478 تا تکمیل همه gateها باز می‌ماند.

## POS UI regression #474 / PR #476
- ریشه assertion مشخص شد: API مقدار enum برابر `pending` برمی‌گرداند؛ `unpaid` اصلاً عضو PaymentStatus enum نیست. قرارداد مالی همچنان deferred + zero paid + full remaining + no receipt/allocation/payment link است.
- ریشه overlay مشخص شد: بعد از ثبت موفق سفارش، ThermalInvoice preview عمداً باز می‌شود؛ E2E آن را نمی‌بست. Close action اکنون accessible label دارد و در finally تست به‌صورت deterministic بسته می‌شود.
- PR #476 head `e322730d745e9aec22e5dd3ec74a04dabfc27043`; Backend Quality و Browser E2E تازه در حال اجرا هستند.
- تا PASS کامل Chromium و Firefox، #474 پذیرفته نشده است.

## Priority
1. تکمیل CI دقیق PR #480؛ سپس پذیرش/ادغام امنیتی.
2. تکمیل CI دقیق PR #476 پس از لحاظ‌کردن نسخه امن dependency؛ رفع هر regression باقی‌مانده.
3. #357 / #378 / #382، سپس #192 و گیت #33.
Production FROZEN / NO TOUCH؛ Staging dispatch همچنان به gate مالک Cron و approval exact-SHA نیاز دارد.

---

# وضعیت مرجع و اولویت اجرایی — ۳۱ دسامبر ۲۰۲۶

> این بخش مرجع زنده و جایگزین Snapshotهای قدیمی‌تر همین فایل است. قبل از هر اقدام، وضعیت واقعی GitHub و CI دوباره بررسی شود.

## وضعیت شاخه‌ها و PRها
- Develop HEAD: c6184cece2df249405443a433a3a8a5f5455bffa.
- deploy/staging و deploy/production: 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0.
- مقایسه: DIVERGED؛ Develop برابر 986 Ahead / 143 Behind؛ merge-base: 7a2563019adff4fb4be4410c81bada949dad3f71. ادغام مستقیم یا cherry-pick گسترده ممنوع.
- PR #477 مستندسازی: OPEN، head fcc06ddf2f12189c0e233be86b41d0162e1d4fe6؛ Backend Quality #52857395333 به علت npm production audit شکست خورد.
- PR #476 / Issue #474: OPEN / NOT ACCEPTED؛ head 5dea3c0b66706c494798601882d14af1a8727c31؛ Browser E2E #52856231065 در POS-UI-01D برای Chromium و Firefox FAIL و سپس دو سناریو به علت modal overlay/cleanup FAIL؛ Backend Quality #52856231084 نیز در npm audit FAIL.

## Sprint 0 — Stabilization
**وضعیت: IN PROGRESS / NOT ACCEPTED.**

| Issue | وضعیت معتبر | گام بعد |
|---|---|---|
| #474 / PR #476 | FAIL / OPEN؛ مسیر کامل Quick Customer → POS → reload → invoice از UI هنوز پذیرفته نشده | ریشه mismatch فاکتور persisted را با داده واقعی تست پیدا کن؛ سپس cleanup/isolation مودال‌ها را اصلاح کن؛ assertions حفظ شوند |
| #478 | OPEN؛ security blocker جدید | ارتقای کنترل‌شده ws از 8.23.1 به نسخه patched >=8.23.2، clean install و audit سبز |
| #357 | OPEN | بازیابی سفارش مبنا و حفظ options/fulfillment و عدم انتقال پرداخت قدیمی؛ edge cases |
| #378 | Local PASS؛ Staging BLOCKED/PENDING | version alignment رسمی و fixture قطعی؛ fail-closed حفظ شود |
| #382 | Local PASS؛ Staging PENDING | mock-data acceptance در نسخه هم‌تراز |
| #192 | OPEN umbrella | تکمیل ماتریس E2E و پذیرش همه سناریوهای بحرانی |
| #33 | OPEN release gate | تصویر تازه مالک از Cron دقیق Staging و schedule، سپس release رسمی با SHA دقیق و QC |

ترتیب اجرایی: **#478 → #476/#474 → #357/#378 → #382 → باقی‌مانده‌های #192 → گیت رسمی #33**. موارد وابسته را موازی‌کاری نکن؛ #478 مانع CI سبز و در نتیجه merge ایمن PRهای وابسته است.

### وضعیت شواهد تکمیل‌شده
- #458: Fake Payment Link callback/verification/replay و amount-changed؛ Local Browser PASS در Chromium/Firefox.
- #468: Invoice SMS از UI با FakeSmsProvider؛ status/count/provider fake ID/cost=0/no campaign و عدم نمایش CTA پس از void؛ Local Browser PASS.
- #471: category/item CRUD، sort order، availability، Storefront visibility و persistence پس از reload؛ Local Browser PASS.
- #378: Reorder Local PASS؛ Staging پذیرش نشده.
- #382: lost-response retry با همان key و exactly-one Receipt/Allocation در Local PASS؛ Staging پذیرش نشده.
- #474: POS UI flow هنوز FAIL/NOT ACCEPTED؛ هیچ ادعای تکمیل نکن.

## Sprint 1 — Finance Core و RBAC
- #364 بسته شد؛ ADR-020 از طریق PR #429 پذیرفته شد. این صرفاً پذیرش معماری است، نه پیاده‌سازی دفترکل یا رفتارهای مالی جدید.
- #372 باز است؛ ADR-021 معماری RBAC را مستند می‌کند، اما route enforcement، scoped projection/DTO، business/branch/register scope، separation of duties و audit/runtime acceptance کامل نیست.
- #352 ممیزی جامع Admin/Finance باز است. اجرای child taskها باید با dependency و اولویت‌های ممیزی هماهنگ باشد؛ از توسعه هم‌زمان چند مسیر مالی وابسته خودداری شود.
- Sprintهای بعدی طبق بخش‌های پایین همین برنامه حفظ می‌شوند؛ هیچ درصد کلی تاریخی بدون مدل وزن‌دهی معتبر بازنشر نشود.

## قاعده درصد پیشرفت
درصدها را جداگانه گزارش کن: (۱) implementation، (۲) automated evidence، (۳) environment/Staging acceptance. تا زمانی که denominator و وزن‌دهی رسمی تعریف نشده، درصد کلی پروژه اعلام نکن. هر درصد باید فهرست موارد numerator/denominator و SHA مبنا داشته باشد.

## Release / safety
Production و deploy/production FROZEN / NO TOUCH. Staging dispatch تا ارائه screenshot تازه Cron توسط مالک و عبور از release gate ممنوع. پرداخت فقط Fake/Sandbox؛ SMS فقط Fake در CI یا ارسال موردی با approval مستقل. Cron/secret/env و migration دستی ممنوع. cPanel بدون SSH/Terminal؛ از مالک command line نخواه.

---

# وضعیت معتبر Sprint 0 — ۳۱ دسامبر ۲۰۲۶، ۰۲:۳۵ +۰۳:۳۰

## تکمیل پوشش Browser کاتالوگ
- PR #472 در SHA `5881a5ec3282a35b2320aceb3249c89392dc9aa0` ادغام شد: فیلد «ترتیب نمایش» در ویرایش دسته‌بندی Admin و سناریوی Local Browser برای CRUD دسته‌بندی/آیتم و availability.
- PR #473 در SHA `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c` ادغام شد: پس از reload کامل، نام و sort_order دسته‌بندی و قیمت، توضیح و availability آیتم از API تازه بررسی می‌شوند.
- Issue #471 بسته شد؛ #192 همچنان باز است.
- Post-merge روی SHA دقیق `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`: Backend Quality #52853111644 PASS؛ Local Browser E2E #52853111613 PASS در Chromium و Firefox؛ Staging Admin Auth #52853111666 PASS (صرفاً احراز هویت).
- هر دو مرورگر: ساخت/تغییر نام/ترتیب دسته‌بندی، ساخت/ویرایش آیتم، ناموجودشدن و پنهان‌شدن از Storefront، بازگردانی availability، ماندگاری فیلدها پس از reload و archive cleanup داده مصنوعی PASS.

## گام بعدی پوشش حیاتی
- Issue #474 زیرمجموعه #192 ایجاد شد: ساخت مشتری از Quick Customer modal، انتخاب مشتری و کالا در POS، بازیابی Draft پس از reload و صدور فاکتور از UI واقعی.
- سناریوهای Reorder و Invoice SMS فعلی، مشتری/سفارش را از API آماده می‌کنند؛ مسیر کامل Quick Customer → POS → reload → invoice UI هنوز اثبات نشده است.
- #474 فقط Local CI، داده مصنوعی، فروش نسیه با دریافت اولیه صفر، بدون Payment/Receipt/Allocation واقعی و با cleanup از طریق cancellation/archive است.

## وضعیت شاخه‌ها و گیت Staging
- `develop`: `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`.
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- مقایسه تازه: DIVERGED؛ ۹۸۵ Ahead و ۱۴۳ Behind؛ merge-base برابر `7a2563019adff4fb4be4410c81bada949dad3f71`. ادغام مستقیم یا Cherry-pick گسترده ممنوع.
- #378 و #382: پذیرش Local تکمیل؛ پذیرش Staging به نسخه هم‌تراز و مجوز رسمی وابسته است.
- #357 باز برای edge caseهای Reorder؛ #192 باز برای پوشش جریان‌های حیاتی؛ #33 باز برای Release/QC رسمی.
- گیت مالک: تصویر تازه cPanel با command دقیق Cron مربوط به Staging backend poll/deploy و schedule اصلی هنوز لازم است. هیچ Cron تغییر نکند.

هیچ dispatch/package/deploy، migration، mutation مالی/تجاری Staging، پرداخت/SMS واقعی یا عملیات Production انجام نشده است. Production FROZEN / NO TOUCH. Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED.

---

# وضعیت معتبر Sprint 0 — ۳۱ دسامبر ۲۰۲۶، ۰۱:۵۵ +۰۳:۳۰

## آخرین توسعه و شواهد پس از ادغام
- `develop` اکنون روی `89a2d0a86b8d658890be94f2992d533ef90f2385` است؛ PR #469 ادغام شد.
- پس از ادغام روی SHA دقیق: Backend Quality #52846029866 PASS؛ Local Admin SPA Browser E2E #52846029882 PASS در Chromium و Firefox؛ Staging Admin SPA Auth #52846029951 PASS (صرفاً احراز هویت، نه QC تجاری/مالی Staging).
- Issue #468 بسته شد؛ PR #469 دکمه پیامک فاکتور را برای سفارش‌های `cancelled` و `voided` مخفی می‌کند و سناریوی کامل FakeSmsProvider را به Browser E2E افزود.
- در هر دو مرورگر: ارسال پیامک از UI با `status=sent`، `invoice_sms_status=sent`، count=1، cost=0، شناسه `fake-*`، بدون campaign و با متن امن موفق شد؛ سپس فاکتور مصنوعی void و پس از reload عدم نمایش CTA پیامک تأیید شد.
- Customer checkout/profile و checkout idempotency در هر دو مرورگر PASS؛ timezone مرورگر تست برای checkout روی `Asia/Tehran` هم‌تراز شد. اعتبارسنجی Backend تغییر نکرد.

## وضعیت شاخه‌ها و گیت Staging
- `develop`: `89a2d0a86b8d658890be94f2992d533ef90f2385`.
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`.
- مقایسه تازه: DIVERGED؛ تعداد ۹۸۲ Ahead و ۱۴۳ Behind؛ merge-base برابر `7a2563019adff4fb4be4410c81bada949dad3f71`. ادغام مستقیم یا Cherry-pick گسترده ممنوع.
- #378: Local Reorder در Chromium/Firefox PASS؛ پذیرش Staging همچنان به نسخه هم‌تراز و fixture قطعی نیاز دارد.
- #382: Local lost-response retry در Chromium/Firefox PASS؛ همان idempotency key و exactly-one Receipt و Allocation؛ پذیرش Staging mock-data باقی است.
- #357 باز برای edge caseهای Reorder؛ #192 باز برای پوشش جریان‌های حیاتی باقی‌مانده؛ #468 بسته شد؛ #33 باز برای Release/QC رسمی.

## ترتیب ادامه
1. #378 نسخه هم‌تراز Staging و QC قطعی، فقط پس از مجوز رسمی Release Gate.
2. #382 پذیرش mock-data در Staging، پس از نسخه هم‌تراز.
3. #357 تکمیل قرارداد و edge caseهای Reorder.
4. #192 پوشش E2E جریان‌های حیاتی باقی‌مانده؛ سناریوی Invoice SMS به‌عنوان child #468 تکمیل شد.
5. #33 انتشار رسمی Staging و QC نهایی.

**گیت مالک:** پیش از هر dispatch، تصویر تازه cPanel که command دقیق Cron مربوط به Staging backend poll/deploy و schedule اصلی را نشان دهد لازم است. موجودی Cron فعلی تاریخی است؛ هیچ Cron تغییر نکند.

هیچ dispatch/package/deploy، migration، mutation مالی/تجاری Staging، پرداخت/SMS واقعی یا عملیات Production انجام نشده است. Production FROZEN / NO TOUCH. Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED.

---

# وضعیت معتبر Sprint 0 — ۳۱ دسامبر ۲۰۲۶، ۰۰:۴۶ +۰۳:۳۰

## بازبینی زنده پس از PR #466
- `develop`: `57100fbc86699a9c9af62e24cfa9257697113023`؛ آخرین Backend Quality دقیق این SHA، Run #52834469096 و PASS است. چون تغییر PR #466 فقط مستندات بود، Browser E2E با path filter دوباره اجرا نشد؛ آخرین شواهد Browser روی SHA کددار `796c17a2bdceb102233e1a525c103122f7027065`، Run #52832109099، در Chromium و Firefox PASS است.
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`؛ مقایسه تازه: DIVERGED، تعداد ۹۸۰ Ahead و ۱۴۳ Behind، merge-base برابر `7a2563019adff4fb4be4410c81bada949dad3f71`. ادغام مستقیم/Cherry-pick گسترده ممنوع.
- #378: پذیرش Local Reorder در هر دو مرورگر PASS؛ Staging هنوز به نسخه هم‌تراز و fixture قطعی نیاز دارد. تلاش قبلی Staging به‌علت آیتم کاتالوگ غیرقابل سفارش و HTTP 429 نتیجه پذیرش نداد؛ Issue باز می‌ماند.
- #382: retry پس از lost response در Local با همان key و exactly-one Receipt و Allocation در هر دو مرورگر PASS؛ پذیرش Staging mock-data باقی است.
- #192: مسیرهای Fake Payment Link، amount-changed، checkout idempotency، OTP/profile، customer dossier، Reorder و receipt retry در Local Browser پوشش دارند. سناریوهای باقی‌مانده باید پیش از توسعه از نظر fixture، محیط و assertion تفکیک شوند؛ از اجرای دوباره تست‌های سبز بدون نیاز خودداری شود.
- #33 باز است. هیچ package dispatch/deploy، migration، mutation مالی/تجاری Staging، پرداخت/SMS واقعی یا عملیات Production انجام نشده است. Production FROZEN / NO TOUCH.

## ترتیب ادامه
1. توسعه E2Eهای مستقل و Local-only باقی‌مانده در #192، بدون دسترسی به Secretهای Staging.
2. نگه‌داشتن #378 و #382 باز تا نسخه هم‌تراز Staging و QC مصنوعی مجاز فراهم شود.
3. Gate مالک #33: دریافت تصویر تازه از cPanel Cron که command دقیق Staging backend poll/deploy و schedule اصلی را نشان دهد؛ snapshot مستند ۴ دسامبر به‌تنهایی وضعیت زنده نیست. تا آن زمان هیچ Cron تغییر نکند.
4. انتشار فقط از `workflow_dispatch` رسمی روی `develop` و پس از تمام گیت‌های exact-SHA؛ این به‌روزرسانی مجوز Dispatch نیست.
5. Sprint 0 تا تکمیل E2E، package identity، runtime checks و behavioral QC پذیرفته نمی‌شود.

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

# Sprint 0 status supersession — 2026-12-30 20:26 UTC

## Completed since prior snapshot
- #458 Payment Link Fake Callback: CLOSED / COMPLETED. PR #463 merged at `796c17a2bdceb102233e1a525c103122f7027065`.
- Exact post-merge Develop: Backend Quality #52832109153 PASS (28/28); Local Browser E2E #52832109099 PASS in Chromium and Firefox; Staging Admin SPA Auth #52832109122 PASS.
- Both browsers passed fake callback settlement, amount_changed rejection, public/Admin state parity and replay exactly-once. Full browser profile also passed POS reorder, customer dossier, receipt lost-response retry, checkout idempotency, OTP/profile and Admin session.
- #458 privacy evidence: zero opaque Payment Link token path occurrences in sanitized logs.
- QC PAY-05 Local CI-only matrix merged via PR #464 at `6552bbf0b336438567f6886a21545e6c3957fb1f`; Backend Quality #52832843947 PASS.
- #192 remains OPEN: Payment Link gap is closed, but other critical workflow coverage remains incomplete.
- #33 remains OPEN; no release dispatch or Staging deployment was performed.

## Next sequence — preserve existing dependency gates
1. #378 version-aligned Reorder acceptance (implementation already in Develop; Staging remains stale; do not weaken fail-closed behavior).
2. #382 backend idempotency / Staging acceptance.
3. #270 final reconciliation/acceptance (verify its current GitHub state before action; do not rely on historical snapshots).
4. #192 remaining critical workflow coverage.
5. #33 formal Staging release/QC gate.

#357/#378 remain one Reorder workstream; consult their current Issues and linked PRs before changing implementation. No Production operation; Production remains FROZEN / NO TOUCH.

---

## Superseding Sprint 0 acceptance snapshot — 2026-12-30 19:43 UTC

- PR #463 code/test baseline: `1a0704d0bcc5c35e281c4fa487118ae113c5253a`.
- Backend Quality #52825347027: PASS (28/28).
- Local Browser E2E #52825346887: PASS در Chromium و Firefox؛ Fake Payment Link callback success، authoritative paid state، Admin/public consistency و replay exactly-once همگی PASS؛ amount_changed نیز PASS.
- Staging Auth harness #52825346866: PASS، اما credentialed Staging job اجرا نشد؛ بنابراین هیچ ادعای Staging business QC یا deployment نداریم.
- GitHub-hosted runner policy enforcement در Browser job PASS.
- Token redaction برای public Payment Link path diagnostics اعمال شده است.
- #458 هنوز باز می‌ماند تا post-merge Develop Backend Quality، Browser E2E و Staging Auth harness روی exact merge SHA تأیید شوند. Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED؛ هیچ Release یا Staging/Production اقدام نشده است.

---

## تکمیل کنترل Privacy برای Browser E2E — 2026-12-30 19:38 UTC

- ممیزی post-merge E2E یک شکاف diagnostics را آشکار کرد: URL path عمومی Payment Link می‌تواند حاوی opaque token باشد و در failure trace ثبت شود.
- PR #463 مسیرهای `/api/v1/payment-links/{token}` و `/pay/{token}` را پیش از ثبت trace/currentPath به `[redacted]` تبدیل می‌کند. این کنترل باید با اجرای exact-head E2E تأیید شود.
- هیچ token، cookie، session، OTP، Authorization header یا PII نباید در log/artifact ثبت شود. Sprint 0 تا PASS کامل CI و QC موردنیاز همچنان NOT ACCEPTED است.

---

## Superseding execution snapshot — 2026-12-30 19:30 UTC

- Develop HEAD: `96263c123b320db8bb1082e016fdc7200d93a6b5`; PR #460 merged.
- #458 remains OPEN. Post-merge Backend Quality #52822789962 PASS; Staging Auth harness #52822790035 PASS (no credentialed Staging business QC); Local Browser E2E #52822789981 FAIL in Chromium.
- The Browser failure is an assertion mismatch: start-payment returned 201 and the browser trace shows GET /api/v1/payments/fake/callback → 302, but the harness incorrectly required `data.next_action.redirect_url` in the start JSON. Final public/Admin paid-state and replay assertions therefore did not run and remain NOT VERIFIED.
- Follow-up test-only fix is on `fix/458-postmerge-e2e-redirect-observation-2026-12-30`, commit `46075ed3e7592f2537e3e5691c8511bb9848705b`; exact-head PR CI and post-merge CI are pending.
- #192 and Sprint 0 remain OPEN / IN PROGRESS / NOT ACCEPTED. #461 is a duplicate PR path; retain its reference and do not merge it.
- No Staging deploy/mutation, real payment/SMS, migration, Cron or Production action. Production remains FROZEN / NO TOUCH.

---



---

## Superseding execution snapshot — 2026-12-30 12:20 UTC

- Develop HEAD: `c1e878c13a89512067738184c85042bf67ca5dce`; post-merge Backend Quality run #52746069889 PASS (22/22).
- #269, #367, #374 و #381 بسته شده‌اند؛ برای هرکدام شواهد CI و browser acceptance در سند Regression ثبت شده است.
- #270: PR #420 ادغام و exact-head/post-merge CI هر دو سبز؛ legacy POS-online بدون Payment ledger به bucket مستقل Unknown منتقل شد. Issue تا Staging acceptance و reconciliation کامل باز است.
- #378: PR #418 و follow-up #422 ادغام و CI سبز؛ Reorder گزینه‌های فعلی را اعتبارسنجی می‌کند و MenuItem را با ID از API جاری hydrate می‌کند. Trusted E2E در برابر Backend قدیمی Staging هنوز fail-closed می‌شود؛ بررسی read-only نشان داد `deploy/staging` در `createPosOrder()` گزینه‌ها را خالی ذخیره می‌کند و migration fulfillment جدید را ندارد. این version gate است، نه مجوز تضعیف تست.
- #382 دوباره باز شد: frontend attempt key پایدار است، اما Backend هنوز same key + different payload را reject نمی‌کند. PR #424 تست‌های regression را به‌صورت test-first اضافه کرده و منتظر CI است؛ بعد از اثبات Red، fingerprint canonical در DB/Service پیاده می‌شود.
- #192 همچنان پوشش Browser E2E برای invoice/customer/catalog، customer auth/account، guest cart، checkout exactly-once، payment-link sandbox و SMS mock را کم دارد.
- #33 هنوز release gate نهایی است؛ Staging workflow دستی است و هیچ dispatch/deploy انجام نشده. Production و `deploy/production` همچنان FROZEN / NO TOUCH.
- ترتیب فعال: #378 version gate → #382 backend idempotency → #270 final reconciliation/acceptance → #192 coverage → #33 Staging release/QC؛ سپس Sprint 1 طبق dependency graph.
- از اعلام درصد پیشرفت جدید بدون ممیزی وزنی کل Issueها خودداری شود؛ درصدهای تاریخی در Snapshotهای قبلی فقط سابقه‌اند و وضعیت جاری را تعیین نمی‌کنند.

# برنامه اجرایی و Sprint Plan بازطراحی پنل مدیریت و هسته مالی Otragh

- تاریخ مبنا: 2026-12-29
- وضعیت: ACTIVE — برنامه‌ریزی و Sprint 0 در جریان؛ هیچ Sprint محصولی هنوز با شواهد Staging بسته نشده است.
- Parent: [Issue #352](https://github.com/telar-lab/otragh/issues/352)
- معماری مرجع مالی: [Issue #364](https://github.com/telar-lab/otragh/issues/364)
- شاخه یکپارچه‌سازی: develop
- PR فعال Sprint 0: [#353](https://github.com/telar-lab/otragh/pull/353)
- سند ممیزی: [ADMIN_PANEL_AUDIT_2026-12-29_FA.md](../audits/ADMIN_PANEL_AUDIT_2026-12-29_FA.md)

> این Sprintها بر اساس وابستگی و گیت تحویل تعریف شده‌اند، نه تاریخ تقویمی ثابت. تا زمانی که ظرفیت واقعی تیم و برآورد کدپسند هر تسک روشن نشده، تاریخ تحویل قطعی ساخته نمی‌شود. مطابق Delivery Law، تسک‌های وابسته موازی اجرا نمی‌شوند و در هر مقطع یک مسیر اجرایی اصلی فعال می‌ماند.

## 1. هدف و معیار موفقیت

تبدیل پنل Otragh از مجموعه‌ای از ابزارهای فروش/مدیریت به یک محیط عملیاتی و مالی قابل اعتماد برای مالک، مدیر، صندوق‌دار و حسابدار؛ با زبان ساده برای کاربران غیرمتخصص و جزئیات حسابرسی‌پذیر برای کاربران حرفه‌ای.

معیارهای موفقیت:
1. عملیات روزانه با لمس، اسکرول، جست‌وجو، فیلتر و صفحه‌بندی قابل پیش‌بینی در موبایل، تبلت و دسکتاپ انجام شود.
2. هیچ مبلغ «فاکتور صادرشده»، «دریافت‌شده»، «بدهی»، «اعتبار»، «Refund» یا «سود» با مفهوم دیگری اشتباه نشود.
3. تمام اصلاحات مالی با سند مستقل، Audit، actor، زمان، دلیل و linkage انجام شوند؛ Payment/Receipt تاریخی بازنویسی یا حذف نشود.
4. صندوق بر مبنای Tender و رویداد وصول واقعی تطبیق داده شود، نه روش پرداخت انتخاب‌شده هنگام ثبت سفارش.
5. پرونده مشتری یک نمای 360 درجه و صورت‌حساب قابل فهم داشته باشد.
6. بازاریابی و پیامک با رضایت مستند، تفکیک خط/Provider، قالب، کمپین، تاریخچه و لغو عضویت ایمن شود.
7. همه عملیات حساس در Backend مجوزدهی شوند و دسترسی UI به‌تنهایی مرز امنیتی نباشد.
8. تمام تغییرات با تست، CI دقیق SHA، مستندات، Staging Runtime QC و مسیر بازگشت تحویل شوند.

## 2. اصول ثابت اجرا

- GitHub Issues/PR/CI مرجع کد و وضعیت تسک؛ Repository docs مرجع دانش فنی؛ Notion Execution Control Log مرجع هماهنگی و تحویل بین Agentهاست.
- هر Bug: تست بازتولیدکننده Red → اصلاح → Green؛ تست حذف، Skip یا ضعیف نمی‌شود.
- تسک بزرگ به Issueهای کوچک‌تر با AC، تست، وابستگی، ریسک و Rollback شکسته می‌شود.
- Issue تا PASS شدن CI دقیق SHA و Staging QC باز می‌ماند.
- هیچ SMS واقعی/انبوه، پرداخت/Refund واقعی، mutation دیتابیس Production، Migration دستی، تغییر Secret یا تغییر Cron خارج از Runbook انجام نمی‌شود.
- Legacy Unknown از بدهی/وصول قطعی جدا می‌ماند تا تطبیق مستند شود.
- هیچ نقش/مالک اجرایی بدون تأیید تیم به شخصی نسبت داده نمی‌شود؛ در این سند فقط حوزه تخصصی کار مشخص شده است.
- محصول فعلی Otragh در این مرحله بازطراحی کامل به Multi-tenant نیست؛ مدل عملیاتی و Single-tenant-per-deployment تا ADR مستقل حفظ می‌شود.

## 3. Sprintها و ترتیب اجرا

### Sprint 0 — Stabilization و رفع رگرسیون‌های فوری پنل
**هدف:** بازگرداندن رفتارهای روزانه‌ای که پس از Release اخیر خراب شده‌اند و تثبیت ورودی توسعه مالی.

| ترتیب | Issue/PR | کار | وابستگی | خروجی قابل پذیرش |
|---|---|---|---|---|
| 0.1 | PR #353 | اسکرول دو محوره، صفحه‌بندی، لینک تکراری، تبدیل واحد دریافت، تاریخ Dashboard، نام‌گذاری اولیه کمپین، رضایت پیامک | فعال | Frontend/Backend CI سبز و تست رفتاری |
| 0.2 | #357، #378 | ثبت مجدد فاکتور و حفظ options/fulfillment | #353 | Draft مستقل؛ بدون انتقال Payment/Receipt؛ گزینه/تحویل معتبر یا توقف صریح با هشدار |
| 0.3 | #269 | Workspaceهای مستقل و بازیابی تب‌ها/Draftها بعد از Refresh | #353، #357 | دو/سه POS مستقل، persistence و isolation در E2E |
| 0.4 | #270 | دفتر دریافت و تطبیق فاکتورهای قدیمی | #353 و مدل‌های مالی موجود | سناریوهای داده مصنوعی، حفظ Unknown و عدم double count |
| 0.5 | #192، #33 | E2E مسیرهای حیاتی و ماتریس QC | 0.1 تا 0.4 | شواهد Browser/Runtime و Release Gate |

**خروج Sprint:** تمام باگ‌های گزارش‌شده در این بسته روی Staging با سناریوی واقعی کاربر و داده مصنوعی PASS شوند. فقط سبز بودن CI کافی نیست.

### Sprint 1 — Financial Integrity Foundation
**هدف:** تثبیت معنای اسناد و رویدادهای مالی قبل از گسترش گزارش‌ها.

| ترتیب | Issue | کار | وابستگی | خروجی قابل پذیرش |
|---|---|---|---|---|
| 1.1 | #364 | ADR دامنه مالی: Invoice/Order، Payment، Receipt، Allocation، Adjustment، Credit/Debit Note، Refund، Cash Movement و Ledger | Sprint 0 | invariants، lifecycle، API/DB plan، migration/rollback و KPI dictionary |
| 1.2 | #372 | Permission matrix و RBAC حداقل لازم برای عملیات مالی حساس | #364 | Backend default-deny، تست endpointها و UI permission manifest |
| 1.3 | #360 | ویرایش تمام فاکتورها و Adjustment Ledger | #364، #372 | metadata correction برای همه وضعیت‌ها؛ اصلاح مالی با سند immutable |
| 1.4 | #376 | Refund مستقل از Void و Customer Credit | #364، #372 | full/partial refund، idempotency، tender/provider، audit و linkage |
| 1.5 | #363 | تطبیق دریافت، تخصیص، مانده، اعتبار و وضعیت تسویه؛ idempotency race-safe و customer-scoped | #364، #360، #376 | reconciliation قابل تکرار، unique key، replay امن و جلوگیری از double count/cross-customer replay |
| 1.6 | #367 | گزارش روش واقعی دریافت بر اساس Payment/Receipt event | #363 | تفکیک cash/POS/online/manual receipt و تاریخ وصول |
| 1.7 | #373، #362 | Shift/Z-Report و KPIهای فروش/وصول/Refund | #367، #376 | expected cash از tender واقعی، variance و drill-down |
| 1.8 | #368 | صورت‌حساب مشتری: Activity، Outstanding/Open Items، Balance Forward | #360، #363، #376 | مانده اول دوره، گردش، بدهی باز و اعتبار تخصیص‌نیافته |

**خروج Sprint:** سناریوهای unpaid، partial، paid، voided، credit، full/partial refund، receipt reversal، پرداخت فاکتور قدیمی و چند Tender با PHPUnit و MySQL/InnoDB اثبات شوند. هیچ سند تاریخی بازنویسی نشود.

### Sprint 2 — Customer 360 و Marketing Operations
**هدف:** تبدیل مشتری و بازاریابی به جریان‌های یکپارچه و قابل فهم.

| Issue | کار | وابستگی | خروجی |
|---|---|---|---|
| #366 | پرونده 360 درجه مشتری و Timeline | #363، #368 | هویت، تماس، آدرس، notes، خرید، فاکتور، دریافت، بدهی، اعتبار، وفاداری و رضایت |
| #374 | فهرست مشتریان، فیلترهای مالی، آخرین خرید و churn/RFM | #366، #368 | ستون‌های کاربردی، sort/filter سمت سرور و حذف O(N×M) |
| #358 | معماری اطلاعات «بازاریابی و کمپین‌ها» | Sprint 0 | Campaign، Template Library، Coupon/Offer و Delivery History مستقل |
| #359 | Consent event history و opt-out suppression | #358 و کار پایه PR #353 | رضایت versioned، withdraw، preview/dispatch gate و fake-provider tests |

**خروج Sprint:** هیچ مشتری بدون رضایت مستند وارد ارسال نشود؛ Preview با صف واقعی یکسان باشد؛ کمپین می‌تواند بدون کوپن یا با کوپن باشد؛ قالب و نام کمپین مستقل بمانند. SMS واقعی نیازمند مجوز جداگانه است.

### Sprint 3 — Accounting Operations، Inventory و Costing
**هدف:** ایجاد داده عملیاتی قابل اتکا برای حسابداری و سودآوری.

| Issue | کار | وابستگی | خروجی |
|---|---|---|---|
| #370 | دفترکل، درآمد/هزینه، پرداختنی/دریافتنی، بانک/صندوق، دوره مالی و اسناد حسابداری | #364، #372، Sprint 1 | double-entry posting design، reconciliation و audit trail |
| #369 | خرید، تأمین‌کننده، مواد اولیه، Recipe، مصرف، ضایعات و COGS | #364، #370 | خرید و موجودی قابل ردیابی؛ هزینه واقعی از تخمین جدا |

**خروج Sprint:** هیچ سودی از روی فروش ناخالص یا قیمت خرید ناقص محاسبه نشود؛ ثبت‌های دوطرفه تراز باشند؛ تغییرات موجودی و بهای تمام‌شده از اسناد منبع قابل ردیابی باشند.

### Sprint 4 — Business Platform Readiness
**هدف:** آماده‌سازی Core برای انواع کسب‌وکار بدون شکستن محصول فعلی.

- Issue #371: مرزبندی Business/Branch/Location/Channel/Inventory و Strategy استقرار.
- وابستگی: ADRهای #364، RBAC #372، حسابداری/موجودی Sprint 3.
- خروجی: قرارداد tenant/branch و تست isolation؛ مهاجرت Otragh به‌عنوان اولین vertical فقط با rollout و rollback مستند.
- Multi-tenant اشتراکی یا بازنویسی معماری تا وقتی نیاز و اقتصاد آن اثبات نشده، اجرا نمی‌شود.

### Sprint 5 — Admin UX Completion و Release Acceptance
**هدف:** تکمیل ممیزی همه بخش‌ها و پذیرش محصول.

- Parent #352: بستن تمام حوزه‌های ممیزی و حذف موارد تکراری/جای اشتباه قابلیت‌ها.
- #192 و #33: E2E و Release QC.
- ممیزی Browser واقعی موبایل/تبلت/دسکتاپ، RTL، Keyboard، touch, accessibility، loading/empty/error، performance و permission visibility.
- تأیید نقش‌های مالک، مدیر، حسابدار، صندوق‌دار، پشتیبانی مشتری، انبار/خرید، بازاریابی و Viewer.
- خروجی: ماتریس نهایی صفحه/قابلیت/نقش/داده/منبع KPI و Release report با شواهد Runtime.

## 4. Dependency Map

Sprint 0 PR #353 → #357/#378 / #269 / #270 → #364 Finance Domain ADR → #372 RBAC → #360 Adjustments و #376 Refunds → #363 Reconciliation → #367 Tender reporting → #373/#362 Shift & Reports و #368 Customer Statements → #366 Customer 360 → #374 Customer list/RFM.

مسیر بازاریابی مستقل اما مرتبط است: #358 Marketing IA → #359 Consent & campaign safety.

مسیر توسعه کسب‌وکار: #364 + #372 → #370 Accounting → #369 Inventory/COGS؛ سپس #371 Business platform.

تمام Workstreamها در نهایت به #352 Final audit و #192/#33 E2E/Staging acceptance متصل می‌شوند.

## 5. وضعیت پیشرفت مبنا — 2026-12-29

### شاخص‌های برنامه
- Sprint Plan و dependency mapping: **Prepared**.
- ممیزی پنل: **PRELIMINARY / IN PROGRESS**؛ ممیزی Browser کامل هنوز انجام نشده.
- Sprint 0: **IN PROGRESS**؛ PR #353 باز و Draft است.
- Sprint 1 تا 5: **PLANNED / NOT STARTED**؛ Issueهای تخصصی باز هستند.
- Sprintهای پذیرفته‌شده روی Staging: **0**.
- هیچ درصد کلی محصول اعلام نمی‌شود؛ تعداد Issue/PR یا خطوط کد معیار تکمیل محصول نیست.

### وضعیت CI/کد در این Snapshot
- develop: dc40f53ea54c5d75c4840ad88514d894b04bd726
- PR #353 branch در آخرین بررسی: 8edbc057473746e6c814efab2697b804621fb927؛ Run #52588215087 در حال اجرا/صف است. SHA در هر handoff باید Refresh شود.
- Frontend typecheck/unit/build در آخرین اجرای کامل قبلی PASS شده‌اند؛ Backend gate آخرین بار پس از اصلاح Pint/PHPStan وارد PHPUnit شده و به خطاهای fixture/formatting رسید. در آخرین SHA اصلاحات اعمال شده و exact-head run #52588215087 هنوز نتیجه نهایی ندارد. هیچ تستی حذف یا Skip نشده است.
- هیچ Merge به Develop و هیچ Release Staging در این Snapshot انجام نشده است.

### پنج شاخه Canonical
| Branch | Snapshot SHA | قاعده |
|---|---|---|
| develop | dc40f53ea54c5d75c4840ad88514d894b04bd726 | Integration base |
| main | 90f26b6563f44e16d7bb245122b915c308a35213 | Merge ممنوع تا ممیزی Divergence و تأیید مالک |
| deploy/frontend | eaf49a524fa6bbfb6c2e0cd4daf842338d518150 | Artifact branch؛ مسیر مستقل Runtime برای cPanel فعلی فرض نشود |
| deploy/staging | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | Package قدیمی؛ فقط Release pipeline رسمی |
| deploy/production | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | FROZEN / NO TOUCH |

این SHAها Snapshot تاریخی همین سند هستند؛ هر اقدام Release باید پنج HEAD را دوباره از GitHub بخواند.

## 6. Definition of Done برای هر Issue

1. Issue دارای دسته، مسئله، ریشه/فرضیه، scope/non-goals، AC، تست Red/Green، لایه‌های اثر، ریسک و Rollback باشد.
2. تست‌های مثبت، منفی، مرزی، امنیتی، concurrency/idempotency و migration rollback متناسب با ریسک نوشته و اجرا شوند.
3. Frontend: typecheck، unit tests، production build؛ UI flow: Browser E2E.
4. Backend: PHPUnit، Pint، PHPStan و OpenAPI contract در صورت تغییر API.
5. CI روی exact head SHA سبز؛ سپس post-merge CI روی develop سبز.
6. Docs متأثر: Changelog، AI_CONTEXT، ADR، OpenAPI، Runbook و QA report.
7. Issue/PR comment وضعیت فارسی و لینک commit/CI را داشته باشد؛ Issue فقط پس از staging verified بسته شود.
8. Staging: release.json/manifest/source/package SHA، health، داده مصنوعی، سناریوی رفتاری واقعی و QC ثبت شوند.
9. مسیر Rollback و سازگاری داده مستند باشد.
10. Production و deploy/production بدون مجوز مستقل جدید دست‌نخورده بمانند.

## 7. Release Gate تا Staging

مسیر مجاز:
develop → PR CI سبز → merge → post-merge CI سبز → Backend Staging workflow روی ref دقیق develop → Source SHA/Package SHA/manifest → preflight فقط‌خواندنی → تأیید مالک مقید به Package SHA → Staging poller طبق Runbook → Runtime QC → restore دقیق poller و ثبت QC.

محدودیت‌های ثابت:
- cPanel فاقد Terminal/SSH قابل استفاده است؛ از مالک اجرای CLI درخواست نشود.
- فقط Poller ردیف 1 Staging طبق Runbook کنترل می‌شود؛ Scheduler/Queue Staging و تمام Cronهای Production دست‌نخورده می‌مانند.
- ابزار GitHub متصل در این مرحله dispatch دستی workflow را ارائه نمی‌کند؛ اگر این محدودیت باقی بماند، اقدام مشخص GitHub Actions UI از مالک لازم خواهد بود.
- تأیید کلی «انتشار روی Staging» جایگزین approval خصوصی مقید به Package SHA دقیق و Preflight لازم نیست.
- هیچ قدمی برای Production مجاز نیست.

## 8. ریسک‌ها و کنترل‌ها

| ریسک | سطح | کنترل |
|---|---|---|
| دستکاری/دوباره‌شماری Payment و Receipt | بحرانی | immutable event, idempotency, reconciliation |
| Refund بدون برگشت واقعی پول | بحرانی | Refund event مستقل و وضعیت completed |
| Z-report بر اساس payment intent | بحرانی | محاسبه از tender event و shift receipt time |
| Consent ناقص و SMS ناخواسته | بحرانی | default deny, consent history, recheck at dispatch |
| ویرایش فاکتور Paid | بالا | Adjustment/Credit/Debit Note |
| POS tabs و draft mix-up | بالا | instance identity, storage isolation, E2E |
| RBAC فقط در UI | بحرانی | backend authorization و direct API tests |
| Migration/Release شکست‌خورده | بالا | exact-SHA package, preflight, rollback, poller control |
| توسعه بیش از حد پیش از تثبیت Core | متوسط | WIP=1 و dependency gates |

## 9. گزارش مرحله و handoff

در پایان هر Prompt:
- SHA پنج Branch، PR/Issue، CI Run و نتیجه واقعی refresh شود.
- آخرین Sprint/Issue فعال و blocker به‌روزرسانی شود.
- docs/CHANGELOG/AI_CONTEXT و این سند به اندازه تغییرات اصلاح شوند.
- Notion Execution Control & Continuity Log گزارش تاریخ‌دار و گام بعدی واحد دریافت کند.
- Prompt آماده ادامه کار شامل context، فایل‌ها، AC، تست‌ها، non-goals، release gates و expected evidence ثبت شود.



### Addendum — Reorder و Receipt integrity — 2026-12-29
- #353 برای جلوگیری از paid شدن کاذب، Reorder را با Draft جدید deferred/unpaid و بدون انتقال tender قبلی آغاز می‌کند.
- حفظ کامل options و fulfillment در #378 زیرمجموعه #357 است؛ تا وقتی API POS optionها و delivery snapshot را حفظ/اعتبارسنجی نکند، حذف خاموش گزینه یا تبدیل delivery به pickup پذیرفته نیست.
- #363: idempotency key رسید باید داخل transaction بعد از lock مشتری دوباره بررسی شود؛ reuse همان key برای مشتری دیگر رد شود؛ unique-key race باید به replay امن یا conflict کنترل‌شده تبدیل شود.
- #270: payment_method تاریخی، مخصوصاً online بدون Payment ledger، اثبات پرداخت نیست؛ Legacy Unknown از بدهی و وصول قطعی جدا می‌ماند تا reconciliation مستند شود.


---

## Snapshot اجرای Sprint و Regression — 2026-12-30

- پیشرفت تخمینی پیاده‌سازی ۱۲ Issue: **۴۷٫۵٪**؛ پذیرش مبتنی بر شواهد: حدود **۴۰٪**. breakdown و acceptance gates در [گزارش جامع Sprint/Regression](../admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md) ثبت شده است.
- Sprint 0 هنوز در حال اجرا و پذیرفته‌نشده است: #269/#270/#358/#367/#374/#378/#381 باید از کد تا Staging/browser acceptance تکمیل شوند؛ #382 با PR #383 ادغام شده است.
- Sprint 1: #360 adjustment ledger، #376 refund/void ledger، تکمیل #367 و #373 shift/Z-report.
- Sprint 2: #372 RBAC و تکمیل #374 و #358.
- Backend quality exact assessed head: #52617793703، ۲۲/۲۲ PASS. Staging-authenticated Admin SPA E2E در #52617793589 به‌دلیل نبود secrets در PR context اجرا نشده است؛ فقط syntax harness PASS است.
- هیچ Production mutation، real SMS/payment/refund، یا deployment مجاز نیست. Production FROZEN / NO TOUCH.
- هر مأموریت بعدی باید در انتهای متن تسک، Sprint & Regression Snapshot شامل درصد کل و تک‌Issue/PR، SHA دقیق، run IDها، وضعیت PASS/FAIL/SKIPPED، تست‌های اجرا/نشده، ایمنی، blockerها و ترتیب کارهای بعدی را درج کند.


### اصلاح درصد و Regression — 2026-12-30

- پیشرفت کل پیاده‌سازی: **۴۶٫۷٪**؛ پذیرش مبتنی بر شواهد حدود **۴۰٪**. مقدار قبلی ۴۷٫۵٪ superseded است.
- #374: ۵۰٪ پس از اصلاح reset جنسیت نامشخص در مسیر demo و افزودن regression test.
- #378: ۴۵٪؛ یافته جدید نشان می‌دهد API/backend هنوز delivery type، packaging، address و schedule را کامل round-trip نمی‌کنند. Reorder برای metadata نامشخص fail-closed است.
- Exact assessed SHA `55a5a98ed47c758ff57dc488d2c596e69890d978`: quality #52630745161 با ۲۲/۲۲ PASS؛ SPA harness #52630745195 syntax PASS؛ Staging-authenticated E2E SKIPPED.
- گزارش canonical: [SPRINT-REGRESSION-2026-12-30.md](../admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md).


---

## Superseding execution snapshot — 2026-12-30 12:50 UTC

**Develop HEAD:** `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf` (PR #424 merged).  
**PR #424 exact-head Backend Quality:** run #52750169505 — SUCCESS; dedicated MySQL/InnoDB customer receipt concurrency step PASS.  
**Post-merge Develop Backend Quality:** run #52752546813 — SUCCESS; #382 remains open only for applicable mock/Staging acceptance.  
**Production / deploy/production:** FROZEN / NO TOUCH. No Staging release, migration, real payment/refund/SMS, historical backfill or Production write.

### Corrected sprint order and current task state

- **Sprint 0:** #269 CLOSED; #367 CLOSED; #374 CLOSED; #381 CLOSED. #378 implementation is in Develop but Staging acceptance remains pending due the old Staging backend version/option snapshot contract. #270 was closed after its legacy-online classification tranche; do not infer that the full customer finance roadmap is complete. #192 and #33 remain open; no Staging package has been dispatched.
- **#382:** implementation PR #424 merged at `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`; canonical request fingerprint, legacy replay fallback, changed-payload conflict and two-process MySQL concurrency coverage are in Develop. Post-merge CI #52752546813 passed all required steps.
- **Sprint 1 — next ordered work:** #364 → #372 → #360 → #376 → #363 → #367 (already closed; revalidate report semantics after #363) → #373/#362 → #368. Do not start #373 ahead of the event model, RBAC, adjustment/refund and reconciliation dependencies.
- **#364 current work:** proposed ADR-020 created on branch `docs/364-financial-core-domain-adr`. It documents source event boundaries, invariants, refund/void/credit separation, register/branch attribution, KPI dictionary, migration strategy and test matrix. It is a design proposal, not an accepted or implemented ledger. Draft PR and exact-head CI are the next gates.
- **#373:** source audit confirms current ShiftService still totals invoice amounts by payment_method, hard-codes refunds to zero and sets net_sales=gross_sales. Existing comments already document missing register linkage. No duplicate ShiftService patch was started; it remains sequenced after #367/#376.
- **Sprint 2:** #366, #358, #359 remain in dependency order; #374 is closed.
- **Sprint 3:** #370/#369 planned after #364/#372 and Sprint 1.
- **Sprint 4:** #371 after financial core/RBAC/accounting/inventory design.
- **Sprint 5:** #352 final audit, #192 browser coverage and #33 Staging release/QC.

### Exact evidence and non-claims

- PR #424 exact SHA `54eeece400e60ceb925c889599930e5522578bc1`, run #52750169505 SUCCESS.
- Develop merge SHA `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`, run #52752546813 SUCCESS (all required steps passed).
- No current overall completion percentage is asserted; previous percentages are historical and superseded. Per-Issue completion requires source, tests, exact-head CI, post-merge CI and applicable Staging acceptance.
- Authenticated Staging E2E and Staging deployment are not implied by PR-context syntax checks or backend CI.



---

## Superseding execution snapshot — 2026-12-30 12:57 UTC

**Develop HEAD before this documentation follow-up:** `bc04a2ab2b7854f470821b93025ae81e6b4fc7ea` (PR #426 merged).  
**PR #426:** exact head `d7e2ecf14e943f3e0a3ea546cfe93138679d3fe5`; Backend Quality #52754223743 SUCCESS. Merge SHA `bc04a2ab2b7854f470821b93025ae81e6b4fc7ea`.  
**Current follow-up:** PR #428 changes ADR-020 status from Proposed to Accepted design baseline; no runtime behavior or schema changes.  
**RBAC design:** PR #427 / #372, exact head `57a017b8ed79f222d141f6a3ad49d58b50f38253`; Backend Quality #52754379761 still in progress at snapshot time.

### Sprint 1 status and next execution order

- **#364 — architecture baseline:** design phase accepted in ADR-020. This does not claim that a general ledger, Refund, Adjustment, RegisterCashMovement or multi-business schema is implemented.
- **#372 — RBAC design:** ADR-021 is proposed in PR #427. It is gated on accepted ADR-020; after exact-head CI and review, finalize the design and then begin backend authorization implementation as a separate test-first PR.
- **#360 — invoice edits/adjustments:** next runtime implementation after #372 design gate. Existing source still blocks money edits for paid/partially paid invoices and has no independent adjustment model. Implement only after #364/#372 contracts are accepted; preserve original posted Payment rows and use immutable adjustments.
- **#376 — Refund/Void/Credit separation:** follow #360; separate void, customer credit and actual completed refund. No inference from `refund_method`.
- **#363 — partial payment/reversal semantics:** revalidate against the new adjustment/refund source-event model; do not duplicate or patch read models ahead of upstream event contracts.
- **#367 — reporting:** previously closed; reopen only for a proven regression after upstream changes. Reconcile collection/tender and legacy buckets.
- **#373/#362 — Shift/Z-report and accounting reports:** remain blocked until actual collection/refund/cash-movement events and register attribution exist. Do not derive expected cash from invoice payment intent.
- **#368 — Customer Statement:** after adjustment/refund and collection event contracts, build one chronological, reconcilable customer ledger view.
- **#192/#33:** Sprint 0 browser coverage and Staging release/QC remain separate outstanding gates; no package dispatch or behavioral acceptance is claimed.

### Release and safety

- Current `deploy/staging` package manifest identifies source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2`, build run `52346956274`; branch/package commit observed `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`. Develop is 55 commits ahead of that source at `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`; Staging is stale and does not contain current reorder/finance fixes.
- No workflow_dispatch, package approval, deployment, migration, poller/Cron modification or live behavioral QC occurred. Release remains blocked on exact candidate CI, read-only preflight and owner approval bound to the exact package SHA.
- No real payment/refund, SMS/campaign send, historical backfill or Production mutation. Production and `deploy/production` remain FROZEN / NO TOUCH.


---

## Superseding execution snapshot — 2026-12-30 13:06 UTC

**Develop HEAD:** `e6e3ea24218c0327a2d764c375ed10fbb351da05`.  
**PR #427 / #372:** merged at `e6e3ea24218c0327a2d764c375ed10fbb351da05`; exact-head Backend Quality #52755654216 SUCCESS on `57674b0f50a545d5a5ae4bb30e644b217867252c`. ADR-021 is the accepted RBAC design baseline, not runtime authorization. Issue #372 remains open for implementation.
**PR #430 / #192:** current head `63a41cda84422520235d5bbf7316a082f78a51bb`; Local Admin SPA E2E #52755864037 IN_PROGRESS, Backend Quality #52755863994 IN_PROGRESS, Staging harness #52755863974 SUCCESS, runner policy #52755864172 SUCCESS. Earlier local E2E head `a738b3b3...` failed because the test identifier did not trigger Admin mode; this was corrected in subsequent commits. Earlier runs on superseded heads were cancelled; only current exact-head results count.
**PR #431 / #428:** finance UX validation protocol, exact head `cfbd65971a7b89fda5b3ceea0d117504f2bc91cb`; Backend Quality #52755799325 IN_PROGRESS. The document explicitly records that no human participant research has been conducted; participant validation remains open.

### Current sprint order

1. **Sprint 0.5 — #192:** complete isolated local Admin SPA E2E foundation and then expand critical workflows (checkout/order lifecycle, receipt, refund/void, payment-link, consent/SMS with fake drivers). Keep issue open until the required workflow coverage is present and green.
2. **Sprint 1 — #372:** accepted RBAC design is merged; implement canonical permission registry, membership/role/permission schema, audited grants, service-level default-deny enforcement, route map and direct API allow/deny tests. No UI-only authorization.
3. **#360:** adjustment-backed invoice edits after the RBAC foundation; immutable original invoice/payment and before/after adjustment snapshots.
4. **#376 → #363 → #367 revalidation → #373/#362 → #368:** preserve event dependencies and test in sequence.
5. **#428:** task-based finance UX validation protocol is ready for human participant sessions; no participant findings are claimed. Keep UI acceptance dependent on actual role-based walkthrough evidence.

### Release and safety

- Staging remains on source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274, package branch commit `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`; Develop is far ahead. No Staging dispatch, package approval, deployment, migration, poller/Cron modification or behavioral QC occurred.
- Production and `deploy/production` remain FROZEN / NO TOUCH. No real payment/refund, SMS/campaign send, historical backfill or Production mutation.


## Correction — Finance UX protocol merge and latest local E2E checkpoint — 2026-12-30 13:09 UTC

- PR #431 / Issue #428 protocol merged at `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`; exact-head Backend Quality #52755799325 SUCCESS. This is a research protocol only. No human sessions/findings exist; #428 remains open for participant walkthroughs.
- PR #430 / #192 latest observed head `5f8a490e81b3cb50ad905d3784101d4800f28059`: Local Admin SPA E2E #52756541129 IN_PROGRESS; Backend Quality #52756541208 IN_PROGRESS; Staging harness #52756541157 SUCCESS; runner policy #52756541149 SUCCESS. A prior local run on #52755864037 failed with HTTP 500 from Admin login; the next workflow revisions added local API exception/diagnostic output. The current head's local E2E result is not yet known.
- PR #433 / #372 permission catalog tranche latest head `a13dc74c87ba18a946090bbb8bb051ac46e61a32`; Backend Quality #52756672581 IN_PROGRESS. It adds typed permission/role enums, default role matrix, explicit Owner-only list and unit tests. Do not merge until the exact latest head passes.
- PR #432 docs handoff exact head `64b6782e0ffd52b9e70e367c003bd4dede536336`; Backend Quality #52756240059 SUCCESS. This correction is included in a follow-up commit so the canonical docs reflect the #431 merge and current #430/#433 state.


---

## Superseding execution snapshot — 2026-12-30 16:42 Asia/Tehran

**Develop HEAD:** `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`. No new implementation PR has merged since this baseline.

### Sprint position and active work

- **Sprint 0.5 / #192 — Browser E2E foundation:** PR #430 remains open/Draft at `a843f314dd94de708b24daf5805dd3d3de4f8e26`. Local isolated Admin SPA E2E run #52757102387 is still installing Playwright; Backend Quality #52757102411 is still in progress. Credential-free Staging auth harness #52757102393 and hosted-runner policy #52757102377 passed. The browser test itself has not completed; no coverage-completion claim.
- **Sprint 1 / #372 — RBAC runtime foundation:** ADR-021 design is accepted via merged PR #427; runtime implementation is now in PR #433 (Draft). The current exact head is `26f70207d3e5966e335e0557bd01b041952b776e`; Backend Quality #52757571836 is in progress. This tranche adds typed permissions/roles, explicit membership and role-permission persistence, default role matrix, and no automatic Owner assignment.
- **Security regression found during review:** `BusinessMembership::hasPermission()` did not reject a non-null `suspended_at` when status remained `active`, unlike `User::hasBusinessPermission()`. PR #433 now rejects that state and adds feature tests asserting both resolution paths agree. Exact-head CI is pending; this is not yet accepted or merged.
- PR #432 is the documentation handoff carrying this snapshot. Its CI must be refreshed on the final docs head.

### Canonical dependency order (unchanged)

1. Finish #192 local Browser E2E foundation and expand required critical workflows; keep #192 open until its acceptance matrix is covered.
2. Finish #372 RBAC implementation and route/service enforcement with direct API allow/deny and scope tests.
3. #360 adjustment-backed invoice edits.
4. #376 refund/void/customer-credit separation.
5. #363 partial-payment, reversal and reconciliation semantics.
6. #367 tender-report regression revalidation.
7. #373/#362 register, Z-report and accounting-report event correctness.
8. #368 customer statement.
9. Sprint 2: #366 → #374 and #358 → #359, with consent and customer-data boundaries.
10. Sprint 3: #370 → #369; Sprint 4: #371; Sprint 5: #352, #192 and #33 final acceptance.

No dependent financial implementation is started ahead of its accepted event/authorization contract. Do not close an issue solely because a PR merged or CI passed; applicable Staging/runtime evidence is still required.

### Release boundary

- Current `deploy/staging/public/release.json` still identifies source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2`, build run `52346956274`; it is stale relative to Develop.
- No Staging workflow dispatch, package publication, poller operation, migration or behavioral QC occurred in this checkpoint.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment/refund, SMS/campaign send or historical backfill.


---

## اصلاح وضعیت Sprint — 2026-12-30 13:20 UTC

این Snapshot جایگزین وضعیت اجرایی قبلی است؛ ترتیب وابستگی‌ها تغییر نکرده است.

### Sprint 0 — Stabilization, POS safety and release readiness
**Status: IN PROGRESS / NOT ACCEPTED.**

- **#357 (P0 / OPEN):** PR #484 merged at `42effe585765f8fae705c7009cb7c8393769f1ba`; fail-closed Reorder and current delivery-fee behavior PASS. PR #487 addresses archived-customer rejection after a red test proved HTTP 201 instead of expected 422. Exact-head Backend/Browser CI pending; remaining after it: deleted item/option and version/race coverage.
- **#378 (P0 / OPEN):** Local Reorder positive and unavailable-option negative scenarios PASS in Chromium/Firefox. Staging fulfillment/business acceptance remains blocked on official version-aligned package and deterministic synthetic QC.
- **#382 (P0 / OPEN):** local lost-response retry and MySQL/InnoDB concurrency PASS; same key/same payload produces exactly one Receipt and active Allocation. Staging mock-data acceptance pending.
- **#269 (P1 / OPEN):** multi-POS tabs, independent draft restore, tab close cleanup and no-404 switching have E2E evidence. Successful submit already clears only active instance in code; source contract added. 12-tab cap, 7-day TTL, malformed/expired fallback and storage exception handling exist. PR #488 adds confirmation before deleting non-empty drafts on close/close-other and E2E cancel/accept coverage; exact-head CI pending. Broader repeated non-POS sections and Staging QC remain.
- **#192 (P0 / OPEN):** PR #485 merged; exact-head Backend/Browser/Staging harness all PASS and post-merge Develop Backend #52943607391, Browser #52943607469 and Staging Auth #52943607421 PASS. Continue uncovered workflow breadth and Staging behavioral acceptance.
- **#33 (P0 / OPEN/BLOCKED):** no official Staging package dispatch/deployment or business QC. Requires fresh owner Cron screenshot, official workflow/artifact path, explicit exact-SHA approval and deterministic synthetic Staging QC.
- **Closed child issues:** #474 POS UI and #478 npm security; PR #481 merged, ws@8.23.4 confirmed. These do not close Sprint 0.

### Sprint 1 — RBAC and finance integrity foundations
- **#364 CLOSED:** ADR-020 architecture approval only; not complete ledger/runtime accounting.
- **#372 OPEN:** continue backend route-level permission enforcement, scoped DTO/projections, business/branch/register context, separation-of-duties, immutable audit, legacy Admin mapping and UI permission manifest alignment. Default-deny.
- **#352 OPEN:** parent Admin/Finance audit; maintain child issues and evidence.
- **Financial implementation sequence:** #360 adjustment ledger → #376 refund/void separation → #363 partial/reversal/credit → #367 tender reporting revalidation → #373/#362 shift and Z-report → #368 customer statement.

### Sprint 2 — Customer intelligence and marketing operations
- #366 customer 360 metrics/data visibility; #374 customer directory/cohort/unknown gender; #358 campaign/template UX; #359 consent/unsubscribe/marketing safeguards.

### Sprint 3 — Accounting operations, inventory and costing
- #370 business ledger, expenses, cashbox and receivables/payables; #369 purchasing, suppliers, recipes and real cost-of-goods.

### Sprint 4 — Business platform readiness
- #371 modular multi-business architecture, tenant isolation, branch/register scope and operational scalability.

### Sprint 5 — Admin UX completion and final acceptance
- #352 comprehensive audit closure, cross-module regression, accessibility/responsive/RTL/performance review, full documentation and release acceptance.
- #192/#33 remain cross-cutting gates; no Sprint 0 acceptance until all required child and environment gates pass.

### اجرای موازی مجاز
تا وقتی CI/Browser runs در جریان‌اند، مستندسازی، code review، بررسی وابستگی‌ها و طراحی فاز بعد ادامه می‌یابد. هیچ PR تا عبور exact-head CI و مرور امنیتی لازم merge نمی‌شود. تست‌ها ضعیف یا skip نمی‌شوند. Staging/Production و عملیات مالی واقعی خارج از این مرحله باقی می‌مانند.

### اصلاح Sprint 0.2 — کشف رگرسیون Reorder در E2E (2026-12-30 13:22 UTC)

- Local Browser E2E در PR #430 (run #52758029598) نشان داد source order از API به‌درستی delivery/packaging/address/options را دارد، اما در اولین navigation بعد از reload به POS، hydration اولیه draft خالی را روی state جدید Reorder اعمال می‌کند.
- PR #436 اصلاح race را در handleAdminReorder اضافه کرده است؛ head `ec42a3974d8cdae91664e267b77ed08f527aa9d9`; Backend Quality #52758751968 در حال اجرا.
- شرط پذیرش #378: exact-head quality موفق، merge، سپس اجرای مجدد local Chromium/Firefox روی Develop جدید و PASS سناریوی Reorder. شکست فعلی به‌عنوان رگرسیون واقعی کد ثبت شده، نه Staging version gate.
- #192 نیز هنوز کامل نیست؛ PR #430 فقط foundation است و سناریوهای Invoice/Customer/Catalog/Checkout/Payment Link/SMS در فازهای بعدی باقی‌اند.


### RBAC quality-gate correction — 2026-12-30 13:24 UTC

- PR #433 Backend Quality on head `134ee154a3c63759825fddb6e81f1f713157ba6d` passed the 482-test / 3,198-assertion backend suite but failed the MySQL idempotency gate because MySQL limits identifier names to 64 characters and the generated pivot unique index name exceeded that limit.
- Fixed in migration with explicit short index name `bm_role_unique`, commit `5818f92003427cf7b887f16e5c74948807a35ded`. Exact-head run #52758943987 is in progress.
- #372 stays OPEN; no merge until full exact-head MySQL/InnoDB and remaining quality gates pass.


### وضعیت دقیق اجرای PRها — 2026-12-30 13:25 UTC

- #372 / PR #433: head `f0225aa7c8727ce645ef11dfc816c74134dafb36`, exact-head run #52759128722 در حال اجرا؛ index fix در migration حاضر است.
- #378 / PR #436: head `11741684a097cc7f1623982c1c50875fb105c2e3`, run #52758900340 در حال اجرا؛ regression ordering test به مجموعه تست افزوده شده است.
- #192 / PR #430: head `18820028916fb1da770067e5686cf9048cbe3969`, Local Browser E2E #52759080660 و Backend Quality #52759080595 در حال اجرا.
- PR #432 مستندات head `814adeb0fe6b5d9a630263d928d70764f7c434bd`, run #52759093691 در حال اجرا.
- هیچ‌یک از این اجراها هنوز نتیجه نهایی ندارند؛ هیچ Issue/ Sprint به‌خاطر صرفاً شروع workflow بسته نمی‌شود.


### Reconciliation of completed and remaining work — 2026-12-30 13:27 UTC

- #270 is now **CLOSED / completed** in GitHub after PR #420; older snapshots that still list it as open are historical.
- #382 remains **OPEN** after PR #424 merged; exact-head and post-merge Backend Quality passed. Remaining scope is end-to-end retry acceptance with mock/Staging evidence, not duplicate code implementation.
- #378 remains OPEN because the newly discovered first-POS hydration race is being fixed in PR #436 (current head `ccf02e5c0e1d059d480526bbd57b800dfe2fb4d1`; run #52759346843 running).
- #372 PR #433 current head `f92733c922c027db9c207e3e57c3c9f7f17d7f22`; run #52759461170 running after MySQL index and Pint corrections.
- #192 PR #430 current head `18820028916fb1da770067e5686cf9048cbe3969`; local E2E #52759080660 and backend quality #52759080595 running. Full suite scope remains wider than this foundation PR.
- #33 is still a separate release gate; no Staging dispatch/deploy has occurred.


### ادغام‌های تأییدشده و گیت‌های باقی‌مانده — 2026-12-30 13:36 UTC

- PR #436 (#378) ادغام شد: `fd49e3b3b4b0e1d318aae6a394449c223b2b4cb6`; exact-head quality #52759346843 PASS.
- PR #433 (#372) ادغام شد: `64586dff238a6d85a1fbaf483e89d86282f66a00`; exact-head quality #52759857831 PASS. فقط Phase 1 RBAC registry/schema/matrix/membership resolution است؛ scoped DTO/read permissions، separation-of-duties، membership audit/assignment و route enforcement همچنان در #372 بازند.
- PR #437 (#269/#192 navigation) ادغام شد: `952f94541d044543b8c54fad35abf727e648d259`; exact-head quality #52760094575 PASS. Post-merge Develop run #52760753228 در حال اجرا.
- PR #430 (#192) head `553caf0c2a2f272792337418b116d2bd401716ec`; Local E2E #52760949454 و Backend Quality #52760949436 در حال اجرا. این شاخه باید Chromium/Firefox را روی کد ادغام‌شده ثابت کند.
- #270 CLOSED؛ #382 OPEN برای Staging/mock retry acceptance؛ #378 OPEN تا عبور Reorder E2E و version-aligned Staging QC؛ #192 OPEN تا تکمیل full critical workflow matrix؛ #33 release/QC OPEN.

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


### وضعیت اجرایی Sprint 1 — 2026-12-30 13:45 UTC

- PR #438 merged: business-scoped permission middleware foundation only; no route enforcement.
- PR #440 / #372 Phase 2B: audited role grant/revoke and explicit Owner bootstrap. Head 4b77bd3e212fd8b2800ad10aa3e72dbd58afee70; CI #52762693408 running. Business-row lock now serializes role changes for last-owner protection. Bootstrap command remains dry-run by default; no real user ID has been supplied and command has not run.
- PR #441 / #372 Phase 2A: narrow customer/order read permissions. Head 68e76caf59981035d966daff19d69f7a1b8f0a9b; CI #52762545525 running. Broad customer/order permissions removed from narrow roles; dedicated redacted projection routes are still only specified, not implemented.
- PR #443 / #192: duplicate Admin login success route reset. Head 63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97; CI #52762624822 running. Root cause confirmed by Firefox trace: successful first POS navigation is overwritten by a second AuthModal login success that replaces route to /admin.
- PR #430 / #192: previous Local E2E #52761040475 passed Chromium Reorder/workspace/scroll/logout and failed Firefox route activation; rerun is blocked on PR #443 merge. Full invoice/customer/catalog/checkout/payment-link/SMS coverage remains outstanding.


### Exact-head refresh — 2026-12-30 13:47 UTC

- #372 Phase 2B PR #440 head `4b77bd3e212fd8b2800ad10aa3e72dbd58afee70`; Backend Quality #52762693408 running.
- #372 Phase 2A PR #441 head `bf8abdd47bd4729cf8dd471637b2de9c1bbd0ae0`; Backend Quality #52762912777 running.
- #192 auth duplicate-success fix PR #443 head `63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97`; Backend Quality #52762624822 running.
- #192 local Browser E2E PR #430 remains at head `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; Chromium pass / Firefox duplicate-login route reset failure. Rerun after #443 merge.
- PR #432 docs head `440f583d730926b7e8c1b60caba72bf5e484e112`; exact-head CI must be refreshed after the current docs update.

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


### وضعیت نهایی بعد از ادغام E2E foundation — 2026-12-30 14:00 UTC

- PR #430 (#192) merged: `a9925b18aab320f1d9712708e16a29c88bd5aac6`. Exact-head Local E2E #52764127695 PASS در Chromium و Firefox؛ Backend Quality #52764127696 PASS. این فقط foundation و سناریوهای workspace/POS/Reorder/session/scroll/logout است؛ full invoice/customer/catalog/checkout/payment-link/SMS coverage باقی است.
- PR #443 (#192) merged: duplicate AuthModal success navigation fixed; exact-head quality #52762624822 PASS.
- PR #436/#437 (#378/#269) merged: hydration and route listener fixes; exact-head quality passed. PR #438/#433/#441 (#372) merged: permission middleware foundation, catalog and scoped-read matrix; no route enforcement for narrow roles yet.
- PR #440 (#372) current head `21bafd91a08b504ee5a5801f5ffd3439ba721a9e`; Backend Quality #52764527242 running. Includes business row lock and MySQL concurrent last-Owner revocation gate. No Owner bootstrap command executed.
- ترتیب ادامه:
  1. Complete PR #440 exact-head full quality and MySQL concurrency; merge on pass.
  2. Implement redacted scoped customer/order projections and route/API enforcement with separation-of-duties and audited role lifecycle under #372.
  3. Extend #192 E2E to invoice/customer/catalog/checkout/payment-link/sandbox callback/idempotency/SMS and warm-profile Firefox release transition.
  4. Run Staging version-aligned QC for #378 and #382 using synthetic fixtures.
  5. Release through #33 protected Staging gate only after all preflight checks pass; Production stays FROZEN / NO TOUCH.
- #270 CLOSED; #269/#378/#382/#372/#192/#33 OPEN for their distinct remaining acceptance criteria.
---

## آخرین Snapshot اجرایی — 2026-12-30 15:31 UTC

- Develop HEAD: f16002cfc132c54b02e93b50e67d9f385e009be2 پس از ادغام PR #448.
- PR #448 exact-head #52779986519 Backend Quality PASS، #52779986488 Local Browser E2E PASS در Chromium/Firefox، #52779986501 Staging Auth harness PASS و #52779986611 runner policy PASS.
- Post-merge Develop: #52780737185 Backend Quality PASS، #52780737070 Local Browser E2E PASS در Chromium/Firefox، #52780737183 Staging Auth harness PASS و #52780737192 runner policy PASS.
- Backend: 508 تست / 3,292 assertions؛ گیت‌های مستقل MySQL/InnoDB برای storage/replay، receipt concurrency، payment reservation، آخرین Owner و session persistence همگی PASS.
- PR #448 سه شکاف را بست: تفکیک profile کامل Local از Staging Auth، انتظار برای پاسخ واقعی POST retry قبل از Assertion، و انتخاب دقیق ردیف Reorder با شماره فاکتور + مشتری + کالا. تست‌های Chromium/Firefox هر دو lost-response retry و exactly-one active receipt/allocation را PASS کردند.
- PR #447 در GitHub زنده هنوز OPEN/DRAFT بود؛ به‌عنوان superseded بسته شد و merge نشد.
- #269 OPEN؛ Local workspace/POS foundation PASS اما submit-success draft cleanup، cap/TTL/warnings، workspace sectionهای غیر-POS و Staging QC باقی است.
- #270 CLOSED؛ #367 CLOSED و پس از #363 نیازمند revalidation؛ #374 CLOSED؛ #381 CLOSED.
- #378 OPEN: Local Reorder در هر دو مرورگر PASS؛ Staging version-aligned acceptance هنوز باقی است.
- #382 OPEN: backend request fingerprint و MySQL concurrency implementation در Develop؛ Browser retry هر دو مرورگر PASS؛ post-merge CI PASS؛ Mock/Staging acceptance باقی است.
- #192 OPEN: Browser foundation PASS؛ customer login، guest-cart merge، checkout exactly-once، payment-link/callback Sandbox، SMS Mock و warm-profile Firefox transition باقی است.
- #372 OPEN: Phase 1/2/2A/3/4A merged؛ write path ownership، scoped projections، route/service enforcement، multi-branch/register scope، SoD و UI business context باقی است. Owner bootstrap اجرا نشده و dry-run remains.
- #364 CLOSED به‌عنوان ADR-020 design baseline؛ این به معنی ledger runtime نیست.
- Progress audit برای همان 12 Workstream canonical: implementation 67.5%، evidence-backed acceptance 55.8% (equal-weight mean؛ تخمین محافظه‌کارانه، نه خطوط کد/PR count و نه کل محصول Otragh). Breakdown: #269 75/65، #270 100/100، #358 70/30، #360 0/0، #367 100/85، #372 70/40، #373 15/0، #374 100/100، #376 0/0، #378 90/75، #381 100/100، #382 90/75.
- پنج شاخه: main 6667cbd6a646752f4693eef88d5e6910615ce863؛ develop f16002cfc132c54b02e93b50e67d9f385e009be2؛ deploy/frontend eaf49a524fa6bbfb6c2e0cd4daf842338d518150؛ deploy/staging و deploy/production 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0. Develop با Staging/Production: 964 ahead / 143 behind؛ diverged. main با develop: 839 ahead / 30 behind؛ diverged. deploy/frontend با develop common ancestor ندارد. هیچ merge/sync مستقیم انجام نشود.
- Staging manifest هنوز source d00fe3924e74dfe21c14129ae89a64cd772fa9f2 / build #52346956274 است. هیچ dispatch، deploy، migration یا behavioral QC انجام نشده. Production و deploy/production FROZEN / NO TOUCH.

### ترتیب ادامه
1. #192 full customer/invoice/catalog/checkout/payment-link/SMS-mock coverage.
2. #372 ownership write propagation، scoped projections، route/service allow/deny، business/branch/register scope، SoD و UI context.
3. سپس #360 → #376 → #363 → #367 revalidation → #373/#362 → #368.
4. Sprint 2 #366 → #374 و #358 → #359؛ Sprint 3 #370 → #369؛ Sprint 4 #371؛ Sprint 5 #352 و final #192/#33.
5. Staging فقط از Gate #33 پس از package SHA/preflight/owner approval/QC؛ Production فقط با دستور صریح جداگانه.


## Snapshot تکمیلی — 2026-12-30 18:28 UTC

### وضعیت زنده و ترتیب اجرایی
- Develop HEAD: `ff90408938f46a44992dd45820f1c5c2587ac46e`.
- Sprint 0 همچنان **IN PROGRESS / NOT ACCEPTED** است؛ Issue #192 کامل نشده و #378/#382 هنوز نیازمند Staging version-aligned acceptance هستند. Gate #33 هنوز اجرا نشده است.
- Sprint 1 فعال است؛ #364 و ADRهای مالی پایه ادغام شده‌اند. #372 در حال اجراست و Phaseهای permission registry، middleware، scoped-read matrix، audited role lifecycle و nullable business ownership برای customer/order تا Develop ادغام شده‌اند. route/projection enforcement، write propagation، branch/register scope، SoD و UI business context باقی‌اند.
- Issue #192: PR #455 checkout exactly-once و PRهای #450/#451/#452 customer OTP/browser profile isolation قبلاً ادغام شده‌اند؛ PR #456 amount-changed backend regression ادغام شده است. PR #457 اکنون روی exact head `f9426f13cd8d7210a72bbeeee042a97d2c1919f9` چهار CI gate را PASS کرده، اما هنوز OPEN و ادغام‌نشده است.
- PR #457 نتیجه قابل پذیرش محلی: Chromium و Firefox هر دو وضعیت amount_changed، پنهان‌بودن CTA، HTTP 409 و صفر بودن payment attempts را تأیید کرده‌اند. این نتیجه نه Staging verification است و نه پایان Issue #192.
- ترتیب بعدی: تکمیل #192 payment-link callback/Sandbox + SMS Mock + warm-profile Firefox؛ سپس ادامه #372؛ بعد #360 → #376 → #363 → #367 revalidation → #373/#362 → #368. Sprintهای بعدی طبق dependency map حفظ شوند.

### شاخه‌ها و Release
| شاخه | HEAD |
|---|---|
| `develop` | `ff90408938f46a44992dd45820f1c5c2587ac46e` |
| `main` | `6667cbd6a646752f4693eef88d5e6910615ce863` |
| `deploy/frontend` | `eaf49a524fa6bbfb6c2e0cd4daf842338d518150` |
| `deploy/staging` | `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0` |
| `deploy/production` | `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0` |

- Develop در قیاس با Staging/Production: 973 ahead / 143 behind؛ diverged.
- Develop در قیاس با main: 848 ahead / 30 behind؛ diverged.
- شاخه‌های canonical در Branch API برابر `protected=false` گزارش شده‌اند؛ هیچ کنترل حفاظتی فعال فرض نشود.
- هیچ Staging dispatch/deploy/migration/QC انجام نشده است. Production و `deploy/production` همچنان FROZEN / NO TOUCH.


## Snapshot تکمیلی — 2026-12-30 18:38 UTC

- Develop HEAD: `8b3eefebe4efbe9517e63aa96c6ece844d0336f7`؛ PR #457 ادغام شد و post-merge Backend Quality #52814005404، Local Browser E2E #52814005409، Staging Admin Auth #52814005495 و runner policy #52814005750 همگی PASS هستند.
- #457 فقط Browser E2E وضعیت amount_changed را در Chromium/Firefox اضافه می‌کند؛ Issue #192 همچنان OPEN است و Sprint 0 NOT ACCEPTED می‌ماند تا باقی E2E و Gate #33/Staging QC کامل شوند.
- #458 به‌عنوان گام مستقل #192 ایجاد شد: Fake Payment callback باید فقط در local/testing فعال باشد، provider identity و callback contract با `fake` سازگار شوند، callback inbox/idempotency و server-side verification حفظ شوند، و Staging/Production همیشه 404 بگیرند.
- #372 و Sprint 1 همچنان فعال‌اند؛ permission registry/middleware/scoped-read/audited lifecycle/business ownership baseline ادغام شده، اما write propagation، scoped DTO، route-by-route enforcement، branch/register scope، SoD و UI context باقی‌اند.
- ترتیب اجرا: #458 test-first و Local Browser E2E موفق/ناموفق/replay؛ ادامه #192؛ سپس ادامه #372 و پس از آن #360 → #376 → #363 → #367 → #373/#362 → #368. ترتیب dependency تغییر نکند.
- Develop در قیاس با Staging/Production 974 ahead / 143 behind و در قیاس با main 849 ahead / 30 behind است؛ diverged. هیچ sync/merge مستقیم انجام نشود.
- `deploy/staging` و `deploy/production` هر دو HEAD برابر `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0` دارند؛ هیچ build/deploy/QC در این نوبت انجام نشده است. Production FROZEN / NO TOUCH.


## Snapshot تکمیلی — 2026-12-30 19:11 UTC

- Issue #458 / PR #460: Fake Payment Link callback local/testing implementation آماده است؛ PR Draft/Open؛ current branch head پس از docs refresh `3d2d0796db1287da35fbe2ccb31fc0fabbfc0a59`؛ implementation code commit `3c8946133b74d8744bfd43413a0f120e47b7cae4`.
- Exact-head CI: Backend Quality #52819841149 PASS (28/28)؛ Local Browser E2E #52819841152 PASS در Chromium/Firefox؛ Staging Auth harness #52819841184 فقط PR-safe PASS و credentialed job SKIPPED.
- Browser scenarios: amount_changed و Fake success/callback/paid-state/replay در هر دو مرورگر PASS؛ Admin و public state برابر و duplicate Payment ایجاد نشد.
- Fake callback route فقط local/testing ثبت می‌شود؛ controller و service guard مستقل دارند؛ provider-aware inbox/idempotency و server-side verification استفاده می‌شود؛ Zibal flow با provider identity خودش حفظ شده است.
- Payment start limiter همچنان 10/min است و اکنون بر اساس IP + hash توکن لینک key مجزا دارد.
- PR #461 به‌عنوان branch/PR موازی همین child task شناسایی شد؛ PR #460 مسیر canonical است و پس از تثبیت، PR #461 به‌عنوان duplicate بسته خواهد شد.
- Issue #192 باز است و Sprint 0 NOT ACCEPTED؛ این child فقط بخشی از ماتریس E2E را تکمیل می‌کند. ترتیب بعدی: ادغام #460 و post-merge CI؛ سپس ادامه ماتریس #192 و پس از آن #372 طبق dependencyهای ثبت‌شده.
- Develop نسبت به Staging/Production: 975 ahead / 143 behind؛ نسبت به main: 850 ahead / 30 behind؛ diverged. هیچ sync/merge مستقیم انجام نشود.
- هیچ Staging deployment/QC/migration یا Production action انجام نشده است. Production FROZEN / NO TOUCH.

## وضعیت معتبر و نقشه ادامه — 2026-12-31 02:55 +03:30

این بخش snapshot معتبرتر از همه snapshotهای قدیمی‌تر همین فایل است؛ سوابق قبلی برای traceability حذف نشده‌اند.

### وضعیت جاری Sprint 0
- **IN PROGRESS / NOT ACCEPTED**؛ هیچ پذیرش نهایی یا Release Staging اعلام نمی‌شود.
- تکمیل‌شده در Develop/Local: Payment Link Fake Callback (#458/#463)، Invoice SMS FakeSmsProvider (#468/#469)، Catalog CRUD/availability (#471/#472/#473).
- در حال انجام: #474 از طریق PR #476، مسیر واقعی Quick Customer modal → انتخاب مشتری/کالا در POS → ذخیره Draft نسیه → reload/restore → صدور فاکتور از UI → replay با همان idempotency key.
- مانع جدید PR #476: Backend Quality run #52856231084 در مرحله production frontend dependency audit شکست خورد؛ npm یک high severity vulnerability گزارش کرده است. سایر مراحل قبل از audit شامل frontend typecheck/unit/build، backend quality و MySQL/InnoDB gates موفق بودند. نام dependency هنوز از شواهد قابل مشاهده تأیید نشده؛ حدس یا blanket update ممنوع.
- Local Browser run #52856231065 هنگام آخرین بررسی هنوز در حال اجرا بود. تا تکمیل آن هیچ PASS یا FAIL برای Browser scenario اعلام نکن.
- Staging Auth run #52856231073 فقط harness احراز هویت است؛ business/payment QC نیست.

### وضعیت childها و خروجی‌ها
| Issue | وضعیت | خروجی/گیت باقیمانده |
|---|---|---|
| #458 | CLOSED | Fake callback، server verification، replay و mismatch؛ Local CI |
| #468 | CLOSED | Fake invoice SMS؛ Local CI؛ بدون SMS واقعی |
| #471 | CLOSED | Catalog CRUD/availability/reload/cleanup؛ Local CI |
| #474 | OPEN | POS Quick Customer/Draft/Invoice UI؛ PR #476 و exact-head gates |
| #357 | OPEN | Reorder باید options و fulfillment snapshot را حفظ و validate کند |
| #378 | OPEN | Local PASS؛ Staging version-aligned deterministic QC لازم |
| #382 | OPEN | Local lost-response retry PASS؛ Staging mock-data QC لازم |
| #192 | OPEN | ماتریس مادر E2E؛ فقط سناریوهای پوشش‌نداده‌شده باقی بمانند |
| #33 | OPEN/BLOCKED | package/version alignment، owner Cron evidence، preflight و official Staging QC |

### Sprint 1 تا 5 — حفظ مرزبندی دامنه
- **Sprint 1 — Financial Integrity Foundation / RBAC:** #372 هنوز کامل نیست. باقیمانده: redacted projection DTO، write propagation، business/record/register scope، route-by-route allow/deny tests، separation of duties، append-only audit. Owner bootstrap فقط dry-run و بدون اجرا باقی بماند.
- **Sprint 2 — Customer 360 & Marketing:** تکمیل گردش مالی قابل فهم مشتری، segmentation/churn با تعریف و پیکربندی قابل دفاع، campaign/template separation و automation؛ وابسته به داده و مجوزهای صحیح Sprint 1.
- **Sprint 3 — Accounting Operations, Inventory & Costing:** #360 adjustment ledger برای فاکتورهای پرداخت‌شده/جزئی، #376 refund مستقل از void، #363 وضعیت partial/reversal/credit، #367 گزارش tender واقعی (revalidation)، #373/#362 شیفت و Z-report از ledger واقعی، #368 صورت‌حساب زمانی مشتری. هیچ تغییر داده تاریخی یا backfill بدون preview و مجوز مستقل.
- **Sprint 4 — Business Platform Readiness:** تکمیل multi-business/branch/register context، امنیت، عملیات، مقیاس‌پذیری و آماده‌سازی پلتفرم.
- **Sprint 5 — Admin UX Completion & Release Acceptance:** ممیزی جامع #352، رفع شکاف‌های باقی‌مانده، پذیرش end-to-end و QC رسمی.
- #364 تصمیم معماری است، نه پیاده‌سازی کامل double-entry ledger. هیچ درصد اجرایی 100% برای Accounting مجاز نیست.

### ترتیب اجرایی الزام‌آور و ضدتکرار
1. #476: حل dependency audit (تعیین package/advisory/version/path و کمترین fix امن)، سپس انتظار برای Browser E2E؛ exact-head Backend Quality + Chromium/Firefox Browser E2E باید PASS شود.
2. #474 را فقط پس از تکمیل acceptance و cleanup ببند؛ سپس #192 را با ماتریس سناریوهای باقی‌مانده ادامه بده.
3. #357: تکمیل options + fulfillment round-trip و تست‌های contract؛ با #378 به‌عنوان گیت Staging هماهنگ شود.
4. #382: از تکرار تست سبز Local خودداری؛ فقط آماده‌سازی Staging mock-data acceptance پس از نسخه هم‌تراز.
5. #372: ادامه projection/scope/route enforcement/audit در شاخه Develop، مستقل از عملیات Staging.
6. پس از گیت‌های فوق: #360 → #376 → #363 → #367 revalidation → #373/#362 → #368.
7. سپس Sprint 2، Sprint 3 تکمیلی، Sprint 4 و ممیزی/پذیرش Sprint 5 طبق dependency map؛ #33 فقط بعد از آماده بودن release candidate و مجوز مالک.

### معیار درصد و گزارش
- درصدهای قدیمی 67.5% implementation / 55.8% evidence acceptance مربوط به snapshot قبلی‌اند و **current metric نیستند**.
- تا تعریف weighting و denominator به‌روز برای همه workstreamها، پیشرفت با سه محور گزارش شود: (1) implementation, (2) automated evidence, (3) environment acceptance. هر درصد باید denominator و تاریخ داشته باشد.
- Sprint 0 تا PASS شدن childهای لازم، version-aligned Staging QC و #33 NOT ACCEPTED می‌ماند.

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
