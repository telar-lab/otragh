# رجیستری زیرساخت، سرور و عملیات Otragh — نسخه 1.0

**Snapshot:** 2026-12-10  
**منابع:** مستندات Repository در develop، نمونه‌فایل‌های Deploy، اسکریپت‌های cPanel، موجودی Cron ارائه‌شده توسط مالک در 2026-12-04 و لاگ Deploy Production در 2026-12-09.

> این سند مرجع مسیرها و اطلاعات عملیاتی شناخته‌شده است؛ دسترسی مستقیم و زنده به cPanel ادعا نمی‌شود. اطلاعات خصوصی/Secret عمداً در آن درج نشده‌اند.

## 1) قوانین قطعی دسترسی و امنیت

- cPanel این هاست طبق تأیید مالک **Terminal/SSH قابل استفاده ندارد**. از مالک دستور Shell، SSH، خروجی CLI، DevTools، Console، Network، HAR، Cookie یا Header نخواهید.
- رابط‌های در دسترس: **File Manager، Git Version Control، Cron Jobs، phpMyAdmin (Queryهای مجاز read-only)، GitHub Actions UI**.
- اجرای اسکریپت‌های سرور فقط از طریق Workflow/Cron از پیش پیکربندی‌شده است. اگر UI راهی برای کاری ندارد، محدودیت دسترسی را صریح اعلام کنید.
- phpMyAdmin فقط برای Queryهای read-only مصوب است. Migration دستی، UPDATE/DELETE/ALTER یا اصلاح مستقیم داده ممنوع، مگر طرح و مجوز مستقل.
- رمزها، Tokenها، کلیدهای خصوصی، مقادیر واقعی .env، API Key، اطلاعات بانکی و Merchant ID در GitHub، Notion، Issue، PR، چت یا لاگ ثبت نشوند.
- Production و deploy/production همواره **FROZEN / NO TOUCH** هستند مگر مجوز مستقل و صریح مالک.
- ادغام PR به develop به‌تنهایی به معنی انتشار Staging یا Production نیست.

## 2) هاست و دامنه‌ها

cPanel account home: `/home/ybvjnaiu`

| مورد | Staging | Production |
|---|---|---|
| URL | `https://dev.otragh3.ir` | `https://otragh3.ir` |
| Document root / PUBLIC_PATH | `/home/ybvjnaiu/dev.otragh3.ir` | `/home/ybvjnaiu/otragh3.ir` |
| APP_ROOT | `/home/ybvjnaiu/otragh-app` | `/home/ybvjnaiu/otragh-production-app` |
| cPanel Git clone | `/home/ybvjnaiu/repositories/otragh-backend` | `/home/ybvjnaiu/repositories/otragh-production` |
| deploy branch | `deploy/staging` | `deploy/production` |
| Private deploy config | `/home/ybvjnaiu/.config/otragh/backend-deploy.env` | `/home/ybvjnaiu/.config/otragh/production-deploy.env` |
| Laravel shared env | `/home/ybvjnaiu/otragh-app/shared/.env` | `/home/ybvjnaiu/otragh-production-app/shared/.env` |
| Shared storage | `/home/ybvjnaiu/otragh-app/shared/storage` | `/home/ybvjnaiu/otragh-production-app/shared/storage` |
| Release archive | `/home/ybvjnaiu/otragh-releases/backend` | `/home/ybvjnaiu/otragh-releases/production` |
| Active release pointer | `APP_ROOT/current` | `APP_ROOT/current` |

محیط‌ها نباید APP_ROOT، document root، storage، env، DB، Release directory یا Cron config مشترک داشته باشند.

## 3) معماری Deploy روی cPanel

طبق بررسی مالک در Git Version Control در 2026-11-26، دو clone وجود داشته‌اند: `otragh-backend` روی `deploy/staging` و `otragh-production` روی `deploy/production`. Clone مستقل Frontend و Cron مستقل آن در هاست تأیید نشده است.

**توپولوژی رسمی فعلی:** Workflow رسمی Backend، React/Vite SPA را build و همراه Laravel در یک بسته منتشر می‌کند. بنابراین هر محیط یک Runtime یکپارچه SPA + Laravel دارد. برای این هاست clone یا Cron جداگانه Frontend ایجاد نکنید. شاخه deploy/frontend در GitHub نگهداری می‌شود، اما publisher مستقل آن برای توپولوژی فعلی غیرفعال/تاریخی است.

## 4) نقشه فایل‌های Repository

| مسیر | کاربرد |
|---|---|
| `AGENTS.md` | Delivery Law و قوانین الزامی Agentها |
| `README.md` | ورودی و معرفی پروژه |
| `docs/AI_CONTEXT.md` | مرجع دانش و وضعیت Agent |
| `docs/ROADMAP.md` | نقشه راه محصول |
| `docs/CHANGELOG.md` | تاریخچه تغییرات |
| `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md` | پروتکل تحویل بین دستیارها |
| `docs/operations/OWNER_ACCESS_GUIDE_FA.md` | راهنمای اقدامات مجاز مالک در cPanel |
| `docs/operations/CPANEL_CRON_INVENTORY.md` | Command و Schedule شش Cron ثبت‌شده |
| `docs/operations/PRODUCT_OPERATING_MODEL_FA.md` | مدل عملیاتی محصول و اولویت‌ها |
| `docs/deployment/CPANEL_BACKEND.md` | راهنمای اصلی Deploy Backend و cPanel |
| `docs/deployment/CPANEL_FRONTEND.md` | مسیر تاریخی Frontend مستقل؛ برای هاست فعلی اجرا نشود |
| `docs/backend/openapi.yaml` | قرارداد API |
| `backend/.env.example` | فهرست و توضیح متغیرهای محیطی Backend |
| `.env.example` | نمونه تنظیمات Frontend |
| `ops/cpanel/backend-deploy.env.example` | نمونه تنظیم Deploy Staging |
| `ops/cpanel/production-deploy.env.example` | نمونه تنظیم Deploy Production |
| `docs/release/PRODUCTION_RELEASE_CHECKPOINT_2026-12-09_FA.md` | گزارش انتشار Production |
| `docs/release/PRODUCTION_DB_POST_RELEASE_SNAPSHOT_2026-12-10_FA.md` | Snapshot دیتابیس Production |

### نقشه کد

- `src/`: React + TypeScript SPA و رابط‌های Store/Admin/POS.
- `backend/`: Laravel API، منطق دامنه، Middleware، مدل‌ها، سرویس‌ها، Migration، Seeder و تست PHP.
- `backend/routes/`: مسیرهای API/Web.
- `backend/database/migrations/`: تغییرات Schema؛ فقط از Release pipeline.
- `backend/tests/`: تست‌های PHPUnit.
- `public/`: فایل‌های عمومی، SPA و سیاست Cache.
- `ops/ci/`: تست، package و publish artifact.
- `ops/cpanel/`: poll/deploy، queue، scheduler و prune.
- `.github/workflows/`: GitHub Actions.
- `docs/`: معماری، تصمیم‌ها، عملیات، پرداخت و Release.

## 5) فایل‌های خصوصی سرور

این فایل‌ها روی cPanel هستند؛ نسخه واقعی‌شان نباید Commit شود:

| مسیر | کاربرد |
|---|---|
| `~/.config/otragh/backend-deploy.env` | مسیرهای Staging، PHP/Git binary، Lockها، Health URL، Release path |
| `~/.config/otragh/production-deploy.env` | تنظیم مستقل Deploy Production |
| `~/otragh-app/shared/.env` | Laravel env خصوصی Staging |
| `~/otragh-production-app/shared/.env` | Laravel env خصوصی Production |
| `~/.gitconfig`, `~/.git-credentials` | فقط اگر HTTPS credential helper فعال باشد؛ Token محدود و read-only |
| `~/.ssh/` | فقط در صورت Deploy Key؛ کلید خصوصی فقط روی سرور و خارج از مخزن |

نمونه‌های امن Git: `ops/cpanel/backend-deploy.env.example`، `ops/cpanel/production-deploy.env.example`، `backend/.env.example`. مقادیر واقعی APP_KEY، DB_PASSWORD، SMSIR_API_KEY، ZIBAL_MERCHANT_ID، Tokenها، رمز Admin و اطلاعات بانکی در اسناد ثبت نشوند.

## 6) مسیرهای مهم سمت سرور

### Staging

- Repository: `/home/ybvjnaiu/repositories/otragh-backend`
- Deploy config: `/home/ybvjnaiu/.config/otragh/backend-deploy.env`
- Shared env: `/home/ybvjnaiu/otragh-app/shared/.env`
- Shared storage: `/home/ybvjnaiu/otragh-app/shared/storage`
- Current symlink: `/home/ybvjnaiu/otragh-app/current`
- Public root: `/home/ybvjnaiu/dev.otragh3.ir`
- Releases: `/home/ybvjnaiu/otragh-releases/backend`
- Logs: `/home/ybvjnaiu/logs/otragh-backend-deploy.log`, `otragh-backend-prune.log`, `otragh-backend-scheduler.log`, `otragh-backend-queue.log`
- Locks: `/home/ybvjnaiu/tmp/otragh-backend-pull.lock`, `otragh-backend-apply.lock`, `otragh-backend-scheduler.lock`, `otragh-backend-queue.lock`

### Production

- Repository: `/home/ybvjnaiu/repositories/otragh-production`
- Deploy config: `/home/ybvjnaiu/.config/otragh/production-deploy.env`
- Shared env: `/home/ybvjnaiu/otragh-production-app/shared/.env`
- Shared storage: `/home/ybvjnaiu/otragh-production-app/shared/storage`
- Current symlink: `/home/ybvjnaiu/otragh-production-app/current`
- Public root: `/home/ybvjnaiu/otragh3.ir`
- Releases: `/home/ybvjnaiu/otragh-releases/production`
- Logs: `/home/ybvjnaiu/logs/otragh-production-deploy.log`, `otragh-production-prune.log`, `otragh-production-scheduler.log`, `otragh-production-queue.log`
- Locks: `/home/ybvjnaiu/tmp/otragh-production-pull.lock`, `otragh-production-apply.lock`, `otragh-production-scheduler.lock`, `otragh-production-queue.lock`

### Binary و ابزارها

- PHP binary نمونه Deploy: `/opt/cpanel/ea-php84/root/usr/bin/php` (PHP 8.4).
- Git binary نمونه Deploy: `/usr/local/cpanel/3rdparty/bin/git`.
- لاگ مالک در 2026-12-09 تأیید می‌کند rsync روی هاست موجود نبود و Deploy از fallback معتبر cp استفاده کرد.
- Node.js 22 و Composer 2 در GitHub Actions استفاده می‌شوند؛ اجرای Composer/npm روی cPanel جزو مسیر رسمی Deploy نیست.

## 7) Cron inventory

آخرین جدول کامل Cron که در Repository ثبت شده، Snapshot مالک در **2026-12-04** است. Command مربوط به Production poller در گزارش/لاگ مالک **2026-12-09** مجدداً تأیید شده است. این‌ها آخرین اطلاعات مستند هستند، نه مشاهده مستقیم زنده cPanel در 2026-12-10.

| محیط | Job | Schedule ثبت‌شده | Log |
|---|---|---|---|
| Staging | Backend poll/deploy + prune | `* * * * *` هر دقیقه | `otragh-backend-deploy.log` و `otragh-backend-prune.log` |
| Staging | Scheduler | `* * * * *` هر دقیقه | `otragh-backend-scheduler.log` |
| Staging | Queue worker | `* * * * *` هر دقیقه | `otragh-backend-queue.log` |
| Production | Backend poll/deploy | `* * * * *` هر دقیقه | `otragh-production-deploy.log` |
| Production | Scheduler | `1 * * * *` دقیقه ۱ هر ساعت | `otragh-production-scheduler.log` |
| Production | Queue worker | `1 * * * *` دقیقه ۱ هر ساعت | `otragh-production-queue.log` |

Commandهای کامل شش ردیف در `docs/operations/CPANEL_CRON_INVENTORY.md` هستند. برای Release Staging فقط Poller ردیف ۱ Staging کنترل می‌شود؛ Scheduler و Queue مستقل‌اند. هیچ Cron Production برای کار Staging دست‌کاری نشود. پیش از Pause، Command و Schedule اصلی حفظ و بعداً دقیقاً Restore شوند. Lock file را برای رفع «Another backend pull is active» حذف نکنید.

## 8) دیتابیس

| مورد | Staging | Production |
|---|---|---|
| DB name | `ybvjnaiu_otragh_staging` (نام کامل محتمل؛ cPanel تأیید کند) | `ybvjnaiu_otragh_prod` (در Snapshot ثبت شده) |
| DB user | `ybvjnaiu_otragh_stg` (نام کامل محتمل) | در اسناد موجود ثبت نشده |
| Host/Port | `localhost:3306` در الگوی Staging | مقدار واقعی ثبت نشده؛ حدس ممنوع |
| Engine | MySQL / InnoDB | MySQL / InnoDB |

### Production DB post-release baseline — 2026-12-10

| Table | Rows | Min ID | Max ID |
|---|---:|---:|---:|
| customers | 255 | 4 | 282 |
| orders | 502 | 1 | 507 |
| order_items | 1,163 | 2 | 1,434 |
| payments | 4 | 1 | 4 |
| sms_messages | 388 | 1 | 388 |

این اولین Baseline عددی مستند پس از Release است. Baseline قبل از Deploy موجود نیست؛ مقایسه تاریخی pre/post و اثبات عدم کاهش داده‌ها **NOT VERIFIABLE** است. Queryها و جزئیات در Snapshot اختصاصی ثبت شده‌اند. هیچ PII یا جزئیات تراکنش در اسناد وارد نشود.

## 9) Runtime و تنظیمات کلیدی

- Frontend: React + TypeScript + Vite؛ SPA داخل بسته Laravel.
- Backend: Laravel / PHP 8.4.
- DB: MySQL / InnoDB.
- Session: `SESSION_DRIVER=database`، Cookie canonical برابر `otragh-session`، Secure/HTTPOnly در HTTPS؛ Session domain دقیقاً host همان محیط.
- Cache: `CACHE_STORE=database` و جدول‌های `cache` و `cache_locks`.
- Queue: `QUEUE_CONNECTION=database`؛ Worker با `queue:work database --stop-when-empty --max-time=50 --tries=3`.
- Scheduler: `php artisan schedule:run`.
- Build CI: Node.js 22 و Composer 2.
- Timezone: `Asia/Tehran`; واحد نمایشی پول: `toman`.

نام متغیرهای کلیدی (مقادیر واقعی Secret نیستند):
- Laravel: `APP_ENV`, `APP_DEBUG`, `APP_URL`, `APP_KEY`.
- DB: `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`.
- Session/Auth: `SESSION_DRIVER`, `SESSION_COOKIE`, `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE`, `SESSION_HTTP_ONLY`, `SESSION_SAME_SITE`, `SANCTUM_STATEFUL_DOMAINS`.
- Cache/Queue: `CACHE_STORE`, `QUEUE_CONNECTION`.
- Monitoring: `OTRAGH_MONITORING_TOKEN` یا `OTRAGH_MONITORING_ALLOWED_IPS`.
- SMS.ir: `OTRAGH_SMS_DRIVER`, `SMSIR_API_KEY`, `SMSIR_OTP_TEMPLATE_ID`, `SMSIR_INVOICE_TEMPLATE_ID`, `SMSIR_PAYMENT_LINK_TEMPLATE_ID`, `SMSIR_LINE_NUMBER`, `SMSIR_WEBHOOK_SECRET`.
- Payment: `OTRAGH_PAYMENT_DRIVER`, `ZIBAL_MERCHANT_ID`, `ZIBAL_CALLBACK_URL`, `ZIBAL_ALLOWED_RETURN_HOSTS`, `OTRAGH_PAYMENT_RECONCILIATION_ENABLED`.
- Card-to-card: `OTRAGH_CARD_TO_CARD_*`.
- OTP channels: `OTRAGH_OTP_TELEGRAM_GATEWAY_*`, `TELEGRAM_GATEWAY_TOKEN`, `OTRAGH_OTP_BALE_SAFIR_*`, `BALE_SAFIR_*`, `OTRAGH_OTP_TELEGRAM_RELAY_*`.
- Staging diagnostics: `OTRAGH_DEBUG_TOKEN` فقط Staging؛ روی Production unset و Debug API باید 404 باشد.
- Release DB gate: `OTRAGH_DB_PREFLIGHT_APPROVED`, `OTRAGH_DB_PREFLIGHT_RELEASE_SHA`.

`QUEUE_CONNECTION=database` و `CACHE_STORE=database` برای هاست الزامی‌اند. Session/Cache را به file یا array تغییر ندهید. Debug Token و OTP Ops Mirror روی Production فعال نباشند. Payment reconciliation روی Production بدون Release/مجوز مستقل فعال نشود. مرجع کامل متغیرها `backend/.env.example` است.

## 10) CI/CD و اسکریپت‌ها

مسیر Backend رسمی:
1. PR و CI کیفیت.
2. Merge تأییدشده به develop.
3. اجرای دستی `.github/workflows/backend-cpanel.yml` با workflow_dispatch روی ref دقیق develop.
4. Build/Test/Secret scan در GitHub Actions.
5. ساخت بسته Laravel + vendor + SPA و fast-forward به deploy/staging.
6. Cron Staging، poll و اجرای Deploy.
7. Validate environment و DB preflight، سپس Migration، Cache warm، انتشار public و Health check.
8. Runtime identity و QC کامل Staging.
9. Production فقط Promotion دستی از Package دقیق Staging و مجوز مستقل مالک.

فایل‌های کلیدی:
- `ops/cpanel/poll-and-deploy-backend.sh`: fetch/fast-forward و اجرای deploy در صورت تغییر.
- `ops/cpanel/deploy-backend.sh`: materialize release، shared links، validation/migration/cache/health.
- `ops/cpanel/prune-backend-releases.sh`: prune نسخه‌های قدیمی.
- `ops/cpanel/run-scheduler.sh`: Scheduler.
- `ops/cpanel/run-queue-worker.sh`: Queue.
- `ops/ci/package-backend-release.sh`, `ops/ci/publish-backend-release.sh`: package/publish.
- `.github/workflows/backend-quality.yml`, `.github/workflows/backend-cpanel.yml`, `.github/workflows/promote-production.yml`.

Rollback با Release ID کامل 40 کاراکتری و اسکریپت رسمی همان محیط تعریف شده؛ جزئیات در `docs/deployment/CPANEL_BACKEND.md`. اجرای دستی Shell از مالک نخواهید. هیچ Rollback تولیدی بدون مجوز مستقل انجام نشود.

## 11) Endpointهای سلامت و عملیات

- Staging: `https://dev.otragh3.ir/up`, `/release.json`, `/api/v1/meta`, `/api/v1/health/ready`.
- Production: `https://otragh3.ir/up`, `/release.json`, `/api/v1/meta`, `/api/v1/health/ready`.
- Debug API: `/api/v1/_debug/{logs,sessions,session-trace}` فقط Staging با هدر `X-Debug-Token`; روی Production باید 404 باشد.
- هیچ Token یا خروجی شامل PII/OTP/Session/Payment secret در چت یا Issue قرار نگیرد.

## 12) Snapshot شاخه‌ها و GitHub — 2026-12-10

| Branch | HEAD |
|---|---|
| `develop` | `3be9d32e2b8bd5785de3ce61eb6036ecd3bb81c0` |
| `main` | `4384f04ef1d15c49d7907fb74c78710365d78b42` |
| `deploy/frontend` | `eaf49a524fa6bbfb6c2e0cd4daf842338d518150` |
| `deploy/staging` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` |
| `deploy/production` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` |

- deploy/staging و deploy/production روی Package SHA یکسان هستند.
- Production Package: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`، Source: `f4f0c9c19be380e145de57523004a31ec090b365`، Build Run `48371115257`، Promotion Run `48378607199`.
- Runtime/Browser و endpointها برای هر دو دامنه طبق شواهد مالک بررسی شده‌اند؛ دسترسی مستقیم به cPanel در این Snapshot ادعا نمی‌شود.
- develop HEAD فعلی را با Source SHA بسته Production اشتباه نگیرید؛ PRهای #237–#240 تغییرات مستنداتی Release بوده‌اند.
- main و develop diverged هستند: Develop **695 ahead / 16 behind**، merge-base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 **BLOCKED — DO NOT MERGE**؛ هیچ Merge مستقیم یا Force update نکنید.
- PR #234 باز است و موضوع آن handoff مستندات Staging است؛ قبل از هر تصمیم head/diff/CI آن را Refresh کنید.
- Issue #39 برای Branch protection/Required Checks باز است؛ API Branch در Snapshot نشان داد هر پنج Branch مقدار `protected=false` دارند.
- Combined commit status برای develop HEAD در زمان Snapshot `pending` بود، هرچند Check Run قابل مشاهده `Format, analyse, migrate, test` موفق بود. تا بررسی تمام status contexts، CI کلی را PASS اعلام نکنید.
- دو PR باز: #234 و #32؛ #32 Blocked است.

## 13) مواردی که عمداً مقدارشان ثبت نشده

- cPanel password، GitHub PAT، SSH private key، .git-credentials.
- APP_KEY، DB_PASSWORD، Admin password، SMS.ir API key، Zibal Merchant ID، Telegram/Bale tokens، relay/monitoring/debug tokens.
- اطلاعات بانکی/پذیرنده.
- محتوای واقعی فایل‌های .env و *-deploy.env.
- Production DB user/host واقعی، اگر از سند معتبر قابل استناد نیست.
- Cron live state در تاریخی که مالک Snapshot جدیدی نداده است.

مسیر و نام متغیر ثبت شده‌اند؛ از مالک مقدار Secret نخواهید. فقط تأیید محدود و ضروری بخواهید.

## 14) شروع کار برای هر Agent جدید

1. `AGENTS.md` و این سند را بخوان.
2. `docs/AI_CONTEXT.md` و `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md` را بخوان.
3. وضعیت Branch/PR/Issue/CI/Workflow را از GitHub Refresh کن؛ SHAهای این سند Snapshot مورخ‌اند.
4. برای سرور، این رجیستری و `docs/operations/CPANEL_CRON_INVENTORY.md` را بخوان؛ مسیرهای شناخته‌شده را دوباره از مالک نخواه.
5. هر اقدام cPanel فقط از UIهای مجاز؛ هیچ SSH/Terminal.
6. هر تغییر Deploy/Cron/DB باید Scope، Risk، Rollback، مجوز و گیت دقیق داشته باشد.
7. پایان هر مرحله: مستندات، Changelog، AI_CONTEXT، Issue/PR و Notion continuity را هماهنگ کن و Handoff کامل بساز.

## 15) منابع مرجع

`AGENTS.md`, `docs/AI_CONTEXT.md`, `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`, `docs/operations/OWNER_ACCESS_GUIDE_FA.md`, `docs/operations/CPANEL_CRON_INVENTORY.md`, `docs/deployment/CPANEL_BACKEND.md`, `ops/cpanel/backend-deploy.env.example`, `ops/cpanel/production-deploy.env.example`, `backend/.env.example`, `docs/release/PRODUCTION_RELEASE_CHECKPOINT_2026-12-09_FA.md`, `docs/release/PRODUCTION_DB_POST_RELEASE_SNAPSHOT_2026-12-10_FA.md`.
