> ## اولویت اجرایی تأییدشده — 2026-12-03
>
> **P0 — Release Integrity / Staging Gate (بدون انتشار یا Migration غیرمجاز):**
> 1. تازه‌خوانی SHA و وضعیت واقعی Branchها و CI.
> 2. Review و تعیین تکلیف PR #141 (docs-only, Head جاری را از GitHub بخوان؛ SHA خودارجاعی در Roadmap ثبت نمی‌شود)؛ حل مغایرت مستندات و عدم Merge مستقیم PR #140؛ PR #140 با وجود CI سبز روی Head خودش، در وضعیت فعلی `dirty` و Diverged است و نباید Merge شود.
> 3. بررسی و رفع اختلاف Branchها فقط از مسیرهای کنترل‌شده؛ PR #32 همچنان BLOCKED — DO NOT MERGE.
> 4. بررسی وضعیت poll/deploy Cron پیش از هر workflow dispatch؛ تأیید Preflight فقط‌خواندنی و مقید به SHA دقیق Package؛ هیچ انتشار/مهاجرت بدون گیت‌های کامل.
> 5. پس از تأیید و انتشار مجاز Staging، بررسی Runtime identity و اجرای QC ماتریسی با داده مصنوعی.
>
> **P1 — Repository governance:** Issue #39؛ Branch protection و Required Checks برای شاخه‌های حساس باید توسط مالک/ادمین فعال و راستی‌آزمایی شود. در Snapshot فعلی GitHub، حفاظت شاخه‌ها فعال نبود.
>
> **P2 — Product development:** پس از عبور از Release Gate، تثبیت POS، پرداخت، حساب مشتری، گزارش و تنظیمات؛ سپس Inventory & Purchasing عمومی و بعد AI Operations با کنترل انسانی. توسعه چندصنفی/Multi-tenant قبل از تثبیت Core و اعتبارسنجی بازار اولویت ندارد.
>
> Production و `deploy/production` همیشه FROZEN / NO TOUCH هستند. CI، package publication، deployment، runtime verification و behavioral QC گیت‌های مستقل‌اند.
>
> ---
>
> **وضعیت سند — 2026-11-29:** این Roadmap شامل فازهای اولیه و بعضی برنامه‌های قدیمی است و وضعیت تیک‌خورده آن به‌تنهایی اثبات اجرای قابلیت در Runtime نیست. نقشه راه معتبر و اولویت‌های فعلی در [مدل عملیاتی محصول Otragh](operations/PRODUCT_OPERATING_MODEL_FA.md#11-roadmap-منتخب) تعریف شده است. وضعیت واقعی هر قابلیت باید از کد، تست، Issue/PR و QC استیجینگ استخراج شود.

---

# نقشه راه توسعه محصول (Product Roadmap)
## سامانه یکپارچه مرغ بریان اتراق (سفارش‌گیری، صندوق‌داری و مدیریت مشتریان)

این مستند نقشه راه گام‌به‌گام توسعه فنی و محصولی سامانه مرغ بریان اتراق را از ابتدای شروع پروژه تا فازهای توسعه آینده در بازارهای واقعی تشریح می‌کند.

---

## 🗺️ جدول خلاصه فازها و وضعیت پیشرفت (Roadmap Summary)

| فاز | عنوان فاز | تمرکز کلیدی | وضعیت |
| :--- | :--- | :--- | :--- |
| **فاز ۱** | زیرساخت منو و سبد خرید (MVP) | ثبت منو، مدیریت ابتدایی سبد خرید و فاکتوردهی ساده | ✅ تکمیل شده |
| **فاز ۲** | پنل صندوق‌داری (POS) و CRM | ثبت سفارشات حضوری، ایجاد بانک مشتریان و تاریخچه فاکتورها | ✅ تکمیل شده |
| **فاز ۳** | شبیه‌سازها و سیستم پیامک | شبیه‌ساز ورود پیامکی، کدهای تخفیف، پیامک انبوه و چاپ حرارتی | ✅ تکمیل شده |
| **فاز ۴** | پیگیری زنده سفارشات و ریسپانسیو | استپر پیشرفت سفارش، اولویت‌دهی فاکتورها و پایداری تبلت | ✅ تکمیل شده |
| **فاز ۵** | سیستم هوشمند موجودی و پیش‌سفارش | کنترل روزانه ظرفیت، تقویم بازه‌های پخت، رزرو روزهای بعد | ✅ تکمیل شده |
| **فاز ۶** | مسیریابی SPA، سئو و پاکسازی کد | همگام‌سازی URL Bar مرورگر، متا تگ‌ها، تایپ‌های دقیق و robots.txt | ✅ تکمیل شده |
| **فاز ۷** | لایه سرویس‌های API و اصلاح هیدراتاسیون | اتصال API ادمین، لودینگ اقلام ویرایش سفارش، زمان رسمی ایران | ✅ تکمیل شده |
| **فاز ۸** | یکپارچه‌سازی سرویس‌های تجاری ایران | پیامک واقعی کاوه نگار، درگاه بانکی شاپرک، نقشه نشان/بلد | 🔄 آماده برای شروع |
| **فاز ۹** | توسعه اپلیکیشن موبایل و چند شعبه‌ای | PWA پیشرفته، پکیج اختصاصی اندروید، پشتیبانی چند شعبه‌ای | 📅 برنامه‌ریزی شده |

---

## 🛠️ جزئیات دقیق اقدامات هر فاز

### فاز ۱: پایه و اساس منوی آنلاین (Completed)
- [x] پیاده‌سازی ساختار اصلی پروژه با استفاده از React و Tailwind CSS.
- [x] ایجاد کاتالوگ پویای منو با قابلیت دسته‌بندی و فیلترینگ غذاها.
- [x] پیاده‌سازی کارت سبد خرید با قابلیت مدیریت مقادیر اقلام و یادداشت‌های آشپزخانه.
- [x] تعریف اینترفیس‌های اولیه در فایل `types.ts` برای ثبات رفتاری کدهای فرانت‌اند.

### فاز ۲: پنل صندوق‌داری (POS) و سیستم ارتباط با مشتریان (Completed)
- [x] طراحی کامل پنل ادمین با قابلیت ثبت سفارش‌های سریع حضوری به سبک صندوق‌دار.
- [x] ایجاد دیتابیس لوکال برای ذخیره مشتریان و سفارشات در `localStorage` جهت پایداری داده‌ها.
- [x] اختصاص پرونده‌های اختصاصی CRM به هر مشتری شامل آمار خرید و وفاداری.
- [x] طراحی سیستم کسر خودکار کوپن‌ها و محاسبه هوشمند مالیات و هزینه ارسال.

### فاز ۳: شبیه‌سازی مکانیزم‌های عملیاتی (Completed)
- [x] شبیه‌سازی پروسه احراز هویت پیامکی (OTP) بدون هزینه پنل پیامک برای ورود ایمن مشتریان.
- [x] طراحی شبیه‌ساز ارسال پیامک‌های گروهی به مشتریان وفادار یا در خطر ریزش از پنل CRM مدیریت.
- [x] پیاده‌سازی کامپوننت تخصصی فاکتورهای حرارتی ۸۰ میلی‌متری صندوق و فاقد پس‌زمینه برای چاپ فیزیکی مستقیم از مرورگر.

### فاز ۴: پیگیری زنده سفارشات و بهینه‌سازی تبلت‌ها (Completed)
- [x] **پیگیری زنده سفارش:** بازطراحی مودال تایید سفارش به صورت سه لایه مجهز به استپر گرافیکی پیشرفت زنده (`pending` ➔ `confirmed` ➔ `completed`) همراه با افکت‌های انیمیشنی لرزش و پالس.
- [x] **اتصال واقعی داده‌ها:** یکسان‌سازی وضعیت پیگیری با دیتابیس لوکال فاکتورها؛ به نحوی که با تغییر وضعیت فاکتور توسط ادمین، صفحه کلاینت فوراً به‌روز شود.
- [x] **اولویت‌دهی فاکتورهای فعال:** قرار دادن سفارش‌های در جریان در بالای لیست سفارشات مشتری به همراه نشان قرمز «در جریان» و دکمه میانبر بررسی زنده.
- [x] **اصلاح نمایش تبلت‌ها:** رفع شکست خطوط در دکمه‌ها، فرم جستجوی CRM و نوار فیلتر غذاها در ابعاد تبلت جهت تضمین پایداری بصری ۱۰۰٪ روی تبلت‌های پرسنل آشپزخانه و صندوق.

### فاز ۵: سیستم موجودی روزانه و پیش‌سفارش هوشمند (Completed)
- [x] تعریف فیلد موجودی پخت روزانه (`dailyStock`) برای غذاهای منو و کسر بلادرنگ در زمان افزودن به سبد.
- [x] پیاده‌سازی سیستم پیش‌سفارش (Pre-Order) برای روزهای آینده با تقویم شمسی و انتخاب بازه ساعتی.
- [x] پنل تحلیل و تدارک پیش‌سفارش‌های آینده در داشبورد مدیریت تفکیک‌شده بر اساس تاریخ.

### فاز ۶: سیستم مسیریابی داینامیک، سئو و استانداردهای وب (Completed)
- [x] اتصال کامل تب‌ها و مودال‌ها به آدرس مرورگر با HTML5 History API بدون نیاز به ریلود صفحه.
- [x] متاتگ‌های OpenGraph، عنوان فارسی، تم رنگی اختصاصی و فایل `robots.txt`.
- [x] پاکسازی کدهای کنسول، بهینه‌سازی تصاویر با Lazy Loading و رفع any typeهای TypeScript.

### فاز ۷: اتصال لایه API، رفع نقص ویرایش سفارش و استانداردسازی زمانی (Completed)
- [x] **معماری مستقل سرویس‌های کلاینت (`/src/api/*`):** مدیریت سفارشات، مشتریان، منو و عملیات ادمین به همراه مدیریت خطای `ApiError`.
- [x] **هیدراتاسیون چندلایه‌ای اقلام سفارش در ویرایش (`handleStartEditOrder`):** واکشی کامل اقلام از استیت، حافظه محلی و سرور API به همراه وضعیت لودینگ و نگاشت کلیدهای منعطف (`items` / `order_items` / `lines`).
- [x] **تضمین پیش‌نمایش و چاپ فاکتور (`handleOpenInvoice`):** بازیابی اقلام پیش از باز شدن فاکتور حرارتی.
- [x] **استانداردسازی زمان رسمی ایران (`Asia/Tehran`):** توابع تبدیل شمسی بدون خطای سرریز و نمایش بدون برش (`...`) تاریخ پیوستن مشتری روی ابعاد مختلف موبایل.
- [x] **فرمت تقویمی و خوانای تاریخ تولد:** قالب‌بندی با نام ماه‌های فارسی و ایزولاسیون کامل جهت‌گیری متن برای رفع خطای برعکس‌شدن سال و روز.
- [x] **فارسی‌سازی عناوین گزارش انتهای روز صندوق‌دار:** حذف اصطلاحات اختصاری انگلیسی در هدر و دکمه چاپ.

---

## 🚀 نقشه راه فازهای آینده (Future Roadmap)

### فاز ۸: یکپارچه‌سازی سرویس‌های تجاری ایران (Iranian Commercial Integrations)
این فاز با هدف تجاری‌سازی سامانه و آماده‌سازی آن برای استفاده عمومی در سطح شهر ساری برنامه‌ریزی شده است:
- **پنل پیامکی واقعی (Kavehnegar SMS Integration):**
  - اتصال بخش ارسال کد ورود OTP و مخابره‌های گروهی CRM به وب‌سرویس کاوه نگار یا ملی‌پیامک از طریق الگوهای خدماتی (برای عبور از بلک‌لیست تبلیغاتی).
- **درگاه پرداخت آنلاین (IPG Integration):**
  - اتصال فلو پرداخت مودال سبد خرید به درگاه‌های پرداخت مستقیم شبکه شاپرک (به‌پرداخت ملت، سامان‌کیش یا واسط‌های بانکی نظیر زرین‌پال و زیبال).
- **نقشه و موقعیت‌یاب بومی (Neshan/Balad Maps):**
  - افزودن نقشه بومی جهت ثبت دقیق آدرس مشتری و تخمین هوشمند مسافت و هزینه پیک موتوری بر اساس مختصات جغرافیایی.
- **ارتباط زنده وب‌ساکت (WebSocket / SSE):**
  - انتقال بلادرنگ وضعیت سفارش از آشپزخانه به مشتری بدون نیاز به رفرش یا پولینگ مداوم.

### فاز ۹: توسعه ابزارها و سیستم‌های پیشرفته (Advanced Scaling)
- **نسخه اپلیکیشن موبایل و PWA:**
  - پکیج PWA پیشرفته و خروجی Android APK با فریم‌ورک Capacitor همراه با پشتیبانی از Push Notification.
- **پنل چند شعبه‌ای (Multi-branch System):**
  - مدیریت چندین شعبه فیزیکی رستوران، تفکیک منو بر اساس موجودی هر شعبه و ارجاع خودکار سفارش مشتری به نزدیک‌ترین شعبه فعال.
- **باشگاه مشتریان با کارت‌های فیزیکی NFC:**
  - یکپارچه‌سازی با کارت‌خوان‌های فیزیکی جهت ارتقای امتیاز خرید حضوری.

## فاز جاری — Staging Release Readiness و Customer Account Integrity (2026-11-30)

### ترتیب اجرایی
1. [ ] تکمیل QC چرخه عمر POS Draft در #79: successful clear، retry با همان Idempotency-Key، explicit reset، logout و جداسازی نشست مدیر.
2. [ ] اصلاح و Regression تست Issue #82: Cash و Card Reader به‌عنوان پرداخت دستی تأییدشده پس از ثبت موفق POS؛ Card-to-card فقط پس از تأیید مجاز؛ Snapp Pay فقط پس از Verify سمت سرور.
3. [ ] پیاده‌سازی Issue #83: چرخه فاکتور و پرداخت مشتری، account summary، invoice list/detail، stale payment-link prevention و session continuity.
4. [ ] تکمیل Zibal Sandbox Request → Redirect → Callback → server-side Verify و تست failure/timeout/duplicate/amount mismatch.
5. [ ] تکمیل #30، #31، #39، #51 و باقی‌مانده Release Gate #33 بر اساس شواهد.
6. [ ] اجرای Owner QC کامل روی Staging و فقط پس از PASS، بررسی جداگانه مجوز Production.

### ممنوعیت‌های انتشار
- عدم تغییر main، deploy/production، Production DB، cPanel، Cron، secrets و عدم اجرای migration/deployment روی محیط زنده.
- عدم پرداخت واقعی و عدم ارسال SMS واقعی.
- شاخه‌های اضافی فقط پس از بررسی PR، commitهای منحصربه‌فرد و وابستگی‌های release تعیین تکلیف می‌شوند؛ حذف دسته‌جمعی ممنوع است.

### تعریف Done
هر تسک شامل کد، Regression tests، CI موفق، مستندات Frontend/Backend/API/DB/UX متناسب، Change Log، Wireframe/QC متناسب و ثبت SHA/PR/CI است. Staging PASS و Production approval دو گیت مستقل‌اند.


## Issue #83 execution update — 2026-11-30

- [x] Ledger-derived customer financial summary added to customer profile API: active invoice value, verified paid amount, outstanding balance and legacy POS reconciliation amount.
- [x] Customer invoice list exposes payment status and paid/remaining amounts; customer account summary uses server values and refreshes after payment verification.
- [x] Legacy POS cash/card-reader invoices without a Payment ledger row are flagged unknown and isolated from both verified paid totals and customer debt. No automatic backfill.
- [x] PR #87 reviewed and merged to develop as `0262497e96a0ffd0a18d3d4c1e3cd6f72bde24db`; full CI run #46413102186 passed frontend, backend and MySQL/InnoDB gates.
- [ ] Invoice detail/CTA regressions, session continuity and Staging QC remain pending.
- [ ] `customers.total_spent` remains legacy and unchanged pending a separately approved historical reconciliation plan.

## Execution update — 2026-11-30

- [x] PR #84 customer invoice/payment/session documentation merged to develop (merge 7259ed373a11cbba1b8ac11b73562a2bae67b54f; CI #46385538341 SUCCESS).
- [x] PR #85 Cash/Card Reader manual tender ledger and method-aware pending labels merged to develop (merge 1988b24070f6a11e9a8b2f6e92b318f18e6f217a; CI #46386504900 SUCCESS).
- [ ] #79 POS draft lifecycle owner QC: successful clear, retry exact key/payload, reset, logout/admin isolation.
- [ ] #82 POS tender Staging QC: Cash/Card Reader paid ledger, card-to-card pending review, Zibal/Snapp Pay verified status, reports and filters.
- [x] #83 first customer financial summary and invoice-list payment-state slice merged via PR #87; remaining invoice detail/CTA lifecycle, session continuity and Staging QC stay open.
- [ ] #26/#37 Zibal Sandbox complete Request → Redirect → Callback → Verify matrix.
- [ ] #30/#31/#39/#51 remaining acceptance and #33 release gates.
- [x] Owner confirmed Staging backup/preflight and exact release-SHA approval were completed on 2026-11-29. Do not repeat this gate; before a future publish, compare the approved private SHA with the exact source SHA. If Develop has advanced, obtain approval for the new SHA. Staging deployment and QC are separate and still pending. No Production.



---

## Execution update — 2026-12-03 (current priority order)

گزارش تفصیلی وضعیت، SHAها، شواهد CI و ماتریس Issueها در [گزارش وضعیت توسعه 2026-12-03](operations/DEVELOPMENT_STATUS_2026-12-03_FA.md) ثبت شده است. این بخش بر ترتیب اجرایی قدیمی‌تر همین فایل مقدم است.

### P0 — Release Integrity / Staging acceptance
1. تکمیل CI کامل و Review برای PR #139 روی SHA دقیق؛ سپس Merge به Develop. PR هنوز باز است و تا سبز شدن PHPStan و گیت‌های MySQL/InnoDB نباید Merge شود.
2. حفظ QR landing page مسیر `/255` در Develop از طریق Issue #138؛ مسیر `/256` نباید بازگردد.
3. حل Divergence و inventory commitهای Main پیش از PR #32؛ Merge یا force-update Main ممنوع تا تعیین تکلیف.
4. ساخت بسته از Develop با Workflow رسمی، ثبت Source/Package SHA و Manifest؛ سپس Preflight فقط‌خواندنی و تأیید مالک برای همان SHA.
5. انتشار Staging فقط با مجوز صریح و اجرای QC ماتریسی POS، Snappfood، Cash/Card Reader، Zibal، Payment Links، حساب مشتری، نشست، SMS و مسیرهای محافظت‌شده.
6. ثبت شواهد PASS/FAIL/BLOCKED/NOT RUN در Issueها و ماتریس QC.

### P1 — Production readiness (بعد از Staging PASS)
امنیت، نشست، Branch Rules، Backup/Restore، Rollback و پایش باید با شواهد مستقل پذیرفته شوند. این مرحله مجوز ضمنی Production ایجاد نمی‌کند.

### P2 — Stabilization & Productization
تثبیت عملیات روزمره POS/Orders/Invoices/Customers/Reports، استانداردسازی Onboarding و Config و ماژول‌های مشترک. معماری Modular Monolith و Single-tenant per deployment حفظ شود.

### P3 — Inventory & Purchasing Intelligence
مدل‌سازی مواد اولیه/رسپی/مصرف، خرید، موجودی و ضایعات؛ گزارش باید داده قطعی را از تخمین جدا کند و پیشنهاد خرید/آماده‌سازی نیازمند تأیید مدیر باشد.

### P4 — AI Operations
تحلیل روزانه، پیش‌بینی قابل توضیح و پیش‌نویس محتوا/کمپین؛ اقدام بیرونی فقط با تأیید انسانی و Audit.

### P5 — Scale
خودکارسازی استقرار مستقل مشتریان، Onboarding، Backup و Monitoring؛ Multi-tenant فقط با نیاز اثبات‌شده و ADR مستقل.

### Release safety
`deploy/production` و محیط Production همچنان **FROZEN / NO TOUCH** هستند. هیچ پرداخت واقعی، Migration، تغییر Secret/Cron یا ارسال Bulk SMS در این مرحله انجام نمی‌شود. CI Green، Staging Verified و Production Ready سه وضعیت متفاوت‌اند.

## Current execution order — 2026-12-03

1. **Release Integrity (P0):** PR #139 is merged into Develop and its final PR-head CI is green (Run #47031543591). Next, audit the 705-ahead/114-behind divergence between Develop and deploy/staging, verify the official backend Staging workflow and exact-SHA release gates, and prepare—not publish—a candidate until read-only preflight and owner approval are complete.
2. **Staging acceptance (P0):** publish only through the approved backend Staging workflow after exact Source SHA/Package SHA/Manifest checks. Then verify runtime identity and run the payment/POS/customer/SMS/security QC matrix. Snappfood runtime QC must verify online / provider Snappfood / Paid-at-order-time.
3. **Main reconciliation (P1):** Issue #32 remains blocked because Develop and Main are diverged (580 ahead / 11 behind); inventory the 11 Main-only commits and resolve Issue #138's approved /255 QR landing page before any Main integration. Never restore /256.
4. **Product stabilization (P2):** complete POS draft, Cash/Card Reader, customer account/invoice, payment links/Zibal Sandbox, transactional invoice SMS and access-control acceptance on Staging.
5. **Inventory & Purchasing (P3):** design generalizable purchases, inventory, recipes/consumption, waste and overhead accounting with explicit uncertainty and manager approval.
6. **AI Operations (P4):** introduce daily operational insights and explainable recommendations only after core data quality and workflows are stable; external sends/publishing remain human-approved.

No Staging or Production release is implied by this roadmap update. Production remains FROZEN / NO TOUCH.


## مرجع رسمی پنج شاخه اصلی و نهایی Otragh

از این پس ساختار شاخه‌های اصلی پروژه دقیقاً شامل **پنج شاخه** زیر است؛ هر پنج شاخه باید در همه گزارش‌های وضعیت، Handoffها، Release checklistها و مستندات معماری/عملیاتی ذکر شوند. حذف یا نادیده‌گرفتن شاخه Frontend از گزارش‌ها مجاز نیست:

| شاخه اصلی | دامنه و مسئولیت |
|---|---|
| `develop` | شاخه یکپارچه‌سازی و توسعه اصلی؛ مبنای توسعه بک‌اند و تغییرات یکپارچه، با CI و بازبینی PR. |
| `main` | شاخه اصلی کد/مرجع ادغام نهایی؛ ادغام فقط پس از ممیزی کامل Divergence و تأیید مالک. |
| `deploy/frontend` | شاخه انتشار Frontend؛ باید مستقل از مسیر انتشار Backend ردیابی، CI، بسته‌بندی و Runtime/QC خودش را داشته باشد. |
| `deploy/staging` | شاخه بسته/انتشار Backend Staging؛ فقط از مسیر رسمی artifact-based و با Source SHA و Package SHA دقیق، Preflight، تأیید مالک و QC کنترل‌شده. |
| `deploy/production` | شاخه انتشار Backend Production؛ همواره FROZEN / NO TOUCH تا مجوز صریح و گیت مستقل Production. |

**قواعد گزارش‌دهی و انتشار:**
- در هر پایش، هر پنج HEAD و SHA کامل، آخرین Commit، CI دقیق همان SHA، اختلاف با شاخه‌های مرتبط، PRها و وضعیت Runtime مربوطه جداگانه بررسی و ثبت شوند. اگر شاخه‌ای قابل‌خواندن یا CI آن قابل‌تأیید نبود، «نامشخص/بررسی‌نشده» درج شود؛ مقدار حدسی ممنوع است.
- Frontend یک مسیر انتشار مستقل و الزامی است؛ موفقیت CI یا QC بک‌اند، وضعیت Frontend را اثبات نمی‌کند و برعکس. هیچ‌یک از دو مسیر را با دیگری یکی نگیرید.
- پیش از هر Release نهایی Staging، هر دو مسیر Frontend و Backend باید با Source SHA/Artifact یا Package SHA مشخص، Preflightهای مربوط، تأیید مالک و تست‌های Runtime/QC متناسب بررسی شوند. وابستگی‌ها و سازگاری نسخه‌های Frontend/API باید ثبت شوند.
- پس از تکمیل Staging و PASS مستند و تأیید مالک، آماده‌سازی Production صرفاً به‌عنوان مرحله‌ای جداگانه انجام می‌شود؛ انتشار واقعی Production بدون مجوز صریح جدید ممنوع است.
- PR #32 تا پایان ممیزی Divergence و حل تمام commitهای اختصاصی Main همچنان **BLOCKED — DO NOT MERGE** است. هیچ Merge مستقیم بین شاخه‌های Diverged انجام نشود.

این جدول تعریف ساختاری پنج شاخه اصلی است، نه ادعای سلامت یا آمادگی انتشار آن‌ها. SHA و وضعیت هر شاخه باید در هر اجرای پایش از GitHub دوباره خوانده شود.


### تفکیک مسیرهای واقعی CI و انتشار پنج شاخه — بازبینی 2026-12-03

- **Frontend:** `main` → `.github/workflows/frontend-cpanel.yml` (روی push به main یا اجرای دستی) → build/test/package → fast-forward انتشار Artifact به `deploy/frontend`. آخرین HEAD خوانده‌شده `deploy/frontend`: `bf0df69ced065935a4b543178c9c3fbc9203d709`. پیام همان Commit منبع `bd49d08f684c8b85ccf8e7e1bf730adad09098b9` را ذکر می‌کند. در این پایش برای SHA منبع، Workflow Run یا Check سبز قابل بازیابی نشد؛ بنابراین CI Frontend را PASS اعلام نکنید. Compare بین `main` و `deploy/frontend` پاسخ «No common ancestor» داد؛ این شاخه را به‌عنوان شاخه Artifact انتشار در نظر بگیرید و Merge تاریخچه‌ای با main انجام ندهید.
- **Backend Staging:** `develop` → `.github/workflows/backend-cpanel.yml` با `workflow_dispatch` فقط روی ref `develop` → بسته‌سازی Backend و انتشار Artifact به `deploy/staging`. اجرای آن بدون بررسی Cron/poller، Preflight، Source SHA و Package SHA دقیق، و تأیید مالک ممنوع است.
- **Production:** `deploy/staging` → `.github/workflows/promote-production.yml` با `workflow_dispatch` و ورودی اجباری SHA کامل ۴۰ کاراکتری از Commit بسته‌بندی‌شده روی `deploy/staging` → fast-forward به `deploy/production`. این مسیر فقط پس از PASS کامل Staging QC و مجوز صریح و جداگانه مالک قابل استفاده است؛ تا آن زمان Production FROZEN / NO TOUCH باقی می‌ماند.

در نتیجه، «پنج شاخه اصلی» شامل سه شاخه کد/یکپارچه‌سازی (`develop` و `main`) و سه شاخه انتشار (`deploy/frontend`، `deploy/staging`، `deploy/production`) است؛ این در واقع **دو شاخه کد + سه شاخه انتشار = پنج شاخه**. Frontend و Backend مسیرهای build، CI، artifact و QC مستقل دارند؛ موفقیت یکی جایگزین دیگری نیست.
