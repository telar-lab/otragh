# سیاست حفاظت شاخه‌ها و Required Checks — Otragh

**شناسه سند:** SEC-GOV-003  
**نسخه سند:** 1.0.0  
**وضعیت:** پیشنهادی برای تصویب؛ تنظیمات واقعی GitHub هنوز اعمال نشده‌اند.  
**Issue مرجع:** #39

## 1. هدف و دامنه

این سیاست برای پنج شاخه Canonical مخزن تعریف شده است:

- `develop`
- `main`
- `deploy/frontend`
- `deploy/staging`
- `deploy/production`

شاخه‌های `deploy/*` خروجی‌های artifact هستند، نه شاخه توسعه روزمره. هیچ شاخه‌ای نباید با Force Push یا حذف ناخواسته تغییر کند.

## 2. وضعیت مشاهده‌شده و محدودیت ابزار

- آخرین Branch API verification ثبت‌شده در 2026-12-10 ساعت 07:35 UTC، هر پنج شاخه Canonical را با `protected=false` گزارش کرده است.
- در بررسی فعلی، GitHub integration متصل امکان فهرست‌کردن Branch refها و خواندن فایل‌ها را دارد، اما عملیات نوشتن/خواندن Branch Protection و Rulesets یا حذف Branch را ارائه نمی‌کند.
- Rulesets read endpoint در بررسی قبلی 403 داده است؛ وجود یا نبود Ruleset سازمانی از آن پاسخ قابل استنتاج نیست.
- بنابراین این سند Policy پیشنهادی است، نه ادعای اعمال‌شدن تنظیمات. پیکربندی و Verification نهایی نیازمند Owner/Admin repository است.

## 3. قواعد پیشنهادی هر شاخه

### 3.1 `develop`

- ادغام فقط از طریق Pull Request.
- Require approval از حداقل یک Reviewer غیر از Author، در صورت امکان ساختار تیم.
- Require conversation resolution.
- Block force pushes و branch deletion.
- Required status check دقیق: `Format, analyse, migrate, test` از `.github/workflows/backend-quality.yml`.
- آخرین Workflow روی Develop باید بدون path filter اجرا شود و شامل Secret Scan، Frontend type-check/unit/build، Backend Quality، Composer Audit، MySQL/InnoDB gates و Production frontend audit باشد.
- Post-merge CI روی SHA دقیق Develop باید سبز شود؛ این الزام جایگزین PR CI نیست.

### 3.2 `main`

- ادغام فقط از طریق PR؛ حداقل یک Approval و conversation resolution.
- Block direct pushes، force pushes و branch deletion برای کاربران عادی.
- Required check فقط پس از همسان‌سازی Workflowها تعیین شود.
- **یافته مهم فعلی:** `.github/workflows/backend-quality.yml` روی `main` دارای path filter است و MySQL service/gates موجود در نسخه Develop را ندارد. بنابراین صرف یکسان‌بودن نام Check به معنی یکسان‌بودن پوشش کیفیت نیست.
- پیش از فعال‌کردن Required Check، Workflow روی Main باید با سیاست کیفیت جاری همسو شود: بدون path filter ناخواسته و با تمام Gateهای لازم، از جمله MySQL/InnoDB. این تغییر باید PR مستقل، تست و CI داشته باشد.
- `Frontend CI and cPanel release` روی `main` با Push اجرا می‌شود و artifact را به `deploy/frontend` منتشر می‌کند؛ این Release Workflow را به‌عنوان Required PR check انتخاب نکنید، زیرا check پیش از Merge ایجاد نمی‌کند و عملیات انتشار دارد.
- PR #32 تا پایان ممیزی Main-only commits و تأیید exact-SHA CI همچنان BLOCKED — DO NOT MERGE است.

### 3.3 `deploy/frontend`

- Artifact branch؛ فقط Workflow رسمی Frontend release و Maintainerهای مجاز اجازه Update داشته باشند.
- Block force pushes و deletion.
- Update فقط fast-forward از مسیر `ops/ci/publish-frontend-release.sh`.
- هیچ Commit توسعه محصول یا Merge تاریخچه Source branch در این شاخه مجاز نیست.

### 3.4 `deploy/staging`

- Artifact branch؛ فقط Backend release workflow مجاز به انتشار است.
- Block force pushes و deletion.
- Update فقط از `develop` و از مسیر `ops/ci/publish-backend-release.sh`، با Manifest معتبر و Package SHA دقیق.
- Build/Publish دستی خارج از Workflow رسمی ممنوع است.
- Branch protection نباید به‌گونه‌ای تنظیم شود که Workflow مجاز را بدون مسیر Bypass کنترل‌شده و ممیزی‌شده مسدود کند.

### 3.5 `deploy/production`

- حساس‌ترین Artifact branch؛ Block force pushes و deletion.
- Update فقط از Promotion Workflow رسمی و Package SHA کامل موجود روی `deploy/staging`.
- Restrict updates به GitHub Actions identity مورد استفاده Workflow تأییدشده و Owner/Adminهای مشخص؛ هیچ Developer عادی مجاز به Push مستقیم نیست.
- اگر GitHub plan یا Ruleset نتواند Workflow identity را به‌صورت دقیق Allow کند، پیش از فعال‌سازی Rule باید روش Bypass کنترل‌شده و قابل ممیزی تست شود؛ هیچ‌گاه برای رفع خطای Promotion، حفاظت شاخه را خاموش نکنید.
- Promotion همچنان نیازمند مجوز مستقل و صریح مالک برای همان Package SHA است.

## 4. Required Checks — نام دقیق و دامنه واقعی

| شاخه/رویداد | Check یا Workflow | وضعیت |
|---|---|---|
| PR به Develop | `Format, analyse, migrate, test` | Check تجمیعی فعلی؛ شامل MySQL/InnoDB و Audit |
| Push به Develop | `Format, analyse, migrate, test` | Post-merge gate روی SHA دقیق |
| PR به Main | `Format, analyse, migrate, test` | نام فعلی مشابه است، اما Workflow Main دارای path filter و پوشش MySQL کمتر است؛ قبل از Required شدن باید اصلاح/همسان شود |
| Push به Main | `Build and publish deploy branch` | Release workflow؛ Required PR check نیست |
| Push/Dispatch برای Staging | `Build and publish staging deploy branch` | انتشار artifact، نه PR check |
| Promotion Production | `Fast-forward deploy/production` | فقط با Package SHA و مجوز مستقل |

Required check باید با نام دقیق Check Run انتخاب شود، نه نام فایل Workflow یا Step. قبل از Save، GitHub check picker باید وجود Check را برای Branch هدف نشان دهد.

## 5. ترتیب امن اعمال

1. Export/ثبت تنظیمات فعلی Ruleset و Branch Protection؛ اگر هیچ Rule وجود ندارد، آن را صریح ثبت کنید.
2. همسان‌سازی Workflow کیفیت Main در PR مستقل؛ تا قبل از آن Required Check را روی Main فعال نکنید، مگر Check معادل و کامل دیگری وجود داشته باشد.
3. ابتدا Rule آزمایشی روی یک شاخه موقت و PR بدون تغییر محصول بسازید.
4. Verify کنید Check دقیق ظاهر می‌شود، PR بدون PASS ادغام نمی‌شود و Merge مجاز با PASS ممکن است.
5. Ruleهای `develop` و `main` را اعمال کنید.
6. Ruleهای Artifact branch را با Workflowهای رسمی و identity واقعی آن‌ها تست کنید.
7. در پایان، از GitHub API/UI دوباره وضعیت Protection، Required Checks، Bypass actors و Force-push restrictions را بخوانید و شواهد را در Issue #39 ثبت کنید.

## 6. Recovery و Emergency

- یک Owner/Admin مشخص مسئول Recovery باشد؛ دسترسی اضطراری عمومی به همه Developerها ندهید.
- پیش از تغییر، تنظیمات فعلی Export و زمان UTC ثبت شود.
- اگر Rule مانع Release مجاز شد، ابتدا Workflow/actor/check را اصلاح کنید؛ Rule را خاموش نکنید.
- هر Bypass اضطراری باید محدود به یک اقدام، یک SHA و یک بازه زمانی باشد و دلیل/تأیید/نتیجه آن ثبت شود.
- پس از Recovery، Ruleها فوراً به حالت مصوب بازگردند و با API/UI دوباره Verify شوند.
- Secret Scan، Composer Audit، MySQL gates یا تست‌ها هرگز برای عبور از Rule خاموش نمی‌شوند.

## 7. وضعیت اجرا

تا زمان پیکربندی و Verification توسط Owner/Admin:

- وضعیت Issue #39: OPEN.
- وضعیت Branch Protection: **NOT VERIFIED AS ENABLED**.
- هیچ Rule یا Ruleset در این PR تغییر نکرده است.
- این سند به‌تنهایی دسترسی یا مجوزی برای تغییر GitHub settings ایجاد نمی‌کند.
