# سیاست نسخه‌بندی و هویت Release — Otragh

**شناسه سند:** ENG-REL-001  
**نسخه سند:** 1.0.0  
**وضعیت:** پیشنهادی برای تصویب در PR #252؛ تا زمان Merge، سند اجرایی مصوب محسوب نمی‌شود.  
**دامنه:** نسخه محصول، Source، بسته قابل انتشار، Staging، Production، Tagها و شواهد Release.

## 1. هدف و اصل بنیادین

Otragh باید برای هر انتشار یک هویت یکتا، قابل بازتولید، قابل ممیزی و قابل بازگشت داشته باشد. هیچ شماره نسخه انسانی جایگزین شناسه Git یا Manifest نمی‌شود.

چهار شناسه مستقل‌اند و نباید با هم اشتباه شوند:

| شناسه | معنی | مرجع |
|---|---|---|
| Product Version | نسخه معنایی قابل فهم برای محصول/مشتری، مانند `v1.4.2` | Git annotated tag روی Source SHA |
| Source SHA | دقیقاً کد و مستنداتی که Build از آن ساخته شده | commit کامل 40 کاراکتری در `develop` |
| Package/Release SHA | commit بسته ساخته‌شده در `deploy/staging` یا `deploy/production` | Git commit کامل 40 کاراکتری روی artifact branch |
| Build Run ID | اجرای یکتای Workflow که بسته را تولید کرده | GitHub Actions run ID |

**قاعده:** برای نصب، Promotion، بررسی Runtime و Rollback، Package SHA مرجع عملیاتی است؛ برای ردیابی تغییرات کد، Source SHA مرجع است؛ Product Version فقط برچسب انسانی/بازاری است.

## 2. قرارداد نسخه محصول (Semantic Versioning)

نسخه‌های پایدار محصول از الگوی `MAJOR.MINOR.PATCH` پیروی می‌کنند:

- **MAJOR:** تغییر ناسازگار در قرارداد عمومی API، مدل داده، رفتار کلیدی محصول یا قرارداد مهاجرت که مصرف‌کننده/مشتری را نیازمند اقدام سازگاری کند.
- **MINOR:** قابلیت جدید سازگار با قراردادهای موجود، بدون شکستن رفتار قبلی.
- **PATCH:** اصلاح باگ، امنیت، پایداری، کارایی یا مستندات بدون تغییر ناسازگار یا افزودن قابلیت محصولی عمده.

قواعد:
1. نسخه پایدار با پیشوند `v` ثبت می‌شود؛ نمونه: `v1.4.2`.
2. نسخه‌های پیش‌انتشار، در صورت نیاز واقعی، با `-rc.N` مشخص می‌شوند؛ نمونه: `v1.5.0-rc.1`. RC به‌معنی Production approval نیست.
3. Tag باید annotated باشد و به یک Source SHA کامل و مشخص اشاره کند. Tag باید پس از پذیرش Release ساخته شود؛ نه هنگام شروع توسعه.
4. یک Product Version فقط یک بار تخصیص می‌یابد. Tag منتشرشده هرگز جابه‌جا، بازنویسی یا دوباره استفاده نمی‌شود. Force-update و حذف Tag ممنوع است.
5. نسخه پایدار بعدی پس از بررسی آخرین نسخه پایدار و سطح تغییر انتخاب می‌شود؛ افزایش نسخه صرفاً بر اساس تعداد Commit یا تاریخ تقویمی انجام نمی‌شود.
6. نسخه‌های MAJOR/MINOR/PATCH نباید برای دور زدن Migration، Security Gate یا پذیرش Staging انتخاب شوند.

## 3. رابطه نسخه محصول با Composer و Frontend

- مقدار `version` در `backend/composer.json` یا `package.json`، تا زمانی که فرایند رسمی آن‌ها به‌عنوان منبع نسخه تعریف و در CI اعتبارسنجی نشده، مرجع Release محصول نیست.
- نسخه Composer dependencyها باید از `backend/composer.lock` خوانده شود؛ تغییر آن فقط با Composer و dependency resolution عادی مجاز است.
- نسخه Node dependencyها از `package-lock.json` می‌آید.
- Hash هر دو Lockfile باید در Manifest ثبت شود تا مشخص باشد بسته با کدام dependency graph ساخته شده است.
- هیچ‌گاه برای همسان‌سازی شماره نسخه محصول، نسخه dependencyها یا فایل Lock را دستی تغییر ندهید.

## 4. قرارداد Manifest و بسته

Workflow فعلی Backend Release در `.github/workflows/backend-cpanel.yml` از `develop` اجرا می‌شود و بسته را به `deploy/staging` منتشر می‌کند. اسکریپت `ops/ci/package-backend-release.sh` این داده‌ها را در `release-manifest.json` ثبت می‌کند:

- `release_id` و `source_commit`: Source SHA کامل
- `source_ref`: نام Ref مبدأ
- `build_run_id`: شناسه اجرای Build
- `built_at`: زمان UTC
- `composer_lock_sha256`: SHA-256 فایل `backend/composer.lock`
- `package_lock_sha256`: SHA-256 فایل `package-lock.json`

فایل `public/release.json` نیز هویت Source و اجرای Build را برای مشاهده Runtime منتشر می‌کند.

**محدودیت فعلی:** Manifest فعلی Product Version یا Git Tag را ثبت نمی‌کند. تا وقتی توسعه و تست جداگانه برای این فیلد تصویب و Merge نشده، Product Version را به Manifest نسبت ندهید و وجود آن را شرطی فرض نکنید. این سند به‌تنهایی Workflow را تغییر نمی‌دهد.

## 5. قواعد ساخت و انتشار

1. Build فقط از Source SHA دقیق و CI سبز انجام می‌شود.
2. Workflow رسمی Staging باید دستی و از Ref دقیق `develop` اجرا شود.
3. محتوای artifact branch با تاریخچه Source branch ادغام نمی‌شود؛ بسته از مسیر رسمی ساخته و در artifact branch منتشر می‌شود.
4. `deploy/staging` و `deploy/production` شاخه‌های artifact هستند، نه شاخه توسعه روزمره.
5. انتشار artifact فقط Fast-forward مجاز دارد. تغییر غیر Fast-forward، Force Push یا جایگزینی package بدون بررسی ممنوع است.
6. Promotion به Production فقط با ورودی Package SHA کامل انجام می‌شود؛ اسکریپت باید بررسی کند Package SHA روی `deploy/staging` قابل دسترسی باشد، Manifest معتبر داشته باشد و Promotion به‌صورت Fast-forward باشد.
7. Push به `main` یا Merge به `develop` به‌تنهایی مجوز Build/Deploy یا Promotion نیست.
8. Production نیازمند تأیید جداگانه، صریح و متصل به Package SHA دقیق از طرف مالک است؛ تأیید Staging یا نسخه قبلی قابل استفاده مجدد نیست.

## 6. Tag و Release record

هنگامی که Tagging به‌صورت رسمی تصویب و در مخزن اجرا شد:

- Tag پایدار روی Source SHAای قرار می‌گیرد که Staging آن با همان Source SHA پذیرفته شده است.
- توضیح Tag باید Product Version، خلاصه تغییرات، Issue/PRهای مرتبط، Source SHA و Release date را ثبت کند.
- Release record باید Package SHA، Build Run ID، Manifest hashها، نتایج QC، تأیید مالک و وضعیت Production را جداگانه ثبت کند.
- Tag و Release record نباید حاوی Secret، PII، داده مشتری، محتوای .env یا اطلاعات پرداخت باشند.
- تا پیش از ایجاد Tag protection و تست فرایند، Tag پایدار را به‌صورت خودکار از Workflow نسازید.

## 7. اصلاح و Rollback

- اصلاح پس از Release با Patch Version جدید انجام می‌شود؛ Release قبلی بازنویسی نمی‌شود.
- Rollback برنامه از Package SHA قبلی و سازوکار مستند cPanel انجام می‌شود؛ نسخه قبلی باید در Release archive حفظ شده باشد.
- Rollback کد، به‌معنی Rollback دیتابیس نیست. Migrationها باید additive/سازگار طراحی شوند و مسیر rollback مستقل و آزموده داشته باشند.
- Restore دیتابیس یا حذف/تغییر داده، اقدام جداگانه و نیازمند طرح، Backup معتبر و مجوز صریح مالک است.
- هر Rollback باید Source SHA، Package SHA قبل و بعد، علت، زمان UTC، اثر بر DB و نتیجه Health check را ثبت کند.

## 8. وضعیت تصویب و تغییر سیاست

- این نسخه از سند در Issue #252 و PR مرتبط برای بازبینی ارائه می‌شود.
- پس از تصویب مالک و Merge، تاریخ اجرای نسخه مصوب در Policy Register ثبت می‌شود.
- تغییر Policy باید با نسخه جدید سند، دلیل تغییر، اثر سازگاری و معیار مهاجرت ثبت شود.
- هیچ Agent حق ندارد Policy را در حین یک Release به‌صورت ضمنی تغییر دهد.

## 9. منابع اجرایی

- `AGENTS.md`
- `docs/operations/QUALITY_GATE_POLICY_FA.md`
- `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md`
- `.github/workflows/backend-cpanel.yml`
- `.github/workflows/promote-production.yml`
- `ops/ci/package-backend-release.sh`
- `ops/ci/publish-backend-release.sh`
- `ops/ci/promote-backend-production.sh`
