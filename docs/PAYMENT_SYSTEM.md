# مستندات جامع سیستم پرداخت آنلاین زیبال — اتراق (Otragh)

این سند مرجع کامل فنی، نتیجه Audit وضعیت موجود، طراحی UI/UX با حفظ کامل هویت بصری اتراق، قراردادهای کامل API (موجود و جدید)، پروتکل درگاه زیبال، الزامات امنیتی، مستندات Mock/Sandbox محلی، نتایج تست‌های واقعی و تسک‌های آماده GitHub برای پیاده‌سازی Backend است.

> **اصل بنیادین معماری:** تمام تغییرات در Frontend و محیط Mock محلی با **حفظ کامل معماری موجود اتراق**، ساختار مسیریابی (`src/router.ts`)، کلاینت API (`src/api/client.ts`)، احراز هویت Sanctum/Cookie، استایل‌های Tailwind v4 (`#D32F2F` `brand-primary` و `bg-slate-950`)، تبدیل واحد پول مرکزی (`src/utils/currency.ts`) و بدون افزودن هیچ وابستگی جدید به `package.json` انجام شده است.

---

## Admin customer financial summary and invoice-history query contract
- The admin customer detail UI must not substitute legacy `total_orders` for the ledger-derived active invoice count. If `financial_summary` is unavailable, show an unavailable state for the count as well as monetary metrics.


- The admin customer-list batch must obtain page IDs from the paginator's base Support Collection using `pluck('id')->all()`; do not call Eloquent-only `modelKeys()` on that collection. PHPStan must pass before this optimization is accepted.

- Admin customer financial cards must use the ledger-derived `financial_summary` only. Legacy `customers.total_spent` is not proof of collected funds and must never be displayed as paid revenue. If the summary is absent, show an unavailable state rather than a legacy amount or a fabricated zero.
- Customer invoice-history serialization must eager-load the `payments` relation for the page. Resource/model accessors for effective status, legacy POS reconciliation, paid amount and remaining amount must not trigger per-order queries.
- Paginated admin customer lists must calculate all page financial summaries with one grouped query. `CustomerResource` must reuse the precomputed `financial_summary` attribute rather than running one aggregate query per customer.
- Regression coverage must include multiple invoices for one customer and assert a single batched payment query.

## ۱. معرفی و هدف سیستم پرداخت

سیستم پرداخت آنلاین اتراق بر بستر درگاه شاپرکی **زیبال (Zibal)** شامل دو قابلیت اصلی است:
1. **لینک پرداخت فاکتور (Payment Link — اولویت ۱):** برای پرداخت غیرحضوری فاکتورهای تلفنی و حضوری. اپراتور از داخل پنل مدیریت، لینک پرداخت امن با تاریخ انقضا صادر می‌کند و مشتری **بدون نیاز به ورود یا دریافت کد OTP** از طریق مسیر عمومی `/pay/:token` وارد صفحه فاکتور شده و پرداخت را انجام می‌دهد.
2. **پرداخت آنلاین فروشگاه (Online Checkout):** توسعه جریان خرید آنلاین موجود (`PublicView.tsx`) از سبد خرید تا دریافت Quote، ثبت سفارش با `Idempotency-Key`، شروع پرداخت زیبال، بازگشت از درگاه، استعلام وضعیت واقعی از Backend و امکان تلاش مجدد در سفارش‌های ناموفق/لغوشده.

---

## ۲. قابلیت‌های پیاده‌سازی‌شده

- **پرچم‌های ایمنی انتشار (`VITE_PAYMENT_LINKS` و `VITE_ONLINE_PAYMENT` با پیش‌فرض `false`):** تمام مسیرها و دکمه‌های جدید پشت پرچم ایمنی قرار دارند؛ تا زمانی که هر پرچم صراحتاً در محیط `'true'` نشده باشد، لینک پرداخت ادمین و `/pay/:token` غیرفعال است (مسیر `/pay/:token` بدون هیچ درخواست API پیام «این لینک در دسترس نیست» نشان می‌دهد) و Online Checkout عیناً مطابق رفتار پیش از کار پرداخت عمل می‌کند.
- **مدیریت Payment Link در پنل ادمین (تحت `VITE_PAYMENT_LINKS`):** دکمه‌های دسترسی یکپارچه در ردیف سفارش‌های داشبورد، جدول تاریخچه سفارش‌ها، پروفایل مشتری، فاکتور حرارتی و مودال ویرایش سفارش؛ ساخت لینک با قفل شدن مبلغ از فاکتور، انتخاب انقضا (`۱h` تا `۷d`)، یادداشت اختیاری، ارسال پیامک اختیاری، کپی، اشتراک‌گذاری، ارسال مجدد پیامک، غیرفعالسازی دو مرحله‌ای (Inline) و جدول تاریخچه تلاش‌های درگاه (`trackId`، `refNumber`). با خاموش‌بودن پرچم، دکمه‌ها و `AdminPaymentLinkModal` بارگذاری نمی‌شوند.
- **صفحه عمومی پرداخت (`/pay/:token`، تحت `VITE_PAYMENT_LINKS`):** نمایش امن اقلام و مبالغ فاکتور **بدون نمایش اطلاعات حساس مشتری (PII)**، پشتیبانی از ۱۱ وضعیت جدول وضعیت (`PublicPaymentUiState`: `valid`, `expired`, `disabled`, `paid`, `cancelled`, `amount_changed`, `pending`, `processing`, `failed`, `gateway_cancelled`, `unknown`) به علاوه حالت خطای بارگذاری صفحه + دکمه بررسی مجدد وضعیت پرداخت، همراه با سخت‌سازی متاتگ‌های `noindex,nofollow` / `no-referrer` و عدم درج توکن/`trackId` در عنوان صفحه، `sessionStorage` و لاگ‌ها.
- **تکمیل Online Checkout (تحت `VITE_ONLINE_PAYMENT`):** پاکسازی فوری سبد خرید پس از ایجاد سفارش، هدایت به زیبال، عدم اعتماد به query params بازگشت، استعلام مستقیم `GET /api/v1/orders/{id}/payment-status`، بنر وضعیت تاییدشده و دکمه «پرداخت مجدد آنلاین». با خاموش‌بودن `VITE_ONLINE_PAYMENT`، جریان پرداخت آنلاین دقیقاً به رفتار قبلی برمی‌گردد.

---

## ۳. Audit و شناخت کامل وضعیت موجود پروژه (پیش از تغییر و خروجی نهایی)

### ۳.۱. بررسی زیرساخت موجود Frontend
- **فریم‌ورک و Build:** React 19 + TypeScript + Vite 6 (`vite.config.ts`) + Tailwind CSS v4 (`src/index.css`).
- **Routing (`src/router.ts`):** روتر سبک History/Hash با پارس query params (`?invoice=...`) بدون نیاز به `react-router`.
- **API Client (`src/api/client.ts`):** `apiGet`, `apiPost`, `apiPatch`, `apiDelete`, `ensureCsrfCookie`, `ApiError` مبتنی بر Sanctum CSRF و Cookie Session (`credentials: 'same-origin'`). این ساختار دست‌نخورده حفظ شد.
- **State Management:** State در `App.tsx`، `PublicView.tsx` و `AdminDashboard.tsx` (React Hooks) بدون کتابخانه جانبی.
- **واحد پول (`src/utils/currency.ts`):** `API_MONEY_UNIT = 'toman'` و نمایش UI از طریق `formatMoney(amountToman, resolveDisplayMoneyUnit(settings))` (پیش‌فرض ریال با قابلیت تغییر به تومان).
- **الگوهای UI قابل استفاده مجدد:**
  - نشانگرهای وضعیت: `src/components/OrderStatusBadge.tsx` (الگوی مستقیم برای `PaymentStatusBadge.tsx`)
  - مودال‌های ادمین: هدر تیره `bg-slate-950 text-white` + بدنه `rounded-2xl` (الگوی مستقیم برای `AdminPaymentLinkModal.tsx`)
  - کارت‌های فروشگاه و حساب مشتری: کارت‌های روشن `bg-white rounded-3xl border border-slate-200 shadow-sm` و نوار بالای `PublicView` (الگوی مستقیم برای `PublicPaymentPage.tsx`).

### ۳.۲. وضعیت آماده بودن Endpointها (پیش از توسعه Backend واقعی)

| دسته | Endpoint | وضعیت فعلی در Backend واقعی / Mock |
|---|---|---|
| فروشگاه و قوانین | `GET /api/v1/storefront`, `GET /api/v1/legal/documents/online_order_terms/current` | **موجود** در معماری فعلی اتراق + پیاده‌سازی‌شده در Mock |
| کوپن، Quote و سفارش مشتری | `POST /api/v1/coupons/validate`, `POST /api/v1/checkout/quote`, `POST /api/v1/orders`, `GET /api/v1/orders/{id}`, `GET /api/v1/orders/{id}/status` | **موجود** در معماری فعلی اتراق + پیاده‌سازی‌شده در Mock |
| پیامک فاکتور ادمین | `POST /api/v1/admin/orders/{id}/invoice-sms` | **موجود** در معماری فعلی اتراق + پیاده‌سازی‌شده در Mock |
| شروع پرداخت سفارش | `POST /api/v1/orders/{orderId}/payments` | پیش‌تر در Mock دارای پاسخ `501` بود ← در Mock کامل و قرارداد نهایی برای **ساخت در Backend** مشخص شد |
| وضعیت و تأیید پرداخت سفارش | `GET /api/v1/orders/{id}/payment-status`, `POST /api/v1/orders/{id}/payments/verify` | **جدید (نیازمند ساخت در Backend)** — در Frontend و Mock پیاده‌سازی شد |
| مدیریت لینک پرداخت ادمین | `GET/POST /api/v1/admin/orders/{orderId}/payment-links`, `POST .../resend`, `POST .../disable` | **جدید (نیازمند ساخت در Backend)** — در Frontend و Mock پیاده‌سازی شد |
| صفحه عمومی لینک پرداخت | `GET /api/v1/payment-links/{token}`, `POST .../payments`, `GET .../status` | **جدید (نیازمند ساخت در Backend)** — در Frontend و Mock پیاده‌سازی شد |

---

## ۴. مدل دامنه، مفاهیم تفکیک‌شده و ساختار جداول پیشنهادی

مفاهیم پرداخت به صورت کاملاً مجزا طراحی شده‌اند:
- **Order:** سفارش تجاری با `status` عملیاتی (`pending`, `confirmed`, `completed`, `cancelled`, `voided`).
- **Invoice:** تصویر مالی سفارش (`total_amount`, `subtotal`, `discount_amount`, `tax_amount`, `delivery_fee`, `invoice_editable`).
- **Payment Link:** توکن اشتراک‌گذاری‌شده برای تسویه یک فاکتور مشخص بدون لاگین، با قفل مبلغ (`invoice_amount_snapshot`).
- **Payment:** رکورد مالی پرداخت در سطح سفارش/لینک (`amount`, `status`, `gateway='zibal'`).
- **Payment Attempt:** هر بار تلاش مشتری برای ورود به درگاه (`track_id`, `gateway_status`, `result_code`, `ref_number`).
- **Gateway Transaction:** نشست سمت زیبال با مبلغ **ریالی** و وضعیت Verify/Inquiry.

```text
orders (1) ────────< payment_links (N)
  │                       │
  │ (1)                   │ (0..1)
  ▼                       ▼
payments (N) <──── payment_attempts (N)
```

---

## ۵. ماشین وضعیت‌ها (`PaymentStatus` و `PaymentLinkStatus`)

### ۵.۱. وضعیت‌های پرداخت (`PaymentStatus`) و رفتار UI

| وضعیت | معنا | رفتار UI و پیام | امکان پرداخت مجدد |
|---|---|---|---|
| `unpaid` | هنوز پرداختی انجام نشده | نمایش مبلغ مانده + دکمه پرداخت آنلاین | بله |
| `pending` | هدایت شده یا در انتظار Verify | بنر زرد/کهربایی + دکمه «بررسی مجدد وضعیت پرداخت» | پس از استعلام |
| `processing` | در حال استعلام بانکی | نمایش لودینگ بررسی وضعیت | خیر (موقت) |
| `paid` | تأیید نهایی سرور و بانک (`ref_number` ثبت شده) | بنر سبز موفقیت + کد پیگیری بانکی؛ قفل فاکتور | **خیر (نهایی)** |
| `failed` | خطای تراکنش در بانک/درگاه | بنر قرمز پیام خطا + دکمه «تلاش مجدد برای پرداخت» | بله |
| `cancelled` | انصراف کاربر در صفحه درگاه | بنر قرمز لغو در درگاه + دکمه «پرداخت مجدد آنلاین» | بله |
| `expired` | انقضای نشست درگاه | پیام پایان مهلت تراکنش + امکان شروع تلاش جدید | بله (با لینک فعال) |
| `refunded` | مبلغ به مشتری عودت شده | نمایش وضعیت مستردشده در پنل | خیر |
| `unknown` | Timeout یا خطا در Verify/Inquiry | بنر هشدار عدم قطعیت + دکمه «بررسی مجدد وضعیت پرداخت» | پس از استعلام |

### ۵.۲. وضعیت‌های لینک پرداخت (`PaymentLinkStatus`)
`active` (معتبر) | `expired` (منقضی‌شده) | `disabled` (غیرفعال‌شده توسط مدیر) | `paid` (تسویه‌شده) | `amount_changed` (مبلغ فاکتور تغییر کرده — **مسدودیت خودکار `409 AMOUNT_CHANGED`**) | `cancelled` (سفارش لغو/باطل شده).

---

## ۶. فایل‌های تغییریافته و اضافه‌شده

### فایل‌های جدید Frontend و تست
- `src/utils/paymentStatus.ts`: نگاشت خالص وضعیت‌ها و `resolvePublicPaymentUiState`.
- `src/api/payments.ts`: کلاینت تایپ‌شده تمام Endpointهای پرداخت و لینک پرداخت.
- `src/components/PaymentStatusBadge.tsx`: کامپوننت Badge منطبق با `OrderStatusBadge.tsx`.
- `src/components/AdminPaymentLinkModal.tsx`: مودال ایجاد و مدیریت لینک پرداخت با هدر `bg-slate-950` و تأییدیه Inline (بدون `window.confirm`). در `AdminDashboard.tsx` به صورت تنبل و تنها با روشن‌بودن `VITE_PAYMENT_LINKS` بارگذاری می‌شود.
- `src/components/PublicPaymentPage.tsx`: صفحه عمومی `/pay/:token` (در `App.tsx` با `React.lazy` و تنها با `VITE_PAYMENT_LINKS=true` بارگذاری می‌شود).
- `src/payment.test.ts`: تست‌های واحد روتینگ، ماشین وضعیت، واحد پول و ماسک‌سازی توکن/`trackId` در لاگ‌ها.

### فایل‌های توسعه‌یافته Frontend (بدون تغییر معماری و Design System)
- `src/config/features.ts` و `.env.example`: تعریف پرچم‌های ایمنی `PAYMENT_LINKS_ENABLED` (`VITE_PAYMENT_LINKS=false`) و `ONLINE_PAYMENT_ENABLED` (`VITE_ONLINE_PAYMENT=false`).
- `src/types.ts`: تایپ‌های `PaymentStatus`, `PaymentLinkStatus`, `PaymentAttemptStatus` و فیلدهای اختیاری روی `Order`.
- `src/router.ts`: پشتیبانی از `/pay/:token` (با حفظ Case حروف توکن) و پارامترهای بازگشت درگاه (`parsePaymentCallbackParams`).
- `src/App.tsx`: رندر تنبل `PublicPaymentPage` در حالت `VITE_PAYMENT_LINKS=true`، نمایش صفحه ساده «این لینک در دسترس نیست» بدون هیچ درخواست API در حالت خاموش، و مدیریت متاتگ‌های `robots` / `referrer` و `document.title` ایمن.
- `src/api/orders.ts` و `src/api/adminOrders.ts`: نگاشت `paid_amount`, `remaining_amount`, `payment_links_count`.
- `src/components/debugLogFormat.ts` و `src/components/AdminDebugLogs.tsx`: ماسک‌کردن توکن‌های `/pay/:token`، `/payment-links/:token` و مقادیر `trackId`/`track_id` پیش از نمایش یا کپی در نمایشگر لاگ دیباگ.
- `src/components/ThermalInvoice.tsx`, `src/components/AdminDashboard.tsx`: کنترل دکمه‌های «لینک پرداخت» / «ایجاد لینک پرداخت» و فیلتر/نشانگر وضعیت پرداخت زیر پرچم‌های ایمنی.
- `src/components/PublicView.tsx`: ایزوله‌کردن جریان جدید Online Checkout پشت پرچم `VITE_ONLINE_PAYMENT` و بازگشت دقیق به رفتار قبلی در حالت خاموش.

### فایل‌های Mock توسعه محلی (خارج از بیلد Production)
- `server/devStore.ts` و `server/devApi.ts`.

---

## ۷. جریان کامل Payment Link (تلفنی / حضوری)

1. اپراتور برای سفارش `unpaid` در پنل ادمین گزینه «لینک پرداخت» را می‌زند (`AdminPaymentLinkModal`).
2. مبلغ فاکتور به صورت Read-Only نمایش داده می‌شود؛ اپراتور فقط انقضا، یادداشت اختیاری و گزینه ارسال پیامک را مشخص می‌کند.
3. سرور توکن تصادفی رمزنگاری‌شده می‌سازد، Hash آن را ذخیره می‌کند و لینک `/pay/{token}` را بازمی‌گرداند.
4. مشتری بدون لاگین وارد `/pay/:token` می‌شود؛ اطلاعات حساس مشتری (شماره تلفن، آدرس، کد اشتراک، یادداشت خصوصی) **هرگز ارسال و نمایش داده نمی‌شوند**.
5. با کلیک روی «پرداخت آنلاین»، `POST /api/v1/payment-links/{token}/payments` اجرا و کاربر به درگاه زیبال هدایت می‌شود.
6. پس از بازگشت به `/pay/:token?trackId=...` صفحه مستقیماً `GET /api/v1/payment-links/{token}/status?trackId=...` را از Backend می‌خواند و نتیجه واقعی را نشان می‌دهد.

---

## ۸. جریان کامل Online Checkout

1. انتخاب محصول ← سبد خرید ← آدرس و نوع سفارش ← کوپن ← `POST /api/v1/checkout/quote` ← تایید قوانین ← `POST /api/v1/orders` (با `Idempotency-Key` یکتا).
   - این endpoint فقط سفارش را ایجاد می‌کند و پاسخ آن `data.payment=null` است؛ هیچ درخواست HTTP به درگاه و هیچ Payment جدیدی در این مرحله ساخته نمی‌شود.
   - ایجاد سفارش و ذخیره پاسخ Idempotency در یک تراکنش دیتابیس اتمیک انجام می‌شوند. Quote فقط پس از Commit موفق مصرف و Cache کاتالوگ پاک‌سازی می‌شود. قفل توزیع‌شده بر مبنای Hash توکن Quote، استفاده هم‌زمان یا استفاده مجدد همان Quote با کلید متفاوت را سریالی می‌کند.
   - تکرار همان درخواست با همان کلید، همان سفارش را Replay می‌کند. استفاده از Quote مصرف‌شده با کلید متفاوت، سفارش دوم ایجاد نمی‌کند.
2. اگر روش پرداخت `online` باشد و `VITE_ONLINE_PAYMENT=true` فعال باشد، بلافاصله پس از دریافت سفارش، سبد خرید پاک و صرفاً شناسه سفارش (`{ orderId, orderNumber }` — **بدون توکن پرداخت یا `trackId`**) در `sessionStorage` ثبت می‌شود تا زدن دکمه Back یا رفرش صفحه باعث ساخت سفارش تکراری نشود. (در حالت پیش‌فرض `VITE_ONLINE_PAYMENT=false`، سبد خرید فقط هنگام هدایت `redirect` یا پاسخ `payment_required` پاک می‌شود و در خطای `startOrderPayment`، سفارش با همان سبد و پیام خطای قبلی متوقف می‌گردد.)
3. Frontend سپس `POST /api/v1/orders/{orderId}/payments` را با **Idempotency-Key مستقل از کلید ایجاد سفارش** فراخوانی می‌کند و کاربر به زیبال هدایت می‌شود. این مرز مستقل است: Order Idempotency از Payment Idempotency جایگزین نمی‌شود؛ قفل رزرو Payment در `PaymentService` مانع ایجاد تلاش/نشست فعال تکراری می‌شود و درخواست HTTP به Provider خارج از تراکنش دیتابیس اجرا می‌شود. در صورت خطای شبکه پیش از انتقال، صفحه سفارش‌های مشتری (`/orders`) باز می‌شود تا کاربر بدون ساخت سفارش جدید، «پرداخت مجدد آنلاین» را بزند.
4. در بازگشت از درگاه به `/orders?invoice=...&orderId=...&trackId=...`، کامپوننت `PublicView` صرفاً وضعیت تأییدشده را از `GET /api/v1/orders/{orderId}/payment-status` می‌گیرد و نمایش می‌دهد.

---

## ۹. قوانین واحد پول (تومان در API / ریال در زیبال و نمایش UI)

- تمام مبالغ بین Frontend و Backend اتراق بر حسب **تومان (`IRT`)** رد و بدل می‌شوند (`API_MONEY_UNIT = 'toman'`).
- تبدیل تومان به ریال برای درگاه زیبال **فقط و فقط در Backend** انجام می‌شود: `amount_rial = amount_toman * 10`.
- در UI تمام ارقام دریافت‌شده از API مستقیماً از طریق `formatMoney(amountToman, resolveDisplayMoneyUnit(settings))` در `src/utils/currency.ts` تبدیل و فرمت می‌شوند؛ بنابراین هیچ Double Conversion رخ نمی‌دهد.

---

## ۱۰. قراردادهای کامل API (موجود و جدید برای Backend)

تمام پاسخ‌ها از ساختار استاندارد `{ success: true, data }` یا `{ success: false, message, code }` پیروی می‌کنند. واحد پول در تمامی فیلدهای مبلغ **تومان (`IRT`)** است.

### ۱۰.۱. APIهای موجود مرتبط (Reference Existing Contracts)

| Endpoint | Method | وضعیت | Auth | Headers | واحد پول | Idempotency |
|---|---|---|---|---|---|---|
| `/api/v1/storefront?include=categories` | `GET` | موجود | عمومی | `Accept: application/json` | تومان | ذاتی (GET) |
| `/api/v1/legal/documents/online_order_terms/current` | `GET` | موجود | عمومی | `Accept: application/json` | - | ذاتی (GET) |
| `/api/v1/coupons/validate` | `POST` | موجود | Customer | `X-XSRF-TOKEN` | تومان | خواندنی |
| `/api/v1/checkout/quote` | `POST` | موجود | Customer | `X-XSRF-TOKEN` | تومان | تولید `quote_token` |
| `/api/v1/orders` | `POST` | موجود | Customer | `X-XSRF-TOKEN`, `Idempotency-Key` | تومان | **بله (`Idempotency-Key`)** |
| `/api/v1/orders/{orderId}/payments` | `POST` | موجود | Customer | `X-XSRF-TOKEN`, `Idempotency-Key` مستقل | تومان | **بله؛ مستقل از Order Idempotency و با رزرو فعال Payment** |
| `/api/v1/orders/{id}` & `/status` | `GET` | موجود | Customer | Cookie Session | تومان | ذاتی (GET) |
| `/api/v1/admin/orders/{id}/invoice-sms` | `POST` | موجود | Admin | `X-XSRF-TOKEN` | - | پیشنهاد `Idempotency-Key` |

### ۱۰.۲. قراردادهای تفصیلی APIهای پرداخت (ساخت / تکمیل در Backend)

#### ۱) `GET /api/v1/admin/orders/{orderId}/payment-links` (جدید — Backend Required)
- **Method & URL:** `GET /api/v1/admin/orders/{orderId}/payment-links`
- **Authentication:** Admin Session (Cookie + Sanctum)
- **Headers:** `Accept: application/json`
- **Request:** Path parameter `orderId` (integer)
- **Response (`200`):**
  `{ success: true, data: { order_id, order_number, order_status, payment_status, invoice_total, paid_amount, remaining_amount, currency: "IRT", can_create_link, cannot_create_reason, links: AdminPaymentLink[], attempts: PaymentAttemptRecord[] } }`
- **Error Responses:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`
- **Idempotency:** Safe GET
- **Currency:** Toman (`IRT`)
- **Possible States:** `link.status`: `active | expired | disabled | paid | amount_changed | cancelled`; `payment_status`: `unpaid | pending | processing | paid | failed | cancelled | expired | refunded | unknown`

#### ۲) `POST /api/v1/admin/orders/{orderId}/payment-links` (جدید — Backend Required)
- **Method & URL:** `POST /api/v1/admin/orders/{orderId}/payment-links`
- **Authentication:** Admin Session
- **Headers:** `Content-Type: application/json`, `X-XSRF-TOKEN`, `Idempotency-Key: <uuid>`
- **Request:** `{ expires_in_hours?: number (1..720, default 24), expires_at?: string (ISO8601), note?: string (max 250), send_sms?: boolean }` *(تذکر: هر فیلد مبلغ ارسالی از کلاینت باید نادیده گرفته شود)*
- **Response (`201`):** `{ success: true, data: { link: AdminPaymentLink, sms_dispatched: boolean, sms_message: string | null } }`
- **Error Responses:** `401`, `403`, `404`, `422 ORDER_CANCELLED | ALREADY_PAID | VALIDATION_ERROR`
- **Idempotency:** الزامی از طریق هدر `Idempotency-Key` (scope: `admin-paylink:{orderId}:{key}`)
- **Currency:** Toman (`IRT`)
- **Possible States:** لینک با وضعیت `active` صادر می‌شود و `invoice_amount_snapshot` برابر `order.total_amount` قفل می‌شود.

#### ۳) `POST /api/v1/admin/payment-links/{linkId}/resend` (جدید — Backend Required)
- **Method & URL:** `POST /api/v1/admin/payment-links/{linkId}/resend`
- **Authentication:** Admin Session
- **Headers:** `Content-Type: application/json`, `X-XSRF-TOKEN`, `Idempotency-Key`
- **Request:** `{}`
- **Response (`200`):** `{ success: true, data: { link: AdminPaymentLink, sms_status: "sent" | "failed" | "queued", message: string } }`
- **Error Responses:** `401`, `403`, `404`, `422 LINK_NOT_ACTIVE`
- **Idempotency:** بله (`Idempotency-Key`)
- **Currency:** Toman (`IRT`)
- **Possible States:** فقط برای لینک `active` مجاز است.

#### ۴) `POST /api/v1/admin/payment-links/{linkId}/disable` (جدید — Backend Required)
- **Method & URL:** `POST /api/v1/admin/payment-links/{linkId}/disable`
- **Authentication:** Admin Session
- **Headers:** `Content-Type: application/json`, `X-XSRF-TOKEN`
- **Request:** `{ reason?: string }`
- **Response (`200`):** `{ success: true, data: { link: AdminPaymentLink } }`
- **Error Responses:** `401`, `403`, `404`
- **Idempotency:** تکرار فراخوانی روی لینک غیرفعال بدون خطا وضعیت `disabled` را حفظ می‌کند.
- **Currency:** Toman (`IRT`)
- **Possible States:** `link.status -> "disabled"`

#### ۵) `GET /api/v1/payment-links/{token}` (جدید — Backend Required)
- **Method & URL:** `GET /api/v1/payment-links/{token}`
- **Authentication:** **عمومی / بدون لاگین** (محدود با Rate Limit)
- **Headers:** `Accept: application/json`
- **Request:** Path parameter `token`
- **Response (`200`):** `{ success: true, data: { token_preview, business_name, business_phone, order_id, order_number, invoice_number, items, subtotal, discount_amount, tax_amount, delivery_fee, total_amount, paid_amount, payable_amount, currency: "IRT", order_status, link_status, payment_status, amount_changed, note, expires_at, created_at, latest_payment } }` *(بدون هرگونه PII مشتری)*
- **Error Responses:** `404 PAYMENT_LINK_NOT_FOUND`, `429 TOO_MANY_REQUESTS`
- **Idempotency:** Safe GET
- **Currency:** Toman (`IRT`)
- **Possible States:** تمامی ۶ حالت `link_status` و ۹ حالت `payment_status`

#### ۶) `POST /api/v1/payment-links/{token}/payments` (جدید — Backend Required)
- **Method & URL:** `POST /api/v1/payment-links/{token}/payments`
- **Authentication:** **عمومی / بدون لاگین** (محدود با Rate Limit)
- **Headers:** `Content-Type: application/json`, `Idempotency-Key`, `X-XSRF-TOKEN` (در صورت وجود کوکی)
- **Request:** `{ return_url?: string }` *(فقط Origin مجاز هم‌دامنه پذیرفته شود)*
- **Response (`201`):** `{ success: true, data: { payment: { id, order_id, status, amount }, next_action: { type: "redirect", redirect_url, authority }, attempt: PaymentAttemptRecord } }`
- **Error Responses:** `403 PAYMENT_LINK_DISABLED`, `404 PAYMENT_LINK_NOT_FOUND`, `409 ALREADY_PAID | AMOUNT_CHANGED | ZERO_PAYABLE_AMOUNT`, `410 PAYMENT_LINK_EXPIRED`, `422 ORDER_CANCELLED`, `502 GATEWAY_UNAVAILABLE`
- **Idempotency:** الزامی با `Idempotency-Key` + قفل رکورد سفارش در DB
- **Currency:** Toman (`IRT`) در API ← تبدیل در Backend به ریال (`* 10`) برای زیبال
- **Possible States:** شروع `attempt` با `redirected` و `payment` با `pending`

#### ۷) `GET /api/v1/payment-links/{token}/status` (جدید — Backend Required)
- **Method & URL:** `GET /api/v1/payment-links/{token}/status?trackId={trackId}`
- **Authentication:** عمومی / بدون لاگین
- **Headers:** `Accept: application/json`
- **Request:** Optional query `trackId`
- **Response (`200`):** `{ success: true, data: { link_status, payment_status, amount_changed, order_status, payable_amount, paid_amount, total_amount, expires_at, latest_payment } }`
- **Error Responses:** `404 PAYMENT_LINK_NOT_FOUND`
- **Idempotency:** Safe GET (همراه استعلام از زیبال در صورت `pending`/`unknown`)
- **Currency:** Toman (`IRT`)
- **Possible States:** تمام وضعیت‌های لینک و پرداخت

#### ۸) `POST /api/v1/orders/{orderId}/payments` (تکمیل/ساخت Backend Required)
- **Method & URL:** `POST /api/v1/orders/{orderId}/payments`
- **Authentication:** Customer Session (مالکیت سفارش `order.customer_id === user.customer_id` بررسی شود)
- **Headers:** `Content-Type: application/json`, `X-XSRF-TOKEN`, `Idempotency-Key`
- **Request:** `{ return_url?: string }`
- **Response (`201`):** `{ success: true, data: { payment: { id, order_id, status, amount }, next_action: { type: "redirect", redirect_url, authority }, attempt } }`
- **Error Responses:** `401`, `403`, `404`, `409 ALREADY_PAID`, `422 ORDER_CANCELLED | ZERO_PAYABLE_AMOUNT`
- **Idempotency:** الزامی با `Idempotency-Key`
- **Currency:** Toman (`IRT`) در API ← ریال (`* 10`) در زیبال
- **Possible States:** `pending` / `redirected`

#### ۹) `GET /api/v1/orders/{orderId}/payment-status` (جدید — Backend Required)
- **Method & URL:** `GET /api/v1/orders/{orderId}/payment-status?trackId={trackId}`
- **Authentication:** Customer Session
- **Headers:** `Accept: application/json`
- **Request:** Optional query `trackId`
- **Response (`200`):** `{ success: true, data: { order_id, order_number, order_status, payment_method, payment_status, total_amount, paid_amount, remaining_amount, currency: "IRT", can_retry_payment, latest_payment, attempts } }`
- **Error Responses:** `401`, `403`, `404`
- **Idempotency:** Safe GET
- **Currency:** Toman (`IRT`)
- **Possible States:** تمامی وضعیت‌های `PaymentStatus` + `can_retry_payment`

#### ۱۰) `POST /api/v1/orders/{orderId}/payments/verify` (جدید — Backend Required)
- **Method & URL:** `POST /api/v1/orders/{orderId}/payments/verify`
- **Authentication:** Customer Session
- **Headers:** `Content-Type: application/json`, `X-XSRF-TOKEN`
- **Request:** `{ trackId?: string }`
- **Response (`200`):** `{ success: true, data: { verified: boolean, order_id, payment_status, ref_number, track_id, paid_amount, remaining_amount } }`
- **Error Responses:** `401`, `403`, `404`, `502`
- **Idempotency:** کاملاً Idempotent در سرور (با DB row lock)
- **Currency:** Toman (`IRT`)
- **Possible States:** `paid` (تأییدشده) یا وضعیت واقعی زیبال

---

## ۱۱. پروتکل اتصال Backend به درگاه زیبال

1. **Request (`POST https://gateway.zibal.ir/v1/request`):** ارسال `merchant`, `amount: payable_toman * 10` (ریال), `callbackUrl`, و `orderId` یکتای تلاش پرداخت. دریافت `trackId` در صورت `result === 100` و ریدایرکت کاربر به `https://gateway.zibal.ir/start/{trackId}`.
2. **Callback & Verify (`POST https://gateway.zibal.ir/v1/verify`):** هرگز `success=1` یا `status=2` در URL مبنای تسویه نیست. Backend با `merchant` و `trackId` متد Verify را فراخوانی کرده و سه شرط **قطعی** زیر را بررسی می‌کند:
   - `result === 100 || result === 201`
   - `status === 1`
   - `verify.amount === expected_amount_rial`
   پس از تأیید هر سه شرط، داخل تراکنش دیتابیس (`lockForUpdate`) سفارش `paid` و `invoice_editable = false` می‌شود.
   - **قرارداد واقعی پاسخ Verify:** شِمای پاسخ Verify در OpenAPI رسمی زیبال (`https://api.zibal.ir/static/helpdocs/ipg.json`، مسیر `/v1/verify`) فیلدهای `status` (عدد صحیح، با ارجاع به «جدول وضعیت‌ها»)، `amount`، `refNumber`، `cardNumber`، `paidAt` و `orderId` را تعریف می‌کند؛ اما وجود این فیلدها در شِما به معنای حضور آن‌ها در همهٔ پاسخ‌ها نیست. **The Verify response schema defines the `status` field, but some responses (including the observed unpaid `202` response) may omit it.** بنابراین کد هرگز نباید حضور `status` را در پاسخ الزامی فرض کند. نمونهٔ مستند پاسخ موفق: `{"result": 100, "status": 1, "amount": 1600, "refNumber": 12312}`.
   - **`result = 202` با `status` استرداد:** جدول «کدهای نتیجه تایید پرداخت» نتیجهٔ ۲۰۲ را «سفارش پرداخت نشده یا ناموفق بوده است» تعریف می‌کند و برای جزئیات به «جدول وضعیت‌ها» ارجاع می‌دهد؛ همان جدولی که ۱۵ (استرداد شده)، ۱۶ (در حال استرداد) و ۱۸ (ریورس شده) و همچنین ۲۱ (پذیرنده نامعتبر) را فهرست می‌کند. بنابراین ترکیب `202 + 15/16/18` از نظر قرارداد منع نشده و باید محافظه‌کارانه مدیریت شود: این پاسخ‌ها `review_required` هستند (نه `paid`، نه `unpaid`) و در `payment_attempts.meta` با `state`/`status`/`amount`/`expected_amount` ثبت می‌شوند. `202` با `status` ۳ تا ۱۲ همان شکست قطعی (`unpaid`) است، `202` با `status` ۲۱ یا `-2` و همچنین `status` متناقض (`1`/`2`) یا `-1` نامعین (`unknown`) می‌ماند، و `202` بدون `status` (پاسخ واقعی مشاهده‌شده برای نشست پرداخت‌نشده: فقط `result` و `message`) همان شکست قطعی مستند است.
3. **Inquiry (`POST https://gateway.zibal.ir/v1/inquiry`):** برای تعیین تکلیف تراکنش‌های `pending` و `unknown` هنگام کلیک کاربر روی «بررسی مجدد وضعیت پرداخت» یا در Cron Job مغایرت‌گیری.

### وضعیت پیاده‌سازی بک‌اند (نوامبر ۲۰۲۶)
- آداپتور `App\Services\Payment\ZibalPaymentProvider` با `PaymentProvider` پیاده‌سازی شده است: درخواست با `amount = toman * 10`؛ Verify فقط با `result IN (100,201)`، وجود و تطبیق دقیق `amount` و وجود `status === 1` معتبر است. نبودن مبلغ یا وضعیت تراکنش، پرداخت را رد می‌کند.
- **شناسه سفارش در درخواست درگاه:** قرارداد Provider پارامتر مستقل `orderId` دارد؛ `PaymentService` مقدار پایدار و یکتای `orders.order_number` را در `orderId` و متن فارسی `سفارش {order_number}` را در `description` می‌فرستد. این دو فیلد هرگز به هم نگاشت نمی‌شوند.
- **اعتبارسنجی سخت‌گیرانه پاسخ درگاه:** مقادیر `result`/`amount`/`status` فقط وقتی عدد صحیح معتبر شمرده می‌شوند که `int` یا رشته‌ی فقط-رقمی باشند؛ مقادیر اعشاری (حتی `100.0`/`2.0`)، بولین، آرایه و رشته‌های نامعتبر به `unknown` تبدیل می‌شوند و هرگز باعث تسویه نمی‌شوند.
- مسیر بازگشت `GET /api/v1/payments/zibal/callback` با پارامتر `trackId` پیاده‌سازی شده و تسویه فقط داخل تراکنش دیتابیس و پس از Verify سرور به سرور انجام می‌شود؛ پارامترهای `success`/`status` مرورگر هرگز ملاک نیستند.
- انتخاب درگاه با `OTRAGH_PAYMENT_DRIVER=zibal` و کلید `ZIBAL_MERCHANT_ID` انجام می‌شود. **زیبال تنها درگاه پرداخت محصول است.** آداپتور و مسیر زرین‌پال (`ZarinpalPaymentProvider` و `GET /api/v1/payments/zarinpal/callback`) صرفاً کد Legacy باقی‌مانده در مخزن است: نه به معنای پشتیبانی، نه فعال بودن، و نه مسیر بازگشت تضمین‌شده؛ هیچ توسعهٔ جدیدی برای آن انجام نمی‌شود و رفتارش تغییر نمی‌کند. این کد فقط برای پرهیز از شکستن ارجاع‌های قدیمی حذف نشده است.
- **مرحله‌بندی Verify و Inquiry:** خروجی هر دو متد یک فیلد `state` دارد. در Verify: `paid` (100/201 با مبلغ دقیق و وضعیت ۱)، `unpaid` (نتیجه ۲۰۲ با status های ۳ تا ۱۲ یا بدون status، به‌عنوان رد قطعی)، `review_required` (مغایرت مبلغ، status های ۱۵/۱۶/۱۸ — چه با نتیجه ۱۰۰/۲۰۱ و چه با ۲۰۲) و `unknown` (خطای پیکربندی merchant/IP، `trackId` نامعتبر، status ۲۱ یا `-2`، status متناقض/نامعلوم با نتیجه ۲۰۲، پاسخ ناقص یا نامعتبر). `status` گزارش‌شدهٔ درگاه نیز در `payment_attempts.meta` کنار `state`/`amount`/`expected_amount` ذخیره می‌شود. در Inquiry: `paid` (status 1)، `verify_required` (status 2 = پرداخت انجام‌شده اما تأییدنشده)، `pending` (status -1)، `failed` (فقط status های ۳ تا ۱۲)، `review_required` (status ۱۵ استرداد شده، ۱۶ در حال استرداد، ۱۸ ریورس شده) و `unknown` (status ۲۱ پذیرنده نامعتبر، خطای داخلی یا پاسخ نامعتبر).
- **مغایرت مبلغ هرگز شکست قطعی نیست:** اگر Verify نتیجه ۱۰۰/۲۰۱ و `status = 1` اما مبلغی متفاوت از مبلغ سفارش برگرداند، پرداخت نه تسویه و نه `Failed` می‌شود؛ وضعیت مالی برای بررسی باقی می‌ماند و مبلغ گزارش‌شده و انتظاری (ریالی) در `payment_attempts.meta` ذخیره می‌شود. Reconciliation تکراری هم آن را تسویه نمی‌کند.
- **Inquiry هرگز تسویه نمی‌کند:** در `PaymentService::reconcileOne` فقط `paid` و `verify_required` باعث فراخوانی سرور-به-سرور `/v1/verify` می‌شوند و ثبت `paid` صرفاً با Verify معتبر (مبلغ ریالی دقیق + `status = 1`) انجام می‌شود. `pending` باقی می‌ماند (و در صورت انقضای نشست `expired` می‌شود)، `failed` قطعی است و `unknown` برای تلاش بعدی دست‌نخورده می‌ماند.
- **خطاهای شبکه/موقت هرگز Failed نمی‌سازند:** در Callback و Reconciliation، استثنای اتصال یا خطای ۵xx فقط یک `PaymentAttempt` ناموفق ثبت می‌کند و پرداخت `redirected/pending` می‌ماند تا Reconciler بعدی آن را بررسی کند.
- **لینک پرداخت فاکتور (`/pay/:token`) هنوز در بک‌اند پیاده‌سازی نشده است** و فلگ `VITE_PAYMENT_LINKS` عمداً خاموش است؛ این بخش با پیاده‌سازی زیبال هم‌ارز نیست.

---

## ۱۲. الزامات امنیتی و پایداری

- **توکن تصادفی امن و Hash:** توکن حداقل ۱۹۲ بیتی CSPRNG و ذخیره منحصراً به صورت `SHA-256` Hash در دیتابیس.
- **قفل مبلغ و ابطال خودکار:** محاسبه مبلغ همیشه در سرور؛ تغییر مبلغ فاکتور لینک فعال قبلی را با `409 AMOUNT_CHANGED` مسدود می‌کند.
- **جلوگیری از Open Redirect:** اعتبارسنجی دقیق `return_url` در برابر Originهای مجاز.
- **Idempotency و قفل هم‌زمانی:** نگهداری `Idempotency-Key` روی POSTهای ساخت سفارش، صدور لینک، ارسال مجدد پیامک و شروع پرداخت + قفل ردیف سفارش حین Verify برای جلوگیری از Double Spending.
- **سخت‌سازی سمت SPA برای صفحه `/pay/:token`:** هنگام ورود به `/pay/:token` متاتگ‌های `<meta name="robots" content="noindex,nofollow">` و `<meta name="referrer" content="no-referrer">` در DOM تزریق/تنظیم می‌شوند و هنگام خروج به وضعیت قبلی بازمی‌گردند؛ `document.title` هرگز شامل توکن یا `trackId` نمی‌شود؛ توکن و `trackId` در `sessionStorage` یا لاگ‌های مرورگر ذخیره نمی‌شوند، `trackId` و پارامترهای کوئری فقط به عنوان پارامتر API ارسال می‌شوند (بدون رندر HTML خام)، و در `AdminDebugLogs` الگوهای `/pay/:token`، `/payment-links/:token` و `trackId` قبل از نمایش یا کپی ماسک (`[MASKED]`) می‌شوند. *(تذکر: تنظیم هدرهای HTTP پاسخ سرور مانند `Referrer-Policy` و `X-Robots-Tag` بر عهده پیکربندی وب‌سرور / Backend است و خارج از دامنه SPA است.)*
- **پرچم‌های ایمنی انتشار:** `VITE_PAYMENT_LINKS=false` و `VITE_ONLINE_PAYMENT=false` به صورت پیش‌فرض در `.env.example` برای استقرار تدریجی و ایمن قبل از آماده شدن Backend.
- **Rate Limiting و Audit Log:** محدودیت نرخ روی `/api/v1/payment-links/*` و ثبت تاریخچه رویدادها در `status_history`.

---

## ۱۳. مدل SMS و اعلان‌های پرداخت

- چک‌باکس اختیاری «ارسال خودکار لینک از طریق پیامک به مشتری» هنگام ایجاد لینک و دکمه «ارسال مجدد پیامک» فقط برای لینک‌های `active`.
- در محیط Mock محلی، پیامک در `db.sms_messages` ثبت و در خروجی سرور لاگ می‌شود.

---

## ۱۴. Mock API، شبیه‌ساز درگاه زیبال و استقلال محیط‌ها

- **`server/devStore.ts` و `server/devApi.ts`:** شبیه‌سازی کامل Endpointها با ذخیره‌سازی پایدار روی `.data/dev-db.json` به همراه صفحه شبیه‌ساز HTML زیبال در `GET /dev-zibal/start/:trackId` (نمایش مبلغ **ریالی `toman * 10`**) و endpoint تست `POST /api/v1/dev/zibal/simulate/:trackId` برای پوشش سناریوهای `success`، `failed`، `cancelled`، `pending` (همراه URL فریبنده `success=1` برای اثبات عدم اعتماد کلاینت به Query String)، `unknown` (Timeout) و `duplicate_success`.
- **استقلال ۳ محیط (Local / Staging / Production):**
  - در Local: `server.ts` بدون `VITE_DEV_API_PROXY` روتر `devApi` را اجرا می‌کند.
  - در Staging: تنظیم `VITE_DEV_API_PROXY` در `.env.local` تمام درخواست‌ها را بدون تغییر کد Frontend به Staging می‌فرستد.
  - در Production: بیلد `npm run build` (`dist/`) **صفر** وابستگی و ارجاع به `devApi`, `devStore`, `dev-zibal` یا `DEV_ADMIN_` دارد.

---

## ۱۵. نتایج تست‌ها و راستی‌آزمایی واقعی

| دسته | مورد تست | وضعیت | توضیحات واقعی |
|---|---|---|---|
| Static | TypeScript (`tsc --noEmit` / `lint_applet`) | **PASS** | بدون خطا پس از آخرین ویرایش |
| Static | Production Build (`vite build` / `compile_applet`) | **PASS** | بیلد موفق؛ `grep` روی `dist/` هیچ کدی از `devApi`/`devStore`/`dev-zibal`/`DEV_ADMIN_` نیافت |
| Automated Unit | تست‌های واحد (`npx tsx --test src/*.test.ts`) | **PASS** | **۴۶ از ۴۶** تست در **۱۶ مجموعه** پاس شد (شامل ۹ تست اختصاصی در `src/payment.test.ts`: روتینگ `/pay/:token`، امنیت XSS/Open Redirect، تمام ۱۱ وضعیت `PublicPaymentUiState`، عدم تبدیل مضاعف تومان/ریال و ماسک‌کردن توکن/`trackId` در `debugLogFormat`) |
| Functional (E2E) | ایجاد لینک با قفل مبلغ (رد دستکاری کلاینت) | **PASS** | روی سرور زنده `localhost:3000` تأیید شد |
| Functional (E2E) | دسترسی مهمان `/pay/:token` بدون لاگین و بدون نشت PII | **PASS** | کد ۲۰۰ با حذف تلفن، آدرس و اطلاعات خصوصی مشتری |
| Functional (E2E) | شبیه‌ساز زیبال با ریال (`toman * 10`) و شکست (`failed`) | **PASS** | وضعیت `failed` و امکان تلاش مجدد تأیید شد |
| Functional (E2E) | حالت `pending` با URL فریبنده `success=1` | **PASS** | Frontend/Status query به سرور اعتماد کرد و وضعیت `pending` ماند |
| Functional (E2E) | حالت `unknown` (Timeout) و بررسی مجدد | **PASS** | وضعیت `unknown` برگردانده و لینک برای بررسی مجدد فعال ماند |
| Functional (E2E) | تغییر مبلغ فاکتور (`409 AMOUNT_CHANGED`) | **PASS** | ویرایش سفارش بلافاصله لینک قبلی را با ۴۰۹ مسدود کرد |
| Functional (E2E) | غیرفعالسازی دستی (`403`) و لغو سفارش (`422`) | **PASS** | هر دو حالت مسدودیت پرداخت تأیید شدند |
| Functional (E2E) | پرداخت موفق لینک، Callback تکراری و جلوگیری از پرداخت مجدد | **PASS** | `paid_amount == total_amount`، حفظ `ref_number` اولیه و خطای ۴۰۹ روی تلاش مجدد |
| Functional (E2E) | زنجیره کامل Online Checkout (OTP ← Quote ← Order Idempotent ← Cancel ← Retry ← Paid) | **PASS** | کل چرخه خرید آنلاین روی سرور زنده تأیید شد |
| Security & Race (E2E) | تداخل پرداخت هم‌زمان ۲ تب (`trackId` اول برنده ← `trackId` دوم `failed` با `gateway_status=-9`) | **PASS** | روی سرور زنده تست شد؛ سفارش تنها یک بار تسویه شد و `trackId` دوم رد شد |
| Security (E2E) | ایزوله‌سازی IDOR بین دو مشتری (`Customer B` روی سفارش `Customer A`) | **PASS** | دسترسی به `payment-status` و `POST /payments` با کد ۴۰۴ مسدود شد |
| Security (E2E) | جلوگیری از Open Redirect (`return_url="https://evil-phishing.example/steal"`) | **PASS** | `return_url` غیرمجاز به Origin ایمن `http://localhost:3000` پاک‌سازی شد |
| Business Logic (E2E) | تسویه آفلاین/نقدی سفارش در ادمین (`completed`) و ابطال لینک فعال | **PASS** | پس از تکمیل سفارش، تلاش پرداخت روی لینک با `409 ALREADY_PAID` رد شد |
| Integration | پایداری `.data/dev-db.json` و سرویس SPA روی `/pay/:token` | **PASS** | درخواست مستقیم `/pay/SomeValidToken` کد ۲۰۰ و بدنه SPA برگرداند |
| Browser UI / RTL | رندر واقعی مرورگر، ریسپانسیو موبایل/دسکتاپ (390px / 1280px) و کنسول بدون خطا | **NOT TESTED** | ابزار Playwright / Chromium در کانتینر اجرا نصب نیست (`NO_PLAYWRIGHT`)؛ نیازمند تست در مرورگر واقعی / Staging |
| External Gateway | اتصال واقعی به درگاه بانکی شاپرک زیبال | **BLOCKED (Sandbox Dev Only)** | مطابق محدودیت محیط توسعه و عدم مجوز تراکنش مالی واقعی |

---

## ۱۶. چک‌لیست استقرار و محدودیت‌های نسخه فعلی

- **محدودیت Mock:** در `.data/dev-db.json` صرفاً برای کارکرد آفلاین دکمه کپی ادمین، `dev_token` نگهداری می‌شود؛ در Backend واقعی فقط `token_hash` (SHA-256) ذخیره شود و توکن خام هرگز در دیتابیس به صورت Plaintext نماند.
- **پرداخت جزئی (Partial):** ساختار داده آماده است اما در این نسخه کل مانده (`remaining_amount`) تسویه می‌شود.

---

## ۱۷. Backend Developer GitHub Tasks

> Required GitHub Label on all issues: **`API / SMS / Payment Report`**

---

### Category 1: Payment Core

#### Issue 1.1: `[Payment Core] Create database migrations, Eloquent models, and enums for Zibal payment entities`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Establish normalized relational storage for payment links, payments, gateway attempts, and idempotency keys without breaking existing Otragh `orders` contracts.
- **Technical Description:** Add migrations for `payment_links`, `payments`, `payment_attempts`, and `idempotency_keys`. Extend `orders.payment_status` to support `unpaid`, `pending`, `processing`, `paid`, `failed`, `cancelled`, `expired`, `refunded`, and `unknown`. Store all currency amounts as integer Tomans (`IRT`). Index `payment_links.token_hash` (unique), `payments.track_id`, `payment_attempts.track_id`, and `(idempotency_keys.scope, idempotency_keys.key)`.
- **Endpoints:** Internal domain foundation (no direct public route).
- **Required Data Model:**
  - `payment_links`: `id`, `order_id`, `token_hash`, `token_preview`, `status`, `invoice_amount_snapshot`, `payable_amount`, `currency`, `note`, `expires_at`, `disabled_at`, `disabled_reason`, `created_by_user_id`, `sms_sent_at`, `sms_count`, `timestamps`.
  - `payments`: `id`, `order_id`, `payment_link_id` (nullable), `gateway`, `status`, `amount`, `currency`, `track_id`, `ref_number`, `card_number`, `message`, `verified_at`, `timestamps`.
  - `payment_attempts`: `id`, `payment_id`, `order_id`, `payment_link_id`, `gateway`, `status`, `amount`, `track_id`, `ref_number`, `card_number`, `gateway_status`, `result_code`, `message`, `raw_response`, `verified_at`, `created_at`.
- **Security:** `token_hash` uses SHA-256 over a CSPRNG token (`>= 24 bytes`); raw token is never persisted in plaintext.
- **Test Scenarios:** Verify forward/rollback migrations, unique hash constraint violation handling, and cascade/restrict delete protections on settled invoices.
- **Acceptance Criteria:** Migrations pass cleanly; existing Otragh `orders` seed/records remain intact with default `unpaid` / `paid` statuses.
- **Dependencies:** None.

#### Issue 1.2: `[Payment Core] Extend Order API Resources and payment balance calculator`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Expose authoritative `payment_status`, `paid_amount`, `remaining_amount`, and `payment_links_count` on existing order endpoints so Admin and Customer UIs stay synchronized.
- **Technical Description:** Implement a domain calculator deriving `paid_amount` from verified `payments`, computing `remaining_amount = max(0, order.total_amount - paid_amount)`, and serializing `paid_amount`, `remaining_amount`, and `payment_links_count` in `AdminOrderResource` and `CustomerOrderResource`. Treat `invoice_editable` as financial-content editability: it becomes false after settlement. Non-financial metadata corrections remain available through a separate reason-required, audited path and must not recalculate invoice totals or mutate Payment ledger rows.
- **Endpoints:** `GET /api/v1/admin/orders`, `GET /api/v1/admin/orders/{id}`, `GET /api/v1/orders`, `GET /api/v1/orders/{id}`.
- **Required Data Model:** `orders`, `payments`, `payment_links`.
- **Security:** Read-only derived fields; customers only see their own orders.
- **Test Scenarios:** Unpaid order shows `remaining_amount = total_amount`; settled order shows `paid_amount = total_amount` and `remaining_amount = 0`.
- **Acceptance Criteria:** Existing Admin and Customer API tests continue to pass with added fields.
- **Dependencies:** Issue 1.1.

---

### Category 2: Zibal Gateway Integration

#### Issue 2.1: `[Zibal Gateway] Implement ZibalGatewayService for request, verify, and inquiry with Toman-to-Rial (x10) boundary`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Integrate Zibal v1 REST API cleanly behind an application service that converts Otragh Toman amounts to Zibal Rial (`* 10`) strictly inside the backend.
- **Technical Description:** Build `App\Services\Payment\ZibalGatewayService` with methods `requestPayment(int $amountToman, string $orderRef, string $callbackUrl, ?string $mobile)`, `verifyPayment(string $trackId, int $expectedAmountToman)`, and `inquiryPayment(string $trackId)`. Configure `ZIBAL_MERCHANT_ID`, timeouts, and structured logging via `config/services.php`.
- **Endpoints:** Calls external `https://gateway.zibal.ir/v1/request`, `/v1/verify`, `/v1/inquiry`.
- **Required Data Model:** `payments`, `payment_attempts`.
- **Security:** Reject verify responses unless `result IN (100, 201)`, `status === 1`, AND `verify.amount === expected_amount_toman * 10`.
- **Test Scenarios:** HTTP client faked tests for success (`result=100`), already verified (`result=201`), amount mismatch tampering, network timeout (`unknown`), and sandbox `merchant="zibal"`.
- **Acceptance Criteria:** Accurate `x10` Toman→Rial conversion verified in unit tests; zero client-supplied amounts reach Zibal.
- **Dependencies:** Issue 1.1.

#### Issue 2.2: `[Zibal Gateway] Implement transactional gateway callback & redirect handler`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Process Zibal redirects securely using server-side verification and database row locking before redirecting browsers back to Otragh SPA.
- **Technical Description:** Create callback route receiving `?trackId=&success=&status=`. Acquire `lockForUpdate()` on both `payment` and `order`. Invoke `verifyPayment()`. On verified settlement, update `payment` (`paid`, `ref_number`, `card_number`, `verified_at`), update `attempt`, mark `order.payment_status = 'paid'` and `order.invoice_editable = false`, append audit entry to `status_history`, mark associated `payment_link.status = 'paid'`, and HTTP 302 redirect back to the stored safe `return_url` with `trackId`.
- **Endpoints:** `GET|POST /api/v1/payments/zibal/callback`
- **Required Data Model:** `orders`, `payments`, `payment_attempts`, `payment_links`.
- **Security:** Never mark orders `paid` from URL params (`?success=1`) alone; duplicate callbacks return idempotently without re-settling; invalid `return_url` falls back to configured SPA origin.
- **Test Scenarios:** Spoofed `?success=1` callback with unverified Zibal state stays `pending`/`failed`; concurrent callback race test leaves exactly one settled payment and unchanged `ref_number`.
- **Acceptance Criteria:** Passes Zibal sandbox round-trip and concurrency stress test cleanly.
- **Dependencies:** Issue 2.1.

---

### Category 3: Payment Link API

#### Issue 3.1: `[Payment Link] Implement unauthenticated public endpoints (GET /{token}, POST /{token}/payments, GET /{token}/status)`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Power Otragh `/pay/:token` public invoice payment page without requiring login, while guaranteeing PII privacy and invoice integrity.
- **Technical Description:** Hash incoming `:token` with SHA-256 and resolve `payment_links`. Compute dynamic `link_status` checking `paid`, `cancelled`/`voided`, `disabled`, `amount_changed` (`order.total_amount !== link.invoice_amount_snapshot`), and `expired`. In `GET /api/v1/payment-links/{token}`, return sanitized item breakdown, business info, amounts, and latest payment summary. In `POST .../payments`, reject invalid link states with standard error codes (`409 AMOUNT_CHANGED`, `410 PAYMENT_LINK_EXPIRED`, `403 PAYMENT_LINK_DISABLED`, `409 ALREADY_PAID`, `422 ORDER_CANCELLED`), otherwise start Zibal session and return `{ payment, next_action, attempt }`. In `GET .../status`, return latest authoritative server status (invoking `inquiry` if pending/unknown).
- **Endpoints:** `GET /api/v1/payment-links/{token}`, `POST /api/v1/payment-links/{token}/payments`, `GET /api/v1/payment-links/{token}/status`.
- **Required Data Model:** `payment_links`, `orders`, `payments`, `payment_attempts`.
- **Security:** Strip ALL customer PII (`customer_phone`, `customer_address`, `customer_name`, `customer_code`, customer notes); enforce IP rate limiting and `Idempotency-Key` on `POST .../payments`; allowlist `return_url` origins.
- **Test Scenarios:** Guest access without cookies succeeds; editing order amount immediately returns `409 AMOUNT_CHANGED`; paid/expired/disabled links block new Zibal sessions.
- **Acceptance Criteria:** Zero PII keys present in public JSON payloads; all error status codes match frontend expectations in `src/api/payments.ts`.
- **Dependencies:** Issues 1.1, 2.1, 2.2.

---

### Category 4: Online Checkout Payment

#### Issue 4.1: `[Online Checkout] Implement customer order payment start, payment-status inquiry, and manual verify endpoints`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Enable end-to-end Zibal online payments and retries inside Otragh's existing customer checkout and account orders view.
- **Technical Description:** Implement `POST /api/v1/orders/{id}/payments` verifying authenticated customer owns the order, order is unpaid and active, and returning `PaymentStartResult`. Build `GET /api/v1/orders/{id}/payment-status` returning `OrderPaymentStatusResponse` (`payment_status`, `paid_amount`, `remaining_amount`, `can_retry_payment`, `latest_payment`, `attempts`). Build `POST /api/v1/orders/{id}/payments/verify` running idempotent verify/inquiry if an attempt is `pending` or `unknown`.
- **Endpoints:** `POST /api/v1/orders/{id}/payments`, `GET /api/v1/orders/{id}/payment-status`, `POST /api/v1/orders/{id}/payments/verify`.
- **Required Data Model:** `orders`, `payments`, `payment_attempts`.
- **Security:** Strict customer ownership authorization (`403`/`404` on other users' orders); `Idempotency-Key` deduplication; lock prevents double payment once `paid`.
- **Test Scenarios:** Customer cannot pay someone else's order; failed/cancelled attempt sets `can_retry_payment: true` and supports creating a second attempt that succeeds.
- **Acceptance Criteria:** Seamless compatibility with `PublicView.tsx` checkout and retry flows.
- **Dependencies:** Issues 1.1, 2.1, 2.2.

---

### Category 5: Admin Payment Management

#### Issue 5.1: `[Admin Payments] Implement admin payment link management endpoints and optional SMS dispatch`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Allow operators in `AdminDashboard` to create, list, inspect attempts, resend SMS, and disable invoice payment links.
- **Technical Description:** Implement `GET /api/v1/admin/orders/{orderId}/payment-links`, `POST /api/v1/admin/orders/{orderId}/payment-links`, `POST /api/v1/admin/payment-links/{linkId}/resend`, and `POST /api/v1/admin/payment-links/{linkId}/disable`. Lock `payable_amount` strictly to `order.remaining_amount` (ignore client amounts). Support optional `send_sms` queuing SMS via existing Otragh SMS gateway with `sms_count`/`sms_sent_at` tracking.
- **Endpoints:** `GET /api/v1/admin/orders/{orderId}/payment-links`, `POST /api/v1/admin/orders/{orderId}/payment-links`, `POST /api/v1/admin/payment-links/{linkId}/resend`, `POST /api/v1/admin/payment-links/{linkId}/disable`.
- **Required Data Model:** `payment_links`, `orders`, `payment_attempts`, existing `sms_messages`.
- **Security:** Admin role middleware required; block link creation for `paid`/`cancelled`/`voided`/zero-balance orders; block SMS resend if link is not `active`; record audit logs.
- **Test Scenarios:** Attempted amount tampering in request body is ignored; disabled link cannot be resent (`422`); creating link with `send_sms=true` enqueues SMS job cleanly.
- **Acceptance Criteria:** Full parity with `AdminPaymentLinkModal.tsx` contract in `src/api/payments.ts`.
- **Dependencies:** Issues 1.1, 1.2.

---

### Category 6: Security and Reliability

#### Issue 6.1: `[Security & Reliability] Enforce Idempotency-Key middleware, rate limiting, open-redirect protection, and pending reconciliation scheduler`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Harden payment flows against brute force, replay attacks, race conditions, and orphaned pending gateway transactions.
- **Technical Description:** Implement reusable `Idempotency-Key` middleware caching 2xx/4xx JSON responses per scope/key for 24h. Configure Laravel rate limiters (`throttle:payment-link-public` at e.g. 30 req/min/IP). Enforce strict origin allowlist on `return_url`. Schedule a Laravel console command every 5 minutes querying `ZibalGatewayService::inquiryPayment()` for stale `pending`/`unknown` attempts older than 2 minutes.
- **Endpoints:** Applied across `/api/v1/payment-links/*`, `/api/v1/orders/*/payments*`, and `/api/v1/admin/orders/*/payment-links`.
- **Required Data Model:** `idempotency_keys`, `payments`, `payment_attempts`, `orders`.
- **Security:** Cryptographic constant-time checks, CORS/CSRF preservation, open-redirect blocklist, zero secret leakage in error messages.
- **Test Scenarios:** Identical `Idempotency-Key` retried 3 times produces 1 Zibal request; off-origin `return_url="https://evil.test"` is rejected/sanitized; reconciliation settles orphaned successful Zibal session.
- **Acceptance Criteria:** Passes OWASP payment checklist and automated security regression tests.
- **Dependencies:** Issues 2.2, 3.1, 4.1, 5.1.

---

### Category 7: Testing and Staging

#### Issue 7.1: `[Testing & Staging] Build automated backend integration suite and validate Zibal sandbox end-to-end on Staging`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Guarantee zero regressions and verified staging readiness before production launch.
- **Technical Description:** Write comprehensive PHPUnit/Pest Feature tests covering: admin link creation & amount-lock, PII exclusion on public link responses, all 11 `PublicPaymentUiState` payment/link states plus page load-error handling, spoofed callback rejection, Toman->Rial `x10` Zibal payload assertions, duplicate callback idempotency, checkout retry flow, and rate limit enforcement. Execute full Staging QA checklist with `merchant="zibal"` against the Otragh frontend build.
- **Endpoints:** All endpoints in Sections 10.1–10.2.
- **Required Data Model:** Complete staging database schema.
- **Security:** Verify audit trails, HTTPS enforcement, and zero secret exposure in staging logs.
- **Test Scenarios:** Run automated CI feature suite + manual QA pass with Zibal sandbox test cards for Payment Link and Online Checkout.
- **Acceptance Criteria:** 100% of automated tests pass in CI; Staging sign-off completed with no critical/high findings.
- **Dependencies:** Issues 1.1 through 6.1.

---

## ۱۸. تحلیل شکاف جامع (Comprehensive Gap Analysis)

این بخش نتیجه ممیزی محصولی، فنی، مالی، امنیتی و عملیاتی روی پیاده‌سازی فعلی Otragh در برابر نیازمندی‌های واقعی یک کسب‌وکار سفارش‌محور است. هیچ تغییری در معماری یا Design System ایجاد نشده و تمام موارد بر پایه کد و تست‌های واقعی دسته‌بندی شده‌اند.

### ۱۸.۱. قابلیت‌های تکمیل‌شده و شواهد واقعی

| حوزه | وضعیت | شواهد عینی در کد و تست |
|---|---|---|
| **چرخه عمر لینک پرداخت ادمین** | تکمیل‌شده (Frontend + Mock) | `src/components/AdminPaymentLinkModal.tsx` (ایجاد، کپی، اشتراک‌گذاری، ارسال مجدد پیامک، غیرفعالسازی با تایید دو مرحله‌ای Inline بدون `confirm()` مرورگر، لیست تلاش‌ها) + کنترل قفل مبلغ روی سرور `server/devApi.ts` |
| **صفحه عمومی فاکتور `/pay/:token`** | تکمیل‌شده (Frontend + Mock) | `src/components/PublicPaymentPage.tsx` و `src/router.ts` (حفظ حروف کوچک/بزرگ توکن، جلوگیری از تزریق/XSS توکن، حذف کامل PII مشتری، نمایش ۱۱ وضعیت بایند شده از وضعیت‌های لینک/پرداخت + خطای بارگذاری، دکمه بررسی مجدد وضعیت، عدم اعتماد به `success=1` در Query String) |
| **Online Checkout و پروفایل مشتری** | تکمیل‌شده (Frontend + Mock) | `src/components/PublicView.tsx` (تضمین `Idempotency-Key` برای ساخت سفارش و شروع پرداخت، پاک‌سازی سبد پس از ثبت، بررسی بازگشت از درگاه روی `/orders?invoice=...`, نمایش `PaymentStatusBadge` در جزئیات فاکتور، امکان بررسی مجدد و تلاش مجدد در وضعیت‌های `pending` / `processing` / `failed` / `cancelled` / `unknown`) |
| **صحت تبدیل واحد پول** | تکمیل‌شده | `API_MONEY_UNIT = 'toman'` در `src/utils/currency.ts`، عدم تبدیل مضاعف در کل Frontend، تبدیل `toman * 10` در شبیه‌ساز `server/devApi.ts`، پاس‌شدن در تست واحد `src/payment.test.ts` |
| **ایمنی هم‌زمانی، IDOR، Open Redirect و تسویه آفلاین (Mock)** | تکمیل‌شده (Mock + Verified) | در `server/devApi.ts` (`applyDevZibalOutcome`): تداخل دو `trackId` روی یک سفارش `paid`، `trackId` دوم را `failed` (`gateway_status=-9`) کرده و در `status_history` با `collision: true` ثبت می‌کند؛ ایزوله‌سازی IDOR مشتری (کد ۴۰۴)؛ پاک‌سازی `return_url` نامعتبر؛ ابطال لینک با تکمیل آفلاین سفارش در ادمین |
| **ایزوله‌سازی بیلد Production** | تکمیل‌شده | بررسی `dist/` پس از `vite build`: صفر ارجاع به `devApi`, `devStore`, `dev-zibal`, `DEV_ADMIN_` |

---

### ۱۸.۲. قابلیت‌های ناقص (Partially Implemented)

1. **پرداخت چندمرحله‌ای / جزئی (Partial & Mixed-Method Payments):**
   - فیلدهای `paid_amount` و `remaining_amount` در `Order`، `AdminOrderPaymentLinksResponse`، `PublicPaymentLinkView` و `OrderPaymentStatusResponse` تعریف شده‌اند، اما در عمل ساخت لینک و Checkout فعلی کل `remaining_amount` را در یک تراکنش مطالبه می‌کنند و UI ثبت پرداخت قسطی/بخشی (مثلاً بخشی نقدی/کارتخوان + باقی‌مانده لینک آنلاین) پیاده‌سازی نشده است.
2. **فیلتر و جستجوی پیشرفته وضعیت پرداخت در تاریخچه سفارش‌های ادمین:**
   - ستون و `PaymentStatusBadge` در جدول تاریخچه `AdminDashboard.tsx` نمایش داده می‌شود و فیلتر روش پرداخت (`pos`, `cash`, `online`, `card_to_card`) و وضعیت سفارش (`pending`, `completed`, `cancelled`) وجود دارد، اما فیلتر مستقیم بر اساس `payment_status` (مثلاً فیلتر «سفارش‌های تسویه‌نشده / نامشخص») هنوز اضافه نشده است.
3. **نگهداری موقت توکن خام برای دمو آفلاین (`dev_token`):**
   - در `server/devStore.ts` برای این‌که ادمین بتواند بعد از رفرش صفحه همچنان لینک را در محیط دمو کپی کند، `dev_token` کنار `token_hash` ذخیره شده است. این مورد صرفاً برای Mock محلی است و در Backend واقعی مطلقاً نباید وجود داشته باشد.
4. **مدیریت تراکنش‌های `unknown` در پنل ادمین:**
   - مشتری و صفحه عمومی `/pay/:token` قابلیت بررسی وضعیت (`verify`/`status`) را دارند، اما در پنل ادمین صفحه یا جدول اختصاصی برای مشاهده و مغایرت‌گیری دستی همه تراکنش‌های معلق/نامشخص (`pending`/`unknown`) وجود ندارد (فقط در سطح هر سفارش قابل مشاهده است).

---

### ۱۸.۳. قابلیت‌های جاافتاده (Missing)

1. **استرداد وجه کامل/جزئی و Gateway Reverse (Refund Workflow):**
   - وضعیت `refunded` در تایپ‌های `PaymentStatus` و `PaymentStatusBadge` پیش‌بینی شده، اما فرم/Modal ثبت استرداد در ادمین، Endpoint استرداد Backend و ثبت رکورد منفی/عودت مالی وجود ندارد.
2. **صفحه/گزارش اختصاصی تراکنش‌های درگاه و مغایرت‌گیری (Payment Ledger & Reconciliation View):**
   - نمایش فهرست تجمیعی تمام `payment_attempts` به تفکیک `trackId`، `ref_number`، شماره کارت ماسک‌شده، کارمزد و اختلاف مبلغ در ادمین پیاده‌سازی نشده است (گزارش مالی فعلی ادمین جمع فروش سفارش‌های تسویه‌شده را نشان می‌دهد).
3. **خروجی مالی CSV / Excel برای حسابداری:**
   - دکمه خروجی تراکنش‌های درگاه زیبال و تسویه‌های آنلاین برای حسابدار وجود ندارد.
4. **تفکیک سطح دسترسی مالی (Granular RBAC):**
   - سیستم فعلی یک نقش `admin` دارد؛ تفکیک مجوزهای حساس مثل صدور استرداد، ابطال لینک یا مشاهده گزارش تسویه بین صندوقدار و مدیر مالی وجود ندارد.

---

### ۱۸.۴. موارد وابسته به Backend واقعی (Backend-Dependent)

موارد زیر در Frontend و شبیه‌ساز آماده شده‌اند اما اعتبار نهایی آن‌ها فقط با پیاده‌سازی Laravel Backend و اتصال به درگاه واقعی محقق می‌شود:
- فراخوانی واقعی `POST https://gateway.zibal.ir/v1/request`, `/v1/verify` و `/v1/inquiry` همراه با کنترل دقیق `result IN (100, 201)`, `status === 1` و `verify.amount === expected_amount * 10`.
- حذف کامل `dev_token` و ذخیره صرفاً `SHA-256(token)` + `token_preview` در دیتابیس (نمایش لینک خام فقط در لحظه ساخت به ادمین).
- قفل تراکنشی دیتابیس (`DB::transaction` + `lockForUpdate()`) روی `orders` و `payments` زیر ترافیک هم‌زمان واقعی.
- Cron Job زمان‌بندی‌شده (هر ۵ دقیقه) برای استعلام خودکار تراکنش‌های `pending` / `unknown` از زیبال با `/v1/inquiry`.
- Rate Limiting مبتنی بر IP و کلید یکتا روی `/api/v1/payment-links/*`.
- ارسال واقعی پیامک از طریق سرویس پیامکی Otragh همراه با صف (Queue) و Retry.
- Enforce کردن `HTTPS`، هدرهای امنیتی و سازگاری کامل با Sanctum/CSRF روی دامنه Staging و Production.

---

### ۱۸.۵. تصمیم‌های محصولی موردنیاز (بدون حدس‌زدن)

موارد زیر نیازمند تصمیم صریح مالک محصول / کسب‌وکار پیش از پیاده‌سازی نهایی در Backend/Admin هستند:

1. **سیاست پرداخت جزئی (Partial Payment) و شروع آماده‌سازی سفارش:**
   - آیا مشتری می‌تواند بخشی از فاکتور را آنلاین و مابقی را در محل/کارتخوان بپردازد؟ حداقل درصد پیش‌پرداخت چقدر است و آیا آشپزخانه/کارگاه بلافاصله پس از پیش‌پرداخت کار را شروع می‌کند یا پس از تسویه کامل؟
2. **رفتار هنگام Callback دیرهنگام پس از لغو سفارش یا اتمام موجودی:**
   - اگر پرداخت مشتری در بانک با تأخیر موفق شود (یا Cron `inquiry` آن را تایید کند) اما سفارش قبلاً به علت تأخیر لغو شده باشد، سیستم باید خودکار `Reverse` بزند، مبلغ را به کیف پول/اعتبار مشتری بگذارد یا در صف عودت دستی حسابداری قرار دهد؟
3. **رفتار تداخل پرداخت هم‌زمان (Collision Recovery):**
   - در Mock فعلی، تراکنش دومِ هم‌زمان مسدود و با `gateway_status = -9` ثبت می‌شود؛ در Production اگر هر دو در سطح شاپرک کسر وجه شده باشند، آیا Backend باید بلافاصله Reverse خودکار صدا بزند یا تیکت مغایرت باز کند؟
4. **مدیریت چند لینک فعال برای یک سفارش:**
   - هنگام ساخت لینک پرداخت دوم برای یک سفارش، آیا لینک اول باید خودکار `disabled` شود یا هر دو لینک تا زمان تسویه اولین تراکنش فعال بمانند؟
5. **سیاست و بازه زمانی استرداد (Refund / Reverse Policy):**
   - آیا بازگشت وجه فقط از طریق پنل/API زیبال (در بازه مجاز Reverse) انجام شود یا برای سفارش‌های تسویه‌شده روزهای قبل، ثبت دستی «عودت کارت‌به‌کارت توسط حسابداری» هم مجاز است؟ آیا استرداد کامل باعث بازگشت خودکار موجودی انبار می‌شود؟
6. **کارمزد درگاه زیبال:**
   - کارمزد تراکنش زیبال بر عهده فروشگاه (`merchant`) است یا مشتری؟ و آیا خالص دریافتی پس از کسر کارمزد در گزارش مالی ادمین ثبت شود؟

---

### ۱۸.۶. شکاف‌ها و ملاحظات امنیتی و قابلیت اطمینان

| ریسک | وضعیت فعلی در Frontend / Mock | الزام قطعی در Backend واقعی |
|---|---|---|
| **دورزدن Verification با پارامتر URL (`?success=1`)** | Front هرگز به URL اعتماد نمی‌کند و وضعیت را از API می‌خواند | `GET/POST /api/v1/payments/zibal/callback` باید فقط نتیجه `/v1/verify` را ملاک قرار دهد |
| **نشت PII در صفحه `/pay/:token`** | Endpoint عمومی فیلدهای تلفن، آدرس و نام را حذف کرده است | تست خودکار CI روی Serializer عمومی که صفر کلید PII را تضمین کند |
| **دستکاری مبلغ سمت کلاینت (Price Tampering)** | سرور مبلغ را مستقیماً از `order.remaining_amount` قفل می‌کند | مقایسه اجباری `verify.amount === payment.amount * 10` در پاسخ زیبال |
| **حملات Brute-force روی `/pay/:token`** | توکن با حروف حساس و اعتبارسنجی کاراکتری پارس می‌شود | توکن `>= 24 bytes` CSPRNG + Rate Limit سخت‌گیرانه (مثلاً ۳۰ درخواست/دقیقه بر IP) |
| **Open Redirect روی `return_url`** | `server/devApi.ts` دامنه‌های غیرمجاز را رد/پاک‌سازی می‌کند | Allowlist قطعی Originهای مجاز در Config سرور پیش از ذخیره و Redirect |
| **IDOR در سفارش‌های مشتریان** | دسترسی کاربر غیرمالک به پرداخت/وضعیت با ۴۰۴ مسدود می‌شود | Middleware/Policy چک مالکیت `order.customer_id === auth.id` در تمام مسیرها |
| **پرداخت مضاعف در ۲ تب هم‌زمان** | در `devApi.ts` تراکنش دوم مسدود و با `-9` لاگ می‌شود | تراکنش DB با `SELECT ... FOR UPDATE` + یکتایی روی تسویه موفق سفارش |
| **تراکنش‌های معلق (`pending`/`unknown`)** | دکمه بررسی مجدد در UI مشتری و `/pay/:token` فعال است | Cron Job پنج‌دقیقه‌ای `/v1/inquiry` + Alert روی تراکنش‌های با تأخیر بیش از ۱۵ دقیقه |

---

### ۱۸.۷. تست‌های انجام‌نشده (NOT TESTED / BLOCKED)

موارد زیر در محیط فعلی قابل اجرا نبودند و **نباید** به عنوان PASS در نظر گرفته شوند:

1. **تست E2E مرورگر واقعی (Headless Chromium / Playwright) — `NOT TESTED`:**
   - در کانتینر اجرا مرورگر یا Playwright نصب نیست (`NO_PLAYWRIGHT`).
   - موارد نیازمند بررسی روی مرورگر واقعی در Staging: چیدمان RTL و تراز بودن متون/جدول‌ها در عرض `390px` (موبایل) و `1280px` (دسکتاپ)، عملکرد کلیپ‌بورد (`navigator.clipboard`) و `Web Share` روی موبایل واقعی، اسکرول مودال‌ها و چک بدون خطای واقعی `Browser Console`.
2. **تست واقعی کارتی در Sandbox / درگاه زیبال — `BLOCKED`:**
   - اتصال واقعی به `gateway.zibal.ir` و صفحه شاپرک با `merchant="zibal"` فقط پس از استقرار Backend روی Staging قابل تست است.
3. **تست فشار و هم‌زمانی دیتابیس واقعی (Load / DB Deadlock Test) — `NOT TESTED`:**
   - تست هم‌زمانی فعلی روی استور فایل‌محور Node انجام شده؛ قفل `lockForUpdate()` در MySQL/PostgreSQL واقعی باید با ابزارهایی مثل PHPUnit/k6 روی سرور آزمایش شود.

---

### ۱۸.۸. اولویت اصلاحات (Roadmap Prioritization)

- **P0 — بحرانی پیش از تولید (Critical Security & Gateway Core):** پیاده‌سازی Issues `1.1`, `1.2`, `2.1`, `2.2`, `3.1`, `4.1`, `5.1`, `6.1` شامل `/v1/verify` واقعی، حذف `dev_token` و هش SHA-256، قفل هم‌زمانی DB، Rate Limiting و `Idempotency-Key`.
- **P1 — عملیات پایدار و پشتیبانی روزمره (Operational Reliability):** پیاده‌سازی Cron Job مغایرت‌گیری (`unknown`/`pending` Reconciliation)، رفع خطاهای بازگشت دیرهنگام و افزودن فیلتر وضعیت پرداخت در پنل ادمین.
- **P2 — مالی و استرداد (Finance & Refunds):** تصمیم‌گیری محصولی و سپس پیاده‌سازی جریان استرداد وجه (Refund/Reverse)، گزارش تراکنش‌های زیبال و خروجی CSV/Excel حسابداری.
- **P3 — حکمرانی و دسترسی (Governance & RBAC):** تفکیک نقش‌های صندوقدار / مدیر مالی و ثبت Audit Log کامل گزارش تسویه و کارمزدها.

---

### ۱۸.۹. تسک‌های تکمیلی Backend برای پوشش Gapها

> All supplementary issues below belong to the GitHub Label: **`API / SMS / Payment Report`**

#### Issue 8.1: `[Payment Reconciliation] Build automated pending/unknown Zibal inquiry scheduler & late-callback handler`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Automatically resolve orphaned `pending`/`unknown` payment attempts and safely handle delayed Zibal confirmations on cancelled or already-settled orders.
- **Technical Description:** Create a scheduled Laravel Artisan command (`payments:reconcile-pending`, running every 5 minutes) scanning `payment_attempts` in `pending`/`unknown` status older than 2 minutes and older than no more than 24 hours. Query `ZibalGatewayService::inquiryPayment($trackId)`. If Zibal confirms paid and `order` is active & unpaid, run atomic settlement identical to callback. If `order` is already `paid` or `cancelled`, record a `reconciliation_exception` entry (`late_settlement` or `collision`) and notify finance admins (or trigger reverse per approved policy).
- **Endpoints / Jobs:** Console Command `payments:reconcile-pending` + optional Admin trigger `POST /api/v1/admin/payments/{attemptId}/reconcile`.
- **Required Data Model:** Add `reconciliation_status` / `exception_reason` metadata on `payment_attempts` or dedicated `payment_reconciliations` table.
- **Security:** Idempotent execution protected by cache mutex (`WithoutOverlapping`) and row locks.
- **Test Scenarios:** Delayed inquiry succeeds on active order; delayed inquiry on cancelled order flags conflict without illegally flipping order to `paid`; duplicate cron runs produce zero double settlements.
- **Acceptance Criteria:** Zero `pending`/`unknown` attempts remain stale beyond the reconciliation SLA window.
- **Dependencies:** Issues 2.1, 2.2.

#### Issue 8.2: `[Payment Finance] Implement full and partial Refund / Gateway Reverse API & ledger entries`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Support full and partial invoice refunds cleanly after business policy sign-off without mutating historical settled payment records.
- **Technical Description:** Add `refunds` table (`id`, `order_id`, `payment_id`, `amount`, `method` [`zibal_reverse`/`manual_bank`], `reason`, `status`, `reference_code`, `created_by_user_id`, `processed_at`). Expose `POST /api/v1/admin/orders/{orderId}/refunds` validating `amount <= order.paid_amount - total_refunded`. When `total_refunded === order.paid_amount`, transition `order.payment_status` to `'refunded'`; otherwise preserve `paid_amount` breakdown and audit trail. Optionally send customer SMS notification per approved policy.
- **Endpoints:** `POST /api/v1/admin/orders/{orderId}/refunds`, `GET /api/v1/admin/orders/{orderId}/refunds`.
- **Required Data Model:** `refunds`, `orders`, `payments`, `status_history`.
- **Security:** Elevated admin/finance role permission required; strict check against refunding more than net captured amount.
- **Test Scenarios:** Full refund updates `payment_status` to `refunded`; attempting over-refund returns `422`; two concurrent refund requests cannot overdraw `paid_amount`.
- **Acceptance Criteria:** Complete financial auditability of reversals without deleting original `payments` rows.
- **Dependencies:** Issues 1.1, 1.2 + Product Policy Sign-off (#5 in Section 18.5).

#### Issue 8.3: `[Payment Reporting] Add Admin gateway transactions ledger, payment_status filters, and CSV export API`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Give finance/operations staff full visibility into all Zibal transactions, `unknown`/failed attempts, and accounting exports without altering Otragh's core order schema.
- **Technical Description:** Add `payment_status` query parameter to `GET /api/v1/admin/orders`. Create `GET /api/v1/admin/payments/attempts` supporting filters by date range, `status` (`paid`, `pending`, `failed`, `unknown`, `cancelled`), `order_number`, `track_id`, and `ref_number`. Create `GET /api/v1/admin/payments/export` streaming UTF-8 BOM CSV with columns: Order #, Date, Gateway, Payment Link ID, Amount (IRT), Zibal Wage (when provided), TrackId, RefNumber, Masked Card, Status.
- **Endpoints:** `GET /api/v1/admin/orders?payment_status=...`, `GET /api/v1/admin/payments/attempts`, `GET /api/v1/admin/payments/export`.
- **Required Data Model:** Read indexes on `payment_attempts(status, created_at)` and `orders(payment_status)`.
- **Security:** Admin role middleware; CSV cell formula-injection sanitization (`=`, `+`, `-`, `@` prefix escaping).
- **Test Scenarios:** Filter returns only matching `unknown` attempts; CSV export escapes injected spreadsheet formulas and handles Persian headers cleanly.
- **Acceptance Criteria:** Finance team can reconcile daily Shaparak settlement statements against exported Otragh logs in under 1 minute.
- **Dependencies:** Issues 1.1, 1.2, 2.2.

#### Issue 8.4: `[Security Hardening] Remove all dev plaintext token patterns, verify IP rate limiting, and audit public PII zero-leakage`
- **GitHub Label:** `API / SMS / Payment Report`
- **Objective:** Enforce production security gates prior to public Zibal merchant activation.
- **Technical Description:** Confirm `payment_links` database schema has NO `dev_token` / plaintext token column; implement Laravel rate limiters (`60/min` on `GET /api/v1/payment-links/{token}`, `10/min` on `POST .../payments`, `30/min` on customer `POST /orders/{id}/payments`); add automated API contract test verifying guest `/api/v1/payment-links/{token}` never exposes customer phone/address/name/email/notes; enforce HTTPS redirect middleware in Staging/Production.
- **Endpoints:** Security middleware across all payment routes.
- **Required Data Model:** `payment_links` (strictly `token_hash` + `token_preview`).
- **Security:** Constant-time token lookup, strict CORS/origin allowlist on `return_url`, structured logging redacting tokens and sensitive headers.
- **Test Scenarios:** Rate limit returns `429 Too Many Requests` after threshold; JSON schema snapshot test passes with zero PII keys; off-origin `return_url` rejected cleanly.
- **Acceptance Criteria:** Passes pre-production security review checklist cleanly.
- **Dependencies:** Issues 3.1, 4.1, 5.1, 6.1.

---

### ۱۸.۱۰. معیارهای قطعی آمادگی Production (Production Readiness Gate)

انتشار در محیط واقعی **فقط** زمانی مجاز است که تمام موارد زیر هم‌زمان **PASS** شوند:
1. استقرار و پاس‌شدن ۱۰۰٪ تست‌های Backend واقعی (Issues 1.1 تا 8.4) روی محیط Staging بدون استفاده از `devApi`/`dev_token`.
2. پاس‌شدن تست کامل با کارت آزمایشی درگاه زیبال (`merchant="zibal"`) روی هر دو مسیر Payment Link و Online Checkout (موفق، ناموفق، انصراف، مبلغ تغییریافته، Callback تکراری، دو تب هم‌زمان).
3. تکمیل تست‌های مرورگر واقعی (Playwright / دستی روی موبایل `390px` و دسکتاپ `1280px` با زبان فارسی و RTL) بدون هیچ خطای Console/Runtime.
4. تایید کتبی تصمیم‌های محصولی بخش ۱۸.۵ (به‌ویژه سیاست استرداد و تداخل هم‌زمان) توسط مالک محصول.
5. فعال‌بودن HTTPS اجباری، Rate Limiting، Cron مغایرت‌گیری ۵ دقیقه‌ای و پشتیبان‌گیری دیتابیس پیش از سویچ `ZIBAL_MERCHANT_ID` واقعی.


## Customer-facing invoice and account consistency — 2026-11-30

The authoritative payment truth remains the verified Payment ledger and the existing PaymentService/provider boundary.

- A gateway return/redirect/query parameter is not proof of settlement.
- Only a successful server-side Verify for the exact expected amount may settle a payment.
- Payment provider HTTP calls remain outside the outer database-only atomic transaction; database settlement and related ledger/order updates occur in short, locked transactions.
- Customer invoice list/detail, payment-link status, customer payment history, account financial summary and admin reports must derive from consistent authoritative server data.
- A paid invoice must not expose an actionable payment link or retry action. Retry is permitted only when backend state explicitly allows it.
- Pending/unknown, failed, cancelled, expired, review_required and paid must remain distinct.
- Customer order value, captured/settled amount, outstanding balance and refunds must not be conflated. Audit current Customer.total_orders / total_spent update timing before changing semantics.
- Callback/reconciliation/retry paths must update customer aggregates and reports exactly once.
- Customer sessions must use server-managed revocable cookies/sessions; do not persist auth secrets in browser Web Storage.

Implementation tracking: Issue #83. See `docs/CUSTOMER_ACCOUNT_PAYMENT_LIFECYCLE.md` and the frontend/backend/QC companion documents. This specification is not evidence of implementation or Staging PASS.


## POS manual tender settlement — 2026-11-30

Cash and physical POS card-reader are manual tender methods, not online gateway payments. For a POS order, successful operator submission attests that cash was received or the external terminal transaction was approved before selecting the method. Backend creates one Payment ledger row inside the same POS database transaction: provider cash or pos; status paid; exact order total in IRT; request_state manual_settled; paid_at server timestamp.

A payment.pos_tender_settled audit event records the acting admin and order/method/amount. Idempotency replay must not create another Payment row.

Card-to-card is excluded: submission stays pending review and only separate authorized approval creates the manual settlement. Online/Zibal is excluded: only exact-amount server-side Verify settles. Provider HTTP stays outside outer database-only atomic transactions.

Historical cash/POS orders without a Payment ledger row must not be auto-backfilled or marked paid based solely on method; reconcile historical data under a separately approved, auditable plan.

## Customer financial summary — ledger and legacy data rules (2026-11-30)

The customer account financial summary is derived from invoice rows and the Payment ledger, not from the legacy `customers.total_spent` counter.

- `order_value` sums non-cancelled/non-voided invoice totals.
- `paid_amount` counts only Payment rows in `paid` state; online settlement remains exact-amount server-side Verify and card-to-card remains authorized admin approval.
- `outstanding_amount` excludes historical POS cash/card-reader invoices that have no Payment ledger row. Those are reported separately as `legacy_pos_unreconciled_amount`; their tender method alone does not prove payment.
- Customer invoice summaries expose `payment_status`, `paid_amount`, `remaining_amount` and `payment_reconciliation_required`. Legacy POS rows without ledger evidence use `unknown` and a null remaining amount.
- No historical Payment rows are fabricated and no `total_spent` backfill is performed. A separate auditable reconciliation plan is required before changing legacy records.



## Card-to-Card invoices and manual payment-link dispatch — 2026-11-30

The operator workflow remains manual and unchanged: after an invoice is registered, an operator may use the existing **Create payment link** action and optionally select **Send SMS**. Link creation and SMS dispatch are not automatic.

- An unpaid invoice whose configured payment method is `online` or `card_to_card` may receive a payment link, provided the invoice is active, its amount is positive and unchanged, and no paid payment or active conflicting payment attempt exists.
- For an `online` invoice, the public link retains the existing Zibal checkout and optional Card-to-Card submission paths.
- For a `card_to_card` invoice, the public link exposes the Card-to-Card receipt-submission path only. It must not expose or start Zibal checkout.
- A Card-to-Card receipt remains `pending_review` and does not settle the invoice until an authorized operator approves it. Approval creates the paid ledger row and closes the link.
- Payment-link SMS remains operator-triggered, uses the configured SMS.ir Verify template, and retains expiry, amount snapshot, paid-state, idempotency, rate-limit and maximum-send protections.
- Invoice-detail SMS is also operator-triggered and is informational; it may be sent for any active invoice regardless of payment method. Cancelled and voided invoices remain ineligible.
- Changing an invoice to a payment method outside Online/Card-to-Card cancels an active payment link. Paid, expired, amount-changed, cancelled or voided invoices cannot be used to submit a new payment.

No automatic SMS, automatic link creation, automatic Card-to-Card approval, historical ledger backfill, or Production operation is introduced by this change.

## Customer payment-status endpoint and safe retry contract — 2026-11-30

- `GET /api/v1/orders/{order}/payment-status` is an authenticated, ownership-scoped read of the order's Payment ledger. It does not trust callback query parameters and does not mark a payment as paid.
- The response includes `payment_status`, `paid_amount`, `remaining_amount`, `latest_payment`, safe attempt history and `can_retry_payment`.
- `can_retry_payment` is true only for an active Online invoice with no verified paid row, no active payment reservation, and no review-required/unknown payment state. Card-to-Card, cancelled and voided invoices are never eligible for the customer Zibal retry action.
- Customer invoice list and detail resources expose the same server-calculated retry eligibility. A missing/false flag must not be interpreted as permission to retry.
- An active or ambiguous provider reservation is status-check-only. Do not start a second payment; preserve the existing reservation/reconciliation workflow.
- This endpoint is a ledger snapshot only. Provider Inquiry/Verify remains within the existing PaymentService callback/reconciliation paths; do not treat a browser redirect or `trackId` as settlement proof.

---


## Snappfood order classification and payment — owner decision 2026-12-02

This owner decision supersedes the historical Snappfood POS card-to-card settlement paragraph that previously followed the public Card-to-Card invoice-link policy.

- Admin uses the existing Snappfood order flag/checkbox to identify the order source; it is an order-time snapshot and cannot be changed after POS order creation.
- The order payment method is `online`, and the payment provider is `Snappfood`.
- The customer pays Snappfood at order time. Once the Snappfood order/payment is recorded as paid, the invoice is Paid immediately; it must not wait for the platform's later merchant payout.
- Snappfood's periodic payout to the business bank account is platform-to-merchant settlement, not a second customer-payment event and not a per-invoice Admin reconciliation action.
- Do not use the POS `card_to_card` manual-review flow, the separate Admin confirmation endpoint, or a Reconcile PaymentAttempt for Snappfood orders.
- The public customer Card-to-Card invoice-link flow remains separate: customer receipt submission stays `pending_review` until an authorized operator approves it.

Implementation status (2026-12-02): the owner subsequently requested that this contract be implemented before release. The focused correction is being developed on branch `fix/snappfood-online-provider-payment`; the current Develop/Staging package still contains the legacy POS `card_to_card` mapping until the change is merged and a new exact-SHA Staging package is approved. Do not report this contract as implemented on Staging or mark its QC PASS yet.

No database migration, historical backfill, real payment, or Production operation is included. Historical rows are not rewritten. Production remains FROZEN / NO TOUCH.


---

## قرارداد پرداخت POS اسنپ‌فود — تصمیم مالک 2026-12-02 / وضعیت پیاده‌سازی 2026-12-03

این بخش برای جریان POS اسنپ‌فود بر متن‌ها و فرض‌های قدیمی‌تر این سند مقدم است:

- سفارش با نشانگر منبع `is_snappfood` مشخص می‌شود؛ مقدار اولیه در زمان ایجاد POS order ثبت می‌شود، اما اپراتور مجاز می‌تواند آن را به‌صورت دستی با دلیل اجباری و Audit اصلاح کند. اصلاح منبع به‌تنهایی payment_method یا Payment ledger را تغییر نمی‌دهد.
- روش پرداخت سفارش `payment_method=online` است.
- Payment provider برابر `Snappfood` ثبت می‌شود.
- مشتری مبلغ سفارش را هنگام ثبت در پلتفرم اسنپ‌فود پرداخت کرده است؛ بنابراین Payment ledger باید همان لحظه Paid باشد.
- واریز دوره‌ای Snappfood به پذیرنده، settlement بین پلتفرم و کسب‌وکار است و نباید برای هر فاکتور به‌عنوان پرداخت دوم، تأیید دستی یا reconciliation ثبت شود.
- هیچ backfill یا تغییر خودکار روی سفارش‌های تاریخی Snappfood با `card_to_card` مجاز نیست.

### جریان‌های مستقل که نباید با Snappfood ادغام شوند

| جریان | طبقه‌بندی |
|---|---|
| POS Snappfood | `online` / Provider=`Snappfood` / Paid هنگام ایجاد |
| POS Cash | پرداخت نقدی طبق ثبت/تأیید POS و Ledger جاری |
| POS Card Reader | پرداخت حضوری کارت‌خوان طبق تأیید POS و Ledger جاری |
| Customer Online Checkout | فقط پس از Verify معتبر سمت سرور و تطبیق مبلغ Paid |
| Zibal | Provider درگاه آنلاین؛ Redirect مرورگر به‌تنهایی اثبات پرداخت نیست |
| Public Card-to-Card invoice link | رسید مشتری تا بررسی مجاز اپراتور `pending_review` می‌ماند |

### وضعیت انتشار

اصلاح در PR #139 روی Branch `fix/snappfood-online-provider-payment` در حال بررسی است و هنوز Merge نشده است. آخرین SHA ثبت‌شده `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8` است؛ نتیجه CI باید روی همین SHA بررسی شود. Package فعلی Staging این تغییر را ندارد. این سند قرارداد محصول را ثبت می‌کند و ادعای فعال بودن آن در Runtime نیست.


## Current Snappfood POS payment contract — 2026-12-03

PR #139 was merged into develop at merge commit 63b332c7951352935e8dabce42a968812a022fc0. The final PR head 3d27313447e66a4c6341d957efbd9f763d5c7f38 passed CI run [#47031543591](https://github.com/telar-lab/otragh/actions/runs/47031543591).

For newly created Admin POS orders marked is_snappfood=true:
- Persist payment_method=online.
- Record provider Snappfood in the Payment ledger.
- Create exactly one Paid payment record for the exact order total in IRT at order registration, with server-side paid_at and idempotent/auditable behavior.
- The customer's payment to Snappfood is complete at order time. Later batch payout from Snappfood to the merchant is platform-to-merchant settlement, not a second customer payment and not a per-invoice manual confirmation.
- The source marker is initially captured at POS order time. An authorized operator may correct it per invoice with a required reason and audit record; this correction must not rewrite payment_method or existing Payment ledger rows.
- Historical Snappfood card_to_card rows remain historical records; do not silently convert, backfill, or manually reconcile them.

This implementation is merged into Develop but is **not yet verified on the live Staging runtime**. The currently recorded Staging package source is still 39b326690feca1e9cc8b03f81d476cf6f2890d34, which predates PR #139. Do not treat CI success as Staging acceptance. Cash, POS Card Reader operator attestation, Zibal server-side Verify, and public invoice-link Card-to-Card pending_review remain separate flows.


## 2026-12-14 — اصلاح دستی منبع فاکتور و قواعد ویرایش

- سیاست قبلی غیرقابل‌تغییر بودن مطلق is_snappfood پس از ثبت POS با دستور مالک superseded شد.
- اصلاح دستی منبع سفارش برای هر فاکتور، با reason معتبر، کنترل نسخه و Audit مجاز است؛ تغییر منبع به‌تنهایی payment_method، Payment، paid_amount، remaining_amount یا مبلغ فاکتور را تغییر نمی‌دهد.
- برای فاکتور پرداخت‌شده، تغییرات غیرمالی قابل اصلاح است. اصلاح اقلام/مبلغ باید با سند تعدیل و اثر دفترکل انجام شود؛ تا تکمیل Issue #270 این قابلیت هنوز در دسترس نیست و هیچ Payment قبلی نباید بازنویسی شود.
- سفارش‌های تاریخی با payment_method=online و بدون Payment ledger ممکن است در محاسبه فعلی بدهی واقعی تلقی شوند؛ این مورد در Issue #270 نیازمند reconciliation مستند است. هیچ cutoff یا backfill حدسی مجاز نیست.
- مشتری باید بتواند لینک فعال پرداخت فاکتور پرداخت‌نشده را از حساب کاربری و سوابق خرید دوباره باز کند؛ پیامک تنها مسیر دسترسی نیست. قرارداد API/UX این قابلیت در Issue #83 پیگیری می‌شود.
