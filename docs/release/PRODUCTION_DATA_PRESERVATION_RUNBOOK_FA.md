# راهنمای حفاظت از داده‌های Production پیش از انتشار Otragh

## هدف و اصل غیرقابل مذاکره

این راهنما برای انتشار نسخهٔ جدید Otragh روی Production است. انتشار باید بدون حذف، بازنشانی، جایگزینی یا پنهان‌شدن ناخواستهٔ اطلاعات قبلی انجام شود.

موارد زیر دادهٔ کسب‌وکار محسوب می‌شوند و باید حفظ شوند:

- مشتریان و سوابق ثبت‌نام و اطلاعات مالی آن‌ها
- سفارش‌ها، فاکتورها، ردیف اقلام و تاریخچهٔ وضعیت سفارش
- پرداخت‌ها، تلاش‌های پرداخت و سوابق بازبینی/تطبیق
- دسته‌بندی‌ها، کالاها/آیتم‌ها، کانال‌های فروش و موجودی‌ها
- پیامک‌ها و تاریخچهٔ ارسال پیامک فاکتور
- کوپن‌ها، مصرف کوپن‌ها، لاگ‌های حسابرسی و سایر سوابق عملیاتی

**هیچ‌گاه برای انتشار Production از `migrate:fresh`، `db:wipe`، `truncate`، اجرای Seeder آزمایشی، Prelaunch Reset یا حذف و ساخت مجدد دیتابیس استفاده نشود.**

## ۱. هویت دقیق بستهٔ انتشار

قبل از هر اقدام، این چهار مقدار باید ثبت و با یکدیگر تطبیق داده شوند:

1. SHA شاخهٔ `develop` که CI آن موفق شده است.
2. SHA بستهٔ نهایی در `deploy/staging`؛ این مقدار با Source SHA متفاوت است.
3. مقدار `source_commit` و `build_run_id` در `public/release.json`.
4. SHA فعلی `deploy/production` و نتیجهٔ مقایسهٔ ancestry.

تأیید دیتابیس باید به SHA کامل ۴۰ کاراکتری بستهٔ مقصد متصل شود، نه به Source SHA یا SHA شاخهٔ develop.

## ۲. Backup واقعی Production

این مرحله باید توسط مالک از طریق رابط cPanel انجام شود؛ هیچ SSH یا Terminal لازم نیست.

1. از cPanel وارد **Backup Wizard** شوید.
2. از دیتابیس Production یک نسخهٔ پشتیبان کامل تهیه کنید؛ در صورت امکان، علاوه بر آن خروجی SQL کامل از phpMyAdmin نیز بگیرید.
3. فایل Backup را در مسیر خصوصی خارج از `public_html` نگه دارید.
4. وجود فایل، اندازهٔ غیرصفر و زمان ایجاد آن را کنترل کنید.
5. Backup را در GitHub، Issue، Notion عمومی یا چت بارگذاری نکنید.
6. پیش از انتشار مطمئن شوید روش بازیابی Backup و مسئول اجرای آن مشخص است.

Backup جایگزین تست Migration نیست. همچنین Restore کردن Backup پس از شروع ثبت سفارش‌های جدید می‌تواند داده‌های جدید را حذف کند؛ بنابراین Restore فقط پس از توقف کنترل‌شدهٔ نوشتن داده‌ها و تأیید مالک مجاز است.

## ۳. ثبت Baseline فقط‌خواندنی پیش از انتشار

در phpMyAdmin، دیتابیس **Production** را انتخاب کنید. ابتدا وجود جدول‌های موردنیاز را کنترل کنید:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_name IN (
    'users', 'customers', 'categories', 'menu_items',
    'sales_channels', 'orders', 'order_items', 'payments',
    'sms_messages', 'daily_inventories', 'coupons',
    'coupon_redemptions', 'audit_logs'
  )
ORDER BY table_name;
```

سپس Query زیر را اجرا و خروجی را به‌عنوان Baseline خصوصی نگه دارید:

```sql
SELECT 'users' AS table_name, COUNT(*) AS row_count, MIN(id) AS min_id, MAX(id) AS max_id FROM users
UNION ALL
SELECT 'customers', COUNT(*), MIN(id), MAX(id) FROM customers
UNION ALL
SELECT 'categories', COUNT(*), MIN(id), MAX(id) FROM categories
UNION ALL
SELECT 'menu_items', COUNT(*), MIN(id), MAX(id) FROM menu_items
UNION ALL
SELECT 'sales_channels', COUNT(*), MIN(id), MAX(id) FROM sales_channels
UNION ALL
SELECT 'orders', COUNT(*), MIN(id), MAX(id) FROM orders
UNION ALL
SELECT 'order_items', COUNT(*), MIN(id), MAX(id) FROM order_items
UNION ALL
SELECT 'payments', COUNT(*), MIN(id), MAX(id) FROM payments
UNION ALL
SELECT 'sms_messages', COUNT(*), MIN(id), MAX(id) FROM sms_messages
UNION ALL
SELECT 'daily_inventories', COUNT(*), MIN(id), MAX(id) FROM daily_inventories
UNION ALL
SELECT 'coupons', COUNT(*), MIN(id), MAX(id) FROM coupons
UNION ALL
SELECT 'coupon_redemptions', COUNT(*), MIN(id), MAX(id) FROM coupon_redemptions
UNION ALL
SELECT 'audit_logs', COUNT(*), MIN(id), MAX(id) FROM audit_logs;
```

اگر یکی از جدول‌های اختیاری در دیتابیس موجود نبود، آن جدول را از Query حذف کنید؛ خطای نبود جدول را با تغییر ساختار دیتابیس حل نکنید.

قدیمی‌ترین و جدیدترین تاریخ سفارش و مشتری را نیز ثبت کنید:

```sql
SELECT COUNT(*) AS order_count, MIN(created_at) AS first_order_at, MAX(created_at) AS latest_order_at
FROM orders;

SELECT COUNT(*) AS customer_count, MIN(created_at) AS first_customer_at, MAX(created_at) AS latest_customer_at
FROM customers;
```

این Queryها فقط‌خواندنی هستند. هیچ خروجی شامل اطلاعات شخصی مشتریان را در Issue یا چت منتشر نکنید؛ فقط نتیجهٔ Aggregate و غیرشخصی را ثبت کنید.

## ۴. پیش‌نیازهای Migration پرداخت

دو Query زیر باید روی دیتابیس Production اجرا شوند. نتیجهٔ هر دو باید دقیقاً صفر باشد.

**Query A — گروه‌های دارای بیش از یک پرداخت فعال:**

```sql
SELECT COUNT(*) AS duplicate_active_order_groups
FROM (
    SELECT order_id
    FROM payments
    WHERE status IN ('pending', 'redirected')
    GROUP BY order_id
    HAVING COUNT(*) > 1
) AS duplicates;
```

**Query B — سفارش دارای پرداخت موفق و پرداخت فعال هم‌زمان:**

```sql
SELECT COUNT(DISTINCT active.order_id) AS paid_with_active_order_groups
FROM payments AS active
JOIN payments AS paid
    ON paid.order_id = active.order_id
WHERE active.status IN ('pending', 'redirected')
  AND paid.status = 'paid';
```

اگر هرکدام غیرصفر بود، انتشار متوقف می‌شود. هیچ Payment یا Order را برای سبزکردن Query حذف یا به‌صورت خودکار تغییر ندهید؛ موارد باید جداگانه بررسی و با تأیید مالک تطبیق داده شوند.

پس از تعیین SHA دقیق بسته، در فایل خصوصی `.env` Production فقط این تأییدها باید تنظیم شوند:

```env
OTRAGH_DB_PREFLIGHT_APPROVED=true
OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact-deploy-production-package-sha>
```

مقدار SHA باید دقیقاً با بسته‌ای که قرار است Deploy شود برابر باشد. مقادیر Secret و محتوای فایل `.env` نباید به اشتراک گذاشته شوند.

## ۵. ممیزی تغییرات دیتابیس نسخهٔ فعلی

بازبینی Migrationهای جدید نسبت به مبنای Production نشان می‌دهد مسیرهای `up()` برای این انتشار شامل افزودن ستون‌ها، جدول‌ها، ایندکس‌ها و Backfillهای کنترل‌شده هستند؛ دستور حذف رکوردهای کسب‌وکار، `TRUNCATE` یا حذف جدول موجود در مسیر اجرای `up()` مشاهده نشده است.

مهم‌ترین تغییرات:

- پرداخت‌ها: افزودن وضعیت و شناسهٔ پرداخت فعال؛ پیش از ایجاد Unique Index، Migration وجود پرداخت فعال تکراری را بررسی می‌کند و در صورت وجود، متوقف می‌شود.
- پیامک فاکتور: افزودن ستون‌های وضعیت و زمان ارسال به سفارش‌ها و Backfill از `sms_messages`. قید Unique قدیمی روی `sms_messages.order_id` به ایندکس عادی تبدیل می‌شود تا تاریخچهٔ چند تلاش ارسال قابل نگهداری باشد؛ خود رکوردهای پیامک حذف نمی‌شوند.
- مشتریان: ستون‌های جست‌وجو و منبع مشتری اضافه می‌شوند؛ مقدارهای قبلی در ستون‌های جدید Backfill می‌شوند و اطلاعات اصلی مشتری جایگزین یا حذف نمی‌شود.
- کانال‌های فروش: کانال‌های لازم با رفتار `insert-or-ignore` اضافه می‌شوند؛ رکوردهای موجود بازنویسی نمی‌شوند.
- لینک پرداخت، رخداد Callback، ارسال کارت‌به‌کارت و باشگاه مشتریان: جدول‌های جدید ایجاد می‌شوند و جایگزین جدول‌های سفارش، مشتری یا پرداخت موجود نمی‌شوند.
- کلیدهای Idempotency: ظرفیت ستون افزایش می‌یابد؛ رکوردهای قبلی حذف نمی‌شوند.

Seeder عمومی یا دادهٔ Demo جزو فرمان‌های انتشار نیست. اسکریپت Deploy از Migration عادی با `--force` استفاده می‌کند و نباید با `migrate:fresh` یا `db:seed` جایگزین شود.

Prelaunch Reset در محیط Production باید مسدود بماند. هیچ مسیر دستی Reset برای آماده‌سازی انتشار مجاز نیست.

## ۶. ترتیب اجرای انتشار

1. Backup و Baseline Production کامل شود.
2. CI دقیقاً روی SHA نهایی develop موفق باشد.
3. بستهٔ Staging ساخته و هویت آن از روی Manifest بررسی شود.
4. Staging به‌صورت مستقل تست و پذیرفته شود.
5. Preflight دیتابیس Production روی همان بستهٔ نهایی دوباره اجرا شود.
6. تأیید SHA در فایل خصوصی `.env` Production ثبت شود.
7. مالک از GitHub Actions UI، Workflow دستی **Promote staging release to production** را با SHA کامل بستهٔ `deploy/staging` اجرا کند.
8. اسکریپت Promotion فقط باید Fast-forward مجاز را انجام دهد؛ Force-push یا Merge دستی شاخه‌های Artifact ممنوع است.
9. Cronهای Production دست‌نخورده بمانند؛ Poller موجود مسئول دریافت بستهٔ جدید است.
10. پس از Deploy، Release identity و Health و رفتار برنامه بررسی شود.

هیچ اقدام Production پیش از تأیید صریح مالک و تکمیل تمام Gateهای بالا انجام نمی‌شود.

## ۶-الف. محدودیت‌های نمایش کامل تاریخچه

حفظ رکورد در دیتابیس و نمایش آن در رابط کاربری دو کنترل جداگانه‌اند:

- فهرست مدیریت مشتریان به‌صورت پیش‌فرض مشتریان آرشیوشده را مخفی می‌کند. عملیات Archive اطلاعات شخصی را ناشناس‌سازی می‌کند و رکورد را حذف نمی‌کند؛ API با `include_archived` امکان دریافت آن‌ها را دارد. تا زمانی که فیلتر آرشیو در UI افزوده نشده، نبودن یک مشتری آرشیوشده در فهرست عادی به معنی حذف داده نیست.
- بارگذاری فعلی مشتریان در Admin حداکثر ۱۰۰ صفحه با ۱۰۰ رکورد در هر صفحه را می‌خواند. اگر تعداد مشتریان فعال بیش از ۱۰٬۰۰۰ باشد، این سقف باید پیش از Production اصلاح شود تا فهرست کامل و بدون truncation باشد.
- گردآوری سفارش‌ها نیز در حال حاضر سقف ۱۰۰ صفحه دارد؛ در صورت عبور از سقف، کل مجموعه ناقص اعلام می‌شود و نباید به‌عنوان تاریخچهٔ کامل نمایش داده شود. اگر تعداد سفارش‌ها بیش از ۱۰٬۰۰۰ باشد، قبل از Production باید صفحه‌بندی/گردآوری به‌صورت مستقل اصلاح و تست شود.

در نتیجه، تعداد دقیق مشتریان و سفارش‌ها در Baseline بخش ۳ باید با سقف‌های بالا مقایسه شود. اگر تعداد از سقف عبور کرد، انتشار را متوقف کنید تا مسیر نمایش همهٔ صفحات اصلاح شود؛ هیچ رکوردی را برای پایین‌آوردن شمارش حذف نکنید.

## ۷. کنترل پس از انتشار

Query Baseline بخش ۳ را پس از Deploy دوباره اجرا کنید و خروجی را با Baseline مقایسه کنید.

- تعداد `customers`، `orders`، `order_items`، `payments` و `sms_messages` نباید کاهش یابد.
- `min_id` و قدیمی‌ترین تاریخ‌ها نباید جلوتر بروند.
- افزایش تعداد رکوردها به دلیل ثبت سفارش‌های جدید طبیعی است.
- تعداد `sales_channels` ممکن است به‌دلیل افزودن کانال‌های ضروری افزایش یابد.
- وضعیت‌های سفارش و پرداخت را نیز با Baseline مقایسه کنید؛ هیچ رکوردی نباید برای اصلاح گزارش‌ها حذف یا به وضعیت دیگری تبدیل شود.

سپس این رفتارها کنترل شوند:

- فهرست مشتریان با پیمایش تمام صفحات
- مشاهدهٔ تمام فاکتورهای هر مشتری و سوابق سفارش
- سوابق فروش و مشاهدهٔ فاکتورهای قدیمی
- گزارش‌های فروش، کالا و مشتریان در حالت بدون فیلتر تاریخ؛ باید از قدیمی‌ترین داده تا امروز باشند
- دسترسی به دسته‌بندی‌ها و آیتم‌های قدیمی
- تاریخچهٔ پیامک و وضعیت‌های موجود
- حفظ پرداخت‌های قدیمی و نمایش جداگانهٔ مبالغ POS تطبیق‌نیافته

سفارش‌های نقدی/کارت‌خوان قدیمی که رکورد تسویهٔ معتبر ندارند، نباید به‌صورت خودکار «پرداخت‌شده» فرض شوند. آن‌ها باید در بخش مبلغ‌های تطبیق‌نیافته باقی بمانند تا تطبیق مالی واقعی انجام شود.

## ۸. Rollback امن

- Rollback اولیه فقط به نسخهٔ قبلی برنامه و Release قبلی محدود است.
- Migrationهای Production را به‌صورت خودکار Rollback نکنید.
- اجرای `migrate:rollback` یا `down()` بدون طرح مستقل و تأیید مالک ممنوع است؛ بعضی Migrationها در `down()` ستون یا جدول جدید را حذف می‌کنند.
- اگر Migration شکست خورد، Deploy باید متوقف شود؛ از اجرای دستی DDL یا حذف رکورد برای عبور از خطا خودداری کنید.
- اگر شمارش رکوردهای اصلی کاهش یافت یا تاریخچه ناقص شد، نوشتن عملیات حساس را متوقف و موضوع را با Backup و Baseline بررسی کنید. Restore کردن Backup فقط با تصمیم مالک و پس از بررسی سفارش‌های جدید مجاز است.

## ۹. قابلیت‌های خارج از دامنهٔ این Release

بر اساس تصمیم ثبت‌شدهٔ قبلی، موارد زیر در این چرخه انجام نمی‌شوند:

- Issue #6 — پیامک تبلیغاتی، کمپین و مناسبت‌ها
- Issue #174 — پیش‌سفارش زمان‌بندی‌شده هنگام بسته‌بودن فروشگاه و اعلان‌های مرتبط

هر تغییر جدید در تجربهٔ پرداخت، لینک پرداخت و نمایش وضعیت بازگشت از درگاه باید در چرخهٔ توسعهٔ جداگانه، با تست و پذیرش مستقل انجام شود؛ فعال‌بودن Feature Flagها در بستهٔ Production باید پیش از Promotion به‌صورت صریح تعیین شود.


---

## ۱۰. چک‌لیست اجرایی استاندارد برای انتشارهای بعدی (الزامی)

این بخش برای جلوگیری از تکرار جمع‌آوری اطلاعات و رفت‌وبرگشت‌های غیرضروری اضافه شده است. در هر Release یک Release Record مستقل بسازید و فقط مقادیر متغیر همان انتشار را در آن ثبت کنید. مراحل ثابت این بخش نباید هر بار از نو طراحی شوند.

### ۱۰.۱. آماده‌سازی و شناسنامهٔ Release

- [ ] شماره/نام Release و تاریخ ثبت شود.
- [ ] SHA کامل Source در `develop` ثبت شود.
- [ ] نتیجهٔ CI مربوط به همان Source SHA و لینک Run ثبت شود؛ سبز بودن CI روی SHA دیگر معتبر نیست.
- [ ] SHA کامل Package در `deploy/staging` ثبت شود؛ آن را با Source SHA اشتباه نگیرید.
- [ ] `release-manifest.json` و `public/release.json` از همان بسته خوانده شوند.
- [ ] تطبیق `source_commit`، `source_ref`، `build_run_id` و زمان build در دو Manifest ثبت شود.
- [ ] اختلاف Manifest، تغییر Package SHA بعد از Preflight یا حرکت ناخواستهٔ Branch به معنی توقف و شروع دوبارهٔ بررسی هویت Release است.
- [ ] وضعیت Branch مقصد `deploy/production`، SHA فعلی آن، ancestry و امکان Fast-forward ثبت شود.
- [ ] فهرست PRهای داخل Source SHA و نتیجهٔ CI پس از Merge بررسی شود؛ PR باز، CI قرمز یا تغییر منتشرنشده نباید ناخواسته وارد بسته شود.

### ۱۰.۲. آمادگی محیط و حفاظت داده

- [ ] مالک وجود Backup کامل Production و SQL export را تأیید کند؛ محل Backup خارج از `public_html` باشد.
- [ ] امکان و مسئول Restore مشخص باشد؛ Backup بدون امکان بازیابی، گیت کامل نیست.
- [ ] Baseline غیرشخصی جدول‌ها، row count، min/max ID و قدیمی‌ترین/جدیدترین تاریخ سفارش و مشتری ثبت شود.
- [ ] وجود جدول‌های موردنیاز بررسی شود؛ Queryهای Baseline فقط برای جدول‌های موجود اجرا شوند.
- [ ] دو Query بخش ۴ روی دیتابیس Production اجرا شوند و هر دو دقیقاً صفر باشند.
- [ ] در صورت نتیجهٔ غیرصفر، انتشار متوقف شود؛ هیچ داده‌ای برای عبور از Gate حذف یا بازنویسی نشود.
- [ ] Migrationهای بین نسخهٔ Production و بستهٔ مقصد بررسی شوند؛ DDL مخرب، حذف داده، rename ناسازگار، Backfill سنگین یا قفل طولانی باید جداگانه تحلیل شود.
- [ ] پیش‌نیازهای PHP، Composer، Node build، افزونه‌ها، فضای دیسک، permissionها و سازگاری نسخهٔ دیتابیس از Workflow/هاست بررسی شوند؛ اگر ابزار بررسی مستقیم در دسترس نیست، آن را «تأییدنشده» ثبت کنید، نه PASS.
- [ ] تمام Feature Flagها، درگاه پرداخت، SMS، callback URL، دامنه‌ها و تنظیمات محیطی لازم برای Release مرور شوند؛ مقادیر Secret هرگز در گزارش ثبت نشوند.
- [ ] در فایل خصوصی `.env` فقط تأیید Release دقیق ثبت شود:
  `OTRAGH_DB_PREFLIGHT_APPROVED=true`
  و
  `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact-package-sha>`
- [ ] SHA تأییدشده باید SHA کامل Package مقصد باشد. پس از هر تغییر Package، تأیید قبلی نامعتبر است و Preflight باید تکرار شود.

### ۱۰.۳. پذیرش Staging

- [ ] Staging دقیقاً همان Package SHA موردنظر را اجرا کند.
- [ ] Runtime release marker و `/release.json` با Manifest تطبیق داشته باشند.
- [ ] Health endpoint و API metadata پاسخ مورد انتظار بدهند.
- [ ] تست ورود، خروج، refresh و بازیابی session انجام شود.
- [ ] تست نقش‌ها و دسترسی Admin انجام شود.
- [ ] تست ایجاد/ویرایش مشتری، کالا، دسته‌بندی و سفارش انجام شود.
- [ ] تست فاکتور، پیامک (بدون ارسال واقعی مگر با مجوز جداگانه)، گزارش‌ها و POS انجام شود.
- [ ] تست Storefront، سبد خرید، ثبت سفارش و صفحهٔ حساب مشتری انجام شود.
- [ ] تست درگاه در Sandbox/mock شامل ایجاد لینک، callback، server-side verification، idempotency، retry و reconciliation باشد؛ باز شدن صفحهٔ درگاه به‌تنهایی End-to-End Payment PASS نیست.
- [ ] سناریوهای مرورگر و موبایل/دسکتاپ لازم، از جمله Firefox در پروفایل عادی و clean profile، تست شوند.
- [ ] سوابق قدیمی، صفحه‌بندی کامل و گزارش‌های بدون فیلتر تاریخ بررسی شوند.
- [ ] هر تستی که اجرا نشده است صریحاً NOT TESTED بماند؛ آن را با «همه‌چیز OK» جایگزین نکنید.
- [ ] هر خطا/ناپایداری با زمان، مسیر، شرایط بازتولید و شواهد غیرحساس ثبت شود؛ از ثبت Cookie، OTP، Token یا Secret خودداری شود.
- [ ] پس از پذیرش، Staging Poller به دقیقاً همان Command و Schedule اولیه بازگردد. فقط ردیف Poller مجاز است؛ Scheduler و Queue دست‌نخورده بمانند.

### ۱۰.۴. Promotion و اجرای Production

- [ ] آخرین Source SHA، Package SHA، Manifest، CI، Staging QC و Preflight دوباره با یکدیگر تطبیق داده شوند.
- [ ] مالک صریحاً تأیید کند که همین Package SHA مشخص باید به Production برود.
- [ ] Workflow رسمی `Promote staging release to production` از GitHub Actions UI با Package SHA کامل اجرا شود.
- [ ] نتیجهٔ Workflow، actor، زمان، input SHA، run URL و conclusion در Release Record ثبت شود.
- [ ] Promotion باید فقط مسیر مجاز Fast-forward را طی کند؛ force push، تغییر دستی artifact یا انتخاب Source SHA به‌جای Package SHA ممنوع است.
- [ ] Production deploy Poller، Scheduler و Queue فقط مطابق وضعیت واقعی و مستند cPanel مدیریت شوند. در این پروژه Production deploy Cron عمداً غیرفعال/قفل شده است؛ بدون بازبینی زندهٔ cPanel و مجوز صریح مالک آن را فعال یا تغییر ندهید.
- [ ] هیچ Poller یا اسکریپت Deploy را از Terminal یا به‌صورت دستی اجرا نکنید، مگر Runbook اختصاصی و مجوز مستقل چنین کاری را صریحاً اجازه دهد.
- [ ] اگر Lock فعال، پیام `Another backend pull is active` یا وضعیت مبهم مشاهده شد، Lock را حذف نکنید و عملیات را متوقف کنید.
- [ ] هیچ Scheduler، Queue، Cron نامرتبط یا تنظیمات محیطی در جریان Promotion تغییر نکند.

### ۱۰.۵. Post-deploy و پذیرش نهایی

- [ ] Release marker فعال Production و `/release.json` دقیقاً Package/Source/Build مورد انتظار را نشان دهند.
- [ ] Health endpoint، API metadata، TLS/دامنه و لاگ‌های خطا بررسی شوند.
- [ ] Login/session، Admin، Storefront، ایجاد سفارش، نمایش فاکتور و مسیرهای حساس کسب‌وکار تست شوند.
- [ ] پرداخت فقط با روش تست مجاز و کنترل‌شده بررسی شود؛ از پرداخت واقعی بدون مجوز مستقل خودداری شود.
- [ ] Queryهای Baseline دوباره اجرا و با Baseline پیش از انتشار مقایسه شوند.
- [ ] کاهش غیرمنتظره در شمارش یا تغییر min ID/قدیمی‌ترین تاریخ، Gate شکست است و باید بررسی شود.
- [ ] رشد طبیعی ناشی از سفارش‌های جدید در حین انتشار از اختلاف دادهٔ مخرب تفکیک شود.
- [ ] همهٔ صفحات، گزارش‌های تاریخی و داده‌های قدیمی از UI بررسی شوند؛ وجود رکورد در DB به‌تنهایی اثبات نمایش کامل آن نیست.
- [ ] Release Record با نتیجهٔ هر Gate، شواهد، تست‌های اجرا نشده، هشدارها و تأیید نهایی تکمیل شود.
- [ ] فقط پس از تکمیل همهٔ Gateها Release به‌عنوان Production ACCEPTED علامت‌گذاری شود.

### ۱۰.۶. شرایط توقف و Rollback

انتشار باید متوقف شود اگر هرکدام از موارد زیر رخ دهد: Backup تأییدنشده، CI ناموفق، اختلاف Manifest، Package SHA نامشخص، Preflight غیرصفر، Staging QC ناقص/ناموفق، approval مفقود یا متعلق به SHA دیگر، Promotion ناموفق، Release identity نادرست، Health ناموفق، یا کاهش غیرمنتظرهٔ داده.

Rollback برنامه فقط طبق روش امن بخش ۸ انجام شود. Rollback دیتابیس خودکار نیست و هرگز نباید با `migrate:rollback`، `down()`، `migrate:fresh`، `db:wipe` یا Restore بی‌برنامه انجام شود.

### ۱۰.۷. جلوگیری از پرسش‌های تکراری در Releaseهای بعدی

- اطلاعات ثابت و تأییدشدهٔ Cron، مسیر Repository، محدودیت‌های cPanel و فرمان‌های مجاز از `docs/operations/CPANEL_CRON_INVENTORY.md` خوانده شوند؛ از مالک دوباره پرسیده نشوند مگر وضعیت زنده تغییر کرده باشد.
- تاریخچهٔ Releaseها در فایل‌های Release Record باقی بماند؛ برای هر انتشار، فایل جدید ساخته شود و گزارش قبلی بازنویسی نشود.
- از مالک فقط مواردی پرسیده شود که واقعاً در دسترس اوست و از ابزارهای متصل قابل مشاهده نیست؛ نمونه: تأیید Backup خصوصی، خروجی Queryهای phpMyAdmin، تنظیم private .env و اجرای Workflow دستی در UI.
- اگر ابزار/دسترسی لازم موجود نیست، دقیقاً همان مرحله و دلیل محدودیت را ثبت کنید؛ ادعای اجرای موفق نکنید و کل چک‌لیست را دوباره از ابتدا از مالک نخواهید.
- گزارش‌ها باید PASS / FAIL / NOT TESTED / BLOCKED را برای هر Gate به‌صورت جداگانه به‌کار ببرند.
