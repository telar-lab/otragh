# سیاست اجباری کیفیت، تست خودکار و انتشار — Otragh

**وضعیت:** سیاست مصوب پروژه؛ لازم‌الاجرا برای تمام توسعه‌دهندگان، AI Agentها، دستیارهای کدنویسی و هر محیط/ابزار توسعه  
**دامنه:** تمام قابلیت‌ها، Bug Fixها، Refactorها، تغییرات API/DB/UI، پیکربندی، وابستگی‌ها، CI/CD و انتشار Staging  
**مرجع اجرایی:** `AGENTS.md`، این سند و GitHub Actions

## 1. قانون اصلی

هیچ قابلیت، اصلاح، Refactor یا تغییر فنی نباید بدون تست خودکار متناسب با ریسک و CI سبز به مرحله ادغام در `develop` یا انتشار روی Staging برسد.

- تست‌نویسی بخشی از خود تسک است، نه فعالیت اختیاری پس از توسعه.
- برای Bug، ابتدا تست بازتولیدکننده نوشته و شکست آن ثبت می‌شود؛ سپس کد اصلاح و تست سبز می‌شود.
- برای Feature، معیار پذیرش و تست‌های مثبت، منفی، مرزی و امنیتی پیش از پیاده‌سازی تعریف می‌شوند.
- برای تغییرات مستنداتی نیز CI کامل اجرا می‌شود؛ مستندات از کنترل کیفیت مستثنا نیستند.
- هیچ‌کس مجاز نیست برای سبزکردن CI تست را حذف/Skip/تضعیف کند، Assertion را بردارد، گارد امنیتی را دور بزند یا سطح Audit را پایین بیاورد.
- اگر تست لازم وجود ندارد، ابتدا تست و زیرساخت لازم ساخته می‌شود؛ تا آن زمان تسک آماده انتشار نیست.

## 2. چرخه اجباری توسعه

1. **Discover:** خواندن `AGENTS.md`، پروتکل Agent، Issue، معماری و وضعیت زنده Branch/CI.
2. **Specify:** تعریف Acceptance Criteria، محدوده، اثر Frontend/API/DB/Queue/Provider، ریسک و Rollback.
3. **Test first:** افزودن تست خودکار در لایه مناسب و ثبت Red واقعی برای Bug.
4. **Implement:** پیاده‌سازی کوچک روی Branch مستقل؛ بدون تغییر مستقیم روی شاخه‌های انتشار.
5. **Verify locally/automatically:** اجرای تست‌های مرتبط، سپس تمام Quality Gates.
6. **Pull Request:** PR با شرح تغییر، Issue، تست‌ها، ریسک و شواهد؛ CI باید روی SHA دقیق PR سبز شود.
7. **Merge gate:** ادغام فقط پس از CI سبز روی همان Head SHA؛ هر Push جدید به PR نیازمند اجرای مجدد CI روی SHA جدید است.
8. **Post-merge gate:** CI روی SHA نهایی `develop` باید سبز شود.
9. **Staging gate:** فقط Workflow رسمی انتشار از `develop` و پس از موفقیت همه تست‌های لازم؛ بسته‌بندی باید source SHA و run ID دقیق داشته باشد.
10. **Runtime acceptance:** تست‌های خودکار Staging و سناریوهای رفتاری محصول روی همان Release SHA؛ CI/Build به‌تنهایی پذیرش Staging نیست.
11. **Documentation & handoff:** به‌روزرسانی اسناد، Issue/PR، Notion و گزارش نهایی.

## 3. حداقل تست بر اساس نوع تغییر

| نوع تغییر | حداقل تست خودکار لازم |
|---|---|
| Backend/API | PHPUnit Feature/Unit، validation/auth/authorization، قرارداد OpenAPI در صورت تغییر API، کیفیت/PHPStan/Pint |
| Frontend/UI | TypeScript check، unit/component tests، production build؛ تست مرورگر/Playwright برای جریان کاربر یا رگرسیون UI |
| Database/Migration | تست Migration up/down، سازگاری MySQL/InnoDB و تست داده/قیود متأثر |
| Payment/Checkout | تست‌های Sandbox/Mock برای request, callback, verify, idempotency, amount, timeout, retry و عدم پرداخت تکراری |
| SMS/Provider | تست Mock/Contract و وضعیت خطا/Retry؛ ارسال واقعی فقط با مجوز جداگانه و مقصد تست تحت کنترل مالک |
| Auth/Session | تست ورود، session roundtrip، مجوزها، logout، session persistence و سناریوهای refresh/restart |
| Build/Release/CI | تست اسکریپت‌های package/deploy، manifest، secret scan، dependency audit و gateهای MySQL |
| Documentation-only | اجرای همان CI کامل؛ تست محتوایی/لینک در صورت وجود |

تست باید رفتار قابل مشاهده و Acceptance Criteria را بررسی کند، نه فقط وجود یک رشته یا marker در Bundle.

## 4. CI اجباری و محدوده اجرا

- Workflow اصلی `.github/workflows/backend-quality.yml` به‌صورت Push-only روی تمام Pushهای `develop` و شاخه‌های کاری معتبر (`fix/**`, `feat/**`, `feature/**`, `ci/**`, `chore/**`, `docs/**`) اجرا می‌شود؛ نباید به Path Filter وابسته باشد. عمداً روی رویداد `pull_request` اجرا نمی‌شود تا هیچ PR payload روی Runnerهای پایدار self-hosted اجرا نشود. پیش از Merge، باید Full Quality روی آخرین SHA شاخه PR از طریق Push موفق شده باشد.
- Workflow انتشار Backend Staging باید در همان Job تمام گیت‌های ضروری را قبل از Package/Publish اجرا کند؛ شکست هر Gate باید Job را متوقف کند.
- انتشار Frontend نیز باید پیش از Package/Publish تست، Type-check، Build، Secret Scan و Dependency Audit را پاس کند.
- تغییر Workflowها و تست‌های CI نیز خودشان مشمول CI هستند.
- نتیجه CI فقط وقتی معتبر است که برای SHA دقیق مورد ادعا ثبت شده باشد.
- Branch protection / Ruleset در این چرخه از نظر فنی enforce نشده است. Issue #39 در 2026-12-14 به‌دلیل محدودیت Plan به‌صورت Not Planned بسته شد؛ این به معنی تکمیل حفاظت نیست. GitHub API همچنان `protected=false` را برای Branchهای canonical گزارش می‌کند و Ruleset read نیز از Connector قابل تأیید نبوده است. CI اجرا می‌شود، اما جلوگیری فنی از Merge نامعتبر تضمین‌شده نیست؛ این استثنای Governance باید صریح باقی بماند.

### 4.1. وضعیت اجرایی Runner و Release — 2026-12-24

- Workflow رسمی Quality و Staging packaging فعلاً فقط روی MSI با Labelهای `self-hosted, Linux, X64, otragh, telar-msi` اجرا می‌شوند. اجرای کامل Quality روی MSI در Run #51311649840 و بسته‌بندی Staging در Run #51312528550 با Runner `msi-wsl-otragh` موفق بوده‌اند.
- Runner مک/UTM با نام `telar-private-ci-otragh` یک Pilot محدود و مستقل تحت Issue #286 است؛ عضو Pool رسمی Quality/Release نیست و نباید با MSI interchangeable فرض شود.
- تلاش قبلی Pool مشترک در Run #51356208690 به Runner مک تخصیص یافت، اما پیش از اجرای اولین Gate با `permission denied while trying to connect to the docker API at unix:///var/run/docker.sock` متوقف شد. این شکست تست برنامه نیست و فقط نشان می‌دهد این Runner دسترسی Docker لازم برای این Workflow را ندارد.
- Issue #286 صریحاً اجرای Migration، Deployment، Production و Workflowهای Secret-bearing روی Pilot مک را تا تکمیل Gateهای آن ممنوع می‌کند و اعطای sudo یا عضویت Docker-group را بدون بازبینی امنیتی ممنوع می‌داند. هیچ‌یک از این دسترسی‌ها در این تغییر اعطا نمی‌شود و این PR مجوز آن نیست.
- بنابراین هیچ Active-Active، Failover یا Runner parity ادعا نمی‌شود. هرگونه استفاده آتی از مک نیازمند تکمیل Issue #286، بازبینی امنیتی مستقل، تصمیم صریح درباره جداسازی و مجوز محدود و مستند است؛ صرف نصب Docker یا تغییر Label کافی نیست.
- Workflow کیفیت روی Push به `develop` و شاخه‌های کاری معتبر اجرا می‌شود؛ رویداد `pull_request` روی Runner خصوصی فعال نیست. پیش از Merge هر PR باید آخرین SHA شاخه خودش با Push و Full Quality موفق تأیید شود. Fork PRها روی Runner خصوصی اجرا نمی‌شوند. Workflow کیفیت به Secretهای Production/Staging دسترسی نمی‌گیرد.
- MSI از PHP 8.5 پیش‌نصب‌شده استفاده می‌کند و حداقل `PHP_VERSION_ID=80401` را enforce می‌کند. Composer dependency resolution با platform PHP 8.4.1 انجام می‌شود؛ اجرای تست‌ها دقیقاً روی PHP 8.4.x هنوز شواهد ندارد و نباید PHP 8.5 را معادل آن گزارش کرد.
- MySQL 8.4 از Image digest ثابت، با datadir موقت tmpfs و Port محدود به localhost اجرا می‌شود. Quality و Staging packaging روی MSI با concurrency group مشترک `otragh-msi-runner` سریالی می‌شوند تا روی یک Runner با هم تداخل نکنند.
- Workflow رسمی `.github/workflows/backend-cpanel.yml` فقط با `workflow_dispatch` روی `develop` و پس از موفقیت Full Quality روی همان SHA مجاز است. تغییر Runner یا Workflow به‌معنی Dispatch یا انتشار Staging نیست.
- Runner allocation issue #277 با MSI self-hosted برای توسعه/کیفیت Mitigate شده، نه اینکه مشکل GitHub-hosted حل شده باشد؛ Issue تا زمان تأیید مستقل وضعیت Hosted Runner باز می‌ماند.

## 5. ممنوعیت واگذاری DevTools به مالک

هیچ Agent یا دستیار نباید برای تشخیص معمول خطا از مالک بخواهد مرورگر را با F12 باز کند یا Console، Network، HAR، Request Headers، Cookies، Storage یا Tokenها را استخراج کند.

ترتیب اجباری تشخیص:

1. تست‌های خودکار و گزارش شکست CI؛
2. تست‌های Unit/Feature/Integration و Playwright؛
3. لاگ‌های کنترل‌شده CI و گزارش‌های سرور/Debug API مجاز Staging؛
4. تست API خودکار و بررسی وضعیت HTTP/ساختار پاسخ با حذف داده حساس؛
5. بررسی کد، Diff، asset hash و release manifest؛
6. فقط اگر موردی با دسترسی‌های Agent قابل مشاهده/بازسازی نیست، درخواست حداقلی از مالک.

اگر نیاز واقعی به شواهد مرورگر وجود داشت، Agent باید تا جای ممکن Playwright trace، screenshot، console capture و sanitized network diagnostics را خودش در CI/محیط تست تولید کند. مالک نباید DevTools را دستی تحلیل کند. هرگز HAR خام، Cookie، Session/CSRF Token، OTP، Authorization header، PII یا داده پرداخت درخواست/ذخیره نشود.

## 6. مسئولیت Agentها و دستیارهای دیگر

هر Agent در هر AI، IDE یا محیط توسعه موظف است:

- قبل از تغییر، `AGENTS.md` و این سیاست را بخواند.
- فقط با GitHub branch/PR workflow کار کند؛ تغییر مستقیم روی `main`، `deploy/staging` یا `deploy/production` ممنوع است.
- تست‌های متناسب را خودش بنویسد و اجرا کند؛ «مالک تست کند» جایگزین تست خودکار نیست.
- قبل از ادغام، CI دقیق PR و بعد از ادغام CI دقیق `develop` را بررسی کند.
- Staging را فقط با Workflow رسمی و Gateهای معتبر به‌روزرسانی کند.
- نتیجه واقعی را از حدس جدا کند و هر کار انجام‌نشده را صریحاً گزارش دهد.
- مستندات، Issue، PR، Notion و Handoff را به‌روز کند.
- اگر ابزار/دسترسی ندارد، به‌جای ادعای انجام کار، Blocker و دقیقاً همان دسترسی لازم را اعلام کند.

## 7. نقش محدود مالک

مالک محصول نباید مسئول اجرای تست‌های فنی، تحلیل لاگ، بررسی Network یا عیب‌یابی کد باشد. Agentها این کارها را بر عهده دارند.

در مواردی که فقط مالک دسترسی یا اختیار دارد، ممکن است اقدام مشخصی لازم باشد؛ مانند:
- تأیید تغییر خصوصی cPanel/.env بدون افشای Secret؛
- اجرای تست پذیرش بصری/محصولی که هنوز قابل خودکارسازی نیست؛
- تأیید عملیات واقعی پرداخت/SMS یا هر اقدام مالی/حساس؛
- تأیید صریح انتشار Production.

درخواست از مالک باید حداقلی، دقیق و غیرتکراری باشد. برای هر تست دستی، Agent باید سناریو، داده ساختگی، نتیجه مورد انتظار و روش گزارش ساده را آماده کند؛ هرگز از مالک نخواهد خودش علت فنی را تشخیص دهد.

## 8. گیت‌های انتشار و محیط‌ها

- `develop`: شاخه توسعه؛ هر Push، Full Quality را اجرا می‌کند. PRها پیش از Merge باید روی آخرین SHA شاخه کاری خود Push-based Full Quality موفق داشته باشند؛ PR-event روی Runner خصوصی اجرا نمی‌شود.
- `deploy/staging`: فقط Artifact تولیدشده توسط Workflow رسمی؛ تغییر مستقیم یا Merge تاریخچه توسعه به این شاخه ممنوع است.
- Staging: فقط پس از CI/Build سبز، preflight مختص همان Package SHA، Runtime identity و تست‌های پذیرش.
- `main`: PR #32 در 2026-12-16 بدون Merge بسته شده است. در Snapshot 2026-12-23، `develop` و `main` تاریخچه واگرا دارند (Develop حدود 708 Commit جلو و 23 Commit عقب است). ادغام مستقیم ممنوع؛ ابتدا باید تاریخچه و تغییرات دو شاخه به‌صورت مستقل reconcile شوند.
- `deploy/production` و Production: **FROZEN / NO TOUCH**؛ هیچ اقدام خودکار یا دستی بدون تأیید جداگانه مالک برای SHA دقیق مجاز نیست.

## 9. Definition of Done

یک تسک فقط وقتی Done است که:
- Acceptance Criteria روشن و قابل سنجش باشد؛
- تست رگرسیون/پذیرش لازم اضافه شده باشد؛
- تست‌ها و CI روی SHA دقیق سبز باشند؛
- PR بررسی و سپس Merge شده باشد؛
- CI پس از Merge روی Develop سبز باشد؛
- در صورت نیاز Staging، Release SHA دقیق و Runtime QC تأیید شده باشد؛
- Issue فقط با شواهد واقعی بسته شود؛
- docs، Changelog، AI_CONTEXT، Runbook/ADR/OpenAPI متناسب و Notion به‌روز باشند؛
- Handoff و گام بعدی ثبت شده باشد.

**قاعده نهایی:** اگر تست خودکار یا CI شکست خورده، یا تست لازم وجود ندارد، یا نتیجه روی SHA دقیق قابل اثبات نیست، تغییر متوقف می‌ماند و اجازه ورود به Staging ندارد.
