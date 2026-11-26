# Otragh — Payment Release & Staging Handoff

**آخرین بازبینی:** 2026-11-26  
**وضعیت:** کد در `develop` ادغام شده؛ انتشار و تست Runtime روی Staging هنوز انجام/تأیید نشده است.  
**مخاطب:** تمام AI Agentها، توسعه‌دهندگان و مسئولان انتشار Otragh.

> این سند مرجع وضعیت فعلی پرداخت و انتشار Staging است. هر Snapshot قدیمی‌تر درباره Payment Link، Zarinpal، PRهای قبلی، SHA شاخه‌ها یا وضعیت Deploy با این سند جایگزین می‌شود. قبل از هر اقدام، SHAها و Workflowها را دوباره از GitHub بخوانید.

## 1. وضعیت قطعی GitHub

- Repository: [telar-lab/otragh](https://github.com/telar-lab/otragh)
- PR تجمیعی پرداخت: [PR #64](https://github.com/telar-lab/otragh/pull/64) — **Merged** به `develop` در 2026-11-26.
- Merge commit مربوط به ادغام قابلیت پرداخت PR #64 در `develop`: `2b96125e263c7afecf18331200bf3d73c093ff8f`. پس از آن commitهای مستندسازی برای ثبت همین handoff و اتصال آن به راهنمای Agentها روی `develop` اضافه شده‌اند؛ برای آخرین HEAD همیشه GitHub را تازه‌خوانی کنید.
- PR head که CI روی آن اجرا شد: `088ba9824753c20b1ddffe5eb03cc821c817442a`.
- CI run: [45876253668](https://github.com/telar-lab/otragh/actions/runs/45876253668) — موفق.
- شواهد CI روی PR head: Backend 278 tests / 1445 assertions؛ MySQL 8.4 / InnoDB concurrency: 1 test / 9 assertions؛ frontend lint/type-check/unit/build، secret scan، Pint/PHPStan و migration fresh/rollback موفق.
- این شواهد، **CI روی PR head** هستند؛ آن‌ها را با تست Runtime روی Staging یکی ندانید.
- HEAD فعلی `deploy/staging`: `888e71cf0189b6a6fb0aa6d7159a288c26c2183e`.
- Release manifest فعلی Staging به Source Commit قدیمی `310d7d9d2572044cfaf4e7c94f589b231003855a` اشاره می‌کند (build run قبلی: `45221997249`, زمان ساخت: 2026-11-23 16:57:17 UTC).
- نتیجه: Release جدید پرداخت هنوز روی Staging منتشر نشده است. تست واقعی درگاه، callback، فاکتور و کارت‌به‌کارت روی Staging هنوز تأیید نشده است.

## 2. دامنه قابلیت پرداخت Merge شده

PR #64 مجموعه تغییرات پرداخت قبلی (#48، #52، #54 و #57) را یکپارچه کرده است:

- **Zibal تنها درگاه آنلاین فعال/مورد پشتیبانی این دامنه است. Zarinpal در این پیاده‌سازی درگاه فعال نیست.**
- مبلغ سفارش از داده معتبر سمت سرور گرفته می‌شود؛ تبدیل تومان به ریال در adapter زیبال انجام می‌شود.
- تسویه آنلاین فقط بعد از Verify سمت سرور و تطبیق مبلغ/وضعیت معتبر انجام می‌شود؛ callback یا Inquiry به‌تنهایی اثبات پرداخت نیست.
- برای هر سفارش رزرو پرداخت یکتا و کنترل درخواست‌های تکراری/هم‌زمان وجود دارد.
- callback inbox پایدار، backoff و مسیر بررسی دستی برای وضعیت‌های مبهم وجود دارد.
- Payment Link عمومی فاکتور، امکان انتخاب روش پرداخت و مسیرهای کارت‌به‌کارت پیاده‌سازی شده‌اند.
- ثبت رسید کارت‌به‌کارت فقط `pending_review` ایجاد می‌کند؛ فقط مدیر مجاز پس از بررسی می‌تواند آن را تأیید کند. ارسال رسید به معنی تسویه نیست.
- SMS فاکتور/لینک فقط با اقدام صریح اپراتور ارسال می‌شود؛ ایجاد سفارش یا فاکتور نباید خودکار SMS بفرستد.
- هیچ پرداخت واقعی یا SMS واقعی در CI اجرا نشده است.

## 3. چرا انتشار هنوز انجام نشده؟

Workflow بک‌اند در `.github/workflows/backend-cpanel.yml` انتشار Staging را به‌صورت دستی انجام می‌دهد:

- در نسخه فعلی `develop`، Trigger برابر `workflow_dispatch` است.
- Job فقط وقتی اجرا می‌شود که ref انتخابی دقیقاً `develop` باشد.
- خروجی به `deploy/staging` منتشر می‌شود.
- نسخه workflow روی `develop` برای build این feature flagها را فعال می‌کند: `VITE_PAYMENT_LINKS=true`, `VITE_ONLINE_PAYMENT=true`, `VITE_CARD_TO_CARD=true` و `VITE_SNAPFOOD_FIELDS=true`.
- فایل workflow روی شاخه پیش‌فرض `main` نیز وجود دارد، اما محتوای آن با نسخه `develop` یکسان نیست و build آن flagهای پرداخت را فعال نمی‌کند. هنگام اجرای دستی، در Branch dropdown حتماً `develop` انتخاب شود؛ اجرای workflow روی `main` انتشار موردنظر این کار نیست.
- لینک مستقیم: [Backend CI and cPanel release](https://github.com/telar-lab/otragh/actions/workflows/backend-cpanel.yml).

پس از انتشار شاخه `deploy/staging`، poller سمت cPanel طبق اسکریپت `ops/cpanel/poll-and-deploy-backend.sh` هر دقیقه شاخه را fetch و fast-forward می‌کند و `deploy-backend.sh` را اجرا می‌کند.

## 4. پیش‌بررسی دیتابیس (Q1–Q6) — هیچ مقداری را حدس نزنید

فایل‌های مرجع:
- `docs/deployment/CPANEL_BACKEND.md`
- `backend/app/Console/Commands/ValidateEnvironment.php`
- `backend/app/Support/EnvironmentValidator.php`
- Migration: `backend/database/migrations/2026_11_26_000001_add_payment_d1_lifecycle_columns.php`

گیت انتشار قبل از اجرای Migration به موارد زیر نیاز دارد:

- `OTRAGH_DB_PREFLIGHT_APPROVED=true`
- `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact 40-character deploy/staging HEAD SHA>`
- `OTRAGH_DB_PREFLIGHT_Q1` تا `OTRAGH_DB_PREFLIGHT_Q6` همگی غیرخالی باشند.
- `OTRAGH_DB_PREFLIGHT_Q2` باید دقیقاً رشته `0` باشد.

**یافته مهم درباره Qها:**
- مستند Deployment می‌گوید Q1 تا Q6 باید از «owner's preflight record» گرفته شوند.
- در کد اعتبارسنجی، برای Q1 و Q3 تا Q6 فقط non-empty بودن enforce شده است؛ تعریف معنایی/مقدار مورد انتظارشان در فایل‌های بررسی‌شده Repository مشخص نشده است.
- Q2 دقیقاً باید `0` باشد. Migration پرداخت نیز وجود چند پرداخت فعال برای یک سفارش را با پیام «Q2 must be zero» متوقف می‌کند. Migration همچنین حالت وجود هم‌زمان یک پرداخت Paid و یک پرداخت Active برای همان سفارش را جداگانه رد می‌کند.
- بنابراین Agentها حق ندارند Q1 یا Q3–Q6 را با مقادیر ساختگی پر کنند یا Q2 را بدون بررسی دیتابیس صفر فرض کنند. باید preflight record اصلی/شواهد دیتابیس از منبع مجاز سرور به دست آید.
- این مقادیر و خروجی‌های دارای اطلاعات دیتابیس نباید در GitHub، Notion عمومی، Issue یا چت ذخیره شوند. فقط نتیجه sanitized و تأییدشده ثبت شود.

گیت SHA به یک Release خاص متصل است. مقدار `OTRAGH_DB_PREFLIGHT_RELEASE_SHA` باید با HEAD دقیق `deploy/staging` پس از انتشار همان Release برابر باشد. SHA را از روی `develop` حدس نزنید.

اگر preflight رد شود، اسکریپت قبل از Migration و قبل از انتشار کد/asset جدید متوقف می‌شود. چون poller هر دقیقه retry می‌کند، ممکن است خطای preflight در لاگ‌ها تکرار شود تا تنظیم درست شود؛ این retry به معنی deploy موفق نیست.

**محدودیت دسترسی:** GitHub/Notion connector به فایل private `.env` هاست یا دیتابیس Staging دسترسی ندارد. هیچ مقدار server-side از این نشست خوانده یا تغییر داده نشده است. Root `AGENTS.md` نیز تغییر مستقیم Agent روی سرور، دیتابیس یا `.env` را ممنوع می‌کند.

## 5. تنظیمات پرداخت و پیامک Staging

- طبق `backend/config/services.php` و `docs/deployment/CPANEL_BACKEND.md`، خارج از Production در صورت نبود Merchant ID، مقدار sandbox پیش‌فرض Zibal برابر `zibal` است. برای تست باید callback URL به آدرس Staging اشاره کند: `https://dev.otragh3.ir/api/v1/payments/zibal/callback`.
- `SMSIR_PAYMENT_LINK_TEMPLATE_ID=548987` قبلاً توسط مالک برای این قابلیت تأیید شده است؛ اما تنظیم بودن آن روی سرور Staging از طریق Repository قابل اثبات نیست.
- placeholderهای قالب SMS نیز باید قبل از هر ارسال واقعی با پنل/قالب تأیید شوند.
- SMS واقعی فقط با اجازه جداگانه مالک و روی شماره تحت کنترل مجاز است. تا آن زمان هیچ SMS ارسال نشود.
- کارت‌به‌کارت در Backend به‌صورت پیش‌فرض غیرفعال است. فعال‌سازی Staging نیازمند اطلاعات بانکی صحیح در private env همان محیط است؛ اطلاعات کارت/شبا/حساب هرگز در چت یا Git ثبت نشود. در صورت عدم پیکربندی، این روش باید غیرفعال بماند.
- هیچ‌کدام از تنظیمات بالا به معنی مجوز فعال‌سازی یا تغییر Production نیست.

## 6. مانع باقی‌مانده: Reconciliation Scheduler

- Commandهای reconciliation و review وجود دارند و dry-run پیش‌فرض دارند.
- `backend/routes/console.php` فعلی فقط prune کردن OTP را schedule می‌کند؛ Reconciliation پرداخت زمان‌بندی نشده است.
- Issue #26 قبلاً برای این وابستگی ثبت شده و باید پیش از ادعای آمادگی کامل Payment Core تعیین تکلیف شود.
- تا زمان تکمیل Scheduler و اثبات اجرای زمان‌بندی‌شده/Queue در Staging، recovery خودکار callbackهای ناموفق اثبات نشده است.
- وضعیت نامشخص نباید خودکار Paid یا Failed شود. عملیات بررسی/اصلاح باید دستی، دارای دلیل و Audit باشد.

## 7. برنامه QC روی Staging (پس از عبور امن از preflight)

1. تأیید Release manifest و SHA منبع؛ اطمینان از اینکه سایت Staging دقیقاً همان Release را اجرا می‌کند.
2. Smoke test صفحه فاکتور و نمایش گزینه‌های مجاز پرداخت.
3. تست شروع Zibal با sandbox، redirect، callback و Verify؛ تطبیق مبلغ و وضعیت سمت سرور.
4. تست callback تکراری، درخواست هم‌زمان، timeout، خطای Provider و وضعیت unknown؛ اطمینان از عدم تسویه اشتباه.
5. اجرای فقط dry-run برای reconciliation و review commandها؛ اجرای عملیاتی فقط با مجوز صریح و دلیل/Audit.
6. کارت‌به‌کارت فقط در صورت تنظیم امن اطلاعات بانکی Staging: ثبت رسید، مشاهده مدیر، رد و تأیید؛ رد/ثبت رسید نباید سفارش را Paid کند.
7. بررسی اینکه هیچ SMS خودکاری بعد از ساخت سفارش/فاکتور ارسال نمی‌شود. ارسال SMS تستی نیازمند مجوز جداگانه است.
8. تست عدم نشت اطلاعات حساس، دسترسی مدیر به رسید، و مسیرهای عمومی فاکتور.
9. ثبت نتیجه هر مورد در Issue/PR و گزارش Staging با SHA و شواهد؛ CI سبز به‌تنهایی QC PASS نیست.

## 8. وضعیت مجوزها و گام بعدی

- `develop`: کد پرداخت Merge شده.
- `deploy/staging`: هنوز Release جدید را ندارد.
- Staging runtime/QC: انجام‌نشده یا تأییدنشده.
- Production: دست‌نخورده؛ هر نوع تغییر ممنوع تا تأیید صریح و جداگانه مالک.
- پرداخت واقعی: ممنوع در این مرحله.
- SMS واقعی: ممنوع مگر با مجوز جداگانه.
- تغییر مستقیم سرور/DB/.env توسط Agent: ممنوع.

**Next step واحد:** ابتدا preflight record اصلی Q1–Q6 و نتیجه sanitized بررسی دیتابیس Staging باید از منبع مجاز سرور بازیابی/تأیید شود؛ سپس با Release SHA دقیق، gate آماده شود و workflow روی ref `develop` اجرا گردد. تا آن زمان انتشار را شروع نکنید.
