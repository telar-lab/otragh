# نقشه معماری سیستم Otragh

**وضعیت:** مستند معماری مبتنی بر بازرسی ایستای کد؛ نه ادعای مشاهده Runtime  
**Snapshot:** 2026-12-10  
**مبنای بررسی:** develop `d9093efef0b6f9e90f70f14b6dec0d1736956bb6`  
**آخرین baseline کد/Dependency:** `95d9c027afbc427a0e6f6ce852246b13aab927e6`

## 1. هدف و حدود اعتبار

این سند نقشه قابل پیمایش اجزای فعلی Repository را ارائه می‌کند تا توسعه‌دهنده یا AI Agent برای شروع کار مجبور به کشف دوباره ساختار نباشد. نقشه از فایل‌ها، مسیرها، کلاس‌ها و Workflowهای موجود استخراج شده است. وجود یک اتصال در کد به معنی فعال بودن آن در Runtime نیست؛ وضعیت Runtime فقط با شواهد محیط مربوطه تأیید می‌شود.

این سند **تأیید معماری SaaS یا Multi-tenant نیست**. در مدل‌ها و Migrationهای بررسی‌شده، مدل/کلید Tenant و مرزبندی داده بین چند کسب‌وکار مشاهده نشد.

## 2. نمای زمینه سیستم (System Context)

Otragh یک سامانه یکپارچه Storefront + Admin/POS است. مرورگر مشتری و کارکنان از SPA استفاده می‌کند؛ SPA با API نسخه‌دار Laravel ارتباط دارد. Laravel منطق دامنه و دسترسی به داده را اجرا می‌کند و برای پرداخت، پیامک و برخی کانال‌های OTP با Providerهای بیرونی ارتباط می‌گیرد.

```mermaid
flowchart LR
  Customer[مرورگر مشتری]
  Staff[مرورگر مدیر و صندوق]
  SPA[React + TypeScript SPA]
  API[Laravel API v1]
  DB[(پایگاه داده رابطه‌ای)]
  Zibal[درگاه Zibal]
  SMS[SMS.ir]
  OTP[کانال‌های OTP: SMS / Telegram / Bale]
  CPanel[cPanel Runtime]
  GH[GitHub Actions و Deploy Branches]

  Customer --> SPA
  Staff --> SPA
  SPA -->|HTTPS /api/v1| API
  API <--> DB
  API <-->|Callback / Verify| Zibal
  API -->|ارسال و گزارش پیامک| SMS
  API --> OTP
  GH -->|Artifact و Deploy Branch| CPanel
  CPanel --> SPA
  CPanel --> API
```

**تفسیر:** نمودار مرزهای منطقی را نشان می‌دهد، نه توپولوژی شبکه یا تضمین دسترس‌پذیری Providerها. در هاست فعلی، مستندات زیرساخت، بسته Backend را شامل SPA ساخته‌شده نیز توصیف می‌کنند؛ clone و Cron مستقل Frontend برای هاست فعلی تأیید نشده است.

## 3. نمای اجزا (Component Map)

| لایه | مسیرهای اصلی | مسئولیت |
|---|---|---|
| SPA entry | `src/main.tsx`, `src/App.tsx` | Mount برنامه، Routeهای سطح برنامه، بارگذاری تنبل Admin و Public Payment |
| SPA UI | `src/components/`, `src/router.tsx`, `src/types.ts` | Storefront، Admin/POS، پنل‌ها، فرم‌ها و مدل‌های UI |
| SPA API client | `src/api/` | ارتباط HTTP، session bootstrap، API mapping، pagination و هماهنگی درخواست‌های session |
| Feature config | `src/config/features.ts` | Feature flagهای build-time؛ مقادیر VITE در باندل عمومی هستند و Secret محسوب نمی‌شوند |
| HTTP/API routes | `backend/routes/api.php`, `backend/bootstrap/app.php` | API v1، route grouping، middleware، exception rendering و health endpoint |
| Controllers | `backend/app/Http/Controllers/Api/V1/` | ورودی HTTP برای Auth، Customer، Admin، Storefront، Orders، Payments، SMS و Club |
| Domain services | `backend/app/Services/` | قواعد Catalog، Inventory، Checkout، Order، Payment، Auth، SMS، Customer، Reports، Shift و Club |
| Persistence | `backend/app/Models/`, `backend/database/migrations/` | Eloquent Models و schema evolution |
| Background work | `backend/app/Jobs/`, `backend/routes/console.php`, `backend/app/Console/Commands/` | Jobها، زمان‌بندی و فرمان‌های عملیاتی |
| Contracts | `docs/backend/API_CONTRACT.md`, `docs/backend/openapi.yaml` | قرارداد API و مسیرهای مستندشده |
| CI / Packaging | `.github/workflows/`, `ops/ci/` | کیفیت، تست، audit، package و انتشار artifact |
| cPanel runtime | `ops/cpanel/`, `docs/deployment/CPANEL_BACKEND.md` | Poller، deploy، queue، scheduler و نگهداری Releaseها |

### حوزه‌های دامنه مشاهده‌شده

- فروشگاه و کاتالوگ: دسته‌بندی، آیتم منو، گزینه‌ها، وضعیت فروش و موجودی روزانه.
- سفارش و POS: سفارش مشتری، فاکتور، وضعیت و تاریخچه سفارش، کانال فروش، شیفت و Z-Report.
- پرداخت: Zibal، Payment، Payment Attempt، Callback/Webhook، Payment Link، Idempotency و reconciliation.
- هویت و مشتری: Admin Login، OTP، Sanctum session، پروفایل، نشانی و رضایت‌نامه.
- ارتباطات: SMS.ir، پیامک فاکتور، پیامک‌های Club و کانال‌های OTP.
- عملیات و CRM: داشبورد، گزارش، جست‌وجو و خلاصه مالی مشتری.
- Club: عضویت، پیشنهاد، Voucher، Referral، Review و دستیار منو.
- حاکمیت داده: Audit Log، Legal Documents، Consent و Retention Policy.

## 4. مسیرهای مهم اجرا

### 4.1 درخواست SPA تا Backend

```mermaid
sequenceDiagram
  participant B as Browser / SPA
  participant R as Laravel Router
  participant M as Middleware
  participant C as API Controller
  participant S as Domain Service
  participant D as Database

  B->>R: HTTPS /api/v1/...
  R->>M: Route middleware
  M->>C: Auth / role / throttle / session
  C->>S: Validate and execute use case
  S->>D: Eloquent / query / transaction
  D-->>S: Persisted state
  S-->>C: Domain result
  C-->>B: JSON API response
```

- API prefix از bootstrap برنامه به `/api` متصل می‌شود و routeها در گروه `v1` تعریف شده‌اند.
- مسیرهای عمومی، مشتری احراز هویت‌شده و Admin با گروه‌های middleware از هم جدا شده‌اند.
- Sanctum، نقش‌های customer/admin، Rate Limiterها، Request ID و خطای JSON در لایه bootstrap/provider تنظیم می‌شوند.
- جزئیات دقیق دسترسی به مسیرها در `docs/architecture/ROUTING_AND_ACCESS_CONTROL.md` است.

### 4.2 سفارش و پرداخت آنلاین

```mermaid
sequenceDiagram
  participant UI as Storefront SPA
  participant API as Laravel API
  participant Q as CheckoutQuoteService
  participant O as OrderService
  participant P as PaymentService
  participant Z as Zibal
  participant DB as Database

  UI->>API: POST checkout/quote
  API->>Q: Validate items / price / availability
  Q-->>UI: Quote
  UI->>API: POST orders + Idempotency-Key
  API->>O: Create order from quote
  O->>DB: Persist order and snapshots
  API->>P: Start online payment
  P->>DB: Reserve payment attempt
  P->>Z: Request gateway URL
  Z-->>UI: Redirect / return flow
  Z->>API: Callback / verification
  API->>P: Verify and reconcile
  P->>DB: Persist payment state and events
```

این نمودار نمای مفهومی مسیر است؛ ترتیب دقیق callback، retry و وضعیت‌های review در کدهای Payment و مستندات پرداخت تعیین می‌شود. هیچ پرداخت واقعی یا تست Provider در این ممیزی انجام نشده است.

### 4.3 احراز هویت و Session

- Frontend در `src/api/session.ts` و `sessionBootstrap.ts` چرخه Session را مدیریت می‌کند.
- Backend در Routeهای Auth، Sanctum، middlewareهای Session و `AppServiceProvider` محدودیت‌های login/OTP و قفل routeهای حساس را اعمال می‌کند.
- تست‌های Session، cookie persistence، bootstrap و race condition در `src/api/*.test.ts` و `backend/tests/Feature/Auth/` وجود دارند.
- آزمون MySQL برای persistence cookie/session در CI اجرا می‌شود؛ این آزمون جایگزین Runtime QC روی دامنه نیست.

### 4.4 OTP و پیامک

- `OtpService` و `OtpChannelFanOut` لایه هماهنگ‌سازی OTP هستند.
- Adapterهای SMS، Telegram Gateway، BaleSafir و OpsMirror در `backend/app/Services/Auth/OtpChannels/` قرار دارند.
- SMS عملیاتی از قرارداد `SmsProvider` و پیاده‌سازی SMS.ir/Fake استفاده می‌کند.
- Jobهای پیامک فاکتور و کمپین و commandهای Club در مسیرهای Jobs و Console ثبت شده‌اند.
- وجود Adapter یا Job به معنی فعال بودن آن در محیط خاص نیست؛ فعال‌بودن از env و تنظیمات همان محیط تعیین می‌شود.

### 4.5 Scheduler و Queue

- تعریف Schedule در `backend/routes/console.php` است.
- Commandهای OTP cleanup و Club زمان‌بندی دارند؛ Payment reconciliation فقط با config مربوطه فعال می‌شود.
- اجرای Scheduler، Queue Worker و Poller در هاست از اسکریپت‌های `ops/cpanel/` و Cronهای ثبت‌شده در `docs/operations/CPANEL_CRON_INVENTORY.md` پیروی می‌کند.
- تعداد و زمان‌بندی Cronها را از مستندات inventory بخوانید؛ از مالک برای اطلاعات تکراری سؤال نکنید. Inventory یک Snapshot مستند است، نه مشاهده زنده cPanel.

## 5. انتشار و مرز محیط‌ها

```mermaid
flowchart TD
  Dev[develop source]
  CI[Backend Quality CI]
  Dispatch[Owner dispatch: backend-cpanel workflow]
  Artifact[Immutable Backend release artifact]
  StagingBranch[deploy/staging]
  Poller[Staging cPanel poller]
  QC[Staging runtime QC and owner acceptance]
  Main[main integration branch]
  Promote[Manual production promotion workflow]
  ProdBranch[deploy/production]
  Prod[Production runtime]

  Dev --> CI
  CI --> Dispatch
  Dispatch --> Artifact
  Artifact --> StagingBranch
  StagingBranch --> Poller
  Poller --> QC
  QC --> Main
  QC --> Promote
  Promote --> ProdBranch
  ProdBranch --> Prod
```

- Backend Staging workflow با `workflow_dispatch` و ref دقیق `develop` اجرا می‌شود؛ خود workflow نیز branch را محدود می‌کند.
- بسته Backend، SPA build را در خود دارد و به `deploy/staging` منتشر می‌شود.
- cPanel poller پس از دریافت artifact، preflight و ترتیب Migration/تعویض Release/انتشار asset را اجرا می‌کند؛ جزئیات و rollback در Runbook است.
- Production فقط با workflow دستی Promotion و fast-forward از artifact تأییدشده Staging قابل تغییر است.
- Merge به develop یا سبزشدن CI، به‌تنهایی مجوز Staging/Production نیست.

## 6. محدودیت‌های معماری و موارد اثبات‌نشده

1. **Multi-tenancy:** در مدل‌ها/Migrationهای بررسی‌شده Tenant model، tenant_id سراسری یا middleware جداسازی tenant مشاهده نشد. Otragh را SaaS چندمستاجری یا آماده استقرار چند مشتری اعلام نکنید.
2. **Runtime identity:** HEAD شاخه deploy و package manifest ثبت‌شده، آخرین runtime واقعی را اثبات نمی‌کند. دامنه‌ها و Runtime پس از هر انتشار باید با release metadata بررسی شوند.
3. **External providers:** موفقیت تست Mock/CI، دسترسی زنده Zibal یا SMS.ir را اثبات نمی‌کند.
4. **Observability:** وجود log/request ID/debug API به معنی وجود tracing توزیع‌شده یا SLO سنجیده‌شده نیست.
5. **Debug API:** routeهای `/_debug/*` در source وجود دارند. Controller آن‌ها را با token و شرط environment محدود می‌کند و در production باید 404 بدهد؛ بااین‌حال endpointهای session-trace و OTP test اطلاعات حساس تشخیصی برمی‌گردانند. فقط برای Staging کنترل‌شده استفاده شوند و در برنامه پاکسازی Production حذف/بازطراحی شوند.
6. **Recovery:** وجود release rollback و backup snapshot به معنی اجرای موفق Restore Drill نیست. Drill مستقل و ثبت‌شده هنوز لازم است.
7. **Frontend deployment:** شاخه `deploy/frontend` وجود دارد، اما توپولوژی تأییدشده هاست فعلی، SPA را در بسته Backend قرار می‌دهد؛ مسیر Frontend مستقل را برای این هاست فرض نکنید.

## 7. مرجع فایل‌ها

- `AGENTS.md` — قوانین توسعه و مرز اختیار عامل‌ها.
- `docs/AI_CONTEXT.md` — Snapshot جاری و context عامل.
- `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` — مسیرهای cPanel، envهای private، Releaseها و دسترسی‌ها.
- `docs/operations/CPANEL_CRON_INVENTORY.md` — Cron inventory.
- `docs/operations/QUALITY_GATE_POLICY_FA.md` — گیت‌های کیفیت و Merge/Release.
- `docs/operations/STAGING_QC_RUNBOOK_FA.md` — آزمون محیط Staging.
- `docs/backend/openapi.yaml` — قرارداد مسیرهای API.
- `docs/decisions/001-019` — سوابق تصمیم‌های معماری.

## 8. روش نگهداری

- هر تغییر ساختاری در SPA/API/DB/Provider/Deploy باید این نقشه را در همان PR به‌روزرسانی کند.
- ادعای Runtime فقط با evidence همان محیط و همان SHA ثبت شود.
- تصمیم معماری جدید یا تغییر مرز ماژول‌ها باید ADR داشته باشد.
- نمودارها منبع Mermaid قابل ویرایش‌اند؛ خروجی تصویری جایگزین Source نیست.
