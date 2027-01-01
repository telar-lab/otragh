# پروتکل مستندسازی و تحویل کار بین دستیارها — Otragh

**وضعیت:** الزام‌آور برای تمام AI Agentها، دستیارهای کدنویسی، توسعه‌دهندگان و مسئولان QC  
**مرجع اصلی:** این سند به‌همراه `AGENTS.md`؛ در تعارض، محدودیت‌های ایمنی و Delivery Law در `AGENTS.md` مقدم است.  
**هدف:** هیچ مرحله‌ای نباید فقط در حافظه یک دستیار یا متن چت باقی بماند. هر دستیار باید بتواند با خواندن مخزن و دفتر Notion، کار را دقیق و بدون حدس ادامه دهد.

---

## 1. سلسله‌مراتب منابع حقیقت

**الزام عملیات سرور:** برای هر کار مرتبط با cPanel، Deploy، Cron، DB یا مسیر فایل‌ها، پیش از هر سؤال از مالک سند `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` و `docs/operations/CPANEL_CRON_INVENTORY.md` را بخوانید. مسیرهای از قبل ثبت‌شده را دوباره درخواست نکنید. دسترسی cPanel بدون Terminal/SSH است؛ هیچ دستور CLI از مالک نخواهید.

| منبع | مرجع چه چیزی است؟ | چه چیزی را اثبات نمی‌کند؟ |
|---|---|---|
| کد و تاریخچه GitHub | وضعیت واقعی کد، Branch، Commit، Diff | رفتار Runtime یا سلامت Production |
| GitHub Issues / PRs | درخواست، دسته‌بندی، معیار پذیرش، بحث، وضعیت کار | تکمیل قابلیت صرفاً با وجود Issue یا PR |
| GitHub Actions | نتیجه واقعی همان Workflow و SHA | تست دستی Staging یا تأیید Production |
| مستندات `docs/` | معماری/قرارداد فنی، Runbook، تصمیمات و تغییرات مستند | وضعیت زنده‌ای که بعداً تغییر کرده و Refresh نشده |
| Notion: Execution Control & Continuity Log | هماهنگی کلان، تصمیمات مالک، وضعیت مرحله، بلاکر و گام بعد | جایگزین GitHub یا مستندات فنی Repository |
| گفتگو | زمینه موقت و تصمیمات تازه تا زمان ثبت | منبع پایدار برای دستیار بعدی |

**قانون:** ادعاهای مربوط به وضعیت جاری GitHub، CI، Staging یا Production باید پیش از هر اقدام مهم از منبع مربوطه دوباره خوانده شوند. Snapshot قدیمی را به‌عنوان وضعیت زنده نقل نکنید.

## 2. ترتیب اجباری شروع هر Prompt / نشست

هر دستیار، حتی اگر فقط یک Prompt کوتاه دریافت کرد، پیش از تغییر کد یا اعلام وضعیت باید:

1. `AGENTS.md` را کامل بخواند.
2. همین سند را کامل بخواند.
3. `docs/AI_CONTEXT.md` را به‌عنوان نقشه زمینه مطالعه کند؛ هر مورد فنی آن را با کد و اسناد تخصصی جاری تطبیق دهد و محتوای قدیمی را حقیقت قطعی فرض نکند.
4. سند تخصصی مرتبط با حوزه را بخواند؛ برای پرداخت/انتشار بک‌اند، `docs/payments/STAGING_RELEASE_HANDOFF.md` و راهنمای عملیات مالک الزامی است.
5. صفحه Notion با عنوان **Otragh — Execution Control & Continuity Log** را بخواند و آخرین بخش «وضعیت جاری و گام بعدی» را پیدا کند.
6. وضعیت زنده GitHub را Refresh کند: Branch و SHA، Issue و تمام کامنت‌های مرتبط، PR و Diff/Review، Workflow/CI و در صورت نیاز فایل‌های مرتبط.
7. هدف Prompt را به یک Issue/PR یا مرحله مشخص وصل کند. اگر اتصال روشن نیست، پیش از تغییر سؤال بپرسد یا فقط ممیزی read-only انجام دهد.

**هرگز** از روی حافظه، نام فایل، عنوان Issue، خلاصه دستیار قبلی یا Snapshot قدیمی، وضعیت فعلی را حدس نزنید.

## 3. روال اجباری اجرای هر Prompt

### A. طبقه‌بندی و محدوده
- ابتدا Issue را در یکی از دسته‌های رسمی طبقه‌بندی کنید:
  1. API / SMS / Payment Report
  2. QC Bug Report
  3. UI Feature / Change Request
  4. Blank Issue / Maintainers-only
- مسئله، ریشه احتمالی، محدوده، وابستگی‌ها، رفتار مورد انتظار و موارد خارج از Scope را مشخص کنید.
- اگر Acceptance Criteria مبهم است، پیاده‌سازی نکنید؛ سؤال دقیق در Issue ثبت کنید.
- تسک بزرگ را به بخش‌های کوچک و قابل تست تقسیم کنید و کارها را بدون وابستگی موازی نکنید.

### B. طرح قبل از تغییر
پیش از نوشتن کد، در Issue/PR یا گزارش مرحله ثبت کنید:
- Branch پایه و SHA دقیق شروع
- فایل‌ها/لایه‌های تحت تأثیر: Frontend، API، DB، Queue/Scheduler، Provider، Deployment
- Acceptance Criteria قابل سنجش
- تست‌های لازم و نتیجه مورد انتظار Red
- ریسک‌ها، امنیت/حریم خصوصی، سازگاری عقب‌رو
- Migration و روش rollback، در صورت وجود
- Feature flag و وضعیت پیش‌فرض امن
- روش تست و شواهد لازم برای Staging

### C. Test-first و پیاده‌سازی
- برای Bug ابتدا تست بازتولیدکننده بنویسید و Red واقعی را ثبت کنید؛ سپس اصلاح و Green.
- برای Feature، تست‌های پذیرش و مرزهای منفی/امنیتی را پیش از پیاده‌سازی مشخص کنید.
- تست‌ها را حذف، Skip، تضعیف یا بیش از حد Mock نکنید تا CI سبز شود.
- هر تغییر را کوچک، مستقل، قابل بازبینی و قابل Revert نگه دارید.
- هیچ‌گاه صرفاً برای سبزشدن CI، قرارداد API، validation یا گارد امنیتی را ضعیف نکنید.

### D. راستی‌آزمایی
گزارش باید تفکیک کند:
- تستی که واقعاً اجرا شد و نتیجه دقیق آن؛
- تستی که فقط در CI موجود است اما در این مرحله اجرا/مشاهده نشد؛
- بررسی استاتیک کد؛
- رفتار مشاهده‌شده در Staging؛
- موردی که Blocked یا Not verified است.

برای هر CI نتیجه، Workflow Run URL، SHA و شمار تست/Assertion را در صورت موجود بودن ثبت کنید. برای Staging، `release.json`، SHA بسته‌بندی‌شده و سناریوی واقعی اجراشده را ثبت کنید. «CI سبز» را «Staging verified» یا «Production healthy» معرفی نکنید.

### E. ثبت GitHub
- وضعیت Issue را مطابق شواهد به‌روزرسانی کنید؛ چرخه معمول: New → Need info → Ready → In progress → Ready for retest → Closed.
- در هر مرحله کامنت انگلیسی و کوتاه روی Issue ثبت شود: started / in review / blocked / staging verified / closed.
- کامنت به Amirhossein حتماً انگلیسی باشد.
- لینک Commit/PR/CI و تست‌ها را درج کنید؛ هیچ Secret، PII، شماره کامل تلفن، OTP، Cookie، Token، شناسه پرداخت حساس یا داده مشتری درج نشود.
- Issue فقط با پذیرش کامل و شواهد لازم بسته شود. کار Blocked باز بماند. Duplicate/Not planned فقط با دلیل و لینک مستند شود.
- اگر دستیار دسترسی نوشتن ندارد، متن کامنت آماده را در گزارش تحویل ارائه کند و ادعا نکند ثبت شده است.

## 4. مستندسازی اجباری در انتهای هر Prompt / مرحله

مستندسازی بخشی از Definition of Done است، نه کار اختیاری پس از توسعه. هر دستیار باید اسناد متناسب با تغییر را به‌روزرسانی کند:

| نوع تغییر | مستندات لازم |
|---|---|
| تغییر API، Request/Response، Validation | `docs/backend/openapi.yaml` و تست/قرارداد مرتبط |
| تغییر قابل مشاهده برای کاربر یا قابلیت جدید | `docs/CHANGELOG.md` |
| تغییر معماری، مرز ماژول، تصمیم فنی | ADR مناسب در `docs/architecture/adr/` یا مسیر ADR موجود؛ اگر مسیر متفاوت است، ساختار موجود را دنبال کنید |
| تغییر پرداخت، SMS، Provider، Reconciliation | سند تخصصی حوزه در `docs/payments/` یا سند SMS موجود + تست‌ها + راهنمای Release در صورت اثر بر انتشار |
| تغییر Deployment، CI، Cron، cPanel، Migration یا Rollback | Runbook/Workflow doc مربوطه و `AGENTS.md` اگر قانون عمومی تغییر می‌کند |
| تغییر رفتار/ساختار اصلی محصول یا نقشه فایل‌ها | `docs/AI_CONTEXT.md` با شواهد و تاریخ |
| هر Prompt / مرحله، حتی بدون تغییر کد | گزارش مرحله در Notion؛ در صورت کشف واقعیت فنی پایدار، سند مناسب Repository |

قواعد:
- فقط اسناد مرتبط را تغییر دهید؛ از کپی‌کردن متن یکسان در چند فایل و ایجاد اسناد تکراری پرهیز کنید.
- تغییر مستندات باید در همان PR/Commit یا یک Commit مستنداتی مستقل روی Branch توسعه ثبت شود.
- Changelog نتیجه واقعی را ثبت کند، نه برنامه یا ادعای تأییدنشده.
- مستندات API باید با رفتار واقعی کد و تست تطبیق داشته باشند.
- اگر مستندی را نمی‌توان به‌روز کرد، دلیل و محل دقیق آن را در Handoff بنویسید و آن را Blocker مستندات بدانید.
- هیچ Secret، مقدار واقعی `.env`، credential، PII یا dump دیتابیس وارد اسناد نشود.

## 5. قالب اجباری گزارش پایان Prompt (Handoff Record)

در پایان هر Prompt، دستیار باید گزارش را در Notion ثبت و در پاسخ چت نیز خلاصه کند. گزارش باید شامل تمام بخش‌های زیر باشد:

1. **تاریخ و مرحله:** عنوان، هدف و محدوده Prompt.
2. **طبقه‌بندی:** دسته رسمی و شماره Issue/PR.
3. **وضعیت قبل:** Branch، SHA شروع، وضعیت Issue/PR و شواهد مبنا.
4. **کار انجام‌شده:** تغییرات واقعی و فایل‌های کلیدی.
5. **وضعیت بعد:** Branch، Commit SHA، PR و لینک‌ها.
6. **تست‌ها:** نام/دستور اجراشده، نتیجه واقعی، شمار تست/Assertion، CI Run.
7. **Staging/QC:** Release SHA و سناریوهای اجراشده؛ یا صریحاً «انجام نشده / تأیید نشده».
8. **مستندات:** فایل‌های docs به‌روزشده و دلیل هر سندی که نیاز نبود.
9. **GitHub:** کامنت و تغییر وضعیت Issue/PR؛ اگر انجام نشده، علت.
10. **ریسک و Rollback:** اثر DB/Env/Provider، مسیر بازگشت و هر اقدام ممنوع.
11. **بلاکرها و تصمیم‌های لازم از مالک:** دقیق، حداقلی و بدون چند سؤال در یک جمله.
12. **گام بعدی واحد:** دقیقاً یک کار بعدی با ورودی، محل شروع، معیار پایان و شواهد مورد انتظار.
13. **Prompt آماده برای دستیار بعدی:** دستور اجرایی قابل کپی شامل Context، فایل‌های لازم برای مطالعه، Scope، Non-goals، Acceptance Criteria، Tests، Constraints و Expected Handoff.

اگر کاری انجام نشد، آن را صریحاً انجام‌نشده بنویسید. اگر محدودیت ابزار/دسترسی/زمان/Context وجود داشت، دقیقاً مشخص کنید:
- چه چیزی قابل مشاهده/دسترسی نبود؛
- چه چیزی بررسی شد و چه چیزی بررسی نشد؛
- آخرین اقدام موفق کدام است؛
- چه دسترسی یا ورودی مشخصی لازم است؛
- دستیار بعدی از کجا و با چه اقدام read-only ادامه دهد.
هرگز برای پنهان‌کردن محدودیت، نتیجه یا Commit فرضی نسازید.

## 6. Notion: دفتر تداوم اجرای پروژه

صفحه **Otragh — Execution Control & Continuity Log** مرجع مشترک تحویل بین چت‌ها و Agentهاست.

در انتهای هر Prompt/مرحله:
- یک بخش تاریخ‌دار جدید اضافه کنید؛ تاریخ و وضعیت واقعی را درج کنید.
- خلاصه نتیجه، شواهد GitHub، Commit/PR/CI، اسناد تغییرکرده، بلاکرها و تصمیمات مالک را ثبت کنید.
- بخش «وضعیت جاری و گام بعدی» را به‌روزرسانی کنید تا فقط یک نقطه شروع روشن داشته باشد.
- اگر سند تخصصی جدیدی در Repository ساخته شد، لینک آن را در Notion اضافه کنید.
- محتوای قدیمی را بدون دلیل حذف نکنید؛ Snapshot قدیمی را با تاریخ مشخص به‌عنوان تاریخچه نگه دارید.
- پس از نوشتن، نتیجه ابزار را بررسی کنید؛ اگر Warning یا Async Task برگشت، تا تکمیل موفق منتظر بمانید و در صورت نیاز Read-back انجام دهید.

Notion جایگزین GitHub یا `docs/` نیست؛ هرکدام نقش مستقل خود را دارند.

## 7. قواعد محیط و ایمنی که هر Handoff باید حفظ کند

- تمام توسعه، انتشار آزمایشی و QC ابتدا روی Staging انجام شود: `https://dev.otragh3.ir`.
- Production در `https://otragh3.ir` بدون تأیید صریح و موردی مالک تغییر نمی‌کند.
- هیچ Migration، تغییر DB، تنظیمات سرور، Cron، Feature Flag یا فایل `.env` در Production بدون مجوز جداگانه انجام نشود.
- cPanel مالک Terminal/SSH قابل استفاده ندارد؛ هرگز دستور shell/SSH نخواهید. فقط UIهای مستندشده و GitHub Actions UI.
- phpMyAdmin برای بررسی اولیه فقط read-only است؛ Migration یا mutation دستی ممنوع مگر طرح و مجوز جداگانه.
- SMS واقعی، پرداخت واقعی، هزینه‌کرد یا ارتباط بیرونی نیازمند تأیید صریح جداگانه است.
- داده Staging و Production هرگز مخلوط نشود.
- Secret، credential، OTP، Cookie، PII، داده بانکی و محتوای کامل `.env` وارد چت، GitHub یا Notion نشود.
- بکاپ DB دانلودشده به‌تنهایی بکاپ کامل یا بازیابی‌آزمایی‌شده نیست. وضعیت بکاپ را دقیقاً با یکی از این حالت‌ها ثبت کنید: not started / downloaded / integrity checked / isolated restore verified.
- بعد از تراکنش واقعی پرداخت، Restore کردن بکاپ قدیمی روی Production ممکن است سفارش/پرداخت معتبر را حذف کند؛ مسیر refund رسمی و reconciliation را رعایت کنید.
- Branchهای عملیاتی و مسیر Build/Promotion فقط طبق `AGENTS.md` و Runbook جاری تغییر می‌کنند. Merge مستقیم `develop` به deployment branches ممنوع است.

## 8. شروع مجدد پس از قطع گفتگو یا تغییر دستیار

دستیار جدید باید این ترتیب را اجرا کند:
1. مطالعه `AGENTS.md` و این پروتکل؛
2. مطالعه آخرین Snapshot در Notion؛
3. Refresh Branch/SHA، Issue، PR، کامنت و CI از GitHub؛
4. تطبیق Snapshot با وضعیت زنده و ثبت اختلاف‌ها؛
5. انتخاب فقط گام بعدی واحد و ادامه از آخرین نقطه تأییدشده.

اگر شواهد با هم تعارض داشتند، کار تغییردهنده را متوقف کنید، اختلاف را گزارش دهید و از منبعی که مرجع آن داده است وضعیت را دوباره بررسی کنید.

---

## 9. چک‌لیست نهایی قبل از پایان هر Prompt

- [ ] نتیجه با شواهد واقعی پشتیبانی می‌شود و ادعای تأییدنشده ندارد.
- [ ] تست‌ها اجرا شده‌اند یا دلیل عدم اجرا صریح است.
- [ ] docs مرتبط در Repository به‌روز شده‌اند.
- [ ] Issue/PR و کامنت انگلیسی به‌روز شده‌اند یا متن آماده تحویل شده است.
- [ ] گزارش تاریخ‌دار در Notion ثبت شده است.
- [ ] Branch، Commit SHA، CI و وضعیت Staging دقیق هستند.
- [ ] بلاکرها و تصمیمات موردنیاز مالک مشخص‌اند.
- [ ] یک گام بعدی دقیق و Prompt آماده برای دستیار بعدی ارائه شده است.
- [ ] هیچ Production action یا اقدام پرهزینه/بیرونی بدون مجوز انجام نشده است.


## 10. قانون سراسری CI و تست خودکار؛ ممنوعیت واگذاری DevTools

این بخش برای همه Agentها، تمام چت‌ها و تمام ابزارهای AI/IDE لازم‌الاجراست. مرجع تفصیلی: `docs/operations/QUALITY_GATE_POLICY_FA.md`.

- هیچ Feature، Bug Fix، Refactor یا تغییر تنظیماتی بدون تست خودکار متناسب و CI سبز روی SHA دقیق PR نباید Merge شود یا به Staging برسد.
- Test-first اجباری است: Bug با تست بازتولیدکننده؛ Feature با تست‌های Acceptance و منفی/مرزی قبل از پیاده‌سازی.
- CI باید روی تمام PRها و تمام Pushهای `develop` اجرا شود؛ Path Filter نباید تغییرات را از CI خارج کند.
- تست‌ها را حذف، Skip، تضعیف یا Mock غیرواقعی نکنید تا CI سبز شود. تست شکست‌خورده یعنی توقف و رفع علت.
- Agent باید تست‌ها، CI، API checks، Playwright و لاگ‌های مجاز را خودش اجرا/تحلیل کند.
- درخواست از مالک برای F12، Console، Network، HAR، Cookies، Storage، Headers یا Tokens برای عیب‌یابی معمول ممنوع است. شواهد فنی باید با ابزار خودکار و به‌صورت sanitized تولید شود.
- فقط اقداماتی از مالک درخواست شود که واقعاً به اختیار/دسترسی او نیاز دارد؛ مانند cPanel خصوصی، تأیید عملیات مالی/پیامکی یا پذیرش بصری غیرقابل‌خودکارسازی. مالک مسئول تحلیل فنی نیست.
- تا وقتی Issue #39 و Branch protection/Ruleset با Required Check سبز توسط Owner/Admin اعمال و تأیید نشده، محدودیت Merge را تضمین‌شده فرض نکنید؛ این مورد را Governance Blocker اعلام کنید.
- جزئیات دقیق حداقل تست‌ها، گیت‌های انتشار و Definition of Done در سند سیاست کیفیت ثبت شده است.

## ۱۱. تحویل جاری Issue #192 — 2026-12-30

**Develop HEAD:** `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`

### ادغام‌ها و شواهد
- PR #450: local/testing-only OTP debug retrieval و تست‌های منفی امنیتی؛ merge `f50f44549e8fb2f07abf820bc7403267ab99568f`.
- PR #451: Customer OTP Browser E2E در Chromium و Firefox با fixtureهای synthetic؛ merge `50c375e50eb7961d13a10811c5a1fc0e1642cb89`. Exact-head Backend Quality #52792475829: 514 تست / 3,303 assertions و MySQL gates PASS؛ Local Browser #52792475683 PASS.
- PR #452: محدودسازی Customer OTP به Local `full` profile و حفظ Staging `auth-session` به‌عنوان Admin-only؛ merge `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`.
- Post-merge: Backend #52794380035 PASS؛ Local Browser #52794380125 PASS؛ Staging Auth #52794380150 PASS. Customer OTP در Local Chromium/Firefox و Admin auth-session در Staging Chromium/Firefox تأیید شده است.

### مرزهای پذیرش
- Staging Auth PASS فقط Admin login/session/recovery/logout را تأیید می‌کند؛ این نتیجه Full Product QC یا Release Acceptance نیست.
- Customer OTP debug retrieval فقط در Local/Testing مجاز است؛ هیچ Debug Token به credentialed Staging profile داده نمی‌شود.
- OTP، cookie، session، CSRF/XSRF، Authorization، PII، raw HAR و Playwright Trace نباید در گزارش یا artifact ذخیره شوند.
- هیچ Staging package dispatch/deployment/migration، پرداخت یا SMS واقعی یا Production mutation انجام نشده است. Production FROZEN / NO TOUCH.

### گام بعدی
Issue #192 باز می‌ماند. ادامه از Customer account/profile UI و storefront checkout exactly-once؛ سپس guest-cart persistence/merge طبق Acceptance ثبت‌شده، Payment Link/Sandbox callback، SMS Mock و Firefox warm-profile release transition. هر tranche باید Issue/PR مستقل، تست‌اول، exact-head CI و post-merge CI داشته باشد.


## ACDP-01 — Continuous development and resumable handoff

The project follows the central [ACDP-01](https://github.com/telar-lab/engineering-system/blob/main/docs/35-autonomous-continuous-development.md) under [POL-20 v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/docs/31-agent-operating-and-api-efficiency.md) and loads the [agent-operating-protocol Skill v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/skills/agent-operating-protocol/SKILL.md).

- Reconcile current GitHub state before resuming; dated snapshots are not live truth.
- After each completed or triaged item, select the next Ready/unblocked item in the approved queue. Do not stop after one Issue/PR/Sprint or wait for repeated “continue” instructions.
- Otragh's local WIP=1 serial execution rule is stricter and remains in force.
- Preserve project-specific Staging runbook and all Production, data, payment/SMS, secret, access and external-commitment gates.
- At a real session limit, write a portable checkpoint with exact SHA, active item, completed evidence, queue, blockers and next safe action. This is not background or infinite execution.
