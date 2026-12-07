# رفع ورود پنل ادمین در Firefox — auto-fill بی‌رویداد (۲۰۲۶-۱۲-۰۷)

## خلاصه

مشکل «در پروفایل عادی Firefox همهٔ تلاش‌های ورود ادمین ناموفق است، اما همان حساب در تب Private و در همهٔ مرورگرها و دستگاه‌های دیگر وارد می‌شود» از سمت سرور نبود و به داده‌های نشست/کوکی هم ارتباطی نداشت. علت، **ناهم‌راستایی مقدار فیلدهای فرم با state ری‌اکت در هنگام auto-fill مدیر رمز عبور Firefox** بود.

## چرا فقط پروفایل عادی Firefox

- مستند رسمی Mozilla: «Logins are not auto-filled in Private Browsing windows.» یعنی مدیر رمز عبور Firefox فقط در پنجرهٔ عادی، نام کاربری/رمز ذخیره‌شده را داخل فیلدها می‌ریزد؛ در Private هیچ auto-fill رخ نمی‌دهد. ([MozillaWiki](https://wiki.mozilla.org/Toolkit:Password_Manager/Debugging)، [پشتیبانی Mozilla](https://support.mozilla.org/en-US/kb/private-browsing-use-firefox-without-history))
- Firefox هنگام auto-fill، رویدادهای `input`/`change` را که React به آن‌ها گوش می‌دهد ارسال نمی‌کند. این باگ قدیمی و مستند Mozilla است. ([Bug 950510](https://bugzilla.mozilla.org/show_bug.cgi?id=950510)، [Bug 1679564](https://bugzilla.mozilla.org/show_bug.cgi?id=1679564))
- نتیجه در کد ما: فیلد «شماره همراه» از نظر کاربر پر بود، اما `username` در state خالی و `adminMode` خاموش می‌ماند؛ در نتیجه فیلد رمز ادمین هرگز باز نمی‌شد و دکمهٔ ورود هم مقدارهای state (خالی/قدیمی) را می‌فرستاد. کاربر همهٔ تلاش‌ها را «نامعتبر» می‌دید، در حالی که فرم پر به‌نظر می‌رسید.

## شواهدی که فرضیه‌های رقیب را رد کرد

بررسی زندهٔ `https://dev.otragh3.ir` (بدون لاگین، فقط رفتار کوکی/CSRF):

| سناریو | نتیجه |
|---|---|
| `XSRF-TOKEN` و `otragh-session` خراب/قدیمی + درخواست `/api/v1/me` | `401` عادی (نه ۵۰۰) |
| ارسال هدر `X-XSRF-TOKEN` خراب | `422 AUTH_FAILED` عادی (نه ۵۰۰/۴۱۹ حلقه‌ای) |
| کوکی `remember_web_*` خراب + ورود | `422` عادی؛ سرور خودش را ترمیم می‌کند |

پس کوکی کهنه، `remember_web_*` قدیمی و خرابی رمزگشایی کوکی هیچ‌کدام علت نیستند؛ لایهٔ `EncryptCookies` لاراول این موارد را پاک می‌کند.

همچنین CI «Staging Live-Origin Admin Auth E2E» روی SHA مستقر `0e55a92d` در اجرای دوم (`47683431525`) **سبز** است: ۲۰ چرخه Chromium + ۲۰ چرخه Firefox در context تازه. اجرای اول (`47683025570`) در میانهٔ استقرار بستهٔ جدید شکست خورد و ربطی به کد ندارد؛ چون این تست از context تازه استفاده می‌کند، هرگز نمی‌توانست باگ «پروفایل عادی» را ببیند.

## اصلاح‌ها

1. `src/auth/adminLoginInput.ts`: تابع خالص `resolveLoginSubmission` و `preferLiveFieldValue` — مقدار **واقعی DOM** بر state اولویت دارد، و «ادمین بودن» از همان مقدار محاسبه می‌شود.
2. `src/components/AuthModal.tsx`:
   - `usernameInputRef` و `passwordInputRef` و خواندن مقدار زنده در زمان submit (هم مسیر دستی و هم auto-login).
   - اگر مقدار auto-fill شده شناسهٔ ادمین باشد، فیلد رمز ادمین باز می‌شود و state با فیلد هم‌گام می‌شود.
   - فیلد رمز ادمین `autoComplete="off"` شد تا مدیر رمز Firefox رمز ذخیره‌شدهٔ قدیمی را داخل فرم تزریق نکند؛ اپراتور رمز را خودش تایپ می‌کند.
3. `backend/routes/web.php`: پوستهٔ SPA دیگر با `response()->file()` (که `Cache-Control: public` می‌دهد) سرو نمی‌شود؛ اکنون `no-store, no-cache, must-revalidate` دارد. علت: پوستهٔ کش‌شده به chunkهای حذف‌شدهٔ نسخهٔ قبلی اشاره می‌کرد و پروفایلی که قبل از deploy سایت را دیده بود، همان بستهٔ قدیمی را اجرا می‌کرد؛ پنجرهٔ Private کش جداگانه دارد و سالم بود. `public/.htaccess` این هدر را فقط برای فایل واقعی `index.html` می‌گذاشت، نه برای مسیرهای SPA که از PHP سرو می‌شوند.
4. `ops/ci/staging-live-origin-admin-auth-e2e.mjs`: یک چرخهٔ رگرسیون اضافه شد که شناسه را فقط در DOM (بدون رویداد) می‌گذارد، submit می‌کند، انتظار دارد فیلد رمز ادمین باز شود و ورود کامل انجام شود — یعنی همان سناریوی auto-fill.

## تست‌ها

- `npm run lint` (tsc): سبز.
- `npm test`: ۱۵۲ تست، همه سبز (شامل ۵ تست جدید `resolveLoginSubmission`).
- `php artisan test --filter 'SpaShellCacheTest'`: سبز (۱۶ assertion) — پوستهٔ `/`، `/admin`، `/admin/club`، `/orders` باید `no-store` و `no-cache` داشته باشند و `public` نداشته باشند.
- `node --check` و `node --test ops/ci/admin-auth-response-order.test.mjs`: سبز.
- تست‌های MySQL-only (`AdminLoginTest`) محلی روی SQLite اجرا نمی‌شوند و در CI با MySQL اجرا می‌شوند.

## انتشار و پذیرش

- این تغییر تا لحظهٔ نگارش فقط در شاخه و PR است؛ هیچ deploy، migration، تغییر `.env`/Cron یا تغییر Production انجام نشده است.
- پس از ادغام در `develop` و ساخت بستهٔ Staging از همان SHA: Preflight مالک، تأیید خصوصی مقید به SHA بسته، سپس dispatch دستی «Staging Live-Origin Admin Auth E2E» روی همان SHA.
- پذیرش نهایی: ورود موفق از **پروفایل عادی Firefox** (با لاگین ذخیره‌شدهٔ قبلی) و سپس در تب Private و مرورگرهای دیگر.
- بازگشت: revert همان commit و ساخت بستهٔ بعدی؛ هیچ تغییر داده/دیتابیس در این PR نیست.

## نکتهٔ عملیاتی برای مالک

اگر روی همان پروفایل، مرورگر قبلاً رمز قدیمی ادمین را ذخیره کرده باشد، با `autoComplete="off"` دیگر تزریق نمی‌شود؛ اما اگر ورود همچنان ناموفق بود، حذف/به‌روزرسانی همان لاگین ذخیره‌شده برای `dev.otragh3.ir` در `about:logins` (رابط گرافیکی Firefox، بدون ابزار توسعه‌دهنده) کافی است.
