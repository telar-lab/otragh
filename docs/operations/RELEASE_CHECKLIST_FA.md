# چک‌لیست رسمی انتشار — Otragh

**شناسه سند:** OPS-REL-002  
**نسخه سند:** 1.0.0  
**وضعیت:** پیشنهادی برای تصویب در PR #252؛ تا زمان Merge، سند اجرایی مصوب محسوب نمی‌شود.  
**دامنه:** انتشار Backend همراه SPA در Staging و Promotion مستقل به Production.

## 0. قوانین غیرقابل مذاکره

- هیچ Gate با فرض، پیام شفاهی مبهم یا CI مربوط به SHA دیگر PASS نمی‌شود.
- وضعیت هر Gate فقط یکی از این‌هاست: **PASS / FAIL / BLOCKED / NOT TESTED / NOT APPLICABLE**.
- نبود دسترسی یا نبود شواهد برابر PASS نیست.
- هیچ تستی حذف، Skip، Quarantine یا ضعیف نمی‌شود تا CI سبز شود.
- هیچ Audit، Secret Scan، MySQL Gate، Migration Test یا Browser E2E دور زده نمی‌شود.
- Staging و Production دو محیط جدا با تأییدهای جدا هستند.
- Production و `deploy/production` تا دریافت مجوز مستقل و صریح مالک، **FROZEN / NO TOUCH** می‌مانند.
- هیچ Secret، Token، OTP، Cookie، PII، شماره مشتری یا داده پرداخت در گزارش/Issue/PR/Notion ثبت نمی‌شود.

## 1. ثبت محدوده Release

- [ ] Issueها و PRهای داخل Release مشخص و Out-of-scopeها ثبت شده‌اند.
- [ ] Source branch و Source SHA کامل 40 کاراکتری ثبت شده‌اند.
- [ ] تفاوت Source SHA و Package SHA برای همه اعضا روشن است.
- [ ] اثر تغییر روی Frontend، API، DB، Queue، Scheduler، Payment، SMS، Runtime و Deploy بررسی شده است.
- [ ] Risk، failure modes، migration compatibility و rollback plan ثبت شده‌اند.
- [ ] Acceptance Criteria و تست‌های مثبت، منفی، مرزی، امنیتی و مجوزها مشخص‌اند.
- [ ] رفتار مبهم پیش از پیاده‌سازی از مالک/ذی‌نفع پاسخ گرفته است.

## 2. Gate توسعه و CI

- [ ] تست‌اول رعایت شده است؛ برای Bug، تست بازتولیدکننده ابتدا Red و پس از Fix Green شده است.
- [ ] Frontend lint/type-check موفق است.
- [ ] Frontend unit/component tests موفق‌اند.
- [ ] Frontend production build موفق است.
- [ ] Backend Pint و PHPStan موفق‌اند.
- [ ] Backend PHPUnit/Feature/Integration tests موفق‌اند.
- [ ] Migration fresh، rollback و migrate دوباره موفق‌اند.
- [ ] MySQL/InnoDB integration و concurrency gates موفق‌اند.
- [ ] API/OpenAPI contract checks موفق‌اند.
- [ ] Secret scan و self-test موفق‌اند.
- [ ] Composer Audit بدون Advisory قابل‌اعمال موفق است.
- [ ] NPM production audit موفق است.
- [ ] Browser E2E در Chromium و Firefox برای جریان‌های متأثر موفق است.
- [ ] CI روی Exact PR Head SHA سبز است؛ هر Push جدید CI همان SHA را دوباره اجرا کرده است.
- [ ] PR review و پذیرش تغییر کامل است.
- [ ] Post-merge CI روی Exact Develop Merge SHA سبز است.

**توقف اجباری:** هر FAIL یا BLOCKED در Gate اجباری، Release را متوقف می‌کند. Issue مرتبط باز می‌ماند و علت با شواهد ثبت می‌شود.

## 3. آماده‌سازی Build

- [ ] Develop HEAD مجدداً از GitHub خوانده و با SHA تأییدشده تطبیق داده شده است.
- [ ] Working tree/commit محتوی تغییرات تأییدنشده نیست.
- [ ] Composer dependency resolution فقط با Composer انجام شده و Lockfile دستی ویرایش نشده است.
- [ ] `composer validate --strict` موفق است.
- [ ] `composer audit --no-interaction` با Policy دست‌نخورده موفق است.
- [ ] `npm ci` و production audit و build موفق‌اند.
- [ ] Workflow رسمی `.github/workflows/backend-cpanel.yml` از Ref دقیق `develop` اجرا می‌شود.
- [ ] Workflow فقط پس از تمام Quality Gateهای لازم مجاز به انتشار artifact است.
- [ ] Build Run ID ثبت شده است.

## 4. کنترل بسته و Manifest

پس از Build، قبل از هر اقدام Staging:

- [ ] `deploy/staging` به Package SHA جدید و مورد انتظار اشاره می‌کند.
- [ ] Package SHA کامل 40 کاراکتری ثبت شده است.
- [ ] `release-manifest.json` موجود و معتبر است.
- [ ] `public/release.json` موجود و معتبر است.
- [ ] Source SHA در Manifest با Source SHA تأییدشده برابر است.
- [ ] Source Ref و Build Run ID صحیح‌اند.
- [ ] `composer_lock_sha256` و `package_lock_sha256` ثبت و با فایل‌های Build تطبیق داده شده‌اند.
- [ ] فایل‌های حساس، `.env`، Secret، تست‌ها و فایل‌های غیرمجاز وارد Package نشده‌اند.
- [ ] `vendor/autoload.php` و Assetهای ضروری در Package موجودند.
- [ ] smoke test بسته و تست‌های Cache/Release policy موفق‌اند.
- [ ] Package SHA، Source SHA، Run ID و Manifest در Release record ثبت شده‌اند.

**ممنوع:** Push دستی به `deploy/staging`، Merge تاریخچه Source به artifact branch، Force Push یا تغییر Package پس از تأیید.

## 5. پیش از انتشار Staging

- [ ] Issue #33 و ماتریس QC بررسی شده‌اند.
- [ ] Package SHA دقیق برای انتشار مشخص است.
- [ ] وضعیت Cron/Poller فقط از مستندات موجود و شواهد مجاز بررسی شده است.
- [ ] مالک فقط Cron مربوط به Backend Staging poll/deploy را طبق Runbook کنترل می‌کند؛ Scheduler، Queue و Production Cron دست‌نخورده‌اند.
- [ ] دو Query مصوب Preflight فقط‌خواندنی روی DB Staging اجرا شده‌اند.
- [ ] نتیجه هر دو Query دقیقاً صفر است؛ در غیر این صورت Release متوقف و علت بررسی می‌شود.
- [ ] تأیید خصوصی مالک در محیط Staging به همان Package SHA کامل مقید شده است.
- [ ] تأیید قبلی برای SHA دیگر استفاده نشده است.
- [ ] Rollback Package قبلی و Release archive در دسترس‌اند.
- [ ] مالک انتشار Staging را برای همان SHA تأیید کرده است.

**محدودیت دسترسی:** Agent بدون ابزار مجاز به cPanel، phpMyAdmin یا UI دستی GitHub Actions، اجرای این مراحل را ادعا نمی‌کند. اگر اقدام فقط در UI مالک ممکن باشد، وضعیت BLOCKED می‌ماند و دقیقاً همان اقدام محدود و لازم درخواست می‌شود؛ Terminal/SSH از مالک درخواست نمی‌شود.

## 6. پس از انتشار Staging

- [ ] Package SHA فعال در Runtime با `deploy/staging` برابر است.
- [ ] `/up` پاسخ سالم می‌دهد.
- [ ] `/release.json` با cache-busting هویت Release صحیح را می‌دهد.
- [ ] `/api/v1/meta` و نسخه API با Manifest تطبیق دارند.
- [ ] SPA entrypoint و تمام Assetهای fingerprinted بارگذاری می‌شوند.
- [ ] Cache-Control و Session Cookie policy درست است.
- [ ] Admin login/session/logout و نقش‌ها تست می‌شوند.
- [ ] Storefront، Cart، Checkout و ایجاد سفارش با داده synthetic تست می‌شوند.
- [ ] Payment فقط با Fake/Sandbox؛ callback، signature، amount، idempotency، retry و reconciliation بررسی می‌شوند.
- [ ] POS، cash/card-reader، draft lifecycle و settlement ledger با داده تست بررسی می‌شوند.
- [ ] Invoice، Customer history، SMS persistence و فیلترها با Mock/داده synthetic بررسی می‌شوند.
- [ ] Chromium و Firefox؛ Desktop و viewport موبایل، برای جریان‌های متأثر بررسی می‌شوند.
- [ ] هیچ تستی به Production، درگاه واقعی یا SMS واقعی وصل نشده است.
- [ ] Issueهای QC فقط با شواهد دقیق Release SHA و سناریوی PASS بسته می‌شوند.
- [ ] نتیجه NOT TESTED و محدودیت‌های باقی‌مانده صریح ثبت شده‌اند.
- [ ] مالک QC Staging را برای همان Package SHA تأیید کرده است.

**نکته:** CI سبز، Package موفق یا Health endpoint به‌تنهایی Staging Acceptance نیست.

## 7. پیش از Promotion به Production

- [ ] Staging QC برای Package SHA دقیق کامل و PASS است.
- [ ] هیچ Issue مسدودکننده Release باز نمانده است.
- [ ] Release notes، Migration plan، rollback plan و monitor plan آماده‌اند.
- [ ] Backup معتبر و Baseline مجاز طبق Runbook تأیید شده‌اند.
- [ ] Queryهای Preflight مصوب روی DB Production فقط‌خواندنی اجرا و نتیجه دقیق ثبت شده‌اند.
- [ ] مالک در محیط خصوصی Production تأیید را به همان Package SHA کامل مقید کرده است.
- [ ] Production deploy config و Cron طبق رجیستری موجود تأیید شده‌اند؛ Secretها درخواست/منتشر نمی‌شوند.
- [ ] **مالک مجوز مستقل، صریح و مخصوص Promotion همین Package SHA را داده است.**
- [ ] هیچ‌یک از تأییدهای Staging یا Release قبلی جایگزین این مجوز نشده‌اند.

بدون تمام موارد بالا، Promotion ممنوع است.

## 8. Promotion و پس از Deploy

- [ ] Workflow رسمی `.github/workflows/promote-production.yml` فقط با Package SHA کامل از `deploy/staging` اجرا می‌شود.
- [ ] اسکریپت Promotion، وجود Manifest، Source SHA معتبر، ancestry و Fast-forward را تأیید می‌کند.
- [ ] `deploy/production` دقیقاً به Package SHA تأییدشده می‌رسد.
- [ ] cPanel Production فقط از مسیر مجاز و Release تأییدشده Deploy می‌کند.
- [ ] active release marker، `/release.json`، `/up` و `/api/v1/meta` بررسی می‌شوند.
- [ ] ورود Admin، storefront، ایجاد سفارش و جریان‌های مجاز با smoke غیرمخرب بررسی می‌شوند.
- [ ] پرداخت واقعی، Refund، Settlement یا SMS واقعی بدون مجوز جداگانه انجام نمی‌شود.
- [ ] لاگ‌ها از نظر خطا، بدون استخراج/ثبت Secret یا PII بررسی می‌شوند.
- [ ] Snapshot فقط‌خواندنی پس از Deploy طبق Runbook ثبت می‌شود.
- [ ] مقایسه Baseline قبل/بعد با دامنه و محدودیت دقیق گزارش می‌شود؛ COUNT به‌تنهایی اثبات row-level continuity نیست.
- [ ] Release record شامل Source SHA، Package SHA، Build Run ID، زمان UTC، تأییدها، نتایج و محدودیت‌هاست.
- [ ] وضعیت نهایی به مالک اعلام می‌شود و Issue #33 فقط با شواهد کامل بسته می‌شود.

## 9. Rollback و Incident

- [ ] Triggerهای Rollback و فرد مجاز تصمیم‌گیرنده مشخص‌اند.
- [ ] Package SHA قبلی و Release archive قابل دسترسی‌اند.
- [ ] Rollback برنامه فقط با سازوکار مستند cPanel و Package SHA قبلی انجام می‌شود.
- [ ] اثر Migration جداگانه بررسی شده؛ Rollback کد، DB را خودکار برنمی‌گرداند.
- [ ] هر DB restore یا تغییر داده نیازمند مجوز مستقل و طرح حفاظت داده است.
- [ ] پس از Rollback، Runtime identity و Health و جریان‌های اصلی بررسی می‌شوند.
- [ ] Incident report و Release record به‌روزرسانی می‌شوند.

## 10. امضای پذیرش Release

| نقش | نام/شناسه | تأیید | زمان UTC |
|---|---|---|---|
| مسئول فنی | تعیین‌شده در Release record | Pending | — |
| مسئول QC Staging | مالک/نماینده مجاز | Pending | — |
| مجوز Promotion Production | فقط مالک | Pending / N/A | — |
| تأیید پس از Deploy | مالک/نماینده مجاز | Pending | — |

این جدول برای هر Release جداگانه تکمیل می‌شود؛ این سند به‌خودی‌خود هیچ Release را تأیید نمی‌کند.
