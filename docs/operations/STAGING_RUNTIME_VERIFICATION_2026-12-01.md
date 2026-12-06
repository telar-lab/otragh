> **Historical snapshot — 2026-12-01.** This report records the runtime state at that date and for the package/source SHA named below. It is not evidence that the current `deploy/staging` package or live runtime has the same identity. See Issue #33 and the current Staging handoff for the latest release baseline.

# گزارش تأیید Runtime استیجینگ — 2026-12-01

## نتیجه

**Runtime verification: FAIL — نسخه صحیح روی Staging اجرا نشده است.**

مالک سه endpoint محیط Staging را بررسی و خروجی‌ها را ارسال کرد:

### 1. Release identity

خروجی واقعی `https://dev.otragh3.ir/release.json`:

```json
{
  "source_commit": "5a1b6cfa27c0501d193940f7e8df583b37dab035",
  "source_ref": "main",
  "build_run_id": "46598471714",
  "built_at": "2026-12-01T07:28:11Z"
}
```

این نسخه با Release مورد انتظار مغایرت دارد.

| Field | Runtime observed | Expected Staging package |
|---|---|---|
| source_commit | `5a1b6cfa27c0501d193940f7e8df583b37dab035` | `879680b7b3038b572d2ea131486b32ca5673ade6` |
| source_ref | `main` | `develop` |
| build_run_id | `46598471714` | `46598548275` |
| built_at | `2026-12-01T07:28:11Z` | Manifest build: `2026-12-01T07:29:40Z` |

### 2. Application health

`https://dev.otragh3.ir/up` پاسخ داد:

```text
Application up
HTTP request received. Response rendered in 146ms
```

نتیجه: **PASS برای پاسخ‌گویی/health**؛ این پاسخ هویت Release را تأیید نمی‌کند.

### 3. API metadata

`https://dev.otragh3.ir/api/v1/meta` پاسخ داد:

```json
{"data":{"api_version":"1.0.0","minimum_frontend_version":"0.0.0","server_time":"2026-12-01T08:31:02+00:00","timezone":"Asia/Tehran","display_money_unit":"toman"}}
```

نتیجه: **PASS برای پاسخ API**؛ این پاسخ نیز جایگزین تطبیق Release identity نیست.

## تشخیص و اقدام

- Staging در دسترس است، اما Runtime فعلی هنوز artifact قدیمی با `source_ref=main` را اجرا می‌کند.
- آماده بودن `deploy/staging` و ثبت متغیر Preflight در فایل env به‌تنهایی اثبات Deploy شدن Package نیست.
- فعلاً هیچ Behavioral QC یا تست پرداخت/SMS آغاز نشود.
- هیچ Migration، تغییر DB، تغییر Cron یا اقدام Production انجام نشود.
- `deploy/production` و Production runtime دست‌نخورده باقی بمانند.

## گام بعدی

1. فقط از طریق GitHub Actions و cPanel UI، مسیر Poller/deploy استیجینگ بررسی شود؛ Terminal/SSH از مالک درخواست نشود.
2. مشخص شود چرا Poller هنوز Release قدیمی مبتنی بر `main` را روی Runtime نگه داشته است، با اینکه package branch `deploy/staging` دارای manifest مورد انتظار است.
3. هر اقدام deploy باید فقط Staging را هدف بگیرد و با Runbook فعلی سازگار باشد؛ از Deploy HEAD دستی در cPanel به‌عنوان workaround استفاده نشود.
4. پس از هر اقدام، `release.json` دوباره بررسی شود. فقط وقتی سه فیلد `source_commit`، `source_ref` و `build_run_id` دقیقاً با مقادیر مورد انتظار منطبق شدند، و Health/API همچنان پاسخ سالم دادند، گیت Runtime verification می‌تواند PASS شود.
5. سپس QC رفتاری مرحله‌ای طبق Runbook و با ممنوعیت SMS واقعی/پرداخت واقعی بدون مجوز صریح آغاز شود.

## وضعیت نهایی این مرحله

- Database preflight query 1: PASS (مالک گزارش کرد نتیجه 0 است).
- Database preflight query 2: PASS (مالک گزارش کرد نتیجه 0 است).
- Staging env keys: مالک تأیید کرد تنظیمات Queue/Cache درست بوده و SHA دقیق جدید را ذخیره کرده است.
- Package manifest on `deploy/staging`: مورد انتظار و موفق، build run `46598548275`.
- Runtime release identity: **FAIL / mismatch**.
- `/up`: PASS.
- `/api/v1/meta`: PASS.
- Behavioral QC: **BLOCKED — منتظر Runtime release identity صحیح**.
- Production: **FROZEN / NO TOUCH**.


## بررسی فنی مسیر Poller — شواهد کد و درخواست بعدی از مالک

بازبینی read-only کد فعلی نشان داد:

- `.github/workflows/backend-cpanel.yml` روی `main` اکنون فقط `workflow_dispatch` دارد و Job فقط روی `refs/heads/develop` اجرا می‌شود؛ trigger خودکار Push به `main` حذف شده است.
- `docs/deployment/CPANEL_BACKEND.md` مسیر مورد انتظار را مشخص می‌کند: Cron هر دقیقه `ops/cpanel/poll-and-deploy-backend.sh` را اجرا می‌کند؛ اسکریپت ابتدا `origin/deploy/staging` را fetch و fast-forward می‌کند، سپس در صورت نیاز `deploy-backend.sh` را اجرا می‌کند.
- Poller در صورت خطا در pull، dirty working tree، lock یا deploy با exit غیرصفر متوقف می‌شود. اسکریپت Deploy نیز در صورت رد شدن EnvironmentValidator/Preflight یا شکست Migration/Health، انتشار را کامل نمی‌کند؛ در شکست Health ممکن است symlink برنامه را به Release قبلی برگرداند.
- بنابراین از روی endpointها به‌تنهایی نمی‌توان بین «Cron اجرا نشده»، «fetch/merge شکست خورده»، «Preflight/validation رد شده»، «Migration شکست خورده» یا «Health rollback» تمایز گذاشت. هیچ‌کدام را بدون لاگ قطعی فرض نکنید.

### اقدام تشخیصی امن بعدی — فقط Staging

مالک لطفاً از cPanel → File Manager، فایل لاگ زیر را فقط باز و آخرین 40 تا 60 خط آن را مشاهده کند:

```text
/home/CPANEL_USER/logs/otragh-backend-deploy.log
```

`CPANEL_USER` همان نام واقعی حساب cPanel است؛ مسیر دقیق را با home directory موجود در File Manager تطبیق دهید. اگر فایل در این مسیر وجود ندارد، مسیر را حدس نزنید؛ فقط اعلام کنید فایل پیدا نشد.

همچنین در cPanel → Cron Jobs، فقط وجود Cron مربوط به Staging backend poll/deploy و زمان آخرین اجرا را بررسی کنید. دستور Cron را اجرا یا ویرایش/حذف نکنید. اگر در Git Version Control صفحه مخزن `otragh-backend` قابل مشاهده است، فقط Branch انتخاب‌شده و آخرین Commit/HEAD را بخوانید؛ انتظار می‌رود Branch برابر `deploy/staging` و HEAD برابر SHA بسته‌بندی‌شده فعلی باشد. از دکمه Deploy HEAD استفاده نکنید.

خروجی‌ای که برای تشخیص لازم است:
1. آخرین 40–60 خط log مربوط به Poller/Deploy، با حذف هرگونه Secret، token، رمز، مقدار env یا داده مشتری.
2. آیا Cron مربوط به Staging poll/deploy وجود دارد و فعال است؟ زمان آخرین اجرا چه بوده؟
3. Branch و HEAD فعلی مخزن cPanel با نام `otragh-backend`، در صورت قابل مشاهده بودن.

اگر لاگ شامل Secret یا داده خصوصی است، آن بخش را ارسال نکنید. هیچ تغییری در Cron، env، Git checkout، DB یا Production انجام ندهید. تا دریافت این شواهد، QC همچنان BLOCKED می‌ماند.


## شواهد جدید مالک — Poller، Cron و cPanel Git Version Control

مالک آخرین لاگ‌ها و اسکرین‌شات/متن وضعیت cPanel را در 2026-12-01 ارائه کرد:

### Poller log

بین ساعت‌های 08:41:06Z تا 08:57:03Z، Cron در هر دقیقه اجرا شده و این توالی را ثبت کرده است:

- `git fetch origin deploy/staging` موفق و Branch به `FETCH_HEAD` دریافت شده است.
- `git merge --ff-only origin/deploy/staging` نتیجه `Already up to date.` داده است.
- Poller هر بار نوشته: `Release bd15bf2cc25448656458b057112fd8da852d8b36 is already deployed`.
- سپس prune با `KEEP_RELEASES=3` با موفقیت تمام شده است.

### Cron inventory

Cron مربوط به Staging backend poll/deploy وجود دارد و فعال است. Scheduler و queue worker نیز در Cron list دیده می‌شوند. Cronهای Production نیز در همان فهرست وجود دارند؛ این گزارش هیچ تغییری در آن‌ها ایجاد نمی‌کند و هیچ اقدام Production مجاز نیست.

### cPanel Git Version Control

مخزن `/home/ybvjnaiu/repositories/otragh-backend`:
- Branch: `deploy/staging`
- HEAD: `bd15bf2cc25448656458b057112fd8da852d8b36`
- Commit message: `Publish backend release 879680b7b3038b572d2ea131486b32ca5673ade6`
- Remote: `https://github.com/telar-lab/otragh.git`

cPanel Deploy interface پیام `The system cannot deploy` داده و می‌گوید `.cpanel.yml` معتبر لازم است. این مسیر برای معماری فعلی publisher استفاده نمی‌شود؛ Runbook می‌گوید Cron/Poller اسکریپت مستقیم را اجرا می‌کند و به cPanel Deploy HEAD وابسته نیست. بنابراین Deploy HEAD را اجرا یا برای رفع این پیام `.cpanel.yml` اضافه نکنید.

### تحلیل دقیق منطق Marker

کد `poll-and-deploy-backend.sh` فقط وقتی پیام `Release ... is already deployed` را چاپ می‌کند که فایل `$PUBLIC_PATH/.otragh-release` وجود داشته باشد و محتوایش دقیقاً با Git HEAD یعنی `bd15bf2...` برابر باشد. در این حالت اسکریپت بدون اجرای `deploy-backend.sh` خارج می‌شود.

در مقابل، `deploy-backend.sh` فقط پس از materialize کردن release، اعتبارسنجی، migration، انتشار public assets، جایگزینی front controller و موفقیت Health Check این Marker را می‌نویسد. اما Poller هنگام skip، Marker را با محتوای واقعی `public/release.json` یا symlink مربوط به `APP_ROOT/current` تطبیق نمی‌دهد.

بنابراین تناقض قطعی فعلی این است:
- Marker می‌گوید HEAD بسته‌بندی‌شده `bd15bf2...` قبلاً deploy شده؛
- HTTP `release.json` هنوز metadata بسته قدیمی `main` را نشان می‌دهد.

هنوز مشخص نیست آیا فایل واقعی روی دیسک قدیمی است یا فقط پاسخ HTTP/cache قدیمی است. این تمایز باید پیش از تغییر کد روشن شود.

### تنها بررسی بعدی — خواندن فایل‌ها در cPanel File Manager (فقط Staging)

در File Manager، محتوای این دو فایل را فقط باز و بخوانید؛ هیچ فایلی را ویرایش، حذف یا جابه‌جا نکنید:

1. فایل منتشرشده در Document Root:
   `/home/ybvjnaiu/dev.otragh3.ir/release.json`
2. فایل داخل Release فعال:
   `/home/ybvjnaiu/otragh-app/current/public/release.json`

اگر مسیر دوم به‌دلیل symlink در File Manager باز نمی‌شود، همان را گزارش کنید و مسیر را جایگزین/حدس نزنید. لطفاً JSON هر دو را ارسال کنید یا بگویید فایل پیدا نشد.

- اگر هر دو فایل metadata مورد انتظار `develop / 879680b7... / 46598548275` را دارند، پاسخ HTTP قدیمی به احتمال زیاد از cache/proxy است؛ سپس با یک cache-busting read-only URL و بررسی response headers ادامه می‌دهیم.
- اگر فایل فعال جدید است ولی Document Root قدیمی است، مسئله در انتشار static assets یا مسیر Document Root است.
- اگر فایل فعال هم قدیمی است، Marker با Runtime واقعی ناسازگار است و باید منطق deploy/marker با یک تغییر کد محدود و کاملاً Staging-only اصلاح شود؛ قبل از آن هیچ اجرای دستی deploy انجام نشود.

تا این بررسی انجام نشده:
- Behavioral QC همچنان BLOCKED.
- هیچ تغییری در Cron، env، Git checkout، DB، Release marker یا symlink انجام نشود.
- از cPanel Deploy HEAD و افزودن `.cpanel.yml` به‌عنوان workaround استفاده نشود.
- Production کاملاً FROZEN / NO TOUCH باقی بماند.
