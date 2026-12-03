> ## Addendum عملیاتی و تداوم — 2026-12-03
>
> این Addendum وضعیت اجرایی زنده را ثبت می‌کند؛ سیاست‌های پایه پایین سند همچنان معتبرند، اما SHA و وضعیت‌های تاریخی باید پیش از هر اقدام از GitHub تازه‌خوانی شوند.
>
> - Develop HEAD: `a370bb1fa38a078367f86fb5c0ceee969ed9128c`; Main: `694403f866bbee0032293e263c086481c1d423c3`.
> - Develop/Main: 594 ahead / 11 behind؛ Develop/deploy-staging: 719 ahead / 114 behind؛ Develop/deploy-production: 719 ahead / 103 behind. هیچ Merge مستقیم میان این شاخه‌ها مجاز نیست.
> - PR #139 merged؛ CI نهایی #47031543591 PASS. PR #140 باز اما dirty/non-mergeable است. PR #141 (Head جاری را از GitHub بخوان؛ SHA خودارجاعی در این سند ثبت نمی‌شود) برای مستندات و تداوم مستقل باز است؛ docs-only و بدون اجرای backend-quality CI به علت Path Filter. PR #32 BLOCKED — DO NOT MERGE.
> - Staging package branch HEAD `f5229d19c58882a444b51ea32b587bbda7f8af09` و source manifest `39b326690feca1e9cc8b03f81d476cf6f2890d34` است و تغییر Snappfood را ندارد.
> - Workflow انتشار Staging، artifact را به `deploy/staging` push می‌کند و poller میزبان ممکن است آن را خودکار دریافت کند. قبل از dispatch باید زمان‌بندی poller بررسی شود؛ Preflight فقط‌خواندنی و approval باید به SHA دقیق Package مقید باشند. Validator قبل از اجرای Migration این تطبیق را الزامی می‌کند.
> - هیچ Staging workflow dispatch، deploy، Migration یا Runtime QC جدید در این Snapshot انجام نشده است. Production FROZEN / NO TOUCH.
>
> **قانون پایان تسک:** هر تغییر کد، مستندات، TODO، Prompt یا تصمیم باید در همان تسک با شواهد، Commit SHA، CI، فایل‌های مستندات متأثر، ریسک‌ها و اقدام بعدی ثبت شود. ادامه کار نباید به هیچ گفت‌وگوی مشخصی وابسته باشد.
>
> ---
>
# مدل عملیاتی و راهبرد محصول Otragh
**نسخه:** 1.0  
**تاریخ تصویب:** 2026-11-29  
**وضعیت:** سیاست پایه مصوب برای توسعه فعلی؛ بازنگری فقط با ثبت ADR/تصمیم جدید  
**مالک محصول و کسب‌وکار:** مالک Otragh  
**مخزن مرجع:** `telar-lab/otragh`

---

## 1. تصمیم راهبردی: Otragh چه محصولی است؟

Otragh یک **محصول نرم‌افزاری عمودی (Vertical SaaS/Product)** برای کسب‌وکارهای غذا و رستوران است؛ نه یک ERP عمومی برای همه صنایع.

هسته محصول باید عملیات اصلی این کسب‌وکارها را از یک سامانه یکپارچه پوشش دهد:
- فروشگاه آنلاین، منو، سفارش و پرداخت؛
- صندوق و سفارش حضوری (POS)؛
- مدیریت سفارش، مشتری و کانال‌های فروش؛
- پیامک تراکنشی و ارتباطات مشتری؛
- گزارش‌های فروش، صندوق و مالی؛
- موجودی، خرید و آماده‌سازی؛
- قابلیت‌های هوشمند و AI برای تحلیل و پیشنهاد عملیاتی.

**اصل محصول:** یک هسته پایدار و قابل‌تکرار، با ماژول‌های اختیاری و پیکربندی کنترل‌شده؛ نه شاخه کد اختصاصی و متفاوت برای هر مشتری.

نیازهای صنایع دیگر (مانند املاک، خرده‌فروشی یا خدمات) باید در محصولات/پکیج‌های جداگانه Telar Otragh Lab بررسی شوند. آن‌ها نباید بدون تحلیل دامنه، مدل داده و بازار وارد هسته Otragh شوند.

## 2. استراتژی بازار و تجاری‌سازی

### 2.1 بازار آغازین
- بازار آغازین: کسب‌وکارهای غذا و رستوران در ایران.
- مشتری عملیاتی اولیه: مرغ بریان اتراق.
- ابتدا مسئله واقعی، پایداری، سهولت کار روزانه و ارزش مالی در مشتری اولیه اثبات شود؛ سپس محصول به مشتریان مشابه عرضه شود.
- تا پیش از اثبات تکرارپذیری، از ادعای «محصول آماده برای همه رستوران‌ها» پرهیز شود.

### 2.2 بسته‌بندی محصول
پکیج پایه پیشنهادی:
1. وب‌سایت/فروشگاه و منوی آنلاین؛
2. پنل مدیریت و POS؛
3. سفارش‌ها، مشتریان و کانال‌های فروش؛
4. گزارش‌های پایه و مدیریت صندوق؛
5. پیکربندی برند و تنظیمات کسب‌وکار.

ماژول‌های افزوده:
- پرداخت آنلاین و لینک پرداخت؛
- پیامک تراکنشی/OTP و کمپین‌ها؛
- مدیریت موجودی، مواد اولیه و خرید؛
- گزارش‌های پیشرفته و خروجی‌ها؛
- چندشعبه‌ای؛
- AI و اتوماسیون عملیاتی.

فعال‌بودن هر ماژول باید بر اساس قرارداد، تنظیمات محیط و آمادگی فنی باشد؛ نمایش UI به‌تنهایی به معنای آماده بودن سرویس تجاری نیست.

### 2.3 مدل درآمد
مدل تجاری منتخب:
- هزینه راه‌اندازی، انتقال داده و آموزش (یک‌باره)؛
- حق استفاده/پشتیبانی و نگهداری دوره‌ای؛
- هزینه ماژول‌های افزوده؛
- هزینه‌های شخص ثالث مانند پیامک، درگاه، دامنه، هاست و زیرساخت به‌صورت شفاف و جداگانه.

قیمت عددی تا زمانی که هزینه استقرار، پشتیبانی، زیرساخت و نرخ استفاده واقعی اندازه‌گیری نشده، تثبیت نمی‌شود. هر پیشنهاد قیمت باید شامل محدوده خدمات، محدودیت‌ها، هزینه‌های شخص ثالث، SLA، پشتیبانی و شرایط خروج/تحویل داده باشد.

### 2.4 سفارشی‌سازی
- اولویت با تنظیمات، Feature Flags و ماژول‌های مشترک است.
- Fork اختصاصی یا شرط‌های مشتری‌محور در کد اصلی ممنوع، مگر با ADR و تحلیل هزینه نگهداری.
- درخواست مشتری ابتدا به‌عنوان قابلیت عمومی یا تنظیم اختصاصی طبقه‌بندی شود.
- قابلیت اختصاصی فقط وقتی وارد Core شود که برای چند مشتری هدف ارزش تکرارپذیر داشته باشد.

## 3. معماری محصول و استقرار

### 3.1 انتخاب معماری فعلی
- معماری فعلی به‌صورت **Modular Monolith + API + SPA** حفظ شود.
- Backend Laravel و API مرجع رفتار و قواعد تجاری است؛ Frontend React/TypeScript/Vite مصرف‌کننده API است.
- قرارداد API در `docs/backend/openapi.yaml` نگهداری شود.
- منطق مالی، وضعیت سفارش، اعتبارسنجی، دسترسی و محاسبه مبلغ در Backend canonical است؛ Frontend مرجع مالی نیست.
- فعلاً Microservices، بازنویسی کامل یا تغییر فناوری ممنوع است مگر ADR مبتنی بر هزینه/فایده و نیاز اثبات‌شده وجود داشته باشد.

### 3.2 مدل استقرار مشتریان
**انتخاب فعلی: Single-tenant per deployment**:
- هر مشتری تجاری یک استقرار مستقل و دیتابیس مستقل خواهد داشت.
- فایل‌های آپلود، Secretها، لاگ‌ها و بکاپ هر مشتری جدا باشد.
- هیچ مشتری نباید به DB، Storage، Session یا Secret مشتری دیگر دسترسی داشته باشد.
- نسخه نرم‌افزار از یک کد/Artifact مشترک و قابل ردیابی منتشر می‌شود؛ تفاوت مشتری از Config و ماژول‌های مجاز است، نه Fork کد.

Multi-tenant SaaS فقط پس از اثبات تقاضای چندمشتری، هزینه عملیاتی و نیاز به مدیریت مرکزی بررسی می‌شود. در آن زمان ADR جداگانه برای Tenant Isolation، DB-per-tenant یا shared-schema، billing، migration orchestration و backup/restore لازم است. اکنون افزودن پیچیدگی چندمستاجری به هسته، اولویت ندارد.

### 3.3 قابلیت توسعه
- ماژول‌ها مرز روشن و قرارداد داخلی داشته باشند.
- Migrationها افزایشی، قابل‌آزمون و تا حد امکان سازگار با نسخه قبل باشند.
- Feature Flagها پیش‌فرض خاموش باشند، مگر قابلیت پایه‌ای که آمادگی آن اثبات شده باشد.
- حذف یا تغییر رفتار مالی/داده‌ای نیازمند تست رگرسیون و برنامه Rollback است.

## 4. ساختار تیم و مسئولیت‌ها

این ساختار بر اساس تیم هسته فعلی است؛ نقش‌ها حوزه مسئولیت‌اند و فعلاً نیازی به دپارتمان مجزا نیست.

| حوزه | مسئول اصلی | مسئولیت |
|---|---|---|
| Product Owner / Business Direction | Mohammad Goli Talari | جهت محصول، اولویت و پذیرش نیاز مشتری، برنامه کسب‌وکار، تجربه Frontend |
| Technical Lead / Backend | Amirhossein Movahedi Qolzam | معماری فنی، Backend، DB، امنیت فنی، سرور و بازبینی تغییرات حساس |
| Business Operations / Growth | Sina Alafi | عملیات بازاریابی، هماهنگی SMS و Payment Provider، هاست/سرور و پیگیری عملیات تجاری |
| AI assistants | نقش اجرایی محدود و مستند | تحلیل، طراحی، کدنویسی/تست در Scope مصوب، مستندسازی و Handoff؛ بدون اختیار مستقل Production |

**تفکیک اختیار:**
- تصمیم محصول و اولویت تجاری: Product Owner.
- تصمیم معماری/امنیت فنی: Technical Lead با ثبت ADR در تصمیم‌های اثرگذار.
- تأیید انتشار Production، تراکنش واقعی، هزینه بیرونی و تغییر داده Production: فقط مالک پروژه با مجوز صریح و موردی.
- AI Agent یا ابزار خودکار نمی‌تواند با برداشت از Prompt، مجوزی فراتر از محدوده صریح بگیرد.

## 5. سیستم مدیریت کار

### 5.1 روش اجرا
روش منتخب: **Kanban سبک با تحویل مستمر**، نه Scrum تشریفاتی.
- یک Backlog واحد در GitHub Issues.
- اولویت با ریسک، ارزش مشتری، وابستگی و هزینه تأخیر؛ نه صرفاً قدیمی‌ترین Issue.
- WIP محدود: در هر زمان یک کار اصلی یکپارچه‌سازی/پرداخت/Release؛ کارهای مستقل کم‌ریسک فقط در صورت نداشتن تداخل.
- هر Issue یک Owner، Acceptance Criteria، تست، ریسک و مسیر بازگشت دارد.
- وضعیت‌ها: New → Need info → Ready → In progress → Ready for retest → Closed؛ Blocked باز می‌ماند.
- هر Issue ابتدا در یکی از چهار دسته رسمی پروژه قرار می‌گیرد.

### 5.2 Definition of Ready
تسک زمانی Ready است که:
- مسئله و نتیجه مورد انتظار روشن باشد؛
- Acceptance Criteria قابل‌آزمون باشد؛
- اثر API/DB/Frontend/Provider/Deployment مشخص باشد؛
- داده و دسترسی موردنیاز روشن باشد؛
- تست، ریسک و Rollback تعریف شده باشد.

### 5.3 Definition of Done
تسک فقط زمانی Done است که:
- کد و تست رگرسیون/پذیرش کامل باشد؛
- CI لازم روی SHA دقیق موفق باشد؛
- رفتار Staging در سناریوهای مرتبط تأیید شده باشد؛
- OpenAPI/ADR/Runbook/Changelog مرتبط به‌روز شده باشد؛
- Issue/PR با شواهد و کامنت انگلیسی به‌روز شده باشد؛
- گزارش Notion و Handoff دستیار بعدی ثبت شده باشد؛
- هیچ مورد امنیتی/مالی یا بلاکر حل‌نشده پنهان نمانده باشد.

CI Green به‌تنهایی معادل Staging Verified یا Production Ready نیست.

## 6. سیاست Branch و Release

### 6.1 Branchهای بلندمدت فعلی
| Branch | نقش | قاعده |
|---|---|---|
| `develop` | مرجع یکپارچه‌سازی و Source توسعه | تمام تغییرات کاربردی پس از PR و CI وارد این شاخه می‌شوند |
| `deploy/staging` | Artifact/Package آماده Staging | فقط Workflow رسمی آن را به‌روزرسانی کند |
| `deploy/production` | Artifact تأییدشده Production | فقط Promotion رسمی از SHA بسته‌بندی‌شده Staging |
| `main` | خط تاریخی/سازگاری تا تعیین تکلیف Divergence | فعلاً مرجع Release نیست؛ PR #32 بدون حل Divergence ادغام نشود |
| `deploy/frontend` | مسیر تاریخی Frontend | در توپولوژی cPanel فعلی فعال نیست؛ SPA همراه Backend package می‌شود |

این پنج Ref برای سازگاری و وضعیت فعلی نگه داشته می‌شوند؛ فقط `develop` خط توسعه فعال است. Feature/Fix branches کوتاه‌عمرند و پس از Merge/بستن PR حذف می‌شوند. هدف، کاهش شاخه‌های توسعه موازی و کوچک‌کردن Batchهاست، مطابق توصیه‌های DORA.

### 6.2 مسیر رسمی انتشار
1. تغییر کوتاه‌عمر روی Feature/Fix branch؛
2. PR به `develop` و اجرای CI؛
3. Review و Merge به `develop`؛
4. اجرای دستی Workflow **Backend CI and cPanel release** از `develop`؛
5. ساخت Artifact و Fast-forward به `deploy/staging`؛
6. اجرای کنترل‌شده cPanel Staging deploy فقط پس از Preflight؛
7. بررسی `release.json`، Health/Readiness و QC رفتاری؛
8. تأیید Backup و Restore، بررسی Migration و Rollback؛
9. تأیید صریح مالک برای Production؛
10. اجرای Workflow **Promote staging release to production** با SHA دقیق HEAD شاخه `deploy/staging`؛
11. تأیید `release.json` و Health روی Production و پایش پس از انتشار.

هیچ Merge مستقیم `develop` به شاخه‌های Deploy و هیچ Push مستقیم به `deploy/production` مجاز نیست. `main` بخشی از این مسیر انتشار نیست.

### 6.3 گیت‌های پرداخت و دیتابیس
- پیش از اجرای Migrationهای پرداخت، دو Query فقط‌خواندنی راهنمای مالک روی دیتابیس Staging اجرا شود؛ هر دو count باید صفر باشند.
- `OTRAGH_DB_PREFLIGHT_APPROVED=true` و `OTRAGH_DB_PREFLIGHT_RELEASE_SHA` باید برای همان SHA دقیق بسته‌بندی‌شده `deploy/staging` تنظیم شده باشند.
- SHA منبع `develop` یا مقدار داخل manifest جایگزین SHA بسته‌بندی‌شده Deploy Branch نیست.
- قبل از تغییر Deploy Branch، Cron مربوط به poll/deploy و اثر اجرای خودکار آن باید بررسی شود؛ Migration ناخواسته پیش از Preflight ممنوع است.
- هر دو محیط DB و Storage مستقل دارند؛ هیچ Dump یا داده Production به Staging وارد نشود مگر با فرایند ناشناس‌سازی و مجوز جداگانه.

## 7. سیاست‌های مالی، پرداخت و پیامک

### 7.1 پرداخت آنلاین
- درگاه اصلی محصول: **Zibal**.
- واحد پول داخلی API و محاسبات: تومان؛ تبدیل موردنیاز Provider فقط در مرز Integration انجام شود.
- تنها پاسخ Verify معتبر با مبلغ دقیق و وضعیت پرداخت مستند می‌تواند Payment را Paid کند؛ Redirect یا Query String مرورگر سند پرداخت نیست.
- callbackها idempotent و قابل Audit باشند.
- نتیجه نامشخص، مغایرت مبلغ، refund/reversal یا پاسخ متناقض نباید خودکار Paid/Failed شود؛ به وضعیت Pending/Review و بررسی انسانی منتقل شود.
- Reconciliation محدود، قابل Retry، دارای claim/lease، سقف تلاش و مسیر دستی Auditدار باشد.

### 7.2 کارت‌به‌کارت
- ارسال رسید مشتری به‌تنهایی Payment یا تسویه ایجاد نمی‌کند.
- رسید در وضعیت Pending Review می‌ماند و فقط تأیید مدیر مجاز پس از بررسی می‌تواند Payment Ledger و Paid ایجاد کند.
- در POS نیز انتخاب روش `card_to_card` به‌تنهایی اثبات دریافت وجه نیست؛ وضعیت مالی Pending می‌ماند تا دریافت وجه به‌صورت جداگانه تأیید و ثبت Audit شود.
- این سیاست محافظه‌کارانه برای جلوگیری از ثبت فروش تسویه‌نشده به‌عنوان درآمد قطعی انتخاب شده است.

### 7.3 پیامک
- پیامک تراکنشی فقط با اقدام صریح اپراتور یا رویداد مجاز و مستند ارسال شود.
- ایجاد سفارش/فاکتور به‌تنهایی نباید باعث ارسال ناخواسته SMS پرداخت شود.
- وضعیت `sent` فقط معنای موفقیت پذیرش/ارسال توسط Provider را دارد، نه تحویل قطعی به گوشی، مگر رسید تحویل معتبر موجود باشد.
- کمپین تبلیغاتی، پیامک گروهی و ارسال پرهزینه نیازمند Preview تعداد/هزینه، Dry-run و تأیید جداگانه است.
- هیچ OTP، شماره کامل، متن خصوصی یا Secret در Issue/Notion/گزارش ثبت نشود.

## 8. سیاست AI و اتوماسیون

AI در مرحله اول **Decision Support** است، نه اختیار خودمختار برای اقدام برگشت‌ناپذیر.

اولویت‌های AI:
1. گزارش روزانه قابل توضیح از فروش، سفارش و موجودی؛
2. پیش‌بینی خرید/مواد اولیه با نمایش فرض‌ها و میزان اطمینان؛
3. پیشنهاد آماده‌سازی غذا و ظرفیت روز بعد؛
4. تحلیل رفتار مشتری و پیش‌نویس محتوای بازاریابی؛
5. تولید پیش‌نویس پیام/کمپین و گزارش، با تأیید انسان پیش از ارسال.

ممنوعیت‌ها:
- AI حق تسویه پرداخت، Refund، تغییر مبلغ، حذف داده، تغییر موجودی قطعی یا ارسال پیام بیرونی را بدون تأیید انسانی ندارد.
- هر Action باید Actor، ورودی، زمان، نتیجه و شناسه هم‌بستگی داشته باشد.
- دسترسی AI به PII و داده مالی باید حداقلی، محدود به هدف و ترجیحاً تجمیعی/ناشناس باشد.
- برای هر مدل/ابزار بیرونی هزینه، نگهداری داده و محل پردازش بررسی شود.

## 9. امنیت، داده و تداوم کسب‌وکار

- NIST SSDF به‌عنوان baseline توسعه امن؛ OWASP SAMM برای ارزیابی بلوغ تدریجی؛ DORA برای بهبود تحویل.
- حداقل دسترسی، MFA در حساب‌های حساس، حفاظت Branch/Actions در حد قابلیت پلن، Secret scanning و Dependency audit.
- Secret فقط در محیط امن سرور/GitHub Secret و هرگز در Repository، Chat یا Notion.
- Staging با داده مصنوعی/ناشناس؛ داده مشتری واقعی Production نباید به ابزار AI یا Staging منتقل شود.
- بکاپ کامل شامل DB، Storage/Uploads، کد/Release identity و تنظیمات عملیاتی است؛ SQL download شده به‌تنهایی کافی نیست.
- هر بکاپ قبل از اتکا باید Integrity check و Restore آزمایشی در محیط جداگانه داشته باشد.
- وضعیت بکاپ با عبارت دقیق ثبت شود: not started / downloaded / integrity checked / isolated restore verified.
- Rollback کد، Rollback Migration و Restore داده سه اقدام متفاوت‌اند؛ Restore بکاپ قدیمی روی Production ممکن است پرداخت/سفارش واقعی جدید را حذف کند.
- رخداد امنیتی/مالی باید Issue، زمان، محدوده اثر، شواهد sanitized، اقدام مهار و اقدام اصلاحی داشته باشد.

## 10. معیارهای مدیریت و موفقیت

ابتدا Baseline واقعی جمع‌آوری شود؛ هدف عددی بدون داده واقعی تعیین نشود.

### Delivery / Reliability
- Change Lead Time
- Deployment Frequency
- Change Failure Rate
- Failed Deployment Recovery Time
- دسترس‌پذیری و خطاهای API
- درصد Migrationهای موفق و زمان بازیابی

### Product / Business
- سفارش‌های موفق و نرخ تکمیل Checkout
- خطا/مغایرت پرداخت و زمان تعیین تکلیف Review
- نرخ پذیرش/ارسال SMS و هزینه به‌ازای پیام
- زمان انجام عملیات POS و نرخ خطای اپراتور
- زمان onboarding مشتری جدید
- هزینه زیرساخت و پشتیبانی به‌ازای هر مشتری
- درآمد تکرارشونده، حاشیه سود و ریزش مشتری پس از شروع فروش

## 11. Roadmap منتخب

### P0 — Release Integrity و تکمیل Staging (اکنون)
- بازبینی وضعیت دقیق Release و CI؛
- تکمیل Preflight دیتابیس Staging و بررسی Cron/Poller؛
- تکمیل QC End-to-End: Auth، Storefront، POS، Orders، Customers، Invoice SMS، Payment Links، Zibal Sandbox، Card-to-card Review، Reports، Queue/Scheduler؛
- رفع Bugهای واقعی به‌صورت Issueهای کوچک؛
- تأیید Migration و Rollback؛
- ثبت Release Candidate و شواهد.

### P1 — Production Readiness و انتشار کنترل‌شده
- بکاپ کامل و Restore آزمایشی؛
- بازبینی امنیت، Secret، دسترسی، Cron، Queue، Health و Payment;
- تأیید صریح مالک؛
- Promotion همان Artifact تأییدشده Staging؛
- پایش پس از انتشار و برنامه Rollback.

### P2 — Stabilization و Productization
- رفع اصطکاک‌های روزانه مشتری اولیه؛
- نصب/پیکربندی استاندارد، Onboarding، مستندات کاربری و پشتیبانی؛
- طرح قیمت و قرارداد بر اساس هزینه واقعی؛
- گزارش وضعیت سرویس و Backup برای مشتری.

### P3 — Inventory & Purchasing Intelligence
- مدل مواد اولیه/رسپی و ارتباط فروش با مصرف؛
- خرید و موجودی با دقت/فرض‌های شفاف؛
- پیشنهاد خرید و آماده‌سازی با تأیید مدیر.

### P4 — AI Operations
- گزارش روزانه، پیش‌بینی و پیشنهادهای قابل توضیح؛
- تولید پیش‌نویس محتوا/کمپین؛
- اجرای هر اقدام بیرونی فقط با تأیید انسانی و Audit.

### P5 — Scale
- چند مشتری با استقرار مستقل؛
- اتوماسیون Onboarding، Upgrade، Backup و Monitoring؛
- فقط در صورت اثبات نیاز، طراحی Multi-tenant SaaS و زیرساخت مقیاس‌پذیرتر.

---

## 12. منابع مرجع و رابطه اسناد

- `AGENTS.md`: Delivery Law و محدودیت‌های اجرایی؛
- `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`: پروتکل تحویل بین Agentها؛
- `docs/operations/OWNER_ACCESS_GUIDE_FA.md`: Runbook اقدامات مالک در cPanel؛
- `docs/payments/STAGING_RELEASE_HANDOFF.md`: وضعیت تخصصی پرداخت/انتشار؛
- `docs/backend/openapi.yaml`: قرارداد API؛
- `docs/PAYMENT_SYSTEM.md`: قواعد تفصیلی پرداخت؛
- `docs/PRD.md` و `docs/ROADMAP.md`: نیازمندی و نقشه راه محصول که باید با این مدل و کد جاری همگام نگه داشته شوند؛
- Notion **Otragh — Execution Control & Continuity Log**: وضعیت اجرایی، تصمیمات مالک، بلاکر و Handoff.

این سند سیاست سطح کسب‌وکار و محصول را تعیین می‌کند؛ جزئیات فنی هر Release باید در Runbook و ADR حوزه خودش ثبت شود.


## 13. محدودیت Governance در GitHub خصوصی

مخزن فعلی خصوصی است. در بررسی 2026-11-29، Branch `develop` با `protected=false` مشاهده شد؛ Issue #39 نیز نبود Protection را برای Branchهای عملیاتی ثبت کرده است. مستندات GitHub می‌گویند برخی قابلیت‌های Branch Protection/Required Review در مخازن خصوصی به پلن Pro/Team/Enterprise وابسته‌اند.

سیاست اجرایی:
- مخزن را صرفاً برای فعال‌کردن Protection عمومی نکنید.
- ابتدا پلن و دسترسی واقعی حساب را بررسی کنید؛ اگر Protection برای مخزن خصوصی در دسترس است، Ruleهای متناسب با هر Branch را فعال و با API دوباره‌خوانی کنید.
- اگر فعلاً در دسترس نیست، دسترسی Write را به حداقل افراد لازم محدود کنید، Merge/Deploy را فقط از PR/Workflow مستند انجام دهید، CI را در Workflow انتشار دوباره اجرا کنید و هر bypass را در Handoff ثبت کنید.
- `deploy/production` فقط از Promotion Workflow و SHA دقیق `deploy/staging` به‌روزرسانی شود.
- این کنترل جایگزین کامل Branch Protection نیست؛ Issue #39 تا اعمال و راستی‌آزمایی واقعی قواعد باز می‌ماند.


---

## الحاقیه اجرایی — 2026-12-03

سیاست و اولویت‌های محصول در این سند ثابت می‌ماند؛ وضعیت روزانه اجرا در [گزارش توسعه 2026-12-03](DEVELOPMENT_STATUS_2026-12-03_FA.md) و ماتریس QC ثبت می‌شود.

### وضعیت P0 در این تاریخ
- PR #139 برای اصلاح POS Snappfood روی Branch `fix/snappfood-online-provider-payment` باز و Merge نشده است.
- SHA کد اصلاحی ثبت‌شده: `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8`. CI اجرای قبلی در PHPStan به علت شرط زائد شکست خورد؛ شرط حذف شده و CI کامل روی SHA جاری باید موفق شود.
- اجرای کامل بعدی (Run #47030135798) از Type-check، 110 تست فرانت‌اند، Build، Pint و PHPStan عبور کرد؛ 345 تست Backend موفق و یک fixture قدیمی InvoiceSmsTest با Snappfood `card_to_card` شکست خورد. Fixture در Commit `f778e28...` به Online اصلاح شده؛ CI کامل روی HEAD نهایی باید دوباره PASS شود.
- اجرای نهایی CI روی SHA `52c4bd621755d61de7c637cfc59cf441d4430b8b` (Run #47030871993) کامل PASS شد: 110 تست Frontend، 346 تست Backend / 2122 assertion، Pint/PHPStan، Type-check/Build و هر دو گیت MySQL/InnoDB. گام باقی‌مانده، Review/Merge و سپس Release gate مستقل Staging است.
- بعد از CI و Review، PR به Develop Merge می‌شود؛ سپس Issue #138 برای حفظ مسیر QR `/255` تعیین تکلیف می‌شود.
- PR #32 به Main تا بررسی کامل Divergence و commitهای منحصربه‌فرد Main مسدود است.
- انتشار Staging فقط با Workflow رسمی، Preflight فقط‌خواندنی، Package/Source SHA دقیق و تأیید مالک برای همان SHA مجاز است.
- Package فعلی Staging شامل اصلاح Snappfood نیست و QC آن BLOCKED است.

### ترتیب اولویت پس از این Snapshot
P0: Release Integrity و Staging QC؛ P1: Production readiness پس از Staging PASS؛ P2: تثبیت و Productization؛ P3: Inventory & Purchasing Intelligence؛ P4: AI Operations؛ P5: Scale.

Production همچنان **FROZEN / NO TOUCH** است. هیچ CI سبز یا Merge به‌تنهایی مجوز انتشار Production ایجاد نمی‌کند.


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
