# ADR-019: سیاست تسویه کارت‌به‌کارت در POS
**وضعیت:** Superseded for Snappfood POS on 2026-12-02  
**تاریخ:** 2026-11-29  
**دامنه:** Historical decision for Issue #31; not the active Snappfood POS policy



## تصمیم جاری مالک — 2026-12-02 (مقدم بر تصمیم تاریخی)

مالک محصول فرآیند واقعی Snappfood را تأیید کرده است:

- سفارش با نشانگر/چک‌باکس Snappfood در پنل ادمین مشخص می‌شود؛ این نشانگر Snapshot زمان ثبت سفارش است و پس از ایجاد سفارش POS تغییر نمی‌کند.
- روش پرداخت سفارش `online` و ارائه‌دهنده `Snappfood` است.
- مشتری هنگام ثبت سفارش در Snappfood پرداخت را انجام می‌دهد؛ بنابراین فاکتور از همان زمان پرداخت‌شده است.
- واریز دوره‌ای Snappfood به حساب کسب‌وکار، تسویه پلتفرم با پذیرنده است و نباید به‌عنوان پرداخت دوم مشتری یا رویداد تأیید دستی برای هر فاکتور مدل شود.
- برای این جریان، endpoint تأیید دستی کارت‌به‌کارت، دلیل/مرجع بانکی، PaymentAttempt از نوع Reconcile یا UI تطبیق جداگانه لازم نیست.

این تصمیم، ADR-019 را در دامنه سفارش‌های Snappfood POS جایگزین می‌کند. مسیر عمومی فاکتور کارت‌به‌کارت که در آن مشتری رسید ارسال می‌کند همچنان یک جریان مستقل است و تا تأیید مجاز اپراتور `pending_review` باقی می‌ماند.

پیاده‌سازی قرارداد جدید در PR #139 و Branch `fix/snappfood-online-provider-payment` در جریان است؛ PR در 2026-12-03 هنوز باز و Merge نشده است. آخرین SHA ثبت‌شده `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8` است. اجرای CI روی SHA قبلی به علت PHPStan شکست خورد و شرط زائد در SHA جاری حذف شده؛ نتیجه CI جاری هنوز باید تأیید شود. Package فعلی Staging همچنان نگاشت قدیمی `card_to_card` را دارد؛ این ADR تصمیم محصول را ثبت می‌کند، نه ادعای انتشار/تأیید Runtime. هیچ اصلاح تاریخی، backfill یا عملیات Production در این تغییر مجاز نیست؛ Production همچنان FROZEN / NO TOUCH است.

## زمینه
در POS، انتخاب `payment_method=card_to_card` ممکن است صرفاً روش مورد انتظار پرداخت را ثبت کند؛ اما به‌تنهایی اثبات نمی‌کند وجه به حساب کسب‌وکار رسیده یا مدیر آن را بررسی کرده است. ثبت سفارش به‌عنوان Paid بدون تأیید دریافت وجه می‌تواند گزارش فروش، مانده مطالبات و تطبیق مالی را مخدوش کند.

این موضوع با رسید کارت‌به‌کارت مشتری در صفحه عمومی یکسان نیست؛ رسید عمومی نیز باید تا بررسی مدیر در وضعیت `pending_review` بماند.

## تصمیم تاریخی (برای Snappfood POS در 2026-12-02 منسوخ شد)
**سیاست B در تاریخ 2026-11-29 انتخاب شده بود:** انتخاب `card_to_card` در POS به‌تنهایی سفارش را Paid نمی‌کند. سفارش تا زمان ثبت تأیید مستقل دریافت وجه توسط کاربر مجاز، Pending/Review باقی می‌ماند.

تأیید باید:
- یک Action مستقل و مجاز باشد؛
- Actor و زمان و دلیل/مرجع بررسی را Audit کند؛
- از ایجاد Payment تکراری جلوگیری کند؛
- مبلغ تأییدشده را با مبلغ سفارش تطبیق دهد؛
- در گزارش‌ها، «فروش ثبت‌شده»، «وجه دریافت‌شده» و «در انتظار تأیید» را از هم جدا کند.

## پیامدها
- جلوگیری از شناسایی زودهنگام درآمد/وجه وصول‌نشده؛
- نیاز به UI و جریان تأیید روشن برای اپراتور/مدیر؛
- گزارش POS باید سفارش‌های کارت‌به‌کارت Pending را از مبالغ Paid جدا کند؛
- تا زمانی که جریان تأیید در POS و API با تست پوشش داده نشده، نباید از ظاهر گزارش به‌عنوان تأیید صحت تسویه استفاده کرد.

## Acceptance Criteria
1. انتخاب روش کارت‌به‌کارت، به‌تنهایی وضعیت Payment یا Order را Paid نکند.
2. فقط تأیید مستقل و مجاز، با کنترل مبلغ و قفل/Idempotency، بتواند تسویه را ثبت کند.
3. رد یا عدم تأیید، سفارش را Paid نکند.
4. گزارش‌ها مجموع Paid و Pending Review را جدا نشان دهند.
5. تست‌های دسترسی، مبلغ نامنطبق، تکرار درخواست، هم‌زمانی و Audit وجود داشته باشند.
6. رسید عمومی و جریان POS هر دو از یک قاعده مالی امن پیروی کنند؛ اما نوع مدرک/Actor آن‌ها در Audit مشخص باشد.

## ممنوعیت
تا تکمیل تست‌ها و QC استیجینگ، تغییر وضعیت مالی سفارش‌های Production یا اصلاح دستی رکوردهای مالی ممنوع است.

## Owner decision and implementation update — 2026-12-03

The historical Card-to-Card settlement framing in this ADR does **not** apply to Snappfood POS orders. The owner confirmed that the customer pays Snappfood at order time; therefore a newly created Snappfood POS order is classified as online, uses Payment provider Snappfood, and is Paid immediately. The platform's later batch payout to the merchant is not an individual invoice payment lifecycle.

PR #139 implemented this rule and merged into develop at 63b332c7951352935e8dabce42a968812a022fc0; final PR-head CI run #47031543591 passed. The source flag is an immutable order-time snapshot. Existing legacy Snappfood card_to_card records are not backfilled, converted, or manually reconciled. Public invoice-link Card-to-Card receipt review remains a separate flow and continues to use pending_review.

**Acceptance status:** implementation and CI complete; exact-SHA Staging release and runtime QC pending. This ADR does not authorize deployment or Production changes.
