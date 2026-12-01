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
