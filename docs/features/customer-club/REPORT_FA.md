# باشگاه مشتریان با کیوآر — گزارش نیازمندی، طراحی و نقشهٔ پیاده‌سازی

- **وضعیت:** پیاده‌سازی کامل (فاز ۰ تا ۵) و ادغام‌شده در `develop`؛ بستهٔ Staging ساخته شد و اعمال آن فقط در انتظار تأیید Preflight مالک برای همان SHA است. Production فریز است.
- **شاخه:** `feature/customer-club-qr` (با squash در `develop` ادغام شد: `e344c5c1dd0bf668ac92e7794bcce298f3b00d5d`)
- **تاریخ:** ۲۰۲۶-۱۲-۰۶
- **مالک محصول:** مالک Otragh
- **مرجع بیرونی:** ریل اینستاگرام `mitic.ai` — `https://www.instagram.com/reel/Dgke8S7hhih/`

> **دربارهٔ منبع:** فریم‌های ویدیو از این محیط قابل تماشا نبود؛ نیازمندی‌ها از کپشن رسمی همان ریل و الگوی تعامل آن (کامنت «منو» برای دریافت دمو) استخراج شده و با فرض «همان پنج قابلیت اعلام‌شده» طراحی شده است. اگر جزئیات بصری دیگری در ویدیو هست (رنگ، ترتیب صفحه، متن دقیق پیام‌ها)، پیش از فاز UI باید تأیید شود.

---

## ۱) خلاصهٔ اجرایی

هدف: تبدیل هر مشتریِ تک‌خرید به مشتری تکراری با یک مسیر سادهٔ «اسکن کیوآر → شناسایی → پیشنهاد خوش‌آمد → سفارش» و سپس نگه‌داشتن او با تولد، یادآوری جایزه، معرفی دوست و دریافت نظر.

پنج قابلیت هدف:

1. **پیشنهاد خوش‌آمد قبل از سفارش** — با اولین اسکن/ثبت‌نام، یک ووچر یک‌بارمصرف صادر می‌شود.
2. **منوی هوشمند گفت‌وگویی** — دستیار متنی که بر اساس بودجه، سلیقه، رژیم و موجودی امروز پیشنهاد می‌دهد.
3. **نظر خودکار در گوگل‌مپ** — پس از تحویل سفارش، پیامک با لینک کوتاه به صفحهٔ امتیاز؛ رضایت بالا → صفحهٔ نظر گوگل، نارضایتی → فرم بازخورد داخلی.
4. **پیامک تولد و یادآوری جایزه** — ووچر تولد با انقضای مشخص + یادآوری قبل از انقضا.
5. **معرفی دوست با تخفیف مشترک** — لینک معرفی اختصاصی؛ پس از اولین سفارش موفق دوست، هر دو طرف پاداش می‌گیرند.

به‌علاوهٔ زیرساخت لازم: مدیریت کیوآر کد هر میز/شعبه، رضایت پیامک بازاریابی و Opt-out، ضدسوءاستفاده، داشبورد ادمین و گزارش‌ها.

**نتیجهٔ مورد انتظار:** افزایش نرخ بازگشت مشتری، افزایش ثبت شماره/رضایت، جریان نظر گوگل و کاهش هزینهٔ جذب با معرفی.

---

## ۲) قیاس با وضعیت امروز Otragh (شکاف‌ها)

بررسی کد فعلی (شاخهٔ مبنای `develop` = `05b367ca`):

| قابلیت | آنچه امروز هست | شکاف |
|---|---|---|
| شناسایی مشتری | `customers` با `normalized_phone`، `membership_code`، `customer_code`، `birth_date`، `gender`، `total_orders`، `total_spent`؛ OTP ورود مشتری | شناسهٔ اختصاصی معرفی/کیوآر و اتصال «بازدید میز» به مشتری وجود ندارد |
| منوی عمومی | SPA با صفحهٔ اصلی منو، سبد، سفارش، حساب مشتری | کیوآر میز/شعبه، زمینهٔ میز و شروع مسیر از اسکن وجود ندارد |
| باشگاه مشتریان | تب «باشگاه» در حساب مشتری وجود دارد ولی در `PublicView` به «سفارش‌ها» هدایت می‌شود؛ هیچ داده‌ای برای امتیاز/ووچر نیست | صفحهٔ واقعی باشگاه (ووچرها، معرفی دوست، تولد) نیست |
| تخفیف | `coupons` + `coupon_redemptions` + `CouponService::validate` (سقف کل و سقف هر مشتری) | ووچر شخصیِ یک‌بارمصرفِ متصل به مشتری و صدور خودکار نیست؛ اعتبارسنجی مالکیت کد را چک نمی‌کند |
| پیامک | `SmsCampaignService` با Segmentهای all/birthday_today/inactive/churn/loyal و قالب `NotificationTemplate`، صف دیتابیسی و `SmsMessage` | رضایت بازاریابی، Opt-out، ارسال رویدادمحور (تولد/نظر/یادآوری) و متن شخصی‌سازی‌شدهٔ ووچر نیست |
| نظر مشتری | `PUT /orders/{order}/feedback` (امتیاز ۱–۵ + کامنت) روی خود سفارش | درخواست خودکار نظر، تفکیک بازخورد داخلی/گوگل، لینک کوتاه و ردیابی کلیک نیست |
| نظر گوگل | ندارد | تنظیمات Place، صفحهٔ `/r/{token}`، منطق هدایت و گزارش ندارد |
| معرفی دوست | ندارد | کد/لینک معرف، جدول رابطه، پاداش مشترک، ضدتقلب ندارد |
| دستیار منو | ندارد | endpoint و موتور پیشنهاد (قاعده‌محور یا LLM) ندارد |
| ادمین | تب‌های reports/pos/customers/history/menu/sms/logs/settings | تب `club` (کیوآر، آفر، ووچر، معرفی، نظرات، تنظیمات) ندارد |

---

## ۳) معماری پیشنهادی

همان الگوی موجود پروژه: **Laravel API + SPA React + MySQL + صف دیتابیسی + Cron cPanel**.

```
مشتری                    SPA (React)                      API (Laravel)                    DB/Jobs
  │  اسکن QR  ─────────► /c/{qr_token} ───────────────► GET  /club/qr/{token}  ─────────► club_qr_codes, club_visits
  │  ثبت شماره/OTP ──────────────────────────────────► POST /auth/customer/otp/*  (موجود)
  │  ووچر خوش‌آمد ───────────────────────────────────► POST /club/enroll            ──► club_vouchers + Coupon
  │  منو/سفارش ──────────► / (موجود)  ───────────────► POST /orders (موجود) + coupon
  │  باشگاه ─────────────► /club  ───────────────────► GET  /club/me, /club/referrals
  │  معرفی دوست ─────────► /c/{ref_token} ───────────► ثبت relation → پس از اولین سفارش موفق
  │  پیامک نظر ──────────► /r/{token} ───────────────► POST /club/reviews/{token}
  │  داشبورد ادمین ──────► /admin/club ──────────────► /admin/club/*
```

**اصل طراحی:** هیچ تغییری در مسیر حیاتی سفارش/پرداخت لازم نیست مگر «اعمال ووچر» که از همان مسیر کوپن عبور می‌کند. همهٔ ماژول‌ها پشت Feature Flag جدا هستند تا هر بخش مستقل خاموش شود.

---

## ۴) مدل داده (پیشنهاد نهایی)

جدول‌های جدید (همه با `down()` کامل برای rollback):

### ۴.۱ `club_settings` (تک‌ردیفی)
| ستون | نوع | توضیح |
|---|---|---|
| `id` | bigint | |
| `is_enabled` | bool | کلید اصلی خاموش‌کردن کل باشگاه |
| `welcome_offer_enabled` | bool | |
| `welcome_offer_type` | enum(`percent`,`fixed`,`free_delivery`,`free_item`) | |
| `welcome_offer_value` | int | درصد یا مبلغ |
| `welcome_offer_min_subtotal` | int null | |
| `welcome_offer_expires_days` | int | پیش‌فرض ۷ |
| `birthday_offer_enabled` | bool | |
| `birthday_offer_type/value/expires_days` | | مشابه بالا، پیش‌فرض ۱۴ روز |
| `birthday_reminder_days_before` | int | پیش‌فرض ۲ |
| `referral_enabled` | bool | |
| `referral_referrer_type/value` | | پاداش معرف |
| `referral_referee_type/value` | | پاداش دوست |
| `referral_qualify_on` | enum(`paid`,`completed`) | پیش‌فرض `completed` |
| `referral_max_per_customer` | int | پیش‌فرض ۲۰ |
| `review_request_enabled` | bool | |
| `review_request_delay_minutes` | int | پیش‌فرض ۶۰ |
| `google_review_url` | string null | لینک رسمی نظر مکان |
| `google_min_stars_for_redirect` | tinyint | پیش‌فرض ۴ |
| `menu_assistant_enabled` | bool | |
| `menu_assistant_mode` | enum(`rules`,`llm`) | پیش‌فرض `rules` |
| `version` | int | قفل خوش‌بینانه مثل بقیه |

### ۴.۲ `club_qr_codes`
`id`, `token` (unique, 22 char, URL-safe), `label` (مثلاً «میز ۴»), `kind` enum(`table`,`takeaway`,`poster`), `table_number` null, `is_active`, `created_by_user_id`, `version`, timestamps. ایندکس روی `token`, `is_active`.

### ۴.۳ `club_visits`
`id`, `club_qr_code_id` null, `customer_id` null, `referral_id` null, `source` enum(`qr`,`referral`,`sms`,`direct`), `landing_token` null, `user_agent_hash` null, `ip_hash` null, `first_seen_at`, `enrolled_at` null, `first_order_id` null. ایندکس ترکیبی `(customer_id, created_at)`.

### ۴.۴ `club_offers`
تعریف قابل‌ویرایش آفر (به‌جای هاردکد در تنظیمات): `id`, `slug` unique (`welcome`,`birthday`,`referral_referrer`,`referral_referee`,`winback`), `title`, `description`, `type`, `value`, `min_subtotal`, `expires_days`, `is_active`, `version`.
> با این جدول، تنظیمات economics از پنل قابل تغییر است و تست‌ها روی قاعدهٔ آفر کار می‌کنند نه روی عدد ثابت.

### ۴.۵ `club_vouchers`
`id`, `public_code` unique (۸ کاراکتر خوانا، بدون I/O/0/1), `customer_id`, `club_offer_id`, `coupon_id` (Coupon تولیدشده)، `source` enum(`welcome`,`birthday`,`referral`,`manual`,`winback`), `status` enum(`issued`,`used`,`expired`,`revoked`), `expires_at`, `used_at` null, `used_order_id` null, `issued_reason` null, timestamps. ایندکس `(customer_id, status)`, `(expires_at, status)`.

### ۴.۶ `club_referrals`
`id`, `referrer_customer_id`, `referee_customer_id` **unique** (هر مشتری فقط یک‌بار معرفی‌شده)، `referee_phone_hash` unique (ضدتکرار با شمارهٔ دیگر)، `status` enum(`pending`,`qualified`,`rewarded`,`rejected`), `qualified_order_id` null, `qualified_at` null, `rejected_reason` null, `referrer_voucher_id` null, `referee_voucher_id` null. ایندکس `(referrer_customer_id, status)`.

### ۴.۷ `club_review_requests`
`id`, `order_id` unique, `customer_id`, `token` unique, `status` enum(`scheduled`,`sent`,`opened`,`answered`,`expired`), `rating` tinyint null, `comment` null, `redirected_to_google_at` null, `sent_at` null, `answered_at` null. ایندکس `(status, sent_at)`.

### ۴.۸ تغییرات `customers`
- `referral_token` string(32) unique null — لینک معرفی پایدار
- `sms_marketing_consent_at` timestamp null
- `sms_marketing_opt_out_at` timestamp null
- `sms_marketing_consent_source` string(32) null (`checkout`,`club`,`admin`,`import`)
- ایندکس `referral_token`

### ۴.۹ تغییرات `store_settings` / `orders`
- `orders`: ستون `club_qr_code_id` null و `club_source` null برای انتساب سفارش به اسکن (اختیاری، فقط تحلیل).
- `store_settings`: نیازی به تغییر نیست؛ تنظیمات باشگاه در `club_settings` می‌ماند.

---

## ۵) قرارداد API

مسیرهای عمومی (بدون احراز هویت، throttle سخت):

| متد | مسیر | کار |
|---|---|---|
| GET | `/api/v1/club/config` | تنظیمات عمومی (فعال بودن ماژول‌ها، متن آفر خوش‌آمد، بدون داده حساس) |
| GET | `/api/v1/club/qr/{token}` | اعتبارسنجی توکن کیوآر/معرف، برند و نوع (بدون PII)؛ ثبت visit |
| POST | `/api/v1/club/enroll` | با توکن‌دار و کاربر لاگین‌شده: ثبت در باشگاه + صدور ووچر خوش‌آمد (idempotent) |
| POST | `/api/v1/club/menu-assistant` | پیام کاربر → پاسخ + پیشنهاد آیتم‌ها (throttle 20/دقیقه/IP) |
| GET | `/api/v1/club/reviews/{token}` | نمایش فرم امتیاز (توکن یک‌بارمصرف) |
| POST | `/api/v1/club/reviews/{token}` | ثبت امتیاز/کامنت و تصمیم هدایت به گوگل |

مسیرهای مشتری (auth:sanctum + role:customer):

| متد | مسیر | کار |
|---|---|---|
| GET | `/api/v1/club/me` | ووچرهای فعال/استفاده‌شده، لینک معرفی، وضعیت رفرال‌ها، تولد |
| POST | `/api/v1/club/me/consent` | ثبت/لغو رضایت پیامک بازاریابی |
| POST | `/api/v1/club/me/birth-date` | ثبت تولد (اگر خالی است) برای ووچر تولد |

مسیرهای ادمین (`role:admin`, prefix `/admin/club`):
`GET/PATCH settings`، `GET/POST/PATCH/DELETE offers`، `GET/POST qr-codes` (+`PATCH` فعال/غیرفعال)، `GET vouchers` (+`POST {voucher}/revoke`)، `GET referrals` (+`POST {referral}/qualify`، `POST {referral}/reject`)، `GET review-requests`، `GET stats` (KPI: اسکن، ثبت‌نام، نرخ تبدیل، ووچر مصرف‌شده، رفرال موفق، میانگین امتیاز).

**قرارداد کوپن:** `CouponService::validate` باید کد ووچر را هم بشناسد: بررسی مالکیت (`customer_id`)، وضعیت `issued`، انقضا، یک‌بارمصرفی، و برچسب «ووچر شخصی» در پاسخ. کدها با پیشوند `CLUB-` تا از کوپن عمومی قابل تفکیک باشند.

---

## ۶) UX مشتری (SPA)

1. **`/c/{token}` — صفحهٔ ورود باشگاه**
   - هدر برند + متن آفر خوش‌آمد + شماره میز (اگر میز است).
   - اگر لاگین نیست: ورود/ثبت‌نام با OTP (موجود) و بازگشت به همان توکن.
   - اگر لاگین است: دکمهٔ «فعال‌سازی هدیه و شروع سفارش» → صدور ووچر → هدایت به منو با کد اعمال‌شده.
   - ثبت `club_visits` و انتساب منبع.
2. **منو (`/`)** — نوار کوچک «🎁 هدیهٔ خوش‌آمد فعال است» با کد ووچر در سبد.
3. **`/club` — باشگاه من** (جایگزین تب خالی فعلی): ووچرهای فعال با شمارش معکوس انقضا، تاریخ تولد، لینک معرفی + کپی/اشتراک‌گذاری (Web Share API با fallback کپی)، تعداد دوستان معرفی‌شده و پاداش‌های دریافتی، وضعیت رضایت پیامک.
4. **`/r/{token}` — نظرخواهی**: ۵ ستاره، کامنت اختیاری؛ ۴–۵ ستاره → دکمهٔ «ثبت نظر در گوگل‌مپ»؛ ۱–۳ ستاره → پیام «ممنون، تیم ما پیگیری می‌کند» + ارسال به صندوق بازخورد ادمین.
5. **دستیار منو**: دکمهٔ شناور «چی بخورم؟» در منو؛ چند پیشنهاد آماده (ارزان‌ترین، محبوب‌ترین، بدون گوشت، پیشنهاد سرآشپز) + ورودی آزاد در حالت `llm`.

---

## ۷) UX ادمین (تب جدید `club`)

- **داشبورد:** اسکن امروز/۷ روز، ثبت‌نام جدید، نرخ اسکن→ثبت‌نام→سفارش، ووچر صادر/مصرف‌شده، رفرال موفق، میانگین امتیاز، لینک‌های نظر ارسال‌شده.
- **کیوآر کدها:** ساخت (برچسب/نوع/شماره میز)، دانلود PNG/SVG، چاپ همه، غیرفعال‌سازی. (تولید QR در فرانت با کتابخانهٔ `qrcode` — بدون وابستگی GD در سرور.)
- **آفرها:** ویرایش economics بدون دیپلوی.
- **ووچرها:** فهرست، فیلتر وضعیت، ابطال با دلیل، خروجی CSV.
- **معرفی‌ها:** فهرست pending/qualified/rewarded، تأیید/رد دستی برای موارد مشکوک.
- **نظرات:** صندوق بازخورد ۱–۳ ستاره با وضعیت پیگیری؛ شمارش هدایت به گوگل.
- **تنظیمات:** روشن/خاموش هر ماژول، لینک گوگل، آستانهٔ ستاره، تأخیر پیامک نظر، متن قالب‌ها.

---

## ۸) رویدادها، Jobها و زمان‌بندی

| محرک | کار | تست |
|---|---|---|
| ثبت‌نام باشگاه | صدور ووچر خوش‌آمد + کوپن + AuditLog | Feature |
| سفارش `completed`/`paid` | (۱) صلاحیت رفرال دوست، (۲) زمان‌بندی درخواست نظر | Feature + Console |
| `club:birthday-offers` روزانه ۰۹:۰۰ تهران | صدور ووچر تولد + پیامک برای مشتریان دارای رضایت | Command test با time freeze |
| `club:expiring-vouchers` روزانه | یادآوری ۲ روز قبل از انقضا (فقط یک‌بار) | Command test |
| `club:send-review-requests` هر ۱۰ دقیقه | ارسال پیامک نظر پس از تأخیر تنظیم‌شده | Command test |
| `club:expire-vouchers` روزانه | تبدیل وضعیت `issued` منقضی به `expired` | Unit |
| webhook پیامک موجود | ثبت تحویل/خطا و مدیریت کلیدواژهٔ «لغو» | Feature |

همهٔ Commandها با `--dry-run` برای اجرای امن روی Staging و اجرای دستی از Cron UI.

---

## ۹) رضایت، حریم خصوصی و انطباق

1. **پیامک بازاریابی فقط با رضایت صریح.** رضایت در Checkout (چک‌باکس اختیاری، پیش‌فرض خاموش) یا صفحهٔ باشگاه ثبت می‌شود؛ `source` و زمان ذخیره می‌شود. پیامک‌های تراکنشی (فاکتور، OTP) از این قاعده مستثنا هستند اما با پرچم جدا شمرده می‌شوند.
2. **Opt-out:** کلیدواژهٔ «لغو»/«11» در webhook پیامک → ثبت `sms_marketing_opt_out_at` و حذف از همهٔ Segmentهای بازاریابی. پیامک‌های بعدی بازاریابی برای او ارسال نمی‌شود؛ امکان فعال‌سازی دوباره از حساب.
3. **حداقل داده:** فقط شماره، نام، تاریخ تولد (اختیاری) و تاریخچهٔ سفارش؛ هیچ داده مکانی/دستگاهی ذخیره نمی‌شود جز هش IP/UA برای ضدتقلب (قابل حذف با Retention).
4. **حذف حساب:** فرآیند آرشیو فعلی مشتری باید ووچرها/رفرال‌ها/درخواست‌های نظر را هم بی‌اثر کند (تست).
5. **گوگل:** سیاست گوگل «review gating» را ممنوع می‌کند. طراحی بالا همهٔ مشتریان را دعوت می‌کند و برای همه لینک گوگل در دسترس است؛ تفکیک ۱–۳ ستاره فقط بازخورد خصوصی اضافه می‌کند و مانع ثبت نظر در گوگل نمی‌شود. هرگونه «فقط راضی‌ها به گوگل» باید صریحاً رد شود.
6. **متن‌های حقوقی/رضایت** باید توسط مالک تأیید شود؛ پیش‌نویس در `docs/features/customer-club/` نگه داشته می‌شود.

---

## ۱۰) ضدسوءاستفاده

- یک رفرال به‌ازای هر مشتری (`referee_customer_id unique`) و هش شمارهٔ یکتا؛ خودمعرفی ممنوع.
- پاداش فقط پس از `completed`/`paid` و پس از بررسی حداقل مبلغ سفارش (`min_subtotal`).
- سقف رفرال موفق هر مشتری و سقف روزانهٔ صدور ووچر.
- OTP از قبل rate-limited است؛ مسیر `/club/qr/{token}` و `/reviews/{token}` throttle سخت + توکن تصادفی ۲۲ کاراکتری.
- ابطال ووچر توسط ادمین با دلیل و AuditLog؛ هیچ حذف فیزیکی.
- بازبینی دستی رفرال‌های هم‌شماره/هم‌آدرس (گزارش «مشکوک» در پنل).

---

## ۱۱) پکیج پیاده‌سازی (فازها، تسک‌ها، پذیرش، تست، بازگشت)

### فاز ۰ — زیرساخت (۲ روز)
| # | تسک | پذیرش | تست |
|---|---|---|---|
| 0.1 | ۸ migration + rollback (settings, offers, qr, visits, vouchers, referrals, review_requests, customers columns/orders columns) | `migrate` و `migrate:rollback` سبز | اجرای CI موجود |
| 0.2 | Modelها + enumها + factoryها | روابط و castها تست‌شده | Unit |
| 0.3 | `ClubSettings` سرویس + seed پیش‌فرض | تنظیمات پیش‌فرض ساخته می‌شود | Feature |
| 0.4 | Feature flag (`club_settings.is_enabled` + config) و خاموشی کامل مسیرها | با خاموشی، همهٔ endpointها 404/403 می‌دهند | Feature |

### فاز ۱ — کیوآر و ثبت‌نام و ووچر خوش‌آمد (۳ روز)
| # | تسک | پذیرش | تست |
|---|---|---|---|
| 1.1 | ساخت/فهرست/غیرفعال‌سازی کیوآر + توکن امن + انتساب بازدید | هر اسکن یک `club_visit` می‌سازد | Feature |
| 1.2 | `POST /club/enroll` idempotent + صدور کوپن شخصی `CLUB-…` | دو فراخوانی = یک ووچر | Feature |
| 1.3 | توسعهٔ `CouponService` برای ووچر شخصی (مالکیت/انقضا/یک‌بار) | کد دیگران قابل استفاده نیست | Feature |
| 1.4 | صفحهٔ `/c/{token}` + بازگشت پس از OTP + اعمال در سبد | مسیر کامل قابل کلیک | Frontend test + QC |
| 1.5 | ادمین: ساخت QR + دانلود/چاپ | PNG سالم تولید می‌شود | Manual + unit util |

### فاز ۲ — باشگاه من (۲ روز)
| 2.1 | `GET /club/me` + `POST /club/me/birth-date` + `POST /club/me/consent` | داده فقط برای خود مشتری | Feature |
| 2.2 | صفحهٔ `/club` (ووچرها، شمارش معکوس، تولد، رضایت) | تب «باشگاه» واقعی می‌شود | Frontend test + QC |
| 2.3 | لینک معرفی + کپی/اشتراک | لینک `?ref=` کار می‌کند | Unit |

### فاز ۳ — معرفی دوست (۳ روز)
| 3.1 | ثبت رابطهٔ رفرال در ثبت‌نام با توکن معرف؛ ضدتکرار | رفرال تکراری رد می‌شود | Feature |
| 3.2 | صلاحیت‌سنجی پس از اولین سفارش موفق + صدور پاداش دوطرفه | پاداش فقط یک‌بار | Feature |
| 3.3 | فهرست/تأیید/رد ادمین + شمارش | وضعیت‌ها درست منتقل می‌شوند | Feature |

### فاز ۴ — تولد، یادآوری و نظر گوگل (۴ روز)
| 4.1 | Command تولد + قالب پیامک + رضایت | بدون رضایت ارسال نمی‌شود | Command test |
| 4.2 | Command یادآوری انقضا (یک‌بار) | تکرار پیامک ندارد | Command test |
| 4.3 | زمان‌بندی و ارسال درخواست نظر پس از تکمیل سفارش | زمان درست، بدون تکرار | Feature |
| 4.4 | صفحهٔ `/r/{token}` + هدایت گوگل + صندوق بازخورد | امتیاز ۵ → لینک گوگل | Feature + QC |
| 4.5 | مدیریت Opt-out در webhook | «لغو» ارسال‌های بعدی را متوقف می‌کند | Feature |

### فاز ۵ — دستیار منو (۳ روز)
| 5.1 | موتور قاعده‌محور (بودجه/سلیقه/موجودی/محبوبیت) + پاسخ فارسی | پاسخ با آیتم‌های واقعی منو | Unit + Feature |
| 5.2 | UI دکمهٔ «چی بخورم؟» و نمایش پیشنهاد | انتخاب آیتم از پاسخ ممکن است | QC |
| 5.3 | (اختیاری) حالت LLM با کلید مالک و محدودیت هزینه | بدون کلید، حالت rules فعال است | Feature |

### فاز ۶ — تثبیت و انتشار (۲ روز)
| 6.1 | `openapi.yaml` + `docs/CHANGELOG.md` + ADR | CI کیفیت بک‌اند سبز | CI |
| 6.2 | QC روی Staging طبق `STAGING_QC_RUNBOOK_FA.md` | چک‌لیست کامل با شاهد | QC |
| 6.3 | گزارش Notion + Issue comment + Handoff | کامل | Manual |

**جمع تقریبی:** ۱۹ روز کاری توسعه + QC؛ بدون احتساب انتظار برای تأیید متن پیامک/گوگل.

---

## ۱۲) تست‌ها (فهرست برنامه‌ریزی‌شده)

- `backend/tests/Feature/Club/ClubQrAndEnrollmentTest.php`
- `backend/tests/Feature/Club/ClubVoucherTest.php` (شامل مالکیت کد و یک‌بارمصرفی)
- `backend/tests/Feature/Club/ClubReferralTest.php` (تکرار، خودمعرفی، صلاحیت)
- `backend/tests/Feature/Club/ClubReviewRequestTest.php` (آستانهٔ ستاره، توکن یک‌بارمصرف)
- `backend/tests/Feature/Club/ClubConsentTest.php` (رضایت/لغو/Opt-out)
- `backend/tests/Feature/Console/ClubBirthdayOffersCommandTest.php`
- `backend/tests/Unit/ClubVoucherCodeTest.php`, `ClubMenuAssistantTest.php`
- `src/club.test.ts` (لینک معرفی، شمارش معکوس، برچسب ووچر)
- `ops/ci/test-club-routes.sh` (گارد وجود مسیرها در openapi)

هر تست ابتدا قرمز می‌شود، سپس کد، سپس سبز — طبق قانون تحویل.

---

## ۱۳) ریسک‌ها و راه بازگشت

| ریسک | اثر | کاهش |
|---|---|---|
| پیامک انبوه و هزینه | هزینهٔ غیرمنتظره | سقف روزانه، dry-run، پیش‌بینی هزینه مثل Campaign فعلی، تأخیر ارسال |
| سوءاستفاده از رفرال | تخفیف جعلی | یکتایی شماره/مشتری، حداقل مبلغ، سقف، بازبینی ادمین |
| نقض سیاست گوگل | حذف نظرات/پنالتی | عدم gating، لینک برای همه، بازخورد خصوصی جدا |
| خطای زمان‌بندی تولد | پیامک اشتباه | timezone تهران + time freeze در تست + dry-run |
| حجم کد در مسیر سفارش | ریسک رگرسیون | ووچر فقط از مسیر کوپن موجود؛ بدون تغییر در محاسبهٔ مالی |
| صف روی cPanel | ارسال نشدن | اجرای Command از Cron UI، مانیتورینگ `sms_messages` |

**Rollback:** هر ماژول Feature Flag دارد؛ خاموش‌کردن فوری از پنل یا با تغییر `club_settings`. migrationها `down()` کامل دارند؛ داده‌های جدید در جداول مستقل‌اند و حذفشان روی سفارش/پرداخت اثر ندارد. بازگشت انتشار با همان سازوکار Release قبلی (بدون CLI).

---

## ۱۴) وابستگی‌ها و تصمیم‌های لازم از مالک

1. **آیا همهٔ پنج قابلیت با همین economics اولیه فعال شوند؟** (پیشنهاد: خوش‌آمد ۱۰٪ تا سقف ۵۰هزار، تولد ۱۵٪، معرف/دوست هر کدام ۱۰٪ با حداقل سفارش ۲۰۰هزار)
2. **لینک نظر گوگل‌مپ** (Place ID یا URL کوتاه رسمی) — بدون آن، فقط بازخورد داخلی فعال می‌شود.
3. **متن پیامک‌ها و تأیید قالب در SMS.ir** (تولد، یادآوری، نظر) — هر قالب باید تأیید شود.
4. **رضایت پیامک بازاریابی:** متن چک‌باکس و سیاست Opt-out تأیید شود.
5. **دستیار منو:** حالت `rules` (بدون هزینه، پیش‌فرض) یا `llm` (نیازمند کلید API و بودجه)؟
6. **منابع کیوآر:** چند میز/شعبه و برچسب‌ها.
7. **افق انتشار:** Staging بعد از فاز ۱+۲ برای بازخورد زودهنگام، یا یک‌جا پس از فاز ۴؟

---

## ۱۵) برنامهٔ انتشار

1. ✅ `feature/customer-club-qr` → PR #205 به `develop` با CI سبز (run `47667430123`) و squash merge روی `e344c5c1`.
2. ✅ بسته‌سازی Staging از `develop` (run `47668005154`)؛ SHA بستهٔ `deploy/staging` = `4ce8b7b1cd1efc6f842da7d0038a730494b43d82`.
3. ✅ اعمال همین بسته روی Staging انجام شد: `release.json` مقدار `e344c5c1…` و run `47668005154` را نشان می‌دهد و `GET /api/v1/club/config` فعال است؛ روشن‌کردن باشگاه از تب ادمین و QC رفتاری باقی است.
4. ⏸ Promotion دستی همان بسته به Production **فقط با تأیید صریح مالک**؛ Production فعلاً فریز است و هیچ اقدامی روی آن انجام نشده.
5. پس از انتشار، باشگاه با Feature Flag خاموش می‌ماند و ماژول‌ها یکی‌یکی روشن می‌شوند.

---

## ۱۶) خارج از محدودهٔ این گزارش

- برنامهٔ وفاداری امتیازی/کیف پول (امتیاز، سطح‌بندی) — در ویدیو نیست.
- اپلیکیشن موبایل بومی.
- یکپارچگی با POS بیرونی یا باشگاه‌های دیگر.
- کمپین‌های چندکاناله (واتساپ/اینستاگرام).
- مدل هوش مصنوعی اختصاصی/آموزش مدل.

این موارد در صورت نیاز، فاز جدا خواهند داشت.

---

## ۱۷) وضعیت نهایی انتشار (۲۰۲۶-۱۲-۰۶، عصر)

| مورد | مقدار / وضعیت |
|---|---|
| PR | [#205](https://github.com/telar-lab/otragh/pull/205) — squash merge شد |
| SHA ادغام در `develop` | `e344c5c1dd0bf668ac92e7794bcce298f3b00d5d` |
| CI روی SHA سرشاخه | run `47667430123` — موفق |
| بستهٔ Staging | run `47668005154` — موفق؛ SHA بسته `4ce8b7b1cd1efc6f842da7d0038a730494b43d82` |
| وضعیت اعمال روی Staging | **اعمال شد**؛ `release.json` = `source_commit e344c5c1…`، run `47668005154`، و `/api/v1/club/config` پاسخ ۲۰۰ می‌دهد |
| بلاکر | ندارد؛ فقط روشن‌کردن باشگاه از تب ادمین (`is_enabled`) و ساخت کیوآر باقی است (`config.enabled = false` تا آن زمان) |
| Production | فریز؛ هیچ deploy، dispatch، promotion، migration یا تغییر env انجام نشد |

**گام بعدی مالک:** در پنل ادمین استیجینگ، تب «باشگاه مشتریان» را باز کنید و دکمهٔ وضعیت را از «باشگاه خاموش است» به «باشگاه فعال است» تغییر دهید؛ سپس در بخش «کیوآر کدها» یک کیوآر بسازید. بعد از آن QC رفتاری مسیرهای عمومی انجام می‌شود.

**بازگشت:** باشگاه با `club_settings.is_enabled = false` خاموش است؛ هر دو migration تابع `down()` دارند و بازگشت شاخهٔ انتشار به commit قبلی `deploy/staging` بستهٔ پیشین را برمی‌گرداند.
