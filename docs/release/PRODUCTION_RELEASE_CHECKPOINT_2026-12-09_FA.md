# اصلاحیه وضعیت نهایی Release — 2026-12-10 (مرجع مقدم بر Snapshotهای تاریخی پایین سند)

- PR #237، #238، #239 و #240 همگی در `develop` ادغام شده‌اند. PR #240: https://github.com/telar-lab/otragh/pull/240.
- HEAD شاخه `develop` در زمان PR #240 برابر `3be9d32e2b8bd5785de3ce61eb6036ecd3bb81c0` بود؛ این مقدار SHA جاری Repository نیست. پس از PRهای مستنداتی #246 و #247، Develop HEAD در Refresh مورخ 2026-12-10 برابر `59e0292d3c8a03f98f8b68ff7249ac6f78b7a1d3` است. Source SHA بسته Production همچنان مستقل و برابر `f4f0c9c19be380e145de57523004a31ec090b365` است.
- Release فعال: Package `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` از Source `f4f0c9c19be380e145de57523004a31ec090b365`; Build Run `48371115257`; Promotion Run `48378607199`.
- Runtime/Browser/endpointهای هر دو دامنه طبق شواهد مالک بررسی شده‌اند. علت ریشه‌ای مشکل Firefox قطعی نیست.
- Baseline پیش از Deploy در 2026-12-09 در دفتر تداوم Notion برای همان دیتابیس Production (`ybvjnaiu_otragh_prod`) ثبت شده است؛ Snapshot پس از Deploy نیز در 2026-12-10 ثبت شد. مقایسه تجمیعی پنج جدول مشترک نشان می‌دهد COUNT و بازه ID کاهش نداشته‌اند. این مقایسه، پیوستگی تک‌تک رکوردها یا نبود حذف/جایگزینی متوازن را اثبات نمی‌کند؛ جزئیات و محدودیت‌ها در `docs/release/PRODUCTION_DB_POST_RELEASE_SNAPSHOT_2026-12-10_FA.md` آمده است.
- Production همچنان FROZEN / NO TOUCH؛ هیچ تغییر Production بدون مجوز مستقل انجام نشود.
- رجیستری کامل مسیرهای سرور و cPanel در `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` قرار دارد.

---

## ثبت نهایی Release — 2026-12-10

**نتیجه: RELEASE COMPLETED — با محدودیت تاریخی Data-Preservation که صریحاً ثبت شده است.**

### ادغام مستندات و وضعیت شاخه
- PR #237: CI موفق و Merge شد.
- PR #238: CI موفق و Merge شد؛ handoff و وضعیت نهایی ثبت شدند.
- PR #239: Snapshot دیتابیس Production را ثبت کرد؛ CI Run [48422235139](https://github.com/telar-lab/otragh/actions/runs/48422235139) با نتیجه SUCCESS و PR با روش Squash ادغام شد.
- Merge commit نهایی PR #239 و HEAD شاخه `develop`: `c5d1c85e468e258d49509c7852e9046c03faaf0e`.
- PR #239: [مشاهده در GitHub](https://github.com/telar-lab/otragh/pull/239).

### هویت Release مستقر
| مورد | مقدار | نتیجه |
|---|---|---|
| Source SHA | `f4f0c9c19be380e145de57523004a31ec090b365` | تأییدشده |
| Package SHA | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | تأییدشده |
| Backend CI / Build | [Run 48371115257](https://github.com/telar-lab/otragh/actions/runs/48371115257) | SUCCESS |
| Production promotion | [Run 48378607199](https://github.com/telar-lab/otragh/actions/runs/48378607199) | SUCCESS |
| cPanel deployment | لاگ ارسالی مالک در 2026-12-09 | PASS |
| Runtime / release markers / browser checks | گزارش و خروجی‌های مالک | PASS با محدودیت‌های شرح‌داده‌شده در ادامه |

### Snapshot دیتابیس پس از انتشار — 2026-12-10
| جدول | تعداد | Min ID | Max ID | قدیمی‌ترین رکورد | جدیدترین رکورد |
|---|---:|---:|---:|---|---|
| customers | 255 | 4 | 282 | 2026-10-28 14:21:11 | 2026-12-09 19:32:20 |
| orders | 502 | 1 | 507 | 2026-10-28 14:21:50 | 2026-12-09 20:27:56 |
| order_items | 1163 | 2 | 1434 | 2026-10-28 14:37:32 | 2026-12-09 20:27:56 |
| payments | 4 | 1 | 4 | 2026-12-09 19:35:44 | 2026-12-09 20:27:56 |
| sms_messages | 388 | 1 | 388 | 2026-10-28 14:21:56 | 2026-12-09 19:37:56 |

وضعیت‌های مشاهده‌شده: orders: completed=471 و voided=31؛ payments: paid=4؛ sms_messages: sent=388؛ customers: active=254 و archived=1. جمع وضعیت‌ها با تعداد ردیف هر جدول سازگار است.

### تعیین تکلیف Gate حفاظت داده
- Pre-deploy baseline: **RECORDED** در Notion در 2026-12-09 برای دیتابیس `ybvjnaiu_otragh_prod`؛ خروجی توسط مالک از phpMyAdmin ارائه شده است. زمان دقیق اجرای Query در شواهد حفظ نشده است.
- Read-only post-release snapshot: **RECORDED** در 2026-12-10 برای همان دیتابیس.
- Aggregate comparison: **VERIFIED — COUNTS NON-DECREASING** برای پنج جدول مشترک (`customers`, `orders`, `order_items`, `payments`, `sms_messages`): به‌ترتیب 254→255، 498→502، 1,154→1,163، 0→4 و 387→388.
- Row-level continuity / absence of balanced deletion-and-insertion: **NOT VERIFIED**؛ COUNT و MIN/MAX ID به‌تنهایی تمامیت هر رکورد یا عدم تغییر مقادیر را اثبات نمی‌کنند.
- بنابراین نتیجه فقط پذیرش مقایسه تجمیعی محدود است؛ ادعای کامل Data Preservation یا PASS جامع برای دیتابیس مجاز نیست.

### وضعیت نهایی و مرزهای عملیاتی
- Release مستقر و بررسی‌های ثبت‌شده تکمیل شده‌اند؛ PRهای مستنداتی مربوط به handoff، snapshot و وضعیت نهایی همگی Merge شده‌اند.
- Production از این پس **NO TOUCH** باقی می‌ماند؛ هیچ SQL write، Migration، Restore، تغییر env، Cron، Scheduler یا Queue بدون مجوز مستقل انجام نشود.
- Firefox پس از پاک‌سازی Cookies و Site Data درست شد، اما Root Cause قطعی نیست؛ Issue #192 برای E2E پروفایل گرم دنبال شود.
- SMS کمپینی/انبوه هنوز نیازمند بررسی پیکربندی خط SMS.ir و تست جداگانه است؛ این مورد در Release حاضر تأیید نشده است.
- Schedule دقیق Cron در این بررسی مستقلاً تأیید نشده؛ از تغییر آن خودداری شود.

جزئیات Snapshot: `docs/release/PRODUCTION_DB_POST_RELEASE_SNAPSHOT_2026-12-10_FA.md`.

---



## آخرین وضعیت اجرایی — 2026-12-09، پس از استقرار و بررسی مرورگر

> این بخش مرجع جاری است و هر وضعیت قدیمی‌تر در ادامهٔ این سند را که با آن تعارض دارد، supersede می‌کند.

**وضعیت:** بستهٔ Production با موفقیت روی سرور مستقر شده است. بررسی‌های HTTP/Release و دسترسی Assetها موفق‌اند. مالک تأیید کرده رابط در Chrome درست کار می‌کند و Firefox نیز پس از پاک‌کردن Cookies و Site Data دوباره درست شده است. مقایسهٔ پس از انتشارِ Baseline دیتابیس هنوز ثبت نشده؛ بنابراین پذیرش حفاظت از داده در سطح DB کامل اعلام نمی‌شود.

### هویت Release

| مورد | مقدار | نتیجه |
|---|---|---|
| Source SHA در `develop` | `f4f0c9c19be380e145de57523004a31ec090b365` | تأییدشده |
| Package SHA در `deploy/staging` و `deploy/production` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | دو شاخه دقیقاً یکسان |
| Backend CI / Build | [Run 48371115257](https://github.com/telar-lab/otragh/actions/runs/48371115257) | SUCCESS |
| Promotion | [Run 48378607199](https://github.com/telar-lab/otragh/actions/runs/48378607199) | SUCCESS؛ fast-forward دقیق |
| cPanel deploy | لاگ ارسالی مالک، `2026-12-09T19:00:57Z` | PASS؛ Package SHA دقیق |
| Poll بعدی | `2026-12-09T19:01:04Z` | همان Release از قبل مستقر بود |

### شواهد Runtime و مرورگر

- مالک خروجی‌های `/up`، `/release.json` و `/api/v1/meta` را برای هر دو دامنه `dev.otragh3.ir` و `otragh3.ir` ارسال کرد؛ هر دو `Application up` و metadata یکسان گزارش کردند.
- هر دو `release.json`، Source SHA برابر `f4f0c9c19be380e145de57523004a31ec090b365`، ref برابر `develop` و Build Run برابر `48371115257` را گزارش کردند.
- در GitHub، `public/index.html`، `public/release.json` و `release-manifest.json` در دو شاخهٔ بسته یکسان‌اند. `public/index.html` به `/assets/index-CJKYvL-O.js` و `/assets/index-C5fQdItV.css` اشاره می‌کند؛ مالک تأیید کرد URL فایل JS در هر دو دامنه باز می‌شود.
- مالک گزارش کرد Chrome بدون مشکل کار می‌کند. Firefox ابتدا رفتار قدیمی/نامطلوب داشت؛ پس از پاک‌کردن Cookies و Site Data، Firefox نیز درست شد.
- این بازیابی، **اثبات علت ریشه‌ای نیست**؛ چون Cookies و Site Data هم‌زمان پاک شدند، نمی‌توان مشخص کرد عامل دقیق Cookie، Storage یا Cache بوده است.
- بررسی کد بستهٔ Production نشان می‌دهد `routes/web.php` پوستهٔ SPA را با `Cache-Control: no-store, no-cache, must-revalidate` و `Pragma: no-cache` می‌فرستد؛ `public/.htaccess` همین سیاست را برای `index.html` و `release.json` حفظ می‌کند و فقط Assetهای fingerprinted را immutable cache می‌کند.
- میدل‌ور `SuppressUnauthenticatedSessionCookie` نیز در بستهٔ Production وجود دارد و Cookie نشست/XSRF را از پاسخ‌های فاقد کاربر احرازشده حذف می‌کند. تست‌های متناظر در سورس شامل `SpaShellCacheTest` و `SessionCookieStabilityTest` هستند و CI دقیق Source سبز بوده است.
- در درخت فعلی Repository فایل پیاده‌سازی Service Worker پیدا نشد؛ این مشاهده به‌تنهایی وضعیت ثبت‌شده در پروفایل مرورگر را اثبات نمی‌کند.

### وضعیت Gateها

| Gate | وضعیت |
|---|---|
| Source CI، Package و manifest | PASS |
| Promotion به `deploy/production` | PASS |
| استقرار واقعی cPanel روی Package SHA | PASS |
| `/up`، `/release.json` و `/api/v1/meta` در هر دو دامنه | PASS — خروجی مالک |
| دسترسی Asset JS در هر دو دامنه | PASS — تأیید مالک |
| نمایش/رفتار مرورگر Chrome | PASS — گزارش مالک |
| نمایش/رفتار Firefox پس از پاک‌سازی Site Data | PASS — گزارش مالک |
| آزمون تکرارپذیر Firefox روی پروفایل گرم قبل/بعد Deploy | FOLLOW-UP — Issue #192 |
| مقایسهٔ read-only Baseline دیتابیس پس از Deploy با Baseline پیش از Deploy | PENDING — نیازمند phpMyAdmin مالک |

### مرزهای عملیاتی و اقدام بعدی

- هیچ Migration جدید، SQL write، Restore، تغییر Cron، Scheduler، Queue، private `.env` یا تست واقعی پرداخت/پیامک در این بررسی انجام نشد.
- Cron اصلی Production طبق دستور ارسالی مالک و لاگ Deploy تأیید شده است؛ Schedule آن در این checkpoint مستقلاً تأیید نشده است. Scheduler و Queue دست‌نخورده باقی می‌مانند.
- `rsync` روی هاست موجود نبود و اسکریپت از fallback اعتبارسنجی‌شدهٔ `cp` استفاده کرد.
- پیام `SMSIR_LINE_NUMBER is required for campaign SMS` فقط نیازمندی SMS کمپینی/انبوه است؛ Invoice Verify SMS به آن خط نیاز ندارد. SMS کمپینی هنوز جداگانه تست/تأیید نشده است.
- اقدام باقی‌مانده برای بستن کامل Data-Preservation Gate: اجرای همان Queryهای aggregate فقط‌خواندنیِ Baseline در Runbook روی دیتابیس Production و مقایسه با مقادیر پیش از Deploy. هیچ دادهٔ شخصی یا خروجی حساس در چت/GitHub/Notion ثبت نشود.
- در صورت تکرار مشکل Firefox، آن را با Issue #192 و تست E2E پروفایل گرم پیگیری کنید؛ پاک‌سازی Site Data راهکار دائمی/قابل تحویل به کاربران محسوب نمی‌شود.

---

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
