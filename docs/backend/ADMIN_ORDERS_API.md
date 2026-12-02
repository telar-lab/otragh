# قرارداد API سفارش‌های ادمین

این سند قرارداد فعلی دو endpoint مدیریتی سفارش را توضیح می‌دهد.

## فهرست سفارش‌ها

`GET /api/v1/admin/orders`

- فقط ادمین مجاز است؛ سیاست دسترسی همان `OrderPolicy::viewAny` است.
- دادهٔ هر ردیف شامل سفارش و `items` به‌همراه `options` است؛ این روابط برای جلوگیری از N+1 به‌صورت eager-load دریافت می‌شوند.
- ترتیب پیش‌فرض `created_at DESC, id DESC` است. در هر sort مجاز، `id DESC` tie-breaker پایدار باقی می‌ماند.
- صفحهٔ پیش‌فرض ۱، `per_page` پیش‌فرض ۲۵ و سقف `per_page` برابر ۱۰۰ است. مقادیر خارج از محدودهٔ اعتبارسنجی 422 می‌گیرند.
- metadata شامل `page`، `per_page`، `total` و `last_page` است.

### فیلترهای پشتیبانی‌شده

| پارامتر | قرارداد |
|---|---|
| `search` | جست‌وجوی substring در شماره سفارش، نام مشتری و شماره تلفن؛ حداکثر ۱۰۰ کاراکتر |
| `status` | `pending`، `confirmed`، `completed`، `cancelled`، `voided` |
| `order_type` | `immediate`، `preorder` |
| `delivery_date` | تاریخ `YYYY-MM-DD` |
| `delivery_slot_id` | شناسه متنی، حداکثر ۶۴ کاراکتر |
| `payment_method` | `online`، `pos`، `cash`، `card_to_card` |
| `sales_channel` | کد کانال فروش؛ مانند `storefront` یا `pos` |
| `customer_id` | شناسه عددی مثبت مشتری |
| `invoice_sms` | `sent` یا `unsent`؛ unsent شامل تلاش‌های ناموفق بدون ارسال موفق است |
| `from`، `to` | تاریخ تقویمی یا timestamp؛ جزئیات پایین |
| `sort` | `created_at`، `total_amount`، `status` |
| `direction` | `asc` یا `desc` |

پارامترهای ناشناخته نادیده گرفته می‌شوند و هیچ تغییری در دامنهٔ Query یا مجوز دسترسی ایجاد نمی‌کنند. پارامترهای شناخته‌شده با مقدار نامعتبر 422 می‌گیرند.

## مرز زمانی

پایگاه داده timestampها را در UTC نگه می‌دارد. timezone گزارش‌گیری پروژه از `otragh.timezone` (در حال حاضر `Asia/Tehran`) خوانده می‌شود.

- مقدار date-only مانند `from=2026-12-02` از ابتدای همان روز تقویمی تهران محاسبه و به UTC تبدیل می‌شود.
- مقدار date-only در `to` شامل تمام روز تهران است؛ پیاده‌سازی از بازهٔ نیمه‌باز `[start, nextDayStart)` استفاده می‌کند تا دقت میلی‌ثانیه/میکروثانیه باعث حذف رکورد انتهای روز نشود.
- مقدار date-time دارای timezone به‌عنوان instant دقیق تفسیر می‌شود و برای سازگاری با کلاینت‌های فعلی حفظ شده است.
- مقدار تاریخ نامعتبر یا `to` قبل از `from` با 422 رد می‌شود.
- `created_at` در پاسخ به‌صورت ISO-8601 با offset ذخیره‌شده/UTC برگردانده می‌شود.

## خلاصه سفارش‌ها

`GET /api/v1/admin/orders/summary`

این endpoint همان فیلترهای پشتیبانی‌شدهٔ فهرست را می‌پذیرد؛ در نتیجه فهرست و Summary از یک Query builder مشترک استفاده می‌کنند. `page`، `per_page`، `sort` و `direction` روی مقادیر تجمیعی اثری ندارند.

پاسخ:

- `count`: تعداد تمام سفارش‌های منطبق با فیلترها، شامل سفارش‌های لغوشده و باطل‌شده.
- `total_amount`: جمع مبلغ سفارش‌های منطبق، به‌جز وضعیت‌های `cancelled` و `voided`.
- `totals_by_payment_method`: جمع مبلغ به تفکیک `payment_method` با همان حذف وضعیت‌های لغوشده و باطل‌شده.

این تفکیک عمدی است: count شاخص حجم رکوردهای منطبق است؛ مقادیر مالی فقط سفارش‌های فعال را منعکس می‌کنند.

## قرارداد وضعیت و زمان پرداخت

- وضعیت‌های Order: `pending`، `confirmed`، `completed`، `cancelled`، `voided`.
- وضعیت‌های Payment: `pending`، `redirected`، `paid`، `failed`، `cancelled`، `expired`.
- روش‌های پرداخت سفارش: `online`، `pos`، `cash`، `card_to_card`. مقدار `card_to_card` برای POS سفارش‌های Snappfood است؛ پرداخت کارت‌به‌کارت لینک فاکتور، وضعیت بررسی جداگانه دارد و این فیلد نیست.
- `paid_at` روی رکورد Payment قرار دارد، نه روی Order؛ پاسخ Order به‌جای آن وضعیت پرداخت و مقادیر `paid_amount` و `remaining_amount` را می‌دهد.
- در Schema فعلی Order ستون `delivered_at` وجود ندارد. زمان رخدادهای انتقال وضعیت در `status_history.created_at` ثبت می‌شود.

## محدودیت و وضعیت زیرساخت

- محدودکنندهٔ فعلی Admin API برابر ۱۲۰ درخواست در دقیقه به‌ازای IP است؛ از حداقل ۲۰ درخواست در دقیقهٔ موردنیاز این endpoint بیشتر است و در این تغییر کاهش داده نمی‌شود.
- تنظیم پیش‌فرض اتصال Backend در سورس MySQL با charset `utf8mb4` و collation پیش‌فرض `utf8mb4_unicode_ci` است. CI از MySQL 8.4 استفاده می‌کند. Engine و collation واقعی دیتابیس Staging از داخل این تغییر قابل مشاهده نیست و باید در QC با Query فقط‌خواندنی تأیید شود.
- این تغییر migration ندارد. Rollback با revert کردن PR انجام می‌شود.
