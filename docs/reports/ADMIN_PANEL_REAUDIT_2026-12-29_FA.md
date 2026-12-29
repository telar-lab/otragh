# گزارش بازبینی مجدد پنل Admin و درخواست‌های مالک — Otragh
تاریخ: 2026-12-29 23:55 +03:30
Repository: telar-lab/otragh

## پاسخ کوتاه
خیر؛ همه خواسته‌های اولیه انجام نشده‌اند. PR #353 تعدادی اصلاح کد را دارد و CI روی SHA دقیق موفق است، اما چند نیاز اصلی هنوز پیاده نشده یا فقط بخشی از آن تغییر کرده. این گزارش وضعیت را صریحاً از ادعای تکمیل جدا می‌کند.

## Snapshot و CI
- Develop: 1cd366769ed3a573c9ca51e68cd52089fd90a0ed
- PR #353: cbb338aafd0189368c43c3f2acc6e1d03d63ed44, OPEN/DRAFT, 168 ahead / 1 behind.
- Exact-head CI #52597584410: 22/22 PASS.
- Docs PR #380 exact-head CI #52599613222: SUCCESS.
- deploy/staging = deploy/production = 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0; no new release.
- Production remains FROZEN / NO TOUCH.

## Repository inventory
757 tracked blobs; tree not truncated:
- 25 frontend component files; AdminDashboard.tsx = 11,294 lines.
- 33 frontend API modules.
- 7 frontend utility files.
- 35 frontend test files.
- 22 Admin API controllers.
- 52 backend services.
- 47 models.
- 48 migrations.
- 3 route files.
This is the audit inventory, not a claim that every line of all files has already been reviewed.

## Confirmed status by original requirement
1. Table scrolling: CSS changed to document vertical scrolling + horizontal overflow. Actual touch drag on iOS/Android not tested; old trusted E2E expects nested scroll/sticky header. Issue #381 created.
2. Duplicate customer link in sales history: removed in PR #353 source; browser E2E pending.
3. Old invoice receipt amount: parser and unit tests added, but Production vs Staging runtime/config behavior not diagnosed. No Production access or data mutation.
4. Editing paid invoice: not done. completed + paid financial changes remain blocked in AdminDashboard; Adjustment/Credit/Debit ledger required. #360.
5. Marketing/campaign UX: not done. UI remains «مرکز کدهای تخفیف و پیامک تبلیغاتی»; one title state is shared by campaign and template. #358.
6. Custom templates: CRUD exists but template/campaign naming and wizard are not separated. Partial.
7. Pagination: customers/history changed to 10 per page in PR branch; all other reports need component-by-component audit and E2E.
8. Reorder: new unpaid/deferred draft is safer, but options are dropped and delivery/fulfillment reset to pickup/0/none. #378.
9. Multiple POS tabs after refresh: per-instance drafts exist, but tab registry/activeTab are in React memory and do not restore after refresh. #269.
10. Financial reporting: Dashboard legacy fallback may infer tender from order.payment_method; ReportService groups on order method and filters by order created_at alongside payment paid_at. #367.
11. Z-report: ShiftService still derives cash/POS/online from full order totals, refunds=0 and net_sales=gross. #373.
12. Refund vs void: separate immutable refund event still needed. #376.
13. RBAC: UserRole only admin/customer. #372.
14. Customer directory: 10/page is present, but null gender displays as male, churn logic/performance and use of financial_summary need work. #374.

## New Issue
- #382 — Customer receipt idempotency key is generated on each submit; commit + lost response + retry can create a second receipt. Stable key per attempt/payload required.

## Research references
- Square SMS Marketing setup: https://squareup.com/help/us/en/article/7199-get-started-with-text-message-marketing
- Square Campaigns: https://squareup.com/help/us/en/article/8412-create-marketing-campaigns
- QuickBooks refund of paid invoice: https://quickbooks.intuit.com/learn-support/en-us/help-article/customer-refunds-credits/record-customer-refund-quickbooks-online/L5PbCkJk8_US_en_US
- QuickBooks credit memos: https://quickbooks.intuit.com/learn-support/en-us/help-article/customer-refunds-credits/create-apply-credit-memos-delayed-credits-online/L5kne9EiI_US_en_US
- WCAG 2.2 target size: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- WCAG 2.2 dragging movements: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements

## Next audit sequence
A. Complete Sprint 0 stabilization: PR #353 review/sync, #381 E2E, #378 reorder, #269 refresh restore, #382 safe receipt retry, exact-head CI.
B. Financial correctness: #360/#363/#367/#368/#373/#376, then #364 architecture ADR and immutable ledger implementation.
C. Customer/Marketing: #374 and #358; consent, template/campaign separation, SMS provider modes, campaign previews and history.
D. Full Admin code inventory: component-by-component source review across 25 components, 33 API modules, 22 controllers, 52 services, 47 models, 48 migrations, all tests and routes. Record each file and evidence.
E. Browser/visual QA: desktop, tablet, iOS Safari and Android Chrome; mobile gestures, RTL, focus, 24px minimum targets, pagination and modal scroll.
F. Only after merge, exact SHA post-merge gates, Staging artifact workflow, package SHA, preflight and runtime QC. No Production.

## Non-completion boundary
No line-by-line full repository audit, no live Production/Staging account inspection, no real SMS/payment/refund, no DB writes/migrations/backfills, no package publish/deployment or runtime screenshot QC is claimed.

## پیگیری اجرایی پس از ممیزی — ۲۹ دسامبر ۲۰۲۶

### تغییرات پیاده‌سازی‌شده و در انتظار گیت نهایی

- PR #353 شاخهٔ تجمیعی اصلاحات Admin است. علاوه بر اصلاحات اصلی این شاخه، ماندگاری فهرست تب‌ها و تب فعال در sessionStorage، بازیابی مستقل Draft هر تب POS، ذخیرهٔ وضعیت تسویه مدت‌دار/مبلغ اولیه/کد کوپن، بازیابی صفحهٔ «تب جدید» پس از بستن آخرین تب، و بازیابی تب فعال پس از Refresh در همین شاخه ادغام شده‌اند.
- تست‌های واحد برای ذخیره/بازیابی چند تب، جداسازی مدیران، داده‌های خراب/منقضی و نگهداری فیلدهای جدید POS Draft اضافه شده‌اند.
- اصلاح سفارش مجدد فاکتور لغوشده/باطل‌شده، اطلاعات مشتری و اقلام را از جزئیات کامل سفارش می‌گیرد؛ وضعیت پرداخت قدیمی را منتقل نمی‌کند و فاکتور تازه را پرداخت‌نشده نگه می‌دارد. زمینهٔ تحویل، هزینهٔ ارسال، بسته‌بندی و وضعیت Snappfood حفظ می‌شود. تخفیف و کوپن مالی قدیمی به‌صورت خودکار منتقل نمی‌شود و نیازمند بررسی/اعتبارسنجی مجدد است.
- نام قالب پیامک از عنوان کمپین/مناسبت مستقل شده است؛ انتخاب قالب نباید عنوان کمپین جاری را بازنویسی کند.
- اسکریپت E2E اسکرول برای سند عمودی، drag افقی، top scrollbar همگام و touch emulation موبایل به‌روزرسانی شده است. آزمون Refresh برای بازیابی سه تب POS و تب فعال نیز به harness اضافه شده است.

### وضعیت CI ثبت‌شده

- PR #383، SHA b4fc5bd23c90b32bfeede6404a816a65d17e19d0: هر ۲۲ گام CI موفق؛ شامل تست‌های frontend، build، backend quality، idempotency و concurrency در MySQL/InnoDB. این PR شامل idempotency پایدار دریافت و تخصیص یک دریافت به چند فاکتور است.
- PR #384، SHA c2446e725dc2ef18723c8595bc56c1fdd85cab75: هر ۲۲ گام CI موفق؛ تغییرات آن به شاخهٔ تجمیعی #353 منتقل شد و PR به‌عنوان superseded بسته شد.
- PR #385 و #386 نیز به‌عنوان تغییرات تجمیع‌شده در #353 بسته شدند؛ نسخهٔ نهایی این اصلاحات باید با CI خود #353 ارزیابی شود.
- PR #353: آزمون syntax مربوط به E2E harness موفق است؛ اجرای واقعی Staging در PR عمداً اجرا نمی‌شود تا secrets به کد پیشنهادی PR افشا نشوند. اجرای واقعی پس از ادغام روی develop انجام خواهد شد. CI کامل روی SHA نهایی فعلی در حال اجرا است؛ تا سبز شدن آن این شاخه آمادهٔ ادغام محسوب نمی‌شود.

### وضعیت انتشار

در این مرحله هیچ تغییر یا انتشار جدیدی روی deploy/staging یا deploy/production انجام نشده است. Production دست‌نخورده باقی مانده است. انتشار Staging فقط پس از ادغام و موفقیت گیت‌های exact-SHA مجاز است.

## اصلاح مسیر تجمیع — ۲۹ دسامبر ۲۰۲۶
PR #353 به‌دلیل تعارض merge ناشی از تغییر هم‌زمان CustomerReceiptTest و CustomerReceiptsPanel با develop بسته شد. تمام تغییرات نهایی آن، شامل اصلاحات تکمیلی پس از merge شدن PR #383، در PR #387 روی HEAD فعلی develop تجمیع شده‌اند. SHA بسته: `f39026a217c24049af0167f5ef33744bb3b96f5b`. CI exact-SHA در حال اجرا است؛ تا سبز شدن کامل، ادغام و انتشار Staging انجام نمی‌شود. PR #380 فقط مستندات است و پس از همین اصلاح نهایی ادغام خواهد شد.
