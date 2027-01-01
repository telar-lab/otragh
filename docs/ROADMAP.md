# اولویت اجرایی جاری — ۱ ژانویه ۲۰۲۷

برنامه مرجع فاز اول در [PHASE1_PRODUCTION_READINESS_2027-01-01_FA.md](roadmap/PHASE1_PRODUCTION_READINESS_2027-01-01_FA.md) ثبت شده است. این بخش وضعیت زنده است؛ snapshotهای پایین‌تر تاریخچه‌اند.

- Develop HEAD از GitHub: `c670cafe85b79b0d82ea6057df84734c07f3a432`؛ PR #517 ادغام شده و post-merge Backend Quality #53151819001 و Local Admin SPA Browser E2E #53151819032 هر دو PASS هستند.
- PR #518 / #376 در Draft/Open باقی است؛ UI فقط سند Refund انجام‌شده خارج از سامانه را ثبت می‌کند. workflow کامل Refund و separation-of-duties هنوز کامل نیست.
- PR #519 / #372 اولین POS customer read projection محدود را ارائه می‌کند. Code SHA `6f5f81b4cb08924e8882d8d0d97c36625b8c1e00` در Backend Quality #53154229531 (553 tests / 3,652 assertions؛ MySQL/InnoDB PASS) و Local Browser E2E #53154229582 (Chromium/Firefox) PASS شده است. اصلاحات مستنداتی به PR اضافه شده و CI نهایی روی head جدید باید پاس شود.
- #372 همچنان OPEN است؛ این فقط یک projection slice است، نه تکمیل RBAC. Owner bootstrap، legacy membership/customer backfill، POS UI اتصال به projection و route-wide enforcement انجام نشده‌اند.
- ترتیب فعال با WIP=1 حفظ می‌شود. با توجه به وابستگی امنیتی عملیات مالی و Refund، تکمیل گیت‌های #372 پیش از #360 Adjustment/Credit/Debit و تکمیل #376 یک override مستند بر ترتیب کلی Sprintها است؛ سپس #363 و تکمیل #368 دنبال می‌شوند. #367 از ۳۰ دسامبر ۲۰۲۶ CLOSED / COMPLETED است.
- Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED؛ شمار Issue/PR یا تست سبز معادل پذیرش Sprint نیست.
- مسئولیت فنی و بازبینی دومرحله‌ای با Agent پروژه است؛ Merge به develop و تصمیم‌های عادی در محدوده استانداردها مجاز است. انتشار Staging فقط با workflow رسمی، Preflight، exact Source/Package SHA، Runtime identity و rollback.
- Production و `main` / `deploy/production` FROZEN / NO TOUCH؛ هر اقدام Production فقط پس از Staging QC و تأیید صریح مالک برای همان SHA و عملیات.
- Staging قدیمی و Diverged است؛ هرگز تاریخچه را merge یا broad cherry-pick نکنید.
---
> ## اولویت جاری محصول — Admin/Finance remediation — 2026-12-29
>
> برنامه اجرایی و Sprintها در [Sprint Plan جامع پنل و هسته مالی](roadmap/ADMIN_FINANCE_REMEDIATION_SPRINT_PLAN_2026-12-29_FA.md) ثبت شده است. ترتیب فعلی: Sprint 0 تثبیت باگ‌های Release اخیر؛ Sprint 1 سلامت مالی و اسناد دوطرفه؛ Sprint 2 مشتری و بازاریابی؛ Sprint 3 حسابداری/موجودی/COGS؛ Sprint 4 آمادگی Business Platform؛ Sprint 5 ممیزی UX و پذیرش Staging.
>
> وضعیت مبنا: Sprint 0 در جریان (PR #353 باز/Draft و Backend Pint هنوز fail)، Sprintهای 1 تا 5 برنامه‌ریزی‌شده و شروع‌نشده، 0 Sprint پذیرفته‌شده روی Staging. ممیزی Browser کامل نشده است.
>
> این اولویت جدید، ترتیب قدیمی فازهای پایین سند را برای این مأموریت supersede می‌کند. Production و deploy/production همچنان FROZEN / NO TOUCH هستند؛ هیچ Release یا QC از روی برنامه به‌تنهایی استنتاج نمی‌شود.


---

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


## Current integration checkpoint — 2026-12-03 10:44 UTC

This section supersedes earlier snapshots in this file where they conflict. It records GitHub state after the owner-approved merge of PRs #141, #142 and #143. It does not authorize deployment.

### Develop integration and exact-SHA CI

- Current `develop` HEAD: `b87f802e38b3e810347175eda225c35c4cb26826`.
- PR #141 (five-branch continuity/release documentation) merged at `885af86279bf81088e3911a35bc877864679a26f`.
- PR #142 (approved QR `/255` page/assets, release package inclusion and package smoke test; explicitly rejects retired `/256`) merged at `81770d0025c41f6608e1a3ee3b9f58e732e0d105`. Exact PR-head CI Run #47082780636 passed.
- PR #143 (non-deploying quality gate on relevant pushes to Develop) merged at `b87f802e38b3e810347175eda225c35c4cb26826`. Exact PR-head CI Run #47084345828 passed.
- The resulting Develop push triggered Run #47088578652 on exact HEAD `b87f802e38b3e810347175eda225c35c4cb26826`; final conclusion **SUCCESS**. Secret scan, PHP/Node setup, dependency installs, frontend type-check, 110 frontend tests, frontend production build, backend quality gates, MySQL/InnoDB idempotency/replay and payment-reservation concurrency gates all passed.
- PR #140 (stale documentation branch) was closed without merge as superseded. PR #32 remains the only open PR and is **BLOCKED — DO NOT MERGE** pending separate Main divergence reconciliation.

### Five canonical branch HEADs

| Branch | HEAD SHA | Current role/status |
|---|---|---|
| `develop` | `b87f802e38b3e810347175eda225c35c4cb26826` | Integrated code baseline; exact-SHA CI PASS |
| `main` | `694403f866bbee0032293e263c086481c1d423c3` | Main integration target; Frontend release CI currently fails audit |
| `deploy/frontend` | `bf0df69ced065935a4b543178c9c3fbc9203d709` | Historical Frontend artifact; not current Main |
| `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | Historical Backend Staging artifact; source `39b326690feca1e9cc8b03f81d476cf6f2890d34` |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | Historical Production artifact; **FROZEN / NO TOUCH** |

### Divergence and release evidence

- Develop vs Main: diverged; Develop is 597 commits ahead and Main is 11 commits ahead; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains blocked. Do not merge or force-update Main.
- Develop vs deploy/staging: diverged; Develop is 722 commits ahead and deploy/staging is 114 commits ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Do not merge histories or push directly; use the approved artifact workflow only.
- Develop vs deploy/production: diverged; Develop is 722 commits ahead and deploy/production is 103 commits ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Production remains frozen.
- Main vs deploy/frontend has no common ancestor; treat deploy/frontend as an artifact branch, never history-merge it with Main.
- Staging manifest/run #46676382191 identifies historical source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain the current Develop integrations.
- Production manifest/run #44538795233 identifies historical source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; this is provenance only, not authorization.
- Current Main Frontend Run #46857761521 failed `npm audit --omit=dev` with 4 high and 1 critical findings; no newer Frontend artifact was published. Issue #144 tracks remediation.

### Remaining issue acceptance

The open issue inventory contains 32 issues including deferred #6. Excluding #6, 31 issues remain open; the code-vs-runtime split is:

- **Primarily Staging/runtime acceptance after implementation/CI:** #20–#23, #26–#31, #36–#37, #41–#43, #49–#51, #56, #79, #82–#83, #97, #109, #111, #114–#115, and #138. These are not to be reimplemented without a newly demonstrated code defect. Verify them on the exact new Staging runtime and close only with recorded evidence.
- **Release authority / full QC:** #33. It remains open until exact package provenance, read-only preflight, owner approval, deployment, runtime identity and the acceptance matrix are complete.
- **Repository governance:** #39. All five canonical branches currently report `protected=false`; an authorized repository owner/admin must configure and verify rulesets/required checks. CI PASS alone does not enforce protection.
- **Frontend release blocker:** #144. Resolve the 4 high / 1 critical production dependency findings, rerun Frontend CI on exact Main candidate and publish only through its separate approved pipeline.
- **Deferred:** #6 is excluded from this release by owner decision; no campaign/bulk SMS work or sending is part of this release.

### Non-core branch inventory

At this checkpoint GitHub lists 85 branch refs beyond the five canonical branches: 51 are heads of merged PRs (cleanup candidates), 32 are associated with closed-but-unmerged PRs (each needs supersession/unique-commit review), and 2 have no PR association (`fix/issue-109-checkout-validation-rebased-2026-12-01`, `review/zibal-core-f6d35e2`). The closed #140 branch is included among closed/unmerged refs. No non-core branch has been deleted in this checkpoint. Preserve all five canonical branches. Do not delete the 32 closed-unmerged or 2 unassociated refs until their unique work and references are audited.

### Release safety

No Staging workflow dispatch, package publication, cPanel poller deployment, read-only DB preflight, Runtime QC, migration, real payment, real SMS or Production operation occurred. The owner-provided cPanel inventory records an automatic Backend poller for `deploy/staging`; publication can trigger deployment. Prior approval for a different package SHA is not reusable. Build a new package from the exact current Develop SHA, verify manifests and package SHA, complete read-only preflight, and obtain owner approval bound to that exact package before any publication that can reach Staging. Production and `deploy/production` remain **FROZEN / NO TOUCH**.


## Current integration checkpoint — 2026-12-03 11:09 UTC

This checkpoint supersedes earlier dated snapshots above where they conflict. It records GitHub state after PR #147 merged and the post-merge Develop quality run completed. It does not authorize Staging or Production deployment.

### Five canonical branch HEADs

| Branch | HEAD SHA | Verified state |
|---|---|---|
| `develop` | `e03ee05f1a07203ec04409bc493a942cbefbb619` | Current Backend integration baseline; exact push CI Run #47092679795 SUCCESS |
| `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | Frontend dependency security fix merged; Frontend release run #47091869113 SUCCESS |
| `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | New Frontend artifact; manifest source `66e4bf1152ea36b46746a607532ce29e835c5ddd`, run #47091869113 |
| `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | Historical Backend Staging artifact; source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; does not include current Develop candidate |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | Historical Production artifact; source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; **FROZEN / NO TOUCH** |

All five canonical branches were checked and report `protected=false`. Issue #39 remains open for an authorized repository owner/admin to configure and verify rulesets and required checks. No protection settings were changed.

### Exact-SHA CI and dependency security

- PR #141 merged to Develop: five-branch continuity/release documentation.
- PR #142 merged to Develop: approved QR `/255` page/assets, release package inclusion and package smoke test; exact PR-head Run #47082780636 PASS. Retired `/256` remains excluded.
- PR #143 merged to Develop: non-deploying push-to-Develop quality gate; exact PR-head Run #47084345828 PASS.
- PR #145 merged to Develop: current release-readiness/issue matrix documentation snapshot.
- PR #146 merged to Main: production dependency remediation. Main Frontend Run #47091869113 SUCCESS on exact source SHA `66e4bf1152ea36b46746a607532ce29e835c5ddd`; type-check, build, cPanel packaging tests, production npm audit, package and publish all passed. Issue #144 is CLOSED.
- PR #147 merged to Develop: `ws@8.23.1` and production npm audit gate. Exact PR-head Run #47092170241 PASS; post-merge Develop push Run #47092679795 also **SUCCESS** on exact HEAD `e03ee05f1a07203ec04409bc493a942cbefbb619`. This includes frontend type-check/tests/build, backend quality, both MySQL/InnoDB gates and production npm audit.
- Main's patched production dependencies: `proxy-addr@2.0.8`, `body-parser@1.20.9`, `source-map-js@1.3.0`, `vite@6.4.6`, `ws@8.23.1`. Develop's outstanding `ws` advisory is now patched to `8.23.1`.

### PR and divergence status

- PR #32 is the only open PR: `develop` → `main`; **BLOCKED — DO NOT MERGE**. Current comparison: Develop 599 commits ahead, Main 12 commits ahead; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. The 12 Main-only commits require dedicated reconciliation. Backend Staging can be prepared from Develop independently of PR #32.
- PR #140 is closed without merge as a stale documentation branch, superseded by PRs #141 and #145.
- Develop vs `deploy/staging`: Develop 724 commits ahead; Staging artifact branch 114 ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Develop vs `deploy/production`: Develop 724 commits ahead; Production artifact branch 103 ahead; same merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Main vs `deploy/frontend`: no common ancestor. Treat Frontend branch as artifact-only; never history-merge it with Main.

### Remaining open issue inventory

There are 31 open issues in total; excluding deferred Issue #6, **30 issues remain**:

- **Staging/runtime acceptance after implementation and CI:** #20–#23, #26–#31, #36–#37, #41–#43, #49–#51, #56, #79, #82–#83, #97, #109, #111, #114–#115, #138. These require evidence from the exact Staging runtime and must not be closed based on CI alone.
- **Release gate:** #33 remains open until the exact Backend package/manifest, poller control, read-only preflight, owner approval, runtime identity and complete QC matrix are satisfied.
- **Repository governance:** #39 remains open; all five canonical branches are currently unprotected.
- **Frontend security:** #144 is closed after the Main Frontend artifact release. It does not imply cPanel runtime deployment.
- **Deferred:** #6 remains excluded by owner decision; no bulk/campaign SMS work is in this release.

### Non-core branch cleanup inventory

GitHub currently lists 88 refs beyond the five canonical branches:
- 54 heads belong to merged PRs and are cleanup candidates after retention/reference checks. Merged PR numbers: #40, #44, #46, #64, #77, #78, #80, #81, #84–#96, #100–#107, #110, #112, #117–#127, #129, #134–#137, #139, #141–#143, #145–#147.
- 32 refs belong to closed-but-unmerged PRs and require unique-work/supersession review before deletion: #45, #47, #48, #52, #54, #55, #57, #59–#63, #65–#76, #98, #99, #108, #113, #116, #131, #133, #140.
- 2 orphan refs have no PR: `fix/issue-109-checkout-validation-rebased-2026-12-01` and `review/zibal-core-f6d35e2`.
- No non-core branch was deleted in this checkpoint. Preserve all five canonical branches. Do not delete the 32 closed-unmerged or 2 orphan refs until their work and references are audited.

### Staging release boundary

No Backend Staging workflow dispatch, package publication, cPanel poller action, read-only database preflight, Runtime QC, migration, real payment, real SMS or Production operation occurred. The owner-provided cPanel inventory records an automatic Backend poller for `deploy/staging`; publication can trigger deployment. Prior approval for a different package SHA is not reusable.

Next release candidate must be built from exact Develop SHA `e03ee05f1a07203ec04409bc493a942cbefbb619`. Verify its source/package identity in the generated manifests, confirm/temporarily control the poller, run the approved read-only preflight, and obtain owner approval bound to the exact package SHA before any publication. Then deploy to Staging, verify runtime identity and execute the full Issue #33 QC matrix. Production and `deploy/production` remain **FROZEN / NO TOUCH** until Staging PASS and a separate explicit Production approval.


## Final exact Develop source checkpoint — 2026-12-03 11:18 UTC

This correction supersedes the earlier Develop HEAD in the 11:09 UTC checkpoint above. PR #149 has now merged and the post-merge exact-SHA workflow completed successfully.

- Current `develop` HEAD and verified Backend Staging source candidate: `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`.
- Exact push CI Run #47094059125: **SUCCESS** on that exact SHA. Secret scan, frontend type-check, 110 frontend tests, frontend build, backend quality, both MySQL/InnoDB gates and production npm audit all passed.
- PR #149 merged at `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`; `docs/**` now triggers the same non-deploying quality gate so future documentation changes are checked on exact SHAs.
- Main remains `66e4bf1152ea36b46746a607532ce29e835c5ddd`; Frontend artifact remains `970bd6b177375ca8bc548126e2073ac0c69e7460`, source-bound to Main and Run #47091869113.
- Staging remains historical at `f5229d19c58882a444b51ea32b587bbda7f8af09`, source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain this candidate.
- Production remains historical at `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`, source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; **FROZEN / NO TOUCH**.
- Open issues: 31 total including deferred #6; 30 remain when #6 is excluded. Open PR: #32 only, still BLOCKED — DO NOT MERGE. Issue #144 is closed; #33 and #39 remain open.
- Non-core branch inventory at this checkpoint: 90 refs (56 heads of merged PRs, 32 heads of closed-unmerged PRs, 2 orphan refs). No non-core ref has been deleted.

No Backend Staging workflow dispatch, artifact publication, cPanel poller operation, read-only preflight, runtime QC, migration, real payment/SMS or Production operation occurred. Before Staging publication, verify the package manifest and package SHA for source `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`, control the automatic cPanel poller, run the approved read-only preflight, and obtain owner approval bound to the exact package SHA. Then execute Issue #33's Staging runtime identity and QC matrix. Production remains FROZEN / NO TOUCH.


---

## Otragh current execution snapshot — 2026-12-30 16:42 Asia/Tehran

- Develop HEAD: `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`.
- Active Sprint 0.5 PR #430 / #192: isolated Local Admin SPA Browser E2E #52757102387 and Backend Quality #52757102411 in progress; Staging auth harness and hosted-runner policy passed. Browser E2E has not yet run.
- Active Sprint 1 PR #433 / #372: exact head `26f70207d3e5966e335e0557bd01b041952b776e`, Backend Quality #52757571836 in progress. RBAC registry/membership schema and typed role matrix are being implemented; runtime route enforcement is not yet complete.
- PR #433 review identified and fixed a suspended-membership authorization inconsistency; feature regression tests added. Wait for exact-head CI before merge.
- Current ordered work: #192 → #372 → #360 → #376 → #363 → #367 revalidation → #373/#362 → #368; then #366/#374 and #358/#359; #370 → #369; #371; final #352/#192/#33 acceptance.
- Staging manifest remains on source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No staging deployment/QC. Production remains FROZEN / NO TOUCH.

---

## Authoritative continuation checkpoint — 2026-12-30 16:55 Asia/Tehran

### Develop baseline and merged fixes
- Develop HEAD: `952f94541d044543b8c54fad35abf727e648d259`.
- PR #436 / #378 merged at `fd49e3b3b4b0e1d318aae6a394449c223b2b4cb6`: first-POS hydration race fix, per-tab persistence enablement and stale restore guard cleanup. Exact-head Backend Quality #52759346843 passed. Post-merge quality was subsequently superseded by later Develop runs; latest relevant post-merge run #52760753228 is in progress.
- PR #433 / #372 Phase 1 merged at `64586dff238a6d85a1fbaf483e89d86282f66a00`: typed role/permission catalog, role matrix and explicit business membership persistence. Exact-head Backend Quality #52759857831 passed. No route enforcement or existing-user role assignment is included.
- PR #437 / #269 merged at `952f94541d044543b8c54fad35abf727e648d259`: useAppRoute listener registration moved to useLayoutEffect after Firefox E2E screenshot showed first workspace navigation could lose the approutechange event. Exact-head Backend Quality #52760094575 passed. #269 was reopened because browser acceptance exposed the regression; it remains open pending E2E.

### Active PRs and exact evidence
- **#438 / #372 Phase 2 middleware foundation:** branch `feat/372-business-permission-middleware`, head `81cfc6e392e03b86497c2dccf0b1f6aa0f106c82`. Backend Quality #52760705810 has passed frontend typecheck/unit/build, backend quality, MySQL idempotency, receipt concurrency and payment reservation gates; MySQL-backed session persistence is in progress at this checkpoint. The middleware requires an explicit route-bound business or X-Business-Id context and fails closed. It is intentionally not applied to existing Admin routes yet: controlled Owner bootstrap and frontend business-context selection must precede rollout.
- **#430 / #192 Local Browser E2E foundation:** latest branch head `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; latest Local Admin SPA Browser E2E run #52761040475 is pending. The branch now includes merged Develop Reorder and route-listener fixes, and the POS locator uses the actual complete accessible name. Earlier run #52759978584 failed before navigation because the locator searched for an exact incomplete accessible name; that was a harness selector mismatch, not a new product failure. The earlier run #52759080660 did pass Chromium Reorder and exposed Firefox's first route event race, now fixed in #437.
- **Develop post-merge quality:** run #52760753228 is in progress. Do not claim post-merge pass until completion.

### Remaining sprint sequence
1. Complete #192 Local Browser E2E foundation, then extend the same harness to the remaining acceptance flows (invoice/customer/catalog/checkout/payment-link/SMS mock); keep #192 open until full acceptance.
2. Complete #372 middleware, controlled Owner bootstrap/business context, audited grant/revoke, route/service permission mapping, direct API allow/deny and cross-business scope tests.
3. Continue #360 → #376 → #363 → #367 revalidation → #373/#362 → #368.
4. Sprint 2: #366 → #374 and #358 → #359; Sprint 3: #370 → #369; Sprint 4: #371; Sprint 5: #352 and final #192/#33 acceptance.

### Release boundary
- Staging manifest remains stale at source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No new Staging dispatch, deployment, migration or behavioral QC has occurred.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment/refund, SMS/campaign send or historical backfill.

---

## Superseding sprint checkpoint — 2026-12-30 17:05 Asia/Tehran

### Merged Develop baseline
- Develop HEAD: `8bc506e562fb6fe7f5259a53790e9bfa37825b53`.
- PR #436 / #378: first-POS hydration/persistence race fix merged; exact-head Backend Quality #52759346843 passed.
- PR #433 / #372 Phase 1: RBAC permission/role catalog and explicit membership registry merged; exact-head Backend Quality #52759857831 passed.
- PR #437 / #269: pre-paint route event subscription hardening merged; exact-head Backend Quality #52760094575 passed. Later Firefox trace proved this was not sufficient for the observed late /admin overwrite; do not claim #269 fixed yet.
- PR #438 / #372 Phase 2 middleware foundation: explicit business-scoped permission middleware merged; exact-head Backend Quality #52760705810 passed. Post-merge Develop Backend Quality #52761274476 passed.

### Active PRs
- **#441 / #372 Phase 2A:** scoped read permission matrix. Latest head `68e76caf59981035d966daff19d69f7a1b8f0a9b`; Backend Quality #52762545525 in progress after a Pint-only failure was corrected. The change removes broad customer/order read permissions from operational roles and adds narrow projection-specific capabilities; no route enforcement is included yet.
- **#440 / #372 Phase 3:** immutable role audit ledger, grant/revoke service and dry-run-first explicit Owner bootstrap command. Latest head `4b77bd3e212fd8b2800ad10aa3e72dbd58afee70`; Backend Quality #52762693408 in progress after Pint import issues were corrected. The command has not been run; no existing Admin user has been assigned Owner.
- **#443 / #269 and #192:** duplicate Admin login success prevention. Latest head `63ebdf7a92cfe2c45a03b9dbda8b7c98bf291f97`; Backend Quality #52762624822 pending. Root cause: AuthModal cleared the successful attempt key before its 400ms success hand-off completed, allowing auto/manual duplicate login and a second success callback to replace /admin/pos with /admin.
- PR #442 was closed as a less precise duplicate; PR #443 is the canonical login race fix.
- **#430 / #192:** Local Admin SPA Browser E2E foundation. Latest exact head at last completed run `383fccf8dac10e351c31c90751fbe6e73d17d8f9`; run #52761040475 failed in Firefox after route trace showed successful push to /admin/pos followed by late replacement to /admin. Chromium passed the complete currently implemented scenario, including Reorder hydration, source-order safety, POS persistence, table scrolling and logout cleanup. Re-run after PR #443 merges and the branch is synchronized with Develop.

### Remaining #372 sequence
1. Merge #441 after exact-head CI; keep role read capabilities narrow and projection-scoped.
2. Merge #440 after exact-head CI; bootstrap command remains dry-run by default and must not be executed without an explicit user-provided Admin user ID and approval.
3. Add controlled Owner/business bootstrap only after operator selection; then expose a current-business context contract to the Admin SPA.
4. Map route/service permission keys, enforce them on Admin API endpoints, add direct API allow/deny and cross-business scope tests. Do not blanket-enable middleware before the initial Owner and business context are established.

### Remaining #192/#269 and next finance work
- Merge #443 after exact-head CI; synchronize PR #430 with latest Develop and rerun Chromium + Firefox. #269 stays open until both pass.
- #192 remains open beyond this foundation: full customer/invoice/catalog/checkout/payment-link/SMS-mock flows are still required.
- After #192/#372 gates: #360 → #376 → #363 → #367 revalidation → #373/#362 → #368; then Sprint 2 #366/#374 and #358/#359, Sprint 3 #370/#369, Sprint 4 #371, Sprint 5 #352 and final #192/#33 acceptance.

### Release boundary
- Staging manifest remains stale at source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No new Staging deployment, migration or behavioral QC.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No real payment/refund, SMS/campaign send or historical backfill.

---

## Latest execution handoff — 2026-12-30 17:15 Asia/Tehran

### Develop baseline
- Develop HEAD: `a46ff119a470350f5a0346f16ab7fc037e3d218b`.
- PR #436 / #378 merged: first-POS hydration and per-tab persistence fix.
- PR #433 / #372 Phase 1 merged: permission/role registry and explicit membership schema.
- PR #437 / #269 merged: pre-paint route event subscription hardening. This is not sufficient by itself for the observed late route reset.
- PR #438 / #372 Phase 2 middleware merged: explicit business-scoped permission middleware, direct API allow/deny tests; Develop quality #52761274476 passed.
- PR #443 / #192 and #269 merged at `54fc5f6af9b86520aa94c4854e8c807e24e7fec3`: AuthModal duplicate Admin login success guard. Exact-head Backend Quality #52762624822 passed, including MySQL idempotency, receipt concurrency, payment reservation and session persistence gates. The successful attempt key and pending guard remain set through the 400ms hand-off, preventing a second auto/manual success callback.

### Active PRs
- **#441 / #372 Phase 2A:** scoped read permission matrix merged at `a46ff119a470350f5a0346f16ab7fc037e3d218b` after exact-head Backend Quality #52762912777 passed. Operational roles now receive narrow customer/order projection capabilities rather than broad read permissions. No route mapping or resource projection implementation yet.
- **#440 / #372 Phase 3:** immutable role audit ledger, grant/revoke service and dry-run-first explicit Owner bootstrap. Latest head `991907e436b05eea92ea6c69f9542f60a70dd7dd`; Backend Quality #52763165144 is in progress. Previous run identified Pint/PHPStan issues; import order, unused import, final newline and nullsafe output have been corrected. The command has not been run; no existing Admin user is assigned Owner.
- **#430 / #192:** latest head `ab7e32462132ca7cee5cecbfc96cf6b5b14eef0b`; Local Admin SPA Browser E2E #52763251132 and Backend Quality #52763251175 are in progress. The branch now includes merged Develop AdminDashboard, route listener and duplicate-login fixes, plus the corrected POS accessible-name locator. Do not infer pass until both browsers finish.
- **Develop post-merge quality:** run #52763347842 is in progress after PR #441 merge.

### #269 Firefox route diagnosis
- The Firefox trace showed a successful push to /admin/pos followed by a late replace to /admin.
- PR #442 was closed as a less precise duplicate. PR #443 fixed the actual cause: duplicate Admin login success callbacks during the delayed success hand-off.
- #269 remains open until the synchronized #430 Browser E2E passes in Chromium and Firefox.

### #372 remaining work
- The permission catalog/matrix, explicit middleware and audited role management/bootstrap are separate phases. Existing Admin routes are not blanket-switched yet.
- After #440 merges, the remaining work is controlled initial Owner selection (command is dry-run by default and not executed), Admin business-context selection, route/service permission mapping, redacted projection endpoints, record/register scoping, separation-of-duties and direct API cross-business tests.
- No existing user has been silently promoted; no membership backfill or bootstrap has run.

### Release and next sprint
- #192 is still a foundation only; customer/invoice/catalog/checkout/payment-link/SMS-mock flows remain in its acceptance matrix.
- After #192/#372 gates: #360 → #376 → #363 → #367 revalidation → #373/#362 → #368; then Sprint 2 #366/#374 and #358/#359, Sprint 3 #370/#369, Sprint 4 #371, Sprint 5 #352 and final #192/#33 acceptance.
- Staging manifest remains stale at source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` / build #52346956274. No new Staging deployment/QC. Production remains FROZEN / NO TOUCH.


---

## ACDP-01 checkpoint — 2027-01-01 — RBAC Phase 5C

- PR #526 customer support / marketing-consent projection slice is merged and post-merge verified on Develop SHA `b5b5ff598e98e5b0b9b6f2c28cfc48e821bf11f8`.
- PR #527 adds order support and fulfilment projections on branch `feat/372-scoped-order-projections`. Implementation SHA `b7ee687e9f19addea2282845c7078e6140510b87`: Backend Quality #53187239532 PASS (561 tests / 3,822 assertions, MySQL/InnoDB gates and audit high=0/critical=0); Local Admin SPA Browser E2E #53187239535 PASS (full Chromium + Firefox, zero independent failures). Second-pass review #6585581042 recorded.
- PR #527 remains Draft pending docs-updated exact-head rerun, then merge and post-merge gates. Issue #372 remains OPEN; the scoped projections are slices, not complete RBAC.
- Current-shift projection remains blocked until Order/RegisterShift have an explicit, reliable register assignment. No temporal/UI inference.
- No Staging release, migration, Owner bootstrap, real financial/SMS operation, or Production action occurred. Production remains FROZEN / NO TOUCH.
- Next after PR #527 merge: continue the remaining endpoint/action inventory and route/service enforcement under #372; preserve WIP=1 and exact-head/post-merge gates.


---

## ACDP-01 checkpoint — 2027-01-01 — RBAC capability manifest

- PR #527 is merged to Develop at `af24112c3e7d146452a0192f27b9cdecb9aadb5b`. Exact-head Backend Quality and Chromium/Firefox Browser E2E passed; post-merge Backend Quality #53195028903 and Browser E2E #53195028932 passed. Staging credentialed verification remains skipped/not accepted.
- PR #528 (`feat/372-business-capability-manifest`) adds `GET /admin/capabilities` for the caller's explicit active business membership. Test-first red: #53195806292 on test-only SHA `2343f57aad363a02d6f8e7302f5b988c93447a18` produced four expected failures while 561 existing tests passed.
- Current PR #528 code/docs include active membership middleware, sorted per-business roles and canonical permission manifest, default-deny for unknown role/permission keys, API_CONTRACT and OpenAPI. Exact-head CI and review pending.
- After #528, continue endpoint/service enforcement and controlled compatibility rollout under #372. Do not run Owner bootstrap or infer legacy Admin ownership. No Production or Staging action occurred.


---

## ACDP-01 checkpoint — 2027-01-01 — Capability manifest merged

- PR #528 merged to Develop at `199cea6ede2d356cb224952e8918a61ffd86beb6`.
- Exact PR-head Backend Quality #53197226210 PASS (565 tests / 3,847 assertions; all MySQL/InnoDB and dependency audit gates); Browser E2E #53197226247 PASS in Chromium/Firefox with zero independent failures.
- Second-pass review #6585958539 has no blocking finding.
- Adds read-only business capability manifest and default-deny for unknown role/permission keys. API contract/OpenAPI are updated. No SPA integration or branch/register scope.
- Post-merge runs #53197859985/#53197859906 were in progress at snapshot time.
- #372 remains OPEN. Next: complete post-merge gates, then continue endpoint/service enforcement and controlled legacy compatibility. Owner identity must not be inferred; no bootstrap or data backfill.
