# راهنمای عملیات مالک Otragh در cPanel — بدون Terminal/SSH

**محدودیت قطعی:** پنل cPanel هاست Otragh هیچ Terminal/SSH در اختیار مالک قرار نمی‌دهد. همهٔ مراحل این راهنما فقط با رابط گرافیکی انجام می‌شوند. هیچ دستیار یا توسعه‌دهنده‌ای نباید از مالک اجرای دستور shell یا SSH بخواهد.

هیچ رمز، Token، کلید API، رمز دیتابیس، Merchant ID خصوصی یا اطلاعات بانکی را در چت، GitHub، Issue یا Notion ننویسید.

## ۱) ابزارهای در دسترس و روش کار

- **File Manager:** مشاهده/ویرایش فایل‌های مجاز، از جمله فایل محیطی خصوصی Staging.
- **Git Version Control:** مشاهده مخزن‌ها، شاخه checkoutشده و وضعیت مخزن؛ از گزینه Deploy HEAD Commit به‌عنوان جایگزین اسکریپت deploy استفاده نکنید مگر مستندات همان Release صریحاً آن را تأیید کند.
- **Cron Jobs:** مشاهده/مدیریت زمان‌بندی‌های از قبل پیکربندی‌شده. هیچ Cron موجود را بدون دستورالعمل مرحله‌ای و تأیید مالک تغییر ندهید.
- **phpMyAdmin:** فقط بررسی دیتابیس و اجرای Queryهای read-only در مرحله Preflight؛ اجرای Migration یا تغییر مستقیم داده از این مسیر ممنوع است.
- **GitHub Actions UI:** اجرای دستی Workflow انتشار Staging و مشاهده نتیجه آن.
- **Error Logs / فایل‌های لاگ:** بررسی پیام‌های خطا از طریق رابط cPanel و Debug API مجاز Staging.

اگر کاری با این ابزارها ممکن نیست، آن را صریحاً به‌عنوان محدودیت دسترسی گزارش کنید. Terminal را فرض نکنید.

## ۲) تفکیک محیط‌ها — هرگز جابه‌جا نشوند

| مورد | Staging | Production |
|---|---|---|
| دامنه | `https://dev.otragh3.ir` | `https://otragh3.ir` |
| مخزن cPanel | `otragh-backend` | `otragh-production` |
| شاخه | `deploy/staging` | `deploy/production` |
| ریشه برنامه | `~/otragh-app` | `~/otragh-production-app` |
| مسیر Release | `~/otragh-releases/backend` | `~/otragh-releases/production` |
| فایل env خصوصی | `~/otragh-app/shared/.env` | `~/otragh-production-app/shared/.env` |

در فهرست Git Version Control مالک دقیقاً همین دو مخزن را تأیید کرده است؛ مخزن Frontend جداگانه‌ای در این پنل وجود ندارد. Cronهای Backend Staging، Scheduler و Queue از قبل پیکربندی شده‌اند. Cron مستقلی برای poll/deploy فرانت‌اند در فهرست ارائه‌شده وجود ندارد. این شواهد به معنی مجوز تغییر Production نیست.

## ۳) مشاهده و ویرایش فایل env مخصوص Staging

1. وارد cPanel شوید و **File Manager** را باز کنید.
2. از **Settings** گزینه **Show Hidden Files (dotfiles)** را فعال کنید.
3. مسیر `otragh-app/shared/.env` را باز کنید.
4. فقط کلیدهای دقیقاً اعلام‌شده در تسک را تغییر دهید؛ فایل Production را باز یا ویرایش نکنید.
5. پس از ذخیره، فقط اعلام کنید «تغییر Staging ذخیره شد». مقدار Secretها را ارسال نکنید.
6. تغییرات env تا زمان اجرای deploy که config cache را بازسازی می‌کند ممکن است در Runtime دیده نشوند.

اگر ویرایشگر cPanel خطا داد، فایل را از File Manager دانلود، به‌صورت محلی ویرایش و با همان نام و گزینه Overwrite بارگذاری کنید. مراقب باشید فایل به `.env.txt` تبدیل نشود.

## ۴) Preflight دیتابیس پرداخت — کنترل واقعی در Migration

در این مرحله فقط از phpMyAdmin و Queryهای خواندنی استفاده کنید. هیچ `UPDATE`، `DELETE` یا تغییر وضعیت پرداخت اجرا نکنید.

**۱. تعداد سفارش‌هایی که بیش از یک پرداخت فعال دارند باید صفر باشد:**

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

**۲. تعداد سفارش‌هایی که هم‌زمان یک پرداخت Paid و یک پرداخت Active دارند باید صفر باشد:**

```sql
SELECT COUNT(DISTINCT active.order_id) AS paid_with_active_order_groups
FROM payments AS active
JOIN payments AS paid ON paid.order_id = active.order_id
WHERE active.status IN ('pending', 'redirected')
  AND paid.status = 'paid';
```

این دو شرط در Migrationهای D1 نیز مستقیماً روی دیتابیس مقصد دوباره بررسی می‌شوند. Migration بعدی هم یکتایی `active_order_id` را قبل از ایجاد Unique Index کنترل می‌کند. اگر هر Query عددی غیر از صفر برگرداند، انتشار را متوقف کنید و نتیجه را فقط به‌صورت تعداد/وضعیت sanitized گزارش دهید؛ هیچ رکوردی را دستی حذف یا اصلاح نکنید.

**Q1 تا Q6 حذف شده‌اند.** در کد، معنای Q1 و Q3 تا Q6 تعریف نشده بود و Q2 هم همان کنترل پرداخت‌های فعال را دوباره به شکل یک مقدار دستی مطالبه می‌کرد. از این پس هیچ مقدار ساختگی یا رشته تأییدی برای این کلیدها لازم نیست.

گیت انتشار فقط به دو مقدار در فایل خصوصی Staging نیاز دارد:
- `OTRAGH_DB_PREFLIGHT_APPROVED=true`
- `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<SHA دقیق ۴۰ کاراکتری deploy/staging>`

این تأیید فقط برای همان SHA معتبر است. Migrationها مستقل از این تأیید، وضعیت واقعی دیتابیس را بررسی می‌کنند و در صورت تعارض متوقف می‌شوند.

## ۵) انتشار کنترل‌شده Staging

1. ابتدا SHA و وضعیت فعلی شاخه‌ها و Workflow را از GitHub تازه‌خوانی کنید.
2. پیش از اجرای Workflow، برنامه زمان‌بندی poll/deploy Staging را بررسی کنید تا Release جدید قبل از ثبت Preflight به Migration نرسد. اگر لازم است Cron مربوط به poll/deploy موقتاً متوقف شود، فقط با دستورالعمل دقیق، ثبت وضعیت فعلی و برنامه روشن برای فعال‌سازی مجدد انجام شود؛ Scheduler و Queue را با آن اشتباه نگیرید.
3. در GitHub → Actions، Workflow **Backend CI and cPanel release** را باز کنید، **Run workflow** را بزنید و حتماً Branch را روی `develop` قرار دهید.
4. پس از موفقیت Workflow، SHA دقیق بسته‌بندی‌شده در `deploy/staging` را از GitHub بخوانید. SHA منبع `develop` جایگزین آن نیست.
5. فقط `OTRAGH_DB_PREFLIGHT_APPROVED=true` و SHA دقیق `deploy/staging` را پس از تأیید واقعی در فایل خصوصی Staging تنظیم کنید؛ Q1 تا Q6 دیگر وجود ندارند.
6. poll/deploy Cron فقط پس از آماده بودن Preflight مجاز است. پس از deploy، از روی `release.json` و Health endpoint تأیید کنید که همان Release اجرا شده است.
7. اگر Cron را موقتاً غیرفعال کردید، پس از تکمیل تنظیمات و کنترل دوباره حتماً آن را فعال کنید. هیچ‌گاه آن را رهاشده/خاموش باقی نگذارید.

این مراحل فعلاً فقط برای Staging هستند. هیچ Workflow یا تنظیم Production را اجرا یا تغییر ندهید.

## ۶) تنظیمات پرداخت و محدودیت تست

- درگاه آنلاین این محدوده فقط **Zibal** است؛ Zarinpal جزو Scope فعلی نیست.
- Callback استیجینگ: `https://dev.otragh3.ir/api/v1/payments/zibal/callback`.
- در محیط غیر Production، Merchant آزمایشی Zibal می‌تواند `zibal` باشد؛ تنظیم واقعی Staging باید با Runtime و خروجی امن تأیید شود.
- کارت‌به‌کارت به‌صورت پیش‌فرض خاموش است. فقط در صورت تنظیم امن اطلاعات حساب تجاری در env خصوصی Staging فعال شود؛ اطلاعات بانکی در چت/مخزن ثبت نشود.
- رسید کارت‌به‌کارت فقط `pending_review` می‌سازد و پرداخت را تسویه نمی‌کند. فقط مدیر می‌تواند پس از بررسی آن را تأیید کند.
- SMS لینک پرداخت فقط پس از کلیک صریح اپراتور ارسال می‌شود. ایجاد سفارش/فاکتور نباید SMS خودکار بفرستد.
- SMS واقعی و پرداخت واقعی ممنوع‌اند مگر مالک جداگانه و صریحاً مجوز دهد. تست درگاه از Sandbox استفاده می‌کند.
- Template ID پرداخت `548987` قبلاً توسط مالک تأیید شده؛ وجود آن در env استیجینگ و نام دقیق placeholderهای پنل SMS.ir هنوز باید بدون افشای Secret بررسی شود.

## ۷) روش بررسی لاگ و سلامت

- ابتدا صفحه `https://dev.otragh3.ir/up` و `https://dev.otragh3.ir/api/v1/meta` را بررسی کنید.
- در صورت فعال بودن Debug API فقط روی Staging و با توکن محرمانه، از endpointهای مستندشده در `docs/deployment/CPANEL_BACKEND.md` استفاده کنید. مقدار توکن را در گزارش یا چت ننویسید.
- اگر از طریق UI به لاگ موردنیاز دسترسی نیست، این را به‌عنوان محدودیت دسترسی گزارش کنید؛ اجرای shell را از مالک نخواهید.

## ۸) موارد ممنوع

- هیچ تغییر، Migration، deploy یا ویرایش env روی Production بدون تأیید صریح و جداگانه مالک.
- اجرای SQL تغییردهنده، Migration دستی، حذف رکورد پرداخت یا تغییر وضعیت پرداخت از phpMyAdmin.
- ارسال SMS واقعی یا پرداخت واقعی بدون مجوز جداگانه.
- قراردادن Secret، داده مشتری یا اطلاعات بانکی در چت، Issue، GitHub یا Notion.
- درخواست Terminal/SSH یا دستور CLI از مالک.
