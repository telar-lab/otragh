# گزارش نقطهٔ کنترل انتشار Production — Otragh
تاریخ: 2026-12-09

## وضعیت کلی
**Production هنوز منتشر نشده است.** این گزارش وضعیت واقعی Gateها را ثبت می‌کند و مجوز اجرای خودکار Promotion نیست.

## شناسهٔ Release
| مورد | مقدار | وضعیت |
|---|---|---|
| Source SHA در develop | `f4f0c9c19be380e145de57523004a31ec090b365` | ثبت‌شده |
| Package SHA در deploy/staging | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | ثبت‌شده |
| Backend CI / Build Run | [48371115257](https://github.com/telar-lab/otragh/actions/runs/48371115257) | PASS |
| Source ref | `develop` | ثبت‌شده |
| Manifest تطبیق | `release-manifest.json` و `public/release.json` | PASS |
| deploy/production | نسخهٔ قبلی در آخرین بررسی | نیازمند بازبینی پیش از Promotion |

توجه: مقدار تأیید Preflight و ورودی Workflow باید **Package SHA** کامل باشد، نه Source SHA.

## گیت‌های پیش از انتشار
| Gate | نتیجه | شواهد / توضیح |
|---|---|---|
| Backup کامل Production | PASS — تأیید قبلی مالک | Backup و SQL export قبلاً تأیید شده‌اند؛ درخواست تکراری نشود مگر شواهد تغییر |
| Baseline دیتابیس | ثبت قبلی/خصوصی | فقط Aggregateهای غیرشخصی؛ خروجی حاوی دادهٔ شخصی در چت یا GitHub قرار نگیرد |
| CI روی Source SHA دقیق | PASS | Run `48371115257` |
| تطبیق Manifestها | PASS | Source SHA، ref، build run و timestamp یکسان |
| Staging QC | PASS — گزارش مالک | مالک اعلام کرده تمام مراحل Staging کامل و OK است |
| Production Query A | PASS — مقدار دقیق 0 | `duplicate_active_order_groups = 0` |
| Production Query B | PASS — مقدار دقیق 0 | `paid_with_active_order_groups = 0` |
| تأیید خصوصی .env روی Package SHA دقیق | BLOCKED / تأییدنشده | فقط تأیید بله/خیر مالک لازم است؛ هرگز محتوای فایل یا Secret درخواست نشود |
| Promotion Workflow | NOT RUN | اجرای دستی از GitHub Actions UI توسط مالک لازم است |
| Production post-deploy QC | NOT RUN | تا زمان Promotion قابل اجرا نیست |

## نتایج دقیق دو Query Production

### Query A — گروه‌های دارای بیش از یک پرداخت فعال
```sql
SELECT COUNT(*) AS duplicate_active_order_groups
FROM (
    SELECT order_id
    FROM payments
    WHERE status IN ('pending', 'redirected')
    GROUP BY order_id
    HAVING COUNT(*) > 1
) AS duplicates;
```
نتیجهٔ گزارش‌شده: **0**

### Query B — سفارش دارای پرداخت موفق و پرداخت فعال هم‌زمان
```sql
SELECT COUNT(DISTINCT active.order_id) AS paid_with_active_order_groups
FROM payments AS active
JOIN payments AS paid
    ON paid.order_id = active.order_id
WHERE active.status IN ('pending', 'redirected')
  AND paid.status = 'paid';
```
نتیجهٔ گزارش‌شده: **0**

هر دو Query فقط‌خواندنی هستند. هیچ Payment یا Order حذف یا تغییر داده نشده است.

## وضعیت Workflow و Cron
- Workflow رسمی Promotion: [Promote staging release to production](https://github.com/telar-lab/otragh/actions/workflows/promote-production.yml)
- Workflow باید با Package SHA کامل `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` اجرا شود.
- دستیار دسترسی اجرایی برای dispatch دستی این Workflow یا ورود به phpMyAdmin/cPanel ندارد؛ بنابراین اجرای آن را ادعا نمی‌کند.
- Production deploy Cron عمداً غیرفعال است و نباید خودسرانه فعال شود.
- Production Scheduler و Queue نباید تغییر کنند.
- اسکریپت Poller نباید دستی اجرا شود؛ Lock فعال نباید حذف شود.

## اقدام‌های باقی‌مانده برای همین Release
1. مالک در محیط خصوصی cPanel تأیید کند این دو مقدار در فایل خصوصی Production تنظیم شده‌اند و Package SHA دقیقاً همین مقدار است:
   ```env
   OTRAGH_DB_PREFLIGHT_APPROVED=true
   OTRAGH_DB_PREFLIGHT_RELEASE_SHA=bcf21678f2268abaea0b6fdab5a3d7e8663bc81a
   ```
   محتوای کامل `.env` یا هیچ Secret نباید ارسال شود.
2. مالک Workflow رسمی را در GitHub Actions UI با Package SHA کامل اجرا کند.
3. نتیجهٔ Workflow و SHA شاخهٔ `deploy/production` بررسی شود.
4. پس از Deploy، Release identity، Health، ورود/session، Admin، Storefront، ثبت سفارش، فاکتور، مسیرهای پرداخت مجاز و لاگ‌ها کنترل شوند.
5. Baseline فقط‌خواندنی پس از Deploy دوباره اجرا و با مقدار قبل مقایسه شود.
6. گزارش Post-deploy با PASS/FAIL/NOT TESTED تکمیل شود. تا آن زمان وضعیت Release برابر **PENDING PROMOTION** است.

## ارجاع به اسناد مرجع
- `docs/release/PRODUCTION_DATA_PRESERVATION_RUNBOOK_FA.md` — اصول حفاظت داده، Backup، Baseline، Preflight، Migration، Promotion، Post-deploy و Rollback.
- `docs/operations/CPANEL_CRON_INVENTORY.md` — وضعیت Cron، مسیرهای cPanel و محدودیت‌های عملیاتی.
- `docs/operations/QUALITY_GATE_POLICY_FA.md` — سیاست کیفیت و Gateهای CI.

## درس‌آموخته و جلوگیری از تکرار رفت‌وبرگشت
- شناسه‌های Source و Package باید از ابتدا جداگانه ثبت شوند.
- دو Query Preflight در قالب ثابت Runbook نگهداری شوند؛ در Release بعد فقط روی دیتابیس Production و Package SHA جدید اجرا شوند.
- Backup تأییدشده و اطلاعات ثابت Cron دوباره از مالک پرسیده نشوند مگر شواهد تغییر وجود داشته باشد.
- فقط ورودی‌هایی که دستیار به آن‌ها دسترسی ندارد از مالک خواسته شوند: تأیید Backup خصوصی در صورت نیاز، اجرای Query در phpMyAdmin، تأیید تنظیمات خصوصی `.env` و اجرای Workflow دستی UI.
- هر Gate دقیقاً PASS، FAIL، NOT TESTED یا BLOCKED باشد. نبود دسترسی به معنی PASS نیست.
- برای هر Release گزارش مستقل بسازید؛ گزارش‌های قدیمی را بازنویسی نکنید.


---

## Post-deploy checkpoint — 2026-12-09 19:01 UTC (Production deployment completed; runtime QC pending)

This checkpoint supersedes the earlier pre-promotion status above for the same Release.

### Exact release identity
- Source SHA (`develop`): `f4f0c9c19be380e145de57523004a31ec090b365`.
- Package SHA promoted to `deploy/production` and deployed by cPanel: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`.
- Backend CI/build run: [48371115257](https://github.com/telar-lab/otragh/actions/runs/48371115257) — PASS.
- Official Production promotion workflow run: [48378607199](https://github.com/telar-lab/otragh/actions/runs/48378607199) — PASS; `deploy/production` fast-forwarded to the exact Package SHA.
- Owner-provided Production deploy log reports `Backend deployment complete` for the exact Package SHA at `2026-12-09T19:00:57Z`; the next poll at `19:01:04Z` reports `Release ... is already deployed`.

### Deployment execution evidence
- Poller fetched `deploy/production` and fast-forwarded from the previous package to `bcf21678...`.
- Deployment validation eventually passed: `Environment validation passed (deploy rules)`.
- The log records successful execution of the pending migrations, configuration/routes/Blade cache generation, publication of public assets to `/home/ybvjnaiu/public_html`, and pruning of one old release while retaining up to four.
- Final deploy log: `Backend deployment complete: bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`.
- This is evidence of successful server-side deployment, not yet independent proof that every live HTTP endpoint and user flow is healthy.

### Warnings and retry history — retain for future diagnosis
- Earlier attempts reported environment validation failure because `CACHE_STORE` and `SESSION_DRIVER` did not meet the cPanel deploy rules. A later attempt reported validation passed. The log alone does not establish exactly what configuration change resolved the earlier failure; do not infer or document secret values.
- The log prints that `SMSIR_LINE_NUMBER` is required for SMS.ir campaign/bulk SMS and that invoice Verify SMS does not require that line. Although deploy validation subsequently passed, campaign SMS configuration/operation is not thereby verified.
- `rsync` is unavailable; the deployment script used its validated `cp` fallback.
- Repeated `Another backend pull is active` messages occurred while poll attempts overlapped the deployment/lock window. Do not remove or alter lock files in response; the final run completed successfully.
- The earlier stale package SHA `3e14a4392517576991f0b1ac05da0ded0c52fe02` was present before the poller fetched the newly promoted package. The final deployed identity is the newer exact SHA `bcf21678...`, not the stale SHA.

### Current gate status
| Gate | Status | Evidence / next action |
|---|---|---|
| Source CI and manifests | PASS | Run `48371115257`; matching manifests checked |
| Production preflight queries | PASS | Both owner-reported counts were 0 before promotion |
| Private exact-SHA approval | PASS — owner-confirmed | Exact Package SHA was approved in private Production environment |
| GitHub Production promotion | PASS | Workflow run `48378607199`; deploy branch fast-forwarded to exact SHA |
| cPanel server deployment | PASS — owner-provided log | Deployment complete at `19:00:57Z`; next poll confirms already deployed |
| Live release identity / HTTP health | NOT TESTED | Verify active release marker, `/release.json`, `/up`, and `/api/v1/meta` |
| Functional Production smoke | NOT TESTED | Verify login/session, Admin, storefront, order creation, invoice and approved payment paths; no real payment/SMS without separate approval |
| Post-deploy DB baseline comparison | NOT TESTED | Run approved read-only aggregate/row-count checks and compare with pre-deploy baseline; never expose personal data |

**Current release state: DEPLOYED TO SERVER — POST-DEPLOY RUNTIME ACCEPTANCE PENDING.** Do not label the release fully accepted until the remaining runtime, functional and data-preservation checks pass.
