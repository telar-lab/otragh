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
> - PR #140 هنوز Open و غیرقابل Merge گزارش شده است (`mergeable=false`, `mergeable_state=dirty`). Head آن `9de6bb22bc855038405dbdc47d00f2476e7b9b9e` و CI خودش در Run #47032844222 موفق است؛ با این حال Branch آن با Develop فعلی Diverged است و محتوای آن در وضعیت فعلی قابل Merge مستقیم نیست. CI سبز، جایگزین تطبیق تاریخچه و Review نیست.
> - PR #141 برای همسان‌سازی مستندات و قواعد تداوم باز است؛ Head جاری آن باید از فیلد PR در GitHub خوانده شود؛ از ثبت SHA خودارجاعی در این سند پرهیز شده است. این PR فقط 8 فایل مستندات را تغییر می‌دهد و هیچ Application Code ندارد. CI مربوط به backend-quality برای آن اجرا نشده، چون Path Filter فعلی فایل‌های عمومی docs را پوشش نمی‌دهد؛ این وضعیت را PASS تلقی نکنید.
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
# گزارش وضعیت توسعه و تحویل Otragh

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
