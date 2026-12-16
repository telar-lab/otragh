# جست‌وجوی نرمال‌شده و آمار مالی مشتریان ادمین

## جست‌وجوی مشتری

Endpoint: `GET /api/v1/admin/customers`

جست‌وجو روی سه ستون نرمال‌شده انجام می‌شود:

- `search_name`: نام مشتری.
- `search_phone`: شماره موبایل canonical با فرمت `09xxxxxxxxx`.
- `search_codes`: هر دو شناسهٔ `membership_code` و `customer_code`.

### قواعد نرمال‌سازی

- حروف عربی/فارسی هم‌ارز می‌شوند: `ي/ى → ی`، `ك → ک`، و گونه‌های الف به `ا`.
- اعراب و نشانه‌های ترکیبی حذف می‌شوند.
- فاصله، ZWNJ، ZWJ و سایر format characterها هنگام matching نادیده گرفته می‌شوند؛ بنابراین شکل دارای فاصله و نیم‌فاصله معادل است.
- ارقام فارسی و عربی به ارقام لاتین تبدیل می‌شوند.
- شماره کامل در فرمت‌های `09...`، `9...`، `98...`، `+98...` و `0098...` به شماره canonical تبدیل می‌شود.
- جست‌وجوی بخشی شماره، از جمله چهار رقم پایانی، روی `search_phone` انجام می‌شود.
- کد مشتری و کد عضویت هر دو قابل جست‌وجوی substring هستند.

ستون‌های نرمال‌شده در رویداد `saving` مدل Customer به‌روزرسانی می‌شوند؛ بنابراین ثبت مشتری جدید از سایت یا تغییر اطلاعات از مسیرهای Eloquent در همان درخواست قابل جست‌وجو است. Migration افزایشی ستون‌ها را ایجاد و داده‌های قبلی را به‌صورت chunked backfill می‌کند. مسیرهای bulk update مستقیم باید این ستون‌ها را نیز به‌روزرسانی کنند؛ از bulk update برای name/phone/code استفاده نشود.

## آمار مالی

فیلدهای top-level در پاسخ list و detail از `CustomerFinancialSummary` محاسبه می‌شوند؛ ستون‌های قدیمی `customers.total_orders` و `customers.total_spent` منبع حقیقت API نیستند.

- `total_orders`: تعداد سفارش‌های فعال مشتری؛ وضعیت‌های `cancelled` و `voided` حذف می‌شوند.
- `total_spent`: مجموع Payment ledgerهایی که وضعیت `paid` دارند و به سفارش فعال تعلق دارند؛ سفارش‌های لغوشده/باطل‌شده و POS legacy بدون Payment ledger در این عدد وارد نمی‌شوند.
- `financial_summary.order_value`: ارزش کل سفارش‌های فعال.
- `financial_summary.paid_amount`: مبلغ پرداخت‌شده طبق ledger.
- `financial_summary.outstanding_amount`: ماندهٔ سفارش‌های فعال؛ POS legacy unreconciled جداگانه نگه داشته می‌شود.
- `financial_summary.legacy_pos_unreconciled_amount`: مبلغ سفارش‌های تاریخی POS cash/card-reader بدون Payment ledger؛ نه پرداخت تأییدشده محسوب می‌شود و نه بدهی قطعی.

### تفاوت با Daily Report و Dashboard

`total_spent` عمداً با معیار عملیاتی Daily Report یکی نیست و نباید این دو عدد به‌عنوان یک شاخص واحد تفسیر شوند:

- Daily Report سفارش‌های `cancelled` و `voided` را حذف می‌کند و سفارش را در صورت `completed` بودن **یا** `paymentStatus=paid` بودن واجد شرایط فروش روزانه می‌داند. بنابراین یک سفارش POS قدیمیِ تکمیل‌شده حتی بدون Payment ledger می‌تواند در گزارش عملیاتی روزانه بیاید.
- Customer `total_spent` فقط مجموع Paymentهای با وضعیت `paid` روی سفارش‌های غیر `cancelled` و غیر `voided` است. سفارش POS تاریخی بدون Payment ledger در `legacy_pos_unreconciled_amount` جدا نمایش داده می‌شود و به `total_spent` اضافه نمی‌شود.
- Dashboard نیز دو مفهوم جدا دارد: `sales.total_amount` جمع سفارش‌های فعال در بازه است (به‌جز `cancelled` و `voided`)، درحالی‌که `payments.paid_amount` از Payment ledgerهای `paid` محاسبه می‌شود. در نتیجه sales total لزوماً معادل paid revenue نیست.

این تفکیک برای جلوگیری از ثبت دریافت تأییدنشده به‌عنوان پول وصول‌شده حفظ شده است. اگر قرار باشد تعریف واحدی برای گزارش عملیاتی و مالی اعمال شود، آن تغییر نیازمند تصمیم محصولی و Issue مستقل است؛ در این تسک معنای ledger-based `total_spent` تغییر نمی‌کند.

به‌دلیل محاسبه در زمان خواندن، ایجاد سفارش، تغییر سفارش، انتقال وضعیت و void کردن آن در درخواست بعدی list/detail منعکس می‌شود. Sortهای `total_orders` و `total_spent` نیز از subqueryهای هم‌تعریف با همین منطق استفاده می‌کنند.

## Pagination و محدودیت درخواست

- `per_page` پیش‌فرض ۲۵ و حداکثر ۱۰۰ است؛ مقدار بزرگ‌تر به ۱۰۰ clamp می‌شود.
- metadata شامل `page`، `per_page`، `total` و `last_page` است.
- Admin API limiter فعلی ۱۲۰ درخواست در دقیقه به‌ازای IP است؛ از حداقل ۳۰ درخواست در دقیقهٔ موردنیاز این حوزه بیشتر است.

## Engine و Collation

تنظیم پیش‌فرض سورس Backend از MySQL با charset `utf8mb4` و collation پیش‌فرض `utf8mb4_unicode_ci` استفاده می‌کند؛ CI نیز MySQL 8.4 را اجرا می‌کند. نرمال‌سازی صریح در PHP انجام می‌شود و به رفتار خاص collation برای هم‌ارزی حروف عربی/فارسی وابسته نیست.

Engine و collation واقعی دیتابیس Staging از مخزن قابل اثبات نیست و هنوز Runtime-verified محسوب نمی‌شود. در QC استیجینگ باید با Query فقط‌خواندنی مانند زیر بررسی شود:

```sql
SELECT VERSION(), @@character_set_server, @@collation_server;
```

## Migration و Rollback

Migration فقط سه ستون nullable و indexهایشان را اضافه می‌کند و رکوردهای فعلی را در batchهای ۵۰۰تایی backfill می‌کند. دادهٔ اصلی مشتری تغییر نمی‌کند. Rollback با revert کد و اجرای `down` migration، indexها و ستون‌های نرمال‌شده را حذف می‌کند.


## Known legacy online reconciliation gap — 2026-12-14

Read-only source review found that legacy POS orders without a Payment ledger are classified as unreconciled only when their payment method is cash/pos (plus the existing Snappfood card-to-card exception). Historical POS orders with payment_method=online and no Payment ledger are currently eligible to be counted in outstanding_amount. If the online method was used before the gateway was enabled and the customer actually paid offline, the account can incorrectly show debt.

Do not automatically classify every online/no-ledger order as paid: some may be genuinely unpaid. The historical activation boundary and affected records require evidence-based reconciliation. Track the new category and controlled reconciliation in Issue #270. Until then, the current result is a known limitation, not proof of actual debt or actual settlement.
