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
