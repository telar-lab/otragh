# گزارش وضعیت توسعه و تحویل Otragh

**تاریخ Snapshot:** 2026-12-03  
**مخزن:** telar-lab/otragh  
**شاخه توسعه:** develop  
**SHA مبنای ادغام کد Snappfood:** 63b332c7951352935e8dabce42a968812a022fc0  
**HEAD پیش از این Refresh مستندات:** fcb6676d95ae8b83e4c6eae4c51b18a5e5b71cdf (شامل Commitهای مستندسازی این گزارش و اسناد مرتبط)  
**PR اصلاح پرداخت Snappfood:** #139 — ادغام‌شده  
**وضعیت انتشار:** هیچ بسته جدیدی ساخته یا روی Staging/Production منتشر نشده است.

> CI موفق، Merge، بسته‌بندی، انتشار Staging و Runtime QC رویدادهای جداگانه‌اند.

## 1. خلاصه اجرایی

اصلاح پرداخت سفارش‌های POS اسنپ‌فود در PR #139 تکمیل، CI آن با موفقیت اجرا و در Develop ادغام شد. مانع کدنویسی این اصلاح برطرف شده است؛ اما هنوز نسخه حاوی آن به Staging منتقل نشده و رفتار Runtime روی Staging تأیید نشده است.

تصمیم قطعی مالک برای سفارش جدید Snappfood:
- نشانگر منبع سفارش: is_snappfood=true
- روش پرداخت: payment_method=online
- ارائه‌دهنده پرداخت در Payment ledger: Snappfood
- وضعیت پرداخت: Paid در زمان ثبت سفارش، با مبلغ دقیق سفارش و زمان ثبت سمت سرور
- واریز دوره‌ای پلتفرم به پذیرنده، تسویه پلتفرم است؛ نه پرداخت دوم مشتری و نه تأیید دستی هر فاکتور.
- سوابق قدیمی Snappfood با card_to_card نباید خودکار تبدیل، backfill یا دستی reconcile شوند.

## 2. PR #139 و شواهد CI

- PR #139 در 2026-12-03T04:00:38Z ادغام شد.
- SHA نهایی PR: 3d27313447e66a4c6341d957efbd9f763d5c7f38
- Merge commit و HEAD فعلی Develop: 63b332c7951352935e8dabce42a968812a022fc0
- اجرای CI: [Run #47031543591](https://github.com/telar-lab/otragh/actions/runs/47031543591)
- نتیجه CI روی SHA نهایی PR: **PASS**

شواهد Job:
- Frontend Type-check: موفق
- Frontend unit tests: 110 موفق، صفر ناموفق
- Production frontend build: موفق
- Pint: 387 فایل، موفق
- PHPStan/Larastan: موفق
- Backend tests: 346 موفق، 2,122 assertion
- MySQL/InnoDB idempotency key storage/replay: 4 تست، 22 assertion، موفق
- MySQL/InnoDB payment reservation concurrency: 1 تست، 9 assertion، موفق
- Secret scan و سایر مراحل Job: موفق

این CI روی GitHub Actions اجرا شده است؛ هیچ Migration یا تست پرداخت واقعی روی محیط عملیاتی انجام نشده است.

## 3. وضعیت شاخه‌ها و فاصله انتشار

| مرجع | SHA / وضعیت |
|---|---|
| develop | 63b332c7951352935e8dabce42a968812a022fc0 |
| PR #139 head | 3d27313447e66a4c6341d957efbd9f763d5c7f38 |
| Merge commit | 63b332c7951352935e8dabce42a968812a022fc0 |
| deploy/staging HEAD | f5229d19c58882a444b51ea32b587bbda7f8af09 |
| Staging package source ثبت‌شده | 39b326690feca1e9cc8b03f81d476cf6f2890d34 |
| main HEAD | 694403f866bbee0032293e263c086481c1d423c3 |

مقایسه‌های GitHub در زمان Snapshot:
- Develop در مقایسه با deploy/staging: **714 commit جلو و 114 commit عقب**؛ وضعیت diverged، merge-base برابر 7a2563019adff4fb4be4410c81bada949dad3f71.
- Develop در مقایسه با main: **589 commit جلو و 11 commit عقب**؛ وضعیت diverged، merge-base برابر fe48031cdb4fdd158759512e991655fcd14b2368.

این اختلاف به معنی مجوز Merge مستقیم دو شاخه نیست. Workflow رسمی Staging در Develop بسته را می‌سازد و اسکریپت انتشار، محتوای بسته را در Worktree جداگانه‌ای بر پایه deploy/staging قرار می‌دهد و سپس Commit بسته را Push می‌کند؛ بنابراین باید فقط از همین مسیر artifact-based استفاده شود، نه merge یا push دستی تاریخچه Develop. PR #32 از Develop به Main همچنان **BLOCKED — DO NOT MERGE** است.

## 4. وضعیت Staging و Release

- بسته ثبت‌شده Staging هنوز از Source SHA برابر 39b326690feca1e9cc8b03f81d476cf6f2890d34 است و اصلاح PR #139 را شامل نمی‌شود.
- آخرین Runtime PASS تاریخی مربوط به بسته قبلی است و به بسته جدید یا SHA فعلی Develop قابل تعمیم نیست.
- برای انتشار Staging باید فقط از مسیر رسمی Backend Staging workflow استفاده شود؛ push مستقیم به deploy/staging یا استفاده از publisher نامرتبط مجاز نیست.
- پیش از هر انتشار: Source SHA، Package SHA و Manifest باید تطبیق داده شوند؛ Preflight فقط‌خواندنی روی همان Release انجام شود؛ تأیید مالک باید به SHA دقیق 40 کاراکتری مقید باشد.
- در این گردش کار ابزار dispatch مستقیم در دسترس نبود؛ اقدام دستی مالک در GitHub برای workflow_dispatch لازم است.

**هیچ Deployment، Migration، تغییر Secret، تغییر cPanel، پرداخت واقعی یا عملیات روی Production انجام نشده است.**

## 5. اولویت توسعه بعدی

### P0 — Release Integrity و Staging
1. ممیزی read-only اختلاف Develop و deploy/staging و تعیین مسیر امن ساخت بسته از SHA فعلی Develop.
2. بازبینی workflow رسمی Staging، Manifest، Release ID و گیت‌های Preflight.
3. بررسی فقط‌خواندنی سازگاری دیتابیس/داده با نسخه کاندید؛ اگر پیش‌شرط‌ها برقرار نبودند، توقف و گزارش.
4. ساخت بسته از Develop با مسیر رسمی و ثبت Source SHA و Package SHA.
5. تأیید صریح مالک برای SHA دقیق و سپس انتشار جداگانه Staging.
6. Runtime identity/health verification و QC ماتریسی شامل Snappfood، Cash، Card Reader، Zibal Sandbox، Public Card-to-Card، پیامک تراکنشی، حساب مشتری، نشست و مسیرها.

### P1 — رفع موانع ادغام Main
- Issue #138: انتقال کنترل‌شده صفحه QR مسیر /255 به Develop؛ مسیر /256 نباید برگردد.
- Issue #32: بررسی 11 commit اختصاصی Main و حل Divergence؛ تا آن زمان Merge ممنوع.
- Issue #39: مالک/ادمین باید Branch Protection و Required Checks را تنظیم و راستی‌آزمایی کند.

### P2 — تکمیل پذیرش Staging
- Issue #31: منطق کد در Develop ادغام شده؛ QC روی Runtime دقیق حاوی Merge commit باقی است.
- Issue #33: Release gate باز است.
- Issues #26/#37/#56: Zibal و Payment Link فقط در Sandbox/mock بررسی شوند.
- Issues #30/#36: پیامک فقط تراکنشی و با تأیید موردی مالک روی شماره تست تحت کنترل او.
- Issues #79/#82/#83 و Issueهای نشست/امنیت: پذیرش رفتاری روی Staging با شواهد ثبت شود.

### P3 — ادامه محصول پس از عبور از Release Gate
- تثبیت POS، سفارش، فاکتور، مشتری، گزارش و تنظیمات کسب‌وکار.
- سپس توسعه مرحله‌ای Inventory & Purchasing با مدل مصرف/رسپی و اختلاف موجودی قابل توضیح.
- AI Operations پس از تثبیت داده‌ها و فرایندهای پایه؛ پیشنهادهای AI باید قابل توضیح و تحت تأیید انسانی باشند.
- توسعه چندصنفی و Multi-tenant فقط پس از اعتبارسنجی بازار و ADR مستقل.

## 6. Issueهای کلیدی

| Issue | وضعیت در زمان Snapshot |
|---|---|
| #31 Snappfood | کد در PR #139 ادغام و CI موفق؛ Staging QC باقی است |
| #33 Staging release/QC | باز؛ نیازمند Release دقیق، Preflight، تأیید مالک و QC |
| #32 Develop → Main | مسدود؛ تاریخچه Diverged |
| #138 QR /255 | باز؛ پیش‌نیاز ادغام Main، نه مانع مستقل Staging |
| #39 Branch protection | اقدام مالک/ادمین و راستی‌آزمایی لازم |
| #26/#37/#56 پرداخت آنلاین | کد یکپارچه؛ Sandbox QC باقی است |
| #30/#36 پیامک فاکتور | QC تراکنشی کنترل‌شده باقی است |
| #79/#82/#83 POS و حساب مشتری | کدهای اصلی یکپارچه؛ QC Runtime باقی است |
| #6 کمپین پیامکی | طبق تصمیم مالک Deferred؛ مانع Release فعلی نیست |

ماتریس تفصیلی: [STAGING_QC_ISSUE_MATRIX.md](../release/STAGING_QC_ISSUE_MATRIX.md)

## 7. قواعد ایمنی

- deploy/production، Production DB، cPanel، Cron و Secretهای Production: **FROZEN / NO TOUCH**.
- هیچ پرداخت واقعی، Bulk SMS، Migration عملیاتی یا اصلاح دستی داده مالی تاریخی انجام نشود.
- Snappfood legacy card_to_card backfill یا reconcile نشود.
- تأیید انتشار فقط برای SHA دقیق معتبر است؛ با تغییر SHA باید Preflight و تأیید تکرار شود.
- CI Green به معنی Staging Verified یا Production Ready نیست.
- تغییرات کد/مستندات فقط در Develop یا Branch کاری کوتاه‌عمر انجام شوند؛ Main و Production دست‌نخورده بمانند.

## 8. منابع مرجع

- [Staging QC Issue Matrix](../release/STAGING_QC_ISSUE_MATRIX.md)
- [Staging QC Runbook](STAGING_QC_RUNBOOK_FA.md)
- [Staging Release Handoff](../payments/STAGING_RELEASE_HANDOFF.md)
- [Payment System](../PAYMENT_SYSTEM.md)
- [AI Context](../AI_CONTEXT.md)
- [Roadmap](../ROADMAP.md)
- [Changelog](../CHANGELOG.md)

هر Snapshot بعدی باید تاریخ، Branch، SHA، PR، Run ID، وضعیت بسته Staging، Runtime identity و اقدام بعدی را ثبت کند. گزارش‌های قبلی حذف نشوند؛ تاریخچه شواهد حفظ شود.
