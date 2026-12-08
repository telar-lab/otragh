# گزارش استقرار Production اتراق — 2026-12-08

> این سند گزارش واقعی تلاش استقرار در ۸ دسامبر ۲۰۲۶ و راهنمای تکرار آن است. هیچ رمز، توکن، کلید خصوصی یا مقدار محرمانه‌ای نباید در این فایل یا Git ثبت شود.
>
> وضعیت در زمان ثبت: شاخهٔ Production ارتقا یافته، اما Release جدید هنوز فعال نشده است. اجرای Migrationها و Health Check نهایی تأیید نشده‌اند.

## 1) خلاصهٔ وضعیت

- مخزن: `telar-lab/otragh`
- دامنهٔ Production: `https://otragh3.ir`
- شاخهٔ انتشار: `deploy/production`
- شاخهٔ مبنا: `deploy/staging`
- SHA بستهٔ Release موردنظر: `3e14a4392517576991f0b1ac05da0ded0c52fe02`
- SHA سورس ثبت‌شده در Release Manifest: `eb0fe8ac4637f81b0e5ed512101546b004545f50`
- Workflow بسته‌بندی موفق: run `48096473349`
- در بررسی قبلی، Production و Staging هر دو روی SHA بستهٔ بالا قرار گرفتند؛ لاگ هاست نیز `Already up to date` را نشان داد.
- این به معنی فعال‌شدن Release روی دامنه نیست.

## 2) معماری و مسیرهای واقعی cPanel

این حساب cPanel فاقد Terminal/SSH است. عملیات هاست باید از cPanel File Manager، Cron Jobs، Git Version Control و phpMyAdmin انجام شود. وابستگی‌سازی Composer و ساخت Frontend در GitHub Actions انجام می‌شود، نه روی هاست.

| مورد | مسیر/مقدار |
|---|---|
| Repository clone برای Production | `/home/ybvjnaiu/repositories/otragh-production` |
| Branch | `deploy/production` |
| Deploy config | `/home/ybvjnaiu/.config/otragh/production-deploy.env` |
| Application root | `/home/ybvjnaiu/otragh-production-app` |
| Shared environment | `/home/ybvjnaiu/otragh-production-app/shared/.env` |
| Shared storage | `/home/ybvjnaiu/otragh-production-app/shared/storage` |
| Releases | `/home/ybvjnaiu/otragh-releases/production` |
| Domain document root | `/home/ybvjnaiu/public_html` |
| PHP CLI | `/opt/cpanel/ea-php84/root/usr/bin/php` |
| Git executable | `/usr/local/cpanel/3rdparty/bin/git` |
| Deploy log | `/home/ybvjnaiu/logs/otragh-production-deploy.log` |
| Apply lock | `/home/ybvjnaiu/tmp/otragh-production-backend-apply.lock` |
| Pull lock | `/home/ybvjnaiu/tmp/otragh-production-backend-pull.lock` |

مقادیر تأییدشدهٔ فایل deploy config:
- `APP_ROOT="$HOME/otragh-production-app"`
- `PUBLIC_PATH="$HOME/public_html"`
- `DEPLOY_BRANCH="deploy/production"`
- `SHARED_ENV_PATH="$APP_ROOT/shared/.env"`
- `SHARED_STORAGE_PATH="$APP_ROOT/shared/storage"`
- `HEALTHCHECK_URL="https://otragh3.ir"`
- `RELEASES_PATH="$HOME/otragh-releases/production"`
- `KEEP_RELEASES=4`

فایل config واقعی فقط روی هاست بماند و permission آن محدود (ترجیحاً 0600) باشد. نمونهٔ قابل ثبت در Git، `ops/cpanel/production-deploy.env.example` است؛ مسیرهای نمونه ممکن است نیازمند تطبیق با مسیر واقعی document root باشند.

## 3) Cronهای Production

Cron انتشار Production به‌طور موقت غیرفعال شده است؛ مقدار فعلی فرمان آن `/bin/true` است. تا رفع خطای preflight/validation آن را فعال نکنید.

فرمان اصلی پس از تأیید نهایی باید از config مستقل Production استفاده کند:

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-production-deploy.log 2>&1
```

Cronهای Production Scheduler و Queue Worker جدا هستند و در این رخداد تغییر داده نشده‌اند. Cronهای Staging نیز نباید برای انتشار Production استفاده شوند.

نکتهٔ مهم: Poll هر دقیقه اجرا می‌شود، درحالی‌که materialize کردن Release ممکن است بیش از یک دقیقه طول بکشد. در صورت overlap، خطای `Another backend pull is active` از lock محافظتی می‌آید. Lock را دستی حذف نکنید؛ ابتدا Cron انتشار را متوقف و سپس علت/فرآیند فعال را بررسی کنید.

## 4) نسخهٔ پشتیبان و وضعیت دیتابیس پیش از انتشار

دیتابیس Production: `ybvjnaiu_otragh_prod`

پشتیبان کامل cPanel:
- فایل: `backup-12.8.2026_19-56-46_ybvjnaiu.tar.gz`
- محل نسخهٔ محلی تأییدشده: `/Users/quy/Downloads/backup-12.8.2026_19-56-46_ybvjnaiu.tar.gz`
- حجم حدود 223 MB؛ آزمون `gzip -t` موفق بود.
- نسخهٔ سروری پس از دانلود حذف شد تا فضای هاست آزاد شود؛ نسخهٔ محلی حفظ شده است.

خروجی SQL جداگانه:
- `~/Downloads/otragh-production-pre-release-2026-12-08.gz`
- حجم حدود 419 KB؛ آزمون gzip موفق؛ دیتابیس مقصد در header همان Production بود.

Baseline ثبت‌شده:
- 42 جدول و 6,369 ردیف در مجموع.
- مشتریان: 254
- سفارش‌ها: 498
- اقلام سفارش: 1,154
- تاریخچهٔ وضعیت سفارش: 1,117
- پیامک‌ها: 387
- کاربران: 33
- audit_logs: 1,838
- idempotency_keys: 942
- payments: 0
- payment_attempts: 0
- payment_webhook_events: 0
- migrations: 28

Preflight فقط خواندنی، تمام 14 بررسی را پاس کرد:
- رکورد پرداخت موجود: صفر
- گروه پرداخت فعال تکراری: صفر
- سفارش دارای پرداخت paid و active هم‌زمان: صفر
- پیامک‌های متصل به سفارش: 387 از 387
- پیامک با order ناموجود: صفر
- گروه تکراری SMS order_id: صفر
- پیامک موفق فاکتور: 387؛ ناموفق/سایر: صفر
- کانال‌های storefront و pos موجود: هر دو
- idempotency key طولانی‌تر از 128: صفر
- Migration قبلی مربوط به SMS order_id اعمال شده بود.

جدول‌های `sessions`، `cache` و `cache_locks` نیز در دیتابیس Production وجود دارند. این بررسی‌ها مجوز حذف/بازنویسی داده‌ها نیستند.

## 5) Migrationهای موجود در Release موردنظر

در مقایسه با نسخهٔ Production قبلی، 16 مسیر Migration تغییر کرده‌اند: یک Migration اصلاح‌شده و 15 Migration جدید. موضوعات اصلی:
- ارتباط SMS با سفارش و اصلاح ایندکس آن
- منبع مشتری و کانال‌های فروش
- چرخهٔ عمر پرداخت، تلاش مجدد و callback
- لینک پرداخت و رخدادهای callback
- پرداخت کارت‌به‌کارت
- وضعیت پیامک فاکتور
- افزایش طول idempotency key
- فیلدهای جست‌وجوی مشتری
- جداول باشگاه مشتریان و یادآوری ووچر

بازبینی کد Migrationها نشان داد مسیرهای `up` افزایشی هستند (ساخت جدول/ستون/ایندکس، مقداردهی اولیه و backfill) و دستور حذف داده‌های عملیاتی مشاهده نشد. بااین‌حال اجرای Migration هنوز روی Production تأیید نشده است. اجرای `migrate:fresh`، seeder یا reset داده‌ها در این انتشار ممنوع است.

## 6) تنظیمات محیطی لازم

مقادیر غیرمحرمانهٔ تأییدشده در shared `.env`:
- `APP_ENV=production`
- `APP_DEBUG=false`
- `APP_URL=https://otragh3.ir`
- `SESSION_DRIVER=database`
- `SESSION_COOKIE=otragh-session`
- `SESSION_DOMAIN=otragh3.ir`
- `SESSION_SECURE_COOKIE=true`
- `CACHE_STORE=database`
- `QUEUE_CONNECTION=database`
- `OTRAGH_SMS_DRIVER=smsir`
- `OTRAGH_PAYMENT_DRIVER=zibal`
- `ZIBAL_CALLBACK_URL=https://otragh3.ir/api/v1/payments/zibal/callback`
- `OTRAGH_DB_PREFLIGHT_APPROVED=true`
- `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=3e14a4392517576991f0b1ac05da0ded0c52fe02`
- حداقل یکی از `OTRAGH_MONITORING_TOKEN` یا `OTRAGH_MONITORING_ALLOWED_IPS` باید تنظیم باشد.
- `SMSIR_LINE_NUMBER` فقط برای Campaign/Bulk SMS لازم است؛ طبق Validator فعلی نبود آن Warning است و برای Invoice Verify blocker نیست.

مقادیر محرمانه در این سند ثبت نمی‌شوند. هیچ‌گاه `.env` واقعی، DB password، APP_KEY، SMS API key، Zibal merchant ID، admin password یا monitoring token را به Git commit نکنید.

**اقدام امنیتی:** در گفتگوی پشتیبانی، چند مقدار محرمانهٔ واقعی در متن قرار گرفته‌اند؛ آن‌ها را افشاشده تلقی کنید و پس از تثبیت سرویس rotate کنید. APP_KEY را بدون برنامهٔ مهاجرت داده‌های رمزنگاری‌شده تعویض نکنید.

## 7) شرح رخداد و خطای فعلی

لاگ Production در 2026-12-08 نشان داد:
1. Fetch شاخهٔ `deploy/production` موفق بود و Git اعلام کرد `Already up to date`.
2. اسکریپت Release را materialize کرد.
3. چون `rsync` روی هاست موجود نبود، اسکریپت از fallback مبتنی بر `cp` استفاده کرد.
4. در یک تلاش، lock pull فعال بود؛ تلاش‌های بعدی به مرحلهٔ validation رسیدند.
5. فرمان `php artisan config:clear` اجرا شد.
6. سپس Validator خطا داد:
   - `CACHE_STORE must be database for shared OTP request locks on cPanel.`
   - `SESSION_DRIVER must be database for deploy/staging/production.`
7. پیام `SMSIR_LINE_NUMBER` صرفاً Warning مربوط به SMS کمپین است.
8. به‌علت شکست validation، طبق ترتیب اسکریپت Migration، تغییر symlink `APP_ROOT/current`، انتشار public/index.php/assets و health check هنوز اجرا نشده‌اند.

### یافتهٔ مهم از کد

در `ops/cpanel/deploy-backend.sh`:
- پوشهٔ Release از clone ساخته می‌شود و `.env` از کپی مستثنا است.
- سپس `$release_dir/.env` با symlink به `$APP_ROOT/shared/.env` متصل می‌شود.
- پس از آن `php artisan config:clear` و در یک Process جدید `php artisan otragh:validate-environment --deploy` اجرا می‌شوند.

در `ValidateEnvironment.php`، مقادیر مورد بررسی از Config Laravel خوانده می‌شوند، نه مستقیماً از رشته‌های خام فایل:
- `config('cache.default')`
- `config('session.driver')`

و فایل‌های `config/cache.php` و `config/session.php` هر دو متغیرهای صحیح `CACHE_STORE` و `SESSION_DRIVER` را می‌خوانند. بنابراین تغییر دوبارهٔ shared `.env` بدون مشاهدهٔ Config Runtime، اقدام تشخیصی مناسبی نیست.

### گام تشخیصی بعدی — بدون افشای Secret

با Cron موقت و خروجی فقط شامل مقادیر غیرمحرمانه، در همان Release این موارد ثبت شوند:
- `config('cache.default')`
- `config('session.driver')`
- `env('CACHE_STORE')`
- `env('SESSION_DRIVER')`
- وضعیت symlink بودن `.env` و مقصد آن (بدون چاپ محتوای فایل)

اگر env() مقدار `database` و config() مقدار دیگری نشان داد، منبع مشکل config cache/bootstrapping است. اگر هر دو مقدار دیگری داشتند، متغیرهای محیطی بیرون از فایل یا مقصد symlink باید بررسی شوند. هیچ‌یک از این خروجی‌ها نباید شامل APP_KEY، DB password یا Token باشد.

## 8) روال استاندارد انتشارهای بعدی

1. تست‌های CI و package workflow باید موفق باشند.
2. SHA کامل بستهٔ `deploy/staging` از Release Manifest/branch گرفته شود؛ `source_commit` جایگزین SHA بسته نیست.
3. ابتدا Staging کامل تست شود.
4. پیش از Promotion، DB backup و preflight خواندنی Production انجام شود.
5. `OTRAGH_DB_PREFLIGHT_APPROVED` و SHA دقیق همان بسته در shared env ثبت شوند.
6. Promotion فقط Fast-forward باشد؛ force push ممنوع.
7. Deploy Cron Production فقط برای اجرای کنترل‌شده فعال باشد؛ از هم‌پوشانی poll جلوگیری شود.
8. اسکریپت باید env validation را پاس کند، سپس Migrationهای افزایشی را اجرا کند، cacheها را بسازد، symlink و public assets را جابه‌جا کند و `/up` را بررسی کند.
9. پس از استقرار، marker `public_html/.otragh-release`، `APP_ROOT/current`، `public/release.json`، `/up`، `/api/v1/meta` و `/api/v1/health/ready` بررسی شوند.
10. بعد از تأیید سلامت، deploy Cron به حالت عادی بازگردد. نسخهٔ پشتیبان تا پایان دورهٔ اعتبارسنجی نگه داشته شود.

## 9) ممنوعیت‌های انتشار

- اجرای `migrate:fresh` یا seeder روی دیتابیس Production در این فرایند.
- حذف دستی Releaseها، Repository clone، فایل‌های log یا lockها بدون بررسی.
- حذف یا بازنویسی جدول‌ها/داده‌های Production.
- bypass کردن Environment Validator یا DB preflight.
- force push به `deploy/production`.
- فعال‌کردن هم‌زمان دو Cron انتشار روی یک document root.
- ثبت Secretها در Git یا چت.

## 10) اسناد مرتبط موجود در مخزن

اسناد زیر در `main` بررسی شدند:
- `docs/deployment/CPANEL_BACKEND.md`
- `docs/backend/BACKEND_PLAN.md`
- `docs/AI_CONTEXT.md`
- `docs/WIKI.md`

این اسناد معماری و زمینهٔ فنی مفیدی دارند، اما بخشی از توضیحات استقرار Production قدیمی است. به‌طور مشخص، متن قدیمی `CPANEL_BACKEND.md` هنوز Zarinpal، مسیرهای قبلی و روش‌های setup اولیه را ذکر می‌کند؛ درحالی‌که Release فعلی برای Production از Zibal استفاده می‌کند و مسیرهای واقعی در جدول این گزارش آمده‌اند. این گزارش رخداد 2026-12-08 و مسیرهای واقعی cPanel را مرجع عملیاتی فعلی قرار می‌دهد. نام نویسنده/ثبت‌کنندهٔ فردی در metadata این اسناد مشخص نشده است؛ بنابراین انتساب قطعی آن‌ها به شخص خاصی انجام نمی‌شود.

---
آخرین به‌روزرسانی: 2026-12-08
