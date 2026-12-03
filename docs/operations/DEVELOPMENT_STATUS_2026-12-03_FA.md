# گزارش وضعیت توسعه و تحویل Otragh

**تاریخ Snapshot:** 2026-12-03  
**مخزن:** `telar-lab/otragh`  
**شاخه تغییر جاری:** `fix/snappfood-online-provider-payment`  
**SHA کد اصلاحی PR #139:** `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8`  
**توجه:** پس از ثبت این Snapshot، چند Commit مستندسازی روی همان Branch ایجاد شده‌اند؛ SHA کد اصلاحی با SHA نهایی مستندات/Branch یکی نیست.  
**PR پیاده‌سازی:** [#139 — Record Snappfood POS orders as Online / Snappfood and Paid](https://github.com/telar-lab/otragh/pull/139) — ادغام‌شده در Develop  
**وضعیت ادغام:** ادغام شد؛ Squash merge commit برابر `63b332c7951352935e8dabce42a968812a022fc0`  
**وضعیت انتشار:** هیچ انتشار جدیدی انجام نشده است
**Merge commit مربوط به PR #139 در Develop:** `63b332c7951352935e8dabce42a968812a022fc0`  
**CI نهایی PR:** Run #47031543591 روی SHA `3d27313447e66a4c6341d957efbd9f763d5c7f38` — PASS

> این گزارش Snapshot شواهد مخزن و GitHub است. CI سبز، Merge، بسته Staging و QC Runtime چهار رویداد جداگانه‌اند و نباید به‌جای یکدیگر گزارش شوند.

---

## 1. خلاصه اجرایی

تمرکز توسعه فعلی، اصلاح قرارداد مالی سفارش‌های POS اسنپ‌فود و سپس تکمیل Release Integrity و پذیرش Staging است. کارهای توسعه‌ای جدید نباید پیش از عبور از این گیت مالی/انتشار به‌صورت موازی و پراکنده شروع شوند.

تصمیم قطعی مالک محصول برای Snappfood:
- سفارش در POS با نشانگر منبع Snappfood مشخص می‌شود.
- روش پرداخت سفارش `online` است.
- Provider پرداخت `Snappfood` ثبت می‌شود.
- چون مشتری هنگام ثبت سفارش در پلتفرم اسنپ‌فود پرداخت کرده، فاکتور از همان لحظه Paid است.
- واریز دوره‌ای پلتفرم به پذیرنده، تسویه پلتفرم با کسب‌وکار است؛ نه پرداخت دوم مشتری و نه تأیید دستی هر فاکتور.
- سوابق قدیمی Snappfood با `card_to_card` نباید به‌صورت خودکار تغییر یا backfill شوند.

## 2. وضعیت PR #139 و شواهد CI

PR #139 روی شاخه `fix/snappfood-online-provider-payment` و بر مبنای Develop ایجاد شد و در 2026-12-03 با Squash merge commit `63b332c7951352935e8dabce42a968812a022fc0` در Develop ادغام شد.

### تاریخچه آخرین بررسی

| SHA بررسی‌شده | نتیجه | شواهد |
|---|---|---|
| `d493b59c...` | Failed | Pint یک مورد قالب‌بندی در `UpdateAdminOrderRequest.php` گزارش کرد. |
| `813394d15e25fec19a30f8f64cf050a7ee198ef4` | Failed | Pint موفق شد؛ PHPStan شرط منطقی زائد `|| $sourceChanged` را تشخیص داد. |
| `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8` | شرط PHPStan اصلاح شد | شرط زائد حذف شد؛ اجرای کامل بعدی به تست‌های Backend رسید. |
| `aaded9aa0eaf60faf0c7f0d9eaf5e918421360ba` | Failed — Run #47030135798 | Type-check، 110 تست فرانت‌اند، Build، Pint و PHPStan موفق؛ 345 تست Backend موفق و یک تست `InvoiceSmsTest` به‌علت fixture قدیمی Snappfood با `card_to_card` ناموفق شد. دو گیت MySQL/InnoDB به‌علت توقف زودهنگام اجرا نشدند. |
| `f778e28d5a585d48ee4ef3239bf398f57eddcd20` | اصلاح تست | fixture تست پیامک فاکتور Snappfood به `online` تغییر کرد؛ اجرای CI نهایی روی HEAD بعد از مستندسازی باید بررسی شود. |
| `52c4bd621755d61de7c637cfc59cf441d4430b8b` | **PASS — Run #47030871993** | Type-check و Build فرانت‌اند موفق؛ 110 تست فرانت‌اند؛ Pint و PHPStan موفق؛ 346 تست Backend با 2122 assertion؛ MySQL/InnoDB idempotency: 4 تست / 22 assertion؛ payment reservation concurrency: 1 تست / 9 assertion؛ همه مراحل موفق. |
| `3d27313447e66a4c6341d957efbd9f763d5c7f38` | **PASS — Run #47031543591** | CI کامل روی آخرین PR head قبل از Merge؛ تمام مراحل و هر دو گیت MySQL/InnoDB موفق. PR با merge commit `63b332c...` در Develop ادغام شد. |

برای SHA قبلی `813394d...` شواهد زیر ثبت شده است:
- Frontend Type-check: موفق
- Frontend Unit Tests: تعداد 110 تست، 110 موفق، صفر ناموفق
- Production Frontend Build: موفق
- Pint: 387 فایل، موفق
- PHPStan: ناموفق به علت شرط منطقی زائد در فایل درخواست ویرایش سفارش ادمین
- دو گیت MySQL/InnoDB به دلیل توقف زودهنگام Job اجرا نشدند.

اجرای نهایی کامل روی SHA `52c4bd621755d61de7c637cfc59cf441d4430b8b` در Run #47030871993 با نتیجه PASS تمام شد: 110 تست فرانت‌اند، 346 تست Backend / 2122 assertion، Pint، PHPStan، Build، Type-check، گیت MySQL/InnoDB مربوط به Idempotency (4 تست / 22 assertion) و گیت Payment Reservation Concurrency (1 تست / 9 assertion) همگی موفق شدند. این نتیجه فقط CI همان SHA را تأیید می‌کند؛ Merge، بسته Staging، انتشار و Runtime QC هنوز رویدادهای جداگانه‌اند.

### گیت‌های باقی‌مانده پس از Merge PR #139

1. PR #139 با CI کامل PASS و Review داخلی Squash-merge شده است؛ merge commit `63b332c...` در Develop قرار دارد.
2. Source SHA دقیق Develop را به‌عنوان Release candidate ثبت و Package Staging را از Workflow رسمی بسازید.
3. Preflight فقط‌خواندنی، ثبت Package/Source SHA و تأیید مالک برای همان SHA را انجام دهید؛ سپس انتشار مجاز و QC کنترل‌شده.
4. Runtime QC باید ثبت دقیق یک Payment، Provider، مبلغ، Paid-at، Audit و Idempotency را تأیید کند.
5. Cash، Card Reader، Zibal Verify و Public Card-to-Card `pending_review` در Staging بدون Regression تأیید شوند.

## 3. وضعیت شاخه‌ها و Release

- شاخه توسعه اصلی: `develop`
- نقطه مبنای شاخه اصلاح Snappfood: `0dc325f4667f216baafd54f49d9c7e502149ab84`
- Source SHA بسته Staging ثبت‌شده در Snapshot قبلی: `39b326690feca1e9cc8b03f81d476cf6f2890d34`
- بسته Staging فعلی شامل اصلاح PR #139 نیست.
- گزارش Runtime PASS مورخ 2026-12-01 مربوط به بسته قبلی است و برای Source/Package جدید اعتبار خودکار ندارد.
- PR #32 از Develop به Main همچنان مسدود است؛ ابتدا باید اختلاف تاریخچه و Commitهای منحصربه‌فرد Main بررسی و تصمیم‌گیری شود.
- Issue #138 برای انتقال کنترل‌شده صفحه QR با مسیر `/255` به Develop باز است؛ مسیر `/256` که مالک حذف آن را خواسته، نباید بازگردد.

**هیچ Workflow انتشار، Deployment، Migration، تغییر Secret یا عملیات روی Production در این مرحله انجام نشده است.**

## 4. اولویت‌های توسعه

### P0 — Release Integrity و تکمیل پذیرش Staging

1. PR #139 ادغام شده است؛ Develop HEAD فعلی را به‌عنوان کاندید Staging دقیق ثبت کنید.
2. ساخت بسته Staging از Develop با Workflow رسمی و ثبت Source/Package SHA و Manifest؛ سپس Preflight فقط‌خواندنی و تأیید مالک برای همان SHA.
3. انتشار Staging فقط با مجوز صریح و اجرای QC ماتریسی POS، Snappfood، Cash/Card Reader، Zibal، Payment Links، حساب مشتری، نشست، SMS و مسیرهای محافظت‌شده.
4. تعیین تکلیف Issue #138 و حفظ دقیق مسیر `/255`؛ مسیر `/256` نباید بازگردد.
5. جلوگیری از Merge عجولانه PR #32 تا حل Divergence شاخه Main.
6. ثبت شواهد PASS/FAIL/BLOCKED/NOT RUN در Issueها و ماتریس QC.

### P1 — آمادگی Production، فقط پس از Staging PASS

- رفع و پذیرش باقی‌مانده‌های امنیتی، نشست، پرداخت، پیامک و گزارش‌ها.
- تکمیل Branch Rules/Required Checks از طریق مالک/ادمین و راستی‌آزمایی واقعی Issue #39.
- تهیه برنامه Rollback، Backup/Restore و پایش قبل از هر تصمیم انتشار.
- Production فقط با مجوز مستقل و موردی مالک قابل بررسی است.

### P2 — تثبیت و Productization

- کاهش بدهی فنی و تثبیت مسیرهای پرتکرار POS، سفارش، فاکتور، مشتری و گزارش.
- استانداردسازی Onboarding، تنظیمات هر کسب‌وکار، Feature Flags، پشتیبانی و مستندات تحویل.
- حفظ معماری Modular Monolith + Laravel API + React/TypeScript SPA و مدل Single-tenant per deployment؛ بازنویسی یا Multi-tenant بدون ADR و نیاز اثبات‌شده در اولویت نیست.

### P3 — Inventory & Purchasing Intelligence

- طراحی مدل مواد اولیه، رسپی/مصرف، خرید، موجودی و ضایعات با فرض‌های قابل مشاهده.
- اتصال فروش ثبت‌شده به برآورد مصرف، بدون وانمودکردن دقتی که داده عملیاتی پشتیبانی نمی‌کند.
- پیشنهاد خرید و آماده‌سازی با تأیید مدیر؛ هیچ سفارش خرید خودکار بدون تأیید انسانی.

### P4 — AI Operations

- گزارش روزانه و تحلیل روند، پیش‌بینی و پیشنهادهای قابل توضیح.
- پیش‌نویس محتوا و کمپین؛ انتشار یا ارسال بیرونی فقط با تأیید انسانی و Audit.
- توسعه AI پس از تثبیت داده‌ها و فرایندهای پایه، نه به‌عنوان جایگزین آن‌ها.

### P5 — Scale

- تکرار استقرار برای چند مشتری مستقل و خودکارسازی Onboarding، Upgrade، Backup و Monitoring.
- بررسی Multi-tenant فقط در صورت اثبات نیاز تجاری و با ADR مستقل.

## 5. ماتریس مهم Issueها

| Issue | موضوع | وضعیت کلی |
|---|---|---|
| #139 / #31 | طبقه‌بندی پرداخت Snappfood | اصلاح در PR؛ CI/Review/Merge و سپس Staging QC باقی است |
| #138 | حفظ QR landing page `/255` | باز؛ پیش‌نیاز ادغام امن با Main |
| #32 | Develop → Main | مسدود؛ Divergence باید بررسی شود |
| #33 | انتشار Develop به Staging و QC کامل | Release gate؛ نیازمند SHA دقیق و تأیید مالک |
| #82 | وضعیت پرداخت POS | کدهای Cash/Card Reader یکپارچه؛ QC ماتریسی باقی است |
| #37 / #56 | Zibal و Payment Links | پیاده‌سازی یکپارچه؛ Sandbox QC باقی است |
| #41–#43 / #49–#51 / #115 | Payment Core و Callback | کد یکپارچه؛ QC چرخه کامل و هم‌زمانی باقی است |
| #79 | POS Draft lifecycle | بخش عمده کد یکپارچه؛ QC بازیابی/Reset/Logout باقی است |
| #83 | حساب مشتری و چرخه فاکتور/پرداخت | بخشی یکپارچه؛ QC جزئیات فاکتور، نشست و جداسازی مشتری باقی است |
| #30 / #36 | پیامک فاکتور | مسیر و سرویس نیازمند QC کنترل‌شده؛ Bulk SMS خارج از Scope |
| #20–#23 | نشست و Rate Limit / OTP | کدهای اصلی یکپارچه؛ QC عملیاتی/امنیتی باقی است |
| #97 / #109 / #111 / #114 | ویرایش فاکتور، Checkout و Routing | اصلاحات کد یکپارچه؛ پذیرش Staging باقی است |
| #39 | Branch Protection | نیازمند اقدام مالک/ادمین و راستی‌آزمایی |
| #6 | کمپین پیامکی | طبق تصمیم مالک Deferred؛ مانع Release فعلی نیست |

این جدول خلاصه است؛ وضعیت پذیرش هر مورد باید با Issue و [ماتریس QC](../release/STAGING_QC_ISSUE_MATRIX.md) تطبیق داده شود.

## 6. محدودیت‌های ایمنی غیرقابل‌تخطی

- `deploy/production`، دامنه Production، DB، cPanel، Cron و Secretهای Production: **FROZEN / NO TOUCH**.
- هیچ پرداخت واقعی، ارسال کمپین/Bulk SMS، Migration یا اصلاح دستی داده مالی تاریخی در این مرحله انجام نشود.
- Snappfood legacy `card_to_card` backfill یا reconcile نشود.
- Zibal فقط در Sandbox/Mock و با تأیید قطعی محیط تست بررسی شود.
- SMS فقط تست تراکنشی و operator-initiated با شماره تست تحت کنترل مالک؛ هیچ ارسال واقعی بدون مجوز جداگانه.
- تأیید Release فقط برای SHA دقیق معتبر است؛ با تغییر SHA باید Preflight و تأیید مربوط به همان SHA تکرار شود.
- CI Green به معنی Staging Verified یا Production Ready نیست.

## 7. مرجع و نگهداری گزارش

- [Product Operating Model](PRODUCT_OPERATING_MODEL_FA.md)
- [Staging QC Issue Matrix](../release/STAGING_QC_ISSUE_MATRIX.md)
- [Staging QC Runbook](STAGING_QC_RUNBOOK_FA.md)
- [Payment Release Handoff](../payments/STAGING_RELEASE_HANDOFF.md)
- [Payment System](../PAYMENT_SYSTEM.md)
- [AI Context](../AI_CONTEXT.md)
- [Changelog](../CHANGELOG.md)

هر به‌روزرسانی بعدی باید تاریخ، Branch، SHA، PR، نتیجه CI دقیق، وضعیت Staging و اقدام بعدی را ثبت کند. Snapshotهای قدیمی حذف نشوند؛ با گزارش جدید جایگزین مفهومی شوند.
