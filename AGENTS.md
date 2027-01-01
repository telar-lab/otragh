# قانون تحویل (Delivery Law) — otragh

این فایل برای همهٔ عامل‌ها و توسعه‌دهنده‌ها الزامی است. `.cursor/rules/*` فقط جزئیات تکمیلی است؛ در تناقض، **این فایل** مرجع است.

## ۰) محدودیت قطعی هاست و دسترسی مالک — بدون Terminal/SSH

**مرجع مسیرها و زیرساخت:** پیش از هر کار سروری، `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` و `docs/operations/CPANEL_CRON_INVENTORY.md` را بخوانید. مسیرهای ثبت‌شده را دوباره از مالک نخواهید؛ فقط اگر شواهد تغییر یا نیاز به تأیید زنده وجود دارد، درخواست حداقلی و مشخص مطرح کنید.

**cPanel هاست Otragh هیچ Terminal/SSH قابل استفاده‌ای در اختیار مالک نمی‌گذارد.** این یک محدودیت ثابت محیط است و برای همهٔ AI Agentها، دستیارها، توسعه‌دهندگان و دستورالعمل‌های پروژه لازم‌الاجراست.

- هرگز از مالک نخواهید Terminal/SSH باز کند، دستور shell اجرا کند، یا خروجی CLI بفرستد.
- راهنمایی مالک باید فقط با رابط گرافیکی cPanel و ابزارهای واقعاً در دسترس انجام شود: File Manager، Git Version Control، Cron Jobs، phpMyAdmin، ویرایشگر فایل‌های پیکربندی، و GitHub Actions UI.
- اجرای سروری باید از طریق Workflow/اسکریپت‌های از قبل پیکربندی‌شده و Cronهای موجود انجام شود؛ مالک نباید دستور shell را در پنل اجرا کند.
- SQL فقط از طریق phpMyAdmin و با هدف مشخص اجرا شود. برای بررسی اولیه فقط queryهای read-only؛ هیچ UPDATE/DELETE/ALTER یا اجرای Migration دستی از phpMyAdmin بدون طرح و مجوز جداگانه.
- فایل‌های private مانند `.env` فقط از File Manager ویرایش می‌شوند. هرگز از مالک نخواهید Secret، رمز DB، Merchant ID خصوصی، اطلاعات بانکی یا Token را در چت/GitHub/Notion وارد کند.
- اگر کاری با UIهای موجود قابل انجام نیست، آن را صریحاً «محدودیت دسترسی/نیازمند اقدام میزبان» اعلام کنید و مسیر جایگزین امن پیشنهاد دهید؛ Terminal را فرض نکنید.
- قبل از هر اقدام سروری، دقیقاً مشخص کنید کدام صفحه cPanel، کدام فایل/رکورد و چه تغییری لازم است؛ از مالک فقط تأیید وضعیت یا خروجی sanitized بخواهید.

## ۱) نقش: تکنیکال لید

هر تغییر را مثل یک تکنیکال لید بررسی کن، نه مثل یک کدنویس:

- اثر تغییر روی SPA (`src/`)، API (`backend/`)، پایگاه داده، و مسیر انتشار (`deploy/staging`, `deploy/production`) را قبل از نوشتن کد بنویس.
- ریسک، حالت شکست، و **راه بازگشت** را در همان تسک مشخص کن.
- اگر رفتاری (AC) در تسک روشن نیست: پیاده‌سازی نکن؛ در issue سؤال بپرس و منتظر جواب بمان.

## ۲) تست‌اول (Test First)

قبل از نوشتن هر تسک، تست یا گارد CI آن را بنویس تا خروجی مورد انتظار تأیید شود.

- بک‌اند: PHPUnit feature/unit در `backend/tests/`.
- فرانت: `npm run lint` + `npm run build` (و تست رفتاری در صورت وجود).
- اسکریپت‌های CI/cPanel: تست شل در `ops/ci/test-*.sh` (الگو: `ops/ci/test-cpanel-release-prune.sh`).
- قرارداد API: مسیرها در `docs/backend/openapi.yaml` (با `ops/ci/test-backend-quality.sh` چک می‌شود).

ترتیب اجباری: **تست قرمز → کد → تست سبز**. Commit تسک بدون تست یا بدون چراییِ نبودِ تست پذیرفته نیست.

## ۳) هر خروجی باید قابل بازگشت باشد

- تغییر روی شاخه و در commit مستقل و کوچک؛ هرگز تغییر نامرتبط را با هم commit نکن.
- هر migration باید rollback داشته باشد (`migrate:rollback` در CI اجرا می‌شود).
- بازگشت انتشار باید از طریق سازوکار release قبلی و UI/Workflow پشتیبانی‌شده انجام شود؛ هرگز از مالک اجرای CLI نخواهید.
- هیچ تغییر مستقیم روی Production، دیتابیس، یا فایل `.env` سرور بدون مجوز صریح مالک انجام نشود.

## ۴) تسک بزرگ = چند تسک کوچک روی GitHub

- تسک بزرگ را به sub-issueهای کوچک بشکن؛ هر کدام: معیار پذیرش، تست، و مسیر بازگشت.
- یکی‌یکی انجام بده (قدیمی‌ترین باز اول)، نه موازی و نه نیمه‌کاره.
- برچسب‌ها: `backend`, `frontend`, `bug`, `enhancement`, `documentation`.

## ۵) وضعیت تسک را همیشه کامنت کن

در هر مرحله یک کامنت انگلیسی روی issue بگذار و وضعیت را اعمال کن:

- `started` — شاخه/حوزهٔ تغییر + تستی که قرمز شد
- `in review` — لینک commit/PR + خروجی CI
- `staging verified` — SHA استیجینگ + چه چیزی روی `dev.otragh3.ir` دیده شد
- `blocked` — دلیل واقعی بلاک و چه چیزی لازم است (بدون حدس)
- `closed` — فقط با شواهد (CI سبز + استیجینگ تأییدشده)؛ یا `state_reason=not_planned` اگر رد شد

همهٔ مستندات، گزارش‌ها، بدنهٔ PR، کامنت‌های وضعیت Issue/PR و گزارش‌های Notion باید **فارسی** باشند؛ فقط شناسه‌های فنی (نام فایل، مسیر، SHA، نام دستور، کلید env، کد) به لاتین نوشته می‌شوند. کامنت‌های داخل کد انگلیسی می‌مانند و فقط نقل‌قول متن رابط کاربری فارسی مجاز است. هیچ OTP/کوکی/توکن/`request_id` حساس در کامنت نگذار.

## ۵.۱) اختیار اجرایی و مدل بازبینی

- مالک پروژه اختیار اجرایی مستمر را به Agent مسئول پروژه واگذار کرده است: برنامه‌ریزی، تحلیل، پیاده‌سازی، تست، بازبینی دومرحله‌ای، ایجاد/به‌روزرسانی Issue و PR، Merge به `develop` و انتشار کنترل‌شده Staging در محدوده استانداردها مجاز است؛ برای تصمیم‌های فنی معمول و قابل‌بازگشت تأیید جداگانه لازم نیست.
- Agent مسئول، پاسخ‌گوی صحت تغییر است و باید پیش از Merge یک بازبینی مرحله دوم از دید reviewer انجام دهد؛ این بازبینی باید جدا از مرحله پیاده‌سازی، مبتنی بر Diff کامل، ریسک، تست‌ها، امنیت، سازگاری داده و rollback باشد. هر ایراد حل‌نشده مانع Merge است. هرگز این کنترل را به‌عنوان تأیید انسانی یا GitHub branch protection معرفی نکن.
- اگر برای قضاوت UX/رفتار واقعی، تصویر یا بررسی انسانی لازم باشد، Agent می‌تواند با رعایت Preflight و Release Runbook نسخه دقیق را روی Staging منتشر کند و مالک را برای بازبینی محصول دعوت کند؛ این مجوز شامل Production نیست.
- هرگونه تغییر روی `main`، `deploy/production`، Production runtime/data/config/cron/DNS، Migration عملیاتی، پرداخت/Refund واقعی یا SMS واقعی خارج از اختیار مستمر است. انتشار یا Merge/تغییر شاخه Production فقط پس از تست کامل Staging و تأیید صریح مالک برای همان Source SHA، Package SHA، محیط و عملیات مجاز است.
- قبل از هر انتشار Staging، workflow رسمی، exact Source/Package SHA، Runtime identity، Cron/poller safety، rollback و منع هرگونه اثر جانبی روی Production باید بررسی شود. اگر Preflight یا هویت Runtime مبهم است، توقف و ثبت blocker الزامی است.

## ۶) تست هرگز ضعیف نمی‌شود

- اگر تسکی واقعاً بلاک شد و تست اجازه نداد: تسک را `blocked` کن و همان تست را نگه دار.
- ممنوع: حذف assertion، `skip` کردن تست برای عبور از CI، شل کردن گارد امنیتی، `@ts-ignore`/`phpstan ignore` برای سبز کردن چک، یا پایین آوردن سطح audit.
- باگ = تست جدید که باگ را بازتولید کند، بعد رفع باگ.

## ۷) گارد امنیتی در CI (اجباری)

- `ops/ci/secret-scan.sh` روی هر push/PR اجرا می‌شود و commit شدن رمز/توکن/کلید/`.env` را fail می‌کند.
- تست خود گارد: `ops/ci/test-secret-scan.sh`.
- هیچ secret در مخزن، لاگ CI، کامنت issue، HAR یا اسکرین‌شات نباشد.

## ۸) دیباگ بک‌اند فقط با Debug API استیجینگ

- `GET /api/v1/_debug/{logs,sessions,session-trace}` روی `https://dev.otragh3.ir` با هدر `X-Debug-Token` (مقدار `OTRAGH_DEBUG_TOKEN` از `backend/.env`؛ هرگز چاپ نشود).
- روی پروداکشن این مسیرها 404 هستند؛ دیباگ پروداکشن ممنوع است.
- در لاگ‌ها `Failed API`, `ERROR`, `OTP`, و `request_id` را بگرد.

## ۹) مسیر انتشار

```
develop  →  CI سبز  →  deploy/staging  →  تأیید روی dev.otragh3.ir  →  QC PASS
         →  merge به main
         →  Promote staging release to production (دستی، workflow_dispatch)
         →  deploy/production  →  بررسی روی otragh3.ir
```

- انتشار Backend Staging با GitHub Actions `workflow_dispatch` روی ref دقیق `develop` انجام می‌شود؛ cPanel Cron از قبل `deploy/staging` را pull و deploy می‌کند.
- پیش از dispatch باید روش امن نگه‌داشتن poller تا ثبت Preflight برای SHA بسته‌بندی‌شده مشخص شود؛ از اجرای Migration قبل از تأیید Preflight جلوگیری کنید.
- پروداکشن **فقط** با promotion دستیِ همان commit بسته‌بندی‌شدهٔ `deploy/staging` حرکت می‌کند و باید fast-forward باشد.
- انتشار پروداکشن یا فعال‌کردن قابلیت جدید در پروداکشن نیاز به **تأیید صریح مالک** دارد.
- مقدار promotion، SHA بستهٔ `deploy/staging` است (نه `source_commit` داخل manifest).

## ۱۰) Definition of Done

1. تست/گارد نوشته و سبز شده (یا تست موجود گسترش یافته).
2. CI سبز: `backend-quality.yml` / `backend-cpanel.yml` / `frontend-cpanel.yml`.
3. `release.json` روی `dev.otragh3.ir` با SHA پوش‌شده مطابق است.
4. رفتار روی استیجینگ مثل کاربر بررسی شده (کلیک/تایپ/ثبت)، نه فقط از روی اسکرین‌شات.
5. کامنت وضعیت روی issue، و مستندات مرتبط (`docs/CHANGELOG.md`, `openapi.yaml`, ADR) به‌روز.

## ۱۱) مرجع جاری پرداخت و انتشار Staging

برای هر کار مرتبط با درگاه پرداخت، Payment Link، کارت‌به‌کارت، SMS لینک پرداخت یا انتشار بک‌اند، پیش از اقدام باید آخرین وضعیت و گام بعدی را از [`docs/payments/STAGING_RELEASE_HANDOFF.md`](docs/payments/STAGING_RELEASE_HANDOFF.md) و راهنمای عملیات مالک در [`docs/operations/OWNER_ACCESS_GUIDE_FA.md`](docs/operations/OWNER_ACCESS_GUIDE_FA.md) بخوانید. PR #64 و SHAهای قدیمی داخل بخش‌های پایین‌تر اسناد، تاریخچه‌اند و وضعیت جاری محسوب نمی‌شوند؛ بخش «وضعیت زنده» بالای سند تخصصی فقط پس از Refresh از GitHub معتبر است. گیت فعلی Preflight شامل دو Query فقط‌خواندنی سازگاری پرداخت و تأیید مالک مقید به SHA دقیق `deploy/staging` است؛ `QUEUE_CONNECTION=database` و `CACHE_STORE=database` نیز برای deploy لازم‌اند. مقادیر سرور/DB/.env را حدس نزنید و هیچ Secret یا خروجی خام دیتابیس را ثبت نکنید. پیش از هر اقدام، Branch/Workflow/Package و وضعیت Runtime را از منبع مربوطه Refresh کنید.


## ۱۲) پروتکل اجباری مستندسازی و تحویل بین Agentها

تمام Agentها و دستیارها موظف‌اند در ابتدای هر Prompt، سند [docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md](docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md) را مطالعه و در انتهای هر Prompt/مرحله چک‌لیست آن را اجرا کنند. این سند ترتیب مطالعه منابع، Test-first، ثبت شواهد، به‌روزرسانی docs، گزارش محدودیت‌ها، ثبت Notion و تولید Handoff/Prompt آماده برای دستیار بعدی را تعریف می‌کند.

**پایان کار بدون Handoff کامل مجاز نیست:** مستندات مرتبط Repository، Issue/PR و کامنت انگلیسی، گزارش تاریخ‌دار در Notion و یک گام بعدی دقیق باید ثبت شوند؛ اگر دسترسی یا ابزار مانع شد، کار انجام‌نشده و دلیل آن صریحاً گزارش شود. Notion مرجع هماهنگی است و جایگزین GitHub یا docs نیست.


## ۱۲) تداوم مستقل از گفت‌وگو و مستندسازی پایان هر تسک — الزام دائمی

- هیچ تصمیم، وضعیت، TODO، Prompt، گزارش یا اقدام بعدی نباید فقط در یک گفت‌وگوی ChatGPT باقی بماند. گفت‌وگوها قابل حذف یا محدود شدن هستند و مرجع تداوم نیستند.
- GitHub مرجع حقیقت کد، Branch، Commit، Issue، PR و CI است؛ مستندات مخزن مرجع دانش پایدار، تصمیم‌ها، معماری، Release و handoff هستند.
- در شروع هر گفت‌وگوی جدید، وضعیت زنده GitHub و مستندات جاری را دوباره بخوانید؛ SHA یا وضعیت را از چت قبلی حدس نزنید.
- Definition of Done برای هر تسک، توسعه، Bug Fix، TODO یا تغییر Prompt شامل به‌روزرسانی تمام اسناد متأثر است: حداقل Changelog و در صورت ارتباط AI_CONTEXT، گزارش وضعیت، Roadmap، ADR، API/OpenAPI، QC/Runbook و Release Handoff.
- هر گزارش باید Branch و SHA دقیق، PR/Issue، CI Run و نتیجه واقعی، تست‌ها، فایل‌های تغییرکرده، ریسک‌ها، rollback، موانع و اقدام بعدی با معیار پذیرش را ثبت کند.
- وضعیت‌های تاریخی را حذف نکنید؛ آن‌ها را با تاریخ Snapshot و مرجع جدید supersede کنید. CI سبز را با Merge، Package، Deployment، Runtime verification یا QC یکی ندانید.
- پایان کار بدون به‌روزرسانی مستندات و handoff کامل محسوب نمی‌شود؛ اگر به‌روزرسانی ممکن نیست، تسک باید صریحاً blocked بماند.
- هیچ Automation یا گزارش روزانه‌ای که به یک گفت‌وگوی مشخص وابسته است، جایگزین این پروتکل نیست.


## مرجع رسمی پنج شاخه اصلی و نهایی Otragh

از این پس ساختار شاخه‌های اصلی پروژه دقیقاً شامل **پنج شاخه** زیر است؛ هر پنج شاخه باید در همه گزارش‌های وضعیت، Handoffها، Release checklistها و مستندات معماری/عملیاتی ذکر شوند. حذف یا نادیده‌گرفتن شاخه Frontend از گزارش‌ها مجاز نیست:

| شاخه اصلی | دامنه و مسئولیت |
|---|---|
| `develop` | شاخه یکپارچه‌سازی و توسعه اصلی؛ مبنای توسعه بک‌اند و تغییرات یکپارچه، با CI و بازبینی PR. |
| `main` | شاخه اصلی کد/مرجع ادغام نهایی؛ ادغام فقط پس از ممیزی کامل Divergence و تأیید مالک. |
| `deploy/frontend` | شاخه Artifact/انتشار Frontend که در موجودی Canonical حفظ و از نظر CI و منشأ Artifact ردیابی می‌شود؛ در توپولوژی فعلی cPanel، Runtime/Cron جداگانه‌ای برای آن تأیید نشده و انتشار Staging از بسته یکپارچه Backend انجام می‌شود. |
| `deploy/staging` | شاخه بسته/انتشار Backend Staging؛ فقط از مسیر رسمی artifact-based و با Source SHA و Package SHA دقیق، Preflight، تأیید مالک و QC کنترل‌شده. |
| `deploy/production` | شاخه انتشار Backend Production؛ همواره FROZEN / NO TOUCH تا مجوز صریح و گیت مستقل Production. |

**قواعد گزارش‌دهی و انتشار:**
- در هر پایش، هر پنج HEAD و SHA کامل، آخرین Commit، CI دقیق همان SHA، اختلاف با شاخه‌های مرتبط، PRها و وضعیت Runtime مربوطه جداگانه بررسی و ثبت شوند. اگر شاخه‌ای قابل‌خواندن یا CI آن قابل‌تأیید نبود، «نامشخص/بررسی‌نشده» درج شود؛ مقدار حدسی ممنوع است.
- کیفیت Frontend باید مستقل از منطق Backend با lint، unit test و build کنترل شود؛ اما در توپولوژی فعلی Staging، خروجی SPA داخل بسته Backend قرار می‌گیرد و Runtime جداگانه‌ای برای Frontend روی cPanel وجود ندارد. بنابراین QC Staging باید هم SPA و هم API را در همان Release یکپارچه بررسی کند؛ Workflow مستقل `deploy/frontend` برای این هاست اجرا نمی‌شود.
- پیش از هر Release نهایی Staging، Source SHA و Package SHA بسته یکپارچه Backend باید مشخص و به هم متصل باشند؛ تست‌های Frontend و Backend در CI و سپس رفتار SPA/API روی Runtime واحد Staging بررسی شوند. Preflight و تأیید مالک به Package SHA دقیق مقید است. اگر در آینده Frontend روی هاست/Runtime جداگانه مستقر شد، آن مسیر فقط پس از ADR و تأیید صریح مالک به Release Gate مستقل تبدیل می‌شود.
- پس از تکمیل Staging و PASS مستند و تأیید مالک، آماده‌سازی Production صرفاً به‌عنوان مرحله‌ای جداگانه انجام می‌شود؛ انتشار واقعی Production بدون مجوز صریح جدید ممنوع است.
- PR #32 تا پایان ممیزی Divergence و حل تمام commitهای اختصاصی Main همچنان **BLOCKED — DO NOT MERGE** است. هیچ Merge مستقیم بین شاخه‌های Diverged انجام نشود.

این جدول تعریف ساختاری پنج شاخه اصلی است، نه ادعای سلامت یا آمادگی انتشار آن‌ها. SHA و وضعیت هر شاخه باید در هر اجرای پایش از GitHub دوباره خوانده شود.


### Snapshot تاریخی مسیرهای CI و انتشار — superseded by the current Staging topology section below

- **Frontend:** `main` → `.github/workflows/frontend-cpanel.yml` (روی push به main یا اجرای دستی) → build/test/package → fast-forward انتشار Artifact به `deploy/frontend`. آخرین HEAD خوانده‌شده `deploy/frontend`: `bf0df69ced065935a4b543178c9c3fbc9203d709`. پیام همان Commit منبع `bd49d08f684c8b85ccf8e7e1bf730adad09098b9` را ذکر می‌کند. در این پایش برای SHA منبع، Workflow Run یا Check سبز قابل بازیابی نشد؛ بنابراین CI Frontend را PASS اعلام نکنید. Compare بین `main` و `deploy/frontend` پاسخ «No common ancestor» داد؛ این شاخه را به‌عنوان شاخه Artifact انتشار در نظر بگیرید و Merge تاریخچه‌ای با main انجام ندهید.
- **Backend Staging:** `develop` → `.github/workflows/backend-cpanel.yml` با `workflow_dispatch` فقط روی ref `develop` → بسته‌سازی Backend و انتشار Artifact به `deploy/staging`. اجرای آن بدون بررسی Cron/poller، Preflight، Source SHA و Package SHA دقیق، و تأیید مالک ممنوع است.
- **Production:** `deploy/staging` → `.github/workflows/promote-production.yml` با `workflow_dispatch` و ورودی اجباری SHA کامل ۴۰ کاراکتری از Commit بسته‌بندی‌شده روی `deploy/staging` → fast-forward به `deploy/production`. این مسیر فقط پس از PASS کامل Staging QC و مجوز صریح و جداگانه مالک قابل استفاده است؛ تا آن زمان Production FROZEN / NO TOUCH باقی می‌ماند.

در نتیجه، پنج شاخه Canonical شامل دو شاخه کد (`develop` و `main`) و سه شاخه Artifact/انتشار (`deploy/frontend`، `deploy/staging`، `deploy/production`) هستند. این دسته‌بندی به معنی وجود سه Runtime مجزا نیست: در توپولوژی تأییدشده cPanel، `deploy/frontend` یک Artifact lane جداگانه و فعلاً غیرفعال برای Runtime این هاست است؛ بسته Staging از Workflow Backend ساخته می‌شود و SPA را همراه Laravel منتشر می‌کند.


## توپولوژی اجرایی جاری Staging — بازبینی 2026-12-03

- مرجع توپولوژی Runtime، موجودی تأییدشده مالک در `docs/deployment/CPANEL_BACKEND.md` است: فقط یک cPanel repository برای Backend روی `deploy/staging` و یک poll/deploy Cron بک‌اند به‌همراه Scheduler و Queue ثبت شده‌اند؛ Repository یا Cron جداگانه‌ای برای Frontend در هاست فعلی تأیید نشده است.
- Workflow رسمی `.github/workflows/backend-cpanel.yml` از `develop`، SPA را build می‌کند و فایل‌های خروجی را داخل بسته Backend/Laravel قرار می‌دهد؛ همین بسته به `deploy/staging` منتشر و توسط Poller بک‌اند مستقر می‌شود.
- `deploy/frontend` همچنان یکی از پنج شاخه Canonical است و باید در موجودی و گزارش‌ها ردیابی شود، اما در توپولوژی فعلی، شاخه Artifact تاریخی/مستقل است و نباید به‌عنوان Runtime فعال Staging یا Cron مجزا فرض شود. Workflow مستقل Frontend را برای هاست فعلی dispatch نکنید.
- QC نهایی Staging باید Frontend و Backend را به‌عنوان دو لایه از یک Release یکپارچه بررسی کند: Source SHA، Package SHA، manifest، SPA assets، API، cookie/session، پرداخت Sandbox، POS، سفارش، گزارش‌ها و عملیات. موفقیت CI به‌تنهایی Runtime/QC را ثابت نمی‌کند.
- هر تغییر آینده که بخواهد Frontend را به هاست یا Runtime جداگانه منتقل کند، نیازمند ADR، بررسی مسیر rollback، تأیید توپولوژی توسط مالک و اصلاح Runbook پیش از اجراست.
- این سیاست، انتشار Production را مجاز نمی‌کند. `deploy/production` همچنان FROZEN / NO TOUCH است و هر انتشار Production به مجوز صریح و جداگانه مالک نیاز دارد.


## 13) قانون قطعی کیفیت، CI و تست خودکار — برای تمام Agentها و چت‌ها

مرجع تفصیلی و الزام‌آور: [سیاست اجباری کیفیت، تست خودکار و انتشار](docs/operations/QUALITY_GATE_POLICY_FA.md).

- **هیچ قابلیت، اصلاح، Refactor یا تغییر پیکربندی بدون تست خودکار متناسب و CI سبز روی SHA دقیق PR اجازه Merge به `develop` یا انتشار روی Staging ندارد.**
- Test-first اجباری است: برای Bug ابتدا تست بازتولیدکننده؛ برای Feature ابتدا Acceptance Tests و سناریوهای منفی/مرزی/امنیتی.
- CI باید برای تمام Pull Requestها و تمام Pushهای `develop` اجرا شود و Path Filter نباید تغییرات را مستثنا کند.
- Workflow انتشار Staging باید همه Quality Gateها را پیش از Package/Publish پاس کند. شکست هر تست یعنی توقف Release.
- هیچ تست/Assertion، Secret Scan، Dependency Audit یا گارد امنیتی را برای سبزکردن CI حذف، Skip یا تضعیف نکنید.
- همه Agentها باید تست‌های مرتبط را خودشان ایجاد و اجرا کنند و Run URL، SHA و نتیجه را ثبت کنند.
- **واگذاری F12، Console، Network، HAR، Cookies، Storage، Headers یا Tokens به مالک برای عیب‌یابی معمول ممنوع است.** ابتدا از CI، Unit/Feature/Integration، Playwright، API tests، Debug API مجاز Staging و لاگ‌های sanitized استفاده کنید.
- اگر فقط دسترسی خصوصی مالک لازم است، یک اقدام مشخص و حداقلی درخواست کنید؛ مالک مسئول تحلیل فنی یا اجرای تست‌های فنی نیست.
- Required status check در Branch protection/Ruleset باید از طریق Issue #39 توسط Owner/Admin اعمال شود. تا زمان تأیید آن، محدودیت Merge از نظر فنی تضمین نشده و باید صریحاً اعلام شود.
- Definition of Done و حداقل تست‌ها در سند سیاست کیفیت آمده است. هیچ تسکی بدون تست/CI/مستندات/Handoff کامل نیست.


## Current Admin session reliability investigation (2026-12-06)

For any agent or chat continuing the intermittent Firefox/Admin false-logout investigation, read [docs/operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md](docs/operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md) first. It is the self-contained, cross-agent source of truth for the reported behavior, merged mitigations, current PR and CI run IDs, live-origin failure evidence, relevant code paths, unconfirmed hypotheses, safety boundaries, required regression tests, and Definition of Done.

Do not ask the owner to collect browser DevTools, HAR, cookies, tokens, or routine diagnostics. Continue autonomously through implementation, regression testing, CI retries, and documentation updates. Do not weaken authentication/rate limits or change Production. Do not claim resolution until the documented Definition of Done is met.


## Admin session investigation — current checkpoint (2026-12-06)

The current fix and exact-head CI evidence are recorded in [docs/operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md](docs/operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md). PR #196 adds Laravel route-level session blocking for Admin/auth routes to prevent concurrent authenticated responses from overwriting logout/session state. Exact-head CI #47638114442 passed. The real-origin acceptance workflow is manual-only after approved Staging deployment; no deployment has occurred and Production remains frozen. Future agents must preserve this distinction: CI green is not post-deployment runtime acceptance.


## Admin session fix — merged checkpoint (2026-12-06)

PR #196 is merged to `develop` at `bd2a84174ffdfba777d94234275f8999a88b0e72`. Post-merge CI #47638649788 passed all gates, including the MySQL session lock test. Live-origin workflow #47638649871 passed syntax validation and skipped the deployed-Staging test by design; dispatch it only after the approved Staging deployment. The code-level fix is merged but runtime acceptance is still pending. Read the full [Admin session reliability handoff](docs/operations/ADMIN_SESSION_RELIABILITY_HANDOFF.md). Production remains frozen.


## ۱۴) قانون Browser E2E محلی و ایزوله — Issue #192

- Workflow مرجع PR برای Browser E2E محلی: `.github/workflows/local-admin-browser-e2e.yml`. این Workflow باید فقط از MySQL موقت، Laravel محلی و Vite محلی استفاده کند؛ هیچ Secret مربوط به Staging/Production نباید به PR event برسد.
- حساب Admin محلی باید با Triggerهای واقعی UI سازگار باشد؛ در حال حاضر `admin` یا شمارهٔ مجاز Admin به `admin` نگاشت می‌شود. از ساخت Username دلخواهی که UI آن را Admin تشخیص نمی‌دهد خودداری کنید.
- درایورهای پرداخت و SMS در Browser E2E محلی باید صریحاً Fake باشند. هیچ تماس واقعی با درگاه، SMS، سرویس OTP بیرونی یا Production مجاز نیست.
- Seeder اختصاصی E2E فقط در `APP_ENV=testing` قابل اجراست. داده‌های مصنوعی هر Job در دیتابیس موقت ساخته می‌شوند و با حذف Service Container از بین می‌روند؛ از داده یا شماره مشتری واقعی استفاده نکنید.
- تست‌های تغییردهنده داده باید مالک fixture و cleanup مشخص داشته باشند. در محیط محلی CI، حذف دیتابیس موقت در پایان Job cleanup نهایی است؛ در Staging، fixture پایدار بدون طرح cleanup و تأیید مستقل مجاز نیست.
- Screenshot شکست فقط در اجرای محلی و با دادهٔ مصنوعی مجاز است. Cookie، Session/XSRF Token، OTP، Authorization Header، PII، HAR خام و Playwright Trace نباید ذخیره یا Artifact شوند.
- Workflowهای credentialed Staging فقط روی Revision معتبر `develop` و طبق مرز Secretهای خودشان اجرا می‌شوند؛ PR event باید فقط syntax/contract validation انجام دهد.
- موفقیت Local Browser E2E جایگزین Staging runtime QC نیست. هر گزارش باید SHA دقیق، Run URL، Browser/Viewport، سناریوها، نتیجه و Artifact sanitized را جدا ثبت کند.
- توسعهٔ پوشش #192 باید به سناریوهای مستقل تقسیم شود: Admin/invoice/customer/catalog، Customer OTP/account، guest cart/checkout exactly-once، Payment Link mock/sandbox، SMS mock و Release identity. تست ناموفق را حذف یا Skip نکنید؛ علت را رفع و همان سناریو را دوباره اجرا کنید.

## ۱۵) وضعیت جاری Issue #192 — Customer OTP E2E (2026-12-30)

- PR #450/#451/#452 در `develop` ادغام شده‌اند؛ Develop HEAD فعلی: `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`.
- Customer OTP Browser E2E فقط در پروفایل Local `full` اجرا می‌شود. تست در Chromium و Firefox باید از UI واقعی `/login` درخواست OTP کند، OTP را فقط از Debug API محدود به Local/Testing بگیرد، کد را تأیید کند و نشست مشتری را از `/api/v1/me` تأیید کند.
- پروفایل Protected Staging `auth-session` فقط Admin login/session/recovery/logout را اجرا می‌کند؛ نباید OTP Debug Token یا Customer OTP fixture را دریافت کند.
- Post-merge evidence: Backend Quality #52794380035 PASS؛ Local Browser #52794380125 PASS؛ Staging Admin Auth #52794380150 PASS. Local Customer OTP در هر دو مرورگر و Staging Admin auth-session در هر دو مرورگر موفق شده‌اند.
- شکست تاریخی #52793126617 پس از #451 ناشی از اجرای Customer OTP در Staging `auth-session` بود؛ #452 آن را اصلاح و Post-merge PASS جدید مرز محیط‌ها را تأیید کرد.
- OTP، cookie، session، CSRF/XSRF token، Authorization header، PII و HAR خام نباید در log، artifact، Issue، PR یا Notion ذخیره شوند.
- این مرحله به معنی تکمیل #192، پذیرش کامل Staging یا مجوز Release نیست. Customer account/profile، checkout exactly-once، guest-cart persistence/merge طبق معیار ثبت‌شده، Payment Link/Sandbox callback، SMS Mock و Firefox warm-profile release transition همچنان باز هستند. #33 جداگانه باز است؛ Production FROZEN / NO TOUCH.

## ۱۶) مدیریت پروژه و Portfolio شرکت — POL-21 (2027-01-01)

- استاندارد شرکت: [POL-21 — Project Operations & Portfolio Management](https://github.com/telar-lab/engineering-system/blob/main/docs/34-project-operations-management.md)؛ نسخه 1.0.0 روی main ادغام و مؤثر شده است.
- Company Portfolio در Notion: https://app.notion.com/p/448b73a448ec81c39902cf583f9cbb2b. این صفحه فقط نمای مدیریتی/تداوم است؛ GitHub Issues/PR/Actions منبع حقیقت اجرای فنی هستند.
- GitHub Project اجرایی Otragh هنوز ایجاد/راستی‌آزمایی نشده است؛ پیگیری مرکزی: https://github.com/telar-lab/engineering-system/issues/58. پس از ایجاد، URL آن باید در Project Profile و Notion ثبت شود؛ تا آن زمان وضعیت را NOT CREATED / NOT VERIFIED گزارش کنید.
- برنامه‌ریزی شرکت هفتگی و Iteration پایه دوهفته‌ای است؛ قاعده پروژه Otragh یعنی WIP=1 و اجرای ترتیبی سخت‌گیرانه‌تر است و بدون تصمیم مستند جایگزین نمی‌شود.
- هر روز، Issue فعال باید خروجی قابل مشاهده، گام بعدی و Blocker را ثبت کند. از Issueهای موازی یا کپی تسک‌ها در Notion خودداری کنید.
- Statusها و درصد پیشرفت باید مبتنی بر معیار پذیرش و Evidence باشند. Merge یا CI PASS به‌تنهایی به معنی Staging acceptance، Release یا Production readiness نیست.



## ۱۷) توسعه خودگردان و پیوسته — ACDP-01 / POL-20 v1.1.0 (2027-01-01)

- پروتکل مرکزی: [ACDP — Autonomous Continuous Development](https://github.com/telar-lab/engineering-system/blob/main/docs/35-autonomous-continuous-development.md).
- استاندارد عامل: [POL-20 v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/docs/31-agent-operating-and-api-efficiency.md) و [agent-operating-protocol Skill v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/skills/agent-operating-protocol/SKILL.md).
- پس از تعیین تکلیف هر Issue/PR/Sprint، صف زنده را دوباره بررسی کن و کار بعدی Ready و بدون مانع را انتخاب کن؛ منتظر پیام تکراری «ادامه بده» نمان.
- قانون Otragh یعنی WIP=1 و اجرای ترتیبی سخت‌گیرانه‌تر از cadence شرکت است و همچنان حاکم می‌ماند: فقط یک Issue اصلی فعال؛ کارهای CI/مستندسازی فقط اگر مستقیماً برای همان تحویل لازم‌اند.
- با تکمیل یک Issue، صرفاً به‌دلیل بستن آن متوقف نشو؛ Issue بعدی را از Roadmap/Backlog مصوب انتخاب کن، اما کار اصلی موازی نساز و وابستگی‌ها را دور نزن.
- اگر یک کار Blocked است، علت و شرط رفع را ثبت کن و فقط کارهای مجاز و مستقل را ادامه بده؛ WIP=1 برای کار اصلی حفظ شود.
- در هر نشست، کار را تا پایان ظرفیت واقعی ابزار/نشست یا نبود کار Ready ادامه بده. پیش از محدودیت نشست، Handoff را با Base/Head SHA، Issue/PR، تست‌ها، Blockerها و Next Safe Action به‌روز کن. اجرای پس‌زمینه یا نامحدود ادعا نکن.
- این پروتکل هیچ مجوز جدیدی برای Production، انتشار، Staging خارج از Runbook، پرداخت/SMS واقعی، DB write، Cron/env/Secret/Access یا تغییر شاخه‌های Production ایجاد نمی‌کند. مرزهای همین AGENTS و Project Profile مقدم‌اند.
