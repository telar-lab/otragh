# قرارداد API سفارش‌های ادمین

این سند قرارداد فعلی endpointهای مدیریتی سفارش و تنظیمات مرتبط با POS را توضیح می‌دهد.

## فهرست سفارش‌ها

`GET /api/v1/admin/orders`

- فقط ادمین مجاز است؛ سیاست دسترسی همان `OrderPolicy::viewAny` است.
- دادهٔ هر ردیف شامل سفارش، `items` به‌همراه `options` و Snapshot رابطهٔ `customer` است؛ این روابط برای جلوگیری از N+1 به‌صورت eager-load دریافت می‌شوند.
- ترتیب پیش‌فرض `created_at DESC, id DESC` است. در هر sort مجاز، `id DESC` tie-breaker پایدار باقی می‌ماند.
- صفحهٔ پیش‌فرض ۱، `per_page` پیش‌فرض ۲۵ و سقف `per_page` برابر ۱۰۰ است. مقادیر خارج از محدودهٔ اعتبارسنجی 422 می‌گیرند.
- metadata شامل `page`، `per_page`، `total` و `last_page` است.



### Snapshot هویت مشتری (فقط Admin)

پاسخ‌های فهرست، جزئیات، ایجاد و ویرایش سفارش در پنل مدیریت، رابطهٔ `customer` را به‌صورت Snapshot شامل `id`، `name`، `phone`، `customer_code` و `membership_code` برمی‌گردانند. دو کد هویتی nullable هستند و از رابطهٔ Customer بارگذاری‌شده می‌آیند؛ UI تاریخچه باید این Snapshot را بر Cache مستقل فهرست مشتریان مقدم بداند.

این دو فیلد فقط در `AdminOrderResource` وجود دارند. `OrderResource` عمومی همچنان فقط `id`، `name` و `phone` مشتری را برمی‌گرداند و هیچ‌یک از کدهای داخلی مشتری را افشا نمی‌کند. پارامتر سمت سرور `search` نیز بدون تغییر است؛ جست‌وجوی کدها در این اصلاح در لایهٔ تاریخچهٔ Admin انجام می‌شود.

## ایجاد سفارش POS

`POST /api/v1/admin/orders`

علاوه بر فیلدهای پایهٔ سفارش و اقلام، این endpoint فیلدهای زیر را برای Snapshot تحویل POS می‌پذیرد:

| فیلد | نوع / مقادیر | قرارداد |
|---|---|---|
| `delivery_type` | `pickup` / `delivery` | در صورت عدم ارسال، `pickup` فرض می‌شود. |
| `delivery_address` | object | برای `delivery_type=delivery` اجباری؛ شامل `recipient_name`، `recipient_phone` و `address_line`، با فیلدهای اختیاری `label`، `postal_code`، `latitude` و `longitude`. |
| `packaging_type` | `none` / `simple` / `special` | در صورت عدم ارسال، `none` فرض می‌شود. |
| `delivery_date` | `YYYY-MM-DD` | اختیاری؛ فقط در صورت ارسال ذخیره می‌شود. |
| `delivery_slot_id` | string، حداکثر ۶۴ کاراکتر | اختیاری؛ فقط در صورت ارسال ذخیره می‌شود. |

Backend مجموع فاکتور را از subtotal، discount، delivery fee و تعرفهٔ بسته‌بندی محاسبه می‌کند؛ مقدار `total_amount` ارسالی از کلاینت پذیرفته نمی‌شود. مقدار `packaging_fee` در درخواست ایجاد POS پذیرفته نمی‌شود و Backend آن را از `StoreSetting.packaging_prices` سمت سرور تعیین می‌کند؛ برای `none` همیشه صفر است. اطلاعات تحویل در `delivery_address_snapshot` ذخیره می‌شود و در پاسخ Admin به شکل `delivery_address` برمی‌گردد. Legacy orderهایی که این Snapshot را ندارند، به‌صورت خودکار pickup یا نوع بسته‌بندی مشخص فرض نمی‌شوند.

### تعرفهٔ بسته‌بندی سمت سرور

`PATCH /api/v1/admin/settings` نسخه‌دار، فیلد زیر را می‌پذیرد:

```json
{
  "version": 1,
  "packaging_prices": { "none": 0, "simple": 50000, "special": 150000 }
}
```

هر سه مقدار باید integer نامنفی باشند. UI تنظیمات Admin این مقادیر را از API می‌خواند و در سرور ذخیره می‌کند؛ مبلغ کلاینت برای ایجاد سفارش مرجع محاسبه نیست. پاسخ سفارش همچنان `packaging_fee` ذخیره‌شده را برمی‌گرداند.

### اعتبارسنجی Optionها و Reorder

- هر `items[].options[].value_id` باید به Option همان MenuItem تعلق داشته باشد و فعال/قابل‌انتخاب باشد؛ Backend قیمت `price_delta` را از رکورد سرور می‌خواند و مبلغ ارسالی کلاینت را مبنا قرار نمی‌دهد.
- `is_required`، `min_selections` و `max_selections` در Backend enforce می‌شوند؛ درخواست نامعتبر قبل از ایجاد Order رد می‌شود.
- Reorder یک پیش‌نویس unpaid/deferred جدید می‌سازد و tender/receipt/payment/refund قبلی را کپی نمی‌کند. اگر سفارش مبنا دارای delivery date/slot یا notes باشد و POS فعلی نتواند آن‌ها را بازیابی کند، Reorder به‌صورت fail-closed متوقف می‌شود؛ نباید داده را خاموش حذف کند.

## جزئیات سفارش

`GET /api/v1/admin/orders/{id}`

این endpoint همچنان همان `AdminOrderResource` موجود را برمی‌گرداند؛ تغییر فهرست سفارش‌ها قرارداد Detail را تغییر نمی‌دهد. شکل `data` شامل گروه‌های زیر است:

- شناسه و وضعیت: `id`، `order_number`، `customer_id`، `status`، `order_type`، `version`، `created_at` و `updated_at`.
- روابط بارگذاری‌شده: `customer {id, name, phone, customer_code, membership_code}` و `sales_channel {id, code, name}`. دو کد هویتی ممکن است `null` باشند.
- پرداخت: `payment_method`، `payment_status`، `paid_amount`، `remaining_amount`، `payment_reconciliation_required` و `can_retry_payment`.
- مبالغ فاکتور: `subtotal`، `discount_amount`، `tax_amount`، `delivery_fee`، `total_amount` و `coupon_code`.
- تحویل و یادداشت: `delivery_address`، `delivery_date`، `delivery_slot_id`، `delivery_type`، `packaging_type`، `packaging_fee`، `notes` و `estimated_ready_at`.
- شرایط و بازخورد: `accepted_terms_version`، `feedback_rating`، `feedback_comment` و `feedback_at`.
- لغو/ابطال: `cancelled_at`، `cancel_reason`، `voided_at`، `void_reason` و `refund_method`.
- اقلام: `items[]` با `id`، `menu_item_id`، `name`، `unit`، `unit_price`، `quantity`، `line_subtotal` و `options[]`؛ هر Option شامل `option_key`، `option_name`، `value_name` و `price_delta` است.
- تاریخچه: `status_history[]` با `from_status`، `to_status`، `reason`، `actor_user_id`، `meta` و `created_at`.
- وضعیت پیامک فاکتور: `invoice_sms_status`، `invoice_sms_sent_at`، `invoice_sms_count` و `is_snappfood`.

`payment_status` یکی از وضعیت‌های Payment ذکرشده در ادامه یا مقدار مشتق‌شدهٔ `unknown` است. مقدار `unknown` به معنی پرداخت تأییدشده نیست؛ برای Legacy POS بدون Payment ledger، `payment_reconciliation_required=true` می‌شود.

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
- وضعیت‌های Payment: `pending`، `redirected`، `paid`، `failed`، `cancelled`، `expired`؛ مقدار مشتق‌شدهٔ `unknown` نیز برای سفارش POS قدیمیِ بدون Payment ledger و نیازمند تطبیق برگردانده می‌شود.
- روش‌های پرداخت سفارش: `online`، `pos` و `cash` برای سفارش‌های جدید POS؛ `card_to_card` فقط برای فیلتر/نمایش سوابق تاریخی باقی مانده و در ایجاد POS جدید رد می‌شود. سفارش جدید Snappfood با `is_snappfood=true` باید `payment_method=online` داشته باشد و یک Payment Paid با provider=`Snappfood` در لحظه ایجاد ثبت می‌کند. رسید عمومی Card-to-Card لینک فاکتور جریان جداگانه `pending_review` است.
- `paid_at` روی رکورد Payment قرار دارد، نه روی Order؛ پاسخ Order به‌جای آن وضعیت پرداخت و مقادیر `paid_amount` و `remaining_amount` را می‌دهد.
- در Schema فعلی Order ستون `delivered_at` وجود ندارد. زمان رخدادهای انتقال وضعیت در `status_history.created_at` ثبت می‌شود.

## محدودیت و وضعیت زیرساخت

- محدودکنندهٔ فعلی Admin API برابر ۱۲۰ درخواست در دقیقه به‌ازای IP است؛ از حداقل ۲۰ درخواست در دقیقهٔ موردنیاز این endpoint بیشتر است و در این تغییر کاهش داده نمی‌شود.
- تنظیم پیش‌فرض اتصال Backend در سورس MySQL با charset `utf8mb4` و collation پیش‌فرض `utf8mb4_unicode_ci` است. CI از MySQL 8.4 استفاده می‌کند. Engine و collation واقعی دیتابیس Staging از داخل این تغییر قابل مشاهده نیست و باید در QC با Query فقط‌خواندنی تأیید شود.
- این تغییر migration ندارد. Rollback با revert کردن PR انجام می‌شود.
