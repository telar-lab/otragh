# برنامه اجرایی و Sprint Plan بازطراحی پنل مدیریت و هسته مالی Otragh

- تاریخ مبنا: 2026-12-29
- وضعیت: ACTIVE — برنامه‌ریزی و Sprint 0 در جریان؛ هیچ Sprint محصولی هنوز با شواهد Staging بسته نشده است.
- Parent: [Issue #352](https://github.com/telar-lab/otragh/issues/352)
- معماری مرجع مالی: [Issue #364](https://github.com/telar-lab/otragh/issues/364)
- شاخه یکپارچه‌سازی: develop
- PR فعال Sprint 0: [#353](https://github.com/telar-lab/otragh/pull/353)
- سند ممیزی: [ADMIN_PANEL_AUDIT_2026-12-29_FA.md](../audits/ADMIN_PANEL_AUDIT_2026-12-29_FA.md)

> این Sprintها بر اساس وابستگی و گیت تحویل تعریف شده‌اند، نه تاریخ تقویمی ثابت. تا زمانی که ظرفیت واقعی تیم و برآورد کدپسند هر تسک روشن نشده، تاریخ تحویل قطعی ساخته نمی‌شود. مطابق Delivery Law، تسک‌های وابسته موازی اجرا نمی‌شوند و در هر مقطع یک مسیر اجرایی اصلی فعال می‌ماند.

## 1. هدف و معیار موفقیت

تبدیل پنل Otragh از مجموعه‌ای از ابزارهای فروش/مدیریت به یک محیط عملیاتی و مالی قابل اعتماد برای مالک، مدیر، صندوق‌دار و حسابدار؛ با زبان ساده برای کاربران غیرمتخصص و جزئیات حسابرسی‌پذیر برای کاربران حرفه‌ای.

معیارهای موفقیت:
1. عملیات روزانه با لمس، اسکرول، جست‌وجو، فیلتر و صفحه‌بندی قابل پیش‌بینی در موبایل، تبلت و دسکتاپ انجام شود.
2. هیچ مبلغ «فاکتور صادرشده»، «دریافت‌شده»، «بدهی»، «اعتبار»، «Refund» یا «سود» با مفهوم دیگری اشتباه نشود.
3. تمام اصلاحات مالی با سند مستقل، Audit، actor، زمان، دلیل و linkage انجام شوند؛ Payment/Receipt تاریخی بازنویسی یا حذف نشود.
4. صندوق بر مبنای Tender و رویداد وصول واقعی تطبیق داده شود، نه روش پرداخت انتخاب‌شده هنگام ثبت سفارش.
5. پرونده مشتری یک نمای 360 درجه و صورت‌حساب قابل فهم داشته باشد.
6. بازاریابی و پیامک با رضایت مستند، تفکیک خط/Provider، قالب، کمپین، تاریخچه و لغو عضویت ایمن شود.
7. همه عملیات حساس در Backend مجوزدهی شوند و دسترسی UI به‌تنهایی مرز امنیتی نباشد.
8. تمام تغییرات با تست، CI دقیق SHA، مستندات، Staging Runtime QC و مسیر بازگشت تحویل شوند.

## 2. اصول ثابت اجرا

- GitHub Issues/PR/CI مرجع کد و وضعیت تسک؛ Repository docs مرجع دانش فنی؛ Notion Execution Control Log مرجع هماهنگی و تحویل بین Agentهاست.
- هر Bug: تست بازتولیدکننده Red → اصلاح → Green؛ تست حذف، Skip یا ضعیف نمی‌شود.
- تسک بزرگ به Issueهای کوچک‌تر با AC، تست، وابستگی، ریسک و Rollback شکسته می‌شود.
- Issue تا PASS شدن CI دقیق SHA و Staging QC باز می‌ماند.
- هیچ SMS واقعی/انبوه، پرداخت/Refund واقعی، mutation دیتابیس Production، Migration دستی، تغییر Secret یا تغییر Cron خارج از Runbook انجام نمی‌شود.
- Legacy Unknown از بدهی/وصول قطعی جدا می‌ماند تا تطبیق مستند شود.
- هیچ نقش/مالک اجرایی بدون تأیید تیم به شخصی نسبت داده نمی‌شود؛ در این سند فقط حوزه تخصصی کار مشخص شده است.
- محصول فعلی Otragh در این مرحله بازطراحی کامل به Multi-tenant نیست؛ مدل عملیاتی و Single-tenant-per-deployment تا ADR مستقل حفظ می‌شود.

## 3. Sprintها و ترتیب اجرا

### Sprint 0 — Stabilization و رفع رگرسیون‌های فوری پنل
**هدف:** بازگرداندن رفتارهای روزانه‌ای که پس از Release اخیر خراب شده‌اند و تثبیت ورودی توسعه مالی.

| ترتیب | Issue/PR | کار | وابستگی | خروجی قابل پذیرش |
|---|---|---|---|---|
| 0.1 | PR #353 | اسکرول دو محوره، صفحه‌بندی، لینک تکراری، تبدیل واحد دریافت، تاریخ Dashboard، نام‌گذاری اولیه کمپین، رضایت پیامک | فعال | Frontend/Backend CI سبز و تست رفتاری |
| 0.2 | #357، #378 | ثبت مجدد فاکتور و حفظ options/fulfillment | #353 | Draft مستقل؛ بدون انتقال Payment/Receipt؛ گزینه/تحویل معتبر یا توقف صریح با هشدار |
| 0.3 | #269 | Workspaceهای مستقل و بازیابی تب‌ها/Draftها بعد از Refresh | #353، #357 | دو/سه POS مستقل، persistence و isolation در E2E |
| 0.4 | #270 | دفتر دریافت و تطبیق فاکتورهای قدیمی | #353 و مدل‌های مالی موجود | سناریوهای داده مصنوعی، حفظ Unknown و عدم double count |
| 0.5 | #192، #33 | E2E مسیرهای حیاتی و ماتریس QC | 0.1 تا 0.4 | شواهد Browser/Runtime و Release Gate |

**خروج Sprint:** تمام باگ‌های گزارش‌شده در این بسته روی Staging با سناریوی واقعی کاربر و داده مصنوعی PASS شوند. فقط سبز بودن CI کافی نیست.

### Sprint 1 — Financial Integrity Foundation
**هدف:** تثبیت معنای اسناد و رویدادهای مالی قبل از گسترش گزارش‌ها.

| ترتیب | Issue | کار | وابستگی | خروجی قابل پذیرش |
|---|---|---|---|---|
| 1.1 | #364 | ADR دامنه مالی: Invoice/Order، Payment، Receipt، Allocation، Adjustment، Credit/Debit Note، Refund، Cash Movement و Ledger | Sprint 0 | invariants، lifecycle، API/DB plan، migration/rollback و KPI dictionary |
| 1.2 | #372 | Permission matrix و RBAC حداقل لازم برای عملیات مالی حساس | #364 | Backend default-deny، تست endpointها و UI permission manifest |
| 1.3 | #360 | ویرایش تمام فاکتورها و Adjustment Ledger | #364، #372 | metadata correction برای همه وضعیت‌ها؛ اصلاح مالی با سند immutable |
| 1.4 | #376 | Refund مستقل از Void و Customer Credit | #364، #372 | full/partial refund، idempotency، tender/provider، audit و linkage |
| 1.5 | #363 | تطبیق دریافت، تخصیص، مانده، اعتبار و وضعیت تسویه؛ idempotency race-safe و customer-scoped | #364، #360، #376 | reconciliation قابل تکرار، unique key، replay امن و جلوگیری از double count/cross-customer replay |
| 1.6 | #367 | گزارش روش واقعی دریافت بر اساس Payment/Receipt event | #363 | تفکیک cash/POS/online/manual receipt و تاریخ وصول |
| 1.7 | #373، #362 | Shift/Z-Report و KPIهای فروش/وصول/Refund | #367، #376 | expected cash از tender واقعی، variance و drill-down |
| 1.8 | #368 | صورت‌حساب مشتری: Activity، Outstanding/Open Items، Balance Forward | #360، #363، #376 | مانده اول دوره، گردش، بدهی باز و اعتبار تخصیص‌نیافته |

**خروج Sprint:** سناریوهای unpaid، partial، paid، voided، credit، full/partial refund، receipt reversal، پرداخت فاکتور قدیمی و چند Tender با PHPUnit و MySQL/InnoDB اثبات شوند. هیچ سند تاریخی بازنویسی نشود.

### Sprint 2 — Customer 360 و Marketing Operations
**هدف:** تبدیل مشتری و بازاریابی به جریان‌های یکپارچه و قابل فهم.

| Issue | کار | وابستگی | خروجی |
|---|---|---|---|
| #366 | پرونده 360 درجه مشتری و Timeline | #363، #368 | هویت، تماس، آدرس، notes، خرید، فاکتور، دریافت، بدهی، اعتبار، وفاداری و رضایت |
| #374 | فهرست مشتریان، فیلترهای مالی، آخرین خرید و churn/RFM | #366، #368 | ستون‌های کاربردی، sort/filter سمت سرور و حذف O(N×M) |
| #358 | معماری اطلاعات «بازاریابی و کمپین‌ها» | Sprint 0 | Campaign، Template Library، Coupon/Offer و Delivery History مستقل |
| #359 | Consent event history و opt-out suppression | #358 و کار پایه PR #353 | رضایت versioned، withdraw، preview/dispatch gate و fake-provider tests |

**خروج Sprint:** هیچ مشتری بدون رضایت مستند وارد ارسال نشود؛ Preview با صف واقعی یکسان باشد؛ کمپین می‌تواند بدون کوپن یا با کوپن باشد؛ قالب و نام کمپین مستقل بمانند. SMS واقعی نیازمند مجوز جداگانه است.

### Sprint 3 — Accounting Operations، Inventory و Costing
**هدف:** ایجاد داده عملیاتی قابل اتکا برای حسابداری و سودآوری.

| Issue | کار | وابستگی | خروجی |
|---|---|---|---|
| #370 | دفترکل، درآمد/هزینه، پرداختنی/دریافتنی، بانک/صندوق، دوره مالی و اسناد حسابداری | #364، #372، Sprint 1 | double-entry posting design، reconciliation و audit trail |
| #369 | خرید، تأمین‌کننده، مواد اولیه، Recipe، مصرف، ضایعات و COGS | #364، #370 | خرید و موجودی قابل ردیابی؛ هزینه واقعی از تخمین جدا |

**خروج Sprint:** هیچ سودی از روی فروش ناخالص یا قیمت خرید ناقص محاسبه نشود؛ ثبت‌های دوطرفه تراز باشند؛ تغییرات موجودی و بهای تمام‌شده از اسناد منبع قابل ردیابی باشند.

### Sprint 4 — Business Platform Readiness
**هدف:** آماده‌سازی Core برای انواع کسب‌وکار بدون شکستن محصول فعلی.

- Issue #371: مرزبندی Business/Branch/Location/Channel/Inventory و Strategy استقرار.
- وابستگی: ADRهای #364، RBAC #372، حسابداری/موجودی Sprint 3.
- خروجی: قرارداد tenant/branch و تست isolation؛ مهاجرت Otragh به‌عنوان اولین vertical فقط با rollout و rollback مستند.
- Multi-tenant اشتراکی یا بازنویسی معماری تا وقتی نیاز و اقتصاد آن اثبات نشده، اجرا نمی‌شود.

### Sprint 5 — Admin UX Completion و Release Acceptance
**هدف:** تکمیل ممیزی همه بخش‌ها و پذیرش محصول.

- Parent #352: بستن تمام حوزه‌های ممیزی و حذف موارد تکراری/جای اشتباه قابلیت‌ها.
- #192 و #33: E2E و Release QC.
- ممیزی Browser واقعی موبایل/تبلت/دسکتاپ، RTL، Keyboard، touch, accessibility، loading/empty/error، performance و permission visibility.
- تأیید نقش‌های مالک، مدیر، حسابدار، صندوق‌دار، پشتیبانی مشتری، انبار/خرید، بازاریابی و Viewer.
- خروجی: ماتریس نهایی صفحه/قابلیت/نقش/داده/منبع KPI و Release report با شواهد Runtime.

## 4. Dependency Map

Sprint 0 PR #353 → #357/#378 / #269 / #270 → #364 Finance Domain ADR → #372 RBAC → #360 Adjustments و #376 Refunds → #363 Reconciliation → #367 Tender reporting → #373/#362 Shift & Reports و #368 Customer Statements → #366 Customer 360 → #374 Customer list/RFM.

مسیر بازاریابی مستقل اما مرتبط است: #358 Marketing IA → #359 Consent & campaign safety.

مسیر توسعه کسب‌وکار: #364 + #372 → #370 Accounting → #369 Inventory/COGS؛ سپس #371 Business platform.

تمام Workstreamها در نهایت به #352 Final audit و #192/#33 E2E/Staging acceptance متصل می‌شوند.

## 5. وضعیت پیشرفت مبنا — 2026-12-29

### شاخص‌های برنامه
- Sprint Plan و dependency mapping: **Prepared**.
- ممیزی پنل: **PRELIMINARY / IN PROGRESS**؛ ممیزی Browser کامل هنوز انجام نشده.
- Sprint 0: **IN PROGRESS**؛ PR #353 باز و Draft است.
- Sprint 1 تا 5: **PLANNED / NOT STARTED**؛ Issueهای تخصصی باز هستند.
- Sprintهای پذیرفته‌شده روی Staging: **0**.
- هیچ درصد کلی محصول اعلام نمی‌شود؛ تعداد Issue/PR یا خطوط کد معیار تکمیل محصول نیست.

### وضعیت CI/کد در این Snapshot
- develop: dc40f53ea54c5d75c4840ad88514d894b04bd726
- PR #353 branch در آخرین بررسی: 8edbc057473746e6c814efab2697b804621fb927؛ Run #52588215087 در حال اجرا/صف است. SHA در هر handoff باید Refresh شود.
- Frontend typecheck/unit/build در آخرین اجرای کامل قبلی PASS شده‌اند؛ Backend gate آخرین بار پس از اصلاح Pint/PHPStan وارد PHPUnit شده و به خطاهای fixture/formatting رسید. در آخرین SHA اصلاحات اعمال شده و exact-head run #52588215087 هنوز نتیجه نهایی ندارد. هیچ تستی حذف یا Skip نشده است.
- هیچ Merge به Develop و هیچ Release Staging در این Snapshot انجام نشده است.

### پنج شاخه Canonical
| Branch | Snapshot SHA | قاعده |
|---|---|---|
| develop | dc40f53ea54c5d75c4840ad88514d894b04bd726 | Integration base |
| main | 90f26b6563f44e16d7bb245122b915c308a35213 | Merge ممنوع تا ممیزی Divergence و تأیید مالک |
| deploy/frontend | eaf49a524fa6bbfb6c2e0cd4daf842338d518150 | Artifact branch؛ مسیر مستقل Runtime برای cPanel فعلی فرض نشود |
| deploy/staging | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | Package قدیمی؛ فقط Release pipeline رسمی |
| deploy/production | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | FROZEN / NO TOUCH |

این SHAها Snapshot تاریخی همین سند هستند؛ هر اقدام Release باید پنج HEAD را دوباره از GitHub بخواند.

## 6. Definition of Done برای هر Issue

1. Issue دارای دسته، مسئله، ریشه/فرضیه، scope/non-goals، AC، تست Red/Green، لایه‌های اثر، ریسک و Rollback باشد.
2. تست‌های مثبت، منفی، مرزی، امنیتی، concurrency/idempotency و migration rollback متناسب با ریسک نوشته و اجرا شوند.
3. Frontend: typecheck، unit tests، production build؛ UI flow: Browser E2E.
4. Backend: PHPUnit، Pint، PHPStan و OpenAPI contract در صورت تغییر API.
5. CI روی exact head SHA سبز؛ سپس post-merge CI روی develop سبز.
6. Docs متأثر: Changelog، AI_CONTEXT، ADR، OpenAPI، Runbook و QA report.
7. Issue/PR comment وضعیت فارسی و لینک commit/CI را داشته باشد؛ Issue فقط پس از staging verified بسته شود.
8. Staging: release.json/manifest/source/package SHA، health، داده مصنوعی، سناریوی رفتاری واقعی و QC ثبت شوند.
9. مسیر Rollback و سازگاری داده مستند باشد.
10. Production و deploy/production بدون مجوز مستقل جدید دست‌نخورده بمانند.

## 7. Release Gate تا Staging

مسیر مجاز:
develop → PR CI سبز → merge → post-merge CI سبز → Backend Staging workflow روی ref دقیق develop → Source SHA/Package SHA/manifest → preflight فقط‌خواندنی → تأیید مالک مقید به Package SHA → Staging poller طبق Runbook → Runtime QC → restore دقیق poller و ثبت QC.

محدودیت‌های ثابت:
- cPanel فاقد Terminal/SSH قابل استفاده است؛ از مالک اجرای CLI درخواست نشود.
- فقط Poller ردیف 1 Staging طبق Runbook کنترل می‌شود؛ Scheduler/Queue Staging و تمام Cronهای Production دست‌نخورده می‌مانند.
- ابزار GitHub متصل در این مرحله dispatch دستی workflow را ارائه نمی‌کند؛ اگر این محدودیت باقی بماند، اقدام مشخص GitHub Actions UI از مالک لازم خواهد بود.
- تأیید کلی «انتشار روی Staging» جایگزین approval خصوصی مقید به Package SHA دقیق و Preflight لازم نیست.
- هیچ قدمی برای Production مجاز نیست.

## 8. ریسک‌ها و کنترل‌ها

| ریسک | سطح | کنترل |
|---|---|---|
| دستکاری/دوباره‌شماری Payment و Receipt | بحرانی | immutable event, idempotency, reconciliation |
| Refund بدون برگشت واقعی پول | بحرانی | Refund event مستقل و وضعیت completed |
| Z-report بر اساس payment intent | بحرانی | محاسبه از tender event و shift receipt time |
| Consent ناقص و SMS ناخواسته | بحرانی | default deny, consent history, recheck at dispatch |
| ویرایش فاکتور Paid | بالا | Adjustment/Credit/Debit Note |
| POS tabs و draft mix-up | بالا | instance identity, storage isolation, E2E |
| RBAC فقط در UI | بحرانی | backend authorization و direct API tests |
| Migration/Release شکست‌خورده | بالا | exact-SHA package, preflight, rollback, poller control |
| توسعه بیش از حد پیش از تثبیت Core | متوسط | WIP=1 و dependency gates |

## 9. گزارش مرحله و handoff

در پایان هر Prompt:
- SHA پنج Branch، PR/Issue، CI Run و نتیجه واقعی refresh شود.
- آخرین Sprint/Issue فعال و blocker به‌روزرسانی شود.
- docs/CHANGELOG/AI_CONTEXT و این سند به اندازه تغییرات اصلاح شوند.
- Notion Execution Control & Continuity Log گزارش تاریخ‌دار و گام بعدی واحد دریافت کند.
- Prompt آماده ادامه کار شامل context، فایل‌ها، AC، تست‌ها، non-goals، release gates و expected evidence ثبت شود.



### Addendum — Reorder و Receipt integrity — 2026-12-29
- #353 برای جلوگیری از paid شدن کاذب، Reorder را با Draft جدید deferred/unpaid و بدون انتقال tender قبلی آغاز می‌کند.
- حفظ کامل options و fulfillment در #378 زیرمجموعه #357 است؛ تا وقتی API POS optionها و delivery snapshot را حفظ/اعتبارسنجی نکند، حذف خاموش گزینه یا تبدیل delivery به pickup پذیرفته نیست.
- #363: idempotency key رسید باید داخل transaction بعد از lock مشتری دوباره بررسی شود؛ reuse همان key برای مشتری دیگر رد شود؛ unique-key race باید به replay امن یا conflict کنترل‌شده تبدیل شود.
- #270: payment_method تاریخی، مخصوصاً online بدون Payment ledger، اثبات پرداخت نیست؛ Legacy Unknown از بدهی و وصول قطعی جدا می‌ماند تا reconciliation مستند شود.


## آخرین چک‌پوینت اجرایی — 2026-12-29 23:15 +03:30

- PR #353 روی SHA `cbb338aafd0189368c43c3f2acc6e1d03d63ed44` اجرای کامل [CI #52597584410](https://github.com/telar-lab/otragh/actions/runs/52597584410) را با موفقیت گذراند؛ هر 22 Step موفق شدند.
- این Run شامل Frontend typecheck/unit/build، Backend quality، MySQL/InnoDB idempotency/replay، payment concurrency، Admin session persistence، secret scan و dependency audit بوده است.
- PR #353 همچنان OPEN / DRAFT است؛ در مقایسه با Develop HEAD `1cd366769ed3a573c9ca51e68cd52089fd90a0ed`، تعداد 168 commit جلو و 1 commit عقب است. GitHub در لحظه بررسی mergeable=true گزارش کرده؛ بااین‌حال تا خارج‌شدن از Draft، sync و review، ادغام انجام نشده است.
- `deploy/staging` همچنان روی `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0` است. Package/deploy جدید و Staging Runtime QC انجام نشده؛ صفر Sprint پذیرفته‌شده روی Staging.
- Workflow رسمی Backend Staging نیازمند workflow_dispatch از Develop و exact-SHA quality run است. ابزار متصل امکان dispatch یا کنترل cPanel poller را ندارد؛ این دو مرحله به اقدام اجرایی از GitHub Actions UI و Runbook نیاز دارند.
- Production و `deploy/production` FROZEN / NO TOUCH باقی می‌مانند.

### Next action
PR #353 را از Draft خارج و با Develop همگام کنید؛ سپس exact-head CI و review را تأیید کنید. بعد از Merge، Post-merge quality و trusted Staging SPA E2E را بررسی کرده و فقط پس از PASS، Backend Staging workflow را روی Develop dispatch کنید.


## Re-audit checkpoint — 2026-12-29 23:55 +03:30

- Re-audit confirms Sprint 0 is not accepted. PR #353 CI #52597584410 passed 22/22 on exact head cbb338aafd0189368c43c3f2acc6e1d03d63ed44, but PR remains OPEN/DRAFT, 168 commits ahead and 1 behind Develop 1cd366769ed3a573c9ca51e68cd52089fd90a0ed.
- New blockers: #381 stale scroll E2E vs document-scroll CSS; #382 receipt idempotency key rotates on each submit; #378 reorder drops options/fulfillment; #269 workspace tab registry not persisted; #360 paid invoice financial edit still blocked; #367 ReportService still uses invoice method/order date for collection breakdown; #373 Z-report still uses full order totals and refunds=0.
- Confirmed partial fixes: customer and sales-history pagination 10/page; duplicate customer profile link removed; receipt unit parser; customer receipt UI remains one invoice allocation at a time.
- Marketing UX #358 remains unresolved: UI naming is still coupon/SMS blend and campaign/template title share state. Customer issue #374 remains unresolved for null gender, churn and financial columns.
- Full repository tree: 757 blobs; 25 components, 33 API modules, 35 frontend tests, 22 Admin controllers, 52 services, 47 models, 48 migrations, 3 route files. This is inventory only; line-by-line audit and browser screenshot/runtime QA remain IN PROGRESS.
- PR #380 exact-head CI #52599613222 SUCCESS. deploy/staging and deploy/production remain at 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0; no new release. Production FROZEN / NO TOUCH.

### Updated Sprint 0 exit criteria
Do not accept Sprint 0 until #353 is Ready/synced/reviewed/merged; #381 trusted mobile/desktop E2E passes; #269 refresh restoration, #378 faithful reorder and #382 safe receipt retry pass; outstanding financial blockers affecting invoice balance/collections are triaged and their scope is explicit; post-merge Develop CI and official Staging Runtime QC are green with evidence.


## وضعیت اجرایی به‌روزشده
- PR #383 با CI سبز ادغام شد و قابلیت دریافت چندفاکتوری/idempotency در develop قرار گرفت.
- بستهٔ اصلی اصلاحات Admin در PR #387 روی develop فعلی تجمیع شده و در انتظار CI exact-SHA است.
- PR #353 به‌عنوان مسیر قدیمی تعارض‌دار بسته شد؛ PRهای #384–#386 نیز به‌دلیل ادغام تغییراتشان در بستهٔ تجمیعی بسته شدند.
- هیچ deploy/staging یا deploy/production جدیدی انجام نشده است.
