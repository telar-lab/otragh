# بررسی خطای احراز هویت مشتری در Checkout — ۲۰۲۶-۱۲-۰۹

## خلاصه وضعیت
کاربر گزارش کرد پس از ورود به سایت با حساب مشتری، انتخاب پرداخت آنلاین و کلیک روی «ثبت سفارش»، API پیام `Unauthenticated` نشان می‌دهد. هنوز علت اصلی عدم شناسایی نشست مشتری اثبات نشده و هیچ ادعایی مبنی بر حل Checkout یا پرداخت آنلاین مجاز نیست.

## تفکیک دو خطا
1. **خطای مشاهده‌شده در مرورگر:** ثبت سفارش با پاسخ `Unauthenticated` مواجه شد. Endpoint ثبت سفارش همچنان باید به مشتری احراز هویت‌شده محدود بماند.
2. **خطای 500 در بررسی مستقیم `GET /api/v1/me`:** کاربر پاسخ `Server Error` دریافت کرد. Stack trace نشان داد Laravel هنگام unauthenticated browser request تلاش می‌کرد `route('login')` را resolve کند، درحالی‌که named route به این نام وجود ندارد. این bug ثانویه، پاسخ استاندارد 401 را به 500 تبدیل می‌کرد.

## اصلاحات ادغام‌شده
### PR #232 — Return JSON 401 for unauthenticated API requests
- فایل‌ها: `backend/bootstrap/app.php` و `backend/tests/Feature/Api/UnauthenticatedApiRequestTest.php`.
- API request بدون Accept JSON برای `/api/v1/me` و `/api/v1/orders` باید JSON 401 با `code=UNAUTHENTICATED` و `message=Unauthenticated.` بدهد.
- `auth:sanctum` حذف یا تضعیف نشده؛ سفارش‌گذاری عمومی نشده است.
- Merge commit: `34387025445f2b94e35dde49ca8224ff5dd5473e`.
- PR CI: [#48359864079](https://github.com/telar-lab/otragh/actions/runs/48359864079) SUCCESS.
- Post-merge Develop CI: [#48361266138](https://github.com/telar-lab/otragh/actions/runs/48361266138) SUCCESS.

### PR #231 — Prevent Otragh payment links for Snappfood invoices
- POS classification مستقل از Card-to-Card flag است.
- ساخت Payment Link و ارسال SMS لینک پرداخت Otragh/Zibal برای فاکتور Snappfood ممنوع؛ لینک فعال قدیمی باید لغو شود.
- پیامک عادی فاکتور و ثبت پرداخت از طریق Snappfood حفظ می‌شود.
- Merge commit: `ad21784a85c9d5ba604fa02bf4aae05859e31e28`.
- PR CI: [#48357869828](https://github.com/telar-lab/otragh/actions/runs/48357869828) SUCCESS.

## فرضیه‌های ریشه‌ای باز (اثبات‌نشده)
- کوکی session در درخواست checkout ارسال نشده است.
- کوکی session منقضی یا با نشست server-side ناسازگار شده است.
- session bootstrap/OTP login به‌درستی به درخواست‌های بعدی متصل نشده است.
- Sanctum stateful/session/cookie configuration یا origin/scope باعث عدم ارسال/پذیرش نشست شده است.
- تفاوت پاسخ `/api/v1/me` و `POST /api/v1/orders` می‌تواند محل قطع نشست را محدود کند.

هیچ‌یک از فرضیه‌های بالا تا زمان مشاهدهٔ شواهد Runtime نباید به‌عنوان Root Cause قطعی گزارش شود.

## برنامه عیب‌یابی و پذیرش روی Staging
1. Release دقیق شامل PRهای #231 و #232 را از workflow رسمی Staging بسازید و فعال کنید؛ قبل از این مرحله Runtime قدیمی است.
2. در همان مرورگر، با حساب تست مشتری و OTP وارد شوید.
3. بلافاصله `GET /api/v1/me` را پس از login بررسی کنید:
   - 200 و مشتری درست: session در این مرحله برقرار است؛ سپس POST checkout را بررسی کنید.
   - JSON 401: مشکل پیش از checkout در login/session/cookie flow رخ داده است.
4. اگر GET /me برابر 200 ولی POST /orders برابر 401 شد، مسیر ارسال cookie/CSRF، session guard و request coordinator برای درخواست POST را بررسی کنید.
5. هیچ cookie، OTP، bearer token، session ID یا secret را در log/chat ثبت یا درخواست نکنید. فقط status code، timestamp، endpoint، request correlation ID غیرحساس و نتیجهٔ server-side sanitized را نگه دارید.
6. Auth middleware را حذف نکنید؛ هیچ endpoint سفارش را public نکنید؛ session/cookie security را برای سبزشدن تست تضعیف نکنید.
7. پس از اثبات session، یک سفارش تستی ایجاد کنید و ثبت یکتا/فاکتور را بررسی کنید.
8. Zibal فقط در Sandbox/Mock: redirect، callback، server-side verification، idempotency و final payment state را تست کنید. پرداخت واقعی، refund یا settlement انجام نشود.

## معیار پذیرش
- مشتری واردشده در `GET /api/v1/me` هویت صحیح دارد و 200 می‌گیرد.
- مهمان در `GET /api/v1/me` پاسخ JSON 401 می‌گیرد، نه 500 یا redirect.
- مشتری واردشده quote و `POST /api/v1/orders` را موفق انجام می‌دهد؛ سفارش دقیقاً یک‌بار ایجاد می‌شود.
- پرداخت Sandbox/Mock به Zibal redirect می‌شود و callback/verification/idempotency/state درست کار می‌کند.
- Snappfood invoice هیچ Payment Link Otragh/Zibal نمی‌گیرد و پرداخت Snappfood در POS/reporting درست ثبت می‌شود.
- هیچ regression در Admin session، SMS عادی فاکتور، POS و Card-to-Card flag رخ نمی‌دهد.

## وضعیت ایمنی
- این تغییرات تاکنون فقط در Develop ادغام شده‌اند؛ در زمان نگارش این سند هنوز Staging package جدید ساخته یا فعال نشده است.
- Production و `deploy/production` FROZEN / NO TOUCH هستند.
- cPanel Terminal/SSH ندارد؛ هیچ دستور shell یا DevTools از مالک درخواست نشود.
