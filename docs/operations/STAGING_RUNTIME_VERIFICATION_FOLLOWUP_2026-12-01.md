> **Historical snapshot — 2026-12-01.** The PASS below applies only to package `bd15bf2cc25448656458b057112fd8da852d8b36` / source `879680b7b3038b572d2ea131486b32ca5673ade6`. It must not be reused as approval or runtime verification for a later package.

# تکمیل بررسی Runtime استیجینگ — 2026-12-01

## شواهد جدید: هر دو فایل release.json روی دیسک صحیح‌اند

مالک محتوای دو فایل زیر را از cPanel File Manager در 2026-12-01 ارسال کرد:

1. Document Root: `/home/ybvjnaiu/dev.otragh3.ir/release.json`
2. Release فعال: `/home/ybvjnaiu/otragh-app/current/public/release.json`

هر دو فایل دقیقاً این metadata را دارند:

```json
{
  "source_commit": "879680b7b3038b572d2ea131486b32ca5673ade6",
  "source_ref": "develop",
  "build_run_id": "46598548275",
  "built_at": "2026-12-01T07:29:40Z"
}
```

نتیجه:
- فایل Release فعال روی دیسک: **PASS** — مطابق Package مورد انتظار Staging.
- فایل Document Root روی دیسک: **PASS** — مطابق Package مورد انتظار Staging.
- پاسخ قبلی HTTP از `/release.json` که metadata قدیمی `main / 5a1b6cfa... / 46598471714` را نشان می‌داد، با هر دو فایل روی دیسک ناسازگار است.

این شواهد فرضیه «فایل روی دیسک قدیمی است» را رد می‌کند؛ اما به‌تنهایی Cache را اثبات نمی‌کند. دو احتمال باقی می‌ماند:
1. Cache در CDN/proxy/web server پاسخ قدیمی را ارائه می‌کند.
2. درخواست HTTP از مسیر/Document Root دیگری پاسخ می‌گیرد.

## گام بعدی — فقط خواندن HTTP با Cache-busting

فقط این URL را در مرورگر باز کنید و پاسخ کامل JSON را بفرستید:

`https://dev.otragh3.ir/release.json?verify=20261201-1236`

اگر امکان دیدن Response Headers در مرورگر وجود دارد، مقادیر مرتبط با Cache مانند `Age`، `Cache-Control`، `ETag`، `Via`، `X-Cache` یا `CF-Cache-Status` را نیز ارسال کنید. هیچ تنظیم Cache یا فایل سرور را تغییر ندهید.

تفسیر:
- اگر پاسخ cache-busting به metadata جدید برسد، Cache قدیمی محتمل/تأیید می‌شود و باید مسیر cache را با شواهد Header مشخص کنیم.
- اگر همچنان metadata قدیمی برگردد، احتمال پاسخ‌گویی از Document Root/مسیر دیگری مطرح است؛ پیش از هر تغییر باید مسیر واقعی پاسخ HTTP را مشخص کنیم.

## وضعیت ایمنی و گیت‌ها

- Poller/Cron، Marker، Symlink، env، DB و فایل‌های سرور تغییر داده نشوند.
- cPanel Deploy HEAD اجرا نشود و `.cpanel.yml` به‌عنوان workaround اضافه نشود.
- Behavioral QC همچنان **BLOCKED** است تا HTTP release identity با Package مورد انتظار منطبق و Health/API دوباره تأیید شوند.
- هیچ SMS یا پرداخت واقعی اجرا نشود.
- Production کاملاً **FROZEN / NO TOUCH** باقی بماند.


## نتیجه بررسی HTTP با Cache-busting — 2026-12-01

مالک پاسخ URL زیر را ارسال کرد:
`https://dev.otragh3.ir/release.json?verify=20261201-1236`

پاسخ:

```json
{
  "source_commit": "879680b7b3038b572d2ea131486b32ca5673ade6",
  "source_ref": "develop",
  "build_run_id": "46598548275",
  "built_at": "2026-12-01T07:29:40Z"
}
```

این پاسخ با هر دو فایل روی دیسک و Package مورد انتظار Staging دقیقاً منطبق است. بنابراین:
- On-disk Document Root release.json: PASS.
- Active release current/public/release.json: PASS.
- HTTP cache-busting release identity: PASS.
- پاسخ قبلی بدون query که metadata قدیمی main را برمی‌گرداند، احتمالاً cache قدیمی بوده است؛ چون Response Headers ارائه نشده، Cache به‌عنوان علت قطعی اثبات نشده است.

### بستن گیت هویت Release

هویت Release از مسیر cache-busting اکنون PASS است. با این حال قبل از Behavioral QC، یک بار دیگر endpointهای زیر را از مرورگر بررسی کنید و خروجی کامل را ارسال کنید:
1. `https://dev.otragh3.ir/up` — انتظار: پاسخ سالم `Application up`.
2. `https://dev.otragh3.ir/api/v1/meta` — انتظار: JSON معتبر با API version و timezone.

پس از دریافت این دو پاسخ، اگر سالم باشند، Runtime gate را PASS نهایی می‌کنیم و QC رفتاری Staging را از اولین سناریوی کم‌ریسک طبق Runbook آغاز خواهیم کرد. هنوز هیچ SMS واقعی یا پرداخت واقعی مجاز نیست.

هیچ اقدام دیگری روی deploy/marker/symlink/Cron/env/DB انجام نشود. Production همچنان FROZEN / NO TOUCH است.


## Final Runtime gate confirmation — 2026-12-01

The owner re-checked the remaining health endpoints in the browser after the cache-busting release identity check.

### Evidence received

1. `https://dev.otragh3.ir/up`
   - Response: `Application up`
   - Detail: `HTTP request received. Response rendered in 427ms`
   - Result: **PASS**

2. `https://dev.otragh3.ir/api/v1/meta`
   - Response:
     ```json
     {
       "data": {
         "api_version": "1.0.0",
         "minimum_frontend_version": "0.0.0",
         "server_time": "2026-12-01T09:16:33+00:00",
         "timezone": "Asia/Tehran",
         "display_money_unit": "toman"
       }
     }
     ```
   - Result: **PASS** — valid API metadata response.

### Runtime gate disposition

The complete Staging Runtime Verification gate is now **PASS**:

- Expected release identity via cache-busting HTTP request: PASS.
- Document Root and active release `release.json` files on disk: PASS.
- `/up`: PASS.
- `/api/v1/meta`: PASS.

The earlier plain `/release.json` response that showed the old `main` package remains an observed inconsistency. Cache is a plausible explanation, but it is not proven because response headers were not captured. The successful cache-busting response matches the expected Staging package.

### Next phase: Staging behavioral QC

Proceed to the low-risk, read-only / non-side-effect behavioral QC scenarios in the approved Staging runbook. Start with authentication/admin access and read-only page/API checks, then continue through the remaining feature scenarios in controlled order. Do not send real SMS, initiate real payments, create external financial side effects, or modify Production data. Use test records and safe test paths only where the runbook permits them. Record each scenario as PASS / FAIL / BLOCKED / NOT TESTED; create issues only for confirmed FAIL results and classify every issue before drafting it.

No deployment configuration, poller, marker, symlink, environment, database, or Production resource was changed as part of this verification. Production remains **FROZEN / NO TOUCH**.
