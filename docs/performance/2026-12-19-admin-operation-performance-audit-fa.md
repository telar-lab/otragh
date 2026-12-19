# ممیزی عملکرد پنل مدیریت و صدور فاکتور — 2026-12-19

## وضعیت و دامنه

- Issue مرجع: [#273 — تحلیل و کاهش تأخیر در عملیات پنل ادمین و صدور فاکتور](https://github.com/telar-lab/otragh/issues/273)
- ممیزی فقط خواندنی روی Develop انجام شد.
- SHA مبنای ممیزی: `32b75892b03302dca680eb81665aaecdd812bc77`.
- این سند نتیجه اجرای benchmark نیست؛ یافته‌های ساختاری کد، فرضیه‌های قابل‌اندازه‌گیری و طرح ثبت baseline را جدا می‌کند.
- هیچ بهینه‌سازی، تغییر رفتار سفارش/پرداخت، migration، ارسال پیامک، Staging deploy یا Production action در این مرحله انجام نشده است.

## یافته‌های تأییدشده در کد

### 1. مسیر ثبت سفارش POS تا بازشدن فاکتور

مسیر فعلی در `src/components/AdminDashboard.tsx`:

1. `handlePlaceOrder` پیش‌نویس و Idempotency-Key را پیش از درخواست ذخیره می‌کند.
2. `createAdminOrder` را فراخوانی می‌کند.
3. پس از پاسخ موفق، سفارش را در state محلی درج می‌کند.
4. سپس `setSelectedInvoiceOrder(newOrder)` اجرا می‌شود و modal فاکتور باز می‌شود.
5. این handler برای بازکردن modal، `fetchAdminOrder` را به‌صورت اجباری فراخوانی نمی‌کند.

در Backend، `OrderService::createPosOrder` پیش از بازگشت، سفارش را با `items.options`، `customer` و `salesChannel` بارگذاری می‌کند. `OrderResource` نیز اقلام را در صورت loaded بودن relation سریالایز می‌کند. بنابراین در مسیر موفق معمول، اطلاعات اقلام فاکتور از همان پاسخ Create قابل دریافت است؛ تأخیر modal را نباید بدون اندازه‌گیری به یک GET دوم نسبت داد.

با این حال، پاسخ `OrderController::store` علاوه بر Order Resource یک `invoicePayload` مجزا نیز می‌سازد و `src/api/adminOrders.ts::createAdminOrder` آن payload را دریافت می‌کند اما دور می‌اندازد. این یک مسیر serialization تکراری و کاندید بررسی است، نه علت اثبات‌شده تأخیر.

### 2. کارهای داخل درخواست ساخت سفارش

`OrderController::store` عملیات را در Idempotency Service اجرا می‌کند. درون مسیر `OrderService::createPosOrder`، موارد زیر در مسیر بحرانی درخواست قرار دارند:

- خواندن مشتری و کانال POS؛
- محاسبه و اعتبارسنجی خطوط سفارش؛
- مصرف/به‌روزرسانی موجودی؛
- درج Order، Order Items و Status History؛
- ثبت پرداخت POS؛
- به‌روزرسانی آمار مشتری؛
- ثبت Audit Log؛
- پاک‌سازی Catalog Cache.

پس از پایان transaction نیز `ClubReferralService::qualifyForOrder` پیش از بازگشت پاسخ اجرا می‌شود. این مسیر ابتدا تنظیمات Club را بررسی می‌کند و بسته به وضعیت Referral ممکن است queryها و transactionهای پاداش را اجرا کند.

این بخش‌ها باید جداگانه زمان‌سنجی شوند. صرف وجود چند query یا transaction اثبات کندی نیست و انتقال Referral به queue یا تغییر ترتیب transaction بدون سنجش و تحلیل consistency مجاز نیست.

### 3. مسیر ارسال پیامک فاکتور — مستقل از بازشدن modal

در UI، callback ارسال پیامک ابتدا `sendAdminInvoiceSms` را await می‌کند و سپس یک `fetchAdminOrder` دیگر برای تازه‌سازی وضعیت انجام می‌دهد.

در Backend:

- `InvoiceSmsService::queueForOrder` یک transaction کوتاه برای قفل سفارش و ایجاد/یافتن رکورد Pending اجرا می‌کند.
- سپس `SendInvoiceSmsJob::dispatchSync` اجرا می‌شود.
- Job فراخوانی Provider را در همان چرخه HTTP انجام می‌دهد و سپس وضعیت پیامک و سفارش را ثبت می‌کند.

بنابراین زمان ارسال پیامک می‌تواند شامل زمان پاسخ Provider باشد و پس از آن نیز یک GET اضافی در UI اجرا می‌شود. این مسیر را نباید با زمان ثبت سفارش و بازشدن modal یکی دانست. هیچ تبدیل به ارسال async یا تغییر semantics وضعیت پیامک بدون طراحی retry، idempotency، مشاهده‌پذیری و حفظ رفتار فعلی مجاز نیست.

### 4. بارگذاری تاریخچه و داشبورد

- `refreshAllOrders` از `fetchAllAdminOrders(100)` و pagination مبتنی بر cursor استفاده می‌کند.
- Endpoint تاریخچه برای هر صفحه relationهای اقلام، مشتری، کانال فروش و پرداخت را eager-load می‌کند و در حالت cursor چند query برای snapshot/count/page/aggregate اجرا می‌کند.
- این refresh مسیر مستقلی از handler ثبت سفارش است؛ در نتیجه نباید بدون Network trace فرض کرد که مستقیماً modal فاکتور را متوقف می‌کند.
- `DashboardService::summarize` برای `range=all` محدودیت ۱۰ قلم را اعمال نمی‌کند و همه گروه‌های top-items را بازمی‌گرداند. این کاندید اندازه‌گیری در داشبورد است، نه مدرک علت تأخیر POS.
- فایل `AdminDashboard.tsx` حدود 555 KB متن منبع دارد و state چندین بخش پنل را در یک component بزرگ نگه می‌دارد. اندازه فایل به‌تنهایی معیار bundle، render یا علت کندی نیست؛ React Profiler لازم است.

### 5. CSRF و درخواست شبکه

`createAdminOrder` پیش از POST، `ensureCsrfCookie` را صدا می‌زند. در صورت وجود cookie معتبر، handshake شبکه تکرار نمی‌شود؛ در حالت سرد یا refresh اجباری می‌تواند درخواست جداگانه ایجاد کند. زمان این مرحله باید در cold/warm run جدا ثبت شود.

## طرح baseline — قبل از هر بهینه‌سازی

### A. POS create → invoice modal

با داده مصنوعی و حساب Staging مجاز، این نقاط ثبت شوند:

1. زمان کلی از کلیک ثبت سفارش تا پاسخ POST؛
2. CSRF handshake در اجرای سرد؛
3. زمان درخواست و TTFB؛
4. حجم پاسخ و زمان parse/map در Frontend؛
5. زمان React commit و اولین paint قابل مشاهده modal؛
6. زمان‌بندی بخش‌های Backend: Idempotency، transaction ساخت سفارش، موجودی، Payment، Audit، Referral و serialization پاسخ.

### B. Invoice SMS

جداگانه ثبت شود:

1. زمان کلی POST پیامک؛
2. زمان قفل/ثبت رکورد Pending؛
3. مدت فراخوانی Provider؛
4. مدت ثبت وضعیت پیامک و sync وضعیت سفارش؛
5. زمان GET ثانویه UI.

در لاگ‌ها فقط request ID، نام مرحله، duration، status code، شمارنده‌های غیرحساس و شناسه correlation تصادفی مجاز است. شماره تلفن، نام/آدرس مشتری، متن پیامک، session cookie، CSRF token، payment token و payload حساس نباید وارد telemetry شوند.

### C. Dashboard/history

- تعداد صفحات cursor، تعداد رکوردهای synthetic، اندازه response و زمان هر صفحه؛
- query count و duration برای endpointهای dashboard/history؛
- React Profiler برای Dashboard، Sales History و Invoice Dialog؛
- long tasks، layout/paint و memory در Browser Performance.

### D. ماتریس اجرا

- Chrome و Firefox؛ desktop و mobile viewport؛
- cold و warm session؛
- حجم داده کم، متوسط و زیاد با fixture مصنوعی؛
- حداقل چند تکرار برای هر سناریو و گزارش p50/p95؛
- ثبت دقیق source SHA، package SHA، مرورگر، viewport، نسخه ابزار و زمان اجرا.

هیچ نتیجه‌ای از viewport موبایل به‌عنوان touch/gesture واقعی گزارش نشود. تست‌های واقعی لمس در دستگاه فیزیکی جداگانه ثبت شوند.

## گیت تصمیم برای بهینه‌سازی

- ابتدا baseline و trace خامِ بدون PII ثبت شود.
- dominant segment برای هر شکایت جداگانه تعیین شود: POS→modal، SMS، history، dashboard یا modal close.
- فقط پس از اثبات bottleneck، تغییر کوچک و مستقل طراحی شود.
- برای هر تغییر، regression test مسیر ثبت سفارش، idempotency، بازشدن/چاپ فاکتور، وضعیت پرداخت و پیامک لازم است.
- معیار پذیرش: بهبود قابل‌اندازه‌گیری p50/p95 در مرحله هدف، بدون افزایش خطا، داده ناقص، duplicate order/payment/SMS یا تغییر semantics مالی.
- نتیجه قبل/بعد باید روی exact SHA و محیط یکسان قابل مقایسه باشد.

## موانع و مرزهای فعلی

- Issue #33 هنوز Staging release gate را باز نگه می‌دارد؛ ممیزی منبع جایگزین package identity، preflight، exact-SHA approval یا QC روی Staging نیست.
- Runner خصوصی `telar-private-ci-otragh` دو Smoke اجرا کرده، اما Issue #286 برای مشاهده پایداری طولانی‌تر، بررسی UTM/QEMU و اجرای کنترل‌شده دیگر همچنان OPEN است. Smoke موفق معادل اجرای full quality یا Playwright نیست.
- GitHub-hosted CI برای mergeهای اخیر PR #271/#272 و develop پیش از اجرای هر Step متوقف شده است؛ این نه شکست تست کد است و نه PASS.
- هیچ job حاوی Secret، deploy، migration، Production، SMS یا payment واقعی به Runner آزمایشی route نشود.

## تصمیم فعلی

**NO OPTIMIZATION BEFORE BASELINE.** گام بعدی اجرای اندازه‌گیری کنترل‌شده روی Staging با داده مصنوعی و package/source SHA مشخص است. پس از دریافت baseline، تنها bottleneck اثبات‌شده اصلاح خواهد شد.
