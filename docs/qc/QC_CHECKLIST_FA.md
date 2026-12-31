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
## Current release acceptance checklist — 2026-12-31

### Develop code and automated evidence
- [x] PR #484 Reorder safety merged on exact SHA `42effe585765f8fae705c7009cb7c8393769f1ba`.
- [x] Backend Quality on PR #484 exact head #52936397573.
- [x] Chromium/Firefox Reorder happy + unavailable-option negative E2E #52936397994; immutable source snapshot, no partial order and fixture restore verified.
- [x] Post-merge Backend Quality #52937015231 (28/28).
- [x] Trusted Develop Staging Admin Auth #52937015318 (authentication only).
- [x] PR #485 sanitized Firefox runtime diagnostic harness syntax #52942923288 and Backend Quality #52942923384 (28/28).
- [x] Full post-merge Browser suite green in Chromium and Firefox: #52943607469 PASS, scenarioProfile=full, zero independent failures. Earlier Firefox AbortError did not reproduce on the instrumented rerun.
- [x] Archived-customer/item/deleted-option safety merged in PR #487; Backend #52945071317 and Browser #52945071306 PASS.
- [ ] Complete remaining #357 explicit version/race coverage and Staging acceptance.
- [ ] #269 PR #488: verify close/close-other confirmation and cancel/accept E2E. Successful-submit active-only cleanup source contract added; existing 12-tab cap, 7-day TTL, malformed/expired fallback and storage exception handling are present.
- [ ] Complete Staging behavioral acceptance for #378/#382/#192.

### Staging release gate
- [ ] Fresh owner-provided cPanel screenshot showing exact live Staging backend poll/deploy Cron command and original schedule.
- [ ] Verify official package/artifact workflow and exact Develop source SHA.
- [ ] Explicit owner approval for that exact SHA and specific Staging release.
- [ ] Official workflow dispatch only; no direct branch merge/cherry-pick.
- [ ] Deterministic synthetic Staging QC: Admin auth/session, POS Reorder, catalog, invoice, customer dossier, receipt retry, fake SMS, payment-link state/callback, responsive/RTL and financial invariants.
- [ ] Capture sanitized evidence and update GitHub Issues, sprint plan, regression report, handoff and Notion.

### Production boundary
- [x] Production and `deploy/production` remain FROZEN / NO TOUCH.
- [x] No real payment/SMS, production mutation, manual migration, Cron edit or secret/config change was performed in this refresh.

**Acceptance rule:** Auth PASS is not business QC. Local PASS is not Staging PASS. No Sprint 0 acceptance until all required child issues and official Staging gates are accepted.

---


## وضعیت جاری چک‌لیست QC — ۳۱ دسامبر ۲۰۲۶

- Develop HEAD: `43c13db9a0c203456b357064e1a197d9e7ac5752`; ws@8.23.4.
- Security #478 CLOSED؛ PR #480 merged و تمام گیت‌های npm/Backend/MySQL/Browser PASS.
- POS UI #474 CLOSED؛ PR #481 merged؛ Browser E2E Chromium/Firefox، Backend Quality و Staging Auth PASS؛ post-merge Develop checks نیز PASS.
- PR #482 اسناد continuity را به‌روز می‌کند؛ Backend Quality #52932160899 در حال اجرا.
- Sprint 0 هنوز NOT ACCEPTED تا تکمیل #357/#378/#382/#192 و release/QC رسمی #33.
- Production FROZEN / NO TOUCH.

> تمام بخش‌های تاریخی پایین‌تر فقط برای audit هستند و وضعیت قدیمی آن‌ها مرجع جاری نیست.

---

## وضعیت رگرسیون پس از Merge — ۳۱ دسامبر ۲۰۲۶

- #478 امنیت npm بسته شد؛ ws@8.23.4 در Develop.
- #474 POS UI بسته شد؛ PR #481 merged. تست کامل Chromium و Firefox و Backend Quality و Staging Auth روی exact PR head PASS.
- قرارداد API صحیح: payment_status=pending برای فاکتور deferred با صفر پرداخت؛ مبلغ پرداختی صفر، مانده کامل و بدون Receipt/Allocation/Payment Link. Modal preview با accessible close label و cleanup قطعی بسته می‌شود.
- Post-merge Develop exact SHA `43c13db9a0c203456b357064e1a197d9e7ac5752`: Backend Quality #52931818137، Browser E2E #52931818118 و Staging Auth #52931818156 در آخرین بررسی در حال اجرا هستند.
- #357/#378/#382/#192/#33 باز یا منتظر پذیرش محیطی هستند؛ Sprint 0 NOT ACCEPTED.

---

## POS-UI-01 — وضعیت پذیرش روی base امن

- ریشه failure اصلاح شد: PaymentStatus::Pending wire value برابر pending است؛ invariant مالی deferred/paid=0/remaining=total/no receipt/allocation/payment link حفظ شده.
- ThermalInvoice close action برچسب دسترس‌پذیر دارد و E2E در finally پیش‌نمایش را می‌بندد.
- اجرای قبلی #52930305446 در Chromium/Firefox PASS شد؛ PR #476 قدیمی به دلیل امنیت dependency بسته شد.
- PR #481 روی base امن با head `4fedbe0e1595b69fe8fb3f9db07dd07765a7a823`: Backend Quality و Browser E2E در حال اجرا، Staging Admin Auth queued.
- #474 تا PASS کامل #481 NOT ACCEPTED.

## SEC-DEP-01
- ws@8.23.4 از طریق PR #480 ادغام شد؛ تمام گیت‌های exact-head از جمله npm audit و Browser E2E PASS؛ Issue #478 CLOSED.

---

## وضعیت تازه ماتریس POS-UI-01 — ۳۱ دسامبر ۲۰۲۶

- اجرای کامل Browser E2E در PR #476، run #52930305446، روی Chromium و Firefox PASS شد؛ POS-UI-01A تا H و سناریوهای بعدی Dossier/Invoice SMS در این اجرا بدون failure مستقل گذشتند.
- اصلاح قرارداد API به payment_status=pending و cleanup پیش‌نمایش فاکتور مؤثر بود.
- Backend Quality PR #476 فقط به دلیل npm audit روی ws@8.23.1 fail است؛ بعد از ورود dependency امن باید مجدداً اجرا شود.
- PR #480 با ws@8.23.4: verifier و Backend Quality PASS؛ Browser run #52930415917 هنوز در حال اجراست. وضعیت #474 تا green شدن تمام گیت‌ها NOT ACCEPTED باقی می‌ماند.

---

## POS-UI-01 — اصلاح انتظار قرارداد و cleanup

- فیلد `payment_status` برای فاکتور deferred با صفر پرداخت و بدون Payment row از enum به مقدار `pending` serialize می‌شود؛ مقدار `unpaid` در PaymentStatus تعریف نشده است.
- معیار پذیرش صحیح: `settlement_terms=deferred`, `payment_status=pending`, `payment_reconciliation_required=false`, `paid_amount=0`, `remaining_amount=total_amount`, بدون Receipt/Allocation/Payment Link.
- پس از ثبت موفق سفارش، ThermalInvoice preview باز می‌شود. تست باید آن را با دکمه دارای accessible name «بستن پیش‌نمایش فاکتور» در finally ببندد تا overlay به سناریوهای بعدی نشت نکند.
- PR #476 head فعلی `e322730d745e9aec22e5dd3ec74a04dabfc27043`; اجرای جدید Browser E2E در حال انجام است. نتیجه هنوز NOT ACCEPTED است.

## SEC-DEP-01
- `ws@8.23.2` کافی نبود؛ npm audit exact-head هنوز بازه آسیب‌پذیر تا 8.23.3 را گزارش کرد.
- نسخه هدف `ws@8.23.4` در PR #480؛ Dedicated npm verifier #52930416020 PASS، اما Backend Quality و Browser E2E هنوز در انتظارند.

---

## افزوده به چک‌لیست رگرسیون — ۳۱ دسامبر ۲۰۲۶

### POS-UI-01 — مسیر واقعی ایجاد مشتری و فاکتور از Admin UI
| ID | کنترل | نتیجه فعلی | وضعیت |
|---|---|---|---|
| POS-UI-01A | ساخت مشتری از Quick Customer modal واقعی | در اجرای #52856231065 به‌عنوان checkpoint قبل از failure ثبت شده؛ پذیرش مستقل و نهایی نیازمند اجرای مجدد | NOT ACCEPTED |
| POS-UI-01B | انتخاب مشتری و آیتم از UI واقعی POS | در سناریوی #476 اجرا شده؛ نتیجه نهایی مسیر کامل به علت شکست D نامعتبر است | NOT ACCEPTED |
| POS-UI-01C | ذخیره Draft و بازیابی customer/cart/deferred پس از reload | assertions اجرا شده‌اند؛ مسیر end-to-end در همان اجرا fail شده | NOT ACCEPTED |
| POS-UI-01D | صدور فاکتور از UI و تطبیق persisted contract با API | Chromium و Firefox: FAIL در #52856231065؛ انتظار deferred/unpaid و مبلغ پرداختی صفر با رکورد persisted تطبیق نداشت | FAIL |
| POS-UI-01E | replay همان idempotency key و جلوگیری از Order دوم | به دلیل failure قبلی، نتیجه کامل قابل اتکا نیست | NOT VERIFIED |
| POS-UI-01F | عدم ساخت Payment/Receipt/Allocation/PaymentLink | نتیجه نهایی مستقل/کامل اثبات نشده | NOT VERIFIED |
| POS-UI-01G | Cleanup و جداسازی modal state بین سناریوها | Customer Dossier و Invoice SMS بعدی به علت modal overlay کلیک‌پذیر نبودند؛ isolation/cleanup باید اصلاح شود | FAIL / INVESTIGATE |
| POS-UI-01H | اجرای کامل suite در Chromium و Firefox | Full suite FAIL؛ exact head #476 = 5dea3c0b66706c494798601882d14af1a8727c31 | FAIL |

**قاعده:** failure را با حذف assertion یا تبدیل آن به soft assertion پنهان نکن. ابتدا API response و persisted order را در داده synthetic امن تطبیق بده؛ سپس modal close/cleanup و isolation را deterministic کن. اجرای کامل دو مرورگر دوباره لازم است.

### SEC-DEP-01 — npm production dependency audit
- آخرین exact evidence: Backend Quality #52857395333 روی PR #477؛ high=1, critical=0.
- Lockfile: ws@8.23.1; advisories GHSA-rx28-c24h-x234 و GHSA-w7p6-25gg-jppr، affected range >=8.0.0 <8.23.2.
- Issue #478 برای trace dependency path، upgrade به patched >=8.23.2، clean install و full audit سبز ایجاد شد.
- نتیجه فعلی: FAIL / RELEASE BLOCKER. هرگونه audit suppression یا حذف gate ممنوع.

---

# چک‌لیست QC اتراق

این چک‌لیست برای تست روی `dev.otragh3.ir` است. هدف پیدا کردن باگ با کمترین فشار و کمترین مصرف پیامک/پرداخت است.

## روش استفاده

- برای هر نسخه ابتدا **Smoke Test** را انجام بده.
- تست عمیق هر ماژول را فقط وقتی آن ماژول تغییر کرده یا قبل از Release انجام بده.
- کنار هر مورد فقط یکی را علامت بزن: `PASS`، `FAIL`، `BLOCKED` یا `NOT TESTED`.
- فقط برای `FAIL` یک GitHub Issue بساز و شناسه تست مثل `ORD-04` را در گزارش بنویس.
- برای `BLOCKED` باگ نساز؛ دلیل مسدودبودن را در گزارش اجرای QC بنویس.
- Screenshot، ویدیو و Network فقط هنگام Fail و مطابق [راهنمای QC](QC_GUIDE_FA.md) جمع شود.

## آماده‌سازی تست

- [ ] محیط `dev.otragh3.ir` است، مگر اینکه مالک صریحاً Production را درخواست کرده باشد.
- [ ] Build/commit یا زمان شروع تست ثبت شده است.
- [ ] از مشتری، موبایل، نشانی و سفارش آزمایشی استفاده می‌شود.
- [ ] موجودی، پیامک و پرداخت واقعی بی‌دلیل مصرف نمی‌شود.
- [ ] تست‌های مخرب مثل حذف/لغو فقط روی داده‌ای که خود QC ساخته انجام می‌شود.

## A. Smoke Test کوتاه هر نسخه

| ID | تست | نتیجه مورد انتظار |
|---|---|---|
| SMK-01 | صفحه اصلی را باز و Refresh کن | صفحه بدون سفیدی یا خطای اصلی باز می‌شود |
| SMK-02 | منو، جستجو و یک دسته را باز کن | اقلام درست فیلتر و جزئیات باز می‌شوند |
| SMK-03 | یک کالا را با گزینه‌ها به سبد اضافه کن | نام/گزینه، تعداد و مبلغ سبد درست است |
| SMK-04 | ورود مشتری آزمایشی را انجام بده | نشست ایجاد و حساب مشتری نمایش داده می‌شود |
| SMK-05 | Quote و ثبت یک سفارش آزمایشی غیرآنلاین | مبلغ سرور و سفارش ثبت‌شده سازگارند |
| SMK-06 | تاریخچه و وضعیت همان سفارش را باز کن | سفارش و وضعیت فعلی دیده می‌شود |
| SMK-07 | وارد پنل Admin شو و Refresh کن | Admin باقی می‌ماند و Dashboard باز می‌شود |
| SMK-08 | سفارش را در Admin پیدا و یک انتقال مجاز انجام بده | وضعیت در Admin و حساب مشتری هماهنگ می‌شود |
| SMK-09 | یک صفحه فهرستی Admin را جستجو/فیلتر کن | نتیجه و Pagination درست است |
| SMK-10 | Logout و ورود مجدد | مسیرهای محافظت‌شده بدون نشست باز نمی‌شوند |

اگر یکی از `SMK-01` تا `SMK-08` Fail شد، Release آماده تحویل نیست.

## B. ورود و حساب مشتری

| ID | تست | نتیجه مورد انتظار | مدرک هنگام Fail |
|---|---|---|---|
| AUTH-01 | درخواست OTP با موبایل معتبر | پیام عمومی موفق، challenge و زمان انقضا | Network + زمان |
| AUTH-02 | OTP اشتباه | ورود انجام نمی‌شود و خطای امن نمایش داده می‌شود | Response |
| AUTH-03 | OTP درست | فقط یک نشست ساخته و کاربر وارد می‌شود | Network در صورت Fail |
| AUTH-04 | درخواست ارسال مجدد پیش از زمان مجاز | Rate limit/countdown رعایت می‌شود | Response |
| AUTH-05 | ثبت‌نام و تأیید شماره | مشتری تکراری ساخته نمی‌شود | Network |
| AUTH-06 | ویرایش نام/تولد | پس از Refresh مقدار جدید باقی می‌ماند | Request/Response |
| AUTH-07 | تغییر شماره موبایل | بدون OTP شماره تغییر نمی‌کند | Request/Response |
| AUTH-08 | Logout | نشست پایان می‌یابد و Admin/Account محافظت می‌شود | Network در صورت Fail |

برای کاهش هزینه، ارسال واقعی SMS فقط یک بار در Smoke یا وقتی Auth/SMS تغییر کرده انجام شود. سناریوهای دیگر با هماهنگی مالک یا Fake driver تست شوند.

## C. فروشگاه، سبد و سفارش مشتری

| ID | تست | نتیجه مورد انتظار |
|---|---|---|
| STO-01 | دسته‌بندی، Search و کالای ناموجود | نتایج و Availability درست نمایش داده می‌شود |
| STO-02 | برشتگی، افزودنی و یادداشت | گزینه‌های ساختاریافته در سبد و فاکتور حفظ می‌شوند |
| STO-03 | افزایش/کاهش تعداد | تعداد از موجودی قابل فروش عبور نمی‌کند |
| STO-04 | کوپن معتبر/نامعتبر | تخفیف و دلیل رد از پاسخ سرور می‌آید |
| STO-05 | ارسال رایگان در مرز مبلغ | قبل/بعد از Threshold مبلغ ارسال درست است |
| STO-06 | فروشگاه بسته یا ظرفیت روز پر | سفارش فوری رد و پیش‌سفارش پیشنهاد می‌شود |
| STO-07 | پیش‌سفارش تاریخ/بازه معتبر | Quote و Order همان تاریخ و Slot را ثبت می‌کنند |
| STO-08 | آدرس خالی یا خارج محدوده | سفارش با پیام قابل فهم ثبت نمی‌شود |
| STO-09 | پذیرش Terms | بدون پذیرش ثبت نمی‌شود و نسخه پذیرفته‌شده ذخیره می‌شود |
| STO-10 | دوبار کلیک روی ثبت سفارش | فقط یک سفارش ساخته می‌شود |
| STO-11 | موجودی همزمان | سفارش نامعتبر Oversell نمی‌کند و Conflict روشن است |
| STO-12 | وضعیت و Feedback | فقط سفارش مجاز قابل امتیاز/نظر است |

## D. سفارش‌ها و صندوق Admin

| ID | تست | نتیجه مورد انتظار |
|---|---|---|
| ORD-01 | فهرست، جستجو، فیلتر و Pagination | نتیجه، شمارش و فیلترها سازگارند |
| ORD-02 | pending → confirmed → completed | فقط انتقال‌های مجاز اجرا و History ثبت می‌شود |
| ORD-03 | انتقال نامعتبر | با خطای روشن رد می‌شود و وضعیت تغییر نمی‌کند |
| ORD-04 | لغو/void سفارش | موجودی/کوپن معکوس و سابقه مالی حفظ می‌شود |
| ORD-05 | عمل «حذف» در UI | رفتار UI با archive/void تعریف‌شده سازگار است و پس از Refresh برنمی‌گردد |
| ORD-06 | ویرایش اقلام/تخفیف/ارسال | مبلغ توسط سرور محاسبه و دلیل مالی ثبت می‌شود |
| ORD-07 | ویرایش همزمان از دو Tab | Tab قدیمی `409 Conflict` می‌گیرد و overwrite نمی‌کند |
| ORD-08 | فاکتور/چاپ | Snapshot، مبلغ، پرداخت و گزینه‌ها صحیح‌اند |
| POS-01 | جستجو یا ساخت مشتری تستی | مشتری تکراری با موبایل یکسان ساخته نمی‌شود |
| POS-02 | سفارش Cash/POS | یک سفارش تکمیل‌شده و یک حرکت موجودی ساخته می‌شود |
| POS-03 | موجودی ناکافی | ثبت POS رد می‌شود؛ مقدار منفی نمی‌شود |
| POS-04 | دوبار کلیک ثبت POS | Idempotency مانع سفارش تکراری می‌شود |

## E. CRM، کاتالوگ و موجودی

| ID | تست | نتیجه مورد انتظار |
|---|---|---|
| CRM-01 | ساخت/ویرایش مشتری | موبایل Normalize و اطلاعات بعد Refresh باقی می‌ماند |
| CRM-02 | آدرس‌های چندگانه | افزودن، پیش‌فرض، ویرایش و حذف درست است |
| CRM-03 | Archive/Anonymize | تاریخچه مالی حذف نمی‌شود و ورود غیرفعال می‌شود |
| CRM-04 | Merge مشتری | سفارش‌ها منتقل و عملیات Audit می‌شود |
| CAT-01 | ساخت/ویرایش/Archive دسته | ترتیب و نمایش storefront هماهنگ است |
| CAT-02 | ساخت/ویرایش/Archive کالا | قیمت، تصویر، موجودی و گزینه‌ها هماهنگ‌اند |
| CAT-03 | Upload تصویر نامعتبر | نوع/حجم نامجاز رد می‌شود |
| INV-01 | موجودی آغاز روز | مقدار available/reserved درست است |
| INV-02 | Adjustment با دلیل | Ledger و موجودی نهایی یکسان‌اند |
| INV-03 | سفارش/لغو | حرکت کسر و برگشت فقط یک بار ثبت می‌شود |

## F. SMS، پرداخت و عملیات

| ID | تست | نتیجه مورد انتظار | محدودیت |
|---|---|---|---|
| SMS-01 | OTP واقعی | یک پیام می‌رسد و provider result ثبت می‌شود | فقط در Release/Auth change |
| SMS-02 | تأیید سفارش | برای transition موفق فقط یک پیام ساخته می‌شود | موبایل تستی |
| SMS-03 | Campaign dry-run | هزینه/تعداد تخمینی بدون ارسال واقعی محاسبه می‌شود | همیشه اول dry-run |
| SMS-04 | Campaign کوچک واقعی | status هر گیرنده و خطا ثبت می‌شود | فقط با تأیید مالک |
| PAY-01 | ایجاد پرداخت Sandbox | مبلغ و Order درست و Redirect معتبر است | فقط Sandbox |
| PAY-02 | Callback موفق | Verify یک بار، Payment paid و Order هماهنگ است | Network + ID هنگام Fail |
| PAY-03 | Callback تکراری/ناموفق | پرداخت دوباره ثبت نمی‌شود | فقط Sandbox |
| OPS-01 | Queue/Scheduler | Job معوق بی‌دلیل باقی نمی‌ماند | گزارش status کافی است |
| OPS-02 | Export گزارش | Job کامل و فایل قابل دریافت می‌شود | داده تستی |
| OPS-03 | Shift و Z-report | مبلغ مورد انتظار/شمارش‌شده و اختلاف درست است | داده تستی |

## G. تنظیمات، امنیت ظاهری و Responsive

| ID | تست | نتیجه مورد انتظار |
|---|---|---|
| SET-01 | باز/بسته‌بودن فروشگاه | storefront بدون Refresh طولانی وضعیت درست می‌گیرد |
| SET-02 | هزینه ارسال/واحد پول/ظرفیت | Quote جدید از تنظیمات جدید استفاده می‌کند؛ سابقه تغییر نمی‌کند |
| SET-03 | تنظیمات Pre-order | تاریخ و Slot نامعتبر در سرور رد می‌شود |
| SEC-01 | Customer به URL ادمین | `403/redirect` و عدم نمایش داده Admin |
| SEC-02 | بدون Login به Account/Admin | داده خصوصی نمایش داده نمی‌شود |
| UI-01 | موبایل 360px | Horizontal scroll و دکمه خارج صفحه وجود ندارد |
| UI-02 | تبلت و دسکتاپ | جدول/Modal/Print قابل استفاده است |
| UI-03 | Refresh روی Route داخلی | صفحه 404 نمی‌شود و همان View باز می‌شود |
| UI-04 | Loading/Empty/Error | هر سه حالت قابل فهم و قابل بازیابی‌اند |

## H. پنل Admin — تب‌های باز، Cache و ماندگاری نشست

این بخش برای پذیرش تغییرات اخیر Admin و Release Cache الزامی است؛ Hard Reload به‌تنهایی PASS محسوب نمی‌شود.

| ID | تست | نتیجه مورد انتظار | مدرک هنگام Fail |
|---|---|---|---|
| ADM-01 | پنل Admin را با ۱ تب باز کن | ارتفاع و تراز عمودی ثابت، بدون برش یا اسکرول عمودی ناخواسته | Screenshot |
| ADM-02 | تب‌های ۵، ۶، ۷ و ۸ را باز کن | همه تب‌ها هم‌تراز و خوانا؛ ارتفاع ثابت؛ بدون Wrap/Clip | Screenshot |
| ADM-03 | حداقل ۱۰ تب باز کن | تراز عمودی حفظ شود؛ فقط نوار تب در محور افقی حرکت کند؛ صفحه اسکرول عمودی اضافه نداشته باشد | Screenshot |
| ADM-04 | بین تب‌ها جابه‌جا شو، تب فعال و غیرفعال را ببند و دوباره باز کن | ترتیب، انتخاب فعال و تعامل‌ها بدون پرش یا خرابی حفظ شوند | ویدیو فقط هنگام Fail |
| ADM-05 | ADM-01 تا ADM-04 را در Desktop و عرض باریک پشتیبانی‌شده تکرار کن | صفحه افقی overflow نداشته باشد و نوار تب قابل استفاده بماند | Screenshot |
| CACHE-01 | پس از Release با Reload معمولی صفحه را تازه کن؛ از Hard Reload استفاده نکن | نسخه جدید SPA بدون محتوای stale بارگذاری شود | Network response headers |
| CACHE-02 | Headerهای `index.html` و `release.json` را بررسی کن | `Cache-Control: no-store, no-cache, must-revalidate` | Header فقط |
| CACHE-03 | یک asset fingerprinted را بررسی کن | Cache بلندمدت و immutable فقط برای assetهای fingerprinted | Header فقط |
| AUTH-09 | Admin Login → `/api/v1/me` → Dashboard → Refresh → Logout | نشست معتبر در Refresh حفظ و پس از Logout باطل شود | Status/path بدون Cookie یا Token |
| AUTH-10 | نشست Admin را پس از ۲۴ ساعت عدم فعالیت بررسی کن | رفتار با تنظیم مؤثر Staging و سیاست remember-session سازگار باشد؛ خطای موقت API با Logout اشتباه نشود | زمان و Status فقط |
| AUTH-11 | پس از Restart/Deploy کنترل‌شده Staging، نشست را بررسی کن | Session storage و APP_KEY پایدار باشند؛ هیچ Cookie/Token در گزارش ثبت نشود | Status/path فقط |

- تمام موارد این بخش فقط روی Staging اجرا می‌شوند.
- برای آزمون ۲۴ ساعته، زمان شروع و پایان را ثبت کن؛ نتیجه را از روی مقدار پیش‌فرض کد حدس نزن و تنظیم مؤثر خصوصی را افشا نکن.
- برای CACHE-01، Hard Reload فقط ابزار تشخیص است و جایگزین Reload معمولی نیست.
- هیچ‌گاه Cookie، Session ID، CSRF Token، OTP، API Key یا مقدار خصوصی `.env` را در Screenshot/Network/Issue ثبت نکن.

## PAY-05 — Payment Link Fake Callback (Local CI only)

**Gate:** این سناریو در CI روی دیتابیس MySQL ایزوله و FakePaymentProvider اجرا می‌شود؛ اجرای آن روی `dev.otragh3.ir`، Staging یا Production مجاز/لازم نیست. وضعیت پذیرش پس از Merge در Develop با لینک Run و SHA ثبت شود.

| ID | تست | نتیجه مورد انتظار | محدودیت |
|---|---|---|---|
| PAY-05A | ایجاد Payment Link از Admin و بازکردن صفحه عمومی | لینک به Payment و فاکتور درست متصل باشد؛ مبلغ از منبع سرور باشد | فقط داده مصنوعی Local CI |
| PAY-05B | شروع Fake Payment و دنبال‌کردن callback محلی | callback فقط در `local/testing` با driver=`fake` در دسترس باشد؛ نتیجه امن به همان Payment Link بازگردد | هیچ provider خارجی |
| PAY-05C | تأیید سمت سرور و settlement | Payment و PaymentLink دقیقاً یک بار Paid شوند؛ public و Admin state یکسان باشد | FakePaymentProvider |
| PAY-05D | replay callback | inbox/idempotency از Payment یا verification تکراری جلوگیری کند | fixture ایزوله |
| PAY-05E | تغییر مبلغ فاکتور/لینک terminal | لینک غیرقابل پرداخت بماند؛ Payment جدید یا redirect ایجاد نشود | بدون پول واقعی |
| PAY-05F | callback با شناسه ناشناخته/نامعتبر | پاسخ امن، بدون افشای وجود سفارش و بدون mutation | فقط CI |
| PAY-05G | کنترل مسیرهای callback در محیط نامجاز | در Staging/Production و هر ترکیب driver/environment نامعتبر، fake endpoint پاسخ 404 بدهد | هیچ Staging mutation |
| PAY-05H | بررسی diagnostics | opaque Payment Link token، Cookie، Session، CSRF، OTP، Authorization، PII و raw HAR در log/trace ثبت نشوند | بررسی sanitized log |

**Evidence ثبت‌شده برای اصلاح callback:** PR #463، Merge Commit `796c17a2bdceb102233e1a525c103122f7027065`؛ Post-merge Backend Quality #52832109153، Local Browser E2E #52832109099 و Staging Admin Auth E2E #52832109122 همگی PASS روی exact merge SHA. در Chromium و Firefox، سناریوهای `payment-link-fake-callback` و `payment-link-amount-changed` PASS شدند. این شواهد به معنی اجرای Staging business/payment QC یا deploy نیست.

---

## INV-SMS-01 — Admin Invoice SMS via Fake Provider (Local CI only)

**Gate:** این سناریو فقط روی MySQL ایزوله Local CI و با `APP_ENV=testing` و `OTRAGH_SMS_DRIVER=fake` اجرا می‌شود. اجرای آن روی Staging/Production یا استفاده از SMS.ir/Provider واقعی ممنوع است.

| ID | تست | نتیجه مورد انتظار | محدودیت |
|---|---|---|---|
| INV-SMS-01A | ایجاد مشتری و فاکتور مصنوعی مستقل در هر مرورگر | فاکتور به مشتری و شماره ساختگی همان fixture متصل باشد | فقط Local CI |
| INV-SMS-01B | ارسال پیامک از پیش‌نمایش فاکتور Admin | HTTP 200؛ status و invoice_sms_status برابر sent؛ count=1 | FakeSmsProvider |
| INV-SMS-01C | بررسی Provider و هزینه | شناسه پیام با `fake-` شروع شود؛ cost=0؛ sms_campaign_id=null | بدون SMS واقعی و بدون Bulk/Campaign |
| INV-SMS-01D | بررسی متن و UI | شماره فاکتور، مبلغ و کد اشتراک در متن؛ نام اقلام/اطلاعات داخلی افشا نشود؛ UI موفقیت را نشان دهد | فقط داده مصنوعی |
| INV-SMS-01E | void کردن فاکتور مصنوعی و reload پیش‌نمایش | CTA پیامک برای فاکتور voided نمایش داده نشود | فقط fixture محلی |
| INV-SMS-01F | بررسی guard سمت سرور برای Cancelled/Voided | Backend ارسال را رد کند؛ تست Feature مربوطه سبز بماند | بدون mutation Staging |

**Evidence:** PR #469، Merge SHA `89a2d0a86b8d658890be94f2992d533ef90f2385`؛ Post-merge Backend Quality #52846029866، Local Browser E2E #52846029882 و Staging Admin Auth #52846029951 همگی PASS. سناریوی INV-SMS-01 در Chromium و Firefox PASS شد. Staging Auth فقط احراز هویت است و به معنی Staging business/payment QC نیست.

---

## CAT-01 — Admin Catalog CRUD and Availability (Local CI only)

**Gate:** این سناریو فقط روی MySQL ایزوله Local CI و با fixtureهای synthetic اجرا می‌شود. اجرای آن روی Staging/Production یا تغییر کاتالوگ واقعی ممنوع است.

| ID | تست | نتیجه مورد انتظار | محدودیت |
|---|---|---|---|
| CAT-01A | ساخت دسته‌بندی از Admin UI | دسته‌بندی مصنوعی یکتا ساخته و در API ثبت شود | Local CI |
| CAT-01B | تغییر نام و sort order از UI | نام جدید و `sort_order=777` در API ذخیره شود | Local CI |
| CAT-01C | ساخت آیتم منو در دسته‌بندی مصنوعی | آیتم با قیمت/توضیح synthetic و `is_available=true` ثبت شود | Local CI |
| CAT-01D | ویرایش قیمت/توضیح و ناموجودکردن آیتم | Admin آیتم را نگه دارد و `is_available=false` شود | Local CI |
| CAT-01E | بررسی Storefront | آیتم ناموجود از فهرست عمومی قابل سفارش حذف شود | Local CI |
| CAT-01F | reload کامل صفحه Admin و خواندن API تازه | نام/sort order دسته‌بندی و نام/قیمت/توضیح/availability آیتم بدون تغییر باقی بماند | Local CI |
| CAT-01G | موجودکردن مجدد از UI | آیتم دوباره در Storefront قابل مشاهده شود | Local CI |
| CAT-01H | cleanup | ابتدا آیتم و سپس دسته‌بندی مصنوعی archive شوند؛ خطای cleanup باعث FAIL شود | Local CI |

**Evidence:** PR #472/#473؛ Merge SHA `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`؛ Backend Quality #52853111644، Local Browser E2E #52853111613 و Staging Admin Auth #52853111666 همگی PASS. سناریو در Chromium و Firefox PASS شد. Staging Auth صرفاً احراز هویت است و به معنی Staging business/payment QC نیست.

---

## گزارش پایان اجرای QC

```text
Environment: dev.otragh3.ir
Date/time: ...
Build/commit: ...
Browser/device: ...
Scope: Smoke / Full / Changed modules
PASS: ...
FAIL: ...
BLOCKED: ...
Issues: #..., #...
Release recommendation: PASS / FAIL / PASS WITH KNOWN ISSUES
```


## PAY-04 — Snappfood POS Online / provider settlement

**Gate:** فقط پس از Merge شدن PR #139، ساخت Package از SHA ادغام‌شده، Preflight، تأیید مالک، انتشار مجاز و تأیید Runtime identity اجرا شود. تا پیش از آن وضعیت **BLOCKED / NOT RUN** است.

| ID | تست | نتیجه مورد انتظار | محدودیت |
|---|---|---|---|
| PAY-04A | سفارش POS جدید با `is_snappfood=true` و `payment_method=online` | دقیقاً یک Payment با provider=`Snappfood`، status=`paid`، مبلغ دقیق، currency=`IRT`، request_state=`snappfood_paid` و `paid_at` سمت سرور؛ فاکتور Paid | فقط Staging و داده مصنوعی |
| PAY-04B | Dashboard و Sales Report | مبلغ Paid در Ledger با گزارش برابر باشد؛ روش پرداخت `online` و نشانگر منبع Snappfood جداگانه قابل شناسایی باشد | داده تستی |
| PAY-04C | سفارش تاریخی Snappfood با `card_to_card` و بدون Payment | وضعیت unknown باقی بماند؛ روش پرداخت و نشانگر منبع تغییر نکند؛ Payment جدید ایجاد نشود | فقط fixture کنترل‌شده؛ بدون backfill یا reconcile |
| PAY-04D | لینک عمومی Card-to-Card مشتری | رسید تا تأیید مجاز اپراتور `pending_review` بماند و با Snappfood POS اشتباه نشود | Sandbox/fixture |
| PAY-04E | POS Cash و Card Reader | رفتار دستی تأییدشده، Payment Paid و گزارش قبلی بدون Regression باقی بماند | داده مصنوعی Staging |

انتظارهای مشترک:
- Replay همان Idempotency-Key نباید Payment تکراری بسازد.
- نشانگر منبع Snappfood پس از ایجاد POS order قابل تغییر نیست.
- هیچ تأیید دستی برای تسویه دوره‌ای Snappfood انجام نمی‌شود؛ payout پلتفرم رویداد پرداخت دوم فاکتور نیست.
- هیچ پرداخت واقعی، تغییر داده تاریخی یا عملیات Production مجاز نیست.
- Zibal فقط با Sandbox/Mock بررسی می‌شود؛ SMS واقعی فقط با تأیید جداگانه و شماره تست تحت کنترل مالک.

## امنیت OTP و محدودیت درخواست‌ها — Issue #23

- [ ] مقدار مؤثر `CACHE_STORE` و `QUEUE_CONNECTION` در Staging را بدون افشای secrets بررسی کن؛ برای cPanel هر دو باید `database` باشند و جدول `cache_locks` و Cron worker فعال باشند.
- [ ] سقف‌های پیش‌فرض را با تنظیمات مؤثر تطبیق بده: ۵ درخواست در ساعت و ۱۰ درخواست در بازه ۲۴ساعته برای هر شماره نرمال‌شده؛ ۲۰ درخواست در ساعت و ۱۰۰ درخواست در بازه ۲۴ساعته برای هر IP.
- [ ] فاصله ۶۰ ثانیه‌ای درخواست مجدد را برای قالب‌های معادل شماره (0912، 912، +98912 و 0098912) بررسی کن.
- [ ] پاسخ 429 در محدودیت ساعتی/روزانه، cooldown، قفل هم‌زمان و اتمام تلاش‌های OTP باید `Retry-After` معتبر داشته باشد.
- [ ] ورود مشتری با شماره ناشناخته باید همان status و ساختار پاسخ شماره واجد شرایط را بدهد، اما پیامکی ارسال نکند.
- [ ] بازیابی رمز مدیر با username/phone معتبر و ناشناخته باید status و کلیدهای JSON یکسان داشته باشد و شماره مقصد را در پاسخ افشا نکند.
- [ ] تلاش ناموفق OTP تا سقف ۵ بار ثبت شود؛ تلاش بعدی 429 شود و challenge مصرف‌شده/منقضی قابل استفاده مجدد نباشد.
- [ ] درخواست‌های هم‌زمان برای یک شماره/IP نباید cooldown یا سقف‌ها را دور بزنند؛ فقط با تست کنترل‌شده و بدون ارسال SMS واقعی.
- [ ] در این مرحله هیچ OTP واقعی ارسال نکن؛ ابتدا fake/dry-run یا mock. تست SMS واقعی فقط با شماره تحت کنترل مالک و تأیید صریح همان ارسال.
- [ ] درخواست recovery برای حساب موجود و ناموجود باید همان encrypted queue job را enqueue کند؛ job برای challenge ساختگی (`user_id=null`) نباید هیچ channel/provider را صدا بزند.
- [ ] پس از تأیید queue/cache/worker، چند نمونه زمان پاسخ recovery حساب موجود/ناموجود را روی Staging مقایسه کن؛ همسان بودن مسیر enqueue به‌تنهایی اثبات timing equivalence نیست. تا ثبت شواهد، این مورد NOT TESTED/BLOCKED بماند.

## POS UI — Quick Customer, Draft Restore و صدور فاکتور (PAY/POS-UI-01)

**Status:** تعریف سناریو در PR #476؛ هنوز پذیرفته نشده است. فقط Local CI و دیتابیس MySQL موقت.

| ID | کنترل | انتظار | وضعیت |
|---|---|---|---|
| POS-UI-01A | ساخت مشتری از Quick Customer modal | POST واقعی UI، پاسخ 201 و شناسه معتبر | PASS در هر دو مرورگر |
| POS-UI-01B | انتخاب مشتری و آیتم در POS | customer/item واقعی در UI و API قابل تطبیق | PASS تا مرحله صدور |
| POS-UI-01C | Draft persistence | customer/item/quantity/deferred/idempotency key پس از reload بازیابی شود | PASS تا مرحله صدور |
| POS-UI-01D | صدور فاکتور از UI | دقیقاً یک Order/Invoice با settlement=deferred، unpaid و paid_amount=0 | FAIL در assertion قرارداد Order persisted |
| POS-UI-01E | replay | همان idempotency key همان Order را برگرداند؛ Order دوم ساخته نشود | PASS؛ replay همان Order را برگرداند |
| POS-UI-01F | عدم side effect مالی | Receipt/Allocation/Payment Link صفر؛ provider call صفر | NOT VERIFIED؛ اجرای سناریو پیش از assertionهای نهایی متوقف شد |
| POS-UI-01G | cleanup | Order مصنوعی cancel؛ Customer و Menu Item مصنوعی archive؛ cleanup error باعث FAIL | نیازمند بازبینی مستقل cleanup/isolation |
| POS-UI-01H | browser matrix | Chromium و Firefox روی Local CI | FAIL؛ 01D در هر دو مرورگر |

**Evidence status:** Backend Quality #52856231084 FAIL به علت یک high severity production dependency در npm audit؛ Browser #52856231065 FAIL در Chromium و Firefox روی POS-UI-01D. سناریو NOT ACCEPTED است. Staging Auth #52856231073 فقط auth harness است.

**Safety:** E2E_API_TARGET=Local CI، APP_ENV=testing، fake providers؛ بدون Staging/Production mutation، payment/SMS واقعی، migration، Cron/secret/config change یا deployment.

## Correction — PR #476 first full Browser run completed with failures (2026-12-31 03:00 +03:30)

The earlier statement that Local Browser E2E was still in progress is superseded by completed run #52856231065:
- Run result: **FAIL** on head `5dea3c0b66706c494798601882d14af1a8727c31`.
- Both Chromium and Firefox completed the scenario set, but `admin-pos-ui-invoice-creation` failed in both browsers at the persisted order contract assertion: `persisted POS UI invoice did not match the synthetic deferred/unpaid order contract`.
- After that primary scenario failure, Customer Dossier and Invoice SMS scenarios also failed because a modal overlay intercepted clicks. This is a downstream harness-state/cleanup symptom until proven otherwise; do not claim a product defect or dismiss it as harmless without reproducing and fixing isolation.
- Existing independent scenarios still logged PASS in both browsers: `pos-reorder`, `admin-catalog-crud-availability`, `customer-receipt-lost-response-retry`, `payment-link-amount-changed`, `payment-link-fake-callback`, `customer-checkout-idempotency`, and `customer-otp-login-and-account-profile`. The full suite nevertheless FAILS.
- Backend Quality #52856231084 also FAILS because npm production dependency audit reports `high=1 critical=0`. All preceding typecheck/unit/build/backend/MySQL gates passed. Exact vulnerable dependency/advisory is not yet identified in the retained log evidence.
- Next: inspect the persisted order's safe non-PII fields (settlement_terms, payment_status, payment_method, paid_amount, remaining_amount, total_amount and item snapshot) and the response/resource mapping; identify whether the mismatch is implementation or assertion. Then fix the actual cause, ensure modal closure and per-scenario isolation in `finally`, and separately identify/remediate the exact production dependency advisory. Do not weaken assertions, use blanket `npm audit fix`, or mark #474 complete.
