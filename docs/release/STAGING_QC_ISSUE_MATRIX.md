## چک‌پوینت معتبر انتشار Staging — ۲۰۲۶-۱۲-۰۸ (پس از PRهای #224 و #225)

این بخش مرجع وضعیت فعلی است و هر وضعیت قدیمی‌تر در ادامهٔ سند را در صورت تعارض supersede می‌کند.

### Develop و CI
- HEAD فعلی `develop`: `1ed46a0ffcf49431985268dc0294955724b8480b`.
- PR #224 ادغام شده است: placeholder شماره فاکتور پیامک لینک پرداخت اکنون `order` است تا با `#order#` قالب SMS.ir مطابقت داشته باشد؛ CI دقیق PR موفق بود.
- PR #225 ادغام شده است: گزارش‌های فروش، کالا و مشتریان در نبود فیلتر تاریخ از قدیمی‌ترین رکورد مرتبط تا امروز محاسبه می‌شوند؛ CI دقیق PR موفق بود.
- Post-merge CI روی Develop، Run [#48087701565](https://github.com/telar-lab/otragh/actions/runs/48087701565)، در حال اجراست؛ تا نتیجهٔ نهایی SUCCESS، Develop سبز نهایی اعلام نشود.
- PR #226 فقط مستندات حفاظت دادهٔ Production و این چک‌پوینت را به‌روزرسانی می‌کند؛ CI Run [#48087857812](https://github.com/telar-lab/otragh/actions/runs/48087857812) در حال اجراست.

### Staging فعلی
- بستهٔ فعلی `deploy/staging`: package SHA `f52a3ed88b152391555fb4f51ed82d9468a17ffc`.
- `public/release.json`: source SHA `8025a7d904180577fa7e545ceb69c9bbb9432c94`، source ref `develop`، build run `48067863424`.
- مالک سه پاسخ Runtime این بسته را تأیید کرده است: `/release.json` با Manifest مورد انتظار، `/up` با پاسخ Application up و `/api/v1/meta` با API v1.0.0، Asia/Tehran و تومان.
- مالک اعلام کرده تست‌های نسخهٔ فعلی Staging موفق بوده‌اند؛ با این حال بستهٔ فعلی شامل PRهای #224 و #225 نیست. پس از ساخت بستهٔ جدید باید پیامک لینک پرداخت و گزارش‌های تمام‌دوره دوباره روی همان نسخه تست شوند.
- Poller ردیف اول Staging اکنون طبق گزارش مالک به command و schedule اصلی بازگشته است. پیش از ساخت بستهٔ بعدی باید فقط همین Poller موقتاً متوقف شود؛ Scheduler، Queue و تمام Cronهای Production دست‌نخورده بمانند.

### گام‌های اجباری بستهٔ جدید Staging
1. پس از سبزشدن Post-merge CI، مالک از GitHub Actions UI، Workflow دستی `Backend CI and cPanel release` را روی ref دقیق `develop` اجرا کند.
2. Source SHA، Package SHA، build run و `public/release.json` تطبیق داده شوند.
3. دو Query preflight فقط‌خواندنی دیتابیس Staging دوباره اجرا شوند؛ هر دو باید صفر باشند.
4. در فایل خصوصی `.env` Staging، `OTRAGH_DB_PREFLIGHT_APPROVED=true` و `OTRAGH_DB_PREFLIGHT_RELEASE_SHA` به Package SHA جدید متصل شوند.
5. اگر `SMSIR_PAYMENT_LINK_ORDER_PARAM` در فایل خصوصی Staging صریحاً روی `CODE` است، آن را به `order` تغییر دهید. هیچ Secret یا محتوای فایل `.env` به اشتراک گذاشته نشود.
6. Poller Staging به command و schedule اصلی بازگردد؛ سپس هویت Runtime، سلامت API، فایل‌های واقعی SPA، پیامک آزمایشی تحت کنترل مالک و گزارش‌های تمام‌دوره دوباره بررسی شوند.

### حفاظت داده و Production
- ممیزی Migrationهای فعلی، مسیرهای `up()` را در حد افزودن ستون/جدول/ایندکس و Backfillهای کنترل‌شده ارزیابی کرده است؛ دستور حذف رکوردهای کسب‌وکار یا Reset در مسیر انتشار مشاهده نشده است. اسکریپت Deploy از `migrate --force` استفاده می‌کند و Seeder/Prelaunch Reset اجرا نمی‌کند.
- راهنمای کامل Backup، Baseline، دو Query preflight، مقایسهٔ پس از انتشار و Rollback فقط در سطح برنامه در `docs/release/PRODUCTION_DATA_PRESERVATION_RUNBOOK_FA.md` ثبت شده است.
- کنترل نمایش تاریخچه: فهرست مشتریان به‌صورت پیش‌فرض مشتریان آرشیوشده/ناشناس‌سازی‌شده را مخفی می‌کند و UI فعلی برای بارگذاری مشتریان سقف ۱۰٬۰۰۰ رکورد دارد؛ گردآوری سفارش‌ها نیز در سقف ۱۰٬۰۰۰ رکورد خطای مجموعهٔ ناقص می‌دهد. Baseline Production باید این سقف‌ها را بررسی کند؛ اگر تعداد بیشتر بود، اصلاح صفحه‌بندی پیش از Promotion الزامی است.
- پیش از هر Promotion باید Backup واقعی و Baseline فقط‌خواندنی از Production تهیه شود؛ دو Query preflight روی دیتابیس Production نیز باید جداگانه صفر باشند و approval به Package SHA نهایی متصل شود.
- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند. هیچ Promotion یا Deploy بدون دستور صریح مالک انجام نشود.
- در Workflow ساخت بسته، `VITE_PAYMENT_LINKS=true` و `VITE_ONLINE_PAYMENT=true` هستند و Promotion همان Artifact Staging را به Production می‌برد؛ تصمیم مالک دربارهٔ فعال‌ماندن این دو قابلیت در Production هنوز لازم است.

### PRها، Branchها و موارد Deferred
- PR #202 به‌عنوان checkpoint مستنداتی قدیمی و superseded بسته شد؛ PRهای #224 و #225 ادغام شده‌اند؛ PR #226 در انتظار CI است.
- PR #32 از `develop` به `main` همچنان **BLOCKED — DO NOT MERGE** است. HEAD فعلی Main برابر `94bfdebc9966c99af99c36c67932b9b44c134d2c` و HEAD فعلی Develop برابر `1ed46a0ffcf49431985268dc0294955724b8480b` است؛ مقایسهٔ فعلی ۶۸۴ کامیت جلوتر برای Develop و ۱۴ کامیت اختصاصی Main را نشان می‌دهد. تفاوت Zarinpal در Main و Zibal در Develop مانع Merge کورکورانه است.
- پنج شاخهٔ اصلی: `main`، `develop`، `deploy/frontend`، `deploy/staging` و `deploy/production`. تعداد شاخه‌های فهرست‌شده ۱۶۳ است و فیلد `protected` برای شاخه‌های اصلی `false` گزارش شده؛ Branch Governance در Issue #39 باز می‌ماند.
- موارد صریحاً Deferred این Release: Issue #6 و Issue #174. Issueهای دیگر فقط پس از تطبیق معیار پذیرش اختصاصی و ثبت شواهد بسته شوند.
- هیچ Branch قدیمی بدون بررسی ancestry، وضعیت PR و اطمینان از نبود کار باز حذف نشود؛ ابزار اتصال فعلی حذف Git Ref را پشتیبانی نمی‌کند.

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

## دروازه‌های اجباری Staging
1. بسته تازه فقط از workflow رسمی manual روی ref دقیق develop ساخته شود.
2. source SHA، package SHA، build run و manifestها تطبیق داده شوند.
3. دو DB preflight فقط‌خواندنی اجرا شوند و هر دو count صفر باشند.
4. approval خصوصی به همان package SHA متصل و poller Staging به command/schedule اصلی بازگردانده شود.
5. Runtime release marker، /release.json، /up، /api/v1/meta، Cache-Control و assetهای واقعی SPA بررسی شوند.
6. تمام جریان‌های کاربردی و Issueهای باز بر اساس معیار پذیرش اختصاصی، با شواهد ثبت شوند.

مواردی که بدون شاهد نباید PASS شوند: Desktop/laptop QA؛ پرداخت end-to-end شامل callback/server verification/settlement/reconciliation؛ anomaly نشست مشاهده‌شده؛ Issueهای باز checkout، SMS، Snappfood، POS، customer-account، filters/cache/reload و responsive Admin tabs.

---

## Latest authoritative checkpoint — 2026-12-06 (Staging #146 runtime identity and mobile smoke)

This section supersedes earlier release/runtime status statements below wherever they conflict.

- Develop HEAD: `1ff748a288e23055334a16c0139675a5665cfde2`.
- Backend CI and cPanel release workflow #146 / run `47576082332`: **SUCCESS** on exact `develop` SHA.
- Current `deploy/staging` package SHA: `d2df8b106554f206f086fefc98bc570c5abc8954`.
- `public/release.json` reports source SHA `1ff748a288e23055334a16c0139675a5665cfde2`, source ref `develop`, run `47576082332`, built at `2026-12-05T22:19:49Z`.
- Owner reports both read-only Staging DB preflight counts zero, private approval bound to the exact package SHA, and Staging Cron Poller row 1 restored to its original command and `* * * * *` schedule.
- Owner supplied runtime `/release.json`, `/up` healthy response, and `/api/v1/meta` API v1.0.0 / Asia-Tehran / toman. These confirm backend identity/health from owner-supplied responses; active cPanel release marker and exact served frontend asset hashes are not independently verified.
- Owner-reported mobile smoke PASS: repeated Admin login/logout/re-login; Admin data load; invoice and customer creation; invoice SMS send; payment-link creation and opening the actual gateway page; categories/menu items; invoice form selections retained after refresh; customer login, storefront order creation and current account data.
- Payment was **not completed**. Gateway link/redirect/page opening is PASS; charge, callback, server-side verify, settlement and reconciliation remain **NOT TESTED**.
- One `session is not valid` message appeared once on login; refresh/retry succeeded and repeated later tests did not reproduce it. Mark **one-off anomaly / unreproduced / cause unknown**. Do not claim fixed or confirmed defect; use automated auth/session tests and monitor.
- Desktop/laptop QA is **PENDING**.
- No Issue is closed by this generic smoke alone. Each Issue remains governed by its own acceptance criteria and evidence.

### Mandatory automated quality policy

- No new feature, bug fix, refactor or configuration change may be merged into `develop` or published to Staging without appropriate automated tests and green CI on the exact SHA.
- Test-first is mandatory. Regression tests must reproduce Bugs; Feature acceptance tests must exist before implementation.
- CI must run for every PR and every Push to `develop`, without path filters. Staging packaging must run quality gates before publishing.
- No skipping/removing/weakening tests, assertions, security gates or dependency audits to force green CI.
- All agents must read `AGENTS.md` and `docs/operations/QUALITY_GATE_POLICY_FA.md`, implement and run tests themselves, and record exact run/SHA evidence.
- Agents must not routinely ask the owner to inspect F12, Console, Network, HAR, cookies or tokens. Use automated tests, Playwright, API tests, safe Staging diagnostics and sanitized logs first.
- Issue #39 remains the Owner/Admin dependency to enable and verify required status checks in branch protection/rulesets. Until enabled, CI runs on all PRs/Develop pushes, but GitHub merge blocking is not technically guaranteed.

### Current acceptance boundaries

- Gateway creation/redirect: PASS; actual payment/settlement: NOT TESTED.
- Mobile smoke: owner-reported PASS for listed flows; desktop: PENDING.
- One-off session anomaly: monitor, no diagnosis or fix claim.
- PR #32 remains BLOCKED — DO NOT MERGE until Main-only history is reconciled.
- Production and `deploy/production` remain FROZEN / NO TOUCH.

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

## 2026-12-04 — Issue #109 isolated test and migration implementation

- CI #720 on PR #167 head `42b93adfb5f750230b750471ed17db65d104e0aa`: **347 passed / 1 failed**. The sole failure was the dedicated clean-database test because `sales_channels` was empty and `storefront` was missing. Existing tests passed, so this is isolated red evidence.
- PR #167 adds migration `2026_12_04_000001_seed_required_sales_channels.php` using insert-ignore semantics for `storefront` and `pos`; existing records, names and active/inactive flags are preserved. Rollback intentionally retains these system reference rows.
- Dedicated tests now cover both channels, customer storefront order creation with `online`, `pos`, and `cash`, and migration idempotency/preservation of a customized inactive channel.
- PR #167 head `8345d33fc45b0f601d7beeaff8ef8130f520af4d`; CI #721 / `47332192333` is in progress at this snapshot. No pass claimed.
- Cross-reference correction: the four owner-reported defects are #158, #159, #160 and **#109**. GitHub Issue #43 is the separate online-checkout payment lifecycle and remains related but distinct.
- No live Staging DB, deployment, cPanel/Cron, payment/SMS or Production operation.

---

## 2026-12-04 — Current CI status for owner-reported Staging defects

The following three code fixes are merged and CI-green on Develop, but are **not yet in the live Staging package** and remain open for owner runtime retest:

| Issue | Code / CI evidence | Owner Staging acceptance still required |
|---|---|---|
| #158 Dashboard date filter | PR #161 merged at `6324500d32c6ddfd3d1cb52a7b486987cfdf1473`; PR CI #710 and Develop CI #711 PASS. | Verify exact single Solar day, inclusive custom range, explicit Apply behavior, and counts/list using the same applied range. |
| #159 Unavailable menu items | PR #164 merged at `26fd795a553408d48896b0e96672a29b463a3757`; PR CI #712 and Develop CI #713 PASS. | Unavailable item remains editable in Admin, is excluded from public/POS ordering, and returns after re-enable without recreation. |
| #160 Admin tab strip | PR #165 merged at `36b7410fcd4574a56b777c3fe7c934c1d56393a4`; PR CI #714 and Develop CI #716 PASS. | Confirm no vertical scrollbar at desktop/mobile widths while horizontal scroll, reorder, close and keyboard focus remain functional. |
| #109 Storefront order creation | Existing checkout integrated; owner reports all methods fail before order creation. | Trace common request/service failure and verify exactly one order for cash/POS/online; payment start remains a separate online step. |

Laravel dependency security gate: PR #163 merged v13.45.0 at `760ecfc39d9c71fac2ff55af33dad5bbcd4d699f`; exact PR CI #708 and Develop CI #716 PASS. Live Staging is still old package SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`; no new release or owner package-SHA approval exists.

Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment/SMS, DB mutation, migration, Cron or cPanel action is authorized by this checkpoint.

---

## 2026-12-04 — Owner-reported Staging defects and remediation queue

The owner reports that most tested areas appear to work, with the following exceptions. These remain open until exact-code CI and owner Staging retest evidence are recorded:

| Issue | Defect | Required Staging acceptance |
|---|---|---|
| [#158](https://github.com/telar-lab/otragh/issues/158) | Dashboard date selection leaked active orders/pending counts from outside the selected window; date inputs lacked an explicit Apply action. | Single date equals exactly one Asia/Tehran business day; custom range is inclusive and requires both valid dates plus «اعمال فیلتر»; counts and visible rows share the same applied range. |
| [#159](https://github.com/telar-lab/otragh/issues/159) | Unavailable menu items disappeared from Admin because App reused the public available-only catalog. | Unavailable item remains visible/editable in Admin, is excluded from public storefront and POS ordering, and can be re-enabled without recreating it. |
| [#160](https://github.com/telar-lab/otragh/issues/160) | Open Admin tab strip displayed a small vertical scrollbar. | No vertical scrollbar at supported viewport sizes; horizontal overflow, drag/reorder, close and focus remain functional. |
| [#109](https://github.com/telar-lab/otragh/issues/109) | Owner reports storefront order creation fails for online, physical card-reader and cash methods before payment initiation. | Reproduce and trace exact failing request/validation layer; all three methods create one order, with online payment initiation remaining a separate subsequent step. |

All fixes must be developed on short-lived branches targeting develop, test-first, and released only through the approved Staging artifact/preflight/exact-SHA approval flow. The current live Staging package does not contain these follow-up fixes. No real payment/SMS or Production operation is authorized. Production and deploy/production remain FROZEN / NO TOUCH.

---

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
# Staging Issue Acceptance Matrix

**Snapshot:** 2026-12-03  
**Develop baseline at branch point:** `0dc325f4667f216baafd54f49d9c7e502149ab84`  
**Release authority:** [Issue #33](https://github.com/telar-lab/otragh/issues/33)

This document separates code delivery from runtime acceptance. A merged PR and green CI do not prove that the same code is deployed or verified on Staging.

## Executive status

- Issues #20–#29 have substantial implementation integrated into `develop`; they should not be reimplemented. Their remaining work is primarily Staging/runtime acceptance.
- #6 is explicitly deferred by the owner. Campaign UI/dry-run/confirm-send remains as-is; real SMS.ir bulk activation is future work and not a current release blocker.
- #30 implementation is integrated; transactional SMS behavior still requires the controlled Staging QC described below.
- #31 remains open for Staging acceptance. PR #139 is merged into develop at `63b332c7951352935e8dabce42a968812a022fc0`; final PR head `3d27313447e66a4c6341d957efbd9f763d5c7f38` passed CI Run #47031543591 (110 frontend tests; 346 backend tests / 2122 assertions; Pint/PHPStan; Type-check/Build; MySQL idempotency 4/22 and payment concurrency 1/9). Current Staging package source does not include this merge. Runtime QC remains blocked until the exact merged SHA is packaged and verified.
- #130 and #132 are closed as not planned because they were based on the superseded assumption that Snappfood customer payment had not yet been received.
- PR #131 is closed without merge. Its explicit manual-confirmation endpoint, extra reconciliation workflow and related UI must not be merged or deployed.
- PR #129 merged into `develop` as `39ed8a9e9dbec5e008027fb6ea80090fbd7bd89c` after full CI run #46921411021 passed. This enables payment UI flags in the backend Staging build only; it does not dispatch a release.
- PRs #134–#137 are documentation-only updates merged before this correction. The Snappfood code correction branches from Develop `0dc325f4667f216baafd54f49d9c7e502149ab84`; current branch is `fix/snappfood-online-provider-payment`.
- Current `deploy/staging` package source remains `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain PR #139. The prior 2026-12-01 runtime PASS applies only to its earlier package and is not transferable.
- No Staging package/deployment was performed by these documentation updates. Production remains FROZEN / NO TOUCH.

## Issue matrix

| Issue | Owner | Implementation / evidence | Disposition | Remaining acceptance |
|---|---|---|---|---|
| [#6 Campaign SMS](https://github.com/telar-lab/otragh/issues/6) | Qolzam | Campaign UI/code supports recipient selection, dry-run, confirmation and per-recipient tracking per source audit. | **Deferred — future phase; not a current blocker.** | No further UI/API work now. Real SMS.ir bulk line, credit, provider configuration and live delivery verification are postponed. No campaign/bulk sends during current QC. |
| [#20 Admin session](https://github.com/telar-lab/otragh/issues/20) | Qolzam | PRs #119/#120 merged; CI #46711907555 passed. Admin-only 14-day rolling remember cookie and environment validation implemented. | **Code complete; Staging runtime QC pending.** | Verify private env uses database sessions, exact APP_URL-scoped SESSION_DOMAIN, matching SANCTUM_STATEFUL_DOMAINS, secure cookie attributes, 24-hour persistence and restart/deploy persistence. Do not expose or alter private env. |
| [#21 Order/POS idempotency](https://github.com/telar-lab/otragh/issues/21) | Qolzam | PR #80/#121 merged; CI #46715193095 passed. Customer order creation commits atomically; payment start is separate. | **Code complete; Staging QC pending.** | Same-key replay, changed-payload conflict, concurrent POS/customer submissions, quote single-use and separate payment initiation via Sandbox/mock. |
| [#22 Admin login rate limits](https://github.com/telar-lab/otragh/issues/22) | Qolzam | PR #122 merged; CI #46717797782 passed. Per-IP/account limits and generic 429/Retry-After implemented. | **Code complete; Staging security QC pending.** | Verify shared DB cache, 10 requests/min/IP, 5 failed attempts per normalized identifier+IP/15 min, 10 per identifier across IPs/hour, IP rotation resistance, Retry-After and successful-login reset. |
| [#23 OTP abuse protection](https://github.com/telar-lab/otragh/issues/23) | Qolzam | PR #96 merged; CI #46490948382 passed. Phone/IP limits, locks, cooldown, verification cap, 429/Retry-After and encrypted async Admin recovery delivery implemented. | **Code complete; Staging queue/provider QC pending.** | Verify database queue/cache, worker/Cron execution and lock storage; then owner-controlled transactional OTP QC to test numbers only. No campaign or customer bulk SMS. |
| [#26 Zibal payment core](https://github.com/telar-lab/otragh/issues/26) | Qolzam | Integrated through PR #64 and follow-ups #78/#121/#127; CI #45876253668, #45973024342, #46715193095 and #46908479864 recorded. | **Code integrated; Sandbox matrix pending.** | Verify non-secret Sandbox-mode indicator; Payment Link and Online Checkout Request→redirect→callback→server Verify; duplicate/early/late callbacks, timeout/unknown, amount mismatch, Inquiry, reconciliation/manual review, ownership and reporting. Scheduler stays disabled. No real-money charge. |
| [#27 Orders list/summary](https://github.com/telar-lab/otragh/issues/27) | Qolzam | PR #123 merged; CI #46888509317 passed (338 backend tests / 2,000 assertions plus frontend/security/MySQL gates). | **Code complete; Staging API QC pending.** | Tehran-day boundaries, stable ordering, pagination metadata, customer/date filters, list/detail contract and summary totals against controlled fixtures. |
| [#28 Customer search/stats](https://github.com/telar-lab/otragh/issues/28) | Qolzam | PR #126 merged; CI #46907569464 passed. Normalized Persian/Arabic text/digits, phone normalization, substring search, pagination and ledger summaries integrated. | **Code complete; Staging database/search QC pending.** | Target DB engine/collation, migration/backfill, Persian/Arabic and phone variants, immediate appearance of new web customers, pagination and financial-summary consistency. |
| [#29 Dashboard range=all](https://github.com/telar-lab/otragh/issues/29) | Qolzam | PR #125 merged; CI #46891140503 passed (339 backend tests / 2,008 assertions plus frontend/security/MySQL gates). | **Code complete; Staging dashboard QC pending.** | Compare all/default/today/yesterday/7d/30d/custom against controlled data and verify Asia/Tehran boundaries. |
| [#30 Invoice SMS persistence](https://github.com/telar-lab/otragh/issues/30) | Qolzam | PRs #78/#88 integrated; CI #46442918444 passed. Latest status, last success timestamp, success count, failed-resend preservation, sent/unsent filters and pagination covered by source/tests. | **Code complete; transactional SMS QC pending.** | Verify persistence/list/detail/filter/pagination with mocks or dry-run; confirm operator-click-only dispatch. Real SMS only to owner-controlled test numbers with explicit per-test approval; no campaign/bulk sends. |
| [#31 Snappfood payment classification](https://github.com/telar-lab/otragh/issues/31) | Qolzam | PR #139 merged at `63b332c7951352935e8dabce42a968812a022fc0`; final PR-head CI Run #47031543591 passed: 346 backend tests / 2122 assertions, 110 frontend tests, Pint/PHPStan, Type-check/Build, MySQL idempotency 4/22 and payment concurrency 1/9. | **Implementation and CI complete; Staging runtime QC pending.** | Package exact merged SHA, verify runtime identity, then QC Snappfood online/provider/Paid-at-order-time and regression-test Cash/Card Reader/Zibal/public Card-to-Card. No historical backfill. |
| [#130 ADR-019 settlement correction](https://github.com/telar-lab/otragh/issues/130) | Qolzam | Owner clarification established that the assumed Snappfood manual bank-confirmation lifecycle does not match the business process. | **Closed as not planned 2026-12-02.** | No endpoint, manual reconciliation UI, reconcile attempt or legacy ledger audit is required for Snappfood. |
| [#132 Legacy ledger audit](https://github.com/telar-lab/otragh/issues/132) | Qolzam | Audit proposal depended on the superseded assumption that previous Snappfood Paid rows might be false settlements. | **Closed as not planned 2026-12-02.** | No historical Production query, export, correction or backfill is required. |
| [#33 Staging release/QC](https://github.com/telar-lab/otragh/issues/33) | Release gate | Authoritative exact-SHA release sequence. PR #129 is merged into `develop`; owner accepted #31; #130/#132 are no longer blockers. | **Open — release and behavioral QC pending.** | Verify current source/package/runtime SHAs; perform exact-SHA read-only DB preflight; obtain owner approval bound to the exact `deploy/staging` SHA before any action that can publish to the Staging runtime; then run the remaining controlled QC. |

## Additional open issue triage — 2026-12-02

The following issues are implementation-integrated or operationally scoped; their remaining acceptance is primarily controlled Staging/runtime verification unless noted.

| Issue | Current evidence / disposition | Remaining work |
|---|---|---|
| [#36 Invoice SMS failure](https://github.com/telar-lab/otragh/issues/36) | Staging SMS service is owner-confirmed active; PR #129 preserves its configuration. This does not prove the specific invoice-SMS template/provider path is healthy. | Controlled owner-approved invoice SMS test; sanitized provider result and persisted attempt. No secrets/full phone numbers; no bulk sends. |
| [#37 Zibal provider](https://github.com/telar-lab/otragh/issues/37) | Zibal Request/Verify/Inquiry implementation integrated through PR #64 and follow-ups; the old Zarinpal mismatch premise is resolved. | Confirm Sandbox mode safely; full Payment Link and Online Checkout Request to redirect to callback to Verify matrix. |
| [#39 Branch protection](https://github.com/telar-lab/otragh/issues/39) | Secret scan/self-test exists in CI. Branch protection/ruleset enforcement cannot be verified through current connector permissions (403). | Repository owner/admin must inspect Settings → Rules/Rulesets and configure/verify PR, required checks and force-push restrictions for long-lived branches. |
| [#41–#43 Payment Links / Online Checkout](https://github.com/telar-lab/otragh/issues/41) | Backend persistence/admin lifecycle, public token access/Zibal verification and customer-owned online checkout are integrated through the payment-core PR chain. | Staging Sandbox: token privacy/expiry/disable, amount lock, ownership, Payment Link and Online Checkout round-trips, callback idempotency and invoice/account state. |
| [#49–#51 D1 payment core](https://github.com/telar-lab/otragh/issues/49) | Atomic active-payment reservation, callback inbox/deduplication, sticky review-required handling, dry-run/manual reconciliation commands and opt-in scheduler are integrated. | Staging callback/concurrency/retry/reconciliation command QC. Scheduler remains disabled; no Cron/environment change without separate approval. |
| [#56 Payment method choice](https://github.com/telar-lab/otragh/issues/56) | Zibal and public Card-to-Card invoice-link paths are integrated; public Card-to-Card receipt stays pending_review. | Staging verification of both choices, privacy, amount binding, approval/idempotency and Sandbox Zibal behavior. Snappfood is a separate online/Snappfood-provider flow. |
| [#79 POS draft lifecycle](https://github.com/telar-lab/otragh/issues/79) | PR #81 merged; core refresh restoration was owner-observed on Staging. | Verify successful-submit clear, same-key retry after ambiguous failure, explicit reset, logout/admin isolation and route navigation. |
| [#82 POS tender states](https://github.com/telar-lab/otragh/issues/82) | PR #85 merged; Cash/Card Reader ledger and method labels integrated. Owner clarified Snappfood is online/Snappfood and not card-to-card. | Staging QC across Cash, Card Reader, Snappfood, public Card-to-Card review, Zibal, reports and filters. |
| [#83 Customer account/payment](https://github.com/telar-lab/otragh/issues/83) | PRs #94/#95 merged; public link settlement sync and customer session-switch isolation integrated. | Staging QC for invoice paid-state, non-payable settled links, account history, cross-customer isolation and session switching. |
| [#97 Invoice edit reasons](https://github.com/telar-lab/otragh/issues/97) | PR #100 merged; Persian/English/mixed Unicode reasons and distinct validation/non-editable/409 errors covered by CI. | Staging invoice-edit walkthrough; exact original intermittent failure still not reproduced. |
| [#109 Checkout validation](https://github.com/telar-lab/otragh/issues/109) | PR #117 merged with quote-bound terms version and structured validation errors. | Verify the original Staging checkout flow with Sandbox/mock and sanitized evidence; no real charge. |
| [#111 Protected deep links](https://github.com/telar-lab/otragh/issues/111) | PR #112 merged; customer/Admin safe return destinations and role checks integrated. | Staging direct URL, refresh, login restoration, wrong-role and unknown-route QC. |
| [#114 Hierarchical route policy](https://github.com/telar-lab/otragh/issues/114) | PR #118 merged; /admin/** and /account/** inherit policy while unregistered routes remain 404. | Staging route matrix verification. |
| [#115 Payment return URL](https://github.com/telar-lab/otragh/issues/115) | PR #127 merged; approved invoice return destination is preserved through reservation reuse and both callback outcomes. | Staging Sandbox success/failure callback redirect QC. |

## Repository integration and governance

- PR #139 is merged to `develop` at `63b332c7951352935e8dabce42a968812a022fc0`. PR #32 remains open from `develop` to `main` and is BLOCKED: current comparison reports Develop 589 commits ahead and 11 behind Main, with merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. Main-only commits, including direct PaymentReturnUrl commit 694403f..., must be inventoried and deliberately reconciled before any Main integration. Do not merge or force-update Main.
- Issue #138 is open to preserve the `/255` QR landing page in Develop before any Main integration; `/256` must not be reintroduced.
- PRs #98 and #108 were closed as stale/superseded; their relevant release/runtime evidence was preserved in PR #136.
- #39 remains owner/admin-action blocked. Successful CI is not a substitute for enforced branch rules.

## Required release sequence

1. Do not merge PR #131; it is closed without merge because its manual-confirmation workflow is not part of the accepted product behavior. PR #139 is now merged to Develop; next gate is exact-SHA Staging release and controlled runtime QC.
2. PR #129 is merged at `39ed8a9e9dbec5e008027fb6ea80090fbd7bd89c`; its CI passed on the exact PR head. PR #139 is merged at `63b332c7951352935e8dabce42a968812a022fc0`; exact PR-head CI Run #47031543591 passed.
3. Build the package using the approved backend Staging publisher only. The historical standalone frontend publisher is not the approved Staging publisher.
4. Verify package source SHA, package SHA and manifest; perform exact-release read-only DB preflight.
5. Obtain explicit owner approval bound to the exact 40-character `deploy/staging` SHA. Approval is not reusable for a different SHA.
6. Only then perform separately authorized Staging deployment. Verify `release.json`, `/up`, `/api/v1/meta`, runtime identity and health.
7. Run controlled QC for the still-open feature/security issues as applicable. For Snappfood, first merge the focused Issue #31 correction and verify that the exact Staging runtime SHA contains it; only then test Online / provider Snappfood / Paid-at-order-time and confirm no manual bank confirmation. Transaction SMS remains operator-initiated/test-number-only; Zibal remains Sandbox/mock-only; no campaign sends.
8. Keep Production FROZEN / NO TOUCH. No real-money payment, Production DB operation or historical ledger correction is included.

## Status vocabulary

- **Code complete:** implementation is integrated into Develop and supported by CI evidence.
- **Staging QC pending:** live runtime behavior has not been demonstrated on the currently deployed Staging SHA.
- **Release blocker:** publishing before resolution would violate an accepted product, financial or security contract.
- **Deferred:** owner explicitly postponed the work; it is outside this release's acceptance scope.

This matrix is a control document, not deployment authorization. Update it only with evidence tied to exact PR heads, merge commits, package SHAs and Staging runtime observations.

## Current state correction after PR #139 merge — 2026-12-03

This section supersedes earlier statements in this matrix that PR #139 is open or that its CI/review/merge are still pending.

- Issue #31 implementation PR #139 is **MERGED** into develop at 63b332c7951352935e8dabce42a968812a022fc0 (PR head 3d27313447e66a4c6341d957efbd9f763d5c7f38).
- Exact PR-head CI Run #47031543591 is **PASS**: 110 frontend tests; 346 backend tests / 2,122 assertions; Pint 387 files; PHPStan; frontend type-check/build; MySQL/InnoDB idempotency 4 tests / 22 assertions; payment reservation concurrency 1 test / 9 assertions.
- Issue #31 is now **implementation complete / Staging runtime QC pending**, not an unmerged PR. QC must confirm new Snappfood POS orders as online, provider Snappfood, Paid at order time, immutable source marker, and no per-invoice manual reconciliation. Historical Snappfood card_to_card rows must remain unchanged.
- Current Staging package source remains 39b326690feca1e9cc8b03f81d476cf6f2890d34; it does not include PR #139. No new Staging package/deployment/runtime verification has been performed.
- Current branch comparisons: Develop vs deploy/staging is diverged (705 ahead / 114 behind); Develop vs main is diverged (580 ahead / 11 behind). Do not push directly to deploy/staging or merge PR #32 as a shortcut.
- Issue #33 remains the release authority. Exact-SHA package identity, read-only preflight, explicit owner approval, deployment and runtime verification are separate gates. Production remains FROZEN / NO TOUCH.


## Release workflow source audit — 2026-12-03

Read-only review of .github/workflows/backend-cpanel.yml and the package/publish scripts confirms that the approved workflow is manual (workflow_dispatch), restricted to ref develop, runs CI/security gates, builds a release manifest tied to github.sha and run ID, and publishes the packaged artifact by creating a worktree from the current deploy/staging branch and committing the artifact there. This is not a direct merge of Develop's source history into deploy/staging. Do not manually merge or push the divergent branch refs; use only the approved workflow and verify the resulting source/package manifests. No dispatch or deployment was performed during this review.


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


---

## 2026-12-30 — Browser E2E environment boundary (#192)

- **Local PR CI:** `.github/workflows/local-admin-browser-e2e.yml` runs the Admin SPA against a local Laravel API and per-job ephemeral MySQL. It uses synthetic Admin/customer/catalog data and fake payment/SMS drivers. This is the routine PR Browser E2E gate and does not receive Staging credentials.
- **Protected Staging E2E:** `.github/workflows/staging-admin-spa-auth-e2e.yml` remains a separate trusted-Develop workflow. PR events run syntax validation only; credentialed browser tests never execute proposed PR code.
- **What local PASS proves:** browser behavior against the exact PR SHA and local backend/frontend stack. It does not prove that the deployed Staging package has that SHA, that migrations have run there, or that live payment/SMS providers work.
- **What Staging PASS proves:** only the explicitly named scenario against the exact deployed Staging package and protected credentials. It does not imply full product QC or Production acceptance.
- Failure screenshots from Local CI may be uploaded only when they contain synthetic test data. No raw HAR, Cookie, Session/XSRF Token, OTP, Authorization Header, PII or Playwright Trace may be retained.
- Current #192 local workflow is a first foundation tranche; invoice/customer/catalog browser lifecycle, customer OTP/account, guest-cart merge, exactly-once checkout, payment-link mock/sandbox, SMS mock and full release identity coverage remain open.
- No Staging package dispatch/deployment is authorized by this test PR. Issue #33 remains the separate owner-controlled release gate; Production remains FROZEN / NO TOUCH.

---

## 2026-12-30 — Issue #192 Customer OTP E2E and profile-boundary evidence

**Develop source SHA:** `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`

| کنترل | محیط | نتیجه | شواهد | محدوده‌ای که اثبات نمی‌شود |
|---|---|---|---|---|
| Customer OTP login/claim | Local CI, synthetic MySQL | PASS | PR #451 run #52792475829 و Local Browser #52792475683؛ post-merge Local Browser #52794380125؛ Chromium + Firefox | Runtime Staging یا OTP provider واقعی |
| Admin auth/session/recovery/logout | Protected Staging | PASS | Post-merge Staging Auth #52794380150؛ Chromium + Firefox | Full product QC، Checkout، Payment/SMS |
| Backend Quality | GitHub-hosted CI | PASS | PR #451 #52792475829؛ PR #452 #52793790511؛ post-merge #52794380035؛ 514 tests / 3,303 assertions و MySQL/InnoDB gates | Migration/deployment روی Staging |
| Local/Protected profile isolation | CI + Staging Auth | PASS | PR #452 و post-merge Staging #52794380150 | مجوز انتشار یا Production |
| Full Staging release QC | Staging | NOT RUN / NOT ACCEPTED | هیچ package جدیدی dispatch/deploy نشده است | نسخه کامل محصول و Release SHA جدید |

### رگرسیون ثبت‌شده و رفع‌شده
- Post-merge Staging Auth run #52793126617 پس از PR #451 شکست خورد؛ Admin auth/session در هر دو مرورگر موفق بود، اما Customer OTP helper به‌اشتباه در پروفایل Staging `auth-session` فراخوانی شد و Debug Token محلی می‌خواست.
- PR #452 فراخوانی Customer OTP را به Local `scenarioProfile === 'full'` محدود کرد.
- Post-merge Staging Auth #52794380150 در Chromium و Firefox PASS شد؛ لاگ sanitized نشان می‌دهد پروفایل `auth-session` فقط Admin auth/session را اجرا کرده است. Local Browser #52794380125 نیز Customer OTP را در Chromium و Firefox PASS کرد.

### وضعیت باقیمانده Issue #192
- Customer account/profile UI و account data browser coverage — OPEN.
- Storefront checkout exactly-once در مرورگر و پذیرش end-to-end — OPEN.
- Guest-cart persistence/merge فقط طبق Acceptance ثبت‌شده — OPEN.
- Payment Link + Sandbox/Mock callback، server verification و amount/idempotency — OPEN.
- SMS Mock acceptance و Firefox warm-profile release transition — OPEN.
- سایر invoice/customer/catalog و release-identity scenarios — OPEN.

**ایمنی:** هیچ OTP/session/cookie/CSRF/Authorization/PII در artifact یا log ثبت نشده؛ هیچ SMS یا پرداخت واقعی انجام نشده؛ Staging package جدید deploy نشده؛ Production و `deploy/production` همچنان FROZEN / NO TOUCH. این بخش صرفاً evidence مربوط به سناریوهای نام‌برده است و جایگزین Full Product QC یا Issue #33 نیست.
