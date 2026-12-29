# ممیزی جامع پنل مدیریت Otragh و نقشه ارتقای تجربه مالی/عملیاتی

- تاریخ شروع ممیزی: 2026-12-29
- وضعیت: **PRELIMINARY AUDIT — IN PROGRESS**؛ این سند گزارش یافته‌های تأییدشده اولیه و چارچوب ممیزی است، نه اعلام تکمیل کل ممیزی.
- مخزن: `telar-lab/otragh`
- مرجع پیگیری: [Issue #352](https://github.com/telar-lab/otragh/issues/352)
- معماری مالی بلندمدت: [Issue #364](https://github.com/telar-lab/otragh/issues/364)
- بازاریابی و پیامک: [Issue #358](https://github.com/telar-lab/otragh/issues/358)
- ثبت مجدد فاکتور: [Issue #357](https://github.com/telar-lab/otragh/issues/357)

## 1. وضعیت نسخه‌ها و کنترل انتشار

در زمان ثبت این سند:
- `develop`: `213affba02802457b395f6a25ce57bb5f3871bbb`
- `deploy/staging`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`
- `deploy/production`: `3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`
- هر دو package branch به یک package commit اشاره دارند؛ manifest آن‌ها Source SHA قبلی `d00fe3924e74dfe21c14129ae89a64cd772fa9f2` را ثبت می‌کند.
- CI registry blocker با PR #361 رفع شد: registry host به Docker Hub رسمی تغییر کرد، اما digest دقیق MySQL 8.4 ثابت ماند. [Run #52571056626](https://github.com/telar-lab/otragh/actions/runs/52571056626) تمام مراحل Backend quality، frontend typecheck/tests/build، MySQL/InnoDB idempotency و concurrency و Admin session persistence را SUCCESS اجرا کرد.
- بسته اول اصلاحات محصول در PR Draft [#353](https://github.com/telar-lab/otragh/pull/353) روی شاخه `fix/admin-ux-financial-entry-touch-scroll` در حال توسعه است؛ آخرین SHA هنگام ثبت سند: `e63d7bdee7c6edf53449f1154727992d3f1b4800`. تا پایان exact-SHA CI، تست‌های رفتاری و review مستقل، ادغام نشود.
- **Staging و Production هنوز تغییر نکرده‌اند.** هیچ DB write، migration، backfill، SMS واقعی، پرداخت/Refund واقعی یا عملیات cPanel انجام نشده است. Production و `deploy/production` FROZEN / NO TOUCH هستند.

## 2. نقشه ماژول‌های موجود

### 2.1 رابط Admin

هسته رابط در `src/components/AdminDashboard.tsx` است و بخش‌های اصلی فعلی:
1. Dashboard / گزارش‌های روزانه و بازه‌ای
2. POS / ثبت سفارش و فاکتور
3. مدیریت مشتریان و پرونده مشتری
4. سوابق و فیلتر فروش / فاکتورها
5. منو و آیتم‌های غذا
6. بازاریابی/کد تخفیف/پیامک (مسیر فعلی در UI با `coupons` شناخته می‌شود؛ `sms` alias قدیمی است)
7. باشگاه مشتریان
8. لاگ‌های فنی
9. تنظیمات فروشگاه

اجزای مستقل مهم:
- `AdminTableScroller`
- `CustomerReceiptsPanel`
- `AdminDiscountCodes`
- `AdminClubPanel`
- `AdminDebugLogs`
- مودال‌های فاکتور، مشتری، پرداخت کارت‌به‌کارت، لینک پرداخت، چاپ و POS Workspace

### 2.2 دامنه Backend

Controllerهای Admin شامل Account، AuditLog، Consent، Coupon، Customer، CustomerReceipt، Dashboard، DiscountCode، Inventory، LegalDocument، Media، MenuCategory، MenuItem، Order، PrelaunchReset، Report، RetentionPolicy، Shift، SmsCampaign، SnappFoodDiscount و StoreSetting هستند.

Services اصلی شامل:
- OrderService، CustomerFinancialSummary، CustomerReceiptService
- PaymentService، PaymentLinkService، ZibalPaymentProvider
- CouponCampaignService، SmsCampaignService، SmsIrProvider، InvoiceSmsService
- InventoryService، MenuCatalogService، ShiftService، ReportService، DashboardService
- ClubEnrollment/Referral/Voucher/Review/MenuAssistant
- AuditLogger، LegalDocumentService، RetentionService

## 3. یافته‌های قطعی و رگرسیون‌های گزارش‌شده

### 3.1 اسکرول و جدول‌ها

Develop فعلی در `src/index.css` برای `.admin-data-table-scroll` از `max-height: min(65vh, 42rem)`، `overflow-y: auto` و `overflow-x: hidden` استفاده می‌کند. این ساختار عمودی را در یک viewport داخلی حبس می‌کند و اسکرول افقی را به rail جداگانه بالای جدول محدود می‌سازد. روی موبایل swipe مستقیم روی خود جدول در دسترس نیست.

اصلاح مورد انتظار:
- vertical scrolling طبیعی در document؛ جدول نباید nested vertical scroller داشته باشد، مگر در dropdown/modal مشخص و با دلیل.
- horizontal native pan روی خود جدول در موبایل، همراه با rail بالایی برای desktop.
- page size شفاف ۱۰ ردیف در مشتریان، سوابق فروش و فهرست‌های گزارشاتی که ماهیتاً لیستی‌اند.
- sticky header فقط در صورتی حفظ شود که با scroll container جدید رفتار درست داشته باشد.
- touch gesture، wheel، keyboard، focus، RTL و صفحه‌بندی E2E جداگانه تست شوند.

PR #353 در حال تغییر `AdminTableScroller`، ارتفاع جدول و page size است؛ تست‌های فعلی عمدتاً source/CSS assertions هستند و هنوز جای تست واقعی touch-drag در browser وجود دارد.

### 3.2 سوابق فروش و پرونده مشتری

- در جدول سوابق فروش لینک «پرونده و فاکتورهای مشتری» زیر نام مشتری تکراری است؛ پرونده مشتری باید محل اصلی تاریخچه کامل باشد و از سوابق فروش فقط deep-link کوتاه/دکمه اقدام لازم ارائه شود.
- page size فعلی Develop مشتریان ۲۰ و سوابق فروش ۱۵ است؛ با انتظار مالک برای ۱۰ ردیف در هر صفحه سازگار نیست.
- جدول سوابق فروش باید ستون‌های ضروری تصمیم روزانه را نگه دارد؛ اطلاعات جزئی مانند ریزاقلام، تخصیص دریافت و Audit در drawer/row expansion نمایش داده شود تا جدول عریض و غیرقابل استفاده نشود.
- پرونده مشتری باید نمای 360 درجه باشد: اطلاعات هویتی و تماس، آدرس‌های متعدد، notes، رضایت بازاریابی، خلاصه خرید، فاکتورها، دریافت‌ها، مانده، سن بدهی، وفاداری و timeline.

### 3.3 دفتر دریافت، تسویه و واحد پول

CustomerReceiptService دریافت‌ها را immutable ثبت می‌کند، مبلغ را به فاکتور تخصیص می‌دهد و برگشت را با reversal ثبت می‌کند؛ رسید و تخصیص نباید حذف یا خاموش بازنویسی شوند.

علت محتمل رگرسیون دکمه تأیید:
- UI مبلغ را با واحد نمایشی ریال یا تومان دریافت می‌کند.
- API و دفتر مالی مبلغ canonical را به تومان نگه می‌دارند.
- مقایسه مبلغ نمایشی ریال با مانده API تومان باعث می‌شود مبلغ درست واردشده از مانده بیشتر تشخیص داده شود و دکمه غیرفعال بماند.
- PR #353 تابع `parseCustomerReceiptAmount` را برای تبدیل واحد و پشتیبانی ارقام فارسی/عربی اضافه کرده است؛ تست‌های ۱۳۰۰۰ ریال → ۱۳۰۰ تومان و ورودی تومان لازم‌اند.
- گزارش «Staging درست / Production نادرست» علاوه بر تبدیل واحد نیازمند مقایسه runtime/config و تست داده مصنوعی است؛ بدون mutation داده Production.

### 3.4 ویرایش فاکتور تسویه‌شده

`OrderService::adminUpdate()` تغییرات مالی را با `isInvoiceEditable()` محدود می‌کند؛ مسیر فعلی اصلاحات غیرمالی Auditدار را از تغییرات مالی جدا کرده است.

قاعده نهایی:
- تمام فاکتورها در هر وضعیت باید مسیر اصلاح اطلاعات غیرمالی با reason، optimistic version و audit داشته باشند.
- تغییر مبلغ/اقلام فاکتور تسویه‌شده نباید Payment/Receipt/Allocation قبلی را بازنویسی کند.
- اصلاح مالی از Adjustment، Credit Note یا Debit Note مستقل و immutable انجام شود؛ اثر آن روی مانده، سود، گزارش و دفترکل روشن باشد.
- فاکتور void/cancelled/closed-period باید با مجوز و دلیل ویژه اصلاح شود؛ هیچ عملیات مالی بدون preview و audit انجام نشود.

### 3.5 ثبت مجدد فاکتور و POS Workspace

- ثبت مجدد باید از سفارش مبنا یک Draft مستقل بسازد؛ فاکتور قبلی، Payment، Receipt، Allocation، settlement و idempotency key قبلی نباید به سند جدید منتقل شوند.
- PR #353 ترتیب focus کردن POS و سپس اعمال سبد را اصلاح می‌کند تا restore تب قدیمی، سبد تازه را overwrite نکند.
- Review فعلی نشان داده mapping اولیه فقط menuItemId/name/price/quantity/unit را کپی می‌کند و delivery را به pickup، fee را صفر و packaging را none می‌کند. گزینه‌های هر آیتم، note، delivery type/address note و packaging باید در مدل فعلی بررسی شوند؛ هر داده عملیاتی معتبر باید حفظ و قیمت/موجودی دوباره اعتبارسنجی شود.
- Issue #269 قبلاً جداسازی draft هر POS instance را پیاده کرده، اما بازگردانی فهرست تب‌ها و Draftهای دوم به بعد پس از Refresh هنوز پذیرش E2E لازم دارد. sessionStorage هر instance به‌تنهایی اثبات نمی‌کند که tab registry بعد از refresh بازیابی می‌شود.

### 3.6 بازاریابی، کمپین، تخفیف و پیامک

نام پیشنهادی ماژول سطح اول: **«بازاریابی و کمپین‌ها»**؛ بخش‌های داخلی:
1. کمپین‌ها (SMS، پیشنهاد، پیام بدون کوپن یا با کوپن)
2. کتابخانه قالب‌های پیام
3. کدهای تخفیف و پیشنهادها
4. تاریخچه ارسال و وضعیت تحویل

Campaign Name و Template Name مستقل‌اند. قالب باید نام، دسته/مناسبت، متن، متغیرها، نوع استفاده، preview، وضعیت فعال/آرشیو و امکان ویرایش داشته باشد. کمپین باید wizard با هدف، مخاطب، کانال، کوپن اختیاری، preview، برآورد گیرنده/هزینه، ارسال آزمایشی، زمان‌بندی، تأیید و history باشد.

#### مسیر فعلی SMS.ir
- کمپین بازاریابی از SMS.ir Bulk با `SMSIR_LINE_NUMBER` و متن کامل استفاده می‌کند؛ برای این مسیر، Verify template لازم نیست.
- OTP و پیامک فاکتور از SMS.ir Verify و Template ID مجزا استفاده می‌کنند.
- پارامتر `smsirTemplateId` در مسیر bulk پذیرفته می‌شود ولی در payload bulk استفاده نمی‌شود؛ قالب داخلی Otragh معادل template تأییدشده SMS.ir نیست.
- UI فعلی مسیر کمپین را «Bulk تبلیغاتی» می‌نامد، اما طبقه‌بندی واقعی خط باید از تنظیمات حساب SMS.ir تأیید شود؛ Secret یا شماره خصوصی در مستندات ثبت نشود.

#### رضایت و لغو عضویت — blocker ارسال واقعی
- Customer فیلدهای `sms_marketing_consent_at`، `sms_marketing_opt_out_at` و `sms_marketing_consent_source` دارد.
- `ClubSmsService::canSendMarketing()` به‌درستی consent non-null و opt-out null را می‌خواهد.
- `SmsCampaignService::recipientsQuery()` و `CouponCampaignService::recipientsQuery()` باید همین شرط مثبت رضایت را enforce کنند؛ فیلتر opt-out به‌تنهایی کافی نیست.
- OrderService در checkout فقط `online_order_terms` را در CustomerConsent ثبت می‌کند؛ این به معنی رضایت پیامک بازاریابی نیست.
- فرم‌های ساخت/ویرایش مشتری در Admin وضعیت رضایت/لغو را به‌صورت واضح نمایش نمی‌دهند.
- هیچ SMS واقعی تا زمان اصلاح backend consent gate، opt-out suppression، history و تست سه حالت consented/no-consent/opt-out مجاز نیست.

### 3.7 گزارش‌ها و Dashboard

- Dashboard باید خلاصه تصمیم‌گیری باشد، نه محل تکرار تمام داده‌های عملیاتی.
- هر KPI باید drill-down به گزارش و سند منبع داشته باشد.
- فروش ناخالص، تخفیف، فروش خالص، مبلغ وصول‌شده، مانده مطالبات، برگشت، ابطال، روش پرداخت، کانال فروش و سود باید جدا باشند؛ «فروش» و «وصول» مترادف نیستند.
- گزارش Top items باید ۱۰ ردیف در هر صفحه و فیلتر تاریخ/مرتب‌سازی پایدار داشته باشد.
- feedback/reviews list فعلی یک nested scroll مستقل دارد و باید تعیین تکلیف شود (pagination یا ارتفاع طبیعی).
- جدول recent orders از wrapper افقی جداگانه استفاده می‌کند؛ touch pan باید در موبایل تست شود.
- گزارش‌های مالی و عملیاتی از هم تفکیک شوند: فروش/وصول/مطالبات/سود، موجودی/ضایعات، شیفت/صندوق، مشتری/وفاداری.

### 3.8 منو، موجودی، باشگاه مشتریان، تنظیمات و لاگ

- منو/آیتم‌ها: نام، دسته، قیمت، واحد، وضعیت فعال/ناموجود، تصویر، گزینه‌ها و تغییر قیمت باید با یک منبع داده واحد و اعتبارسنجی سمت سرور مدیریت شوند.
- Inventory: موجودی، گردش، مصرف، ضایعات و تعدیل باید از فروش و خرید قابل ردیابی باشند؛ موجودی منفی و اختلاف شمارش باید سیاست روشن داشته باشند.
- باشگاه مشتریان: enrollment، QR، referral، voucher، review request و offer در حال حاضر کنار Campaign/Coupon قرار دارند؛ مرز وفاداری در برابر بازاریابی باید در IA روشن شود.
- تنظیمات فروشگاه: وضعیت سفارش‌گیری، نام، تلفن، ساعت، آدرس، واحد نمایش پول، بسته‌بندی و هزینه ارسال در یک فرم است؛ این‌ها به بخش‌های هویتی، سفارش‌گیری و قیمت‌گذاری تفکیک شوند.
- Prelaunch Reset در UI تنظیمات دیده می‌شود؛ Backend آن را در Production مسدود می‌کند و به admin، تأیید RESET/ریست، backup acknowledgement و idempotency نیاز دارد. UI باید در Production غیرفعال/پنهان و scope محیط را شفاف کند.
- Debug Logs برای کاربر عملیاتی/حسابدار نیست؛ به بخش تشخیص سیستم با مجوز محدود منتقل شود.
- Audit Log، Consent، Retention و Legal Documents در Backend وجود دارند؛ باید مشخص شود چه بخشی از UI برای مالک/مدیر مجاز و چه بخشی صرفاً فنی است.

## 4. شکاف «حسابداری کامل» در برابر امکانات فعلی

Inventory فعلی مدل‌ها و سرویس‌های مالی شامل Order/OrderItem، Payment/PaymentAttempt، PaymentLink، CustomerReceipt/CustomerReceiptAllocation، CustomerFinancialSummary، Coupon/Redemption، InventoryMovement/DailyInventory، RegisterShift و ZReport است.

در inventory فعلی، هسته‌های مستقل زیر دیده نشدند:
- Chart of Accounts / Account / JournalEntry / GeneralLedger
- Supplier / PurchaseOrder / GoodsReceipt / SupplierBill / AccountsPayable
- Expense / PettyCash / CashBankAccount / BankReconciliation
- Tax/VAT rules و FiscalPeriod close/lock
- تراز آزمایشی، ترازنامه و سود و زیان مبتنی بر دفترکل

بنابراین وضعیت درست محصول فعلی **POS + CRM + فروش/فاکتور + پرداخت/دریافت مشتری و مطالبات + موجودی/شیفت + گزارش فروش/عملیات** است، نه حسابداری کامل. Issue #364 معماری و roadmap دفترکل دوطرفه، خرید/تأمین‌کننده، هزینه، صندوق/بانک، مالیات، ارزش‌گذاری موجودی و گزارش‌های رسمی را دنبال می‌کند. این فاز بعد از تثبیت #97/#270 و تکمیل #352 شروع می‌شود.

## 5. معماری اطلاعات پیشنهادی

- **خانه / نمای مدیریتی:** KPI، هشدارهای مهم و میانبر اقدام؛ بدون جدول‌های بلند.
- **فروش:** POS، سفارش‌ها، فاکتورها و سوابق فروش؛ جستجو و فیلترهای قوی، صفحه‌بندی ۱۰تایی و actions متناسب با وضعیت.
- **مشتریان:** پرونده 360 درجه، ارتباطات، آدرس، notes، consent، تاریخچه سفارش/فاکتور/دریافت، مانده و وفاداری.
- **مالی:** دریافت‌ها، تخصیص، مانده، اصلاحات/برگشت‌ها، هزینه، صندوق/بانک و گزارش مالی؛ با راهنمایی ساده برای غیرحسابدار.
- **کالا و موجودی:** کاتالوگ، دسته، گزینه‌ها، قیمت، موجودی، ورود/خروج، ضایعات و بهای تمام‌شده.
- **بازاریابی و وفاداری:** کمپین، قالب، کوپن، باشگاه، referral، review و تاریخچه ارسال؛ با consent gate.
- **گزارش‌ها:** فروش/وصول، مشتری، آیتم/دسته، موجودی، شیفت/صندوق، مالی و حسابداری؛ هر گزارش دارای تعریف شاخص و drill-down.
- **مدیریت سیستم:** کاربران/نقش‌ها، تنظیمات فروشگاه، Audit، Consent، Retention، diagnostics و عملیات پرخطر.

## 6. معیارهای ممیزی هر صفحه

برای هر صفحه/مودال/جدول باید ثبت شود:
- هدف و نقش کاربر (مالک، مدیر، صندوق‌دار، حسابدار، اپراتور)
- تصمیم یا کار اصلی کاربر
- منبع داده و endpoint/API
- فیلدهای ضروری، اختیاری، تکراری و حذف‌شدنی
- ستون‌های اصلی، ستون‌های جزئیات و امکان انتخاب/ذخیره view
- جستجو، فیلتر، sort، page size و pagination
- عملیات مجاز بر اساس وضعیت سند و نقش
- loading/empty/error/success states و متن خطا
- mobile/tablet/desktop، RTL، touch، keyboard و screen reader
- audit، privacy، consent، idempotency و concurrency
- تست واحد، integration، API contract و browser E2E
- عملکرد: تعداد درخواست، payload، query count، زمان render و scroll

## 7. اصول مالی و ایمنی

1. Invoice، Payment، Receipt، Allocation، Refund، Adjustment، Credit Note و Debit Note رویدادهای جدا هستند.
2. سند مالی posted حذف یا بازنویسی خاموش نمی‌شود؛ reversal و audit حفظ می‌شود.
3. مانده مشتری از دفتر دریافت و تخصیص محاسبه می‌شود، نه از وضعیت دستی.
4. Legacy unreconciled POS cash/card نباید بدون شواهد به بدهی یا وصول قطعی تبدیل شود.
5. هر تغییر فاکتور تسویه‌شده preview اثر مالی، reason، version، permission و audit دارد.
6. ارسال SMS، پرداخت، Refund، backfill و migration پرخطر فقط با مجوز مشخص و محیط آزمایشی/داده مصنوعی انجام می‌شود.
7. Production FROZEN / NO TOUCH؛ Staging فقط با package-scoped owner approval و QC کامل.

## 8. الگوهای مرجع UX

- Square Marketing: کمپین مرحله‌ای با هدف، طراحی از قالب، audience، review و Send Now/Schedule. https://squareup.com/help/us/en/article/8412-create-marketing-campaigns
- Square SMS Marketing: تأیید شماره فرستنده، opt-in صریح مشتری و انتخاب audience پیش از ارسال/زمان‌بندی. https://squareup.com/help/us/en/article/7199-get-started-with-text-message-marketing
- Square Customer Directory: تاریخچه تعامل، visit، preference، خریدهای پرتکرار، loyalty و notes در پرونده مشتری. https://squareup.com/help/us/en/article/5498-manage-your-customer-directory-online
- QuickBooks Credit Memo: سند مستقل اعتبار مشتری که می‌تواند به فاکتور تخصیص یابد بدون تغییر سوابق فاکتور اصلی؛ الگوی مناسب برای اصلاح مالی. https://quickbooks.intuit.com/learn-support/en-us/help-article/customer-refunds-credits/create-apply-credit-memos-delayed-credits-online/L5kne9EiI_US_en_US?uid=ln154la6

## 9. Roadmap و Definition of Done

### مرحله 1 — تثبیت رگرسیون‌های گزارش‌شده
- PR #353: touch/table scroll، ۱۰ ردیف، حذف لینک تکراری، تبدیل واحد مبلغ دریافت، اصلاح ترتیب POS reorder و اصلاح reversed receipt totals.
- تکمیل touch-drag و reorder behavioral E2E؛ حفظ metadata/option/delivery semantics؛ explicit consent filter مثبت؛ exact-SHA CI سبز.

### مرحله 2 — مالی و مشتری
- #97: ویرایش همه فاکتورها با مسیر metadata correction و financial adjustment.
- #270: legacy reconciliation، دریافت/تخصیص/برگشت و سن بدهی؛ بدون backfill حدسی.
- پرونده مشتری 360 و نمایش رضایت/لغو پیامک.

### مرحله 3 — بازاریابی/کمپین
- #358: ادغام APIهای موازی کمپین، template library مستقل، campaign wizard، consent gate، preview، scheduling، dry-run، delivery history.
- هیچ ارسال واقعی تا تست و مجوز جداگانه.

### مرحله 4 — ممیزی سایر ماژول‌ها
- Dashboard، POS، menu/inventory، club/loyalty، reports، shift/Z-report، settings، logs، roles/permissions و performance.
- ماتریس فیلدها/ستون‌ها/اقدام‌ها و مستندات تصمیم‌گیری کامل.

### مرحله 5 — حسابداری کامل
- #364: ADR/domain model دفترکل، سپس AR/AP، هزینه، صندوق/بانک، خرید، مالیات، inventory valuation، دوره مالی و گزارش‌های رسمی.
- هر مرحله با migration additive، invariant tests، reconciliation و audit.

### Definition of Done کل برنامه
- تمام ماژول‌ها با ماتریس نقش/صفحه/داده/فیلد/ستون/اقدام/فیلتر/حالت/ریسپانسیو ممیزی شوند.
- هر باگ با تست بازتولیدکننده قبل از اصلاح بسته شود.
- Frontend unit/typecheck/lint/build و Backend PHPUnit/quality، MySQL/InnoDB، API contract و browser E2E روی exact SHA سبز باشند.
- رفتار واقعی Staging روی همان package SHA با QC ماتریسی تأیید شود.
- مستندات GitHub، Notion، CHANGELOG، AI_CONTEXT، ADR/API/Runbook و handoff همگام باشند.
- Production فقط با مجوز جداگانه و پس از Staging PASS؛ هیچ تغییر Production در این برنامه به‌صورت ضمنی مجاز نیست.

---

**یادداشت وضعیت:** این سند یافته‌های اولیه مبتنی بر سورس و تحقیق UX را ثبت می‌کند. ممیزی نهایی هر صفحه، تکمیل فیلدها/ستون‌ها و تغییرات اجرایی تا پایان تمام مراحل #352 هنوز انجام نشده است.


## 10. یافته‌های تکمیلی ممیزی — 2026-12-29

### 10.1 روش فاکتور در برابر روش دریافت واقعی — #367
- CustomerReceiptService مقدار واقعی دریافت را در `customer_receipts.tender` نگه می‌دارد و برای allocation یک Payment با `provider=manual_receipt` می‌سازد.
- DashboardService و ReportService Paymentهای paid را با `orders.payment_method` گروه‌بندی می‌کنند؛ در فاکتور نسیه که بعداً با POS یا ترکیب cash/POS دریافت می‌شود، مبلغ ممکن است به روش اولیه فاکتور نسبت داده شود.
- مدل گزارش باید سه مفهوم را جدا کند: روش ثبت‌شده روی سفارش، tender واقعی هر دریافت و provider فنی پرداخت. Paymentهای manual_receipt باید از طریق allocation/payment_id به CustomerReceipt.tender متصل شوند؛ legacy allocation بدون payment_id unknown بماند.

### 10.2 Z-Report و بستن صندوق — #373 (اولویت بسیار بالا)
- ShiftService::close همه سفارش‌های بازه را به‌جز cancelled/voided می‌گیرد و cash/pos/online را از total_amount × orders.payment_method می‌سازد؛ paid status و CustomerReceipt.tender مبنا نیستند.
- expectedCash از opening_cash + cash_sales محاسبه می‌شود؛ پس فاکتور نسیه/پرداخت‌نشده ممکن است پول نقد فرض شود.
- refunds فعلاً hard-code برابر 0 و net_sales برابر gross است.
- Z-report باید gross/discount/net/collected/refund/expected cash/variance را جدا کند. expected cash باید از cash receipts واقعی و cash refunds/withdrawals/adjustments محاسبه شود. دریافت فاکتور قدیمی در شیفت جاری باید در شیفت دریافت ثبت شود، نه شیفت ایجاد سفارش.

### 10.3 صورت‌حساب یکپارچه مشتری — #368
- CustomerPaymentHistory پرداخت‌ها را در سطح هر فاکتور و CustomerReceiptsPanel دریافت/تخصیص/برگشت را جدا نمایش می‌دهد.
- CustomerFinancialSummary خلاصه paid/outstanding/legacy/aging را محاسبه می‌کند، اما statement زمانی یکپارچه با opening balance، بدهکار/بستانکار، running balance، drill-down و export/print وجود ندارد.
- Customer 360 باید summary و statement یکپارچه داشته باشد و با دفتر دریافت و CustomerFinancialSummary reconcile شود؛ legacy unreconciled جدا بماند.

### 10.4 نقش‌ها و دسترسی‌ها — #372
- UserRole فقط admin/customer است؛ نقش accountant/cashier/manager/inventory/marketing/auditor وجود ندارد.
- برای کار چندنفره، permission matrix باید در Backend enforced شود، default-deny، branch scope و separation of duties برای refund/adjustment، ارسال کمپین، تنظیمات و reset داشته باشد.

### 10.5 کسب‌وکارهای مستقل و چندشعبه‌ای — #364
- StoreSettingsService اولین StoreSetting را به‌عنوان singleton سراسری می‌خواند و در نبود آن defaultهای hard-coded رستوران اتراق را می‌سازد؛ business/tenant context وجود ندارد.
- Business/Tenant، Branch، Membership و data isolation باید با ADR و migration plan طراحی شوند؛ tenant_id ad hoc به جدول‌ها اضافه نشود.

### 10.6 بهای تمام‌شده و موجودی — #364
- MenuItem قیمت فروش و ویژگی‌های availability/daily-stock دارد، اما cost price، SKU/barcode، tax profile، supplier و valuation ندارد.
- DailyInventory فقط opening/reserved/sold quantity روزانه را نگه می‌دارد؛ Ingredient/Recipe/BOM/COGS یا purchase cost وجود ندارد.
- برای رستوران، recipe/ingredient/yield/waste/COGS؛ برای کسب‌وکار عمومی product/service، warehouse stock، cost، units، supplier و valuation لازم است.

### 10.7 فهرست مشتریان — #374
- gender=null در جدول مشتریان با ternary فعلی به «آقا» تبدیل می‌شود؛ مقدار نامشخص باید «ثبت نشده» باشد.
- churn-risk با شرط hard-coded بیش از ۳ سفارش و بیش از ۱۴ روز محاسبه و برای هر مشتری با filter/sort کل orders در Frontend دوباره محاسبه می‌شود.
- Backend در فهرست مشتریان financial_summary شامل paid/outstanding/legacy/aging را attach می‌کند، ولی جدول فعلی عمدتاً total_orders و total_spent را نشان می‌دهد.
- فهرست باید ستون‌های محدود کد/نام/تلفن/تعداد سفارش/فروش/مانده/آخرین خرید/وضعیت و quick filters داشته باشد؛ RFM/churn باید server-side و قابل تنظیم per business باشد.

### 10.8 POS Workspace پس از Refresh — #269
- workspaceTabs و activeTabId در AdminDashboard فقط in-memory مقداردهی می‌شوند؛ per-tab draft جداگانه در sessionStorage ذخیره می‌شود، اما registry تب‌ها persist/hydrate نمی‌شود.
- پس از refresh، تب‌های دوم/سوم ناپدید و draftهایشان orphan می‌شوند. باید tab registry و activeTabId به‌صورت versioned/validated و scoped به adminUserId ذخیره شوند و E2E بازیابی ۲–۳ تب مستقل اجرا شود.

### 10.9 وضعیت PR #353 و CI در زمان تکمیل appendix
- آخرین head مشاهده‌شده در 2026-12-29 17:24 UTC: `c663a195ad6046446d5af2a1b3e3d1be92002ac4`؛ برای این SHA هنوز run کامل ثبت نشده و چند CI run قبلی به‌علت pushهای جدید لغو شده‌اند.
- CI روی SHA قبلی #52573215297 بعد از typecheck به دو unit-test ساختاری/brittle برخورد کرد؛ یکی به دلیل generic type parameter جدید در paginateReportItems و دیگری به دلیل className width متفاوت در AdminTableScroller.
- Fix TypeScript narrowing به‌صورت commit `6a45c431...` اعمال شد؛ exact-SHA run برای این commit از GitHub API ایجاد نشد و run معتبر باید با push عادی branch owner یا synchronize جدید اجرا شود.
- Consent filter در branch همچنان فقط opt-out را بررسی می‌کند؛ positive consent شرط لازم است. Item options/delivery metadata در reorder هنوز باید حفظ شود. PR Draft باقی بماند.

### 10.10 محدودیت شواهد بصری
این ممیزی تا این مرحله مبتنی بر سورس، API/domain model، تست‌ها، workflowها و مستندات رسمی عمومی مرجع است. Screenshot/browser audit روی Admin زنده Staging هنوز انجام نشده است؛ برای ادعای تکمیل visual QA باید browser session مجاز یا screenshotهای واقعی و قابل انتساب به package SHA در اختیار باشد.



---

## چک‌پوینت برنامه اجرایی و وضعیت Sprintها — 2026-12-29

برنامه جامع و dependency map در [Sprint Plan](../roadmap/ADMIN_FINANCE_REMEDIATION_SPRINT_PLAN_2026-12-29_FA.md) ثبت شده است.

- Sprint 0: IN PROGRESS — PR #353 باز/Draft؛ اصلاحات تست و style در حال انجام؛ CI Frontend سبز، Backend quality gate هنوز Pint/style failure دارد.
- Sprint 1: PLANNED — #364، #372، #360، #376، #363، #367، #373/#362، #368.
- Sprint 2: PLANNED — #366، #374، #358، #359.
- Sprint 3: PLANNED — #370، #369.
- Sprint 4: PLANNED — #371.
- Sprint 5: PLANNED — تکمیل #352، #192، #33 و Browser/Runtime acceptance.
- Sprintهای پذیرفته‌شده روی Staging: 0. این عدد با درصد تکمیل کلی محصول اشتباه نشود.
- هیچ Merge/Deploy Staging در این checkpoint انجام نشده؛ Production FROZEN / NO TOUCH.


---

## Addendum — Reorder و Receipt integrity — 2026-12-29

- Reorder پایه در PR #353 اکنون Draft جدید deferred/unpaid می‌سازد و روش پرداخت/دریافت فاکتور مبدأ را کپی نمی‌کند.
- بررسی قراردادها نشان داد options و delivery snapshot در AdminOrderResource موجودند اما mapper و POS create API آن‌ها را پشتیبانی نمی‌کنند؛ #378 زیرمجموعه #357 این gap را با validation سرور و E2E می‌بندد.
- CustomerReceiptService در PR #353 idempotency key را داخل transaction بعد از lock مشتری recheck می‌کند؛ cross-customer key reuse با 422 رد می‌شود و unique-key race برای replay امن مدیریت می‌شود. تست cross-customer اضافه شده است.
- Legacy online بدون Payment ledger همچنان Unreconciled Unknown است؛ هیچ backfill یا classification خودکار مجاز نیست.
- CI دقیق SHA 8edbc057473746e6c814efab2697b804621fb927 در حال اجرا است؛ هیچ Merge/Deploy انجام نشده.


---

## بازبینی مجدد کد و وضعیت واقعی خواسته‌های مالک — 2026-12-29 23:55 +03:30

> این بخش حاصل بازبینی مجدد سورس Develop و شاخه PR #353 است. ممیزی همچنان PRELIMINARY / IN PROGRESS است؛ هیچ ادعای بررسی خط‌به‌خط همه 757 فایل یا پذیرش Staging وجود ندارد.

### Snapshot معتبر Git
- Develop HEAD: 1cd366769ed3a573c9ca51e68cd52089fd90a0ed.
- PR #353 exact head: cbb338aafd0189368c43c3f2acc6e1d03d63ed44؛ OPEN / DRAFT / unmerged.
- مقایسه PR #353 با Develop: 168 commit جلو، 1 commit عقب؛ GitHub در snapshot بررسی mergeable=true گزارش کرده است.
- Full quality run روی exact head PR #353: [#52597584410](https://github.com/telar-lab/otragh/actions/runs/52597584410) — 22/22 Step موفق؛ شامل Frontend typecheck/unit/build، Backend quality، MySQL/InnoDB idempotency/replay، payment concurrency، session persistence، secret scan و dependency audit.
- PR مستنداتی #380: exact-head CI [#52599613222](https://github.com/telar-lab/otragh/actions/runs/52599613222) SUCCESS.
- deploy/staging و deploy/production: هر دو هنوز 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0. هیچ انتشار تازه‌ای رخ نداده است.

### Inventory دامنه ممیزی
درخت Git با recursive tree و بدون truncation بررسی شد: 757 فایل در repository.
- 25 فایل در src/components/؛ شامل AdminDashboard.tsx با 11,294 خط.
- 33 فایل در src/api/.
- 7 فایل در src/utils/.
- 35 فایل تست در src/.
- 22 Admin API Controller.
- 52 Backend Service.
- 47 Model.
- 48 Migration.
- 3 Route file.
این اعداد نقشه پوشش ممیزی هستند، نه ادعای خواندن خط‌به‌خط همه این فایل‌ها. بررسی فعلی عمیق و هدفمند روی AdminDashboard، AdminTableScroller، CustomerReceiptsPanel، CustomerPaymentHistory، AdminDiscountCodes، AdminWorkspaceTabs، POS draft storage، Order/Receipt/FinancialSummary/Dashboard/Report/Shift/SMS services انجام شده است. سایر اجزا، مدل‌ها، migrations، controllerها، routeها، testها و screenshot/browser runtime هنوز باید مرحله‌ای بازبینی شوند.

### تطبیق خواسته‌های اولیه با شواهد سورس

| خواسته مالک | وضعیت فعلی سورس | نتیجه |
|---|---|---|
| اسکرول عمودی طبیعی + swipe افقی موبایل | PR #353 CSS را از nested vertical scroll به document scroll و native horizontal overflow تغییر می‌دهد؛ Browser touch-drag هنوز تست نشده | PARTIAL |
| حذف لینک تکراری پرونده مشتری از سوابق فروش | لینک زیر نام مشتری در جدول history حذف شده؛ کد مشتری باقی است | CODE CHANGE PRESENT؛ E2E pending |
| ثبت دریافت فاکتور قدیمی و فعال‌شدن دکمه تأیید | parser ریال/تومان و تست‌های واحد اضافه شده؛ تفاوت Staging/Production و Runtime config/data هنوز بررسی نشده | PARTIAL |
| ویرایش فاکتور تسویه‌شده | modal باز می‌شود، اما completed + paid همچنان تغییر مالی را رد می‌کند؛ Adjustment ledger هنوز وجود ندارد | NOT DONE |
| نام‌گذاری و تفکیک کمپین/پیامک/کد تخفیف | عنوان UI همچنان «مرکز کدهای تخفیف و پیامک تبلیغاتی» است؛ title مشترک بین campaign و template است | NOT DONE؛ #358 |
| ساخت و ویرایش قالب‌های دلخواه | CRUD قالب وجود دارد، اما نام قالب و نام کمپین مستقل نیست و تجربه wizard/preview نیازمند بازطراحی است | PARTIAL |
| ۱۰ ردیف در صفحه مشتریان و سوابق فروش | page size در شاخه PR برای هر دو 10 است؛ Dashboard recent list نیز 10 | CODE CHANGE PRESENT؛ سایر گزارش‌ها/E2E pending |
| ثبت مجدد همان فاکتور با اقلام/گزینه‌ها/تحویل | Draft جدید unpaid/deferred ساخته می‌شود؛ options حذف و fulfillment به pickup/fee=0/packaging=none reset می‌شود | NOT DONE؛ #378 |
| حفظ تب‌های دوم/سوم POS بعد از Refresh | Draftهای instance مجزا وجود دارند، اما workspaceTabs و activeTabId در حافظه React هستند و registry persist/restore نشده | NOT DONE؛ #269 |
| گزارش مالی قابل اعتماد | Dashboard fallback برای legacy بدون payment_id ممکن است tender فاکتور را حدس بزند؛ ReportService همچنان بر اساس orders.payment_method و order.created_at گروه‌بندی می‌کند | NOT DONE؛ #367 |
| صندوق و Z-report | ShiftService همچنان total فاکتور را به cash/POS/online نسبت می‌دهد، refunds=0 و net_sales=gross | NOT DONE؛ #373 |
| Refund واقعی مستقل از Void | Payment/Refund domain کامل و Refund event مستقل هنوز لازم است | NOT DONE؛ #376 |
| RBAC حسابدار/صندوقدار/مدیر | UserRole فعلی فقط admin/customer است | NOT DONE؛ #372 |

### یافته‌های جدید ثبت‌شده
1. [#381](https://github.com/telar-lab/otragh/issues/381): تست Staging E2E در Develop هنوز scrollTop داخلی و sticky header قدیمی را انتظار دارد، درحالی‌که CSS PR #353 document scroll و static header است. تست باید به document scroll + touch/pointer pan بازنویسی شود.
2. [#382](https://github.com/telar-lab/otragh/issues/382): UI در هر submit دریافت، idempotency key جدید می‌سازد. اگر سرور commit کند ولی پاسخ گم شود، retry با key جدید ممکن است رسید دوم ایجاد کند. کلید باید تا نتیجه قطعی برای همان payload ثابت بماند.
3. [#270](https://github.com/telar-lab/otragh/issues/270): CustomerReceiptsPanel فعلاً فقط یک فاکتور را در هر رسید انتخاب و یک allocation می‌فرستد؛ UI تخصیص یک دریافت به چند فاکتور را ندارد.
4. [#367](https://github.com/telar-lab/otragh/issues/367): علاوه بر Dashboard، ReportService نیز تاریخ ایجاد سفارش را با تاریخ وصول در یک بازه مخلوط می‌کند و روش وصول را از payment_method فاکتور می‌گیرد.
5. [#360](https://github.com/telar-lab/otragh/issues/360): قفل تغییرات مالی فاکتور completed+paid در UI هنوز صریحاً فعال است؛ ورود به modal به معنی برآورده‌شدن درخواست ویرایش نیست.
6. [#358](https://github.com/telar-lab/otragh/issues/358): Campaign title و Template title هنوز state مشترک دارند؛ عنوان/مناسبت و کتابخانه قالب از هم تفکیک نشده‌اند.
7. [#374](https://github.com/telar-lab/otragh/issues/374): gender=null هنوز در پروفایل به «آقا» تبدیل می‌شود؛ churn rule ثابت و محاسبات frontend و عدم نمایش کامل financial_summary همچنان باید اصلاح شوند.
8. [#378](https://github.com/telar-lab/otragh/issues/378): reorder، options، delivery address/date/slot و fulfillment را حفظ نمی‌کند.

### تحقیق تطبیقی و اصول طراحی استخراج‌شده
- Square Marketing، ساخت کمپین پیامکی را زیر Customer Marketing قرار می‌دهد و Audience، Sender، Campaign setup و schedule/send را از مدیریت کد تخفیف تفکیک می‌کند. مراجع: https://squareup.com/help/us/en/article/7199-get-started-with-text-message-marketing و https://squareup.com/help/us/en/article/8412-create-marketing-campaigns
- QuickBooks بین Credit Memo، اعتبار قابل اعمال به فاکتور، و Refund واقعی تفکیک می‌کند؛ Refund paid invoice یک سند مالی و هزینه بازپرداخت مستقل و قابل لینک دارد. مراجع: https://quickbooks.intuit.com/learn-support/en-us/help-article/customer-refunds-credits/record-customer-refund-quickbooks-online/L5PbCkJk8_US_en_US و https://quickbooks.intuit.com/learn-support/en-us/help-article/customer-refunds-credits/create-apply-credit-memos-delayed-credits-online/L5kne9EiI_US_en_US
- W3C WCAG 2.2 معیار 2.5.8 حداقل اندازه هدف pointer برابر 24×24 CSS px و معیار 2.5.7 برای قابلیت‌های drag، جایگزین تک-pointer بدون drag را توصیه/الزام می‌کند. مراجع: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum و https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements
- SMS.ir در پیاده‌سازی فعلی Otragh: کمپین از Bulk API و خط تنظیم‌شده استفاده می‌کند؛ OTP/فاکتور از Verify و Template ID. این تفاوت مسیر API را اثبات می‌کند، نه نوع/فعال‌بودن خط واقعی حساب. تأیید خط و وضعیت خدماتی بودن آن نیازمند مشاهده تنظیمات حساب مالک است؛ هیچ secret یا شماره خصوصی در repo ثبت نشود.

### وضعیت نتیجه
- ممیزی جامع: IN PROGRESS؛ هنوز بررسی خط‌به‌خط 757 فایل، تمام componentها، تمام testها، تمام migrationها و browser screenshot/runtime audit انجام نشده است.
- Sprint 0: IN PROGRESS؛ 0 Sprint پذیرفته‌شده روی Staging.
- PR #353: CI سبز روی SHA مشخص، اما Draft، یک commit عقب، بدون merge.
- PR #380: مستندات ممیزی/چک‌پوینت؛ CI exact-head سبز.
- Staging/Production: بدون تغییر؛ Production FROZEN / NO TOUCH.


## وضعیت تجمیع نهایی
بستهٔ اجرایی Admin/Finance از PR #353 به PR #387 منتقل شد تا مبنای آن HEAD جاری develop باشد و تعارض ادغام رفع شود. PR #387 شامل اصلاحات دریافت چندفاکتوری، idempotency، POS workspace، reorder، اسکرول، CRM و کمپین است. CI exact-SHA در حال اجرا است؛ انتشار Staging هنوز انجام نشده است.
