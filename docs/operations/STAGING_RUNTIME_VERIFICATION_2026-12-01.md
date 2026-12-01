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
