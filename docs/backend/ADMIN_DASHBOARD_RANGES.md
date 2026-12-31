# قرارداد بازه‌های داشبورد ادمین

Endpoint: `GET /api/v1/admin/dashboard`

تمام شاخص‌ها در Backend و از روی کل دیتاست محاسبه می‌شوند؛ هیچ مقدار all-time از صفحه‌های بارگذاری‌شدهٔ فرانت‌اند یا pagination سفارش‌ها جمع زده نمی‌شود.

## بازه‌های معتبر

| مقدار `range` | رفتار |
|---|---|
| حذف پارامتر | `today` |
| `today` | امروز تقویمی در Asia/Tehran |
| `yesterday` | روز تقویمی قبل در Asia/Tehran |
| `7d` | امروز و شش روز تقویمی قبل |
| `30d` | امروز و ۲۹ روز تقویمی قبل |
| `custom` | بازهٔ `from` تا `to`؛ تاریخ‌های date-only در Asia/Tehran |
| `all` | از قدیمی‌ترین رکورد مرتبط در Order، Customer یا Payment تا زمان درخواست |

مقادیر نامعتبر `range` و تاریخ نامعتبر custom با 422 رد می‌شوند.

## مرز زمانی

- timezone گزارش‌گیری از `otragh.timezone` خوانده می‌شود و در حال حاضر `Asia/Tehran` است.
- برای بازه‌های تقویمی، ابتدای روز و انتهای روز تهران محاسبه و به UTC تبدیل می‌شوند.
- برای بازهٔ 7d و 30d، هر دو انتهای بازه بر اساس روز تقویمی تهران محاسبه می‌شوند.
- برای `all`، تاریخ شروع از کمینهٔ `orders.created_at`، `customers.created_at` و `payments.paid_at` تعیین می‌شود؛ اگر دیتاست خالی باشد، شروع و پایان هر دو زمان فعلی UTC هستند.
- ذخیره‌سازی timestampها در دیتابیس UTC باقی می‌ماند.

## محاسبات
- Sales: تعداد و جمع مبلغ سفارش‌ها به‌جز `cancelled` و `voided`. `sales.total_amount` ارزش فاکتورهای فعال است و با وجه وصول‌شده یکی نیست.
- `sales.completed_total_amount`: ارزش فاکتورهای فعال با وضعیت `completed`.
- Receivables: `receivables.open_amount` ارزش فاکتورهای فعال منهای Paymentهای تأییدشده است. سفارش‌های POS قدیمی بدون هیچ ردیف Payment که تسویهٔ فوری دارند در `receivables.legacy_unreconciled_amount` جدا می‌شوند و نه وصول قطعی و نه طلب محسوب می‌شوند؛ این تعریف با `CustomerFinancialSummary` یکسان است.
- Orders: شمارش سفارش‌های `completed` و مجموع وضعیت‌های `pending` و `confirmed` به‌صورت server-side.
- Payments: فقط Paymentهای `paid` که به سفارش فعال (غیر `cancelled` و غیر `voided`) تعلق دارند، به تفکیک روش پرداخت؛ همین مقادیر مبنای نمودار تفکیک روش پرداخت در تب all-time هستند.
- Customers: تعداد مشتریان غیرآرشیوشده که در بازه ایجاد شده‌اند.
- Top items: تجمیع همهٔ اقلام سفارش‌های فعال در بازه؛ مستقل از صفحه‌بندی فرانت‌اند. در بازهٔ `all` محدودیت ۱۰ قلم اعمال نمی‌شود تا نمای «همه اقلام» واقعاً کامل باشد.

## رفتار فرانت‌اند

در تب all-time، UI مقدار `range=all` را صریحاً درخواست می‌کند و اعداد فروش، تعداد سفارش، میانگین فاکتور، مشتریان جدید و top items را از پاسخ سرور می‌گیرد. فهرست سفارش‌هایی که در جدول نمایش داده می‌شود ممکن است به‌دلیل سقف صفحه‌بندی کامل نباشد؛ این فهرست منبع محاسبهٔ شاخص‌های all-time نیست. در صورت شکست درخواست API، UI هشدار می‌دهد که اعداد محلی ممکن است ناقص باشند.

### Frontend filter interaction contract

- single_day is an exact Asia/Tehran Solar business-date match; it must never be interpreted as the selected date through the current date.
- custom is an inclusive start/end range. Both dates are required, normalized and validated; a reversed or invalid range must not be applied.
- The Admin UI keeps draft date inputs separate from the currently applied filter. Single-day and custom values take effect only after the user presses «اعمال فیلتر». Today/Yesterday shortcuts apply their exact day directly.
- All dashboard counts and the visible order list, including pending/confirmed kitchen orders, must use the same applied date window. Active orders from outside that window must not be appended to the result.

## گزارش مشتریان: مشتری تکراری
از ۳۱ دسامبر ۲۰۲۶، `repeat_customers` در `GET /api/v1/admin/reports/customers` از تاریخ واقعی سفارش‌ها محاسبه می‌شود: مشتری غیرآرشیوشده با حداقل دو سفارش فعال (غیر `cancelled` و غیر `voided`) که `created_at` آن در بازه است. فیلد ذخیره‌شده `customers.total_orders` مبنای این شمارش نیست.

## Rollback

این تغییر migration ندارد. Rollback با revert کردن تغییرات API و فرانت‌اند انجام می‌شود.


## Legacy payment completeness note — 2026-12-14

The all-time date window is server-side, but payments.paid_amount and payments.by_method are ledger-only. Historical orders with payment_method=online and no Payment ledger are not included as paid cash/card-reader/online amounts; current customer financial summary may count such records as outstanding. This is a legacy classification/reconciliation gap tracked by Issue #270, not a reason to alter the all-time date window or synthesize Payment rows. All-time sales.total_amount (active order value) and payments.paid_amount (verified ledger receipts) are separate measures and must be labeled accordingly.
