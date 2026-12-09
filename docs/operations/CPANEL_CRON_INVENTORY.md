> **مرجع مسیرها و اطلاعات سرور:** برای APP_ROOT، document root، shared env/storage، deploy config، repository clone، log/lock paths، دیتابیس، endpointها و قوانین دسترسی به `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` مراجعه کنید. مسیرهای شناخته‌شده را دوباره از مالک نخواهید؛ فقط در صورت شواهد تغییر یا نیاز به تأیید زنده cPanel، درخواست محدود مطرح کنید.
>
> **Snapshot زمانی:** موجودی کامل شش Cron از cPanel مالک در 2026-12-04 ثبت شده؛ Production poller command در 2026-12-09 با لاگ Deploy مجدداً تأیید شده است. زمان‌بندی‌ها آخرین مقادیر مستند هستند، نه مشاهده مستقیم زنده cPanel در 2026-12-10. هیچ Cron در مرحله Release نهایی تغییر داده نشده است.

## 2026-12-09 — پس از انتشار Production: Runtime و مرورگر بررسی شد

این یادداشت وضعیت Runtime را نسبت به checkpoint قبلی تکمیل می‌کند؛ هیچ Cron یا زمان‌بندی در این بررسی تغییر نکرد.

- Package فعال مورد انتظار و مستقرشده: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`؛ Source: `f4f0c9c19be380e145de57523004a31ec090b365`.
- لاگ ارسالی مالک: Deploy موفق در `19:00:57Z` و Poll بعدی `already deployed` در `19:01:04Z`.
- مالک خروجی‌های `/up`، `/release.json` و `/api/v1/meta` را برای هر دو دامنه ارسال کرد؛ Release identity یکسان است.
- فایل JS fingerprinted با نام `index-CJKYvL-O.js` از هر دو دامنه قابل بازشدن گزارش شد.
- Chrome درست بود؛ Firefox پس از پاک‌کردن Cookies و Site Data نیز درست شد. این صرفاً بازیابی مشاهده‌شده است؛ علت دقیق پاک‌سازی‌شده بین Cookie/Storage/Cache تفکیک نشده است.
- Production package دارای SPA shell no-store در `routes/web.php`، سیاست no-store برای `index.html` و `release.json` و immutable caching برای Assetهای fingerprinted در `public/.htaccess` است؛ میدل‌ور جلوگیری از بازنویسی کوکی نشست احرازنشده نیز در package وجود دارد.
- هیچ تغییری در Cron command یا schedule انجام نشد. Command اصلی Production از مالک تأیید شده، اما schedule در این checkpoint مستقلاً تأیید نشده است. Scheduler و Queue دست‌نخورده‌اند.
- Server deployment، Release identity و Browser/HTTP acceptance بر اساس شواهد مالک PASS هستند. مقایسهٔ Baseline دیتابیس پس از Deploy هنوز PENDING است؛ فقط Queryهای read-only مصوب Runbook در phpMyAdmin مجازند.
- SMS کمپینی همچنان به `SMSIR_LINE_NUMBER` نیاز دارد و جداگانه تأیید نشده؛ Invoice Verify از آن نیاز مستقل دارد.

---

## 2026-12-09 — Production poller restored and deployment completed (owner-provided log)

This checkpoint supersedes the earlier 2026-12-09 statement that Production deploy Cron was disabled. The owner supplied the restored command and the subsequent execution log.

- Production deploy Cron command was confirmed by the owner as:
  ```bash
  OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-production-deploy.log 2>&1
  ```
- This is the Production poller, not the Staging poller. Its configured path, private config-file path and dedicated Production log match the historical Production inventory below.
- The owner-provided log records successful deployment of Package SHA `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` at `2026-12-09T19:00:57Z`; the subsequent poll at `19:01:04Z` reports the same Release is already deployed.
- The deploy script used the validated `cp` fallback because `rsync` is not installed on the host.
- Earlier attempts logged validation failures for required `CACHE_STORE=database` and `SESSION_DRIVER=database` deploy rules; a later attempt logged `Environment validation passed (deploy rules)`. Do not infer the exact private configuration change or record environment-file contents.
- The log's SMS.ir notice distinguishes campaign/bulk SMS line configuration from invoice Verify SMS. Campaign SMS remains unverified even though deployment validation passed.
- Repeated `Another backend pull is active` messages indicate competing poll attempts during an active pull/deploy window. Do not delete lock files or manually run the poller to resolve this message.
- Production Scheduler and Queue were not changed as part of this deployment and must remain separate from the deploy poller.
- Server-side deployment is **PASS** for this Package SHA. Active runtime marker, HTTP health endpoints, functional smoke tests and post-deploy data baseline remain **NOT TESTED** until separately verified.

---

## 2026-12-09 — Production release preflight checkpoint (authoritative)

This entry supersedes older Production deploy-Cron instructions below wherever they conflict.

- Source SHA: `f4f0c9c19be380e145de57523004a31ec090b365`.
- Staging package SHA: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`.
- Backend CI/build run `48371115257`: SUCCESS.
- `release-manifest.json` and `public/release.json` were checked and match for source SHA, source ref `develop`, build run and build timestamp.
- Owner reports Staging QC complete and all checks OK.
- Owner executed both read-only Production payment preflight queries. `duplicate_active_order_groups = 0` and `paid_with_active_order_groups = 0`. Both checks PASS for this checkpoint.
- Production backup and SQL export were previously confirmed by the owner; do not ask for them again unless there is evidence the backup is missing, stale or unusable.
- Production promotion has **NOT RUN**. The `deploy/production` branch was previously observed on the older package; do not assume it has moved.
- Private Production `.env` approval bound to this exact Package SHA has not yet been confirmed in this checkpoint. Never request or record the contents of `.env`; ask only for a yes/no confirmation that both approval keys are set to this exact package SHA.
- The owner must manually run the official `Promote staging release to production` workflow from GitHub Actions UI using the full Package SHA after all remaining gates pass. No automatic dispatch has been performed by the assistant.
- **Production deploy Cron is intentionally disabled** (the deploy row was set to `/bin/true`). This is the current operational state and supersedes the older active Production poller command in the historical inventory below. Do not enable, replace or run it as part of this release unless a separately reviewed deployment plan and explicit owner approval authorize that exact change.
- Production Scheduler and Queue must remain untouched. Do not manually execute `ops/cpanel/poll-and-deploy-backend.sh`; do not remove locks. If a log reports `Another backend pull is active`, stop and investigate without altering the lock.
- Staging Cron inventory below is historical reference; change only the Staging poller when a release-specific step explicitly requires it, then restore its exact pre-change command and schedule. Never alter Staging Scheduler/Queue.
## 2026-12-06 — Latest Staging runtime and payment boundary

- Develop source: `1ff748a288e23055334a16c0139675a5665cfde2`; official Backend CI and cPanel release workflow #146 / `47576082332`: SUCCESS.
- Current `deploy/staging` package SHA: `d2df8b106554f206f086fefc98bc570c5abc8954`; public `release.json` source/ref/run: `1ff748a288e23055334a16c0139675a5665cfde2` / `develop` / `47576082332`.
- Owner-supplied runtime checks: `/release.json` matches expected source/build; `/up` returns `Application up`; `/api/v1/meta` returns API 1.0.0, Asia/Tehran, toman. These are owner-provided outputs, not independent cPanel marker or served-asset verification.
- Owner reports the two read-only Staging DB preflight counts were zero and private approval was bound to this exact package SHA. Staging poller row 1 was restored to its original command and `* * * * *`; do not touch Scheduler/Queue or Production Cron.
- Mobile smoke: payment-link creation and opening the actual gateway page PASS. No amount was paid; callback, server-side verification, settlement, retry/idempotency and reconciliation remain NOT TESTED. Do not mark end-to-end payment as accepted.
- Admin auth/data, invoice/customer creation, invoice SMS, category/menu creation, invoice selection persistence after refresh, customer login, storefront order creation and customer account data are owner-reported PASS on mobile.
- One transient `session is not valid` message occurred once, then did not recur after refresh/retry and repeated tests. Cause unknown; do not claim fixed. Desktop/laptop QA remains pending.
- No real payment or SMS test is authorized by this checkpoint. Use Zibal Sandbox/mocks for payment lifecycle; any real SMS requires separate explicit approval and an owner-controlled test destination.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**.
- Mandatory quality policy is documented in `docs/operations/QUALITY_GATE_POLICY_FA.md`; PR #191 adds all-PR/all-Develop CI triggers and the no-F12 automation-first rule. Issue #39 still needs Owner/Admin required-check configuration.

---

## Final pre-Staging checkpoint — 2026-12-05 (Develop CI #808 PASS; Cron inventory unchanged)

- Current Develop HEAD: `e0b726f2729858d4ace47cd7737986e46003135f`; exact PR #189 CI #807 and post-merge Develop CI #808 both passed.
- Current Staging package branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; manifest source `8f674d3516abff9c72467b3eeb04faafa6cf9838`; build run `47531045346`. The package source is eight commits behind Develop. No new package, preflight, approval or deployment has occurred.
- The six Cron commands and five-field schedules below remain the owner-supplied inventory captured 2026-12-04. No Cron change is reported. The only Staging poll/deploy job is row 1; Scheduler and Queue are separate rows. All Production rows remain FROZEN / NO TOUCH.
- Do not request repeated Cron details or screenshots unless the live cPanel listing changed. At final release handoff, control only Staging row 1 and restore its exact original schedule; do not touch Scheduler, Queue or Production.
- This is an inventory/reference update, not authorization to dispatch, deploy, run migrations, change private environment values or promote Production.

---

## Latest authoritative checkpoint — 2026-12-05 (Develop CI #806 PASS; Cron inventory unchanged)

- Current Develop HEAD: `e12f0146c8167d1c00a9497d379c31a6d7ec8e83`; exact PR #188 CI #805 and post-merge Develop CI #806 both passed.
- Current Staging package branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; manifest source `8f674d3516abff9c72467b3eeb04faafa6cf9838`; build run `47531045346`. The package source is seven commits behind Develop. No new package, preflight, approval or deployment has occurred.
- The six Cron commands and five-field schedules below remain the owner-supplied inventory captured 2026-12-04. No Cron change is reported. The only Staging poll/deploy job is row 1; Scheduler and Queue are separate rows. All Production rows remain FROZEN / NO TOUCH.
- Do not request the owner to repeat Cron details or send a screenshot unless the live cPanel listing has changed. At final release handoff, control only Staging row 1 and restore its exact original schedule; do not touch Scheduler, Queue or any Production row.
- This is an inventory/reference update, not authorization to dispatch, deploy, run migrations, change private environment values or promote Production.

---

## Latest authoritative checkpoint — 2026-12-05 (release artifact status refreshed; Cron inventory unchanged)

- Current Develop HEAD: `89faa5b0cc8b28fde27f13fa03e4f7fc1618f227`; exact PR #187 CI #799 and post-merge Develop CI #800 both passed.
- Current Staging package branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; manifest source `8f674d3516abff9c72467b3eeb04faafa6cf9838`; build run `47531045346`. The package source is six commits behind Develop. No new package, preflight, approval or deployment has occurred.
- The six Cron commands and five-field schedules below remain the owner-supplied inventory captured 2026-12-04. No Cron change is reported. The only Staging poll/deploy job is row 1; Scheduler and Queue are separate rows. All Production rows remain FROZEN / NO TOUCH.
- Do not request the owner to repeat Cron details or send a screenshot unless the live cPanel listing has changed. At final release handoff, control only Staging row 1 and restore its exact original schedule; do not touch Scheduler, Queue or any Production row.
- This is an inventory/reference update, not authorization to dispatch, deploy, run migrations, change private environment values or promote Production.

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

# cPanel Cron Inventory — Otragh Staging and Production

**Source:** Owner-supplied current cPanel Cron Jobs listing, captured 2026-12-04.  
**Purpose:** Canonical, reusable reference for all Otragh assistants and operators. Read this file before asking the owner to repeat Cron commands.

This is a private infrastructure inventory. Do not copy it outside authorized Otragh project systems. It contains paths and operational commands but no credentials or secret values.

## Staging

Repository: `/home/ybvjnaiu/repositories/otragh-backend`

### 1. Backend poll/deploy and release pruning

**Schedule:** `* * * * *` — every minute.

```bash
/bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-backend-deploy.log 2>&1; /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/prune-backend-releases.sh >> /home/ybvjnaiu/logs/otragh-backend-prune.log 2>&1
```

This is the only identified Staging poll/deploy Cron. Release pruning runs after the poll/deploy script in the same Cron command.

### 2. Scheduler

**Schedule:** `* * * * *` — every minute.

```bash
flock -n /home/ybvjnaiu/tmp/otragh-backend-scheduler.lock /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/run-scheduler.sh >> /home/ybvjnaiu/logs/otragh-backend-scheduler.log 2>&1
```

### 3. Queue worker

**Schedule:** `* * * * *` — every minute.

```bash
flock -n /home/ybvjnaiu/tmp/otragh-backend-queue.lock /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/run-queue-worker.sh >> /home/ybvjnaiu/logs/otragh-backend-queue.log 2>&1
```

## Production

Repository: `/home/ybvjnaiu/repositories/otragh-production`

### 4. Backend poll/deploy

**Schedule:** `* * * * *` — every minute.

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-production-deploy.log 2>&1
```

### 5. Scheduler

**Schedule:** `1 * * * *` — minute 1 of every hour.

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env flock -n /home/ybvjnaiu/tmp/otragh-production-scheduler.lock /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/run-scheduler.sh >> /home/ybvjnaiu/logs/otragh-production-scheduler.log 2>&1
```

### 6. Queue worker

**Schedule:** `1 * * * *` — minute 1 of every hour.

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env flock -n /home/ybvjnaiu/tmp/otragh-production-queue.lock /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/run-queue-worker.sh >> /home/ybvjnaiu/logs/otragh-production-queue.log 2>&1
```

## Operational rules

1. **Staging deploy control:** only Cron row 1 above is the Staging backend poll/deploy job. It is separate from Scheduler and Queue.
2. **Do not stop or edit** Staging Scheduler or Queue when controlling the Staging deploy poller.
3. **Production is out of scope** for Staging work. Never change the Production poller, Scheduler, or Queue as part of a Staging release.
4. If a Staging release requires pausing the poller, record its original schedule, control only the identified Staging poller, and restore exactly the original schedule after the exact-package preflight approval.
5. No Cron setting was changed when this inventory was recorded.
6. These five-field expressions are transcribed from the owner-provided cPanel listing. If the live cPanel values later differ, the live listing is authoritative and this document must be updated.
7. Do not request the owner to repeat these commands in future chats unless a configuration change is suspected or a newer cPanel listing is required.
8. Do not record credentials, tokens, environment-file contents, or other secrets in this document.

## Assistant handoff requirement

Every Otragh assistant or developer agent must:
- Read this inventory and `docs/AI_CONTEXT.md` before proposing deployment or Cron actions.
- Treat the GitHub repository as the versioned technical source and the Otragh Notion Execution Control & Continuity Log as the shared operational continuity record.
- Respect the private repository/workspace permissions. Access is available only to assistants and people whose connected accounts have authorized access.
