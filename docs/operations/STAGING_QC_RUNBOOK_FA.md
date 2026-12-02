# راهنمای QC جامع Staging — Otragh
**نسخه:** 1.0  
**تاریخ مبنا:** 2026-11-29  
**محیط مجاز:** `https://dev.otragh3.ir`  
**محیط ممنوع برای تست:** Production / `https://otragh3.ir`

---

## 1. هدف و قواعد اجرا

این Runbook برای تست پذیرش عملیاتی Release فعلی Otragh است. تست‌ها باید با داده مصنوعی و فقط در Staging انجام شوند. هر سناریو جداگانه PASS / FAIL / BLOCKED / NOT RUN ثبت شود؛ «صفحه باز شد» معادل تأیید کامل قابلیت نیست.

قواعد:
- پیش از تست، `release.json` را بخوانید و Source Commit را ثبت کنید.
- Release مبنا در Snapshot مورخ 2026-11-29:
  - Source Commit: `29e74cef3fafa7098c308b119e90d4ad46bf8213`
  - `deploy/staging` package HEAD: `8f4ac50b2303349a40b05a49fd890275f9128406`
  - Build Run: `46149577343`
- اگر Source Commit یا package SHA با این Snapshot متفاوت بود، این Runbook را بدون تطبیق با Release جدید اجرا نکنید.
- هیچ داده واقعی Production را کپی نکنید.
- نام/شماره/آدرس مصنوعی استفاده کنید؛ شماره‌ای که متعلق به شخص واقعی است وارد نکنید.
- اگر `OTRAGH_SMS_DRIVER=smsir` است، هیچ دکمه ارسال واقعی SMS را نزنید. تست ارسال فقط با Fake/Mock یا پس از مجوز جداگانه و شماره تحت کنترل مالک انجام می‌شود.
- پرداخت فقط با Merchant آزمایشی Zibal و بدون برداشت واقعی مجاز است. اگر sandbox بودن Merchant قطعی نیست، تست پرداخت را BLOCKED ثبت کنید.
- کارت‌به‌کارت تا زمان تأیید پیکربندی امن و تستی Staging غیرفعال بماند. اطلاعات حساب واقعی در چت/سند ثبت نشود.
- هیچ Cron، Scheduler، private `.env` یا Migration را در حین QC تغییر ندهید.
- هیچ SQL تغییردهنده، Reset، Seed یا حذف دستی رکوردها مجاز نیست.
- برای هر FAIL، Issue ایجاد/به‌روزرسانی شود؛ بدون شواهد Issue را نبندید.

## 2. پیش‌شرط‌ها

| کنترل | انتظار |
|---|---|
| دامنه | فقط `dev.otragh3.ir` |
| Release identity | `release.json` با Source Commit دقیق |
| Health | `/up` پاسخ سالم |
| API metadata | `/api/v1/meta` پاسخ معتبر |
| Readiness | فقط با روش مجاز/توکن خصوصی؛ توکن گزارش نشود |
| DB | دیتابیس Staging مستقل، نه Production |
| SMS | Fake/Mock؛ ارسال واقعی ممنوع |
| Payment | Zibal sandbox تأییدشده؛ نه Merchant واقعی |
| Scheduler | خاموش به‌صورت پیش‌فرض |
| Backup | Staging قابل بازیابی؛ Production backup هنوز isolated-restore verified نیست |

## 3. تست‌های Smoke و دسترسی

### QC-01 — Release و سلامت
1. `https://dev.otragh3.ir/release.json` را باز کنید.
2. Source Commit را با Snapshot/Manifest مقایسه کنید.
3. `https://dev.otragh3.ir/up` را باز کنید.
4. `https://dev.otragh3.ir/api/v1/meta` را باز کنید.

انتظار:
- Release identity معتبر و مطابق Artifact؛
- Health پاسخ موفق؛
- API metadata بدون خطای 5xx.

### QC-02 — احراز هویت مدیر
1. صفحه ورود مدیریت را باز کنید.
2. با حساب تست مدیر مجاز وارد شوید.
3. صفحه را Refresh کنید و ماندگاری Session را بررسی کنید.
4. Logout کنید و مسیر محافظت‌شده را دوباره باز کنید.

انتظار:
- ورود موفق؛
- Session معتبر و Same-origin Sanctum؛
- پس از Logout، دسترسی محافظت‌شده رد شود؛
- هیچ Token/Cookie در گزارش یا تصویر نباشد.

### QC-03 — کنترل دسترسی و حریم خصوصی
1. پاسخ‌های عمومی Storefront، Order Detail و Payment Link را بررسی کنید.
2. از نمایش Notes، customer_source، is_snappfood، اطلاعات داخلی سفارش، رسید خصوصی، شماره/اطلاعات بانکی غیرمجاز جلوگیری را بررسی کنید.
3. endpointهای Admin بدون Session معتبر باید 401/403 بدهند.

انتظار:
- داده داخلی فقط از مسیر مجاز Admin؛
- هیچ PII اضافی در صفحه عمومی یا SMS؛
- رسید خصوصی بدون مجوز قابل دریافت نباشد.

## 4. تست فروشگاه، سفارش و POS

### QC-04 — Storefront و Cart
1. صفحه عمومی و منو را باز کنید.
2. دسته‌بندی، موجودی، گزینه‌ها و قیمت را بررسی کنید.
3. یک سبد با داده تست بسازید و مقدار/گزینه/یادداشت را تغییر دهید.
4. Quote/اعتبارسنجی قیمت را بررسی کنید.

انتظار:
- قیمت مرجع از Backend؛
- جمع مبلغ و تخفیف قابل بازتولید؛
- خطای موجودی/قیمت به‌درستی نمایش داده شود؛
- هیچ Order تکراری با Retry ساخته نشود.

### QC-05 — POS، سفارش حضوری و سفارش Snappfood
1. یک مشتری مصنوعی با برچسب QC ایجاد کنید.
2. یک سفارش POS با روش Cash و یک سفارش جداگانه با روش Card Reader ثبت کنید؛ انتخاب Card Reader پس از تأیید اپراتور روی دستگاه فیزیکی انجام می‌شود.
3. یک سفارش ورودی از Snappfood را با نشانگر Snappfood ثبت/بررسی کنید؛ روش پرداخت باید `online` و ارائه‌دهنده `Snappfood` باشد.
4. وضعیت سفارش Snappfood باید پس از پرداخت مشتری در Snappfood، Paid باشد؛ منتظر واریز دوره‌ای Snappfood به حساب پذیرنده نمی‌مانیم.
5. برای Snappfood هیچ تأیید دستی کارت‌به‌کارت، دلیل/مرجع بانکی یا PaymentAttempt از نوع Reconcile اجرا نکنید.
6. مسیر عمومی Payment Link با روش Card-to-Card را جداگانه بررسی کنید؛ ارسال رسید مشتری باید تا تأیید مجاز اپراتور `pending_review` بماند.

#### پیش‌نویس POS و بازیابی پس از Refresh
1. مشتری QC را انتخاب کنید و حداقل دو قلم به سبد اضافه کنید.
2. تخفیف، روش پرداخت، نوع تحویل و هزینه ارسال را تنظیم کنید.
3. صفحه را Refresh کنید؛ مشتری، اقلام/تعدادها و تمام مقادیر مؤثر بر درخواست باید بازیابی شوند.
4. در صورت وجود مشتری در فهرست حافظه، بازیابی باید بدون ثبت دوباره مشتری انجام شود؛ اگر در فهرست نبود، جزئیات آن از API دریافت شود.
5. در محیط QC فقط با Cash یا داده آزمایشی سفارش را ثبت کنید؛ یک بار Submit کافی است. سفارش و فاکتور را بررسی و مطمئن شوید موجودی فقط یک بار کم شده است.
6. بعد از موفقیت، Refresh کنید و تأیید کنید پیش‌نویس قبلی دوباره ظاهر نمی‌شود.
7. بین تب‌های Admin جابه‌جا شوید و مطمئن شوید پیش‌نویس تا زمان موفقیت/Reset باقی می‌ماند.
8. Logout کنید و دوباره وارد شوید؛ پیش‌نویس نشست قبلی نباید بازیابی شود. در صورت وجود دو حساب QC، جداسازی پیش‌نویس بین دو مدیر را نیز بررسی کنید.

انتظار:
- Cash مطابق قرارداد جاری ثبت شود؛
- Cash و Card Reader پس از ثبت موفق سفارش و تأیید اپراتور، Paid باشند؛
- سفارش Snappfood با روش online و Provider=Snappfood در زمان پرداخت مشتری Paid باشد؛
- تأیید دستی کارت‌به‌کارت فقط در مسیر عمومی دریافت رسید کاربرد دارد، نه برای سفارش Snappfood؛
- تکرار درخواست، Payment تکراری نسازد؛
- Refresh قبل از Submit، همان کلید Idempotency و همان payload را حفظ کند؛
- بعد از ثبت موفق، پیش‌نویس پاک شود؛
- اطلاعات شخصی مشتری، Token و Cookie در sessionStorage ذخیره نشود؛
- اگر قلمی از منوی فعلی حذف شده باشد، ثبت سفارش ناقص مسدود و پاک‌سازی پیش‌نویس نیازمند بررسی سوابق فروش باشد.

### QC-06 — سفارش‌ها و ویرایش فاکتور
1. لیست سفارش‌ها، جزئیات و Pagination را بررسی کنید.
2. فاکتور تست را باز کنید، اقلام را ویرایش و ذخیره کنید.
3. صفحه را Refresh کنید و Persist شدن تغییرات را بررسی کنید.
4. فاکتور حرارتی را پیش‌نمایش/چاپ آزمایشی کنید (بدون چاپ فیزیکی غیرضروری).

انتظار:
- اقلام و مبالغ پس از Refresh باقی بمانند؛
- تعداد، جمع، تخفیف و وضعیت یکسان باشند؛
- Pagination و Meta با فیلترها هماهنگ باشند.

## 5. پیامک

### QC-07 — Invoice SMS state/history
پیش‌شرط: SMS Driver حتماً Fake/Mock باشد؛ اگر smsir است تست ارسال را متوقف کنید.

1. برای یک سفارش تست، دکمه ارسال فاکتور را یک بار بزنید.
2. وضعیت آخرین تلاش و History را در Admin بررسی کنید.
3. تلاش ناموفق را فقط با Fake failure شبیه‌سازی کنید.
4. تلاش مجدد پس از موفقیت قبلی را با Fake failure شبیه‌سازی کنید.
5. فیلترهای sent و unsent و Pagination را بررسی کنید.

انتظار:
- ارسال فقط پس از کلیک اپراتور؛
- موفقیت Provider در معنای دقیق `accepted/submitted` ثبت شود، نه delivered؛
- تلاش ناموفق قبلی موفق را پاک نکند؛
- Count فقط با موفقیت افزایش یابد؛
- سفارش با سابقه موفق، حتی پس از شکست Retry، در sent باقی بماند؛
- سفارش بدون موفقیت قبلی در unsent باشد.

هیچ SMS واقعی در این سناریو ارسال نمی‌شود.

## 6. پرداخت آنلاین و لینک پرداخت

### QC-08 — Payment Link بدون ارسال SMS
پیش‌شرط: Provider روی Zibal و Merchant آزمایشی تأییدشده باشد. ارسال SMS خاموش بماند.

1. از پنل Admin برای سفارش تست یک Payment Link بسازید.
2. لینک را در مرورگر ناشناس باز کنید.
3. وضعیت‌های معتبر/منقضی/غیرفعال/پرداخت‌شده را با داده تست یا تست خودکار بررسی کنید.
4. اطلاعات عمومی فاکتور را از نظر PII بررسی کنید.

انتظار:
- Token تصادفی و غیرقابل حدس؛
- مبلغ از Backend و فاکتور مرجع؛
- اطلاعات شخصی غیرضروری نمایش داده نشود؛
- لینک بدون OTP قابل استفاده باشد ولی به داده خصوصی دسترسی ندهد؛
- ساخت لینک به‌تنهایی SMS ارسال نکند.

### QC-09 — Zibal Sandbox Round-trip
فقط با Merchant sandbox قطعی:
1. پرداخت آزمایشی از لینک یا Checkout را آغاز کنید.
2. Redirect و Callback را بررسی کنید.
3. نتیجه نهایی را فقط از Verify سمت سرور بگیرید.
4. Callback تکراری و Refresh را بررسی کنید.
5. سناریوی amount mismatch / missing status / timeout را فقط با Mock/Automated tests اجرا کنید.

انتظار:
- Paid فقط پس از Verify معتبر با مبلغ دقیق و status=1؛
- query parameter مرورگر یا Inquiry به‌تنهایی تسویه نکند؛
- callback تکراری idempotent باشد؛
- وضعیت Unknown/Review به‌صورت خودکار Paid/Failed نشود؛
- تراکنش واقعی انجام نشود.

## 7. کارت‌به‌کارت و Reconciliation

### QC-10 — Public Card-to-card Review
فقط در صورت پیکربندی حساب تست غیرواقعی و فعال‌سازی مجاز Staging:
1. یک درخواست کارت‌به‌کارت با رسید مصنوعی ثبت کنید.
2. وضعیت را Pending Review بررسی کنید.
3. با Admin مجاز رسید را مشاهده کنید.
4. مسیر رد و تأیید را در سفارش‌های تست جداگانه بررسی کنید.

انتظار:
- آپلود رسید به‌تنهایی Payment/Paid نسازد؛
- فایل رسید خصوصی باشد؛
- تأیید مدیر مبلغ و سفارش را تطبیق دهد و Audit ثبت کند؛
- رد درخواست Paid نسازد.

### QC-11 — Reconciliation و Scheduler
- Commandهای reconciliation فقط از تست‌های خودکار/Mock و Dry-run استفاده کنند.
- هیچ اجرای واقعی Command با `--confirm` در QC اولیه انجام نشود.
- Scheduler باید خاموش بماند و Cron دستکاری نشود.
- بررسی شود که موارد `review_required` از reconciliation خودکار کنار گذاشته می‌شوند.
- Backoff، freshness، claim lease و attempt cap با CI/MySQL tests پوشش داده شوند.

## 8. گزارش و داشبورد

### QC-12 — Reports
1. گزارش فروش روزانه و بازه زمانی را باز کنید.
2. Cash، POS، Zibal، card_to_card و Pending Review را جداگانه مقایسه کنید.
3. سفارش‌های تست را با مجموع جزئیات تطبیق دهید.
4. خروجی گزارش را در صورت وجود با داده‌های صفحه تطبیق دهید.

انتظار:
- مبلغ Paid و Pending مخلوط نشود؛
- مجموع‌ها با داده سفارش‌ها تطبیق داشته باشند؛
- محدوده تاریخ با timezone `Asia/Tehran` سازگار باشد؛
- داده داخلی/خصوصی به کاربر غیرمجاز نرسد.

## 9. ثبت نتیجه هر تست

برای هر QC Record ثبت شود:
- Release Source Commit و deploy package SHA؛
- زمان و نقش اجراکننده؛
- QC ID؛
- PASS / FAIL / BLOCKED / NOT RUN؛
- مراحل و نتیجه مورد انتظار/واقعی؛
- تصویر یا پاسخ sanitized، بدون PII/Token؛
- Issue مرتبط و لینک؛
- محدودیت/بلاکر و اقدام بعدی.

## 10. گیت خروج از Staging و آمادگی Production

Production فقط وقتی قابل بررسی است که:
- همه سناریوهای P0/P1 مرتبط PASS باشند؛
- هیچ Sev-1/Sev-2 باز یا مغایرت مالی حل‌نشده نباشد؛
- Zibal sandbox round-trip و Card-to-card review (اگر در پکیج فعال است) تأیید شده باشد؛
- SMS واقعی بدون مجوز ارسال نشده باشد؛
- Migration/DB Preflight و Rollback مستند باشد؛
- Backup دیتابیس و Storage کامل، Integrity checked و isolated restore verified باشد؛
- Cron، Queue، Scheduler، Health و Release identity بررسی شده باشند؛
- Production Release SHA دقیقاً همان Artifact تأییدشده Staging باشد؛
- مالک مجوز صریح همان Production Release را صادر کند.

**هیچ‌یک از تست‌های این Runbook مجوز Production محسوب نمی‌شود.**

### QC-13 — POS tender ledger and payment labels (Issue #82)
1. یک سفارش POS Cash و یک سفارش جداگانه POS Card Reader ثبت کنید.
2. بررسی کنید هر سفارش موفق دقیقاً یک Payment ledger با مبلغ دقیق، IRT، `manual_settled` و `paid_at` داشته باشد.
3. همان Idempotency-Key/payload را تکرار کنید و مطمئن شوید Order، حرکت موجودی یا Payment ledger تکراری ایجاد نمی‌شود.
4. یک سفارش Snappfood را با نشانگر Snappfood، روش `online` و Provider `Snappfood` ثبت/بررسی کنید؛ پس از پرداخت مشتری، فاکتور باید Paid باشد.
5. مسیر عمومی Card-to-Card invoice link را جداگانه آزمایش کنید؛ ثبت رسید مشتری باید `pending_review` بماند و فقط تأیید مجاز آن را Paid کند.
6. Sales History، فیلترهای پرداخت، جزئیات سفارش، Dashboard و گزارش‌ها را از نظر تطابق وضعیت و مبالغ بررسی کنید.

No real payment or SMS. No direct database edits. CI and Staging QC are separate evidence; only owner-confirmed Staging results may be marked PASS.

## 2026-11-30 — Latest Develop changes awaiting Staging

PR #85 is merged into Develop at 1988b24070f6a11e9a8b2f6e92b318f18e6f217a. CI run #46386504900 passed all frontend/backend/MySQL gates.

The following QC cases are NOT RUN on the new package yet:
- QC-13 POS Cash/Card Reader manual tender ledger and reports.
- QC-05 POS Draft full lifecycle (only refresh restoration previously owner-observed).
- Customer invoice/account/session matrix CUST-PAY/CUST-INV/CUST-ACC/CUST-SES from docs/qc/CUSTOMER_ACCOUNT_PAYMENT_QC.md.

Do not infer Staging PASS from CI. Deploy through the approved staging workflow only after the owner confirms the Staging backup/preflight and exact release SHA approval. No real payment/SMS. Production remains blocked.


## ثبت تأیید مالک — 2026-11-29

مالک پروژه تأیید کرده است که Backup دیتابیس Staging، Preflight و تأیید SHA دقیق انتشار در Environment خصوصی Staging انجام شده‌اند. این گیت را دوباره از مالک مطالبه نکنید.

- مقدار خصوصی SHA از اتصال فعلی قابل خواندن نیست؛ مقدار آن را حدس نزنید یا در Issue/چت افشا نکنید.
- این تأیید فقط مربوط به Preflight و Release-SHA gate است و به‌تنهایی اثبات نمی‌کند که آخرین HEAD شاخه Develop روی Staging منتشر شده یا QC آن PASS شده است.
- پیش از هر انتشار بعدی، SHA تأییدشده را با SHA دقیق سورس انتشار مقایسه کنید؛ اگر Develop جلوتر رفته باشد، تأیید SHA جدید لازم است.
- Production همچنان نیازمند مجوز جداگانه و صریح مالک است.


## 2026-12-02 — Owner-accepted Snappfood payment lifecycle (Issue #31)

- Admin identifies the order source using the Snappfood checkbox/flag.
- Payment method is `online`; provider is `Snappfood`.
- The customer pays when placing the order through Snappfood, so the invoice is Paid at that point.
- Snappfood's later periodic merchant payout is not a per-order payment confirmation or reconciliation task.
- Do not run the former Snappfood POS card-to-card confirmation/reconciliation QC. That interpretation was superseded by the owner and Issue #31 was closed as accepted.
- Public Card-to-Card invoice-link receipt review remains separate and still requires authorized approval.
- The owner confirms the current Staging behavior is sufficient for the immediate operating need. This is not a Production deployment approval.

### OTP abuse-protection checks (Issue #23)

- Verify the effective shared cache store and lock support without printing environment secrets.
- Exercise normalized phone, hourly and 24-hour phone/IP caps, 60-second cooldown and `Retry-After` responses using mocks/dry-run only.
- Compare admin recovery status and JSON shape for eligible and unknown identifiers; never display or log destination/account-existence data.
- Admin recovery delivery is now queued through the encrypted `SendAdminPasswordOtpJob` for both known and unknown/ineligible accounts; the provider is no longer called inside the HTTP request. The job must recheck the active challenge, admin role, verified phone and normalized destination; dummy challenges (`user_id=null`) must never deliver.
- Before PASS, verify sanitized Staging config (`QUEUE_CONNECTION=database`, `CACHE_STORE=database`), `cache_locks` migration/table, recent Cron worker execution and queue processing. Then compare repeated response-time samples for known/unknown requests on Staging; identical enqueue paths are necessary but not sufficient proof of runtime timing equivalence. Keep BLOCKED until evidence is recorded.
- Do not send a real OTP/SMS without separate owner approval.
