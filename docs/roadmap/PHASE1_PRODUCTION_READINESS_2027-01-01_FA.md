# برنامه اجرایی آمادگی Production فاز اول Otragh

**نسخه:** 1.0  
**تاریخ:** 2027-01-01  
**مبنای اولیه:** `develop` = `a8920331ec54f18086e75b1f083e948d9598cd1b`؛ **Develop جاری پس از PR #513:** `ff30b62c35e18d224979aa6ff52713160aa404d9`

این سند برنامه اجرایی مرجع برای تکمیل فاز اول است. تاریخچه اسناد قبلی حفظ می‌شود؛ این سند فقط وضعیت و ترتیب اجرای جاری را مشخص می‌کند. این برنامه مجوز انتشار Staging یا Production نیست.

## 1. روش اجرا

Backlog فعلی GitHub Issues حفظ می‌شود و Sprintها با وضعیت زنده کد، PR، CI و معیارهای پذیرش همگام می‌شوند. روش اجرا Kanban سبک با تحویل مستمر و WIP=1 است؛ مطابق AGENTS.md فقط یک Issue فعال به‌صورت ترتیبی پیش می‌رود، بدون موازی‌کاری یا نیمه‌کاره‌گذاشتن. اولویت پیش‌فرض قدیمی‌ترین Issue باز است؛ وابستگی، ریسک Critical/High یا کار در حال اجرا فقط با دلیل ثبت‌شده می‌تواند ترتیب را تغییر دهد. Sprintها بسته‌های هدف‌دارند، نه چرخه‌های تشریفاتی. GitHub تنها Backlog اجرایی است و Notion دفتر هماهنگی و تداوم.

## 2. دامنه فاز اول

فاز اول باید یک استقرار مستقل و قابل اتکا برای کسب‌وکار آغازین Otragh فراهم کند: فروشگاه و سفارش‌گیری، مدیریت و POS، مشتریان و CRM پایه، فاکتور و جریان مالی عملیاتی، گزارش فروش و صندوق، احراز هویت و مجوزهای واقعی، تجربه فارسی/RTL و responsive، تست خودکار و عملیات قابل پشتیبانی.

مواردی مانند Multi-tenant SaaS، چندشعبه‌ای پیشرفته، AI Operations، اپلیکیشن Native، Microservices و COGS پیشرفته در مسیر توسعه بعدی‌اند؛ مگر اینکه در محصول فعال یا تعهدشده باشند. قابلیت ناقصِ در معرض کاربر باید تکمیل یا با Feature Flag/UX روشن غیرفعال شود.

## 3. مبنای جاری در 2027-01-01

| شاخه Canonical | HEAD | Protected |
|---|---|---|
| main | 6667cbd6a646752f4693eef88d5e6910615ce863 | false |
| develop | ff30b62c35e18d224979aa6ff52713160aa404d9 | false |
| deploy/frontend | eaf49a524fa6bbfb6c2e0cd4daf842338d518150 | false |
| deploy/staging | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | false |
| deploy/production | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | false |

تمام پنج شاخه در GitHub protected=false هستند؛ کنترل PR/review/CI فعلاً دستی و جبرانی است.

- Develop SHA `ff30b62c35e18d224979aa6ff52713160aa404d9` پس از merge PR #513؛ post-merge Backend Quality PASS.
- PR #513 برنامه فاز اول و Governance ادغام شده است. PR #512 superseded/closed و PR #514 جایگزین فعال آن است.
- PR #514 / Issue #368: head `bed25dafc38d5cc07b6063c47075fd1c28634376`، 0 behind / 16 ahead. Backend Quality exact-head PASS؛ Browser E2E exact-head در حال اجرا. PR Draft و نیازمند independent R2 review.
- Test-first evidence: روی head قدیمی `9146dae114952cbb1fbcb88c51cad1ec80336ef0` رگرسیون فیلتر با 1 fail / 549 pass / 3607 assertions بازتولید شد؛ اصلاح نهایی اعمال و Backend Quality PASS شده است.
- E2E روی code head `00b930401bc079f4d61d06419157cf09a654ce7d` در Chromium و Firefox PASS؛ exact merge-head bed25 هنوز منتظر تکمیل Workflow است.
- deploy/staging و deploy/production هر دو روی `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0` هستند؛ Staging قدیمی و Diverged است. انتشار فقط از package workflow رسمی؛ merge تاریخچه ممنوع.
- Engineering System: approved baseline v1.0.0 (untagged) `66d6cc02784a8145c165dcae26908dd74da2dedc`; current effective main HEAD `584fd058583c9cb16449302694009cc468d05386`; POL-20 v1.0.0 effective. Skill SHAs در Project Profile.
- Cron live schedule، Runtime identity و backup restore drill: NOT VERIFIED.
- Production و deploy/production: FROZEN / NO TOUCH؛ هیچ Staging dispatch، Migration، پرداخت/Refund واقعی، SMS واقعی یا Production action انجام نشده است.
## 4. نقشه اجرا

### Gate 0 — Baseline و کنترل جریان

ثبت SHA پنج شاخه canonical، CI دقیق هر SHA، وضعیت همه Issue/PRها و وابستگی‌ها؛ همگام‌سازی Sprint Plan، Regression Register، AI_CONTEXT، Roadmap، Changelog و Notion؛ ثبت Release Control Register شامل Source SHA، Package SHA، Run، Preflight، Runtime identity، QC، Approval و rollback. مبنای مرکزی Engineering System: Approved baseline v1.0.0 (untagged) با SHA `66d6cc02784a8145c165dcae26908dd74da2dedc`؛ current effective main HEAD در زمان ممیزی `584fd058583c9cb16449302694009cc468d05386` و POL-20 v1.0.0 effective. Skillهای مرتبط v1.0.0 با SHA فایل‌ها در Project Profile ثبت شده‌اند.

### Sprint 0 — Stabilization و critical journeys

وضعیت: IN PROGRESS / NOT ACCEPTED.

ترتیب اجرا:
1. #512/#368: رفع شکست Backend و Firefox، تکمیل API و سپس UI/Export صورت‌حساب.
2. #357: Reorder، حفظ مشتری/گزینه/fulfillment و fail-closed برای داده نامعتبر.
3. #378: پذیرش Reorder روی نسخه هم‌تراز Staging با fixture مصنوعی قطعی.
4. #382: پذیرش retry/idempotency دریافت و exactly-one Receipt/Allocation.
5. #269: جداسازی workspaceهای تکراری و cleanup/logout.
6. #192: ماتریس E2E حیاتی، Firefox warm-profile، responsive/visual و سناریوهای باقی‌مانده.
7. #33: انتشار/QC رسمی Staging پس از عبور از گیت‌ها و مجوز دقیق.

Exit: تمام سناریوهای حیاتی ماتریس QC روی Release SHA مشخص PASS؛ بدون Critical/High defect؛ هیچ flaky test پنهان یا assertion تضعیف‌شده.

### Sprint 1 — Finance Integrity و Customer 360

1. cross-module review و تست PRهای #508 تا #511.
2. تکمیل #512 و UI/Export #368.
3. #360 Adjustment Ledger و سازگاری با Payment/Receipt تاریخی.
4. بخش‌های باقی‌مانده #362 و #363 برای فروش، وصول، برگشت و بستن شیفت.
5. تطبیق #373 و #376 با عدم دوباره‌شماری.
6. تطبیق #366 و #29 با منبع مالی canonical.
7. ماتریس مالی شامل نقدی/POS/آنلاین، پرداخت جزئی/کامل، چند رسید، برگشت دریافت، Refund، Void، Legacy، retry، concurrency و مرزهای زمانی تهران.

Exit: هر رویداد مالی دقیقاً یک بار شمرده شود؛ مانده و گزارش‌ها reconcile شوند؛ رویدادهای تاریخی بازنویسی نشوند؛ Audit، Authorization و تست‌های exact-SHA PASS باشند.

### Sprint 2 — Security، RBAC و Admin Workspace

- #372: enforcement واقعی Backend و تست مثبت/منفی نقش‌ها و scopeهای فعال.
- #269: اثبات جداسازی state، Draft، نشست و cleanup.
- #83/#97: تطبیق حساب مشتری و ویرایش Auditدار فاکتور.
- #273: بررسی کارایی با benchmark قبل/بعد.
- UX review بر اساس وظایف نقش‌ها و حالت‌های loading/empty/error/permission/success و responsive/RTL.

Exit: دسترسی غیرمجاز در Backend رد شود؛ UI و API مدل مجوز واحد داشته باشند؛ داده بین workspaceها نشت نکند.

### Sprint 3 — Operational Readiness و ماژول‌های انتخابی

- ممیزی تنظیمات، providerها، queue/scheduler، health، logging و عملیات.
- تعیین تکلیف #369 و #370 بر اساس دامنه فعال/تعهدشده؛ COGS و حسابداری کامل افزونه‌اند مگر خلاف آن ثبت شده باشد.
- #358/#359: رضایت، لغو عضویت و کمپین؛ Bulk SMS تا تأیید دامنه و provider غیرفعال بماند.
- امنیت وابستگی، secret scan، authorization، rate limiting، privacy-safe logging، backup/recovery و runbook.
- کارایی و پایداری query، queue retry و idempotency.

Exit: قابلیت‌های فعال ایمن و قابل پشتیبانی باشند؛ قابلیت ناقص خاموش/محدود شود؛ Runbook و recovery evidence آماده باشد.

### Gate 4 — Staging Release Candidate

انتخاب Source SHA دقیق پس از merge و post-merge CI؛ اجرای Workflow رسمی package از ref دقیق `develop`؛ ثبت Package SHA، Source SHA، Run و manifest؛ کنترل Cron poller و Preflight read-only؛ approval مالک مقید به Package SHA؛ تطبیق `release.json`، `/up`، `/api/v1/meta` و SPA assets؛ QC رفتاری با داده مصنوعی، mock/sandbox payment و fake SMS؛ ثبت evidence و rollback/recovery.

### Gate 5 — Production authorization

پس از PASS کامل Staging، گزارش Release Readiness مستقل آماده شود. Promotion، migration و هر عملیات Production فقط با دستور تازه و صریح مالک برای Action، Target، Environment، Package SHA و Scope دقیق مجاز است.

## 5. Definition of Ready / Done

Ready: مسئله، outcome، scope/non-goals، dependency، affected layers، acceptance criteria، risk، test، migration/rollback و evidence روشن باشد.

Done in Develop: test-first، تست‌های متناسب با ریسک، Review، تمام CI لازم روی exact PR head، post-merge CI روی exact Develop SHA، مستندات/API/ADR/Changelog به‌روز و Issue/PR دارای شواهد.

Staging Verified: علاوه بر موارد بالا، Package/Source SHA دقیق، Runtime identity، health، walkthrough واقعی با داده مصنوعی، browser/API regression، محیط/زمان/evidence و reviewer ثبت شده باشد.

Merge ≠ deploy؛ deploy ≠ runtime verification؛ runtime health ≠ business acceptance.

## 6. Branch و merge controls

تغییرها فقط از branch کوتاه‌عمر و PR به `develop`؛ پنج شاخه canonical حفظ شوند: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`. هیچ تغییر مستقیم روی شاخه‌های اصلی یا deploy branch. اختلاف staging از مسیر package workflow حل شود، نه merge تاریخچه یا broad cherry-pick. وضعیت branch protection را مفروض نگیرید؛ `develop` در Snapshot `protected=false` گزارش شده و کنترل جبرانی دستی لازم است.

## 7. شاخص‌های پیشرفت

چهار شاخص جدا گزارش شود: (1) Implementation coverage، (2) Automated evidence coverage، (3) Staging acceptance، (4) Release readiness. برای هر کدام denominator، وزن، SHA و تاریخ Snapshot درج شود. تا تعریف وزن دامنه، درصد کلی بدون denominator اعلام نشود. تعداد Issue/PR یا تست خام جایگزین شاخص نیست.

## 8. ریسک‌ها و بلاکرهای جاری

| ریسک | اقدام |
|---|---|
| PR #512: PHPStan و Firefox AbortError | بازتولید، رفع علت، حفظ assertion و exact-head CI |
| Staging قدیمی و Diverged | package workflow رسمی؛ عدم merge تاریخچه |
| Cron poller زنده تأیید نشده | تصویر تازه cPanel از مالک؛ بدون تغییر Cron |
| RBAC runtime ناقص | تکمیل #372 با تست منفی Backend |
| مالی چندماژولی reconcile نشده | ماتریس end-to-end و تست MySQL |
| مستندات قدیمی | این سند مرجع جدید؛ همگام‌سازی مستندات و Notion |

## 9. مرزهای ایمنی

Production و `deploy/production` FROZEN / NO TOUCH. cPanel بدون Terminal/SSH؛ از مالک CLI، DevTools، HAR، Cookie یا Header نخواهید. Migration دستی یا SQL write ممنوع. Secret/PII در اسناد ثبت نشود. پرداخت واقعی، Refund واقعی و SMS انبوه خارج از تست‌اند. Cron، private env، access، DNS، billing و permission تغییر نکند. Staging dispatch یا package publication تا تکمیل Preflight و approval دقیق مالک انجام نشود. Agent اختیار Approval یا Risk Acceptance ندارد.

## 10. منابع

- [AGENTS.md](../AGENTS.md)
- [Agent handoff](../operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md)
- [Quality gates](../operations/QUALITY_GATE_POLICY_FA.md)
- [Staging QC runbook](../operations/STAGING_QC_RUNBOOK_FA.md)
- [Infrastructure registry](../operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md)
- [Product operating model](../operations/PRODUCT_OPERATING_MODEL_FA.md)
- [Sprint regression evidence](../admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md)
- [Engineering System](https://github.com/telar-lab/engineering-system)
- [POL-20](https://github.com/telar-lab/engineering-system/blob/main/docs/31-agent-operating-and-api-efficiency.md)
- [Quality Skill](https://github.com/telar-lab/engineering-system/blob/main/skills/quality-engineering/SKILL.md)
- [Release Skill](https://github.com/telar-lab/engineering-system/blob/main/skills/release-management/SKILL.md)
