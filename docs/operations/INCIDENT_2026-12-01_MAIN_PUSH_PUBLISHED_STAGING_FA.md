# حادثهٔ ۲۰۲۶-۱۲-۰۱ — انتشار خودکار بیلد `main` روی Staging

**وضعیت:** اصلاح ریشه‌ای در PR #104؛ بازیابی Staging نیازمند یک اقدام مالک روی `shared/.env` (بدون Terminal).
**دامنهٔ اثر:** محیط Staging (`dev.otragh3.ir`) — بستهٔ سرو‌شده به بیلد خط `main` عقب رفت.
**Production:** دست‌نخورده. `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` و `release.json` روی `otragh3.ir` = `e35f414e…` بدون تغییر.

---

## ۱. خلاصهٔ اجرایی

در تاریخ ۲۰۲۶-۱۲-۰۱، دو اصلاح بازبینی‌شدهٔ خط `main` (PR #103 برای پنج Advisory سیمفونی و PR #101 برای حذف فایل کامیت‌شدهٔ ناخواسته) ادغام شدند. چون نسخهٔ workflow روی شاخهٔ `main` برخلاف نسخهٔ `develop` تریگر `push: branches: [main]` داشت و خروجی آن `deploy/staging` بود، همان push یک بستهٔ **خط main** ساخت و روی `deploy/staging` منتشر کرد. Poller سمت cPanel آن بسته را fast-forward و deploy کرد؛ در نتیجه `dev.otragh3.ir` مدتی بیلد قدیمی‌تر `main` را سرو کرد.

سپس انتشار برنامه‌ریزی‌شدهٔ `develop` (workflow_dispatch روی `879680b7…`) بستهٔ جدید را روی `deploy/staging` منتشر کرد (`bd15bf2c…`)، اما Poller برای deploy آن به گیت Preflight وابسته به SHA نیاز دارد و مقدار private محیط هنوز به‌روزرسانی نشده است. بنابراین سایت تا انجام آن اقدام روی بیلد `main` باقی می‌ماند.

---

## ۲. تایم‌لاین با شاهد (UTC، ۲۰۲۶-۱۲-۰۱)

| زمان | رویداد | شاهد |
|---|---|---|
| 07:25:39 | ادغام PR #96 روی `develop`؛ HEAD = `879680b7b3038b572d2ea131486b32ca5673ade6` | GitHub merge API |
| 07:27:13 | ادغام PR #103 روی `main`؛ HEAD = `5a1b6cfa27c0501d193940f7e8df583b37dab035` | GitHub merge API |
| 07:27:16 | اجرای «Backend CI and cPanel release» با event=`push` روی `main` (run `46598471714`) | GitHub Actions — `conclusion: success` |
| 07:27:21 | ادغام PR #101 روی `main`؛ HEAD = `78180ff7c2db43d3e466be0859c1de5e254fccbe` | GitHub merge API |
| 07:28:11 | زمان ساخت بستهٔ `main` | `dev.otragh3.ir/release.json` → `built_at` |
| 07:28:20 | پایان موفق run `46598471714` (پکیج `main` روی `deploy/staging`) | GitHub Actions |
| 07:29:42 | انتشار بستهٔ `develop` روی `deploy/staging`؛ HEAD = `bd15bf2cc25448656458b057112fd8da852d8b36` (source `879680b7…`) | run `46598548275` — `success` |
| 07:33Z | `release.json` روی `dev.otragh3.ir` = `source_commit 5a1b6cfa…`, `source_ref main`, `build_run_id 46598471714` | درخواست HTTP 200 |

`/up` و `/api/v1/meta` روی Staging در همین بازه HTTP 200 برگرداندند؛ یعنی سرویس بالا بود، اما کد سرو‌شده بیلد `main` بود و نه بستهٔ `develop`.

---

## ۳. ریشهٔ فنی (چرا رخ داد)

1. نسخهٔ `.github/workflows/backend-cpanel.yml` روی `main` قدیمی‌تر از `develop` است و تریگر زیر را دارد:
   ```yaml
   on:
     push:
       branches:
         - main
   ```
   همراه با `env.DEPLOY_BRANCH: deploy/staging` و بدون گارد `github.ref`.
2. بستهٔ ساخته‌شده از `main` شامل نسخهٔ قدیمی `ops/cpanel/deploy-backend.sh` و `EnvironmentValidator` است که گیت Preflight مبتنی بر SHA را ندارد؛ به همین دلیل Poller آن را بدون Preflight deploy کرد.
3. نسخهٔ `develop` فقط `workflow_dispatch` دارد و Job را به `refs/heads/develop` محدود می‌کند؛ بنابراین توسعهٔ عادی Staging هرگز از `main` منتشر نمی‌شد.
4. مستندات قبلی فقط گفته بودند «workflow روی `main` با `develop` یکسان نیست و flagهای پرداخت را فعال نمی‌کند»؛ این نکته که همان workflow **روی push منتشر می‌کند** مستند و محافظت نشده بود.

---

## ۴. اصلاح ریشه‌ای

- PR #104 (`fix(ci): never publish Staging from a main push`) روی `main`:
  - حذف کامل تریگر `push`.
  - باقی‌ماندن `workflow_dispatch` + افزودن `if: github.ref == 'refs/heads/develop'` تا حتی dispatch دستی از `main` هم منتشر نکند.
  - هیچ تغییری در stepها، flagها، مسیر انتشار یا محیط‌ها انجام نشده است.
- پس از ادغام این PR، هر push/merge روی `main` دیگر نمی‌تواند `deploy/staging` را حرکت دهد.

---

## ۵. بازیابی Staging (فقط با UI مالک — بدون Terminal)

بستهٔ درست `develop` هم‌اکنون روی `deploy/staging` آماده است: `bd15bf2cc25448656458b057112fd8da852d8b36` (source `879680b7b3038b572d2ea131486b32ca5673ade6`). برای deploy آن:

1. **پیش‌نیاز دیتابیس (read-only در phpMyAdmin، فقط Staging):** دو Query راهنمای مالک در [`OWNER_ACCESS_GUIDE_FA.md`](OWNER_ACCESS_GUIDE_FA.md) اجرا شود؛ هر دو نتیجه باید صفر باشد. هیچ رکوردی ویرایش نشود.
2. **cPanel → File Manager → `otragh-app/shared/.env`:** فقط این دو مقدار به‌روزرسانی شود (مقادیر در چت/Git/Notion نوشته نشوند):
   - `OTRAGH_DB_PREFLIGHT_APPROVED=true`
   - `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=bd15bf2cc25448656458b057112fd8da852d8b36`
3. **تأیید پیش‌نیازهای Queue/Cache:** `QUEUE_CONNECTION=database` و `CACHE_STORE=database` (الزام `EnvironmentValidator` جدید برای Job رمزنگاری‌شدهٔ OTP ادمین و قفل‌های مشترک). در صورت متفاوت بودن، deploy جدید در همان مرحلهٔ validation متوقف می‌شود.
4. Cron «Staging backend poll/deploy» فعال بماند؛ در اجرای بعدی، `deploy/staging` را fast-forward و بستهٔ `develop` را deploy می‌کند.
5. **تأیید:** `https://dev.otragh3.ir/release.json` باید `source_commit: 879680b7…` و `source_ref: develop` برگرداند؛ سپس `/up` و `/api/v1/meta` بررسی شوند.

اگر مرحلهٔ ۲ انجام نشود، Poller هر دقیقه تلاش می‌کند و در validation متوقف می‌شود؛ **این حالت به معنی deploy موفق نیست** و سایت روی بیلد `main` می‌ماند.

---

## ۶. وضعیت‌ها

| مورد | وضعیت |
|---|---|
| شناسایی ریشه (تریگر push روی main) | PASS — شاهد: run `46598471714` با event=`push` |
| اصلاح workflow روی main | PR #104 (Draft نیست) — در انتظار CI/ادغام |
| بستهٔ `develop` روی `deploy/staging` | PASS — `bd15bf2c…` (run `46598548275`، success) |
| deploy بستهٔ `develop` روی Staging | BLOCKED — نیازمند مقدار Preflight با SHA دقیق `bd15bf2c…` |
| بازگشت `release.json` به source `develop` | NOT TESTED تا اجرای مرحلهٔ ۵ |
| Production | PASS (بدون تغییر) — `deploy/production` = `68ca2ec9…` |
| آزمون رفتاری UI روی Staging | NOT TESTED |

---

## ۷. اقدامات پیشگیرانهٔ باقی‌مانده

- محافظت شاخه‌ها (Issue #39) هنوز فعال نیست؛ `main` و `deploy/production` از API قابل نوشتن‌اند (403 برای Ruleset). فعال‌سازی فقط از UI مالک ممکن است.
- پیشنهاد: نام‌گذاری جدا برای workflowهای Staging/Production و بازبینی دوره‌ای هم‌سانی نسخهٔ workflow در `main` و `develop`.
- پیشنهاد: در `promote-production.yml` گارد صریح SHA بماند و هیچ Promotion بدون Preflight انجام نشود.
