# Snapshot تجمیعی دیتابیس Production پس از انتشار — 2026-12-10

## هدف و دامنه

این سند نخستین Snapshot عددی ثبت‌شده در مستندات Release فعلی پس از انتشار Package زیر است. این Snapshot با Queryهای صرفاً خواندنی در phpMyAdmin روی دیتابیس Production تهیه شده است.

- دیتابیس: `ybvjnaiu_otragh_prod`
- تاریخ ثبت توسط مالک: 2026-12-10
- Package مستقرشده: `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`
- Source SHA: `f4f0c9c19be380e145de57523004a31ec090b365`
- Build Run: [48371115257](https://github.com/telar-lab/otragh/actions/runs/48371115257)
- روش: فقط `SELECT`، بدون هیچ تغییر داده یا Schema.

زمان دقیق اجرای Queryها در خروجی ارسالی ثبت نشده است؛ بنابراین این سند فقط تاریخ ثبت را مشخص می‌کند و زمان دقیق‌تری ادعا نمی‌کند.

## شمارش و بازه شناسه/تاریخ

| جدول | تعداد رکورد | MIN(id) | MAX(id) | قدیمی‌ترین created_at | جدیدترین created_at |
|---|---:|---:|---:|---|---|
| customers | 255 | 4 | 282 | 2026-10-28 14:21:11 | 2026-12-09 19:32:20 |
| orders | 502 | 1 | 507 | 2026-10-28 14:21:50 | 2026-12-09 20:27:56 |
| order_items | 1,163 | 2 | 1,434 | 2026-10-28 14:37:32 | 2026-12-09 20:27:56 |
| payments | 4 | 1 | 4 | 2026-12-09 19:35:44 | 2026-12-09 20:27:56 |
| sms_messages | 388 | 1 | 388 | 2026-10-28 14:21:56 | 2026-12-09 19:37:56 |

## تفکیک وضعیت رکوردها

| موجودیت | وضعیت مشاهده‌شده | تعداد |
|---|---|---:|
| orders | completed | 471 |
| orders | voided | 31 |
| payments | paid | 4 |
| sms_messages | sent | 388 |
| customers | active (archived_at IS NULL) | 254 |
| customers | archived (archived_at IS NOT NULL) | 1 |

کنترل سازگاری داخلی خروجی‌ها:
- مجموع وضعیت‌های سفارش گزارش‌شده برابر 502 و با COUNT(*) جدول orders برابر است.
- مجموع مشتریان فعال و آرشیوشده برابر 255 و با COUNT(*) جدول customers برابر است.
- در جدول payments چهار رکورد گزارش شده و هر چهار مورد status برابر paid دارند.
- در جدول sms_messages تعداد 388 رکورد گزارش شده و همه statusهای مشاهده‌شده sent هستند.

## Baseline پیش از انتشار و مقایسه تجمیعی

### منبع و زمان‌بندی
- منبع Baseline: دفتر Notion با عنوان [Otragh — Execution Control & Continuity Log](https://app.notion.com/p/422b73a448ec81f2a8a6fbc8e5d9efd9)، بخش «2026-12-09 — Stage 3 Production read-only checks completed».
- دیتابیس انتخاب‌شده در phpMyAdmin و تأییدشده توسط مالک: `ybvjnaiu_otragh_prod`؛ همان شناسه دیتابیس در Snapshot پس از انتشار ثبت شده است.
- تاریخ Baseline: 2026-12-09، پیش از ثبت استقرار Production در `2026-12-09T19:00:57Z`. زمان دقیق اجرای Query در شواهد حفظ نشده است.
- خروجی Baseline توسط مالک به‌عنوان نتیجه Query تجمیعی read-only ثبت شده؛ هیچ داده یا Schema تغییر نکرده است.

### مقایسه پنج جدول مشترک
| جدول | پیش از انتشار: تعداد | MIN ID | MAX ID | پس از انتشار: تعداد | MIN ID | MAX ID | تغییر تعداد |
|---|---:|---:|---:|---:|---:|---:|---:|
| customers | 254 | 4 | 281 | 255 | 4 | 282 | +1 |
| orders | 498 | 1 | 503 | 502 | 1 | 507 | +4 |
| order_items | 1,154 | 2 | 1,425 | 1,163 | 2 | 1,434 | +9 |
| payments | 0 | — | — | 4 | 1 | 4 | +4 |
| sms_messages | 387 | 1 | 387 | 388 | 1 | 388 | +1 |

نتیجه محدود: در هر پنج جدول مشترک، COUNT کاهش نداشته و MIN ID ثابت مانده است؛ MAX ID ثابت یا افزایش یافته است. این نتیجه با ثبت رویدادهای جدید بین دو Snapshot سازگار است.

### جداول بدون مقایسه مستقیم
برای `users`, `menu_categories`, `menu_items`, `sales_channels`, `daily_inventories`, `coupons`, `coupon_redemptions` و `audit_logs` مقدار پس از انتشار در Snapshot موجود ثبت نشده است؛ بنابراین مقایسه قبل/بعد برای این جداول انجام نشده است.

## تفسیر و محدودیت‌ها

1. این Snapshot وضعیت تجمیعی مشاهده‌شده در تاریخ 2026-12-10 را ثبت می‌کند؛ به‌تنهایی اثبات نمی‌کند که هیچ داده‌ای در جریان انتشار حذف یا تغییر نکرده است.
2. Baseline پیش از Deploy در Notion ثبت شده و برای پنج جدول مشترک در بخش قبل مقایسه شده است؛ زمان دقیق اجرای Query در خروجی حفظ نشده است.
3. مقایسه نشان می‌دهد تعداد و بازه ID پنج جدول مشترک کاهش نداشته‌اند؛ اما Aggregateها پیوستگی ردیف‌به‌ردیف، نبود حذف/جایگزینی متوازن، یا عدم تغییر مقادیر تجاری را اثبات نمی‌کنند. این Snapshot، Baseline پس از انتشار است و باید همراه Baseline پیش از انتشار خوانده شود.
4. فاصله بین MIN(id)، MAX(id) و COUNT(*) به‌تنهایی نشانه حذف داده نیست؛ شناسه‌های auto-increment می‌توانند فاصله داشته باشند.
5. تعداد چهار پرداخت در جدول payments صرفاً مقدار مشاهده‌شده است. بدون تطبیق با دامنه و مسیرهای پرداخت محصول، از آن نتیجه‌گیری درباره کامل‌بودن یا ناقص‌بودن تراکنش‌ها نمی‌شود.
6. این Snapshot داده شخصی مشتریان، شماره تلفن، متن پیامک، جزئیات سفارش یا اطلاعات پرداخت حساس را شامل نمی‌شود.

## وضعیت Gate حفاظت داده

- Baseline فقط‌خواندنی پیش از انتشار: **RECORDED IN NOTION — 2026-12-09**
- Snapshot فقط‌خواندنی پس از انتشار: **RECORDED — 2026-12-10**
- مقایسه تجمیعی پنج جدول مشترک: **VERIFIED — COUNTS NON-DECREASING**
- پیوستگی کامل ردیف‌ها و تمامیت همه جداول: **NOT VERIFIED**؛ ادعای PASS جامع Data Preservation مجاز نیست.
- تغییر داده، Schema، تنظیمات Production، Cron، Scheduler یا Queue در این مرحله: **انجام نشده است**

## Queryهای استفاده‌شده

Query شمارش، بازه شناسه و تاریخ:

```sql
SELECT 'customers' AS table_name, COUNT(*) AS row_count, MIN(id) AS min_id, MAX(id) AS max_id, MIN(created_at) AS oldest_record, MAX(created_at) AS newest_record FROM customers
UNION ALL
SELECT 'orders', COUNT(*), MIN(id), MAX(id), MIN(created_at), MAX(created_at) FROM orders
UNION ALL
SELECT 'order_items', COUNT(*), MIN(id), MAX(id), MIN(created_at), MAX(created_at) FROM order_items
UNION ALL
SELECT 'payments', COUNT(*), MIN(id), MAX(id), MIN(created_at), MAX(created_at) FROM payments
UNION ALL
SELECT 'sms_messages', COUNT(*), MIN(id), MAX(id), MIN(created_at), MAX(created_at) FROM sms_messages;
```

Query تفکیک وضعیت‌ها:

```sql
SELECT 'orders' AS entity, status, COUNT(*) AS record_count
FROM orders GROUP BY status
UNION ALL
SELECT 'payments', status, COUNT(*) FROM payments GROUP BY status
UNION ALL
SELECT 'sms_messages', status, COUNT(*) FROM sms_messages GROUP BY status
UNION ALL
SELECT 'customers',
    CASE WHEN archived_at IS NULL THEN 'active' ELSE 'archived' END,
    COUNT(*)
FROM customers
GROUP BY CASE WHEN archived_at IS NULL THEN 'active' ELSE 'archived' END;
```

هر دو Query بالا فقط‌خواندنی هستند.
