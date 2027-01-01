# Changelog — وضعیت مرجع 2027-01-01

## 2027-01-01 — RBAC order support and fulfilment projections (Phase 5C, PR #527)

- Added separate business-scoped read endpoints: `GET /admin/orders/support` (`orders.support.view`) and `GET /admin/orders/fulfilment` (`orders.fulfilment.view`). Implementation SHA `b7ee687e9f19addea2282845c7078e6140510b87`: Backend Quality #53187239532 PASS (561 tests / 3,822 assertions; all MySQL/InnoDB gates; dependency audit high=0 critical=0) and Local Admin SPA Browser E2E #53187239535 PASS in Chromium/Firefox (full profile, zero independent scenario failures). Second-pass review #6585581042 recorded; merge/post-merge verification pending.
- Both queries constrain `Order::forBusiness()`, require the related customer to belong to the same business, and exclude archived customers. The middleware requires explicit active business context and exact role permission.
- Support output is redacted to order state, safe customer identity/contact, and item labels/quantities; it omits amounts, payment/receipt/balance, address, notes and consent.
- Fulfilment output is redacted to order state, item/option labels and quantities, delivery/preparation data, and an allow-list of delivery snapshot keys; it omits all financial/payment/receipt/balance data, customer dossier and arbitrary snapshot keys.
- `orders.current_shift.view` remains unimplemented because orders are not reliably assigned to a register/shift. No time/UI-based inference is permitted.
- No schema migration, historical backfill, Owner bootstrap, Staging/Production release, real payment/refund or SMS occurred.


## 2027-01-01 — RBAC customer support and marketing consent projections (Phase 5B)

- Added business-scoped, redacted `GET /admin/customers/{customerId}/support` (`customers.support.view`) and `GET /admin/customers/{customerId}/marketing-consent` (`marketing.consent.view`). The two projections are separate capabilities; neither exposes financial, address, notes, birth-date or gender data, and support never includes consent.
- Secured the legacy `GET /admin/consents` list with `marketing.consent.view` plus explicit active business membership. It is now restricted to marketing-consent records for the selected business and omits IP, user-agent, content hash and raw withdrawal evidence.
- Added test-first direct API coverage for role allow/deny, explicit context, active membership, archived/cross-business/legacy-null isolation, current/withdrawn consent and sensitive-field non-disclosure.
- PR #526 test-only run #53172194683 reproduced the expected gaps before implementation: 4 new test failures, 553 existing tests passed (3,676 assertions). Final exact head `44f7ae4dc40d643c4cc5e8ebb8185a5c5b222977`: Backend Quality #53174804284 PASS (557 tests / 3,778 assertions; Pint, PHPStan, migrations, secret scan, all MySQL/InnoDB gates; dependency audit high=0/critical=0); Local Admin SPA Browser E2E #53174804287 PASS in Chromium and Firefox (full profile, zero independent scenario failures).
- No migration, backfill, Owner bootstrap, Staging/Production release, real payment/refund or SMS occurred.

## 2027-01-01 — ادامه صورت‌حساب مشتری، Refund UI و RBAC projection

- PR #517 ادغام شد: Customer Statement UI در Customer 360، خلاصه مالی، فیلتر، صفحه‌بندی، CSV و Print/PDF. Post-merge Backend Quality #53151819001 و Local Admin SPA Browser E2E #53151819032 هر دو PASS. Issue #368 همچنان باز است و پذیرش کامل نشده.
- PR #518 UI دفتر Refund اضافه کرد: نمایش وصول/برگشت/مانده قابل برگشت و ثبت سند فقط پس از تأیید اپراتور که پول قبلاً خارج از سامانه برگشت داده شده است. این UI هیچ انتقال وجهی اجرا نمی‌کند. Exact-head Backend Quality #53152508123 و Local Browser E2E #53152508121 هر دو PASS در Chromium/Firefox؛ PR عمداً Draft و ادغام‌نشده تا تکمیل RBAC و separation-of-duties.
- PR #519 اولین projection محدود RBAC برای جست‌وجوی مشتری در POS را اضافه می‌کند. Code SHA `6f5f81b4cb08924e8882d8d0d97c36625b8c1e00`: Backend Quality #53154229531 PASS (553 tests / 3,652 assertions؛ MySQL/InnoDB gates PASS) و Local Admin SPA Browser E2E #53154229582 PASS در Chromium/Firefox. PR همچنان Draft/Open است؛ به‌روزرسانی مستندات برای اصلاح snapshotهای قدیمی انجام شده و CI روی head جدید باید دوباره اجرا شود.
- هیچ Staging/Production deployment، user bootstrap، business/customer backfill، payment/refund واقعی، SMS واقعی یا migration جدید در این بسته اجرا نشده است. Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED.


## 2027-01-01 — برنامه اجرایی آمادگی Production فاز اول

- سند مرجع اجرای فاز اول در `docs/roadmap/PHASE1_PRODUCTION_READINESS_2027-01-01_FA.md` اضافه شد.
- Backlog موجود حفظ و Sprintها بر اساس dependency و شواهد جاری بازتنظیم شدند؛ روش اجرا Kanban سبک با WIP محدود است.
- دامنه فاز اول از قابلیت‌های توسعه بعدی مانند Multi-tenant، AI، Native App، COGS پیشرفته و حسابداری جامع تفکیک شد.
- گیت‌های Sprint 0 تا Sprint 3، Release Candidate، Staging behavioral QC و مجوز مستقل Production تعریف شدند.
- این تغییر مستنداتی است؛ هیچ کد محصول، Cron، Secret، Runtime، دیتابیس، Staging یا Production تغییر نکرد.

- فهرست مستندات، Project Profile، Control Register، Dependency/Blocker Register و Engineering Event Log به‌عنوان سوابق محلی Adoption استاندارد اضافه شدند. این سوابق وضعیت VERIFIED را فقط در صورت وجود شواهد جاری اعلام می‌کنند.
- PR #514 با Backend Quality و Browser E2E موفق روی exact head ادغام شد؛ merge commit `f4c25131f7341c4e987935f875517bf04942484a`. API صورت‌حساب آماده است؛ UI/Export و پذیرش #368 ادامه دارد.
- اختیار اجرایی مستمر مالک برای توسعه، بازبینی دومرحله‌ای Agent، Merge به develop و انتشار Staging پس از Preflight در `AGENTS.md` ثبت شد؛ Production همچنان نیازمند تأیید صریح و موردی مالک است.

### Issue #368 (بخش Backend) — صورت‌حساب یکپارچه مشتری با گردش مانده
- endpoint جدید فقط‌خواندنی `GET /api/v1/admin/customers/{customer}/statement` اضافه شد؛ سرویس `CustomerStatementService` رویدادها را فقط از ردیف‌های immutable دفترکل می‌سازد: فاکتور فعال (بدهکار)، دریافت دستی (بستانکار)، برگشت دریافت (بدهکار)، پرداخت بدون رسید (بستانکار) و Refund کامل (بدهکار). تخصیص رسید دوباره شمرده نمی‌شود.
- مانده ابتدای بازه، جمع بدهکار/بستانکار، مانده جاری هر رویداد و مانده پایان بازه محاسبه می‌شود؛ `net_balance = order_value - legacy_unreconciled_amount + refunded_amount - paid_amount - customer_credit` با جمع رویدادها و `CustomerFinancialSummary` تطبیق دارد.
- فیلترهای نمایشی `event_type`، `status` و `document` فقط ردیف‌های بازگشتی را محدود می‌کنند؛ opening/running/closing balance و جمع گردش دوره از تمام رویدادهای دفترکل در بازه محاسبه می‌شوند و با فیلتر تغییر نمی‌کنند.
- فیلتر `from`/`to` با مرز روز تقویمی Asia/Tehran (شامل مرزها)، `event_type`، `status`، `document` و صفحه‌بندی (`per_page` حداکثر 100) اضافه شد؛ legacy unreconciled جدا از مانده برگردانده می‌شود.
- تست‌ها: `backend/tests/Feature/Admin/CustomerStatementTest.php` (۷ سناریو شامل مرز نیمه‌شب تهران، تخصیص/اعتبار، برگشت رسید و Refund، legacy، فیلتر و صفحه‌بندی، دسترسی و ایزولاسیون مشتری). UI تب صورت‌حساب و خروجی PDF/Excel در ادامهٔ #368 انجام می‌شود؛ تأیید Staging منتظر #33 است.

---
# Changelog — وضعیت مرجع 2026-12-31

### Issue #376 (بخش اول) — دفتر مستقل Refund و تفکیک ابطال از برگشت وجه
- جدول `refunds` با migration و model `Refund` اضافه شد؛ هر ردیف یک رویداد برگشت وجه واقعی (`completed`) با مبلغ، tender، provider/reference، دلیل، زمان، actor و کلید idempotency است و به سفارش/مشتری/پرداخت منبع لینک دارد.
- سرویس `OrderRefundService` مجموع برگشت‌های `completed` را با مبلغ وصول‌شده دفترکل (`payments.status=paid`) مقایسه می‌کند: بدون پرداخت قطعی یا بیش از مبلغ قابل برگشت، پاسخ 422 است؛ Paymentهای اصلی هرگز تغییر نمی‌کنند و `void`/`refund_method` به‌تنهایی برگشت وجه محسوب نمی‌شود.
- endpointهای مدیریتی `GET|POST /api/v1/admin/orders/{order}/refunds` با Audit `order.refunded` و replay امن idempotency اضافه شدند.
- گزارش فروش اکنون `refund_amount`، `refunds_by_tender` و `net_collected_amount` را بر اساس `refunded_at` برمی‌گرداند؛ بستن شیفت نیز Refundهای قبلی همان بازه را از tender مربوط کم و در `refunds` Z-Report می‌آورد.
- تست‌ها: `backend/tests/Feature/Admin/OrderRefundLedgerTest.php`؛ مستندات `docs/backend/API_CONTRACT.md` و `docs/backend/openapi.yaml` به‌روزرسانی شدند.
- بخش‌های UI ثبت Refund/انتخاب سیاست void دست‌نخورده باقی می‌ماند و در ادامهٔ #376 انجام می‌شود؛ تأیید Staging منتظر #33 است.

### Issue #366 (ادامه) — یک منبع واحد برای مبلغ وصول‌شده مشتری در جدول CRM
- ماژول `src/utils/customerFinancials.ts` اضافه شد: `getCustomerPaidAmount` برای نمایش و sort ستون «وصول‌شده» فقط از `financialSummary.paidAmount` (دفترکل) می‌خواند و تنها در نبود summary به شمارنده legacy برمی‌گردد.
- sort ستون `totalSpent` در جدول مشتریان صریحاً از همین تابع استفاده می‌کند؛ عدد نمایشی و ترتیب ردیف‌ها یک تعریف دارند.
- در دو مسیر ثبت سفارش POS (API و offline/demo)، ایجاد سفارش دیگر کل مبلغ فاکتور را به `totalSpent` اضافه نمی‌کند؛ `applyLocalOrderToCustomerFinancials` فقط مبلغ پرداخت‌شده (`paidAmount` یا وضعیت `paid`) را به وصول‌شده اضافه و باقی را به `orderValue` و `outstandingAmount` منتقل می‌کند.
- تست‌ها: `src/customerFinancials.test.ts` و به‌روزرسانی `src/adminCustomerFinancialMetrics.test.ts`. `npm run lint`، `npm test` (۳۲۱ تست) و `npm run build` سبز.
- ستون legacy `customers.total_spent` همچنان بدون backfill تاریخی است؛ deprecate/reconcile آن نیازمند طرح جداگانه است.

### Issue #373 (بخش اول) — محاسبه صندوق و Z-Report از دریافت واقعی دفترکل
- `ShiftService::close()` دیگر `cash/pos/online` را از `total_amount` فاکتورها بر اساس روش ثبت اولیه محاسبه نمی‌کند؛ جمع هر tender از Paymentهای `paid` با `paid_at` در بازه شیفت (شامل پرداخت فاکتور قدیمی در شیفت جاری) و رسیدهای دستی از طریق `CustomerReceipt.tender` ساخته می‌شود.
- `CustomerReceiptAllocation.reversed_at` در بازه شیفت، مبلغ همان tender را کم و به `refunds` اضافه می‌کند؛ `net_sales = gross - discounts - refunds`.
- فاکتورهای نقدی/POS فوری بدون Payment قطعی (Legacy) در `payload.legacy_unreconciled_amount` جدا می‌مانند و وارد `expected_cash` نمی‌شوند.
- تست Feature: `backend/tests/Feature/Admin/ShiftZReportReconciliationTest.php`.
- تأیید رفتاری روی Staging منوط به انتشار #33 است.

### Issue #363 (بخش اول) — وضعیت «پرداخت جزئی» بر اساس دفترکل
- enum `PaymentStatus` مقدار `partially_paid` گرفت و `Order::effectivePaymentStatus()` اکنون از مجموع Paymentهای `paid` در برابر `total_amount` مشتق می‌شود: صفر = وضعیت قبلی، کمتر از مبلغ فاکتور = `partially_paid`، مساوی یا بیشتر = `paid`.
- `Order::isInvoiceEditable()` برای هر فاکتور دارای پرداخت قطعی (حتی جزئی) قفل مالی را حفظ می‌کند؛ هیچ Payment تاریخی بازنویسی نمی‌شود.
- UI: برچسب «پرداخت جزئی» در `PaymentStatusBadge` و `paymentStatusLabel`؛ فاکتور جزئی هیچ دکمهٔ پرداخت/بررسی اضافه ندارد.
- تست‌ها: `backend/tests/Feature/Admin/PartialPaymentStatusTest.php` و `src/partialPaymentStatus.test.ts`.
- گزارش‌های فروش/وصول وجه و بستن شیفت (بندهای دیگر #363) همچنان باز است.

### Issue #83 (ادامه) — ادامه پرداخت از حساب مشتری با نشست فعال تازه
- `PaymentService::canContinuePayment` وضعیت `can_continue_payment` را برای سفارش‌های آنلاین دارای Payment فعال قابل‌استفاده تعیین می‌کند.
- این فیلد به `GET /api/v1/orders`، `GET /api/v1/orders/{order}` و `GET /api/v1/orders/{order}/payment-status` اضافه شد.
- UI حساب مشتری در این حالت دکمهٔ «ادامه پرداخت» را روی مسیر احراز هویت‌شدهٔ `POST /api/v1/orders/{order}/payments` نشان می‌دهد؛ سرور همان Payment فعال را با HTTP 200 برمی‌گرداند و شارژ دوم ساخته نمی‌شود.
- Payment فعال کهنه یا مبهم `can_continue_payment=false` و `can_retry_payment=false` دارد و فقط با «بررسی پرداخت» پیگیری می‌شود.
- تست‌های Feature در `backend/tests/Feature/Payments/CustomerContinuePaymentTest.php` و تست‌های واحد در `src/orderPaymentActions.test.ts`.
- تأیید رفتاری روی Staging منوط به انتشار #33 است.

### Issue #29 — تفکیک شاخص‌های مالی داشبورد و محاسبه مشتری تکراری از تاریخ سفارش‌ها
- `GET /api/v1/admin/dashboard` اکنون `sales.completed_total_amount` و `receivables.open_amount` و `receivables.legacy_unreconciled_amount` را برمی‌گرداند؛ تعریف این شاخص‌ها با `CustomerFinancialSummary` یکسان است.
- UI داشبورد سه کارت جدا دارد: «فروش فاکتورهای تکمیل‌شده»، «طلب باز فاکتورها» و «وصول قطعی نشده / تطبیق‌نشده قدیمی». ارزش فاکتور با وجه وصول‌شده یکی گرفته نمی‌شود.
- `repeat_customers` در گزارش مشتریان از سفارش‌های فعال در بازه محاسبه می‌شود، نه از فیلد ذخیره‌شده `customers.total_orders`.
- تست‌های Feature جدید در `backend/tests/Feature/Admin/DashboardMetricSemanticsTest.php` و تست واحد `src/adminDashboardFinanceMetrics.test.ts`.
- تأیید رفتاری روی Staging منوط به انتشار #33 است.

### PR #504 — جداسازی state نمایشی تب‌های غیر POS (#269)
- merge commit: `ef335c1a9fa484f7914a096a0c04239ff56c04a0`.
- ماژول `src/api/adminSectionViewState.ts` با ۴ تست واحد و سناریوی E2E `admin-duplicate-non-pos-view-state` برای دو تب Customers و دو تب History.
- exact head `b6a62c4fb`: Backend Quality #52978762119 PASS، Browser E2E #52978762123 PASS (Chromium+Firefox)، Staging Auth #52978762137 PASS.
- post-merge `ef335c1a9f`: Backend Quality #52979436523 PASS، Browser E2E #52979436496 PASS.
- پاک‌سازی ۱۴۱ شاخه غیراصلی ادغام‌شده/معادل/ادغام‌شده پس از PR؛ ۵ شاخه اصلی و ۵۱ شاخه دارای کار یکتا حفظ شد (اکنون ۵۶ شاخه remote).

### PR #503 — ثبت شواهد رفع رگرسیون Firefox و CI
- merge commit: `6afc29bf49f96eb37e0a6c46f081edf01c175277`؛ Backend Quality #52975571810 PASS.
- ثبت رفع #502، وضعیت compare استیجینگ (1005 ahead / 143 behind) و ریسک flake مشاهده‌شده در attempt اول Browser E2E.


## PR #502 — Firefox invoice overlay regression fix and cleanup
- Merged at `192684f8bb9dcf1ac51806a807411178e059109f` (head `cb572901bb528f622d86440987c6dad12ddaeb3b`).
- E2E now waits for the ThermalInvoice preview, closes it via its accessible control, waits for detachment, and verifies workspace-tab cleanup with stable `data-testid`/`data-tab-id`/`data-tab-section` selectors. Modal and tabs carry stable test ids. No assertion weakened.
- Exact-head: Backend Quality #52972917503 PASS; Local Browser E2E #52972917530 PASS (Chromium + Firefox); Staging Auth #52972917447 PASS (harness/auth only).
- Post-merge on `192684f8b`: Backend Quality #52973603927 PASS; Local Browser E2E #52973604035 PASS on rerun attempt 2. Attempt 1 failed with exit code 1 on identical code; no reproducible code failure identified — residual flake risk under monitoring.
- PR #496 and #486 closed as superseded; PR #501 docs progress refresh merged at `7ff99c0495d5c9068de2236737a85f5b4e5bd784`.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED (#269 non-POS state isolation, #357/#378/#382/#192, Staging #33 owner gates). Production FROZEN / NO TOUCH.

### Previous snapshot (superseded)
- Develop HEAD: `43c13db9a0c203456b357064e1a197d9e7ac5752`.
- PR #480 security merged؛ ws@8.23.4؛ Issue #478 CLOSED؛ تمام npm، Backend, MySQL/InnoDB و Browser gates PASS.
- PR #481 POS UI merged؛ Issue #474 CLOSED؛ Backend Quality، Chromium/Firefox E2E و Staging Auth PASS؛ post-merge Develop Backend Quality/Browser/Auth نیز PASS.
- PR #482 handoff docs فعال است؛ Backend Quality #52932160899 در حال اجرا.
- Sprint 0 هنوز IN PROGRESS / NOT ACCEPTED؛ #357/#378/#382/#192/#33 باقی‌مانده‌اند.
- Production FROZEN / NO TOUCH؛ هیچ Staging/Production release یا تراکنش واقعی انجام نشده است.


- Develop HEAD: `43c13db9a0c203456b357064e1a197d9e7ac5752`.
- PR #480 security merged؛ ws@8.23.4؛ Issue #478 CLOSED؛ تمام npm، Backend, MySQL/InnoDB و Browser gates PASS.
- PR #481 POS UI merged؛ Issue #474 CLOSED؛ Backend Quality، Chromium/Firefox E2E و Staging Auth PASS؛ post-merge Develop Backend Quality/Browser/Auth نیز PASS.
- PR #482 handoff docs فعال است؛ Backend Quality #52932160899 در حال اجرا.
- Sprint 0 هنوز IN PROGRESS / NOT ACCEPTED؛ #357/#378/#382/#192/#33 باقی‌اند.
- Production FROZEN / NO TOUCH؛ هیچ Staging/Production release یا تراکنش واقعی انجام نشده است.

> Entries below this header are historical records and may contain superseded statuses.

---

# Final continuity snapshot — 2026-12-31

- Security PR #480 merged: b1a6bad30bfecfa9f7a2f22dec5f81e32e266bf6; Develop locks ws@8.23.4. Issue #478 CLOSED after all exact-head security, Backend Quality, MySQL/InnoDB and Browser checks PASS.
- POS UI PR #481 merged: 43c13db9a0c203456b357064e1a197d9e7ac5752; Issue #474 CLOSED. Exact-head Backend Quality, Chromium/Firefox Browser E2E (POS invoice, Dossier, Invoice SMS; zero independent failures) and Staging Admin Auth PASS.
- Post-merge Develop checks on exact SHA 43c13db9a0c203456b357064e1a197d9e7ac5752: Backend Quality #52931818137, Browser E2E #52931818118 and Staging Admin Auth #52931818156 were IN_PROGRESS at last refresh; re-check before handoff.
- Sprint 0 remains IN PROGRESS / NOT ACCEPTED because #357, #378, #382, #192 and #33 remain open or await Staging acceptance.
- Production FROZEN / NO TOUCH. No Staging dispatch, Cron edit, migration, real payment/SMS or secret change.

---

## Security verification correction — 2026-12-31
- Initial patched candidate `ws@8.23.2` was rejected by the dedicated npm audit verifier: npm audit reported `ws` affected through `8.23.3`, with two additional High DoS advisories (GHSA-8862-65x6-997w and GHSA-25qv-j4h4-x525).
- The lockfile candidate is therefore advanced to `ws@8.23.4`, the first release identified as fixing both December 31 advisories, while preserving the `@google/genai` declared range `^8.18.0`.
- Exact-head clean-install, full audit, Backend Quality, and Chromium/Firefox E2E must all pass before acceptance. No gate suppression.

---

# Changelog — 2026-12-31

## Security dependency remediation (PR pending)
- Traced production dependency path: `@google/genai@2.10.0` declares `ws: ^8.18.0`; the root lockfile had resolved `ws@8.23.1`, which is affected by GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr, GHSA-8862-65x6-997w and GHSA-25qv-j4h4-x525.
- Updated the locked `ws` artifact to `8.23.4`, the patched release covering the December 31 advisory set, preserving the existing semver-compatible dependency declaration and peer metadata.
- This is a lockfile-only dependency resolution change; CI must verify npm clean install, production audit high=0/critical=0, full Backend Quality and browser regression before acceptance.
- No audit suppression, package manifest range weakening, deployment, migration, or production operation.

---

# Admin catalog Browser E2E and category display-order editing — PRs #472/#473

- Added category display-order editing in Admin UI; frontend maps API `sort_order` to `sortOrder` and submits it with the current version.
- Added Local CI-only Browser E2E for category create/rename/sort-order update, menu item create/edit, availability visibility in Admin vs Storefront, re-enable, full page reload persistence, and synthetic archive cleanup.
- First Browser run exposed viewport leakage from the preceding mobile responsive checks and a strict-mode heading ambiguity in Firefox. Fixed viewport restoration and heading selection; assertions were preserved.
- PR #472 merged at `5881a5ec3282a35b2320aceb3249c89392dc9aa0`; PR #473 merged at `c17909ff7df3e76d91a62c5f4b1e46f62b013c4c`; Issue #471 closed.
- Exact post-merge checks: Backend Quality #52853111644 PASS; Local Browser E2E #52853111613 PASS in Chromium/Firefox; Staging Admin Auth #52853111666 PASS (authentication only).
- New remaining POS UI E2E gap tracked as #474 under #192: Quick Customer creation, POS item/customer selection, draft restore after reload, and invoice creation from the UI.
- No Staging business mutation/deploy, real payment/SMS, migration, Cron change or Production operation.

# Admin invoice SMS guard and FakeSmsProvider Browser E2E — PR #469
- Added Local CI-only Browser E2E coverage for invoice SMS through the Admin UI and FakeSmsProvider in Chromium and Firefox.
- Verified `status=sent`, invoice SMS state/count, zero cost, `fake-*` provider message ID, no campaign association, safe invoice body, and visible success state.
- Fixed Admin invoice preview to hide the SMS action for `cancelled` and `voided` invoices; after voiding a synthetic order, both browsers confirmed the CTA is absent after reload.
- Playwright customer checkout context now uses `Asia/Tehran`, matching the app/server timezone and preventing a false pre-order horizon failure on UTC-hosted runners. Backend validation was not weakened.
- PR #469 merged at `89a2d0a86b8d658890be94f2992d533ef90f2385`; Issue #468 closed.
- Exact post-merge checks: Backend Quality #52846029866 PASS; Local Browser E2E #52846029882 PASS; Staging Admin Auth #52846029951 PASS (authentication only).
- No real SMS/provider, payment, Staging business mutation/deployment, migration, Cron change or Production operation.

# Changelog — 2026-12-31

## Revalidation of Sprint 0 and Staging release gate
- Develop HEAD `57100fbc86699a9c9af62e24cfa9257697113023`; exact Backend Quality #52834469096 PASS. PR #466 was docs-only, so Browser E2E did not rerun on this SHA; latest code-bearing Local Browser E2E #52832109099 on `796c17a2bdceb102233e1a525c103122f7027065` PASS in Chromium/Firefox.
- `deploy/staging` HEAD `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`; compare DIVERGED, 980 ahead / 143 behind; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. No direct merge or broad cherry-pick.
- #378/#382 local browser acceptance remains PASS; Staging acceptance remains pending. #192 and #33 remain OPEN; Sprint 0 is not accepted.
- No Staging package dispatch/deployment, migration, business/payment mutation, real payment/SMS, or Production operation. Production remains FROZEN / NO TOUCH.

# Changelog — 2026-12-30

## Payment Link Fake Callback — merged and post-merge verified
- PR #463 merged to Develop at `796c17a2bdceb102233e1a525c103122f7027065`.
- Exact post-merge Develop: Backend Quality #52832109153 PASS (28/28), Local Admin SPA Browser E2E #52832109099 PASS in Chromium and Firefox, Staging Admin SPA Auth E2E #52832109122 PASS.
- Both browsers passed fake callback settlement, public/Admin state parity, replay exactly-once and amount-changed non-payable behavior. Existing Admin/customer/POS/receipt/checkout scenarios in the full profile also passed.
- Opaque Payment Link token path redaction verified; zero raw-token path occurrences in sanitized Browser logs.
- Issue #458 closed. QC matrix PAY-05 added in PR #464, merged at `6552bbf0b336438567f6886a21545e6c3957fb1f`; docs PR Backend Quality #52832843947 PASS.
- No deploy, Staging business/payment mutation, real payment/SMS or Production operation.

---

## Unreleased — Fake Payment Link callback Browser E2E correction verified — 2026-12-30

- PR #463 code/test baseline `1a0704d0bcc5c35e281c4fa487118ae113c5253a`: Backend Quality #52825347027 PASS (28/28); Local Admin SPA Browser E2E #52825346887 PASS in Chromium and Firefox.
- Both browsers passed the complete Fake Payment Link callback flow: callback observed, Payment/PaymentLink settled, public and Admin states matched, and callback replay created no duplicate Payment. Both browsers also passed the `amount_changed` scenario.
- Staging Admin SPA Auth harness #52825346866 PASS; credentialed Staging job intentionally skipped. This is not Staging business/payment QC.
- GitHub-hosted runner policy enforcement step in the Browser job PASS. No workflow files changed.
- E2E failure diagnostics redact opaque tokens from public Payment Link pathnames before logging.
- This verifies the code/test baseline only. #458 remains open pending post-merge Develop CI; Sprint 0 remains IN PROGRESS / NOT ACCEPTED. No Staging deploy, real payment/SMS or Production operation.

## Unreleased — Redact public Payment Link tokens from Browser E2E diagnostics — 2026-12-30

- Follow-up PR #463 now redacts opaque tokens from both `/api/v1/payment-links/{token}` and `/pay/{token}` paths before writing browser traces or current-path diagnostics. This closes a test-log privacy gap found while inspecting the post-merge failure; no token value is retained in documentation.

## Unreleased — Post-merge Fake Payment Link E2E assertion correction — 2026-12-30

- PR #460 is merged at Develop SHA `96263c123b320db8bb1082e016fdc7200d93a6b5`. Post-merge Backend Quality #52822789962 passed; Staging Admin SPA Auth #52822790035 passed its PR-safe/auth harness (credentialed Staging job was not run).
- Post-merge Local Browser E2E #52822789981 failed in Chromium because the harness required `data.next_action.redirect_url` in the payment-start JSON response. Sanitized network trace proves the browser received HTTP 201 from payment start and then made a GET to the local fake callback, which returned HTTP 302. This is an assertion/observation mismatch; final paid-state verification did not complete, so the end-to-end payment flow is NOT YET ACCEPTED.
- Follow-up branch `fix/458-postmerge-e2e-redirect-observation-2026-12-30`, code commit `46075ed3e7592f2537e3e5691c8511bb9848705b`, now asserts the observed browser callback request/response rather than an undocumented JSON redirect field. Paid-state, Admin state and replay assertions remain intact.
- Exact-head PR CI and post-merge Develop CI are required before #458 can close. Sprint 0 remains IN PROGRESS / NOT ACCEPTED. No Staging deployment, real payment/SMS, migration, Cron or Production operation; Production remains FROZEN / NO TOUCH.

## Unreleased — Local Fake Payment Link callback E2E verified in Chromium/Firefox — 2026-12-30

- Issue #458 implementation is ready in PR #460. Implementation commit `3c8946133b74d8744bfd43413a0f120e47b7cae4` passed Backend Quality and Local Browser E2E; documentation-only refresh commit/current PR head is `3d2d0796db1287da35fbe2ccb31fc0fabbfc0a59`. Local Browser E2E captures the callback redirect, opens the public Payment Link on the SPA origin, verifies authoritative paid state, and replays the callback without creating a duplicate Payment.
- Added local/testing-only Fake callback route with route-registration, controller and service-level Environment+driver guards; Staging/Production remain fail-closed.
- Fake provider now uses an 18-digit numeric track ID and `trackId/success/status` callback contract. Callback inbox processing is provider-aware and reuses server-side verification, idempotency and settlement invariants; Zibal remains isolated as provider=`zibal`.
- Preserved 10/min payment-start rate limit while scoping its key to IP + SHA-256 Payment Link token, preventing unrelated links from exhausting one shared bucket.
- Feature coverage: successful settlement, exactly-once, replay, unknown/malformed callback, env/driver guard, amount mismatch, and disabled/cancelled/expired links.
- Exact-head Backend Quality #52819841149 — PASS (28/28 steps); Local Admin SPA Browser E2E #52819841152 — PASS in Chromium and Firefox, including amount_changed and Fake callback success/replay; Staging Auth harness #52819841184 — PR-safe validation PASS, credentialed Staging job SKIPPED.
- No migration, real Zibal/Sandbox, real payment, real SMS, Staging mutation/deployment, or Production operation. Production remains FROZEN / NO TOUCH.
- Issue #192 remains OPEN; Sprint 0 remains IN PROGRESS / NOT ACCEPTED.

## Unreleased — PR #457 merged; post-merge Browser E2E verified — 2026-12-30

- PR #457 با squash در Develop ادغام شد: `8b3eefebe4efbe9517e63aa96c6ece844d0336f7`.
- سناریوی Payment Link `amount_changed` در Local Browser E2E با داده synthetic در Chromium و Firefox PASS است؛ چون مبلغ فاکتور تغییر کرده، شروع پرداخت پیش از فراخوانی provider با HTTP 409 متوقف می‌شود، CTA پنهان است و Payment attempt ایجاد نمی‌شود.
- Post-merge exact Develop CI: Backend Quality #52814005404 PASS؛ Local Browser E2E #52814005409 PASS؛ Staging Admin SPA Auth #52814005495 PASS (فقط auth-session؛ business/payment scenarios اجرا نشد)؛ hosted-runner policy #52814005750 PASS.
- Issue #192 باز می‌ماند؛ این فقط یک سناریو را تکمیل می‌کند. Issue #458 برای رفع ناسازگاری Fake Payment callback و تکمیل local-only success flow ایجاد شد.
- هیچ Staging deployment، پرداخت/SMS واقعی یا Production operation انجام نشده است. Production همچنان FROZEN / NO TOUCH.

## Unreleased — Payment Link amount-changed Browser E2E — 2026-12-30

- PR #457 روی branch `test/192-payment-link-amount-changed-browser-e2e-2026-12-30` سناریوی Browser E2E برای Payment Link با مبلغ تغییرکرده را اضافه کرد؛ exact head پس از اصلاح Harness: `f9426f13cd8d7210a72bbeeee042a97d2c1919f9`.
- در Chromium و Firefox: نمایش وضعیت `amount_changed`، پنهان‌بودن CTA پرداخت، رد شروع پرداخت با HTTP 409 و نبود Payment attempt تأیید شد.
- صفحه عمومی در Browser Context ناشناس مستقل اجرا می‌شود؛ نشست Admin برای بررسی attemptها و cleanup حفظ می‌شود.
- Exact-head CI: Backend Quality #52812376689، Local Browser E2E #52812376547، Staging Auth harness #52812376533 و hosted-runner policy #52812376512 همگی PASS.
- فقط داده synthetic، Local isolated MySQL و fake providers؛ بدون SMS/پرداخت واقعی، Staging runtime یا Production. Issue #192 باز می‌ماند و این سناریو به‌تنهایی پذیرش کامل E2E نیست.

## Unreleased — Customer checkout idempotency Browser E2E — 2026-12-30

- PR #455 ادغام شد: 36b108aa0640305be14dbd394d970ba6f6c7f836.
- Checkout واقعی مشتری در Local Browser E2E با داده synthetic اجرا شد؛ درخواست اول و replay دقیق همان payload با همان `Idempotency-Key` به یک Order ID رسیدند و تاریخچه مشتری دقیقاً یک سفارش متناظر داشت.
- هر سه Workflow روی head دقیق `ab9b56450abf74d80876a3a808a47de6820d403b` موفق شدند: Staging Admin SPA Auth E2E، Local Admin SPA Browser E2E (Chromium + Firefox) و Backend quality gates.
- هیچ درگاه، پرداخت واقعی، SMS واقعی، Staging runtime یا Production استفاده نشد. این نتیجه فقط CI/local behavior را اثبات می‌کند، نه Staging verification.
- Issue #192 باز می‌ماند؛ Payment Link UI/Sandbox callback و پوشش‌های دیگر هنوز معیار پذیرش مستقل دارند. Production همچنان FROZEN / NO TOUCH است.

## Unreleased — Customer OTP Browser E2E and environment profile isolation — 2026-12-30

- PR #450 merged local/testing-only OTP debug retrieval, invalid-token protection and Staging/Production 404 tests at `f50f44549e8fb2f07abf820bc7403267ab99568f`.
- PR #451 added synthetic customer fixtures and real storefront UI OTP login acceptance in Chromium and Firefox; merged at `50c375e50eb7961d13a10811c5a1fc0e1642cb89`.
- PR #452 scopes Customer OTP Browser E2E to the local `full` profile; protected Staging `auth-session` remains Admin-only; merged at `a6c599dbad021a3d1cc8165b99e5fe4c2ea773ee`.
- PR #451 exact-head Backend Quality #52792475829 passed 514 tests / 3,303 assertions plus MySQL/InnoDB concurrency/session gates; Local Admin + Customer Browser E2E #52792475683 passed in Chromium and Firefox.
- PR #452 exact-head Backend Quality #52793790511, Local Browser E2E #52793790392 and Staging harness #52793790377 passed.
- Post-merge Develop Backend Quality #52794380035, Local Admin + Customer Browser E2E #52794380125 and Staging Admin Auth #52794380150 passed. Local customer OTP login passed in both browsers; Staging auth-session passed in both browsers without invoking the OTP debug fixture.
- A post-merge Staging Auth failure #52793126617 after PR #451 exposed an environment-boundary bug: customer OTP was called in the credentialed `auth-session` profile. PR #452 fixed the call-site condition; the new post-merge Staging run proves the separation.
- OTP, cookie, session, authorization and PII values are not emitted in test logs. OTP debug retrieval remains local/testing-only.
- #192 remains OPEN: account/profile UI, checkout exactly-once, guest-cart persistence/merge where explicitly scoped, Payment Link/Sandbox callback, SMS Mock, Firefox warm-profile release transition and remaining critical workflows are not yet accepted. Staging Auth PASS is not full product QC; no Staging package deployment or Production change occurred. Production remains FROZEN / NO TOUCH.

## Unreleased — PR #448 merged; Admin browser regression and post-merge CI passed — 2026-12-30

- PR #448 merged to develop at f16002cfc132c54b02e93b50e67d9f385e009be2.
- Exact-head Backend Quality #52779986519, Local Admin SPA Browser E2E #52779986488 (Chromium + Firefox), Staging Auth harness #52779986501 and hosted-runner policy #52779986611 passed.
- Post-merge Develop Backend Quality #52780737185, Local Browser E2E #52780737070 (Chromium + Firefox), Staging Auth harness #52780737183 and hosted-runner policy #52780737192 passed.
- Backend suite: 508 tests / 3,292 assertions; dedicated MySQL/InnoDB gates passed for idempotency storage/replay, receipt concurrency, payment reservation, last-Owner revocation and session persistence.
- Browser regression passed: independent POS tabs/Drafts, exact Reorder row selection by invoice + customer + item, option/fulfillment restoration, customer 360 dossier, thermal invoice preview, lost-response receipt retry with the same idempotency key and exactly one active Receipt/Allocation, scroll and session recovery/cleanup.
- The Firefox Reorder failure was traced to an ambiguous E2E selector that matched invoice number without customer/item identity; the test now requires one exact row. No product behavior was weakened or changed for this correction.
- PR #447 was found still OPEN/DRAFT in live GitHub despite a stale prior snapshot; it was closed unmerged as superseded by #448. No commit from #447 entered Develop.
- #192/#269/#378/#382 remain open for their distinct remaining acceptance criteria. Authenticated Staging E2E was intentionally skipped in PR context; no Staging deployment/QC, real payment/SMS, historical backfill or Production mutation occurred. Production remains FROZEN / NO TOUCH.


## Unreleased — Finance UX protocol and E2E diagnostics update (2026-12-30)

- PR #431 merged the task-based finance UX validation protocol at `a0454fa7e7f3c8c9bcec7e4bdad616b3b5dc1500`; exact-head Backend Quality #52755799325 passed. Human participant research remains outstanding.
- PR #430 local Admin SPA E2E now emits local API exception diagnostics on failure; latest observed head `5f8a490e81b3cb50ad905d3784101d4800f28059`, browser E2E #52756541129 and Backend Quality #52756541208 in progress.
- PR #433 adds typed Admin permission/role catalogs and default role matrix; latest observed head `a13dc74c87ba18a946090bbb8bb051ac46e61a32`, Backend Quality #52756672581 in progress.


## Unreleased — RBAC design and Browser E2E foundation (2026-12-30)

- PR #427 merged ADR-021 RBAC design at `e6e3ea24218c0327a2d764c375ed10fbb351da05`; exact-head Backend Quality #52755654216 passed. The design includes the proposed role-permission matrix and full current Admin API route/controller mapping. Runtime RBAC is not yet implemented.
- PR #430 / #192 introduces an isolated local Admin SPA Playwright workflow with ephemeral MySQL, fake payment/SMS drivers, synthetic fixtures and Chromium/Firefox coverage. Latest exact-head local E2E and Backend Quality remain in progress; Staging harness and runner-policy checks passed.
- PR #431 / #428 adds a finance UX validation protocol. No human participant findings are claimed; role-based task walkthroughs remain outstanding.
- Staging remains on an older package source; no new deployment or Production change.


## Unreleased — accepted financial-core architecture baseline (2026-12-30)

- PR #426 merged ADR-020 at `bc04a2ab2b7854f470821b93025ae81e6b4fc7ea`; exact-head Backend Quality #52754223743 passed. The ADR is the accepted design baseline for #364, covering financial source events, payment/receipt/allocation/refund/void/credit/adjustment boundaries, register/branch attribution, KPI definitions, migration/rollback and regression invariants.
- Architecture acceptance does not claim that a general ledger, refund/adjustment runtime, register attribution, RBAC or multi-business isolation is implemented.
- PR #427 / #372 proposes ADR-021 RBAC. It remains a design gate; complete role-to-permission mapping and endpoint inventory are required before acceptance.
- Sprint 1 sequence: #372 → #360 → #376 → #363 → #367 regression verification → #373/#362 → #368.
- Staging manifest remains on source `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` (build run #52346956274); no new Staging package dispatch/deployment occurred. Production remains FROZEN / NO TOUCH.

## Unreleased — Receipt idempotency merge and financial-core ADR proposal (2026-12-30)

- PR #424 merged to `develop` at `8c50981e4c6ac91ab4f32e0a85b5472764dbf3bf`. Receipt idempotency now binds a key to a canonical request fingerprint, rejects changed payload reuse, safely handles legacy rows without fingerprints and covers concurrent identical retries with a dedicated MySQL/InnoDB gate.
- Exact-head Backend Quality #52750169505 passed; post-merge Develop Backend Quality #52752546813 passed all required steps. #382 remains open only for applicable mock/Staging acceptance.
- Added proposed ADR-020 for financial core domain boundaries, source-event invariants, register/branch attribution, KPI dictionary, migration/rollback and test matrix. This is design documentation only; no ledger schema or production behavior changed.
- Sprint 1 next order: #364 → #372 → #360 → #376 → #363 → #367 → #373/#362 → #368. #373 was re-audited but no premature patch was made.
- No Staging release/deployment, real payment/refund/SMS, historical backfill or Production mutation. Production remains FROZEN / NO TOUCH.

---

## Unreleased — Otragh Sprint 0 continuity and financial idempotency audit (2026-12-30)

- PR #420 merged legacy POS-online tender classification into `legacy_online_unreconciled`; exact-head #52743823476 and post-merge #52744562886 passed.
- PR #421 merged Firefox horizontal scroll E2E fallback. Trusted Develop run #52744430869 passed the independent #381 Chromium desktop/mobile and Firefox desktop scroll checks; #381 closed. The workflow's remaining Reorder failure is tracked separately in #378.
- PR #422 merged current Admin MenuItem hydration by ID before reorder availability checks; exact-head #52745251507 and post-merge #52746069889 passed. Trusted Reorder remains blocked by old Staging backend code that persists POS `options => []` and lacks the fulfillment snapshot migration; no E2E test was weakened.
- #382 reopened after finding that Backend idempotency replay does not compare request payloads for a reused key. Draft PR #424 adds regression tests first; persisted canonical request fingerprint is the next implementation step.
- #269, #367, #374 and #381 are closed with their issue-specific acceptance evidence. #270, #378, #382, #192 and release gate #33 remain open.
- No Staging/Production deployment, real payment/refund/SMS, historical backfill or Production mutation. Production remains FROZEN / NO TOUCH.

---

## Unreleased — Reorder customer hydration fix merged (2026-12-30)

- PR #404 passed exact-head quality (#52710633101) and merged at `53d202462c378dd670655c6421ec8d47ec44d422`.
- Reorder now fetches a source customer by ID when it is absent from the current paginated Admin collection; failed hydration stops the operation.
- Trusted Backend quality #52711098686 and Staging Admin SPA E2E #52711098747 are running/queued. #378 remains open until the real Reorder E2E passes.
- No final Staging release/deployment or Production mutation.

---

## Unreleased — Reorder customer hydration fix pending (2026-12-30)

- Trusted Staging E2E #52710056059 passed workspace tabs and provisioned/reused synthetic fixtures, then timed out waiting for the synthetic customer in the loaded/paginated customer UI collection. No payment, SMS or refund was triggered.
- PR #404 adds ID-based customer hydration for Reorder when the source customer is absent from the current paginated state, with fail-closed behavior on lookup failure; E2E harness passed and exact-head quality is pending.
- No final Staging release/deployment or Production mutation.

---

## Unreleased — PR #402 merged and trusted Reorder E2E pending (2026-12-30)

- PR #402 merged at `7c6cfa92fd544888e15abd70746e28f44f43bd05` after exact-head Backend quality #52709624424 and E2E harness #52709624425 passed.
- The trusted Reorder E2E now provisions/reuses a synthetic menu item with a required, available option value, instead of depending on pre-existing Staging catalog data.
- Post-merge Backend quality #52710056049 and trusted Staging Admin SPA E2E #52710056059 are running. #378 remains open until the actual Chromium/Firefox Reorder flow passes.
- No final Staging release/deployment or Production mutation.

---

## Unreleased — Admin/Finance execution checkpoint (2026-12-30)

- Closed Issue #381 after successful trusted Staging Chromium/Firefox scroll and workspace E2E.
- Merged server-authoritative POS packaging prices (#396), fail-closed reorder metadata guard (#397), option validation/price snapshot API tests (#398), option min/max cardinality tests (#400), and trusted Reorder E2E harness (#399).
- Reorder E2E first trusted run (#52708909776) stopped safely because Staging had no sellable item with an available option; no order/payment was created. PR #402 adds a stable synthetic menu fixture; trusted E2E must pass before #378 acceptance.
- No final Staging deployment or Production mutation.

---

### Sprint 0 follow-up — 2026-12-29

- Reorder safety: draft جدید با وضعیت deferred/unpaid و بدون انتقال tender قبلی؛ options/fulfillment کامل در #378 پیگیری می‌شود.
- Customer receipt idempotency: recheck داخل transaction، جلوگیری از reuse بین مشتریان و بازیابی replay بعد از unique-key race؛ منتظر CI exact-head.
- این موارد همچنان Unreleased هستند؛ PR #353 هنوز Draft و Staging QC انجام نشده.

---

## [Unreleased / In progress] — Sprint Plan و بسته اصلاحات Admin/Finance — 2026-12-29

- برنامه اجرایی شش Sprint برای تثبیت پنل، سلامت مالی، CRM/Marketing، حسابداری/موجودی، آمادگی Business Platform و پذیرش نهایی ثبت شد: docs/roadmap/ADMIN_FINANCE_REMEDIATION_SPRINT_PLAN_2026-12-29_FA.md.
- PR #353 هنوز در حال توسعه و منتظر CI کامل روی SHA نهایی است؛ این یادداشت اعلام انتشار یا تکمیل قابلیت نیست.
- اصلاحات شاخه PR شامل اسکرول/صفحه‌بندی، تبدیل مبلغ دریافت، تفکیک تاریخ فاکتور از تاریخ وصول در Dashboard، گیت رضایت پیامک و ثبت تاریخچه Consent است. همه موارد تا Merge و Staging QC در وضعیت Unreleased باقی می‌مانند.


---

## [Unreleased] — یافته‌های تکمیلی ممیزی مالی و Customer 360 — 2026-12-29

- #367: گزارش وصول باید tender واقعی رسید را از روش اولیه فاکتور جدا کند؛ manual receiptها از CustomerReceipt.tender گروه‌بندی شوند.
- #373: Z-Report فعلی full order totals را بر اساس payment_method به cash/POS/online نسبت می‌دهد، refunds=0 و net_sales=gross است؛ cash reconciliation باید از receipt/payment events واقعی ساخته شود.
- #368: صورت‌حساب یکپارچه مشتری با running balance و export/print لازم است.
- #372: UserRole فعلی فقط admin/customer است؛ RBAC نقش‌محور و separation of duties لازم است.
- #364: StoreSettings singleton و defaultهای رستورانی؛ tenant/branch و inventory COGS/recipe/procurement در معماری عمومی لازم است.
- #374: gender null به male تبدیل می‌شود؛ churn hard-coded و O(N×M)؛ financial_summary backend در جدول مشتریان استفاده نمی‌شود.
- #269: tab registry و activeTabId POS persist نمی‌شوند، با وجود ذخیره draft هر instance.
- Screenshot/browser audit واقعی Staging هنوز انجام نشده؛ سند audit کد-محور و preliminary است.

## [Unreleased] — ممیزی جامع پنل ادمین، کنترل کمپین پیامکی و نقشه حسابداری کامل (#352/#358/#364) — 2026-12-29

- گزارش اولیه ممیزی و roadmap در [docs/audits/ADMIN_PANEL_AUDIT_2026-12-29_FA.md](audits/ADMIN_PANEL_AUDIT_2026-12-29_FA.md) ثبت شد؛ این گزارش preliminary است و تکمیل ممیزی تمام صفحات هنوز ادامه دارد.
- Issue مادر #352 مرجع واحد تثبیت و ممیزی پنل است؛ Issueهای #357 (ثبت مجدد فاکتور)، #358 (بازاریابی/SMS/قالب‌ها/رضایت) و #364 (شکاف حسابداری کامل) به آن مرتبط‌اند.
- CI MySQL registry blocker با PR #361 رفع شد: registry host به Docker Hub رسمی تغییر کرد و digest دقیق MySQL 8.4 ثابت ماند؛ exact-SHA run #52571056626 تمام frontend/backend/MySQL/InnoDB gates را SUCCESS اجرا کرد. Merge commit Develop: `213affba02802457b395f6a25ce57bb5f3871bbb`.
- PR Draft #353 بسته اول اصلاحات touch scrolling، ارتفاع/صفحه‌بندی جدول، حذف لینک تکراری مشتری، تبدیل ریال/تومان در دریافت، ثبت مجدد سفارش و اصلاح محاسبه اعتبار رسیدهای برگشتی را دنبال می‌کند. هنوز به exact-head full CI، touch-drag/reorder E2E و review نهایی نیاز دارد.
- یافته مهم SMS: مسیر کمپین از Bulk و شماره خط تنظیم‌شده استفاده می‌کند؛ پیامک فاکتور/OTP از Verify و Template ID جداست. recipient query باید consent مثبت و opt-out suppression را در Backend اعمال کند؛ صرفاً opt-out null کافی نیست. ارسال واقعی SMS مجاز نیست.
- inventory فعلی محصول POS/CRM/receivables/operations است و هنوز General Ledger، AP/Procurement، Expenses، Cash/Bank reconciliation و Tax/period close کامل ندارد؛ این gap در #364 ثبت شد.
- هیچ Staging/Production deployment، DB write، backfill، SMS واقعی، پرداخت یا Refund انجام نشده است. Production FROZEN / NO TOUCH.

## [Unreleased] — رفع ریشه‌ای ۴۰۴ ناوبری بین تب‌های پنل و چند POS هم‌زمان (#269) — 2026-12-28

- **به‌روزرسانی امنیتی:** advisory تازهٔ `masterminds/html5` (`PKSA-6wck-thwd-6py1`) با ارتقای `2.13.0` به `2.13.1` و advisoryهای `egulias/email-validator` (`PKSA-q5t3-8g8c-p7t9` و `PKSA-vkg8-98zx-4wms`) با ارتقای `4.0.5` به `4.0.7` در `backend/composer.lock` رفع شدند؛ `composer audit` پاک است.

- **علت ۴۰۴ پنل:** دکمهٔ هر تب در نوار تب‌های باز پنل، شناسهٔ نمونهٔ تب (`customers-1`، `pos-1`، ...) را به تابعی می‌داد که فقط نام بخش (`customers`، `pos`) را می‌پذیرد. در نتیجه کلیک روی تب، یک تب با شناسهٔ نامعتبر می‌ساخت و به `/admin/customers-1` یا `/admin/pos-1` می‌رفت؛ این مسیر در SPA ثبت نشده بود و صفحهٔ ۴۰۴ نمایش داده می‌شد. با کلیک روی تب دوم POS همین اتفاق می‌افتاد.
- **رفع:** کلیک روی تب نوار، اکنون همان نمونهٔ تب را فعال می‌کند (`focusWorkspaceTab(tabId)`). همچنین بازکردن و فعال‌سازی تب فقط برای نام بخش‌های ثبت‌شده مجاز است؛ مقدارهایی مثل `pos-2` دیگر نمی‌توانند مسیر یا تب نامعتبر بسازند.
- **صدور فاکتور جدا از هر POS:** ذخیرهٔ پیش‌نویس هنگام ثبت سفارش هم با کلید همان نمونهٔ تب انجام می‌شود؛ قبلاً این ذخیره روی کلید پیش‌فرض انجام می‌شد و می‌توانست پیش‌نویس تب POS دیگر را بازنویسی کند. هر POS هم‌زمان مشتری، سبد، تخفیف، پرداخت، دریافت اولیه و کلید idempotency جدا دارد.
- **تست‌ها:** تست گارد ناوبری نوار تب و توابع `isAdminTabSection` و ذخیرهٔ پیش‌نویس نمونه‌ای اضافه شد؛ `npm test` = ۲۲۰ سبز / ۵۲ suite، `npm run lint` و `npm run build` سبز. مسیرهای `/admin/*` با کلیک واقعی روی تب‌ها و Back مرورگر در مرورگر محلی بررسی شد و ۴۰۴ نبود.
- **اسکرول جدول‌های پنل:** علاوه بر `overscroll-behavior: contain`، یک شنوندهٔ غیرمنفعل `wheel` در `AdminTableScroller` چرخ عمودی در لبهٔ بالا یا پایین جدول را لغو می‌کند تا اسکرول در موتورهایی که مهار مرزی را رعایت نمی‌کنند به صفحه نرسد.

## [Unreleased] — بستهٔ Staging برای #269 و #270 و به‌روزرسانی امنیتی وابستگی‌ها — 2026-12-27

- بستهٔ Staging منتشر شد: `deploy/staging` = `5e85a68acd3b4b48ddfebac4fc364189aec0bcfa`، ساخته‌شده از `develop` = `521529eef53ebe21a3ae2ae8a3f2692dfd3ed617` با run `52150042911` و کیفیت کامل سبز برای همان SHA. فعال‌سازی نهایی نیازمند Pull همین شاخه در cPanel توسط مالک است.
- به‌روزرسانی امنیتی فقط روی `backend/composer.lock`: advisoryهای تازهٔ `symfony/routing` و ۱۱ بستهٔ دیگر با نسخه‌های وصله‌شده رفع شدند (PR #336). `composer audit --no-interaction` پاک است و ۴۲۹ تست بک‌اند سبز.
- سن بدهی (`aging`) در همان کوئری گروهی خلاصهٔ مالی صفحهٔ مشتریان محاسبه می‌شود؛ تست گارد «یک کوئری پرداخت» بدون تضعیف حفظ شد.

## [Unreleased] — دریافت اولیه در فاکتور نسیه، ساماندهی پرونده مشتری و سوابق فروش، رفع ۴۰۴ مسیرها (#270/#271/#273) — 2026-12-28

- **دریافت اولیه در ثبت فاکتور نسیه (#270):** فیلد `initial_payment` به `POST /api/v1/admin/orders` اضافه شد. وقتی «فروش نسیه» تیک می‌خورد، اپراتور می‌تواند مبلغی را که مشتری همان لحظه می‌پردازد وارد کند؛ این مبلغ از طریق دفتر دریافت مشتری (`provider=manual_receipt`، وضعیت `paid`، رسید و تخصیص) ثبت می‌شود و باقی مبلغ به‌عنوان مانده بدهی فاکتور می‌ماند. `initial_payment` فقط برای فاکتور نسیه مجاز است و نباید از مبلغ کل فاکتور بیشتر باشد؛ در غیر این صورت خطای ۴۲۲ برمی‌گردد. برگشت رسید اولیه هم مانند سایر رسیدها مانده را کامل برمی‌گرداند.
- **فرانت POS:** در بخش «فروش نسیه» فیلد «مبلغی که همین حالا دریافت می‌شود» با دکمه‌های «بدون پرداخت»، «۵۰٪ فاکتور» و «پرداخت کامل» و خلاصهٔ «مبلغ فاکتور / دریافت اولیه / مانده بدهی» اضافه شد؛ مقدار و خطا برای هر تب POS جدا نگه‌داری می‌شود و پس از ثبت موفق پاک می‌شود.
- **پرونده مشتری:** پرونده به دو تب «فاکتورها و سوابق خرید» و «دریافت‌ها و تسویه» تقسیم شد؛ کارت‌های فاکتور به‌صورت پیش‌فرض جمع‌شده‌اند (دکمهٔ «اقلام») و با فیلتر «همه/بدهکار/نسیه/لغو‌باطل» و نمایش ۵تایی به‌جای فهرست بلند باز می‌شوند. برچسب «مانده»، برچسب «نسیه» و ردیف‌های سن بدهی اضافه شد.
- **سوابق و فیلتر فروش:** کارت «مانده بدهی و مطالبات باز» به خلاصهٔ بالای صفحه اضافه شد؛ فیلترهای سریع «همه/فقط بدهکارها/فقط نسیه‌ها/تسویه‌شده» اضافه شد؛ ستون مبلغ مانده و برچسب نسیه در جدول نمایش داده می‌شود و از نام مشتری می‌توان مستقیم «پرونده و فاکتورهای مشتری» را باز کرد.
- **رفع ۴۰۴ مسیرها:** پارسر مسیر دیگر هر `#...` را مسیر نمی‌داند؛ فقط مسیرهای قدیمی `#/...` روی ریشه به‌عنوان مسیر پذیرفته می‌شوند و لینک‌های لنگری مانند `#menu-section` روی همان صفحه می‌مانند. `/index.html` هم ریشهٔ فروشگاه محاسبه می‌شود. این باگ در `https://dev.otragh3.ir/#menu-section` قابل بازتولید بود و صفحهٔ ۴۰۴ نشان می‌داد.
- **سبد خرید موبایل:** باز شدن سبد یک رکورد تاریخچه می‌سازد تا دکمهٔ Back مرورگر سبد را ببندد و در کاتالوگ بماند؛ بستن با دکمه یا بعد از ثبت سفارش آن رکورد را تمیز می‌کند.
- **تب پیامک پنل:** بخش `sms` به `coupons` نگاشت شد تا کلیک روی «پنل پیامک تبلیغاتی» یا بازگشت به آن تب باعث پرش به تب دیگری نشود. جدول‌های عریض همچنان اسکرول افقی بالای جدول را دارند.
- **تست‌ها:** ۷ تست جدید در `CustomerReceiptTest` (دریافت اولیه، پرداخت کامل، رد مبلغ بیش از فاکتور، رد دریافت اولیه در فاکتور فوری، برگشت رسید اولیه، دو تست API) → ۲۰ تست سبز؛ تست‌های مسیر و تب‌ها (`router.test.ts`، `adminTabs.test.ts`، `adminPosInstances.test.ts`) سبز؛ `npm run lint` و `npm run build` سبز.
- **به‌روزرسانی امنیتی:** `league/commonmark` از `2.11.5` به `2.12.0` در `backend/composer.lock` به‌روز شد تا advisory جدید `PKSA-xfng-ksst-nh51` رفع شود و گیت `composer audit` در CI سبز شود.
- **باقی‌مانده:** رفتار این تغییرات روی Staging در مرورگر واقعی دیده نشده است؛ بعد از ساخت بستهٔ جدید و فعال‌سازی توسط مالک باید بررسی شود. ایشوهای #269، #270، #158، #83، #29، #27، #192، #33 و #273 همچنان برای تأیید Staging/اقدام باقی‌مانده باز هستند.

## [Unreleased] — اسکرول افقی بالای جدول‌های عریض پنل (#271) — 2026-12-27

- نوار اسکرول افقی جدول «فهرست مشتریان» و «سوابق فروش و فاکتورها» به بالای جدول، بلافاصله زیر فیلترها، منتقل شد. کاربر دیگر برای رسیدن به اسکرول افقی مجبور نیست تا پایین جدول بلند اسکرول کند.
- کامپوننت `AdminTableScroller` اضافه شد: یک نوار باریک افقی بالای ناحیهٔ جدول با `overflow-x: auto` که `scrollLeft` آن با ناحیهٔ جدول هم‌زمان است؛ عرض نوار با `ResizeObserver` از عرض واقعی جدول به‌روز می‌شود.
- اسکرول‌بار افقی بومیِ ناحیهٔ جدول پنهان شد (`overflow-x: hidden`) تا اسکرول‌بار تکراری پایین جدول دیده نشود؛ اسکرول عمودی، سرستون چسبان، اسکرول با کیبورد و `overscroll-behavior: contain` حفظ شد.
- تست‌های `src/adminTableScrolling.test.ts` و بررسی مرورگر `ops/ci/staging-admin-spa-auth-e2e.mjs` به‌روز شدند: وجود نوار بالای جدول، بالاتر بودن آن از ناحیهٔ جدول، هم‌زمانی `scrollLeft` و اسکرول افقی با چرخ ماوس روی نوار.
- اسکرول افقی روی Staging در مرورگر واقعی دیده نشده است؛ بعد از انتشار بسته باید بررسی شود.

## [Unreleased] — برگشت رسید، سن بدهی و پیش‌نمایش تطبیق سوابق قدیمی (#270، گام دوم) — 2026-12-27

- `POST /api/v1/admin/customers/{customer}/receipts/{receipt}/reverse` اضافه شد: رسید و تخصیص‌ها حذف نمی‌شوند؛ `reversed_at`، عامل و دلیل ثبت می‌شود و Paymentهای `manual_receipt` به وضعیت `reversed` می‌روند تا همهٔ محاسبات مانده/وصول خودکار آن‌ها را کنار بگذارند. تکرار درخواست idempotent است.
- مبلغ و `paid_at` ردیف‌های دفترکل بازنویسی یا حذف نمی‌شوند؛ وضعیت `reversed` و Audit رویداد برگشت است. هر تخصیص `payment_id` دارد و مسیر fallback برای تخصیص‌های قدیمی وجود دارد.
- `financial_summary.aging` با بازه‌های `age_0_30`، `age_31_60`، `age_61_90` و `over_90` بر اساس سن فاکتور اضافه شد؛ سیاست سررسید تصویب نشده، پس این گزارش «سن بدهی» است نه «معوق».
- `GET /api/v1/admin/customers/{customer}/legacy-unreconciled` فقط‌خواندنی: فاکتورهای POS نقدی/کارت‌خوان (و کارت‌به‌کارت قدیمی اسنپ‌فود) بدون Payment پرداخت‌شده را با مجموع نمایش می‌دهد؛ هیچ backfill یا علامت‌گذاری خودکار انجام نمی‌شود.
- پنل «دریافت و تسویه» دکمهٔ «برگشت دریافت» با دلیل، برچسب برگشت‌خورده و بخش «سوابق قدیمی نامشخص» را نشان می‌دهد.
- تست‌ها: ۵ تست جدید به `CustomerReceiptTest` اضافه شد (برگشت کامل، idempotency و دلیل اجباری، رسید مشتری دیگر، سن بدهی، پیش‌نمایش legacy) → ۱۳ تست سبز. `docs/backend/openapi.yaml` و `CUSTOMER_ACCOUNT_PAYMENT_API.md` به‌روز شدند.
- **باقی‌ماندهٔ #270:** دستهٔ `legacy_online_unreconciled` تا تصویب سیاست و شواهد جدا نشده؛ Refund واقعی و backfill مجاز نیست. رفتار Staging تأیید نشده است.

## [Unreleased] — چند نمونهٔ مستقل POS در Workspace پنل ادمین (#269، گام سوم) — 2026-12-27

- نوار تب ادمین اکنون به‌جای نوع بخش، شناسهٔ یکتای نمونه دارد (`pos-1`، `pos-2`، ...)؛ دکمهٔ «+» و صفحهٔ تب جدید برای هر بخش یک نمونهٔ تازه باز می‌کنند و چند POS هم‌زمان قابل بازکردن است.
- state زندهٔ POS (مشتری، سبد، تخفیف، روش پرداخت، نسیه، کد تخفیف، ارسال، بسته‌بندی و کلید idempotency) هنگام جابه‌جایی تب snapshot می‌شود و برای همان نمونه بازمی‌گردد؛ دو تب POS دیگر یک سبد مشترک نشان نمی‌دهند.
- پیش‌نویس هر نمونه در `sessionStorage` با کلید همان نمونه ذخیره می‌شود؛ نمونهٔ اول کلید قدیمی را نگه می‌دارد تا پیش‌نویس‌های قبلی از دست نروند. پس از ثبت موفق فقط پیش‌نویس و snapshot همان تب پاک می‌شود.
- بستن/بستن سایر تب‌ها فقط draft همان نمونه‌ها را پاک می‌کند؛ logout و تغییر نشست ادمین همهٔ پیش‌نویس‌های همان ادمین را پاک می‌کنند (`clearAllAdminPosDrafts`).
- سقف ۱۲ تب با پیام فارسی؛ برچسب تب‌های تکراری شمارهٔ فارسی می‌گیرد. مسیرهای URL همچنان بخش را مشخص می‌کنند و جابه‌جایی مسیر تب تکراری نمی‌سازد.
- تست‌ها: ۹ تست جدید در `adminPosInstances.test.ts` و `posDraftStorage.test.ts` (جدایی دو نمونه، پاک‌شدن فقط یک نمونه، logout، کلید قدیمی)؛ `npm test` = ۲۱۱ سبز / ۴۹ suite، `npm run lint` و `npm run build` سبز.
- **باقی‌ماندهٔ #269:** تست E2E دو/سه سفارش هم‌زمان و تأیید رفتاری روی Staging (نیازمند بستهٔ جدید Staging و ورود ادمین). رفتار runtime در مرورگر دیده نشده است.

---

## [Unreleased] — دفتر دریافت و فروش نسیه (#270، گام اول) — 2026-12-27

- ستون `orders.settlement_terms` (`immediate` | `deferred`) اضافه شد. ثبت سفارش POS حالا می‌تواند `settlement_terms=deferred` بگیرد؛ در این حالت هیچ Payment فوری ساخته نمی‌شود و فاکتور به‌عنوان مانده بدهی نگه داشته می‌شود.
- جدول‌های `customer_receipts` و `customer_receipt_allocations` ساخته شدند: هر دریافت مبلغ، روش (نقدی/کارت‌خوان/آنلاین/سایر)، مرجع، توضیح، زمان، عامل ثبت و کلید idempotency دارد و به یک یا چند فاکتور تخصیص می‌یابد.
- هر تخصیص یک ردیف `payments` با `provider=manual_receipt` و وضعیت `paid` می‌سازد؛ بنابراین `paid_amount`، `outstanding_amount` و گزارش‌ها یک تعریف واحد دارند و مبلغ دریافت‌شده به‌صورت دستی روی Customer نوشته نمی‌شود.
- محدودیت‌ها: تخصیص بیش از مانده فاکتور، فاکتور مشتری دیگر، فاکتور لغو/باطل و تکرار کلید idempotency به‌درستی کنترل می‌شوند؛ دریافت جزئی مجاز است و مبلغ تخصیص‌نیافته به‌عنوان اعتبار مشتری گزارش می‌شود.
- `CustomerFinancialSummary` و `Order::hasUnreconciledLegacyPosTender` فاکتور `deferred` را بدهی واقعی می‌شناسند، نه «مبلغ نامشخص قدیمی».
- APIهای جدید: `GET/POST /api/v1/admin/customers/{customer}/receipts`؛ پنل مشتری در ادمین بخش «دریافت و تسویه» و کلید «فروش نسیه» در POS اضافه شد.
- تست‌ها: ۸ تست Feature جدید در `CustomerReceiptTest` (دریافت کامل/جزئی، تخصیص بیش از مانده، idempotency، فاکتور مشتری دیگر، تفکیک بدهی نسیه از legacy و ساخت سفارش نسیه)؛ `npm test` = ۲۰۴ سبز، `npm run lint` و `npm run build` سبز، Pint و PHPStan بدون خطا.
- **باقی‌ماندهٔ #270:** برگشت/ابطال رسید، صفحهٔ تطبیق سوابق قدیمی و سررسید/سن بدهی هنوز پیاده نشده و برچسب Issue باز است.

---

## [Unreleased] — اعتبارسنجی زنده کد تخفیف در POS، ادغام پنل پیامک با کدهای تخفیف و قالب‌های دستی — 2026-12-27

- **صندوق (POS):** کد تخفیف مشتری اکنون هنگام تایپ و تغییر اقلام/مشتری به‌صورت زنده با `POST /api/v1/admin/coupons/validate` اعتبارسنجی می‌شود؛ علت رد یا تأیید کد زیر فیلد نمایش داده می‌شود، تخفیف کد به‌صورت ردیف جداگانه در «خلاصه اقلام سفارش» می‌آید و از «مبلغ نهایی فاکتور» کسر می‌شود. تا زمان معتبر بودن کد، ثبت نهایی غیرفعال است تا مبلغ نمایش‌داده‌شده با فاکتور صادرشده یکسان باشد.
- **پنل یکپارچه:** «پنل پیامک تبلیغاتی» حذف و داخل منوی «کدهای تخفیف» (`/admin/coupons`) ادغام شد؛ مسیر قدیمی `/admin/sms` به همان صفحه هدایت می‌شود. فرم واحد امکان ارسال «کد تخفیف + پیامک» یا «فقط پیامک اطلاع‌رسانی» (`include_coupon=false`) را دارد و سوابق کمپین‌ها و وضعیت هر گیرنده در همان صفحه است.
- **گروه‌های گیرنده:** فیلتر کمپین علاوه بر جنسیت و تولد امروز، گروه‌های مشتریان وفادار، کم‌فعالیت و بازگشت مشتری (بدون خرید اخیر) را پشتیبانی می‌کند.
- **عنوان و قالب دستی:** جدول `marketing_templates` با ۸ قالب پیش‌فرض (روز مادر، روز زن، شب یلدا، عید نوروز، تولد مشتری، آفر آخر هفته، بازگشت مشتری، تبریک تولد) ساخته شد؛ APIهای `GET/POST/PATCH/DELETE /api/v1/admin/discount-codes/templates` امکان ویرایش قالب‌ها، افزودن عنوان دستی و حذف قالب‌های دستی را می‌دهند.
- **بدون قالب جدید SMS.ir:** کمپین‌های پیامکی از متد Bulk با متن آزاد استفاده می‌کنند و فقط به `OTRAGH_SMS_DRIVER=smsir`، `SMSIR_API_KEY` و `SMSIR_LINE_NUMBER` نیاز دارند. تنها قالب Verify مربوط به کد تخفیف، قالب پیامکی خرید بعدی اسنپ‌فود (`SMSIR_SNAPPFOOD_TEMPLATE_ID`) است.
- **پاک‌سازی نام‌گذاری:** هر اشاره به حروف پیشوند قدیمی از کدها، تست‌ها و مستندات مربوط به کد تخفیف حذف شد؛ کدها فقط ۸ کاراکتر بدون ابهام هستند.
- **تست‌ها:** تست‌های Feature برای اعتبارسنجی کد در POS، کمپین پیامکی بدون کد، فیلتر گروه‌های مشتریان و مدیریت قالب‌ها اضافه شد و تست‌های موجود به‌روزرسانی شدند.

---

## [Unreleased] — کدهای تخفیف مناسبتی، کد یک‌بارمصرف اسنپ‌فود و رفع ۴۰۴ منوی کدهای تخفیف — 2026-12-26

- منوی کناری «کدهای تخفیف» جایگزین «کدهای تخفیف اسنپ‌فود» شد و مسیر `/admin/coupons` به روتر SPA اضافه شد؛ علت ۴۰۴ قبلی نبودن تب `snappfood` در الگوی مسیرها بود. مسیر قدیمی `/admin/snappfood` هم به تب جدید هدایت می‌شود.
- صفحه «کدهای تخفیف» اکنون لیست کامل کدهای اسنپ‌فود و کدهای مناسبتی را با فیلتر منبع/وضعیت/جستجو و وضعیت پیامک نشان می‌دهد.
- بخش ساخت و ارسال کد تخفیف مناسبتی اضافه شد: انتخاب مناسبت (روز مادر، روز زن، شب یلدا، عید نوروز، تولد مشتری یا عنوان دلخواه)، نوع تخفیف درصدی/مبلغ ثابت، مدت اعتبار، متن پیامک با متغیرهای اختصاصی و انتخاب گیرندگان به‌صورت همه مشتریان، فیلتر جنسیت/تولد امروز یا جستجو و انتخاب چند مشتری.
- برای هر مشتری یک کد تخفیف تک‌استفاده و اختصاصی با کد ۸ کاراکتری ساخته می‌شود و پیامک مناسبتی از مسیر Bulk خط پیامکی ارسال می‌شود (نیاز به قالب Verify جدید ندارد).
- کد تخفیف خرید بعدی اسنپ‌فود برای هر شماره موبایل فقط یک بار صادر می‌شود؛ در سفارش‌های بعدی همان مشتری کدی ساخته نمی‌شود و در فاکتور هم کد/دکمه ارسال پیامک نمایش داده نمی‌شود.
- APIهای جدید: `GET /api/v1/admin/discount-codes`، `POST /api/v1/admin/discount-codes/campaign-preview` و `POST /api/v1/admin/discount-codes/campaigns`؛ مستندات OpenAPI، API Contract و سند کدهای تخفیف به‌روز شدند.
- تست‌ها: تست‌های Feature برای صدور یک‌بار کد اسنپ‌فود، فرمت کد، پیش‌نمایش و ساخت کمپین مناسبتی، پیامک شخصی‌سازی‌شده، فیلتر منبع و دسترسی غیرمجاز اضافه/به‌روزرسانی شدند؛ `npm run lint` و `npm run build` و Pint/PHPStan سبز است.
- رفتار Runtime روی Staging هنوز بررسی نشده است؛ انتشار بسته جدید Staging به گیت Preflight و تأیید مالک نیاز دارد.

---

## [Unreleased] — رفع race رفرش کامل تاریخچه سفارش‌ها (#27 / #288) — 2026-12-25

- اسکن کامل تاریخچه سفارش‌های پنل ادمین در `src/api/orderRefreshPolicy.ts` به یک کنترلر سریال‌شده منتقل شد؛ یک Snapshot که پیش از یک mutation محلی شروع شده باشد، دیگر مجموعه سفارش‌های تازه‌تر را بازنویسی نمی‌کند و دقیقاً یک اسکن پیگیری بعد از آزادشدن اسکن قبلی اجرا می‌شود.
- وضعیت «در حال بارگذاری» بین اسکن کهنه و اسکن پیگیری پیوسته می‌ماند تا loader چشمک نزند؛ فراخوان‌های هم‌زمان یک اسکن مشترک دارند و فراخوان visible می‌تواند حالت silent را به loading ارتقا دهد.
- ساعت mutation محلی علاوه بر timestamp، یک شمارنده monotonic دارد؛ ویرایش مشتری و همگام‌سازی پرداخت از طریق `onOrderPaymentSynced` هم آن را به‌روز می‌کنند.
- شش تست رفتاری با Promise معوق در `src/api/orderRefreshPolicy.test.ts` اضافه شد (قرمز→سبز): drop شدن Snapshot کهنه، یک اسکن پیگیری، پیوستگی loading، اشتراک اسکن در فراخوانی هم‌زمان و مسیر خطا.
- Checks اجراشده: `npm test` = ۱۹۰ سبز / ۴۵ suite؛ `npm run lint` سبز؛ `npm run build` سبز. رفتار Runtime روی Staging بررسی نشده است.

---

## [Unreleased] — برنامه پایدارسازی باگ‌های مالک و اصلاح مسیر ویرایش فاکتور — 2026-12-14

- درخواست مالک به Issueهای موجود #97، #83، #27، #29 و #158 تطبیق داده شد و Issueهای مستقل #269–#275 برای چندنمونه‌ای‌کردن Workspace، دفتر بدهی/دریافت، اسکرول جدول، overflow کارت POS، Profiling تأخیر و آیکون موتور ثبت شدند.
- PR Draft #274 اصلاح دستی و Auditدار منبع اسنپ‌فود را از روش پرداخت جدا می‌کند؛ تغییر منبع نباید Payment ledger، payment_method یا مبلغ فاکتور را تغییر دهد.
- Backend فقط هنگام تغییر مالی، اجازه ویرایش مالی را با وضعیت فاکتور کنترل می‌کند؛ اصلاح metadata دیگر نباید subtotal/total را دوباره محاسبه کند.
- تست‌های Backend و Frontend برای حفظ Payment ledger، مبلغ فاکتور و تفکیک metadata از تغییر مالی اضافه شدند.
- CI فعلی PR #274 قبل از تخصیص runner متوقف شده است (runner_id=0، بدون step)؛ هیچ تستی از این run قابل‌استناد نیست و PR هنوز Draft/Unmerged است.
- مستندات payment و customer account درباره لینک فعال در حساب مشتری و reconciliation سوابق online قدیمی به‌روزرسانی شدند.
- هیچ Staging/Production deployment، Runtime QC، پرداخت واقعی، SMS، DB write، cPanel/Cron یا تغییر env انجام نشده است.

---

## [Unreleased] — تکمیل Handoff و ثبت Checkout Session Investigation — 2026-12-10

- PR #244 با merge commit `1abcc52931d561a3c7eea4edd33d51e88a67a4be` ادغام شد؛ چهار فایل مستنداتی شامل AI_CONTEXT، CHANGELOG، Staging Release Handoff و سند مستقل Checkout Session Investigation به‌روز/اضافه شدند.
- Exact-head CI #48495294261 و Post-merge Develop CI #48495800636 هر دو با تمام ۱۹ مرحله SUCCESS شدند.
- PR قدیمی #234 بدون Merge به‌عنوان superseded بسته شد؛ محتوای مستقل Checkout Investigation در PR #244 حفظ شد.
- هیچ کد برنامه، Composer، cPanel، Runtime، DB، env یا Production تغییر نکرد.

---

## [Unreleased] — رفع advisoryهای Carbon و تکمیل CI — 2026-12-10

- PR #243 نسخه `nesbot/carbon` را از 3.15.1 به نسخه اصلاح‌شده 3.15.2 ارتقا داد؛ فقط `backend/composer.lock` تغییر کرد و `backend/composer.json` ثابت ماند.
- سه dependency سازگار نیز در Lockfile به‌روزرسانی شدند: `symfony/clock`، `symfony/polyfill-mbstring` و `symfony/translation`.
- Composer validate، نسخه patched و Composer audit در Run #48493446018 موفق شدند؛ exact PR CI #48493598755 و post-merge Develop CI #48494435162 هر دو با تمام ۱۹ مرحله SUCCESS شدند.
- Issue #242 پس از تأیید post-merge CI بسته شد. هیچ کد برنامه، cPanel، Runtime، DB، env یا Production تغییر نکرد.

---

## [Unreleased] — تکمیل رجیستری زیرساخت و Handoff عملیات — 2026-12-10

- رجیستری جامع زیرساخت و دسترسی cPanel در `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` اضافه شد: مسیرهای Staging/Production، فایل‌های private، ساختار Deploy، لاگ‌ها، Lockها، DB، Cron، متغیرهای محیطی و قوانین دسترسی.
- AI_CONTEXT با HEAD واقعی پس از PR #240، Branch heads، وضعیت PRها و مرجع جدید زیرساخت هماهنگ شد.
- Release checkpoint با PR #240 و محدودیت تاریخی DB همسو شد.
- Secretها و مقادیر واقعی فایل‌های env عمداً در مخزن ثبت نشده‌اند.
- هیچ تغییری روی cPanel، Cron، DB، Runtime یا Production انجام نشده است.

## [Unreleased] — وضعیت نهایی اصلاحات ورود مشتری و آماده‌سازی Staging — ۲۰۲۶-۱۲-۰۹

- PR #235 با merge SHA `10829fb3981762b20437e9534bc2f00c3d0164bd` ادغام شد.
- Exact PR CI [#48363755717](https://github.com/telar-lab/otragh/actions/runs/48363755717) و post-merge CI [#48364449968](https://github.com/telar-lab/otragh/actions/runs/48364449968) هر دو SUCCESS شدند.
- Customer OTP پس از پاسخ ورود، `/api/v1/me` را تأیید می‌کند؛ role باید customer و ID باید با پاسخ OTP مطابقت داشته باشد؛ یک retry برای پاسخ اولیه null انجام می‌شود و نشست اشتباه رد می‌شود.
- `allowDuringTransition` به hydration آدرس‌ها منتقل شد تا session coordinator deadlock نکند.
- Test-first Red در Run #48363302604 و سپس CI سبز نهایی PR ثبت شده است.
- اصلاحات #231/#232/#235 هنوز روی Staging فعال نیستند؛ بسته جدید Staging باید از آخرین SHA develop ساخته و QC شود.

## [Unreleased] — تأیید نشست مشتری پس از ورود OTP — ۲۰۲۶-۱۲-۰۹

### اصلاح شد
- PR #235: ورود مشتری پس از OTP دیگر صرفاً بر اساس پاسخ endpoint ورود، کاربر را در UI واردشده اعلام نمی‌کند؛ ابتدا `/api/v1/me` باید همان مشتری را با نقش customer تأیید کند.
- در صورت پاسخ اولیه بدون نشست، یک بار retry انجام می‌شود؛ نشست با نقش اشتباه یا شناسه متفاوت رد می‌شود.
- درخواست تأیید نشست و hydration آدرس‌ها داخل session transition باقی می‌مانند و از بن‌بست coordinator جلوگیری می‌شود.

### تست
- تست‌های واحد برای تأیید customer session، retry، نشست نامعتبر، نقش اشتباه و شناسه مشتری متفاوت اضافه شده‌اند.
- Test-first Red در Run [#48363302604](https://github.com/telar-lab/otragh/actions/runs/48363302604) در مرحله Type-check شکست مورد انتظار داشت؛ پیاده‌سازی پس از ثبت Red اضافه شد و CI نهایی PR باید دوباره سبز شود.
- تست Backend موجود برای OTP → `/api/v1/me` → logout حفظ شده است.

### انتشار
- PR #235 هنوز ادغام نشده و روی Staging منتشر نشده است. علت Runtime کوکی تا QC واقعی Staging قطعی نیست.

## [Unreleased] — اصلاح اسنپ‌فود و پاسخ API مهمان — ۲۰۲۶-۱۲-۰۹

### اصلاح شد
- PR #231: مسیر POS اسنپ‌فود از فلگ Card-to-Card مستقل شد؛ ساخت لینک پرداخت اتراق و SMS لینک برای فاکتورهای Snappfood در Backend رد می‌شود و لینک فعال قدیمی لغو می‌شود. پیامک عادی فاکتور حفظ شده است.
- PR #232: درخواست‌های مهمان به API، حتی با `Accept: text/html`، به‌جای خطای 500 ناشی از `Route [login] not defined` پاسخ JSON 401 با کد `UNAUTHENTICATED` می‌گیرند. `auth:sanctum` برای `/api/v1/me` و `/api/v1/orders` حفظ شده است.

### تست و انتشار
- CI دقیق PR #231، Run [48357869828](https://github.com/telar-lab/otragh/actions/runs/48357869828): SUCCESS.
- CI دقیق PR #232، Run [48359864079](https://github.com/telar-lab/otragh/actions/runs/48359864079): SUCCESS.
- PR #231 با merge SHA `ad21784a85c9d5ba604fa02bf4aae05859e31e28` و PR #232 با merge SHA `34387025445f2b94e35dde49ca8224ff5dd5473e` وارد develop شدند.
- Post-merge CI روی SHA نهایی [Run #48361266138](https://github.com/telar-lab/otragh/actions/runs/48361266138) با **SUCCESS** پایان یافت؛ بسته جدید Staging هنوز ساخته/منتشر نشده است.
- اصلاح 401 فقط خطای 500 را رفع می‌کند؛ علت واقعی عدم شناسایی نشست مشتری در Checkout تا اجرای QC روی Staging نامشخص است.

## [Unreleased] — چک‌پوینت ادغام و دروازه‌های انتشار — ۲۰۲۶-۱۲-۰۸

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۸

- آخرین HEAD تأییدشده شاخه `develop`: `6be8338641a86253c84318755342ffbef8d0e604`.
- PR #220 (اصلاح نوار تب‌های Admin)، PR #219 (دروازه‌های انتشار) و PR #221 (به‌روزرسانی چک‌پوینت) ادغام شده‌اند؛ PR #218 به‌دلیل دامنه ترکیبی و مستندات قدیمی بدون ادغام بسته شد و نباید merge شود.
- Post-merge Backend quality run [#47944965632](https://github.com/telar-lab/otragh/actions/runs/47944965632) روی همین SHA دقیق **SUCCESS** است؛ هر ۱۹ مرحله، شامل type-check، تست‌های Frontend، build، کنترل‌های Backend، تست‌های MySQL/InnoDB و dependency audit موفق شدند.
- بسته فعلی `deploy/staging` همچنان package/source SHA برابر `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e` / `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را دارد؛ manifest شاخه و `public/release.json` با یکدیگر منطبق‌اند. این بسته PRهای #220، #219 و #221 را شامل نمی‌شود.
- هنوز Release Candidate جدید Staging ساخته یا فعال نشده و Runtime یا QC رفتاری نسخه جدید تأیید نشده است. CI سبز به‌تنهایی به معنی deploy یا پذیرش Staging نیست.
- اجرای workflow رسمی Staging دستی است و از ابزار GitHub متصل امکان dispatch ندارم؛ مالک باید پس از کنترل فقط Staging Backend Poller طبق Runbook آن را از Actions روی ref دقیق `develop` اجرا کند. سپس تطبیق manifest/SHA، دو preflight فقط‌خواندنی با نتیجه صفر، approval خصوصی مقید به package SHA دقیق، بازگرداندن poller، Runtime verification و QC کامل الزامی است.
- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند. حتی پس از PASS کامل Staging، هیچ promotion یا deploy تولیدی بدون دستور جداگانه و صریح کاربر مجاز نیست.
- پرداخت واقعی، refund، settlement، پیامک انبوه یا پیام واقعی مشتری انجام نشود؛ تست پرداخت فقط Sandbox/Mock است.

---

## [Unreleased] — رفع ریشه‌ای ناپایداری نشست مدیریت (کوکی نشست در پاسخ‌های احرازنشده) — ۲۰۲۶-۱۲-۰۷

### ریشه
- `StartSession` لاراول به هر پاسخ — از جمله `401`، مسیرهای عمومی API، تصاویر `/storage/*` و پوستهٔ SPA — یک کوکی نشست تازه می‌چسباند. چون SPA چند درخواست هم‌زمان می‌فرستد، پاسخ احرازنشده‌ای که بعد از پاسخ ورود برسد کوکی نشست معتبر مرورگر را با یک نشست خالی بازنویسی می‌کند و درخواست بعدی «خارج از حساب» دیده می‌شود؛ پاک‌کردن کوکی‌ها همین وضعیت ناسازگار را پاک می‌کرد و موقتاً درست به نظر می‌رسید.
- کلید قفل مسیر در نسخهٔ فعلی لاراول `session:{id}` است (نه `path`)، بنابراین قفل PR #196 روی شناسهٔ نشست عمل می‌کند و پس از `regenerate()` نشتی قفل ندارد؛ مشکل باقی‌مانده نوشتن کوکی روی پاسخ‌های غیرمعتبر بود.

### اصلاح
- میدل‌ور سراسری `App\Http\Middleware\SuppressUnauthenticatedSessionCookie` در `backend/bootstrap/app.php`: در تمام پاسخ‌های بدون کاربر احرازشده، کوکی‌های `SESSION_COOKIE` و `XSRF-TOKEN` از `Set-Cookie` حذف می‌شوند تا مرورگر نشست فعلی خود را نگه دارد. مسیرهای نشست‌ساز (`api/v1/auth/*` و `sanctum/csrf-cookie`) و تمام پاسخ‌های احرازشده دست‌نخورده می‌مانند.
- چرخش شناسهٔ نشست در ورود/خروج و چرخش `remember_token` در خروج حفظ شد؛ هیچ گارد امنیتی، throttle یا assertion تضعیف نشد.

### تست‌ها و بررسی
- `backend/tests/Feature/Auth/SessionCookieStabilityTest.php`: ۸ تست رگرسیون — نبود کوکی در `401`، مسیر عمومی، شناسهٔ نشست ناشناخته و پوستهٔ SPA؛ حفظ کوکی در پاسخ احرازشده و پوستهٔ احرازشده؛ کوکی چرخیده در خروج؛ و کوکی `sanctum/csrf-cookie`.
- `php artisan test --exclude-group=mysql` = ۳۹۱ تست سبز / ۲۳۴۴ assertion؛ `pint --test` و `phpstan` روی فایل‌های تغییر یافته سبز.
- ادغام: PR #214 با squash در `develop` ادغام شد؛ merge SHA برابر `b16439368363571158700a8422efbbbf65ec50d9` و Post-merge CI run `47863723987` سبز. PR #213 به‌دلیل تداخل مستندات بسته شد و #214 نسخهٔ rebase‌شده روی `b1e68c21` است.
- بستهٔ Staging: Source SHA `b5a4ac3a7452a64f2a97be30351246bd604711a7` (run‌های `47868230866` و `47870355191` سبز) و Package SHA `deploy/staging` = `b7170a0f417d4e76196f6c0c69f0b6f43a2cf8e5`. `release.json` زنده هنوز بستهٔ قبلی (`b1e68c21`، run `47827345538`) است؛ فعال‌سازی نیازمند Preflight صفر و تأیید مقید به `b7170a0f…` است.
- رفتار روی Staging بررسی نشده است؛ هیچ deploy، Cron، `.env`، دیتابیس یا Production تغییر نکرد. گزارش کامل: [`ADMIN_SESSION_ROOT_FIX_2026-12-07_FA.md`](release/ADMIN_SESSION_ROOT_FIX_2026-12-07_FA.md).

---

## [Unreleased] — رفع فلش صفحهٔ ورود پس از خروج، جای‌گیری باشگاه در سایدبار و نوار تب‌های ادمین — ۲۰۲۶-۱۲-۰۷

### ریشه
- **فلش صفحهٔ ورود بعد از خروج:** `handleLogout` در `src/App.tsx` ابتدا `currentUser` را خالی می‌کرد و مسیر همچنان `/admin` بود؛ در همان رندر، گاردِ مسیرِ ادمین آن را «بازدید احرازنشده از `/admin`» می‌دید، به `/login?returnTo=…` می‌رفت و `AuthModal` را باز می‌کرد؛ به‌محض پایان درخواست خروج و اجرای `onExit` صفحهٔ عمومی جای آن را می‌گرفت و کاربر یک لحظه صفحهٔ ورود را می‌دید.
- **بهم‌ریختن نوار تب‌ها بعد از تب پنجم:** `ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist` ناحیهٔ اسکرول افقی داشت اما کلاس `scrollbar-none` در `src/index.css` تعریف نشده بود (فقط در JSX استفاده می‌شد و Tailwind آن را تولید نمی‌کرد). بنابراین مرورگر اسکرول‌بار افقی بومی را داخل نوار با ارتفاع ثابت `h-12` رسم می‌کرد، ارتفاع مفید کم می‌شد و تب‌های `h-9` از خط خارج می‌شدند.
- **باشگاه مشتریان در سایدبار نبود:** تب `club` در `ADMIN_SECTION_TITLES` و پنل وجود داشت، اما دکمهٔ ناوبری ثابت آن در `<aside>` تعریف نشده بود و فقط از دکمهٔ `+` یا آدرس مستقیم `/admin/club` باز می‌شد.

### اصلاح
- `shouldRedirectAdminRouteToLogin` در `src/router.ts`: تصمیم ریدایرکت `/admin` به ورود از منطق افکت جدا شد و در زمان «خروج در جریان» همیشه `false` برمی‌گرداند؛ `App` با `isLoggingOut` آن را تغذیه می‌کند و در پایان logout آزاد می‌شود. `AuthModal` هم در شروع خروج بسته می‌شود.
- `src/index.css`: یوتیلیتی واقعی `.scrollbar-none` (`scrollbar-width: none`، `-ms-overflow-style: none` و `::-webkit-scrollbar` صفر) اضافه شد و به `tablist` داده شد؛ نوار تب با همان ارتفاع و چیدمان تک‌ردیفه برای ۱ تا ۹ تب اسکرول می‌شود ولی اسکرول‌بار رسم نمی‌کند.
- `src/components/AdminDashboard.tsx`: دکمهٔ ثابت «باشگاه مشتریان» با آیکن `Award` بین «پنل پیامک تبلیغاتی» و «لاگ‌های دیباگ» در سایدبار اضافه شد؛ ناحیهٔ بالای سایدبار `min-h-0 overflow-y-auto` شد تا با ۹ آیتم، دکمهٔ خروج پایین سایدبار همیشه در دسترس بماند.

### تست‌ها و بررسی
- تست رگرسیون `admin route guard during logout` در `src/router.test.ts` (ریدایرکت عادی انجام می‌شود، در زمان خروج انجام نمی‌شود).
- تست رگرسیون قرارداد ظاهری نوار تب در `src/adminTabs.test.ts` (وجود `scrollbar-none` همراه با `overflow-x-auto` و `overflow-y-hidden`).
- `npm test` = ۱۶۳ تست سبز، `npm run lint` (`tsc --noEmit`) سبز، `npm run build` سبز.
- رفتار واقعی پس از استقرار Staging بررسی نشده است؛ هیچ deploy، Cron، `.env` یا Production در این تغییر دست نخورده است.

---

## [Unreleased] — جلوگیری از تداخل پاسخ‌های دیررس در نشست مدیریت — ۲۰۲۶-۱۲-۰۶

### تغییرات
- هماهنگ‌سازی درخواست‌های هم‌مبدأ API: درخواست‌های عادی از قفل اشتراکی Web Locks استفاده می‌کنند و ورود/خروج از قفل انحصاری تا پاسخ‌های قبلی API و CSRF قبل از تغییر کوکی نشست تمام شوند؛ در مرورگرهای فاقد این قابلیت صف محلی همان تب استفاده می‌شود.
- عبور ورود و خروج مدیر و تأیید OTP مشتری از مرز هماهنگ‌سازی نشست.
- خروج فوری پنل مدیریت از نمای محافظت‌شده هنگام شروع logout تا polling داشبورد درخواست تازه‌ای در زمان پایان نشست ایجاد نکند.
- تغییر Live-Origin E2E برای کلیک روی دکمهٔ واقعی خروج پنل مدیریت، باز نگه‌داشتن صفحهٔ قبلی و ورود فوری در صفحهٔ جدیدِ همان Browser Context؛ سپس بررسی پاسخ‌های دیررس و Set-Cookie بر اساس زمان شروع درخواست و دریافت پاسخ.

### تست‌ها
- تست‌های واحد برای انتظار پاسخ‌های درحال‌اجرا، صف‌کردن درخواست‌های جدید، درخواست‌های مجاز داخل transition، خطای شبکه و transitionهای هم‌زمان.
- تست API client برای اثبات اینکه logout تا پایان پاسخ‌های قبلی صبر می‌کند و درخواست‌های عادی تا پایان transition ورود منتظر می‌مانند.
- Backend quality run #47670275638 روی HEAD `4bda2f669013ceef7d5ab28a63deff5275c78960` موفق شد؛ Live-Origin validator run #47670275689 نیز syntax و response-order validation را با موفقیت گذراند.

### وضعیت پذیرش
- PR #206 با SHA ادغام `70a7fe2221be88c9b15acb2df6ae9afd46992f46` وارد Develop شده و Backend quality run #47671205410 روی HEAD فعلی موفق است.
- runtime فعلی Staging هنوز منبع `e344c5c1` را دارد و PR #206 را شامل نمی‌شود؛ پذیرش واقعی پس از بستهٔ جدید و ۲۰ چرخه در هر مرورگر انجام می‌شود.
- گیت‌های سورس و CI: موفق.
- پذیرش واقعی روی Staging: باز؛ نیازمند ادغام PR #206، ساخت بسته از SHA ادغام‌شده، تأیید Preflight و فعال‌سازی همان بسته توسط مالک، بررسی runtime identity و اجرای ۲۰ چرخه در هر مرورگر.
- هیچ تغییر Production، migration، پرداخت واقعی یا SMS واقعی در این اصلاح وجود ندارد.

---

## [Unreleased] — رفع ورود ادمین در پروفایل اصلی Firefox (auto-fill بی‌رویداد) — ۲۰۲۶-۱۲-۰۷

### ریشه
- مدیر رمز عبور Firefox فقط در پنجرهٔ عادی (و نه Private) لاگین ذخیره‌شده را auto-fill می‌کند و هنگام auto-fill رویدادهای `input`/`change` را که React به آن‌ها گوش می‌دهد ارسال نمی‌کند؛ در نتیجه فیلد «شماره همراه» پر بود اما state ری‌اکت خالی می‌ماند، فیلد رمز ادمین باز نمی‌شد و فرم مقدارهای خالی/قدیمی را می‌فرستاد. بررسی زندهٔ Staging نشان داد کوکی کهنه، `XSRF-TOKEN` خراب و `remember_web_*` خراب همه توسط لاراول ترمیم می‌شوند و علت نیستند.

### اصلاح
- `resolveLoginSubmission`/`preferLiveFieldValue` در `src/auth/adminLoginInput.ts`: مقدار واقعی فیلد بر state اولویت دارد.
- `AuthModal`: ارجاع به فیلدها و خواندن مقدار زنده در submit (دستی و auto-login)؛ باز کردن فیلد رمز ادمین بر اساس مقدار واقعی فیلد؛ `autoComplete="off"` روی رمز ادمین تا رمز ذخیره‌شدهٔ قدیمی تزریق نشود.
- `backend/routes/web.php`: پوستهٔ SPA با `Cache-Control: no-store, no-cache, must-revalidate` سرو می‌شود (پیش‌تر `response()->file()` هدر `public` می‌داد و پروفایل‌ها می‌توانستند بستهٔ قدیمی را اجرا کنند).
- `ops/ci/staging-live-origin-admin-auth-e2e.mjs`: چرخهٔ رگرسیون auto-fill که شناسه را فقط در DOM می‌گذارد و ورود کامل را انتظار دارد.

### تست
- `npm run lint` و ۱۵۲ تست فرانت (شامل ۵ تست جدید) سبز؛ `SpaShellCacheTest` بک‌اند سبز (۱۶ assertion)؛ syntax و تست‌های `admin-auth-response-order` سبز. تست‌های MySQL-only در CI با MySQL اجرا می‌شوند.

### انتشار
- هیچ deploy، migration، Cron یا تغییر Production در این تغییر انجام نشده است؛ پذیرش runtime پس از بستهٔ بعدی Staging و اجرای دستی Live-Origin E2E روی همان SHA انجام می‌شود. گزارش کامل: `docs/operations/FIREFOX_ADMIN_LOGIN_AUTOFILL_FIX_FA.md`.

---

## [Unreleased] — باشگاه مشتریان با کیوآر: جریان کامل (رفرال، نظرات، دستیار منو، خودکارسازی) — ۲۰۲۶-۱۲-۰۶

### افزوده شد
- طرح دادهٔ باشگاه مشتریان با کیوآر: تنظیمات، آفرها، کیوآر کدها، بازدیدها، ووچرهای شخصی، رفرال‌ها و درخواست‌های نظر؛ به‌همراه ستون توکن معرفی مشتری و ستون‌های رضایت پیامک بازاریابی و `club_vouchers.reminded_at` برای یادآوری یک‌بارهٔ انقضا.
- API عمومی: `GET /club/config`، `GET /club/qr/{token}`، `POST /club/enroll` (صدور idempotent ووچر خوش‌آمد)، `GET /club/me`، مسیرهای رضایت و تاریخ تولد، مسیرهای یک‌بارمصرف نظر و دستیار منوی قاعده‌محور.
- API ادمین: تنظیمات باشگاه با قفل خوش‌بینانه، آفرها، کیوآر کدها، ووچرها و ابطال، رفرال‌ها و تأیید/رد، بازخورد نظرات و شمارنده‌های داشبورد.
- ووچرهای شخصی باشگاه، کوپن خصوصی و یک‌بارمصرف (`CLUB-…`) هستند که از مسیر `CouponService` اعتبارسنجی می‌شوند؛ مصرف ووچر هنگام ساخت سفارش ثبت می‌شود.
- صلاحیت‌سنجی رفرال روی اولین سفارش موفق دوست (قابل تنظیم روی `completed` یا `paid` و حداقل مبلغ سبد) با یک پاداش برای هر طرف؛ فهرست ادمین، تأیید و رد دستی.
- درخواست نظر برای هر سفارش تکمیل‌شده زمان‌بندی می‌شود، با پیامک مبتنی بر رضایت ارسال می‌شود و صفحهٔ امتیاز عمومی دارد؛ لینک نظر گوگل برای همهٔ مشتریان در دسترس است (بدون Review Gating).
- دستورات زمان‌بندی‌شده: `club:birthday-offers`، `club:remind-expiring-vouchers`، `club:send-review-requests`، `club:expire-vouchers`؛ همه تا وقتی فلگ باشگاه خاموش است هیچ کاری نمی‌کنند.
- کلیدواژهٔ Opt-out در webhook پیامک (`لغو`، `11`، `stop`) رضایت بازاریابی را لغو می‌کند تا پیامک‌های بعدی باشگاه ارسال نشوند.
- SPA: صفحهٔ ورود کیوآر/معرفی `/c/{token}`، پنل ووچر و رفرال `/club`، صفحهٔ نظر `/r/{token}`، دستیار منوی شناور و تب کامل `club` در ادمین (داشبورد، دانلود PNG کیوآر، آفرها، ووچرها، رفرال‌ها، بازخورد، تنظیمات).

### ایمنی
- باشگاه به‌صورت پیش‌فرض خاموش است (`club_settings.is_enabled = false`) و تا خاموش باشد ثبت‌نام ۴۲۲ برمی‌گرداند؛ همهٔ مسیرها و دستورات افزودنی‌اند و مسیر پرداخت تغییر نکرده است.

### تست
- ۲۸ تست فیچر باشگاه پوشش می‌دهد: رفتار خاموش‌بودن پیش‌فرض، ورود با کیوآر، صدور یک‌بارهٔ ووچر خوش‌آمد، مالکیت ووچر هر مشتری، حداقل مبلغ، ساخت/پاداش/رد رفرال، دسترسی فقط ادمین، قفل خوش‌بینانه، رضایت و Opt-out، idempotency و ضد‌گیتینگ نظرات، فیلتر دستیار و همهٔ دستورات زمان‌بندی‌شده.

### انتشار
- PR #205 با squash در `develop` ادغام شد: `e344c5c1dd0bf668ac92e7794bcce298f3b00d5d`. CI روی SHA `6c2888cb` (run `47667430123`) سبز بود.
- بستهٔ Staging با workflow «Backend CI and cPanel release» (run `47668005154`) ساخته شد؛ SHA بستهٔ `deploy/staging` برابر `4ce8b7b1cd1efc6f842da7d0038a730494b43d82` است.
- این بسته هنوز روی `dev.otragh3.ir` اعمال نشده است؛ `release.json` همان بستهٔ قبلی (`4607ff5e`، run `47656001133`) را گزارش می‌کند. اعمال آن به تأیید Preflight مالک برای همین SHA وابسته است.
- Production دست‌نخورده و فریز است.

---

## 2026-12-06 — Mandatory CI, automated testing and agent QA policy

- Formalized a repository-wide quality policy: no feature, bug fix, refactor or configuration change may be merged into Develop or published to Staging without appropriate automated tests and green CI on the exact SHA.
- Added a dedicated policy/runbook covering test-first delivery, required tests by change type, PR and post-merge gates, Staging gates, agent responsibilities, safe diagnostics and the no-F12 rule.
- The Backend quality workflow is being changed to run on every Pull Request and every Push to `develop`, without path filters, so documentation and less-common paths cannot silently bypass CI.
- Added cross-agent instructions: all AI/IDE agents must read `AGENTS.md` and the quality policy, write/run tests themselves, inspect CI and use automated diagnostics before requesting owner action.
- Current Staging evidence: workflow #146 / run `47576082332` succeeded on Develop `1ff748a288e23055334a16c0139675a5665cfde2`; package SHA `d2df8b106554f206f086fefc98bc570c5abc8954`; owner reports basic mobile Admin/storefront flows passed with one unreproduced session anomaly. Gateway page opening passed; payment settlement was not tested. Desktop QA remains pending.
- Issue #39 must be completed by an authorized Owner/Admin to require the Backend quality check in branch protection/rulesets. Until then, workflow execution is broader but GitHub cannot guarantee merge blocking.
- Production remains FROZEN / NO TOUCH.

---

## 2026-12-05 — Final dependency parity checkpoint (PR #189 merged)

- PR #189 aligned `symfony/http-foundation` and `symfony/http-kernel` to 8.1.13; PR-head Backend quality Run #807 / `47564324728` and post-merge Develop Run #808 / `47564625493` both passed on exact SHAs.
- `source-map-js` is aligned at 1.3.0 through PR #187. Develop's prior 1.2.4 was already outside CVE-2026-93749's affected range (<1.2.2); the update was dependency parity, not vulnerability remediation.
- The package-by-package dependency audit retained Develop's newer Laravel/Guzzle/dotenv/Tailwind/Autoprefixer/Motion/Leaflet dependencies and did not copy Main's tsx/esbuild toolchain because Develop explicitly pins tsx for dev/test scripts.
- The current Staging package source is 8 commits behind Develop. No new package, preflight, approval, deployment or runtime QC has occurred. Production remains FROZEN / NO TOUCH.

---

## 2026-12-05 — Align Symfony patch versions to 8.1.13 (PR #189)

- Main had `symfony/http-foundation` and `symfony/http-kernel` at 8.1.13 while Develop was at 8.1.12. This PR updates only those two Composer lock entries; `composer.json`, lock content-hash and package requirements remain unchanged.
- The previous 8.1.12 baseline already includes the fix floor for the earlier Symfony advisories and passed Composer audit. This is patch-version parity/current-release maintenance, not remediation of a vulnerability in 8.1.12.
- PR #188 added the Admin tabs/cache/session QC matrix and refreshed the owner/cPanel handoff. Its exact-head CI #805 / `47563590095` and post-merge Develop CI #806 / `47563871279` both passed; no runtime configuration or Cron was changed.
- Exact-head CI must verify Composer install/audit, PHPStan, PHPUnit, migrations, frontend gates, MySQL/InnoDB idempotency and payment reservation concurrency, MySQL-backed Admin session persistence, and production frontend dependency audit before merge.
- Dependency comparison also confirmed Develop is newer than Main on Laravel, Guzzle, dotenv, Tailwind, Autoprefixer and Motion, and includes Leaflet dependencies absent from Main. Main's `tsx@4.22.4` was not copied because Develop explicitly pins `4.20.6` for its dev/test scripts; the two branches have different toolchain scripts. No whole lockfile copy.

---

## 2026-12-05 — Update source-map-js to 1.3.0 (PR #187 merged)

- Main and Develop had drifted: Main resolved `source-map-js@1.3.0`, while Develop resolved `1.2.4`. CVE-2026-93749 affects versions before 1.2.2 and is fixed in 1.2.2; Develop's 1.2.4 was already patched. This is a dependency-parity/current-release update, not a vulnerability claim.
- Updated only the transitive `node_modules/source-map-js` lock entry to `1.3.0`; existing parent ranges (`^1.2.1` and `^1.2.2`) accept the version. No package manifest or unrelated lock entry changed.
- PR #187 exact-head Backend quality Run #799 / `47562508539` passed. PR #187 was squash-merged at `89faa5b0cc8b28fde27f13fa03e4f7fc1618f227`; post-merge Develop Run #800 / `47562705006` also passed on that exact SHA.
- CI covered frontend lint/type-check/tests/build, backend quality, migrations, MySQL/InnoDB idempotency, payment reservation concurrency, MySQL-backed Admin session persistence, and production frontend dependency audit.
- This change is not included in the current Staging package; a fresh official package and exact-SHA preflight/approval are still required.
- Added the Staging QC matrix for Admin tab counts, normal reload/cache headers, 24-hour session and restart persistence; refreshed the release handoff, owner access guide and Cron inventory checkpoint. These are documentation-only updates; no server, Cron, DB, SMS or payment setting was changed.
- References: [Snyk package/version status](https://security.snyk.io/package/npm/source-map-js), [Tenable CVE-2026-93749 advisory](https://www.tenable.com/plugins/container-security/472987), [npm package](https://www.npmjs.com/package/source-map-js).

---

## 2026-12-05 — Admin session cookie roundtrip and configuration guard (Issue #178)

- Captured Staging Network evidence shows the browser's failing `GET /api/v1/me` request sent `otragh-session` but not `laravel-session`, while the server response issued `laravel-session`. The session-cookie name mismatch explains the 401 mechanism; the private Staging `.env` source of that effective name still requires owner-side confirmation.
- Added a test-first independent Admin login → `/api/v1/me` → protected Admin dashboard roundtrip using the exact session cookie returned by Login.
- Added a deployment guard requiring the canonical `SESSION_COOKIE=otragh-session`; `ValidateEnvironment` now validates the effective Laravel session-cookie name after config is cleared.
- Declared the canonical cookie in `backend/.env.example` and the cPanel deployment runbook. No schema/API contract/frontend behavior changed.
- CI red evidence on test-only PR #179 head `10bec96aac62105624198c243044ff5dc60fc418`: 351 tests passed, 1 new environment-validator regression test failed as expected (2,168 assertions). The Admin session-cookie roundtrip test passed.
- Implementation head `f30452ff17f15522c7cae943bf23f7be438d7e56` passed exact PR CI #774: 352 PHP tests / 2,169 assertions; frontend lint/tests/build; Pint, PHPStan, migration checks, Composer audit, secret scan, release-package smoke test, and both existing MySQL gates all passed.
- Added a MySQL-specific regression test that requires `SESSION_DRIVER=database`, verifies the persisted `sessions` row, then authenticates separate `/api/v1/me` and protected Admin dashboard requests, performs logout, and verifies the old session no longer authenticates. The workflow runs this test against MySQL/InnoDB as a dedicated gate. CI #780 exposed a test-harness issue: Laravel's resolved Auth guards persist across requests in the same test application. The test now explicitly forgets guards between each simulated independent request. Exact-head CI #781 on `eed4e838a7856868edaaca62a642f079646cf692` passed: 352 PHP tests / 2,172 assertions; PHPStan, Pint, migrations, frontend type-check/tests/build, secret scan, package smoke test, Composer audit, all three MySQL/InnoDB gates, and npm production audit passed. The dedicated MySQL session persistence test passed (12 assertions); production frontend audit reported 0 high and 0 critical vulnerabilities.
- Staging deployment and runtime verification have not occurred. Before the next Staging package can pass deploy validation, the owner must set `SESSION_COOKIE=otragh-session` in the private Staging shared `.env` (do not share the file or any secret values), then follow the normal release/preflight gate.
- Any sessions issued under the old cookie name will need a fresh login after the Staging configuration is standardized. Do not rotate `APP_KEY`. Production and `deploy/production` remain **FROZEN / NO TOUCH**.

---

## Latest authoritative checkpoint — 2026-12-04 (Staging runtime verified; four owner-reported defects persist)

This checkpoint supersedes earlier statements in this document that live Staging identity/health had not yet been verified.

- Owner supplied the live `https://dev.otragh3.ir/release.json` response: source `52530e744c7360a5ff82fb78b2c2497727dafe67`, ref `develop`, build run `47345985253`, built at `2026-12-04T13:41:09Z`.
- Owner supplied `/up` response: `Application up`.
- Owner supplied `/api/v1/meta`: API `1.0.0`, minimum frontend `0.0.0`, timezone `Asia/Tehran`, display money unit `toman`.
- These owner-supplied responses confirm Staging API health and backend source/build identity. The exact cPanel active `.otragh-release` marker and exact HTML/JS bundle actually served to the browser have not been independently inspected.
- Owner then retested the four previously reported defects on this Staging environment and confirms **all four still reproduce**: #158 custom/specific-date report filtering; #159 unavailable menu item disappears from Admin after setting unavailable; #160 unwanted vertical scrolling in opened Admin menu/section/tab windows; #109 customer-account storefront order creation fails.
- Therefore behavioral QC for #158/#159/#160/#109 is **FAIL / NOT ACCEPTED**. Do not close these issues, do not claim the fixes successful, and do not proceed to Production.
- Read-only artifact inspection of `deploy/staging` found the compiled AdminDashboard chunk includes the Persian labels `تاریخ مشخص`, `بازه دلخواه`, `اعمال فیلتر`, and the `h-12` layout marker; the main bundle includes the Admin catalog endpoint `/api/v1/admin/menu/items?per_page=100`. This proves these markers are present in the published Git artifact, not that the browser necessarily served/ran those exact files or that runtime behavior is correct.
- For #109, PR #167 added migration `2026_12_04_000001_seed_required_sales_channels.php` and a test using a claimed customer factory. Actual Staging migration-table status and the customer's exact failing request/validation response are not yet captured. Do not assume missing sales-channel rows are the only cause.
- Next work is root-cause diagnosis against the exact browser-served assets and real customer-account flow. Capture sanitized request path, HTTP status, response field names/messages, and whether failure occurs at quote creation or order creation. Never collect cookies, CSRF/session tokens, OTPs, credentials, phone numbers, names, addresses, or payment secrets.
- Develop CI #730 and Staging workflow #141 remain green; these are not behavioral acceptance.
- Documentation PR #169 has CI #731 passed on its prior head. This updated checkpoint will trigger a new CI run before merge.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Production action is authorized.

---

## Latest authoritative checkpoint — 2026-12-04 (Staging package #141 built; runtime verification pending)

This checkpoint supersedes older release-status statements below wherever they conflict.

- Develop source: `52530e744c7360a5ff82fb78b2c2497727dafe67`; exact Develop CI #730 / run `47339630108` passed.
- Official Staging workflow #141 / run `47345985253` passed on that source SHA. `deploy/staging` package commit SHA is `cd594d7e7d84e72822129ee27a222b1806202248`.
- Both package manifests identify source `52530e744c7360a5ff82fb78b2c2497727dafe67`, ref `develop`, build run `47345985253`. Do not confuse manifest `release_id` (source SHA) with the deploy-branch package SHA (`cd594d...`) used by the cPanel active release marker and exact-SHA DB preflight.
- Owner reports both read-only Staging preflight counts were zero and the private shared `.env` contains approval bound to package SHA `cd594d7e7d84e72822129ee27a222b1806202248`.
- Owner confirms Staging Poller Cron row 1 has been restored to the canonical combined poller/prune command at `* * * * *`. This is owner-reported; no independent cPanel inspection is claimed.
- Live active release marker, `/release.json`, `/up`, `/api/v1/meta`, and behavioral QC are still **NOT VERIFIED**. The connected browser could not retrieve those Staging endpoints. Do not call Staging deployed/accepted until exact runtime identity and health are checked.
- PRs #161/#164/#165/#167 and #163 are merged with passing CI; Issues #158/#159/#160/#109 and #162 remain open pending Staging runtime acceptance. Issue #31 (Snappfood) and #138 (/255 QR) also need Staging checks. Payment/POS/SMS/customer-account QC remains open under #26/#30/#31/#36/#37/#43/#56/#82/#83 and related issues.
- Issue #39 remains open for branch/ruleset governance; five canonical branches report `protected=false`, and Rulesets API read was unavailable (403). PR #32 remains **BLOCKED — DO NOT MERGE** pending Main-only commit reconciliation.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Staging CI/build/preflight result authorizes Production promotion. Production requires complete Staging PASS and a separate explicit owner approval for the exact Production SHA/action.

---

## Latest authoritative checkpoint — 2026-12-04 (owner Cron inventory recorded; docs PR follow-up)

This checkpoint supersedes older status statements below wherever they conflict.

- Develop HEAD: `b03ebcc17c4a9619518f1cee8cc2ffa2c0b22b19`. PR #167 is merged; exact post-merge Develop CI #725 / run `47334472810` completed **SUCCESS** on this SHA.
- PR #168 is the documentation continuity PR. Its previous head `4a1c1d7d9ec7550102dde5c23c4b3d8e6b10060c` passed CI #726 / run `47335049052`. This Cron inventory update is being added to PR #168 and will trigger a new CI run; do not treat the new head as verified until that run passes.
- **Canonical Cron inventory:** `docs/operations/CPANEL_CRON_INVENTORY.md`. This records all six owner-supplied cPanel Cron commands, their five-field schedules, Staging/Production separation, locks, logs and operational boundaries. Read it before asking the owner to repeat Cron details.
- Owner-supplied Staging poll/deploy Cron is row 1 only: `/bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-backend-deploy.log 2>&1; /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/prune-backend-releases.sh >> /home/ybvjnaiu/logs/otragh-backend-prune.log 2>&1`, schedule `* * * * *`. Staging Scheduler and Queue are separate Cron rows and must not be stopped or edited as part of release control.
- Production has three separate Cron rows using `/home/ybvjnaiu/repositories/otragh-production` and the private config path `/home/ybvjnaiu/.config/otragh/production-deploy.env`. They are **FROZEN / NO TOUCH** for all Staging work.
- No Cron was changed by this inventory capture. The owner-supplied five-field expressions are authoritative as of 2026-12-04; re-check only if a configuration change is suspected.
- Live Staging remains historical package SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Build Run #140. No new package, preflight, exact-SHA approval, deployment, live DB operation, payment/SMS test or runtime retest has occurred.
- Issue #109 and #158/#159/#160 remain open pending Staging runtime QC. Issue #162 remains open pending Laravel v13.45.0 Staging verification. Issue #33 remains the release gate; PR #32 remains BLOCKED — DO NOT MERGE. Production and `deploy/production` remain FROZEN / NO TOUCH.

---

---

## Latest verified checkpoint — 2026-12-04 (PR #167 CI #722 PASS)

This checkpoint supersedes older PR #167 / Issue #109 status statements below wherever they conflict.

- PR #167 remains **OPEN / DRAFT / NOT MERGED**, targeting `develop` at baseline `5332fa6959fc83d982041f03144bdd7dec540014`. Current reviewed head before this documentation refresh: `b5cf6d8e539f1511cababc7b945da7eff0f5d69b`.
- Exact PR-head Backend quality workflow Run #722 (`47332568066`) completed **SUCCESS** on `b5cf6d8e539f1511cababc7b945da7eff0f5d69b` (workflow `.github/workflows/backend-quality.yml`). The single job completed every step successfully: secret scan; PHP/Node setup; backend/frontend dependency installation; frontend type-check, unit tests and production build; backend quality gates; MySQL/InnoDB idempotency/replay; MySQL/InnoDB payment reservation concurrency; and production frontend dependency audit.
- PR #167 implementation adds migration `2026_12_04_000001_seed_required_sales_channels.php` with idempotent insert-ignore reference rows for `storefront` and `pos`; it preserves existing channel names and active/inactive states. Rollback intentionally retains these system reference rows because existing orders may reference them.
- Dedicated regression tests cover both required channel rows, customer storefront order creation with `online`, `pos`, and `cash`, and migration idempotency/preservation of an existing customized inactive channel. CI PASS is code/test evidence, not Staging runtime acceptance.
- GitHub PR review and inline-comment collections were empty at this checkpoint. The PR still requires final human/code review and explicit transition out of Draft before any merge.
- Four owner-reported Staging defects remain #158, #159, #160 and #109. PRs #161/#164/#165 are merged and CI-green; all four Issues remain open until verified on a new exact-SHA Staging package. Issue #43 is the separate online-payment lifecycle (start/status/retry/ownership/idempotency), related but distinct from #109.
- Laravel v13.45.0 is integrated through PR #163; Issue #162 remains open pending Staging package/runtime verification.
- Live Staging remains historical `deploy/staging` package SHA `0c18ff550776fd5c8476d0eb74c71f86e223773b`, source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Build Run #140. No new package, preflight, exact-SHA owner approval, deployment, live DB operation, Cron/cPanel change, real payment/SMS, or runtime retest has occurred.
- Before any Staging release, obtain a fresh owner screenshot identifying the exact Staging backend poll/deploy Cron command and original schedule. Do not edit unidentified Cron jobs or dispatch the manual release workflow before the documented release gates. Issue #33 remains the release gate.
- PR #32 remains **BLOCKED — DO NOT MERGE** pending reconciliation of Main-only commits. Production and `deploy/production` remain **FROZEN / NO TOUCH**.

---

## 2026-12-04 — Issue #109 storefront order bootstrap regression

- Test-first PR #167 isolated the missing system channel condition: CI #720 completed with 347 passing tests and one failing dedicated clean-database regression because `sales_channels` had no `storefront` row after migrations.
- Added migration-managed, idempotent insert-ignore reference rows for `storefront` and `pos`. Existing channel records, custom names and active/inactive states are not overwritten. Rollback intentionally leaves these reference rows in place to avoid deleting rows that may be referenced by existing orders.
- Expanded dedicated tests cover customer storefront order creation with `online`, `pos`, and `cash`, and rerunning the migration while preserving an existing customized inactive row.
- PR #167 current head `8345d33fc45b0f601d7beeaff8ef8130f520af4d`; CI #721 is in progress. Do not mark as verified until full CI passes.
- Primary Staging bug is Issue #109. Issue #43 is the related but separate online-checkout payment lifecycle.
- No live database, Staging deployment, cPanel/Cron, payment/SMS or Production action.

---

## 2026-12-04 — Laravel dependency security blocker resolved; Develop CI #716 PASS

- Mandatory Composer audit had blocked CI while the lockfile pinned Laravel v13.43.0, affected by GHSA-c25c-x5r7-2v5m / CVE-2026-142610.
- Dedicated security PR #163 updated `backend/composer.lock` to Laravel v13.45.0 and merged at `760ecfc39d9c71fac2ff55af33dad5bbcd4d699f`; root `backend/composer.json` constraint remains unchanged and Composer audit was not bypassed.
- Exact security PR-head CI Run #708 passed; current Develop post-merge Run #716 (`47315279301`) passed on `36b7410fcd4574a56b777c3fe7c934c1d56393a4`, including backend dependency installation, backend quality/Composer audit, frontend type-check, 113 unit tests, production build, MySQL/InnoDB gates and frontend dependency audit.
- This is CI/code verification only. No Staging release, migration, DB mutation, Cron/cPanel, payment/SMS or Production operation occurred. Security Issue #162 remains open pending Staging verification.

---

## 2026-12-04 — Issue #160: constrain Admin open-tab strip height

- Set a stable 48px tab-strip height and explicitly hide vertical overflow on the strip and tablist.
- Preserve horizontal auto-scroll, flex shrinking, drag/reorder, close actions and tab focus behavior.
- Added a frontend layout-contract regression test for stable height, hidden vertical overflow and retained horizontal scrolling.
- No backend/API, DB, migration, payment/SMS, Cron/cPanel or Production change. CI and Staging visual retest pending.

---

## 2026-12-04 — Issue #159: keep unavailable items in Admin catalog

- Admin now loads the complete non-archived menu catalog from the authenticated Admin API, including unavailable items, separately from the public storefront catalog.
- PublicView continues to receive only the public available-item snapshot; POS continues to use the Admin catalog but the existing available/sellable guard prevents unavailable items from being added to new POS orders.
- Admin catalog loading follows pagination (100 items per page) and preserves unavailable status so the same item can be re-enabled.
- Added backend regression coverage for unavailable item persistence in Admin, exclusion from storefront, re-enable behavior, and no archive mutation; added frontend API pagination/status coverage.
- No deletion, schema change, migration, DB mutation, payment/SMS, Cron, cPanel or Production change. CI and Staging retest pending.

---

## 2026-12-04 — Issue #158: dashboard date filter scope and apply behavior

- Owner-reported Staging defect: a selected date appeared to include orders through the current day; active pending/confirmed rows and pending counts were not consistently scoped to the selected date window.
- Frontend dashboard now separates draft date inputs from applied date values. Single-day and custom filters require explicit «اعمال فیلتر»; Today/Yesterday shortcuts apply their exact day immediately.
- Dashboard pending counts and visible order rows now use the same committed date window. Active kitchen orders outside the selected date/range are no longer merged into the result.
- Added regression coverage for exact Solar-day matching, inclusive custom-range boundaries and exclusion of out-of-range active orders.
- No backend schema/API, DB, migration, Cron, cPanel, payment/SMS or Production change. CI and Staging retest remain pending.


---

## 2026-12-04 — Security: Laravel framework lockfile patched to v13.45.0

- Composer audit on PR #161 found high-severity CVE-2026-142610 / GHSA-c25c-x5r7-2v5m against the locked laravel/framework v13.43.0.
- Updated only the locked Laravel framework package metadata to v13.45.0 (tag commit d511e1f6376ba37d2de4bd30cefc4acbd1b800ea); production require/replace constraints are unchanged and the root composer.json/content hash are unchanged.
- v13.45.0 is also the patched release for the distinct-rule DoS advisory GHSA-jrc9-gpx2-4p3r.
- Composer install, Composer audit, backend tests and full CI must pass before merge. No application behavior, schema, DB, migration, Cron, cPanel, payment/SMS or Production change.


---

## 2026-12-03 — PR #156 merged; exact Develop CI #703 passed

- PR #156 merged into `develop` at `d10cd4b9c0d0d12d3223d58bbbd2fec060d9e3bc`. Its exact PR-head CI Run #702 (`47150976919`) and exact post-merge Develop CI Run #703 (`47151614182`) both completed SUCCESS.
- The merged documentation reconciles the owner-confirmed active Staging topology: one Backend cPanel repository/poller deploys one integrated Laravel + compiled SPA package; the standalone Frontend cPanel deployment guide is historical/inactive for this host. All five canonical branches remain tracked.
- Updated the Staging release handoff, owner access guide, QC issue matrix and QC runbook with the exact current baseline, divergence, historical package provenance and owner Cron gate.
- No application code, Cron, private environment, database, package, Staging deployment, migration, real SMS/payment or Production action was performed.
- Staging remains blocked pending a fresh owner screenshot identifying the exact Backend poll/deploy Cron command and original schedule. Production remains FROZEN / NO TOUCH and requires separate explicit owner approval.

---

## 2026-12-03 — Staging release topology reconciled; CI #699 passed

- PR #155 documentation sync merged to Develop at `96bfce6663bcd67985161b5f88b31792b1ff9e59`; exact post-merge Backend quality gates Run #699 (`47147223321`) passed all frontend/backend, MySQL/InnoDB and production dependency-audit steps.
- Resolved the runbook conflict using the owner-confirmed cPanel inventory: one Backend repository/poller deploys one integrated package containing both Laravel and the compiled SPA. No separate Frontend cPanel repository/Cron is confirmed for the current host.
- `deploy/frontend` remains tracked as a canonical artifact branch, but its standalone Frontend deployment runbook is marked historical/inactive for this host. No Frontend workflow dispatch or cPanel change was performed.
- Updated the normative Delivery Law, Backend/Frontend cPanel runbooks and Staging release/owner handoff snapshots. This is documentation-only; no application code, Cron, private environment, database, package or deployment was changed.
- Staging release remains blocked pending fresh owner-visible identification of the exact Backend poll/deploy Cron command and original schedule. Production remains FROZEN / NO TOUCH and requires separate explicit owner approval.

---

## 2026-12-03 — PR #154 post-merge CI and Staging handoff

- PR #154 merged at `0dd7f1dbdc45ab216c893436a5e7bb3dbf605ef1`.
- Exact post-merge Backend quality gates Run #47109711963 (run 697) completed SUCCESS on that SHA; frontend, backend, both MySQL/InnoDB gates and production dependency audit all passed.
- CI success is not Staging package/deployment/runtime/QC approval. No cPanel Cron, release dispatch, package publication, preflight, deployment, payment/SMS, or Production action occurred.
- Next owner action: inspect and record only the exact Staging backend Poller command `poll-and-deploy-backend.sh` and its original schedule; do not change any Cron until positively identified. Scheduler, Queue and Production Cron remain untouched.

---

## 2026-12-03 — Staging readiness continuity

- Merged documentation continuity PR #153 at `251d6d085350f9456ed753dbf1b05ae34d56f492`.
- Exact post-merge Backend quality gates Run #47105696281 (run 695) passed on the merge SHA, including frontend type-check/tests/build, backend quality, both MySQL/InnoDB gates, and production dependency audit.
- CI success is not Staging package/deployment/runtime/QC approval. No Poller, package, DB, deployment, payment/SMS, or Production action was performed.
- Next gate: owner-controlled inspection and temporary control of only the Staging backend deployment Poller before manual release workflow dispatch.

---

## 2026-12-03 — PR #152 post-merge CI verification
- PR #152 documentation-only changes merged as `923f5148abfe43f96f019102aac88442847bc395`.
- Exact post-merge Push CI Run #47102912630 completed SUCCESS on that SHA; frontend, backend, MySQL/InnoDB and dependency-audit gates all passed.
- CI success does not imply Staging package publication, deployment, runtime QC, or Production authorization.
- Next gate remains owner-controlled Staging backend poll/deploy Cron review/control before manual release workflow dispatch. Scheduler, Queue and Production Cron must remain untouched.
- No release dispatch, package publication, preflight, approval, deployment, migration, Runtime QC, real payment/SMS or Production operation occurred.

## 2026-12-03 — Staging readiness refresh

- Exact current Develop HEAD `2dc1dccb3a03f28abcf0ebeb1e9f85601a3bff9f`; post-merge Push CI Run #47100612176 SUCCESS on that SHA.
- PR #151 documentation refresh merged; exact PR-head CI #47100178203 SUCCESS.
- Five canonical branches and all HEADs rechecked; all report protection=false.
- Develop/Main diverged 603/12; Develop/Staging 728/114; Develop/Production 728/103.
- Current Staging manifest remains historical source/release `39b326690feca1e9cc8b03f81d476cf6f2890d34`, Run #46676382191.
- Official backend release workflow is manual from Develop and publishes an artifact commit to deploy/staging. cPanel Staging poll/deploy Cron can deploy it automatically.
- Mandatory release order: control only Staging backend poll/deploy Cron; dispatch official workflow; record exact package SHA/manifest; run both read-only Staging SQL checks (both zero); bind owner approval to exact package SHA; restore Cron; verify runtime identity/health; run QC.
- No new Staging package, preflight, approval, deployment, migration, runtime QC, real payment/SMS or Production operation occurred.
- 97 branch refs (five canonical + 92 non-canonical); no non-canonical branch deleted. Only open PR #32 remains blocked. 32 open issues including deferred #6; 31 in active scope.
- Production remains FROZEN / NO TOUCH.

## [Unreleased] - تازه‌سازی مرجع Release Staging و تداوم — 2026-12-03

### Current verified state
- پنج شاخه Canonical: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`; HEADها و وضعیت حفاظت در Snapshot جاری گزارش وضعیت ثبت شده‌اند.
- Develop candidate `4099ccaa205e41dd4b79883435d209e2096cfb97`؛ Push CI Run #47095263239 روی همین SHA دقیقاً SUCCESS.
- Develop/Main diverged: 602 ahead / 12 behind؛ PR #32 همچنان BLOCKED — DO NOT MERGE.
- Develop/Staging diverged: 727 ahead / 114 behind؛ Develop/Production diverged: 727 ahead / 103 behind.
- Staging manifest فعلی هنوز source/release `39b326690feca1e9cc8b03f81d476cf6f2890d34` و Run #46676382191 را ثبت می‌کند؛ candidate جدید هنوز package/deploy نشده است.
- Workflow رسمی Backend فقط workflow_dispatch از develop را می‌پذیرد و artifact را به deploy/staging منتشر می‌کند. Poller سی‌پنل می‌تواند پس از انتشار آن را دریافت و deploy کند.
- تمام پنج شاخه Canonical در GitHub با protected=false گزارش شدند؛ Issue #39 نیازمند Owner/Admin است.
- هیچ Staging dispatch، package جدید، Poller action، preflight، deployment، migration، runtime QC، پرداخت/SMS واقعی یا Production operation انجام نشده است.
- Issue #6 Deferred است؛ 30 Issue دیگر در Scope جاری باقی است. 91 شاخه غیرCanonical نیازمند ممیزی/پاک‌سازی هستند؛ هیچ شاخه‌ای در این مرحله حذف نشده است.

### Next gates
1. کنترل Poller cPanel و حفظ روش بازگردانی.
2. اجرای Workflow رسمی روی develop و ثبت exact source/package SHA و manifest.
3. دو Query فقط‌خواندنی preflight با نتیجه صفر.
4. تأیید مالک برای package SHA دقیق در تنظیم خصوصی Staging.
5. فعال‌سازی Poller، تأیید runtime identity و اجرای QC ماتریس Issue #33.
6. Production تا تصمیم و مجوز جداگانه FROZEN / NO TOUCH باقی می‌ماند.

---

## [Unreleased] - ممیزی تداوم، Branchها و Release Gate — 2026-12-03

### Current verified state
- PR #139 merged at `63b332c7951352935e8dabce42a968812a022fc0`; exact final-head CI Run #47031543591 passed.
- PR #140 remains open and non-mergeable (`dirty`); its CI Run #47032844222 passed on its own head, but its branch has diverged from current Develop. Do not merge it directly.
- Current Develop HEAD: `a370bb1fa38a078367f86fb5c0ceee969ed9128c`; Main HEAD: `694403f866bbee0032293e263c086481c1d423c3`.
- Develop/Main compare: 594 ahead / 11 behind. Develop/Staging: 719 ahead / 114 behind. Develop/Production: 719 ahead / 103 behind. No direct branch merge is authorized.
- Staging deploy branch remains `f5229d19c58882a444b51ea32b587bbda7f8af09`, with recorded source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; PR #139 is not in that package.
- No new Staging workflow dispatch, package, preflight, deployment or Runtime QC was performed in this refresh.
- The official workflow publishes to `deploy/staging`; the cPanel poller may automatically attempt deployment. Before dispatch, verify poller timing and owner-controlled preflight readiness. The deploy script validates the exact package SHA approval before running migrations.
- Branch protection was reported disabled for develop, main, deploy/staging and deploy/production in the current GitHub branch reads; track remediation with owner/admin in Issue #39.
- Production remains FROZEN / NO TOUCH.

### Documentation / continuity policy
- PR #141 (docs-only, head را در لحظه از GitHub بخوان؛ SHA خودارجاعی در Changelog ثبت نمی‌شود) opened from `docs/continuity-release-audit-2026-12-03` to `develop`; it updates 8 documentation files and codifies the conversation-independent handoff rules. No backend-quality workflow run was created because the current workflow path filter excludes these documentation-only paths; no CI PASS is claimed.
- Every completed task, code change, TODO or prompt change must update affected repository documentation and the handoff/report trail before the task is considered complete.
- Project continuity must not depend on a particular ChatGPT conversation. GitHub and repository documentation are the durable source of truth.
- CI success, Merge, package publication, Staging deployment, Runtime verification and behavioral QC are distinct gates.

---

## [Unreleased] - اصلاح طبقه‌بندی پرداخت سفارش Snappfood — 2026-12-03

### Changed
- قرارداد مورد تأیید مالک برای POS Snappfood: نشانگر منبع Snappfood، روش پرداخت `online`، Provider برابر `Snappfood` و ثبت Paid در زمان ثبت سفارش؛ پرداخت دوره‌ای پلتفرم به پذیرنده، رویداد پرداخت دوم فاکتور نیست.
- منطق ویرایش سفارش از تغییر منبع Snappfood پس از ایجاد سفارش جلوگیری می‌کند؛ طبقه‌بندی legacy Snappfood `card_to_card` نیز بدون backfill و بدون reconciliation دستی حفظ می‌شود.
- مسیرهای Cash، Card Reader، Zibal server-side Verify و Public Card-to-Card `pending_review` باید مستقل و بدون regression باقی بمانند.

### Documentation
- گزارش وضعیت توسعه، Roadmap، مدل عملیاتی، AI Context، README و WIKI به‌روز شدند.
- قراردادهای Backend/OpenAPI، راهنمای Admin Orders، ADR-013 و ADR-019، QC checklist/runbook، ماتریس Issueها و Release Handoff با تصمیم جدید Snappfood هم‌راستا شدند.

### Verification / Release
- PR #139 در Branch `fix/snappfood-online-provider-payment` باز و Merge نشده است.
- SHA اصلاح اصلی منطق پرداخت: `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8`؛ SHA اصلاح fixture تست پیامک: `f778e28d5a585d48ee4ef3239bf398f57eddcd20`.
- CI روی SHA `813394d...` در PHPStan به علت شرط منطقی زائد شکست خورد؛ شرط در SHA `f2c48bb...` حذف شد. اجرای کامل روی HEAD بعدی `aaded9aa...`: Type-check، 110 تست فرانت‌اند، Build، Pint و PHPStan موفق شدند؛ 345 تست Backend موفق و یک تست قدیمی InvoiceSmsTest به‌علت fixture Snappfood با `card_to_card` شکست خورد. Fixture در `f778e28...` به `online` اصلاح شد؛ اجرای نهایی روی SHA `52c4bd...` با Run #47030871993 PASS شد؛ جزئیات کامل در گزارش وضعیت توسعه ثبت شده است.
- اجرای نهایی روی SHA `52c4bd621755d61de7c637cfc59cf441d4430b8b` با Run #47030871993 کاملاً PASS شد: 110 تست Frontend؛ 346 تست Backend / 2122 assertions؛ Pint، PHPStan، Type-check، Build و دو گیت MySQL/InnoDB (4 تست / 22 assertion برای idempotency و 1 تست / 9 assertion برای concurrency). CI سبز به معنی Merge یا Staging Runtime PASS نیست.
- Package فعلی Staging شامل اصلاح نیست. هیچ Staging deployment، پرداخت واقعی یا عملیات Production انجام نشده است. Production همچنان FROZEN / NO TOUCH.
---

## [Unreleased] - فعال‌سازی رابط پرداخت Staging برای Sandbox QC — 2026-12-02

### Changed
- در Backend Staging build، پرچم‌های VITE_PAYMENT_LINKS، VITE_ONLINE_PAYMENT و VITE_CARD_TO_CARD صراحتاً true هستند تا QC مالک روی Zibal Sandbox و مسیرهای پرداخت انجام شود.
- Workflow مستقل تاریخی Frontend تغییر نکرده و خارج از مسیر تأییدشده Staging است.
- انتشار همچنان فقط با workflow_dispatch از شاخه develop انجام می‌شود؛ هیچ انتشار خودکاری از Push به main مجاز نیست.

### Safety
- این پرچم‌ها فقط در build مربوط به Staging فعال‌اند؛ هیچ مجوزی برای پرداخت واقعی، تغییر Production، یا تغییر Secrets/Providerهای خصوصی ایجاد نمی‌کنند.
- سرویس SMS فعال Staging حفظ می‌شود؛ QC پیامک فقط تراکنشی و operator-initiated به شماره‌های تست تحت کنترل مالک است. هیچ کمپین/Bulk SMS مجاز نیست.
- PR #129 ادغام شده، اما workflow dispatch یا deployment انجام نداده است. Issue #33 و Preflight/تأیید دقیق SHA همچنان الزامی‌اند.

---

## [Unreleased] - محدودسازی تلاش ورود ادمین — 2026-12-01

### Security
- محدودسازی ورود ادمین در Backend: 10 درخواست در دقیقه برای هر IP، 5 تلاش ناموفق برای هر شناسه+IP در 15 دقیقه، و 10 تلاش ناموفق برای هر شناسه در 60 دقیقه حتی با تغییر IP.
- کلیدهای شناسه و IP قبل از ذخیره در Cache به‌صورت SHA-256 هش می‌شوند؛ پاسخ محدودیت برای شناسه موجود و ناموجود یکسان است.
- پاسخ محدودیت با HTTP 429 و `Retry-After` استاندارد شد؛ اعتبارنامه نامعتبر همچنان 422 است. ورود موفق شمارنده‌های شناسه را پاک می‌کند.
- محدودیت‌ها قابل تنظیم از طریق متغیرهای `ADMIN_LOGIN_*` هستند و برای اشتراک بین workerها به `CACHE_STORE=database` نیاز دارند.
- Frontend از قبل 429/423 را از خطای اعتبارنامه متمایز و تلاش خودکار را متوقف می‌کند؛ آستانه 3 تلاش فرانت‌اند تغییر نکرد.
- تغییرات مربوط به `ADMIN_TRIGGERS` در این Issue انجام نشده و follow-up جداگانه باقی می‌ماند.

### Tests / Verification
- Feature tests برای account+IP limit، جلوگیری از دور زدن با تغییر IP، IP throttle، پاک‌سازی شمارنده پس از ورود موفق، و عدم افشای وجود حساب اضافه شدند.
- بدون migration یا تغییر تنظیمات خصوصی Staging/Production.

---
## [Unreleased] - اتمیک‌سازی سفارش آنلاین و جداسازی شروع پرداخت — 2026-12-01

### Changed
- ایجاد سفارش مشتری برای تمام روش‌های پرداخت از مسیر Idempotency اتمیک استفاده می‌کند؛ Order و پاسخ Idempotency در یک تراکنش Commit می‌شوند.
- مصرف Quote و پاک‌سازی Catalog Cache به بعد از Commit منتقل شد؛ قفل توزیع‌شده مبتنی بر Hash توکن Quote از استفاده هم‌زمان/دوباره با کلید متفاوت جلوگیری می‌کند.
- ایجاد سفارش دیگر Payment یا درخواست Provider نمی‌سازد. شروع پرداخت فقط از endpoint مستقل `POST /api/v1/orders/{orderId}/payments` انجام می‌شود؛ Frontend از قبل این endpoint را پس از ایجاد سفارش فراخوانی می‌کرد.
- Idempotency شروع پرداخت مستقل از کلید سفارش است و PaymentService همچنان رزرو فعال Payment را برای جلوگیری از درخواست‌های Provider تکراری اعمال می‌کند.
- مستند مرجع PAYMENT_SYSTEM.md مرز Order Creation و Payment Initiation را صریح می‌کند.

### Tests / Verification
- تست Feature: ایجاد سفارش آنلاین بدون Payment/Provider call، Replay همان سفارش با همان Idempotency-Key، شروع پرداخت جداگانه، و جلوگیری از استفاده مجدد Quote با کلید متفاوت.
- تست‌های MySQL/InnoDB موجود برای رزرو اتمیک Idempotency و replay/concurrency همچنان بخشی از CI هستند.
- هیچ migration، SMS واقعی، پرداخت واقعی یا انتشار Staging/Production در این تغییر انجام نشده است.

---
## [Unreleased] - نشست پایدار و محدود به ۱۴ روز برای مدیریت — 2026-12-01

### Changed
- ورود ادمین با Remember فعال اکنون پنجرهٔ ۱۴روزه دارد و کوکی Remember در هر درخواست احرازشدهٔ ادمین به‌صورت لغزان تمدید می‌شود؛ نشست مشتری و سیاست Remember مشتری تغییر نمی‌کند.
- اعتبارسنجی Staging/Production استفاده از Session Driver دیتابیس، تطابق دقیق SESSION_DOMAIN با میزبان APP_URL و حضور همان میزبان در SANCTUM_STATEFUL_DOMAINS را الزامی می‌کند.
- مستندات cPanel و توضیحات env نمونه، جداسازی کوکی Staging و Production و پرچم‌های Secure / HttpOnly / SameSite را روشن می‌کنند.

### Tests / Verification
- تست‌های Feature برای عمر ۱۴روزهٔ کوکی، تمدید روی درخواست ادمین و عدم تمدید نشست مشتری اضافه شدند.
- تست‌های EnvironmentValidator برای Session Driver دیتابیس، دامنهٔ دقیق کوکی و دامنهٔ Stateful مطابق APP_URL اضافه شدند.
- این تغییر فقط کد و مستندات است؛ مقدار واقعی env در Staging/Production، رفتار مرورگر و ماندگاری پس از Restart/Deploy همچنان باید در QC مالک‌محور تأیید شود. هیچ انتشار یا تغییر Production انجام نشده است.

---
## [Unreleased] - تفکیک خطای احراز هویت از عدم مجوز در پنل مدیریت — 2026-12-01

### Fixed
- پاسخ HTTP 401 در درخواست‌های پنل مدیریت به‌عنوان نشست نامعتبر مدیریت می‌شود؛ پاسخ 403 اکنون به‌عنوان عدم مجوز نمایش داده می‌شود و به‌تنهایی باعث خروج ادمین نمی‌شود.
- خطاهای 419 پس از تلاش مجدد CSRF، محدودیت نرخ 429، خطاهای 5xx و خطاهای شبکه در مسیر Retry/Backoff باقی می‌مانند و به‌اشتباه نشست را منقضی اعلام نمی‌کنند.

### Tests / Verification
- تست رگرسیون برای تفکیک 401، 403 و خطاهای موقت اضافه شد؛ اجرای قرمز اولیه فقط assertion مربوط به 403 را شکست داد و 109 تست دیگر موفق بودند.
- آزمون نهایی کد پیش از این به‌روزرسانی مستندات، Type-check، Unit Tests، Production Build، Backend Quality Gates و هر دو MySQL/InnoDB Gate را PASS کرد؛ اجرای CI پس از تغییر مستندات در PR ثبت می‌شود.
- ریشه دقیق اختلال گزارش‌شده در Staging هنوز با شواهد HTTP تأیید نشده است؛ QC رفتاری Staging و بررسی تنظیمات خصوصی نشست انجام نشده‌اند. هیچ انتشار یا تغییر Production انجام نشده است.

---

## [Unreleased] - معماری سلسله‌مراتبی دسترسی Routeها — 2026-12-01

### Changed
- سیاست دسترسی از ثبت مسیرهای دقیق جدا شد: تمام مسیرهای ثبت‌شده زیر `/admin/**` نقش Admin و زیر `/account/**` نقش مشتری را از والد به ارث می‌برند؛ مسیرهای قدیمی مشتری نیز تا زمان مهاجرت محافظت‌شده باقی می‌مانند.
- تطبیق مسیرها مرز Segment را رعایت می‌کند؛ مسیرهایی مانند `/administer` و `/accounting` به‌اشتباه محافظت‌شده محسوب نمی‌شوند.
- Routeهای ثبت‌نشده همچنان 404 هستند و از هدایت مهمان به Login یا نمایش 403 برای مسیر ناشناخته جلوگیری می‌شود.
- مقصد بازگشت پس از ورود از همان Access Policy استفاده می‌کند، اما فقط برای Routeهای ثبت‌شده پذیرفته می‌شود؛ مسیر تو‌در‌توی ثبت‌نشده همچنان 404 است و به‌عنوان مقصد ورود پذیرفته نمی‌شود.
- سند معماری `docs/architecture/ROUTING_AND_ACCESS_CONTROL.md` اضافه شد.

### Tests / Verification
- تست‌های رگرسیون برای ارث‌بری نقش در مسیرهای تو‌در‌تو، مرز Segment، مسیرهای Legacy، رد مقصد بازگشت ثبت‌نشده و حفظ 404 اضافه شدند.
- CI شامل Type-check، تست‌های Frontend، Build، گیت‌های Backend و آزمون‌های MySQL/InnoDB است؛ QC رفتاری پس از انتشار تأییدشده Staging انجام می‌شود. این تغییرات هنوز روی Staging یا Production منتشر نشده‌اند.

---

## [Unreleased] - اصلاح قرارداد Checkout و نمایش خطاهای اعتبارسنجی — 2026-12-01

### Fixed
- Payload ثبت سفارش اکنون از `accepted_terms_version` متصل به Quote معتبر سرور استفاده می‌کند و به نسخه سندی که جداگانه بارگذاری شده وابسته نیست.
- خطاهای اعتبارسنجی ساختاریافته سرور با برچسب فارسی فیلدها در Checkout نمایش داده می‌شوند؛ پیام عمومی برای خطاهای بدون جزئیات حفظ شده است.

### Tests / Verification
- ابتدا تست‌های رگرسیون برای نسخه شرایط متصل به Quote و نمایش جزئیات خطا اضافه شدند؛ سپس پیاده‌سازی انجام شد.
- CI نهایی روی شاخه به‌روزشده هنوز در انتظار اجرا است. علت دقیق خطای 422 گزارش‌شده در Staging بدون درخواست/پاسخ Sanitized اثبات نشده است.
- هیچ Staging/Production deployment، تغییر DB/env/Cron، پیامک یا پرداخت واقعی انجام نشده است.

---

## [Unreleased] - تکمیل پوشش تمام مسیرهای محافظت‌شده مشتری و مدیریت — 2026-12-01

### Fixed
- گسترش محافظت و بازگشت امن پس از ورود به تمام مسیرهای فعلی حساب مشتری: `/account`، `/profile`، `/orders`، `/my-orders`، `/club`، `/loyalty`، `/addresses`، `/payment/result` و `/payment/callback`.
- افزودن طبقه‌بندی مرکزی نقش موردنیاز برای مسیرها و نمایش 403 هنگام ورود نقش اشتباه به بخش محافظت‌شده؛ مسیرهای عمومی ورود، خانه و پرداخت لینک عمومی باقی می‌مانند.
- تست‌های رگرسیون برای همه مسیرهای مشتری، حفظ مقصد و query امن callback پرداخت و جداسازی مسیرهای عمومی.

### Verification
- CI کامل [Run #46689737100](https://github.com/telar-lab/otragh/actions/runs/46689737100) روی کد این تغییرات PASS شد: Type-check، Unit Tests، Production Build، Backend Quality Gates و هر دو آزمون MySQL/InnoDB همگی موفق بودند.
- این تغییرات هنوز روی Staging یا Production منتشر نشده‌اند؛ هیچ پیامک یا پرداخت واقعی اجرا نشده است.

---

## [Unreleased] - اصلاح مسیرهای محافظت‌شده و بازگشت پس از ورود — 2026-12-01

### Fixed
- افزودن مقصد بازگشت اعتبارسنجی‌شده برای لینک‌های مستقیم پنل مدیریت و سفارش‌های مشتری؛ پس از ورود فقط مسیر مجاز متناسب با نقش کاربر بازیابی می‌شود.
- حذف پارامترهای حساس احراز هویت از URL بازگشت و رد کردن مقصدهای خارجی، protocol-relative، مسیرهای ناشناخته و حلقهٔ ورود.
- هدایت مهمان از مسیر `/orders` و مسیرهای معتبر `/admin/*` به ورود همراه با حفظ مقصد؛ مسیرهای ناشناخته و تب‌های نامعتبر اکنون صفحهٔ 404 مشخص دارند.

### Verification
- Test-first در PR #112 با خطای TypeScript ناشی از نبود helperها و فیلد `returnTo` تأیید شد؛ در آن اجرای قرمز، Unit Test به‌دلیل توقف در Type-check اجرا نشد. اجرای کامل بعدی همهٔ گیت‌ها را PASS کرد.
- اجرای نهایی [CI #46651515198](https://github.com/telar-lab/otragh/actions/runs/46651515198): Type-check، Unit Tests، Production Build، Backend Quality Gates و هر دو MySQL/InnoDB Gate همگی PASS شدند.
- Staging و Production در این مرحله تغییر نکرده‌اند؛ هیچ پیامک یا پرداخت واقعی اجرا نشده است.

---

## [Unreleased] - ثبت ادغام PR #106 و تفکیک baseline کد از مستندات — 2026-12-01

### Changed
- PR #106 (مستندات تحویل Agentها و وضعیت Release) با squash commit `699d189c8e5f577324887f767606a5044c56730e` به develop ادغام شد.
- اسناد اکنون SHA آخرین baseline کد کاربردی (`483d2a52...`) را از commitهای مستنداتی بعدی جدا می‌کنند؛ بسته Staging همچنان از نظر Application Code با این baseline یکسان است.

### Verification
- PR #106 merge confirmed; compare `699d189...` against `develop` returned identical.
- No application code, database, private environment, workflow dispatch, Staging deployment, SMS, payment or Production resource changed.

---

## [Unreleased] - به‌روزرسانی وضعیت اجرای Otragh و گیت انتشار Staging — 2026-12-01

### Changed
- همگام‌سازی مرجع جاری در AGENTS.md، docs/AI_CONTEXT.md و docs/payments/STAGING_RELEASE_HANDOFF.md با Branch/SHAهای زنده پس از PR #104 و وضعیت واقعی بستهٔ Staging.
- ثبت سیاست مالک برای حفظ Flagهای پرداخت روی Staging جهت QC؛ PR #99 خاموش‌کنندهٔ Flagها نباید ادغام شود.
- مستندسازی نتیجهٔ بازبینی read-only منطق Preflight: تأیید به SHA دقیق Release مقید است؛ Validation پیش از Migration اجرا می‌شود و انتشار کد/Asset پس از موفقیت Migration انجام می‌گیرد.

### Verification
- Read-only GitHub review of AGENTS.md, docs/AI_CONTEXT.md, docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md, docs/operations/OWNER_ACCESS_GUIDE_FA.md, docs/payments/STAGING_RELEASE_HANDOFF.md, EnvironmentValidator.php, ValidateEnvironment.php, deploy-backend.sh and poll-and-deploy-backend.sh.
- No application code, database, private environment, Cron, workflow dispatch, Staging deployment, SMS, payment or Production resource was changed in this stage.
- Git comparison `879680b7...` → `483d2a52...` confirms exactly two commits / four changed files, all documentation-only; no application code or migrations differ from the packaged Staging source.
- Runtime Staging remains unverified after the latest reported main-line deployment; the exact develop package is still awaiting owner-controlled Preflight.

---

## [Unreleased] - ادغام اصلاحات باز، بستهٔ Staging از develop و اصلاح انتشار خودکار main — 2026-12-01

### Added
- `docs/operations/INCIDENT_2026-12-01_MAIN_PUSH_PUBLISHED_STAGING_FA.md`: تایم‌لاین و شواهد حادثه‌ای که در آن push روی `main` یک بستهٔ خط main ساخت و روی `deploy/staging` منتشر کرد، به‌همراه ریشه، اصلاح و مراحل بازیابی.

### Changed
- PR #100 (Issue #97) ادغام شد: اعتبارسنجی دلیل ویرایش فاکتور با شمارش Unicode (۳ تا ۵۰۰) و پیام‌های متمایز برای دلیل نامعتبر، فاکتور غیرقابل‌ویرایش و تعارض نسخه (409). پیام فارسی‌فقط در بک‌اند و UI حذف شد.
- PR #96 (Issue #23) ادغام شد: محدودیت نرخ OTP بر پایهٔ تلفن/IP (ساعتی و روزانه)، قفل درخواست، سقف تلاش، پاسخ یکسان برای حساب ناموجود، و انتقال تحویل OTP بازیابی ادمین به Job رمزنگاری‌شدهٔ صف دیتابیس.
- PR #102 (docs) ادغام شد: ممیزی حادثهٔ `main`، وضعیت زندهٔ انتشار و توپولوژی پنج شاخه.
- PR #103 روی `main` ادغام شد: به‌روزرسانی lockfile سیمفونی و رفع پنج Advisory؛ PR #101 فایل کامیت‌شدهٔ ناخواسته را از `main` حذف کرد.

### Fixed
- انتشار Staging دیگر از `main` انجام نمی‌شود: PR #104 تریگر `push` را از workflow نسخهٔ `main` حذف و Job را به `refs/heads/develop` محدود کرد. این نقص باعث شده بود ادغام‌های خط `main` بستهٔ قدیمی‌تر را روی `dev.otragh3.ir` سرو کند.

### Release/Verification
- بستهٔ `develop` روی `deploy/staging`: `bd15bf2cc25448656458b057112fd8da852d8b36` از source `879680b7b3038b572d2ea131486b32ca5673ade6` (run `46598548275`، success).
- deploy این بسته روی Staging تا ثبت `OTRAGH_DB_PREFLIGHT_RELEASE_SHA` دقیق در `shared/.env` **BLOCKED** است؛ `release.json` فعلی Staging روی بیلد `main` (`5a1b6cfa…`) است. Production بدون تغییر (`deploy/production` = `68ca2ec9…`).

---

## [Unreleased] - POS idempotency atomicity, staging release 5c75e019 and customer account state isolation — 2026-11-30

### Fixed
- **ثبت سفارش POS دیگر با کلید Idempotency پیشوند‌دار ۵۰۰ نمی‌دهد:** مسیر `atomic` در `IdempotencyService` کلید و پاسخ را داخل همان تراکنش کسب‌وکار ذخیره می‌کند؛ در صورت شکست ذخیرهٔ کلید، همهٔ نوشتن‌های کسب‌وکار rollback می‌شوند و رقابت کلید یکتا با replay برنده پاسخ داده می‌شود (کامیت `f0ca2c9d`).
- **عرض ستون کلید Idempotency:** migration `2026_11_29_000001_widen_idempotency_keys_key_column.php` ستون `key` را به ۱۲۸ نویسه گسترش می‌دهد تا کلیدهای `pos-<uuid>` و `edit-ord-<uuid>` ذخیره شوند؛ `down()` در صورت وجود کلید بلندتر از ۳۶ نویسه به‌جای حذف داده خطا می‌دهد.
- Customer-scoped UI state is cleared when the authenticated identity changes or logs out, including invoice expansion/details, loading/errors, payment verification/retry state, profile/address fields, checkout terms and idempotency key.

### Tests
- Added a shared-device feature test covering OTP login as Customer A, cross-customer order/payment denial, logout, and OTP login as Customer B in the same browser session.

---

## [Unreleased] - Customer account isolation and session-switch regression — 2026-11-30

### Tests
- Added a feature test proving customer A cannot read customer B's order or payment-status resource, and that logout followed by OTP login as customer B returns only B's orders and payment state.

### Safety
- Test-only authentication/session coverage; no remember-window, cookie lifetime, or production authentication policy change.

---

## [Unreleased] - Payment link synchronization after external settlement — 2026-11-30

### Tests
- Added a regression proving that a public payment link is synchronized to Paid when its invoice is settled through the customer's normal checkout path, and that the admin API blocks creation of another link.

### Safety
- Test fixture only; no provider call, real payment/SMS, migration, Staging or Production operation.

---

## [Unreleased] - Customer session continuity regression coverage — 2026-11-30

### Tests
- Added a feature test proving OTP login authenticates a subsequent API request through the first-party session and that server-side logout invalidates that session.
- No session lifetime, browser-close behavior, cookie scope or remember-window policy was changed.

---

## [Unreleased] - Customer invoice payment UI synchronization — 2026-11-30

### Fixed
- A fresh payment-history response is now propagated to the parent customer invoice state, including payment status, paid/remaining amounts and server-authorized retry eligibility.
- The account-level financial summary is refreshed after payment-history reads, preventing a settled invoice from retaining a stale retry CTA in the expanded invoice view.

### Tests
- Added a regression test for applying a fresh paid ledger snapshot and immediately suppressing customer payment actions.

### Safety
- Read-only status refresh only; no payment initiation, session policy change, real payment/SMS, Staging or Production operation.

---

## [Unreleased] - Customer invoice payment history accuracy — 2026-11-30

### Added
- Customer invoice detail now loads an authenticated payment-history panel from the authoritative payment-status endpoint, showing current ledger state, invoice/paid/remaining amounts and payment attempt chronology.
- Payment attempt API records now include `attempt_type` (`request`, `verify`, `reconcile`) and stable chronological ordering.

### Fixed
- A successful gateway Request is labelled as `redirected`, not `verified`; only a successful Verify attempt is labelled as verified settlement.
- A successful Inquiry/Reconcile response with provider state `paid` is labelled as `processing` until a separate Verify confirms the exact amount. Ambiguous and review-required states remain distinct.
- Request authority values are not exposed as customer-facing reference numbers; verified reference values remain available when safe.

### Tests
- Added API regression assertions for Request → Reconcile → Verify lifecycle semantics and frontend tests for payment-history labels and formatting.

### Safety
- Customer ownership authorization and server-side ledger source of truth are unchanged. No session policy, payment initiation, real payment/SMS, Staging or Production behavior was changed.

---

## [Unreleased] - Snappfood POS card-to-card ledger settlement — 2026-11-30

### Added
- POS Snappfood card-to-card orders now create one Paid manual-tender Payment ledger row, with exact amount, server settlement timestamp and operator audit.
- Dashboard and sales reports now expose paid ledger totals grouped by order payment method, distinct from sales/order value.
- Historical Snappfood POS card-to-card invoices without ledger evidence remain unknown until explicit operator re-confirmation through an audited invoice edit.

### Preserved
- Public customer Card-to-Card invoice submissions remain pending review until authorized operator approval.
- No automatic payment-link creation/SMS, historical ledger backfill, real payment operation or Production deployment.

---

## [Unreleased] - Customer invoice status and safe retry eligibility — 2026-11-30

### Added
- Added the authenticated customer `GET /api/v1/orders/{order}/payment-status` endpoint. It returns the ledger-derived payment state, paid/remaining amounts, latest safe payment summary, and server-authorized `can_retry_payment` flag.
- Customer invoice list and detail resources now expose `can_retry_payment`; detail also exposes the ledger-derived payment amounts and reconciliation state.

### Fixed
- Customer invoice detail refreshes payment state from the API instead of retaining stale cached amounts/status.
- The customer account no longer offers a Zibal action for Card-to-Card invoices. A retry button is rendered only when the backend explicitly reports that a new online attempt is safe; an active/ambiguous reservation exposes status-check only.

### Tests
- Added backend ownership, Card-to-Card retry denial, online retry eligibility and frontend payment-action policy regression tests.

---

## [Unreleased] - Admin customer summary unavailable-state consistency — 2026-11-30

### Fixed
- The customer detail UI no longer falls back to legacy `totalOrders` when rendering the active-invoice count. If the authoritative ledger-backed summary is missing, the count is shown as unavailable, matching the paid, outstanding and invoice-value metrics.

---

## [Unreleased] - Admin customer summary static-analysis correction — 2026-11-30

### Fixed
- Replaced the unsupported Eloquent `modelKeys()` call on the paginator's base Support Collection with `pluck('id')->all()` before grouped financial-summary calculation. This resolves the PHPStan failure found in CI run [46441057420](https://github.com/telar-lab/otragh/actions/runs/46441057420).
- Validation is pending on the updated PR head; this correction is not yet considered CI-passed.

---

## [Unreleased] - Invoice SMS, card-to-card payment links and customer ledger alignment — 2026-11-30

### Fixed
- Manual invoice SMS can now be requested for active invoices regardless of payment method; cancelled and voided invoices remain blocked. No automatic SMS dispatch was introduced.
- Payment links can now be created for unpaid Online and Card-to-Card invoices. Card-to-Card links remain active through public-link synchronization and support manual receipt submission and operator approval.
- Card-to-Card invoice links expose only the configured Card-to-Card flow; they do not offer Zibal checkout. Online invoices retain the existing Zibal and optional Card-to-Card choices.
- Payment-link SMS can be manually dispatched or resent for Card-to-Card invoices while retaining template, expiry, amount-snapshot, paid-state, idempotency and resend-limit guards.
- Admin customer profile and invoice history now expose the same ledger-derived paid, outstanding and reconciliation information used by customer account summaries. Historical POS reconciliation remains explicit; no automatic payment backfill is performed.

### Tests
- Added coverage for manual invoice SMS on unpaid Online invoices.
- Added coverage for creating and manually sending a Card-to-Card payment link, public Card-to-Card receipt submission, and rejection of Zibal start for Card-to-Card invoices.
- Extended card-to-card approval coverage to verify admin customer financial summary and invoice history consistency.

### Safety
- Existing operator-driven workflow is preserved: no automatic invoice SMS, no automatic payment-link creation, and no automatic link SMS.
- Develop branch only. No Staging/Production deployment, live migration, real SMS or real payment operation.

---

## [Unreleased] - PR #88 review corrections — 2026-11-30

### Fixed
- Admin customer financial cards no longer substitute legacy `total_spent` or a fabricated zero when the ledger-backed financial summary is unavailable; financial values remain explicitly unavailable until the authoritative summary is present.
- Admin customer invoice history eager-loads payment rows once for the page, avoiding per-invoice payment queries while serializing payment status, paid amount and remaining amount.
- Admin customer list financial summaries are calculated in one grouped query per page, avoiding per-customer payment aggregate queries.

### Tests
- Added a multi-invoice query-count regression test requiring one payment-row query for the customer invoice-history response.

### Safety
- Develop-only PR correction. No automatic invoice SMS, payment-link creation or link SMS; no Staging/Production deployment, live migration, real SMS or real payment.

---

## [Unreleased] - Customer financial summary and invoice payment state — 2026-11-30

### Added
- Customer profile API now returns a ledger-derived financial summary: order count, active invoice value, paid amount, outstanding balance and a separately identified legacy POS reconciliation amount.
- Customer invoice list returns payment status, paid/remaining amounts and an explicit reconciliation flag. Legacy POS cash/card-reader invoices without a Payment ledger row are marked unknown rather than incorrectly paid or counted as customer debt.
- Customer account overview now renders server-backed invoice/paid/outstanding totals and refreshes the summary after server-side payment verification.

### Fixed
- Customer-facing «مجموع خریدها» no longer treats every valid order total as money already paid.
- Historical `customers.total_spent` is preserved as a legacy field; no unsafe historical rewrite or automatic payment-ledger backfill is performed.

### Tests
- Added backend coverage for online invoice state before/after exact-amount Verify, customer summary refresh, and legacy POS reconciliation state.
- Extended card-to-card approval coverage to assert ledger-derived customer financial totals.

### Staging approval record
- Owner confirmed that Staging backup/preflight and exact release-SHA approval were completed on 2026-11-29. This is not evidence that the latest Develop package was deployed or passed Staging QC; any later publish must compare the approved SHA with its source SHA.

### Status and safety
- PR #87 merged to `develop` as squash commit `0262497e96a0ffd0a18d3d4c1e3cd6f72bde24db`; CI run [46413102186](https://github.com/telar-lab/otragh/actions/runs/46413102186) passed frontend type-check/unit/build, backend quality gates, secret scan and both MySQL/InnoDB concurrency gates. Staging QC and the remaining #83 scope are still pending.
- No Staging/Production deployment, live migration, real payment or real SMS operation.

---

## [Unreleased] - POS tender implementation merged to Develop - 2026-11-30

### Delivery evidence
- PR #85 merged: https://github.com/telar-lab/otragh/pull/85
- Merge commit: 1988b24070f6a11e9a8b2f6e92b318f18f6e217a
- Source branch head tested: 07e916829a65b2829d343c8c73b7af75d5744a3f
- CI: https://github.com/telar-lab/otragh/actions/runs/46386504900 — SUCCESS.
- Frontend type-check, unit tests/build, backend quality gates, MySQL idempotency and payment reservation concurrency all passed.

### Release status
- Develop only. Staging package has not been rebuilt or deployed for this merge.
- Issue #82 remains open pending Staging owner QC of Cash, Card Reader, Card-to-card, Snapp Pay, ledger, sales history, dashboard and reports.
- No real payments/SMS, live migrations or Production changes.

---

## [Unreleased] - POS cash/card-reader tender settlement semantics - 2026-11-30

### Fixed
- POS order creation records a paid manual tender ledger row for Cash and POS card-reader only after successful order submission. The record uses the exact order amount in IRT, manual_settled state and a paid timestamp; the write is inside the existing POS DB transaction and idempotent replay cannot create a duplicate.
- POS payment badge receives payment method context: card-to-card pending is labelled awaiting card-to-card review, online pending awaiting bank verification, and cash/POS pending as a manual tender confirmation state rather than bank confirmation.
- Card-to-card remains unpaid until separate authorized review/approval. Online/Zibal remains unpaid until exact-amount server-side Verify.

### Audit
- payment.pos_tender_settled records order, method, amount and actor for manual Cash/POS tender.

### Tests
- Backend regression coverage for Cash and card-reader POS paid ledger records and idempotent replay.
- Frontend unit coverage for method-specific pending labels.

### Safety
- No provider HTTP, real payment, real SMS, Staging, Production, migration, cPanel or Cron operation.

---

## [Unreleased] - Customer account, invoice and payment lifecycle specification - 2026-11-30

### Added
- ثبت محدوده تجربه مشتری برای چرخه کامل فاکتور و پرداخت: قبل از پرداخت، شروع/انتظار، بازگشت از درگاه، Verify قطعی، شکست/انصراف/انقضا و review_required.
- الزام همگام‌سازی idempotent وضعیت سفارش، Payment Ledger، فاکتور، تاریخچه مشتری، خلاصه مالی و گزارش‌ها پس از تسویه قطعی.
- الزام حذف اقدام پرداخت از فاکتور/لینک پرداخت پس از تسویه و تازه‌سازی اطلاعات حساب از API معتبر.
- ثبت نیازمندی تداوم نشست امن مشتری با Cookie/Session سمت سرور، remember window تعریف‌شده، Logout و revocation؛ عدم ذخیره Token/OTP/Cookie در Web Storage.
- Issue #83 برای پیگیری پیاده‌سازی Frontend/Backend و QC این محدوده ایجاد شد.

### Documentation
- مشخصات مرجع: `docs/CUSTOMER_ACCOUNT_PAYMENT_LIFECYCLE.md`
- Wireframeهای متنی Frontend و قرارداد Backend و ماتریس QC به اسناد تخصصی اضافه می‌شوند.
- این تغییر مستنداتی است؛ به کد اجرایی، دیتابیس، Cron، SMS، پرداخت یا محیط Staging/Production دست زده نشده است.

### Release note
- CI success با Staging runtime verification یکسان نیست. تمام رفتارهای جدید تا PASS مالک در Staging، NOT VERIFIED باقی می‌مانند.

---

## [Unreleased] - مدل عملیاتی و سیاست‌های محصول - 2026-11-29

### Added
- مدل عملیاتی محصول Otragh شامل تمرکز بازار، بسته‌بندی ماژولار، مدل درآمد، نقش‌ها، معماری منتخب، استقرار Single-tenant، روش مدیریت کار، سیاست Release، پرداخت، پیامک، AI، امنیت و نقشه راه P0 تا P5.
- ADR-019: انتخاب سیاست محافظه‌کارانه کارت‌به‌کارت POS؛ انتخاب روش پرداخت به‌تنهایی تسویه محسوب نمی‌شود و تأیید مستقل Auditدار لازم است.

### Documentation
- PRD و ROADMAP اولیه به‌عنوان اسناد دارای محتوای تاریخی علامت‌گذاری شدند و به منابع مرجع جاری لینک داده شدند.
- AI_CONTEXT به مدل عملیاتی و ADR-019 متصل شد.

### Notes
- این تغییرات مستنداتی‌اند؛ هیچ کد اجرایی، دیتابیس، Cron، SMS، پرداخت یا محیطی تغییر نکرده است.

---

# تاریخچه تغییرات (CHANGELOG)

تمام تغییرات برجسته، اصلاحات فنی، و بهبودهای اعمال شده در سامانه **مرغ بریان اتراق** در این سند ثبت شده‌اند.

---

## [3.5.8] - ساده‌سازی Preflight انتشار پرداخت - نوامبر ۲۰۲۶

### Fixed
- **گیت انتشار مبهم حذف شد:** فیلدهای تعریف‌نشده Q1 تا Q6 از EnvironmentValidator، config و نمونه env حذف شدند. انتشار اکنون به تأیید صریح مالک و SHA دقیق همان Release وابسته است.
- **کنترل واقعی دیتابیس:** Migration پیش از تغییر Schema، وجود چند Payment فعال برای یک سفارش و تعارض Paid+Active را مستقیماً بررسی می‌کند؛ Unique Index نیز تکرار `active_order_id` را کنترل می‌کند.

### Operations
- راهنمای مالک دو Query خواندنی phpMyAdmin را به‌عنوان Preflight قابل مشاهده ثبت می‌کند؛ هر دو شمارش باید صفر باشند. خروجی خام یا شناسه‌ها نباید در چت/Issue ذخیره شوند.

### Tests
- تست‌های EnvironmentValidator تأیید Release و تطبیق دقیق SHA را بدون نیاز به Qهای نامشخص بررسی می‌کنند.

---

## [3.5.7] - زمان‌بندی کنترل‌شده تطبیق پرداخت - نوامبر ۲۰۲۶

### Added
- **Scheduler محدود و غیرفعال به‌صورت پیش‌فرض:** Job تطبیق پرداخت فقط با `OTRAGH_PAYMENT_RECONCILIATION_ENABLED=true` زمان‌بندی می‌شود؛ cadence برابر ۱۵ دقیقه و اجرای هم‌پوشان ممنوع است.

### Safety
- تا پیش از Preflight معتبر و QC روی Staging، هیچ تغییری در فایل خصوصی `.env` یا Cron محیط واقعی اعمال نمی‌شود. وضعیت‌های unknown و review_required همچنان نیازمند بررسی دستی‌اند.

### Tests
- تست می‌کند Scheduler در تنظیم پیش‌فرض غیرفعال است و Command دستی بدون `--confirm` همچنان dry-run می‌ماند.

---
## [3.5.6] - تثبیت منبع مشتری و backfill داده‌های قدیمی - نوامبر ۲۰۲۶

### Fixed
- **منبع مشتری:** مقادیر قدیمی `NULL` به `direct` تبدیل می‌شوند؛ ستون `customer_source` اکنون non-null با default برابر `direct` است و API ادمین مقدارهای null یا خارج از `direct|snappfood` را رد می‌کند.
- **ثبت ممیزی:** تغییر `customer_source` در snapshot قبل/بعد Audit مشتری ثبت می‌شود.

### Tests
- تست default، رد مقدار null/نامعتبر، حفظ مرز API مشتری و migration fresh/rollback.

---
## [3.5.5] - وضعیت پایدار و تاریخچه پیامک فاکتور - نوامبر ۲۰۲۶

### Added
- **وضعیت پیامک روی سفارش:** فیلدهای مدیریتی `invoice_sms_status`، `invoice_sms_sent_at` و `invoice_sms_count` در سفارش ذخیره و در لیست، جزئیات و پاسخ ارسال پیامک فاکتور برگردانده می‌شوند.
- **فیلتر پیامک فاکتور:** فیلتر `invoice_sms=sent|unsent` در فهرست سفارش‌های مدیریت اضافه شد؛ سفارش ناموفق که هیچ ارسال موفقی نداشته، در `unsent` قرار می‌گیرد.
- **تاریخچه تلاش‌ها:** هر کلیک صریح اپراتور یک رکورد مستقل پیامک می‌سازد؛ ارسال موفق قبلی با تلاش ناموفق بعدی حذف یا بازنویسی نمی‌شود. Migration تاریخچه تک‌رکوردی قبلی را حفظ و وضعیت قابل اتکای آن را backfill می‌کند.

### Changed
- **تعریف موفقیت پیامک:** وضعیت `sent` یعنی SMS.ir درخواست Verify را پذیرفته است؛ این وضعیت ادعای تحویل قطعی روی گوشی مشتری نیست. زمان و شمارنده فقط بر اساس پاسخ موفق Provider ثبت می‌شوند.
- **ایمنی ارسال:** ایجاد سفارش/فاکتور همچنان پیامک خودکار ارسال نمی‌کند؛ هر ارسال فقط از endpoint صریح اپراتور انجام می‌شود و تست‌ها از Provider ساختگی استفاده می‌کنند.

### Tests
- تست موفقیت و شکست Provider، ارسال مجدد پس از تلاش قبلی، حفظ آخرین زمان/تعداد موفق پس از شکست، فیلتر sent/unsent و صفحه‌بندی.

---
## [3.5.4] - سخت‌سازی چرخه Verify/Inquiry پرداخت - نوامبر ۲۰۲۶

### Added
- **Reconciliation مبتنی بر Inquiry برای زیبال:** متد `inquiryPayment` به قرارداد `PaymentProvider` اضافه شد؛ آداپتور زیبال `POST /v1/inquiry` را با طبقه‌بندی کامل status پیاده می‌کند و Provider ساختگی `supported = false` برمی‌گرداند تا مسیر Verify جایگزین حفظ شود.
- **وضعیت `verify_required` برای status = 2 زیبال:** پرداخت انجام‌شده اما تأییدنشده اکنون باعث فراخوانی سرور-به-سرور `/v1/verify` می‌شود؛ Inquiry به‌تنهایی (حتی status = 1) هرگز تسویه نمی‌کند و ثبت `paid` فقط با Verify معتبر و مبلغ ریالی دقیق انجام می‌شود.

### Fixed
- **`orderId` درخواست زیبال:** پیش‌تر متن `description` به‌عنوان `orderId` ارسال می‌شد؛ اکنون `orders.order_number` (شناسه پایدار و یکتا) در `orderId` و متن فارسی سفارش در `description` ارسال می‌شود (تغییر محدود در امضای `requestPayment`).
- **اعتبارسنجی نوع داده پاسخ زیبال:** `result`/`amount`/`status` دیگر با cast مستقیم به عدد تبدیل نمی‌شوند؛ مقادیر اعشاری (`100.0`, `2.0`)، بولین، آرایه و رشته‌های نامعتبر `unknown` می‌شوند و امکان تسویه ندارند.
- **وضعیت‌های استرداد و پذیرنده نامعتبر زیبال:** status های ۱۵ (استرداد شده)، ۱۶ (در حال استرداد) و ۱۸ (ریورس شده) دیگر `Failed` نمی‌شوند و در وضعیت `review_required` برای بررسی مالی باقی می‌مانند؛ status ۲۱ (پذیرنده نامعتبر) به‌عنوان خطای پیکربندی `unknown` است. فقط status های ۳ تا ۱۲ (لغو/رد تراکنش) شکست قطعی‌اند.
- **مغایرت مبلغ در Verify زیبال:** وقتی `result` برابر ۱۰۰/۲۰۱ و `status = 1` است اما مبلغ گزارش‌شده با مبلغ سفارش مغایرت دارد، نتیجه `review_required` است: پرداخت نه تسویه و نه `Failed` می‌شود و مبلغ گزارش‌شده/انتظاری در `payment_attempts.meta` ثبت می‌شود.
- **`result = 202` همراه با وضعیت استرداد در Verify زیبال:** طبق OpenAPI رسمی، پاسخ Verify فیلد `status` را برمی‌گرداند و نتیجهٔ ۲۰۲ برای جزئیات به «جدول وضعیت‌ها» ارجاع می‌دهد. بنابراین ترکیب `202` با status های ۱۵/۱۶/۱۸ دیگر `unpaid`/`Failed` نمی‌شود و مانند Inquiry در `review_required` برای بررسی مالی می‌ماند؛ `status` ۲۱ یا `-2` و status متناقض/نامعلوم با نتیجهٔ ۲۰۲ به `unknown` تبدیل می‌شود. status گزارش‌شدهٔ Verify نیز در `payment_attempts.meta` ثبت می‌شود.
- **خطای شبکه/موقت در Callback:** استثنای اتصال یا پاسخ ۵xx دیگر پرداخت را `Failed` نمی‌کند؛ پرداخت `redirected/pending` می‌ماند و برای Reconciliation بعدی ثبت می‌شود.

### Tests
- تست‌های واحد Payload درخواست (`orderId` در برابر `description`), اعتبارسنجی نوع داده، طبقه‌بندی کامل status های Inquiry (شامل ۱۵/۱۶/۱۸/۲۱) و کدهای Verify زیبال.
- تست‌های واحد مغایرت مبلغ Verify (کمتر/بیشتر/ناقص) و `review_required`.
- تست‌های Feature سناریوی «Inquiry status 2 → Verify موفق → Paid»، عدم تسویه با Verify ناموفق/مبلغ مغایر/پاسخ ناقص، عدم تسویه و عدم شکست برای status های ۱۶/۲۱، عدم تسویه با Inquiry تنها و حفظ وضعیت در خطای اتصال.
- تست‌های واحد مستقل برای `result = 202` با status های ۱۵/۱۶/۱۸ (به‌عنوان `review_required`)، status های ۳/۶/۱۲ (به‌عنوان `unpaid`) و status های ۲۱/`-2`/`-1`/`1` (به‌عنوان `unknown`)؛ و تست‌های Feature برای Callback و Reconciliation که پرداخت استردادشده را نه تسویه و نه `Failed` می‌کنند و `status` را در `payment_attempts.meta` ثبت می‌کنند.

## [3.5.3] - سخت‌گیری تطبیق مبلغ و وضعیت پرداخت زیبال - نوامبر ۲۰۲۶

### Fixed
- پاسخ Verify زیبال فقط وقتی معتبر است که نتیجه ۱۰۰ یا ۲۰۱، مبلغ ریالی دقیقاً مطابق مبلغ سفارش و وضعیت تراکنش صریحاً برابر ۱ (پرداخت تأییدشده) باشد؛ نبودن مبلغ یا وضعیت، یا وضعیت ۲/سایر مقادیر، پرداخت را رد می‌کند.

### Tests
- تست‌های رگرسیون برای نتیجه ۱۰۰/۲۰۱ بدون مبلغ یا بدون وضعیت و برای وضعیت غیرپرداختی؛ تطبیق مبلغ صحیح/دست‌کاری‌شده حفظ شده است.

## [3.5.2] - مسدودسازی ریست پیش‌راه‌اندازی در Production - نوامبر ۲۰۲۶

### Security
- **جلوگیری از حذف داده‌های واقعی:** عملیات مخرب Prelaunch Reset در هر دو Controller و Service با `APP_ENV=production` پاسخ 403 می‌دهد؛ بررسی پیش از اجرای Idempotency نیز انجام می‌شود تا پاسخ ذخیره‌شده باعث عبور از گارد نشود.

### Tests
- تست Feature ثابت می‌کند در محیط Production درخواست Reset رد می‌شود و داده‌های مشتری و مدیر باقی می‌مانند.

## [3.5.1] - اصلاح حریم خصوصی API و اعتبارسنجی پرونده مشتری - نوامبر ۲۰۲۶

### Fixed
- **محدودیت یادداشت مشتری:** اعتبارسنجی ایجاد و ویرایش مشتری به سقف ۵۰۰ کاراکتر یکسان شد.
- **مرزبندی داده داخلی سفارش:** فیلد داخلی `is_snappfood` از Resource عمومی سفارش حذف و فقط از طریق `AdminOrderResource` در APIهای مدیریت ارائه می‌شود؛ جزئیات سفارش مشتری دیگر این طبقه‌بندی را افشا نمی‌کند.

### Tests
- تست مرزی یادداشت مشتری برای مقدار ۵۰۰ و رد مقدار ۵۰۱ کاراکتر در ایجاد/ویرایش.
- تست عدم افشای `is_snappfood` در جزئیات سفارش مشتری و حفظ دسترسی ادمین به این فیلد.

---

## [3.5.0] - یکپارچه‌سازی جستجو، بارگذاری کامل صفحه‌بندی، ایمن‌سازی Demo Mode و بارگذاری تنبل ادمین - ۱۴۰۵/۰۸ (نوامبر ۲۰۲۶)

### Added
- **پشتیبانی واقعی بک‌اند از اسنپ‌فود و کارت‌به‌کارت:** ستون `orders.is_snappfood` و `customers.customer_source` با migration بازگشت‌پذیر، مقدار `card_to_card` در `PaymentMethod`، اعتبارسنجی هم‌خوانی «اسنپ‌فود ⇔ کارت‌به‌کارت» در ثبت/ویرایش فاکتور، و بازگرداندن این فیلدها در API ادمین. فلگ‌های `VITE_SNAPFOOD_FIELDS` و `VITE_CARD_TO_CARD` در بیلد CI روشن شدند تا تیک «مشتری اسنپ‌فود» در ثبت سفارش دیده شود.
- **درگاه پرداخت زیبال در بک‌اند:** آداپتور `ZibalPaymentProvider` (درخواست/verify با تبدیل یک‌باره تومان به ریال و تطبیق مبلغ) و مسیر بازگشت `GET /api/v1/payments/zibal/callback`؛ مسیر زرین‌پال برای سازگاری حفظ شد و انتخاب درگاه با `OTRAGH_PAYMENT_DRIVER` انجام می‌شود.
- **بارگذاری همه‌ی صفحه‌های سفارش و مشتری با حذف تکراری:** واکشی کامل صفحات سفارش‌ها (`refreshAllOrders`) و مشتریان (`refreshAllCustomers`) با `per_page=100` و ادغام در `Map` بر اساس `id` تا سقف ایمن ۱۰۰ صفحه، همراه با حفظ کش اقلام سفارش (`orderItemsCacheRef`).
- **سوابق مشتری با `customer_id` و فیلتر مجدد:** دریافت سوابق سفارش در پرونده مشتری (`fetchOrderItemsForCustomer`) با پارامتر `customer_id` همراه با فیلتر کلاینت‌ساید روی شناسه‌ی مشتری یا شماره تلفن و واکشی اقلام حداکثر ۱۰ سفارش بدون اقلام با صف همزمانی ۴ تایی.
- **جستجوی مشتریان با state ایزوله و ادغام محلی+سروری:** جداسازی نتایج CRM (`crmSearchResults`) و POS (`posServerResults` و `selectedPosCustomer` / `selectedPosCustomerResolved`) بدون دست‌کاری آرایه `customers`؛ ادغام نتایج سرور و تطبیق‌های محلی در CRM (`mergeCustomerSearchResults`) و POS.
- **نرمال‌سازی متن فارسی/عربی و شماره تلفن:** یکسان‌سازی ارقام فارسی/عربی، حروف `ي`/`ك`/`ة`/الف و کاراکترهای نامرئی (`normalizePersianString`) و تطبیق موبایل با پشتیبانی از پیش‌شماره‌های `+98`/`0098`/`98` و ۴ رقم آخر با حذف صفر پیشرو (`normalizePhoneForSearch` و `customerMatchesSearchQuery`).
- **کنترل رقابت درخواست‌ها و راهنمای UI جستجو:** اعمال `AbortController`، شمارنده ترتیبی درخواست (`RequestSeq`) و تاخیر ۳۰۰ میلی‌ثانیه‌ای در جستجوی CRM و POS به همراه دکمه پاک‌کردن (`X`)، نشانگر لودینگ و پیام راهنمای جستجوی نام غذا در سوابق فروش هنگام وجود سفارش‌های بدون اقلام.
- **بارگذاری تنبل پنل مدیریت و بازیابی خطای Chunk:** تفکیک باندل `AdminDashboard` با `React.lazy` و مکانیزم رفرش خودکار یک‌باره (`otragh_admin_chunk_reloaded` در `sessionStorage`) و `AdminChunkErrorBoundary`.
- **اعلام پوشش ناقص داده‌ها (`isHistoryCoverageIncomplete`):** نمایش هشدار در آمار داشبورد هنگام کمتر بودن تعداد سفارش‌های واکشی‌شده از `serverOrdersMeta.total` یا شکست واکشی.
- **تست‌های واحد جستجو با داده‌های ساختگی (`src/search.test.ts`):** پوشش رفتاری نرمال‌سازی، جستجوی ۴ رقم آخر، نام چندبخشی و ادغام نتایج CRM/POS با نام‌ها و شماره‌های ساختگی.

### Changed
- **امنیت حالت دمو (`VITE_DEMO_MODE=false` پیش‌فرض):** خواندن پویای متغیرهای `VITE_DEMO_ADMIN_*` فقط هنگام فعال بودن `DEMO_MODE_ENABLED`، خالی نگه‌داشتن آن‌ها در `.env.example` و پاکسازی `otragh_customers`/`otragh_orders` در زمان راه‌اندازی غیر-دمو.
- **رفتار قطع ارتباط در حالت غیر-دمو:** نمایش صفحه «ارتباط با سرور برقرار نیست. دوباره تلاش کن.» به همراه دکمه «تلاش مجدد» به جای بازگشت به داده‌های نمایشی.

### Fixed
- **تایپ نام کاربری مدیر در فرم ورود:** فیلد شناسه از `type="tel"` (کیبورد عددی موبایل) به فیلد متنی با `autoComplete="username"` تغییر کرد و نرمال‌سازی فقط ارقام فارسی/عربی را تبدیل می‌کند؛ اکنون `admin`، `ادمین` و `Admin` قابل تایپ هستند و همچنان شماره مدیر (`09117400281` / `۰۹۱۱۷۴۰۰۲۸۱`) پذیرفته می‌شود.
- **پیامک فاکتور کارت‌به‌کارت:** فاکتورهای پرداخت‌شده با `card_to_card` هم مثل نقدی/کارت‌خوان مشمول ارسال پیامک فاکتور شدند (پیش‌تر خطای ۴۲۲ «فقط نقد یا کارت‌خوان» می‌داد).
- **ورود مدیر با شماره موبایل مدیر:** در فرم ورود، وارد کردن شماره موبایل مدیر (`09117400281`) اکنون مثل نسخه پروداکشن همیشه با نام کاربری واقعی سرور (`admin`) احراز هویت می‌شود؛ پیش‌تر خود شماره به‌عنوان نام کاربری ارسال می‌شد و رمز صحیح رد می‌شد. منطق تشخیص/تبدیل به `src/auth/adminLoginInput.ts` منتقل و با تست واحد محافظت شد؛ اجرای تست‌های فرانت‌اند (`npm test`) هم به هر سه ورک‌فلوی CI اضافه شد.
- **اصلاح جدول مشتریان:** تغییر `colSpan` سطر خالی جدول مشتریان از `7` به `8` متناسب با تعداد ستون‌های واقعی جدول.
- **رفع مشکل انتخاب و ویرایش مشتری سروری در POS:** استفاده از `selectedPosCustomer` / `selectedPosCustomerResolved` در ثبت سفارش POS، کارت مشتری انتخاب‌شده، دکمه ویرایش و همگام‌سازی هنگام ویرایش یا آرشیو.
- **حذف نشت اعتبارنامه ورود نمایشی در باندل production:** اطمینان از عدم تزریق ایستا هنگام `VITE_DEMO_MODE=false`.

### Removed
- **حذف کد مرده خروجی CSV:** حذف تابع `handleExportCSV` و متعلقات صرفاً وابسته به آن که هیچ دکمه فعالی در رابط کاربری نداشت.

---

## [3.4.0] - پایداری و خودکارسازی پنل ادمین، قفل عملیات و گزارش روزانه - ۱۴۰۵/۰۸ (نوامبر ۲۰۲۶)

### Added
- **قفل همزمان دکمه‌ها و Idempotency-Key:** پیاده‌سازی هوک و کامپوننت `AsyncAction` برای جلوگیری از کلیک‌های ناخواسته همزمان و قفل دکمه‌ها در حین ارسال درخواست به همراه ایجاد و ارسال هدر یکتای `Idempotency-Key` در عملیات ثبت و ویرایش سفارش.
- **ورود خودکار ادمین:** ورود و بازیابی مستقیم نشست مدیریت بدون نیاز به ورود مجدد رمز در صورت معتبر بودن وضعیت احراز هویت.
- **وضعیت پیامک فاکتور در لیست و پیش‌نمایش:** نمایش ستون و نشانگرهای رنگی وضعیت ارسال پیامک صورتحساب (`sent` / `failed` / `unsent`) در جدول سوابق فروش و پیش‌نمایش فاکتور.
- **فیلدهای اسنپ‌فود و توضیحات مشتری:** اضافه شدن فیلد منبع مشتری (`customer_source`: `snappfood` یا `direct`) و توضیحات ۵۰۰ کاراکتری در فرم‌های ثبت و ویرایش مشتری تحت کلید ایمنی.
- **روش پرداخت کارت به کارت و اسنپ‌فود روی فاکتور:** پشتیبانی از روش پرداخت `card_to_card` و انتساب نشانگر اسنپ‌فود در ثبت سریع صندوق POS و ویرایش فاکتور (هر دو پشت کلید ایمنی).
- **انتخاب تاریخ در گزارش پایان روز:** امکان انتخاب تاریخ‌های گذشته در مودال گزارش پایان روز با اعتبارسنجی فرمت تقویم خورشیدی و ممانعت از ثبت تاریخ آینده.
- **تازه‌سازی خودکار سفارش‌ها (Auto-Polling):** دریافت دوره‌ای صفحه اول سفارش‌ها هر ۳۰ ثانیه در پس‌زمینه پنل مدیریت همراه با توقف در تب پنهان، عقب‌نشینی خطایی تصاعدی و اعلان فاکتورهای جدید.
- **ردیف اسنپ‌فود به‌عنوان زیرمجموعه:** تفکیک سفارش‌های اسنپ‌فود به عنوان ردیف اطلاع‌رسانی از مجموع فروش («از مجموع بالا: سفارش‌های اسنپ‌فود») بدون احتساب در تراز روش‌های پرداخت مالی.

### Changed
- **معیار گزارش روزانه:** محاسبه گزارش صرفاً بر اساس سفارش‌های همان روز (تاریخ ثبت فاکتور به وقت تهران) که تحویل شده (`completed`) یا پرداخت شده‌اند (`paid`) و حذف فاکتورهای باطل‌شده و لغوشده.
- **مبنای همه‌ی تاریخ‌ها به وقت تهران:** انتقال محاسبات تاریخ، فیلترهای سوابق، آمار داشبورد و بررسی زادروزها به `getTehranTodayDate` با منطقه زمانی رسمی تهران (`Asia/Tehran`).
- **نوار جمع سوابق روی همه‌ی نتایج فیلتر:** محاسبه مجموع فروش، تخفیف، مالیات و هزینه ارسال بر اساس کلیه فاکتورهای فیلترشده در جدول سوابق.
- **ورود مستقیم ادمین با نشست منقضی:** هدایت سریع و مستقیم مدیر به فرم ورود در صورت انقضای نشست (خطای ۴۰۱ یا ۴۰۳) بدون نمایش پیام‌های سردرگم‌کننده.
- **عدم نمایش نشانگر اسنپ‌فود روی چاپ و پیامک:** حذف هرگونه برچسب یا نشانگر اسنپ‌فود از فیش حرارتی چاپی مشتری و پیامک صورتحساب جهت حفظ یکپارچگی رسید مشتری.

### Fixed
- **پرش دکمه‌ها در پیش‌نمایش فاکتور:** تثبیت ابعاد و حداقل ارتفاع دکمه‌های چاپ و پیامک بدون ایجاد پرش چیدمان (CLS = 0).
- **پیام تکراری شکست ارسال پیامک:** جلوگیری از ارسال مضاعف و عدم نمایش هشدارهای تکراری خطا در زمان عدم اتصال سرویس پیامک.
- **پیام «نشست مدیریت معتبر نیست» در اول روز:** برطرف شدن خطای زودهنگام اعتبارسنجی پیش از لود کامل نشست در بارگذاری اولیه روزانه.
- **بازنشانی فرم ویرایش مشتری هنگام بارگذاری لیست:** جلوگیری از پاک شدن مقادیر در حال تایپ در فرم ویرایش مشتری با تصحیح وابستگی‌های `useEffect`.

### Removed
- **فایل‌های مرده:** پاکسازی کدهای استفاده‌نشده شامل `hooks/useAsyncAction.ts`، `CourierDispatchModal` و `LocationPicker`.
- **دکمه آزمایشی:** حذف دکمه آزمایشی «امروز» از بخش فیلترهای سوابق فروش.

---

## [3.3.16] - پایداری آدرس مشتری پس از رفرش - ۱۴۰۵/۰۸ (اکتبر ۲۰۲۶)

### Fixed
- **آدرس پس از رفرش/ورود مجدد:** `/me` منابع را resolve می‌کند؛ اگر آدرس در `/me` نبود از `/customer/addresses` هیدرات می‌شود. لود آدرس حساب دیگر با خطای سفارش‌ها از بین نمی‌رود. لیست ادمین آدرس‌ها را eager-load می‌کند و جزئیات مشتری را دوباره از API می‌گیرد. آدرس ثبت‌نام اجباری است و روی ردیف پیش‌فرض ذخیره/بازنویسی می‌شود.

## [3.3.15] - ذخیره واقعی ویرایش فاکتور و آدرس ثبت‌نام - ۱۴۰۵/۰۸ (اکتبر ۲۰۲۶)

### Fixed
- **ویرایش فاکتور ادمین:** دکمه «ثبت تغییرات سفارش» دیگر فقط state محلی را عوض نمی‌کند؛ تغییرات اقلام/تخفیف/ارسال/روش پرداخت با `PATCH /api/v1/admin/orders/{id}` و دلیل فارسی اجباری روی سرور ذخیره می‌شوند. سفارش‌های `completed` بدون پرداخت موفق (`payment_status != paid`) قابل اصلاح کنترل‌شده‌اند؛ فاکتور تکمیل‌شده و پرداخت‌شده قفل می‌ماند.
- **آدرس مشتری:** پاسخ ثبت‌نام/`/me`/پروفایل آدرس‌ها را برمی‌گرداند و مپ فرانت دیگر آدرس را خالی نمی‌کند. ویرایش ادمین فقط وقتی کلید `address` فرستاده شود آدرس را به‌روز می‌کند و آن را بی‌صدا پاک نمی‌کند.

---

## [3.3.14] - مسیر انتشار جدا برای Production - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Added
- **انتشار Production:** پوش به `main` فقط `deploy/staging` را می‌سازد. `deploy/production` فقط با تأیید دستیِ یک commit که از قبل روی `deploy/staging` است جلو می‌رود. محیط `otragh3.ir` پایگاه‌داده، ریشهٔ برنامه و پوشهٔ انتشار جدا از staging می‌خواهد و توکن دیباگ روی آن رد می‌شود.

---

## [3.3.13] - فروشگاه پس از بازنشانی دسته‌های دمو نشان نمی‌دهد - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Fixed
- **فروشگاه عمومی:** وقتی کاتالوگ سرور خالی است (از جمله بعد از بازنشانی پیش از افتتاح)، نوار دسته‌ها دیگر نام‌های دمو مثل «برشته و زغالی» را نشان نمی‌دهد. همان کاتالوگ پنل مدیر استفاده می‌شود؛ دستهٔ تازه ساخته‌شده همچنان ظاهر می‌شود.
- **کش فروشگاه:** بازنشانی پیش از افتتاح کش کاتالوگ را پاک می‌کند تا `/api/v1/storefront` دسته‌های حذف‌شده را برنگرداند.

---

## [3.3.12] - ادغام خط سبد کیلوگرم و خوانایی کارت صندوق - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Fixed
- **سبد فروشگاه:** افزودن دوباره همان غذای کیلوگرم خط تکراری نمی‌سازد؛ مقدار به خط موجود اضافه می‌شود. گزینه‌های سفارشی واقعی (برشتگی/افزودنی/یادداشت) همچنان خط جدا می‌مانند.
- **کارت صندوق کیلوگرم:** کنترل وزن و موجودی دیگر داخل کارت بریده نمی‌شود و روی عرض‌های مختلف دیده می‌شود.

---

## [3.3.11] - دکمه بازنشانی پیش از افتتاح در تنظیمات مدیر - ۱۴۰۵/۰۷ (اکتبر ۲۰۲۶)

### Added
- **بازنشانی داده عملیاتی از پنل مدیر:** در تنظیمات، پس از پشتیبان cPanel، تیک «پشتیبان پایگاه‌داده گرفته شد» و تایپ `RESET` / `ریست`، سرور مشتریان، سفارش‌ها، منو، کوپن‌ها و داده عملیاتی مرتبط را حذف می‌کند. حساب مدیر، تنظیمات فروشگاه و لاگ حسابرسی باقی می‌مانند. فاکتور بعدی `101` و کد اشتراک بعدی `1001` است. درخواست تکراری با همان `Idempotency-Key` دوباره حذف نمی‌کند.

### Security
- **بسته‌های PHP:** `laravel/framework`، `league/commonmark` و `league/flysystem` برای عبور از `composer audit` به‌روزرسانی شدند.

---

## [3.3.10] - ورود وزن کیلوگرم روی کارت محصول، نه با ۱۶ بار لمس - ۱۴۰۵/۰۷ (سپتامبر ۲۰۲۶)

### Changed
- **کارت‌های کیلوگرم در صندوق و فروشگاه:** برای `unit = kg` مقدار روی خود کارت با `[ − ] [ ۴.۰۰۰ ] [ + ]` وارد می‌شود و همان مقدار سبد/سفارش است. موجودی، انتخاب‌شده و باقی‌مانده جداگانه با واحد کیلوگرم دیده می‌شوند. `+` / `−` همچنان میانبر ۰٫۲۵۰ کیلوگرم هستند. اقلام `portion` همان لمس برای +۱ می‌مانند.

---

## [3.3.9] - متن پیامک فاکتور با لینک قابل‌لمس، بدون خط دامنه جدا - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Changed
- **قالب ذخیره‌شده پیامک فاکتور:** بعد از «کد اشتراک» خط «جزئیات فاکتور در سایت» می‌آید و سپس همان نشانی قابل‌لمس `https://{host}/orders?invoice={شماره}`. خط جداگانهٔ فقط دامنه (مثل `dev.otragh3.ir`) در متن ذخیره‌شده نیست. قالب Verify در پنل SMS.ir باید همین ساختار را داشته باشد تا پیامک روی گوشی هم همین باشد.

---

## [3.3.8] - ورود مستقیم وزن کیلوگرم در صندوق و سبد - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Fixed
- **ورود وزن دقیق برای `kg`:** در POS، سبد مشتری و ویرایش سفارش، مقدار کیلوگرم در فیلد اعشاری قابل تایپ است (`۳.۸۰۰`) و دکمه‌های +/− فقط میانبر ۰٫۲۵۰ کیلوگرم هستند، نه محدودیت روی مقادیر مجاز. وزن‌هایی مثل `0.075` / `1.125` / `2.400` معتبرند. بیش از ۳ رقم اعشار، صفر و منفی رد می‌شوند. `portion` همچنان فقط عدد صحیح است.

---

## [3.3.7] - بازگشت به فاکتور بعد از ورود از لینک پیامک - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Fixed
- **مقصد فاکتور بعد از ورود:** بستن مودال ورود دیگر مسیر `/orders?invoice=` را پاک نمی‌کند. مشتری واردنشده از لینک فاکتور به `/login?invoice=` می‌رود و بعد از ورود موفق همان فاکتور در حساب → سفارشات باز می‌شود. نشانی برگشت فقط شماره فاکتور معتبر است (بدون open redirect). `/login` فقط یک مودال ورود نشان می‌دهد (مودال حساب عمومی دیگر روی آن سوار نمی‌شود).

---

## [3.3.6] - مقدار کیلوگرم روی فاکتور و سفارش، نه تعداد قلم - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **واحد فروش روی هر ردیف سفارش:** `unit` روی `order_items` ذخیره می‌شود و در سفارش، فاکتور POS و جزئیات حساب مشتری برمی‌گردد تا مقدار کیلوگرم به‌صورت وزن (مثلاً `۲٫۴۰۰ کیلوگرم`) دیده شود، نه «۵ عدد» یا `۵×`.
- **کسر موجودی وزنی:** چند سفارش کیلوگرمی متوالی (مثلاً ۵ + ۲٫۴۰۰ + ۱٫۷۰۰ از ۱۰ کیلو) موجودی را به‌صورت وزن کم می‌کنند. `portion` همچنان فقط عدد صحیح است.

---

## [3.3.5] - واحد فروش در بک‌اند و مقدار اعشاری کیلوگرم - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **واحد فروش روی سرور:** فیلد canonical `unit` با مقادیر `portion` و `kg` روی اقلام منو ذخیره و برگردانده می‌شود. `sales_unit` فقط به‌عنوان alias در نوشتن پذیرفته می‌شود.
- **مقدار اعشاری کیلوگرم تا سه رقم:** موجودی روزانه، سبد مشتری، صندوق POS و اقلام سفارش برای `kg` اعشار می‌پذیرند (مثلاً `0.25` / `0.001`). `portion` همچنان فقط عدد صحیح است. جمع خط = قیمت واحد × مقدار، گرد شده به تومان صحیح.

---

## [3.3.4] - لینک فاکتور در پیامک مشتری به سفارش حساب کاربری - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **لینک مشاهده فاکتور در پیامک صورتحساب:** متن ذخیره‌شده پیامک فاکتور شامل نشانی ` /orders?invoice={شماره فاکتور} ` است. پس از ورود، حساب کاربری روی تب سفارشات باز می‌شود و همان فاکتور با جزئیات کامل نمایش داده می‌شود.
- **ادامه مسیر پس از ورود:** اگر مشتری وارد نشده باشد، لینک ابتدا ورود پیامکی را نشان می‌دهد و پس از تأیید به همان فاکتور برمی‌گردد. مشتری دیگر نمی‌تواند با تغییر شماره فاکتور در نشانی، سفارش شخص دیگری را ببیند.
- **قالب SMS.ir:** پارامتر Verify به نام `DOMAIN` (میزبان `APP_URL`) اضافه شد. به‌خاطر سقف ۲۵ نویسه مقدار پارامترها، قالب پنل باید حاوی `https://#DOMAIN#/orders?invoice=#PRICE#` باشد تا نشانی در پیامک واقعی قابل لمس شود.

---

## [3.3.3] - افزودن فیلد «واحد فروش/اندازه‌گیری» به مودال تعریف غذای جدید منو - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **افزودن فیلد واحد فروش/اندازه‌گیری به مودال تعریف و ویرایش غذای جدید:**
  - افزوده شدن فیلد انتخابی (Dropdown) «واحد فروش / اندازه‌گیری» با دو گزینه استاندارد و شفاف «عددی (پرسی/عدد)» و «کیلوگرم» (با قابلیت ثبت مقادیر اعشاری برای وزن‌های زیر یک کیلو مانند ۰.۲۵ یا ۰.۵ کیلوگرم، به جای شلوغ کردن فرم با واحد گرم).
  - مقدار پیش‌فرض فیلد روی گزینه «عددی (پرسی/عدد)» تنظیم شده است.
  - **تغییر پویای برچسب و راهنمای فیلد قیمت:** برچسب فیلد قیمت متناسب با واحد فروش انتخابی بلافاصله به «قیمت هر عدد (به تومان):» یا «قیمت هر کیلوگرم (به تومان):» تغییر می‌یابد.
  - **تغییر پویای برچسب و راهنمای فیلد موجودی روزانه:** متناسب با واحد فروش، فیلد موجودی به همراه گام‌های پیشنهادی اندازه‌گیری (گام‌های ۰.۲۵ یا ۰.۵ کیلوگرم برای کیلوگرم) نمایش داده می‌شود.
- **همگام‌سازی دوطرفه با API و لایه داده:**
  - اضافه شدن نوع داده `SalesUnit = 'portion' | 'kg'` و پیکربندی `SalesUnitConfig` به مدل داده `src/types.ts`.
  - پشتیبانی از فیلدهای `unit` و `sales_unit` در `ApiMenuItem` و نگاشت خودکار در `src/api/mappers.ts`.
  - ارسال واحد فروش در توابع ایجاد (`createMenuItem`) و ویرایش (`updateMenuItem`) به سرور.
  - نگهداری و بارگذاری واحد فروش هنگام ویرایش آیتم و ریست اصولی فرم هنگام انصراف یا ثبت موفق.
- **نمایش واحد فروش در جدول فهرست غذاهای منو:**
  - اضافه شدن نشانگر واحد فروش برای اقلام وزنی (مانند `/ کیلوگرم`) در ستون قیمت و ستون موجودی روز.

---

## [3.3.2] - همگام‌سازی فیلد جنسیت (Gender) در API مشتریان و استانداردسازی کد اشتراک - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Enhanced
- **همگام‌سازی کامل فیلد جنسیت (`gender: 'male' | 'female' | null`):**
  - گسترش تایپ‌های `ApiCustomer` و توابع تبدیل داده در لایه سرویس‌های کلاینت (`/src/api/adminCustomers.ts`, `/src/api/customer.ts`, `/src/api/session.ts`, `/src/api/types.ts`).
  - ارسال مقدار `gender` هنگام ایجاد یا ویرایش مشتری در پنل مدیریت (`AdminDashboard.tsx`).
  - ارسال و به‌روزرسانی `gender` در ویرایش پروفایل کاربری توسط خود مشتری (`PublicView.tsx`).
- **استانداردسازی نمایش کد اشتراک مشتری (`displaySubscriptionCode`):**
  - تعریف تابع کمکی `displaySubscriptionCode` در `src/utils.ts` با اولویت‌بندی هماهنگ با پنل ادمین (`customerCode` سپس `membershipCode`).
  - استفاده از تابع مذکور در بخش‌های منوی کاربری، هدر و پروفایل عمومی در `PublicView.tsx`.

---

## [3.3.1] - اصلاح نمایش تاریخ تولد و رفع برش تاریخ پیوستن در پرونده مشتری - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Fixed & Enhanced
- **رفع کامل برش و سه‌نقطه در تاریخ پیوستن پرونده مشتری (`Customer Detail Modal`):**
  - حذف کلاس‌های محدودکننده `truncate` و `overflow-hidden` از کارت تاریخ پیوستن در نمای موبایل.
  - اعمال `whitespace-nowrap` و متناسب‌سازی ابعاد فونت مونو اسپیس (`text-[10px] sm:text-xs`) به همراه بهینه‌سازی گپ ستون‌ها و پدینگ کانتینر جهت تضمین نمایش کامل و یکدست تاریخ و ساعت بدون ایجاد علامت سه‌نقطه (`...`).
- **اصلاح جهت‌گیری و برعکس‌شدگی تاریخ تولد مشتری (BiDi RTL Birthdate Fix):**
  - توسعه تابع کمکی `formatBirthDateDisplay` جهت تجزیه اجزای تاریخ تولد و نمایش طبیعی و رسمی آن در تقویم جلالی با ذکر نام ماه (نظیر «**۱۲ مرداد ۱۳۶۵**»).
  - تفکیک لیبل و مقدار تاریخ در المان‌های مجزا با جهت‌دهی دقیق `dir="rtl"` و ایزولاسیون استایل جهت جلوگیری از تداخل موتور دوزبانه مرورگرها.

---

## [3.3.0] - همگام‌سازی کامل API ادمین، اصلاح بارگذاری اقلام در ویرایش سفارش، زمان‌بندی رسمی ایران و بهبود گزارش صندوق - ۱۴۰۵/۰۶ (سپتامبر ۲۰۲۶)

### Added & Updated
- **اصلاح بارگذاری اقلام سفارش در مودال ویرایش (Edit Order Items Hydration):**
  - بازنویسی کامل متد `handleStartEditOrder` برای بارگذاری چندلایه‌ای اقلام سفارش: خواندن اولیه از آبجکت سفارش، بازیابی از استیت محلی `orders` و کش `localStorage`، و در صورت اتصال به API (`isApiConnected`) دریافت نسخه جامع و دسته‌بندی‌شده از اندپوینت `fetchAdminOrder(id)`.
  - اضافه شدن وضعیت انیمیشنی لودینگ (`editingOrderLoading`) همراه با اسپینر ظریف و متن وضعیت جهت جلوگیری از مشاهده صفحه خالی یا هشدار «اقلامی در فاکتور وجود ندارد».
  - پشتیبانی از نگاشت نامتقارن پاسخ سرور با انعطاف‌پذیری روی کلیدهای `items` ، `order_items` و `lines` در تابع `mapAdminOrder`.
- **همگام‌سازی پیش‌نمایش و چاپ فاکتور حرارتی (`handleOpenInvoice`):**
  - تضمین دریافت اقلام سفارش قبل از نمایش مودال چاپ فاکتور؛ بازخوانی از حافظه محلی یا استعلام از سرور در صورت خالی بودن لیست اقلام.
- **فرمت استاندارد تاریخ و ساعت به وقت رسمی ایران (Asia/Tehran):**
  - توسعه و پیاده‌سازی توابع `formatIranDateTimeParts` و `formatOrderDateTime` در `src/utils.ts` با پشتیبانی کامل از تقویم هجری شمسی، ارقام فارسی و انگلیسی، و فرمت‌های مختلف تاریخ ورودی (ISO UTC، رشته‌های شمسی).
  - اصلاح کارت «تاریخ پیوستن» در پرونده الکترونیکی و سوابق مشتری (`AdminDashboard`): تفکیک تاریخ و ساعت در دو سطر منظم بدون ایجاد سرریز، شکست نامنظم متن یا به‌هم‌ریختگی تقارن کارت‌های بالایی.
  - اعمال فرمت استاندارد تاریخ شمسی در جدول مشتریان CRM (`joinDate`).
- **فارسی‌سازی و بهینه‌سازی عناوین گزارش انتهای روز صندوق‌دار (EOD Report Polish):**
  - تغییر عنوان مودال از «گزارش انتهای روز صندوق‌دار (Z-Report)» به «گزارش انتهای روز صندوق‌دار».
  - تغییر عنوان دکمه چاپ از «چاپ گزارش (Z)» به «چاپ گزارش».
- **لایه سرویس‌های تعاملی REST API (`/src/api/*`):**
  - سازماندهی و اتصال کامل ماژول‌های `adminOrders.ts` ، `adminCustomers.ts` ، `adminOps.ts` ، `orders.ts` و `customer.ts` به کلاینت مرکزی `client.ts` با هندلینگ خطای استاندارد (`ApiError`) و CSRF.

---

## [3.2.0 - Router] - سیستم مسیریابی استاندارد و همگام‌سازی URL با مرورگر - ۱۴۰۵/۰۵

### Added & Updated
- **سیستم مسیریابی مدرن و سریع SPA (Client-Side Dynamic URL Routing):**
  - همگام‌سازی کامل آدرس مرورگر (URL Bar) با کلیه بخش‌های اپلیکیشن با استفاده از HTML5 History API و پشتیبانی از Hash fallback (`/` , `/login` , `/account` , `/orders` , `/admin/*`).
  - به‌روزرسانی زنده آدرس URL هنگام ورود به پنل مدیریت (`/admin`) و سوئیچ بین زبانه تب‌های ادمین (`/admin/pos` ، `/admin/customers` ، `/admin/menu` ، `/admin/sms` ، `/admin/settings` ، `/admin/history` ، `/admin/reports`).
  - تغییر پویای آدرس هنگام باز شدن مودال ورود (`/login`) و حساب کاربری مشتری (`/account` ، `/orders` ، `/club` ، `/addresses`).
  - پشتیبانی کامل از دکمه‌های بازگشت (Back) و جلو (Forward) مرورگر جهت بازگشت به صفحه یا تب قبلی بدون ریلود.
  - پشتیبانی از لینک‌دهی مستقیم (Deep Linking)؛ باز شدن مستقیم همان صفحه یا تب با وارد کردن یا رفرش آدرس مستقیم.
- **اصلاح چیدمان و راست‌چین‌سازی لیبل فرم‌های ورود، ثبت‌نام و پیامک یکبارمصرف (RTL Fix):**
  - تنظیم دقیق صفت `dir="rtl"` روی کانتینر اصلی مودال ورود و همه گروه‌های ورودی فرم.
  - راست‌چین‌سازی کامل تمامی لیبل‌ها (شماره همراه، رمز عبور، کد تایید ۴ رقمی، نام و نام خانوادگی، آدرس تحویل) به همراه آیکون‌های متناظر در سمت راست.

---

## [3.1.0 - Final] - بهینه‌سازی لحظه‌ای موجودی روزانه و به‌روزرسانی مستندات - ۱۴۰۵/۰۵

### Added & Updated
- **بازطراحی و بهینه‌سازی فرم ورود و ثبت‌نام (Auth Modal Flow):**
  - رفع مشکل عدم نمایش کد اشتراک کاربر بلافاصله پس از ثبت‌نام اولیه (همگام‌سازی فیلد `membershipCode` و `customerCode` در تمامی جریان‌های ثبت‌نام، ورود با رمز و SMS).
  - تغییر عنوان بخش عضویت به «ثبت نام در اتراق» و حذف متون راهنمای زیر عنوان.
  - حذف خط جداکننده (Border) بین هدر و بخش اصلی فرم برای یکپارچگی کامل ظاهر مودال.
  - مینیمال‌سازی هدر با لوگوی رسمی اتراق (`otragh.jpg`) و حذف متون اضافی.
  - نمایش اولیه فرم «ورود به حساب کاربری» با لینک مستقیم به ثبت‌نام جدید در پایین فرم.
  - تعبیه لینک‌های دوطرفه بین فرم ثبت‌نام و ورود، به‌همراه امکان ورود سریع با SMS.
- **محاسبه و کسر لحظه‌ای موجودی روزانه (Real-time Stock Allocation):**
  - کسر آنی موجودی روزانه (`dailyStock`) هنگام اضافه کردن غذا به سبد خرید در هر دو بخش سایت مشتری (`PublicView`) و صندوق‌داری ادمین (`POS / AdminDashboard`).
  - نمایش متحرک تعداد موجودی باقی‌مانده واقعی + تعداد رزرو شده در سبد خرید روی کارت‌های منو و مودال جزئیات محصول.
  - بازگشت و اصلاح فوری موجودی روزانه در صورت حذف اقلام یا انصراف/خالی کردن سبد خرید.
  - افزودن دکمه «خالی کردن سبد» به بخش صندوق POS جهت آزادسازی سریع موجودی‌های در حال ثبت.
- **پاکسازی کامل کد و ارتقای تایپ‌های TypeScript:**
  - حذف تمامی `console.log` و `console.error` غیرضروری در پروژه.
  - جایگزینی تمامی `any` type‌ها با تایپ‌های دقیق TypeScript (`User`, `Customer`, `Order`, `StoreSettings`, `HTMLImageElement`).
  - به‌روزرسانی نسخه پایگاه‌داده/LocalStorage همگام‌سازی به `v7_otragh_final`.
- **بهینه‌سازی کارایی و تصاویر (Image Optimization):**
  - تنظیم `loading="eager"` برای لوگوی هدر/ناوبری و نوار ادمین جهت بارگذاری آنی.
  - تنظیم `loading="lazy"` برای تمامی کارت‌های غذایی، عکس‌های مودال جزئیات، عکس‌های جدول مدیریت و فاکتور حرارتی.
- **سئو و متاتگ‌های پایه (SEO & Meta Tags):**
  - افزودن عنوان کامل به زبان فارسی، توضیحات متاسئو، کلمات کلیدی، متاتگ‌های OpenGraph (`og:title`, `og:description`) و `theme-color` استاندارد برند (`#D32F2F`) در `index.html`.
  - ایجاد فایل استاندارد `public/robots.txt` جهت هدایت موتورهای جستجو و محافظت از مسیر ادمین (`Disallow: /admin`).
- **مستندسازی کامل نهایی:**
  - به‌روزرسانی جامع `docs/CHANGELOG.md` شامل تاریخچه تمامی فازها.
  - به‌روزرسانی کامل `docs/WIKI.md` شامل لیست کامپوننت‌ها، مسیر مشتری (Customer Journey)، مسیر ادمین (Admin Journey) و نقشه راه تکمیلی (Roadmap).
  - به‌روزرسانی نهایی سند تعاملی `docs/WIREFRAME.html` تطبیق‌یافته با آخرین بخش‌های پروژه.

---

## [2.4.0] - فاز ششم: پیاده‌سازی کامل سیستم پیش‌سفارش (Pre-Order) - ۱۴۰۵/۰۴

### Added
- **مدل داده پیش‌سفارش (ADR-004):**
  - افزودن فیلدهای `isPreOrder` (بولین)، `preOrderTargetDate` (تاریخ شمسی تحویل) و `preOrderTargetSlot` (بازه زمانی تحویل) به مدل داده Order.
  - افزودن فیلد `dailyCapacity` (ظرفیت پذیرش سفارشات روزانه) به تنظیمات فروشگاه (StoreSettings).
- **تجربه کاربری مشتری (PublicView):**
  - نوار هوشمند وضعیت ظرفیت: در صورت تکمیل ظرفیت روزانه یا بسته‌بودن فروشگاه، بنر هوشمند تکمیل ظرفیت همراه با دکمه مستقیم ثبت پیش‌سفارش نمایش داده می‌شود.
  - انتخاب‌گر دوگانه نوع سفارش در سبد خرید: امکان انتخاب بین «سفارش همین الان» و «پیش‌سفارش برای روزهای آینده (تا ۳ روز بعدی)».
  - تقویم داینامیک انتخاب روز تحویل (فردا، پس‌فردا، ۳ روز دیگر) به همراه انتخاب بازه زمانی تحویل (۱۷:۰۰ الی ۱۸:۳۰، ۱۸:۳۰ الی ۲۰:۰۰، ۲۰:۰۰ الی ۲۱:۳۰).
  - نمایش مشخصات کامل پیش‌سفارش در فاکتور و مودال رهگیری آنلاین سفارش.
- **امکانات پنل مدیریت و گزارشات (Admin POS):**
  - افزودن فیلد تنظیم ظرفیت پذیرش روزانه در تب تنظیمات فروشگاه.
  - افزودن بخش «پیش‌سفارش‌های رزرو شده روزهای آینده» در تب گزارشات/داشبورد ادمین، دسته‌بندی‌شده بر اساس تاریخ تحویل جهت تدارک آشپزخانه و مواد اولیه.
  - افزودن فیلتر نوع سفارش (عادی / پیش‌سفارش) به همراه نشانگرهای بصری `📅 پیش‌سفارش` و تاریخ تحویل در جدول سوابق کل فروش.

---

## [2.2.0] - فاز چهارم: پیگیری زنده سفارشات و بهبودهای ریسپانسیو تبلت - 1405/04

### Added
- **پیگیری زنده سفارش (Live Order Tracking):**
  - بازطراحی مودال تایید سفارش در قالب سه لایه منظم (هدر ثابت، بدنه اسکرول‌شونده و فوتر ثابت).
  - طراحی استپر زنده متحرک (`pending` ➔ `confirmed` ➔ `completed`) با رنگ قرمز برند و افکت‌های پالس.
  - نمایش پیام‌های متنی پویای منطبق بر وضعیت‌های جدید سفارش برای ارتقای شفافیت روند تحویل.
  - نمایش خلاصه‌ی سفارش (شامل غذاها، مقادیر، هزینه کل و روش پرداخت) به علاوه آدرس و راه‌های ارتباطی با پشتیبانی در بدنه مودال.
  - قابلیت کپی کردن خودکار شماره فاکتور با طراحی مدرن.
- **ارتقای پنل سوابق خرید مشتریان:**
  - سفارشات فعال (`pending` و `confirmed`) به ابتدای لیست سوابق منتقل می‌شوند تا دسترسی سریع‌تر صورت پذیرد.
  - اختصاص نشانگر متحرک «در جریان» به فاکتورهای فعال و افزودن دکمه «مشاهده وضعیت» جهت بررسی زنده استپر پیگیری.
- **اتصال وضعیت به داده‌های واقعی (Real-time Local Sync):**
  - مودال تایید سفارش و رهگیری آن مستقیماً با آرایه کل سفارشات (`orders`) سینک شده است. هرگونه تغییر در وضعیت سفارش توسط ادمین در پنل POS فوراً روی صفحه مشتری منعکس خواهد شد.

### Fixed
- **اصلاح ریسپانسیو و چینش المان‌ها در تبلت:**
  - رفع مشکل شکست متن و دوتایی شدن خطوط در دکمه‌ها و فیلترهای کاتالوگ غذا و کارت سبد خرید در بخش POS ادمین.
  - رفع تداخل چینش فیلترهای CRM مشتریان (همه مشتریان، در خطر ریزش) و بهینه‌سازی فرم سرچ با گریدهای شناور.
  - رفع دوتایی شدن دکمه‌های پیامک گروهی و تنظیمات باز/بسته بودن فروشگاه با استفاده از `whitespace-nowrap` و تصحیح ارتفاع المان‌ها.
  - یکپارچه‌سازی ساختار دکمه‌ها و سایز فونت‌ها در تمامی بخش‌های مدیریت جهت تضمین پایداری بصری ۱۰۰٪ روی آی‌پد و تبلت‌ها.

---

## [2.1.0] - بهبود تعاملات و یکپارچه‌سازی منوی پروفایل و مودال‌ها - 1405/04

### Added
- **یکپارچه‌سازی منوی پروفایل کاربر (ProfileDropdown):** رفتار و ساختار منوی کشویی پروفایل در تمامی دستگاه‌ها (موبایل، تبلت و دسکتاپ) کاملاً یکسان شد. با حذف وابستگی به سایز پنجره، کاربران موبایل نیز مانند دسکتاپ مستقیماً به منوی کشویی هدر دسترسی دارند.
- **تفکیک و بهینه‌سازی دسترسی‌های منو:**
  - **نقش ادمین (Admin):** شامل هدر مشخصات و کد اشتراک غیرکلیکی، دکمه میانبر "پنل مدیریت" با آیکون چرخ‌دنده (Settings) (که متد `onEnterAdmin()` را اجرا می‌کند) و دکمه خروج قرمز رنگ (LogOut).
  - **نقش مشتری (Customer):** شامل هدر مشخصات و کد اشتراک غیرکلیکی، دکمه میانبر "سفارشات من" با آیکون ShoppingBag، دکمه "حساب کاربری" با آیکون User و دکمه خروج قرمز رنگ (LogOut).
- **قابلیت Backdrop Dismissal (بستن هوشمند مودال‌ها):** پیاده‌سازی مکانیزم واکنش‌گرا و ارگونومیک برای بستن تمامی مودال‌های برنامه با کلیک بر روی ناحیه بیرونی یا پس‌زمینه تاریک (Backdrop)، شامل:
  - مودال احراز هویت عمومی (AuthModal)
  - فاکتور حرارتی POS ادمین (ThermalInvoice)
  - مودال افزودن مشتری جدید در تب مشتریان
  - مودال سوابق خرید و پرونده الکترونیکی CRM مشتریان
  - مودال ثبت سریع مشتری جدید در بخش POS ادمین
  - مودال گزارش حسابداری انتهای روز (Z-Report / EOD)
  - مودال ویرایش سفارشات ثبت‌شده
  - مودال تایید حذف مشتری
  - مودال ویرایش جزئیات اطلاعات مشتری
  - مودال تایید ریست پایگاه داده کل سیستم
  - مودال تایید حذف فاکتور / سفارش
  - مودال افزودن یا ویرایش غذاها (Menu Items)
  - مودال تایید حذف غذا از منو

### Changed
- دکمه پروفایل هدر در نسخه موبایل به جای باز کردن مستقیم مودال حساب کاربری، منوی کشویی پروفایل را باز می‌کند تا تجربه لمسی و مدیریت حساب برای موبایل و دسکتاپ کاملاً متقارن باشد.

---

## [2.0.0] - فاز اول PublicView - 1405/04

### Added
- Navbar شفاف و sticky با backdrop-blur
- Hero section با CTA اصلی و Trust Badges
- Bottom Sheet برای جزئیات محصول روی موبایل
- Dropdown پروفایل کاربر با امتیاز، سفارشات و تنظیمات
- سبد خرید دو مرحله‌ای (Cart → Delivery & Payment)
- Toast notification برای افزودن به سبد بدون باز شدن خودکار
- آپلود عکس محصول در پنل ادمین (دوربین/گالری/URL)
- لینک‌های واقعی فوتر (واتساپ، اینستاگرام، تماس مستقیم)
- Design System یکپارچه با رنگ‌های برند

### Changed
- نام برند از "پاچینی اتراق ساری (برشته و سوخاری)" به "مرغ بریان اتراق ساری"
- سیستم وضعیت سفارش از ۵ مرحله به ۳ مرحله (confirmed/completed/cancelled)
- SMS فقط در لحظه تایید سفارش ارسال میشه (نه هر مرحله)
- فوتر یکپارچه شد، بخش Contact Section جداگانه حذف شد
- نقشه iframe حذف شد، جایگزین با لینک مستقیم Google Maps

### Removed
- بخش نظرات hardcode شده
- کدهای تخفیف placeholder (BERYOON1405 و غیره)
- خط کپیرایت شخصی از فوتر
- باز شدن خودکار سبد خرید بعد از افزودن آیتم

---

## [نسخه ۱.۳.۰] - ۲۰۲۶-۰۷-۰۵ (تغییرات اخیر و نهایی)

### اصلاحات رابط کاربری و ریسپانسیو (UI/UX Refining)
- **کاهش عرض سایدبار:** عرض سایدبار منوی مدیریت (Sidebar) برای بهینه‌سازی فضا و نمایش عریض‌تر جداول به `w-60` (۲۴۰ پیکسل) کاهش یافت.
- **اصلاح سوابق کل فروش:** اصلاح فیلدهای فیلتر زمانی، جستجوی پیشرفته و وضعیت‌های فاکتور به یک ساختار گرید چهارستونه پایدار و شکیل (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
- **کنترل اقلام سفارش در جدول:** فیلد مربوط به اقلام سفارش در جدول تاریخچه سفارشات به حداکثر عرض `140px` با خاصیت `truncate` مجهز گردید تا از کشیدگی افقی جدول جلوگیری کند و اسکرول چپ و راست در تمام صفحات به زیباترین شکل برطرف شود.

### اصلاح رفتار مودال‌های تو در تو (Nested Modals Logic)
- **رفع مشکل بسته شدن زنجیره‌ای مودال‌ها:** در بخش پرونده الکترونیکی مشتریان (CRM)، پیش از این با ویرایش یک سفارش قبلی و بستن یا ذخیره آن، تمام مودال‌ها (از جمله پرونده مشتری) بسته می‌شدند. این مشکل به طور کامل برطرف گردید. اکنون پس از ویرایش موفق یا انصراف فاکتور، پرونده و سوابق مشتری کماکان باز مانده و مدیر می‌تواند به کار خود ادامه دهد.
- **تراز لایه‌های نمایش (z-index):** با ارتقای لایه مودال ویرایش سفارش به `z-[60]` نسبت به پرونده مشتری (`z-50`)، تعامل چندلایه مودال‌ها به شکلی ارگونومیک و کاملاً حرفه‌ای بدون هرگونه تداخل بصری اصلاح شد.

---

## [نسخه ۱.۲.۰] - ۲۰۲۶-۰۷-۰۴

### بهبودهای عملکردی و منطقی
- **یکپارچه‌سازی سیستم حسابداری انتهای روز (Z-Report):** شبیه‌سازی سیستم بررسی دخل و تطبیق مانده واقعی صندوق با مانده سیستمی به همراه ثبت نام صندوق‌دار شیفت.
- **تکمیل باشگاه مشتریان:** امکان تخصیص خودکار امتیاز بر اساس الگوریتم خرید و کسر امتیازهای وفاداری به صورت داینامیک از مبلغ سبد خرید مشتریان.
- **بهینه‌سازی چاپ حرارتی:** افزودن کدهای CSS اختصاصی `@media print` جهت تنظیم خودکار عرض کاغذ فاکتور و پنهان‌سازی دکمه‌ها و عناصر ناخواسته در خروجی چاپگر.

---

## [نسخه ۱.۱.۰] - ۲۰۲۶-۰۷-۰۲

### امکانات پایه و توسعه اولیه
- **طراحی منوی عمومی (Public View):** پیاده‌سازی صفحه فرود و منوی آنلاین مشتریان با قابلیت جستجوی درجا، فیلتر دسته‌بندی‌ها و بخش سفارش آسان.
- **ایجاد سیستم سبد خرید:** سبد خرید پویا به همراه محاسبه خودکار سهم مالیات و عوارض، هزینه تحویل و آفر تحویل رایگان برای خریدهای بالای حد معین.
- **سامانه مدیریت (Admin POS):** پنل پیشرفته صندوق‌دار با امکان مدیریت محصولات، به‌روزرسانی لحظه‌ای قیمت‌ها، وضعیت موجودی انبار روزانه و مدیریت وضعیت سفارشات (تحویل شده، در حال پخت، لغو شده و غیره).


## Admin Dashboard All-Time Range — Issue #29 (2026-12-02)

- `GET /api/v1/admin/dashboard?range=all` now calculates lifetime sales, paid payments, customers, and top items server-side from the complete database dataset.
- The all-time window starts at the earliest relevant Order, Customer, or Payment timestamp; empty datasets resolve to the current instant.
- Dashboard range values are validated and documented; omitted range defaults to today, and date-based ranges use Asia/Tehran boundaries converted to UTC.
- The Admin UI now explicitly requests `range=all` and uses server values for all-time metrics/top items rather than summing the currently loaded orders. If the API fails, the UI warns that local values may be incomplete.


## Admin Orders API — Issue #27 (2026-12-02)

- Admin order list now eager-loads `items.options` and uses `id DESC` as a stable secondary sort key.
- List and summary share one validated filter builder; unknown query parameters are ignored.
- Date-only `from`/`to` filters use inclusive Asia/Tehran calendar days converted to UTC; exact date-time values remain supported.
- Added `GET /api/v1/admin/orders/summary`; count includes all matching orders, while monetary totals exclude cancelled and voided orders.
- OpenAPI and `docs/backend/ADMIN_ORDERS_API.md` describe filters, pagination, status/payment semantics, and timestamp fields.

## Admin Customer Search and Financial Totals — Issue #28 (2026-12-02)

- Added normalized customer search columns for names, Iranian phone numbers and customer codes, with a chunked backfill and model-save maintenance.
- Search normalizes Arabic/Persian letter variants, Persian/Arabic digits, ZWNJ/format characters, `0098`' phone prefixes and last-four-digit queries.
- Admin customer list/detail top-level `total_orders`' and `total_spent`' now derive from the live `CustomerFinancialSummary`' definition; sorting uses matching server-side subqueries.
- Pagination remains capped at 100; OpenAPI and customer search/financial-summary docs record the contract and the Staging database engine/collation verification gap.

## Payment Return URL Safety — Issue #115 (2026-12-02)

- Payment return URLs are restricted to the application origin or explicit host allowlist, exact `/orders` path and approved `invoice`/`orderId` query keys; external, protocol-relative and other paths are rejected.
- Active payment reservation reuse fills a missing return destination with the first accepted non-null URL and preserves it on subsequent retries.
- Callback redirect re-validates persisted URLs and falls back to the application-generated order result URL for legacy/invalid values.
- OpenAPI and `docs/payments/RETURN_URL_CONTRACT.md` document the policy; tests use mocked providers only.


## Staging Payment and SMS QC Policy — Issue #128 (2026-12-02)

- Owner decision: keep Staging payment entry points enabled for full owner-led QC; all three payment flags are explicitly true in the backend Staging build, which packages the SPA. The standalone historical `deploy/frontend` workflow remains unchanged and is not the confirmed Staging publisher.
- Zibal payment testing is Sandbox/mock only; no real-money charge, capture, refund or settlement is authorized.
- Preserve the existing working Staging SMS provider configuration; do not switch it to the fake driver or overwrite private credentials/templates.
- Controlled SMS QC is operator-initiated and limited to owner-controlled test numbers for transactional flows. No unsolicited customer sends or bulk/campaign sends are included.
- Production build, provider configuration, secrets and deployment remain separate and frozen.


## Snappfood payment policy clarification — 2026-12-02

- Owner clarified the actual business lifecycle: Admin identifies Snappfood orders with the existing flag; payment method is `online` with provider `Snappfood`; the invoice is Paid when the customer pays at order time.
- Snappfood's periodic merchant payout is not a second customer-payment event and does not require per-invoice Admin confirmation or reconciliation.
- ADR-019 is superseded for Snappfood POS. The proposed manual card-to-card confirmation implementation in PR #131 was closed without merge; Issues #130 and #132 were closed as not planned.
- Public customer Card-to-Card invoice-link receipt review remains a separate `pending_review` flow.
- No application code, database migration, historical ledger update, real payment, Staging deployment, or Production operation was performed by this documentation update. Production remains FROZEN / NO TOUCH.


## Staging runtime evidence and release baseline refresh — 2026-12-02

- Preserved the owner-reported 2026-12-01 Staging runtime identity/health verification as historical evidence, explicitly scoped to package `bd15bf2cc25448656458b057112fd8da852d8b36` / source `879680b7b3038b572d2ea131486b32ca5673ade6`.
- Current Develop after PRs #129/#134/#135 is `9b26ae4a754ed49ae8e3647803a7b2f0313e07e8`; current `deploy/staging` remains `f5229d19c58882a444b51ea32b587bbda7f8af09`, whose manifest source is `39b326690feca1e9cc8b03f81d476cf6f2890d34` (build run #46676382191).
- Develop is 57 commits ahead of the current Staging package source. Runtime identity and the exact-SHA DB preflight/owner approval must be reverified for any new package; historical PASS evidence does not transfer.
- No workflow dispatch, deployment, database, SMS, payment or Production action was performed. Production remains FROZEN / NO TOUCH.

## 2026-12-03 — Snappfood POS payment classification merged

- Merged PR #139 into develop (merge commit 63b332c7951352935e8dabce42a968812a022fc0; final PR head 3d27313447e66a4c6341d957efbd9f763d5c7f38).
- New Snappfood POS orders are recorded as payment_method=online, provider Snappfood, Paid at customer order time, with an immutable order-time source marker and idempotent/auditable payment creation.
- Historical Snappfood card_to_card records are not converted or backfilled. Public invoice-link Card-to-Card remains a separate pending_review flow.
- CI Run #47031543591 passed: frontend 110/110; backend 346 tests / 2,122 assertions; Pint, PHPStan, Type-check, production build, MySQL idempotency 4/22 and payment reservation concurrency 1/9.
- This is a Develop code merge only. No new Staging package/deployment or Runtime QC occurred; the recorded Staging package source remains 39b326690feca1e9cc8b03f81d476cf6f2890d34. Production remains FROZEN / NO TOUCH.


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


## Current integration checkpoint — 2026-12-03 10:44 UTC

This section supersedes earlier snapshots in this file where they conflict. It records GitHub state after the owner-approved merge of PRs #141, #142 and #143. It does not authorize deployment.

### Develop integration and exact-SHA CI

- Current `develop` HEAD: `b87f802e38b3e810347175eda225c35c4cb26826`.
- PR #141 (five-branch continuity/release documentation) merged at `885af86279bf81088e3911a35bc877864679a26f`.
- PR #142 (approved QR `/255` page/assets, release package inclusion and package smoke test; explicitly rejects retired `/256`) merged at `81770d0025c41f6608e1a3ee3b9f58e732e0d105`. Exact PR-head CI Run #47082780636 passed.
- PR #143 (non-deploying quality gate on relevant pushes to Develop) merged at `b87f802e38b3e810347175eda225c35c4cb26826`. Exact PR-head CI Run #47084345828 passed.
- The resulting Develop push triggered Run #47088578652 on exact HEAD `b87f802e38b3e810347175eda225c35c4cb26826`; final conclusion **SUCCESS**. Secret scan, PHP/Node setup, dependency installs, frontend type-check, 110 frontend tests, frontend production build, backend quality gates, MySQL/InnoDB idempotency/replay and payment-reservation concurrency gates all passed.
- PR #140 (stale documentation branch) was closed without merge as superseded. PR #32 remains the only open PR and is **BLOCKED — DO NOT MERGE** pending separate Main divergence reconciliation.

### Five canonical branch HEADs

| Branch | HEAD SHA | Current role/status |
|---|---|---|
| `develop` | `b87f802e38b3e810347175eda225c35c4cb26826` | Integrated code baseline; exact-SHA CI PASS |
| `main` | `694403f866bbee0032293e263c086481c1d423c3` | Main integration target; Frontend release CI currently fails audit |
| `deploy/frontend` | `bf0df69ced065935a4b543178c9c3fbc9203d709` | Historical Frontend artifact; not current Main |
| `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | Historical Backend Staging artifact; source `39b326690feca1e9cc8b03f81d476cf6f2890d34` |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | Historical Production artifact; **FROZEN / NO TOUCH** |

### Divergence and release evidence

- Develop vs Main: diverged; Develop is 597 commits ahead and Main is 11 commits ahead; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains blocked. Do not merge or force-update Main.
- Develop vs deploy/staging: diverged; Develop is 722 commits ahead and deploy/staging is 114 commits ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Do not merge histories or push directly; use the approved artifact workflow only.
- Develop vs deploy/production: diverged; Develop is 722 commits ahead and deploy/production is 103 commits ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. Production remains frozen.
- Main vs deploy/frontend has no common ancestor; treat deploy/frontend as an artifact branch, never history-merge it with Main.
- Staging manifest/run #46676382191 identifies historical source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain the current Develop integrations.
- Production manifest/run #44538795233 identifies historical source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; this is provenance only, not authorization.
- Current Main Frontend Run #46857761521 failed `npm audit --omit=dev` with 4 high and 1 critical findings; no newer Frontend artifact was published. Issue #144 tracks remediation.

### Remaining issue acceptance

The open issue inventory contains 32 issues including deferred #6. Excluding #6, 31 issues remain open; the code-vs-runtime split is:

- **Primarily Staging/runtime acceptance after implementation/CI:** #20–#23, #26–#31, #36–#37, #41–#43, #49–#51, #56, #79, #82–#83, #97, #109, #111, #114–#115, and #138. These are not to be reimplemented without a newly demonstrated code defect. Verify them on the exact new Staging runtime and close only with recorded evidence.
- **Release authority / full QC:** #33. It remains open until exact package provenance, read-only preflight, owner approval, deployment, runtime identity and the acceptance matrix are complete.
- **Repository governance:** #39. All five canonical branches currently report `protected=false`; an authorized repository owner/admin must configure and verify rulesets/required checks. CI PASS alone does not enforce protection.
- **Frontend release blocker:** #144. Resolve the 4 high / 1 critical production dependency findings, rerun Frontend CI on exact Main candidate and publish only through its separate approved pipeline.
- **Deferred:** #6 is excluded from this release by owner decision; no campaign/bulk SMS work or sending is part of this release.

### Non-core branch inventory

At this checkpoint GitHub lists 85 branch refs beyond the five canonical branches: 51 are heads of merged PRs (cleanup candidates), 32 are associated with closed-but-unmerged PRs (each needs supersession/unique-commit review), and 2 have no PR association (`fix/issue-109-checkout-validation-rebased-2026-12-01`, `review/zibal-core-f6d35e2`). The closed #140 branch is included among closed/unmerged refs. No non-core branch has been deleted in this checkpoint. Preserve all five canonical branches. Do not delete the 32 closed-unmerged or 2 unassociated refs until their unique work and references are audited.

### Release safety

No Staging workflow dispatch, package publication, cPanel poller deployment, read-only DB preflight, Runtime QC, migration, real payment, real SMS or Production operation occurred. The owner-provided cPanel inventory records an automatic Backend poller for `deploy/staging`; publication can trigger deployment. Prior approval for a different package SHA is not reusable. Build a new package from the exact current Develop SHA, verify manifests and package SHA, complete read-only preflight, and obtain owner approval bound to that exact package before any publication that can reach Staging. Production and `deploy/production` remain **FROZEN / NO TOUCH**.


## Current integration checkpoint — 2026-12-03 11:09 UTC

This checkpoint supersedes earlier dated snapshots above where they conflict. It records GitHub state after PR #147 merged and the post-merge Develop quality run completed. It does not authorize Staging or Production deployment.

### Five canonical branch HEADs

| Branch | HEAD SHA | Verified state |
|---|---|---|
| `develop` | `e03ee05f1a07203ec04409bc493a942cbefbb619` | Current Backend integration baseline; exact push CI Run #47092679795 SUCCESS |
| `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | Frontend dependency security fix merged; Frontend release run #47091869113 SUCCESS |
| `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | New Frontend artifact; manifest source `66e4bf1152ea36b46746a607532ce29e835c5ddd`, run #47091869113 |
| `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | Historical Backend Staging artifact; source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; does not include current Develop candidate |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | Historical Production artifact; source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; **FROZEN / NO TOUCH** |

All five canonical branches were checked and report `protected=false`. Issue #39 remains open for an authorized repository owner/admin to configure and verify rulesets and required checks. No protection settings were changed.

### Exact-SHA CI and dependency security

- PR #141 merged to Develop: five-branch continuity/release documentation.
- PR #142 merged to Develop: approved QR `/255` page/assets, release package inclusion and package smoke test; exact PR-head Run #47082780636 PASS. Retired `/256` remains excluded.
- PR #143 merged to Develop: non-deploying push-to-Develop quality gate; exact PR-head Run #47084345828 PASS.
- PR #145 merged to Develop: current release-readiness/issue matrix documentation snapshot.
- PR #146 merged to Main: production dependency remediation. Main Frontend Run #47091869113 SUCCESS on exact source SHA `66e4bf1152ea36b46746a607532ce29e835c5ddd`; type-check, build, cPanel packaging tests, production npm audit, package and publish all passed. Issue #144 is CLOSED.
- PR #147 merged to Develop: `ws@8.23.1` and production npm audit gate. Exact PR-head Run #47092170241 PASS; post-merge Develop push Run #47092679795 also **SUCCESS** on exact HEAD `e03ee05f1a07203ec04409bc493a942cbefbb619`. This includes frontend type-check/tests/build, backend quality, both MySQL/InnoDB gates and production npm audit.
- Main's patched production dependencies: `proxy-addr@2.0.8`, `body-parser@1.20.9`, `source-map-js@1.3.0`, `vite@6.4.6`, `ws@8.23.1`. Develop's outstanding `ws` advisory is now patched to `8.23.1`.

### PR and divergence status

- PR #32 is the only open PR: `develop` → `main`; **BLOCKED — DO NOT MERGE**. Current comparison: Develop 599 commits ahead, Main 12 commits ahead; merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. The 12 Main-only commits require dedicated reconciliation. Backend Staging can be prepared from Develop independently of PR #32.
- PR #140 is closed without merge as a stale documentation branch, superseded by PRs #141 and #145.
- Develop vs `deploy/staging`: Develop 724 commits ahead; Staging artifact branch 114 ahead; merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Develop vs `deploy/production`: Develop 724 commits ahead; Production artifact branch 103 ahead; same merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
- Main vs `deploy/frontend`: no common ancestor. Treat Frontend branch as artifact-only; never history-merge it with Main.

### Remaining open issue inventory

There are 31 open issues in total; excluding deferred Issue #6, **30 issues remain**:

- **Staging/runtime acceptance after implementation and CI:** #20–#23, #26–#31, #36–#37, #41–#43, #49–#51, #56, #79, #82–#83, #97, #109, #111, #114–#115, #138. These require evidence from the exact Staging runtime and must not be closed based on CI alone.
- **Release gate:** #33 remains open until the exact Backend package/manifest, poller control, read-only preflight, owner approval, runtime identity and complete QC matrix are satisfied.
- **Repository governance:** #39 remains open; all five canonical branches are currently unprotected.
- **Frontend security:** #144 is closed after the Main Frontend artifact release. It does not imply cPanel runtime deployment.
- **Deferred:** #6 remains excluded by owner decision; no bulk/campaign SMS work is in this release.

### Non-core branch cleanup inventory

GitHub currently lists 88 refs beyond the five canonical branches:
- 54 heads belong to merged PRs and are cleanup candidates after retention/reference checks. Merged PR numbers: #40, #44, #46, #64, #77, #78, #80, #81, #84–#96, #100–#107, #110, #112, #117–#127, #129, #134–#137, #139, #141–#143, #145–#147.
- 32 refs belong to closed-but-unmerged PRs and require unique-work/supersession review before deletion: #45, #47, #48, #52, #54, #55, #57, #59–#63, #65–#76, #98, #99, #108, #113, #116, #131, #133, #140.
- 2 orphan refs have no PR: `fix/issue-109-checkout-validation-rebased-2026-12-01` and `review/zibal-core-f6d35e2`.
- No non-core branch was deleted in this checkpoint. Preserve all five canonical branches. Do not delete the 32 closed-unmerged or 2 orphan refs until their work and references are audited.

### Staging release boundary

No Backend Staging workflow dispatch, package publication, cPanel poller action, read-only database preflight, Runtime QC, migration, real payment, real SMS or Production operation occurred. The owner-provided cPanel inventory records an automatic Backend poller for `deploy/staging`; publication can trigger deployment. Prior approval for a different package SHA is not reusable.

Next release candidate must be built from exact Develop SHA `e03ee05f1a07203ec04409bc493a942cbefbb619`. Verify its source/package identity in the generated manifests, confirm/temporarily control the poller, run the approved read-only preflight, and obtain owner approval bound to the exact package SHA before any publication. Then deploy to Staging, verify runtime identity and execute the full Issue #33 QC matrix. Production and `deploy/production` remain **FROZEN / NO TOUCH** until Staging PASS and a separate explicit Production approval.


## Final exact Develop source checkpoint — 2026-12-03 11:18 UTC

This correction supersedes the earlier Develop HEAD in the 11:09 UTC checkpoint above. PR #149 has now merged and the post-merge exact-SHA workflow completed successfully.

- Current `develop` HEAD and verified Backend Staging source candidate: `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`.
- Exact push CI Run #47094059125: **SUCCESS** on that exact SHA. Secret scan, frontend type-check, 110 frontend tests, frontend build, backend quality, both MySQL/InnoDB gates and production npm audit all passed.
- PR #149 merged at `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`; `docs/**` now triggers the same non-deploying quality gate so future documentation changes are checked on exact SHAs.
- Main remains `66e4bf1152ea36b46746a607532ce29e835c5ddd`; Frontend artifact remains `970bd6b177375ca8bc548126e2073ac0c69e7460`, source-bound to Main and Run #47091869113.
- Staging remains historical at `f5229d19c58882a444b51ea32b587bbda7f8af09`, source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not contain this candidate.
- Production remains historical at `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`, source `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`; **FROZEN / NO TOUCH**.
- Open issues: 31 total including deferred #6; 30 remain when #6 is excluded. Open PR: #32 only, still BLOCKED — DO NOT MERGE. Issue #144 is closed; #33 and #39 remain open.
- Non-core branch inventory at this checkpoint: 90 refs (56 heads of merged PRs, 32 heads of closed-unmerged PRs, 2 orphan refs). No non-core ref has been deleted.

No Backend Staging workflow dispatch, artifact publication, cPanel poller operation, read-only preflight, runtime QC, migration, real payment/SMS or Production operation occurred. Before Staging publication, verify the package manifest and package SHA for source `aef7c74ba313b76fe3b15e57e1c16307fb5f16e7`, control the automatic cPanel poller, run the approved read-only preflight, and obtain owner approval bound to the exact package SHA. Then execute Issue #33's Staging runtime identity and QC matrix. Production remains FROZEN / NO TOUCH.

## 2026-12-05 — Admin browser tab strip vertical alignment (Issue #185)

- Added a regression contract requiring the Admin browser-style tab strip and tab items to remain vertically centered at fixed heights while retaining horizontal scrolling.
- Replaced bottom alignment with vertical centering for the fixed-height tab strip and horizontally scrollable tab list; removed the extra top padding that reduced the available tab-list height.
- Locked each tab to a 36px height and removed the active-tab negative bottom margin so the active item cannot sit on a different vertical baseline.
- Vertically centered the adjacent new-tab/actions controls.
- No routing, tab lifecycle, API, database, or deployment behavior changed.
- Staging visual verification is still required with 1, 5, 6, 7, 8, and at least 10 open tabs at desktop and narrower supported viewport sizes. This changelog entry records the code change, not a Staging PASS.


## Release execution checkpoint — 2026-12-07 19:50 UTC

### Current repository and CI state
- User explicitly clarified on 2026-12-07: Production may be deployed only after final Staging testing and QC, and only after a separate, explicit instruction from the user. No earlier request is authorization to deploy Production. Production remains FROZEN / NO TOUCH.
- Develop at latest verified checkpoint: `b5ff7dc208e99c29c63ac8ff354c016964d6e560` (Backend quality run #47905011196 SUCCESS).
- Original mixed-scope PR #218 is superseded for the code change and must not be merged. Clean code-only PR #220 is OPEN at head `3096d1df56058a333fc5019be3cdffd089850b65`; its exact-head CI result is pending. PR #219 contains the release-gate documentation updates.
- The previous mixed-scope PR #218 had a corrected exact-head Backend quality run #47904699811 SUCCESS, but it included stale/overlapping documentation changes and was not merged. The same four code/test files were isolated into clean PR #220; its exact-head CI must pass before merge. The old failure #47903421334 applies only to its earlier head.
- Current Staging artifact branch: `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e`; manifest source `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21`; build run `47888102570`. It does not contain PR #218 or subsequent Develop changes.
- Production artifact branch remains `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` (published source recorded in commit message: `e35f414e28cd2dc01d9d5fb68fc13e8926908ca6`). No Production branch, cPanel configuration, database, or runtime action has been performed.

### Staging release gates still required
- The official `.github/workflows/backend-cpanel.yml` is manual and only runs when dispatched from `develop`. It builds/tests, packages and fast-forwards `deploy/staging`; it is not safe to publish before exact-head CI is green.
- Per the existing owner access guide, the cPanel owner must control only the known Staging backend poll/deploy Cron (row 1) before dispatch, preserving its original command and schedule; do not touch Scheduler, Queue, or Production Cron.
- After packaging, verify both manifests, exact source SHA, package SHA and build run. Then run the two approved read-only Staging payment consistency queries and require both counts to be zero. Owner must bind private Staging shared `.env` approval to the exact new 40-character package SHA. Restore the Staging poller to its original schedule.
- Verify the live active release marker, cache-busting `/release.json`, `/up`, `/api/v1/meta`, Cache-Control behavior and exact served SPA assets. The connected web reader cannot access the Staging endpoints; do not claim independent live verification.
- Full product QC is not complete: latest authoritative matrix records desktop/laptop QA PENDING; payment charge/callback/server verification/settlement/reconciliation NOT TESTED; one unreproduced session anomaly. The matrix also keeps issue-specific behavior open pending exact-release acceptance. Do not equate prior mobile smoke or Admin auth E2E with full product acceptance.
- Use sandbox/mock payment only. No real charge, refund, settlement, bulk SMS or customer messaging. Any real transactional SMS needs separate explicit approval for each test.

### Production promotion gates
- `.github/workflows/promote-production.yml` is manual and requires the exact 40-character `deploy/staging` package SHA. `ops/ci/promote-backend-production.sh` rejects a SHA not reachable from `deploy/staging`, a missing manifest, or a non-fast-forward promotion.
- Production deployment is NOT authorized by the current instruction. Even after Staging QC passes, do not promote or deploy Production until the user gives a separate, explicit go-ahead for Production.
- After promotion, the Production cPanel deploy process is separate and uses `ops/cpanel/production-deploy.env` (private owner-managed configuration). Verify Production release identity and health, smoke-test only approved non-destructive flows, and monitor. Do not copy Staging secrets or edit Production Cron without identifying the exact deployment gate and preserving the original configuration.

### Current disposition
**BLOCKED — NOT READY TO DEPLOY STAGING OR PRODUCTION.** First obtain green exact-head Backend quality CI for PR #218, merge only after that result, verify post-merge Develop CI, then complete owner-controlled Staging package/preflight/approval/runtime/QC. Production follows only after complete Staging acceptance and exact-SHA promotion.


### Backlog disposition and full triage report — 2026-12-14
- Historical Issue #39 (branch protection) closed as not planned under the current GitHub Free plan; branch protection remains disabled and the governance exception remains documented. This is not a claim of enforcement.
- Historical Issue #56 (customer Zibal/card-to-card choice) closed as not planned for the current release because card-to-card is deferred; the existing implementation remains outside this stabilization scope.
- Detailed mapping, confirmed findings, risk boundaries and release gates: docs/reports/2026-12-14-owner-bug-stabilization-triage.md.


## [Unreleased] — Admin/Finance Sprint & Regression update — 2026-12-30
- Added canonical progress and regression report: `docs/admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md`.
- Tracked 12 Admin/Finance workstreams with an estimated 47.5% overall implementation progress; evidence-backed acceptance is approximately 40%, not complete.
- PR #383 merged receipt idempotency foundation. PR #387 is the active consolidated implementation (OPEN/DRAFT); #353 is closed without merge; #380 remains an older unmerged documentation snapshot.
- Exact-head Backend quality run #52617793703 passed all 22 steps on assessed code SHA `c535f3496aaa35c5c513252e52edd26c247f2ca3`. Staging Admin SPA harness syntax passed in #52617793589, but authenticated Staging Chromium/Firefox E2E was SKIPPED.
- Remaining major work: settled invoice adjustment ledger (#360), RBAC (#372), shift/Z-report (#373), refund-vs-void ledger (#376), legacy receipt reconciliation and completion of customer, campaign, reorder, workspace and scroll acceptance.
- No merge or deployment is claimed. Production remains frozen; no real SMS, payment, refund or Production data mutation was performed.


## [Unreleased] — Sprint/Regression correction — 2026-12-30
- Updated overall 12-workstream implementation estimate to **46.7%** (earlier 47.5% snapshot superseded); evidence-backed acceptance remains about 40%.
- #374 now 50% after demo-mode unknown-gender reset + regression test. #378 now 45% after finding fulfillment metadata is not fully round-tripped by API/backend; reorder now fails closed when delivery type or packaging is unknown.
- Exact assessed code SHA `55a5a98ed47c758ff57dc488d2c596e69890d978`: Backend quality #52630745161 PASS 22/22; SPA harness #52630745195 syntax PASS; authenticated Staging E2E SKIPPED.
- Canonical report: `docs/admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md`.


## 2026-12-30 — Admin/Finance exact-head CI confirmation

- Verified PR #387 head `f1339d6f45b1eeeb56abb3175310b91ccd864373`: Backend quality run #52631769767 passed all 22 quality steps.
- Staging Admin SPA run #52631769811 succeeded with E2E harness syntax validation passing; authenticated Chromium/Firefox Staging E2E was skipped because PR context has no Staging credentials.
- No merge, Staging deployment, Production deployment, or Production mutation. Sprint 0 remains unaccepted; Production remains frozen.
- Next: complete #378 fulfillment metadata API/persistence round-trip and regression, then #269 independent POS-tab browser coverage and financial reconciliation #270/#367.


## [Unreleased] — POS fulfillment and Admin scroll regression — 2026-12-30

- PR #390 merged at `56df3725c2e0861827957762fe5a83abfbf3e722` after exact-head Backend quality PASS (#52701856853); POS delivery/packaging snapshot persistence is in develop.
- #378 remains open; PR #392 adds API create/persistence regression coverage; exact-head CI #52702346037 passed and it merged at `f52fa382a795be1d660368be27b91dacf8ef796f`.
- #381 root cause was a test checking document scrolling instead of the Admin page shell. PR #391 updates the test to check <main> and reacquire live geometry; exact-head CI #52702478930 passed and it merged at `7130b5e5b2d614f029ccfee3985e2ded5072e37e`. Post-merge Backend quality #52702880867 is in progress. Trusted Staging Admin SPA E2E #52702880862 failed only at Firefox desktop horizontal mouse-drag after Chromium desktop/mobile table checks and Chromium authenticated Admin login passed; PR #395 updates the Firefox interaction path.
- No Staging release/deployment or Production mutation.


## 2027-01-01 — RBAC capability manifest

- PR #527 merged at `af24112c3e7d146452a0192f27b9cdecb9aadb5b`. Exact-head Backend Quality #53189103980 and Browser E2E #53189103902 passed; post-merge Backend Quality #53195028903 and Browser E2E #53195028932 passed. Credentialed Staging verification was skipped; no Staging acceptance is claimed.
- PR #528 adds a read-only `GET /api/v1/admin/capabilities` manifest for one explicitly selected active business membership. It returns only recognized role and canonical permission keys for that membership; no other business membership is exposed.
- `EnsureActiveBusinessMembership` establishes active business context. `BusinessMembership::hasPermission()` now rejects unknown role and permission keys by default.
- Test-first evidence: test-only SHA `2343f57aad363a02d6f8e7302f5b988c93447a18` failed four new assertions as expected (three route 404s and unknown-role permission bypass); 561 existing tests passed (3,826 assertions).
- PR #528 remains Draft pending exact-head Backend Quality, Browser E2E, second-pass review, merge and post-merge gates. No UI integration, Owner bootstrap, data migration/backfill, Staging/Production deployment or real-world side effect.


## 2027-01-01 — RBAC capability manifest merged

- PR #528 merged to Develop at `199cea6ede2d356cb224952e8918a61ffd86beb6`.
- Exact PR head `264e0d1726570983b242bf76880f21978854efaa`: Backend Quality #53197226210 PASS (565 tests / 3,847 assertions; all MySQL/InnoDB gates and dependency audit passed); Local Admin SPA Browser E2E #53197226247 PASS in Chromium and Firefox, full profile, zero independent failures.
- Second-pass review #6585958539 recorded with no blocking finding.
- Post-merge Backend Quality #53197859985 and Browser E2E #53197859906 are in progress at this snapshot.
- Read-only `GET /api/v1/admin/capabilities` exposes schema version 1 and only the canonical roles/permissions of the caller's explicit active business membership. Unknown role/permission keys fail closed.
- No UI integration, Owner bootstrap, legacy-user mapping, migration/backfill, Staging/Production release or real payment/SMS operation. Issue #372 remains open.
