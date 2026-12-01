# ممیزی حادثهٔ کامیت مستقیم روی `main` — 2026-11-30 / 2026-12-01

**وضعیت:** ممیزی read-only با شواهد GitHub و Release manifest؛ هیچ تغییر روی `main`، `deploy/staging`، `deploy/production`، سرور، دیتابیس یا Environment انجام نشد.
**دامنه:** کامیت `e47592e` روی `main`، اصلاح پیشنهادی PR #101، وضعیت بسته‌های استیجینگ و Production، و علت شکست CI.
**مرجع قوانین:** `AGENTS.md` و `docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md`. Production Freeze فعال است و PR #32 مسدود می‌ماند.

---

## 1. خلاصهٔ تصمیم

| پرسش | نتیجه | مبنا |
|---|---|---|
| آیا کامیت اشتباه واقعی بود؟ | **PASS (تأیید شد)** | `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` فقط `src/utils/adminOrderEdit.ts` (۶۱ خط) را به `main` اضافه کرد. |
| آیا فایل اشتباه از `main` حذف شده است؟ | **FAIL (هنوز نه)** | HEAD فعلی `main` همان `e47592e` است و blob `62441d60…` هنوز در درخت `main` حاضر است. |
| آیا PR #101 اصلاح درست است؟ | **PASS** | Diff فقط یک فایل با status `removed` است؛ هیچ فایل دیگری در PR تغییر نکرده و پیاده‌سازی Issue #97/PR #100 دست‌نخورده است. |
| آیا کامیت اشتباه به Staging یا Production رسید؟ | **PASS (نرسیده)** | فایل در `deploy/staging`، `develop` و `deploy/production` وجود ندارد (هر سه `null`). |
| آیا Release روی Production تغییر کرد؟ | **PASS (تغییر نکرد)** | `otragh3.ir/release.json` همچنان `e35f414e…` با `built_at 2026-11-19T13:59:44Z` و `build_run_id 44538795233` است؛ یعنی همان والد `e47592e`، نه خود کامیت اشتباه. |
| آیا Workflowها منتشر کردند؟ | **PASS (منتشر نکردند)** | Backend run `46494390128` و Frontend run `46494390002` هر دو `failure` و پیش از مرحلهٔ بسته‌بندی/انتشار متوقف شدند. |
| آیا SHA زندهٔ سرور Production تأیید شد؟ | **BLOCKED** | `release.json` نسخهٔ بستهٔ سرو‌شده را تأیید می‌کند، اما SHA کدِ در حال اجرا روی هاست بدون دسترسی به سرور قابل اثبات نیست. |
| آیا اصلاح PR #101 می‌تواند CI سبز بگیرد؟ | **FAIL (فعلاً نه)** | `composer audit --locked` روی lockfile خط `main` با ۵ هشدار در سه بستهٔ Symfony شکست می‌خورد (بازتولید محلی، بخش ۸)؛ PR #101 از همین پایه ساخته شده است. |

**نتیجهٔ صریح:** اصلاح `main` **نهایی نشده** است. حادثه به Staging/Production نرسیده، اما `main` همچنان حاوی فایل ناخواسته است و CI آن به‌دلیل آسیب‌پذیری وابستگی‌ها قرمز است.

## 2. شواهد دقیق

### 2.1 کامیت و شاخه‌ها

| Ref | SHA | توضیح |
|---|---|---|
| `main` | `e47592ee2c8079e9340aaa70aee4fb5f2611ca31` | کامیت اضافه‌شدن ناخواستهٔ یک فایل، ۱ فایل / +۶۱ خط |
| `develop` | `05b367ca527d0f8198e0977f94a85f3192f06b9b` | HEAD توسعه |
| `deploy/staging` | `c2f9afcac46ff8c8e9194f7971ded76a73032b05` | بستهٔ انتشار Staging |
| `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | بستهٔ انتشار Production |
| PR #101 head | `f5b98cecc1497997cfb8fd727e1a95efc89378c0` | Draft، `mergeable: MERGEABLE`، base `main` |

### 2.2 بسته‌های سرو‌شده (Live)

```json
// https://dev.otragh3.ir/release.json
{ "source_commit": "5c75e019fca8cd140b1c0fc1ef1cf520d700e78c",
  "source_ref": "develop", "build_run_id": "46421014372",
  "built_at": "2026-11-30T12:42:13Z" }

// https://otragh3.ir/release.json
{ "source_commit": "e35f414e28cd2dc01d9d5fb68fc13e8926908ca6",
  "source_ref": "main", "build_run_id": "44538795233",
  "built_at": "2026-11-19T13:59:44Z" }
```

`release-manifest.json` داخل `deploy/production` هم `release_id` و `source_commit` را `e35f414e…` ثبت کرده است؛ یعنی نسخهٔ Production از والد کامیت اشتباه ساخته شده و فایل ناخواسته در آن نیست.

### 2.3 علت واقعی شکست CI

- پیام مربوط به `OTRAGH_MONITORING_TOKEN` فقط هشدار است و بلافاصله `Environment validation passed` ثبت شده؛ علت شکست نیست.
- علت شکست Backend: `composer audit` و پنج Advisory در `symfony/http-kernel`, `symfony/mailer`, `symfony/routing`.
- مقایسهٔ lockfile:

| بسته | `main` | `develop` |
|---|---|---|
| symfony/http-kernel | v8.1.11 | v8.1.12 |
| symfony/mailer | v8.1.10 | v8.1.12 |
| symfony/routing | v8.1.11 | v8.1.12 |
| symfony/http-foundation | v8.1.11 | v8.1.12 |
| symfony/mime | v8.1.10 | v8.1.12 |

- علت شکست Frontend: بررسی وابستگی‌های با آسیب‌پذیری با شدت بالا.
- راه‌حل درست: رفع امن وابستگی‌ها؛ **نه** تضعیف `EnvironmentValidator` و **نه** افزودن متغیر ساختگی.

## 3. اثر کامیت اشتباه روی بسته‌ها

- `deploy/production:src/utils/adminOrderEdit.ts` → وجود ندارد.
- `deploy/staging:src/utils/adminOrderEdit.ts` → وجود ندارد.
- `develop:src/utils/adminOrderEdit.ts` → وجود ندارد.
- بنابراین کامیت اشتباه فقط در تاریخ `main` باقی است و اثر Runtime نداشته است.

## 4. یافتهٔ امنیتی مستقل

بستهٔ فعلی Production (ساخته‌شده از `e35f414e…`) نسخه‌های آسیب‌پذیر Symfony را دارد. این وضعیت **نتیجهٔ** کامیت اشتباه نیست و پیش از آن هم وجود داشته، اما یک ریسک مستقل برای نسخهٔ در حال اجراست. رفع آن باید در `develop` (که هم‌اکنون روی 8.1.12 است) و از مسیر Release Candidate و QC استیجینگ انجام شود، نه با تغییر مستقیم Production.

## 5. وضعیت قابلیت ثبت سفارش POS (خطای ۵۰۰ «Server error»)

- ریشهٔ خطا: کلید Idempotency با پیشوند (`pos-<uuid>`، ۴۰ کاراکتر) در ستون `uuid`/`char(36)` ذخیره می‌شد و درج کلید **بعد از commit** تراکنش سفارش شکست می‌خورد.
- اصلاح روی `develop` ادغام شده است: کامیت `f0ca2c9d` («make POS idempotency atomic and prefix-safe») شامل مسیر `atomic` برای درج کلید داخل همان تراکنش و migration `2026_11_29_000001_widen_idempotency_keys_key_column.php` با عرض ۱۲۸ و rollback ایمن (در صورت وجود کلید بلندتر از ۳۶، rollback به‌جای حذف داده خطا می‌دهد).
- شاهد انتشار: بستهٔ زندهٔ استیجینگ (`5c75e019…`) از نوادگان `f0ca2c9d` است (`git merge-base --is-ancestor` → YES) و run `46421014372` موفق بوده است.
- **NOT TESTED:** رفتار واقعی «ثبت فاکتور» در پنل روی `dev.otragh3.ir` پس از این انتشار با کلیک مالک تأیید نشده است؛ فقط شاهد کد + بسته + CI وجود دارد.

## 6. اقدام‌های مجاز بعدی (به ترتیب)

1. تأیید مالک برای ادغام PR #101 (فقط حذف فایل) پس از سبزشدن CI.
2. رفع مانع امنیتی CI روی خط `main`: PR #103 آماده و Draft است (فقط `composer.lock`)؛ پس از تأیید و ادغام، PR #101 باید از `main` تازه‌سازی شود — بدون تضعیف گارد محیط یا آستانهٔ audit.
3. بررسی PRهای #96، #99، #100 و Issueهای باز مرتبط؛ هیچ ادغام خودکار.
4. ساخت Release Candidate یکپارچه روی `develop` و گرفتن تأیید SHA دقیق برای Staging.
5. اجرای QC کامل Staging (Zibal Sandbox، SMS کنترل‌شده، احراز هویت، فاکتور، حساب مشتری، امنیت، رگرسیون) و سپس گزارش آمادگی.
6. Production فقط با تأیید جداگانهٔ مالک.

## 7. مسیر بازگشت (Rollback)

- اصلاح `main`: revert کردن PR #101 یا revert دستی همان commit؛ بدون اثر روی بسته‌های منتشرشده.
- Staging: استقرار مجدد بستهٔ قبلی از طریق `deploy-backend.sh <release-id>`؛ SHA بستهٔ جاری `c2f9afca…` و بستهٔ قبلی قابل بازیابی از تاریخچهٔ `deploy/staging` است.
- Migration idempotency: `php artisan migrate:rollback --step=1`؛ در صورت وجود کلید بلندتر از ۳۶ کاراکتر، rollback عمداً متوقف می‌شود و حذف داده انجام نمی‌شود.

## 8. بازتولید مستقل مانع امنیتی و اصلاح آماده (2026-12-01)

روی همان پایهٔ `main` (بدون اعمال هیچ تغییری روی سرور یا Environment):

```
composer audit --locked --no-interaction   # روی lockfile فعلی main
→ exit 1، پنج Advisory:
   symfony/http-kernel v8.1.11 — CVE-2026-133743
   symfony/mailer      v8.1.10 — CVE-2026-133751، CVE-2026-133755
   symfony/routing     v8.1.11 — CVE-2026-133746، CVE-2026-133754
```

هر پنج مورد در `8.1.12` رفع شده‌اند. اصلاح آماده در **PR #103** (Draft، base=`main`، فقط `backend/composer.lock`، +۸۶/−۶۴):

```
symfony/routing           v8.1.11 → v8.1.12
symfony/mailer            v8.1.10 → v8.1.12
symfony/http-kernel       v8.1.11 → v8.1.13
symfony/http-foundation   v8.1.11 → v8.1.13
symfony/mime              v8.1.10 → v8.1.12
symfony/var-dumper        v8.1.10 → v8.1.12
symfony/error-handler     v8.1.10 (بدون تغییر)
symfony/event-dispatcher  v8.1.5  (بدون تغییر)
egulias/email-validator   4.0.4  → 4.0.5
composer audit --locked   → «No security vulnerability advisories found» (exit 0)
```

- همهٔ بسته‌های Symfony روی `8.1.*` قفل شدند تا هیچ‌چیز به `8.2.x` رانش نکند؛ `composer.json`، workflow، `EnvironmentValidator` و آستانهٔ audit دست‌نخورده‌اند.
- **NOT TESTED در این مرحله:** اجرای کامل PHPUnit/Pint/PHPStan روی همین branch؛ مرجع، CI خود PR #103 است.
- **ادغام نشده و مجاز نیست بدون تأیید مالک.** تا زمان ادغام، PR #101 همچنان در `composer audit` قرمز خواهد بود.
- مانع مستقل Frontend (۳ high و ۱ critical در `npm audit --omit=dev`) هنوز باز است و اصلاح آن نیازمند بررسی مسیرهای گذرا و به‌روزرسانی نسخه‌های پچ‌شده روی branch جداگانه است؛ `npm audit fix` کورکورانه مجاز نیست.
- لایه‌هایی که در این ممیزی بررسی و برای خروجی معتبر کافی ارزیابی نشدند: PHPStan/Composer audit در یک worktree با vendor symlink (خطای autoload، نه نقص مخزن)، و SHA زندهٔ کد روی هاست Production.

## 9. بازخوانی دوم وضعیت زنده — 2026-12-01

هدف: اثبات اینکه اصلاح `main` تا این لحظه نهایی شده یا نه، و رفع تناقض میان یادداشت‌های قبلی (ادعای «readiness gate» به‌عنوان علت شکست PR #101).

| مورد | نتیجه | شاهد |
|---|---|---|
| HEAD `main` | **FAIL** | همان `e47592ee2c8079e9340aaa70aee4fb5f2611ca31`؛ بدون کامیت جدید |
| فایل ناخواسته روی `main` | **FAIL** | `src/utils/adminOrderEdit.ts` با blob `62441d60592a683d7b9bc679e7e2f69b86fd1d0b` هنوز در درخت `main` |
| CI روی HEAD `main` | **FAIL** | check runهای run `46494390128` و `46494390002` هر دو `failure` |
| محافظت شاخهٔ `main` | **FAIL** | `protected: false` (`branches/main`) |
| PR #103 (اصلاح lock) | **PASS** | `mergeable: clean`، CI «Format, analyse, migrate, test» → `success` در run `46592698248`، head `1df4106cb97bee99eaf3800d89f12036e2b02a4b` |
| PR #101 (حذف فایل) | **BLOCKED** | Draft، `mergeable_state: unstable`؛ CI آن run `46502983543` → `failure` |

**اصلاح تشخیص قبلی:** علت شکست backend در PR #101 همان `composer audit` و پنج Advisory سیمفونی است؛ پیام مربوط به متغیرهای monitoring فقط هشدار بود و `Environment validation passed` ثبت شده بود. یادداشت‌های قدیمی‌تر که «readiness gate» را علت اصلی می‌دانستند دیگر معتبر نیستند و صرفاً تاریخچه‌اند.

**وضعیت نهایی این مرحله:** هیچ ادغام، dispatch، انتشار، Migration یا تغییر سرور/دیتابیس انجام نشد. اصلاح `main` فقط پس از ادغام #103 و سپس #101 کامل می‌شود؛ هر دو نیازمند تأیید صریح مالک‌اند.

## 10. توپولوژی شاخه‌ها و قفل Production

پنج شاخهٔ بلندمدت که باید حفظ شوند (هیچ‌کدام حذف یا بازنویسی نمی‌شوند):

| شاخه | نقش | SHA فعلی | وضعیت مجاز |
|---|---|---|---|
| `main` | خط اصلی/آزادسازی | `e47592ee…` | فقط اصلاح از مسیر PR تأییدشده؛ بدون push مستقیم |
| `develop` | خط توسعه و RC | `05b367ca…` | توسعه عادی با PR |
| `deploy/staging` | بستهٔ سرو‌شدهٔ استیجینگ | `c2f9afca…` | فقط با workflow منتشر و SHA تأییدشده |
| `deploy/production` | بستهٔ Production | `68ca2eca…` | **قفل مطلق** — هیچ تغییر/انتشار تا اعلام صریح مالک |
| `deploy/frontend` | بستهٔ فرانت استیجینگ | `bf0df69c…` | فقط با workflow منتشر |

قواعد ثابت:

- `otragh3.ir` محصول زندهٔ اصلی است؛ در طول این قفل هیچ deploy، promote، dispatch، Migration، تغییر Environment/Secret یا تغییر فایل روی `deploy/production` مجاز نیست.
- ادغام `develop` به شاخه‌های deployment ممنوع است؛ فقط promotion دستی همان بستهٔ تأییدشده.
- هیچ شاخه‌ای بدون مجوز صریح حذف نمی‌شود؛ فهرست بازنشستگی فقط پیشنهاد است.
- هر پنج شاخه در حال حاضر `protected: false` هستند؛ فعال‌سازی Ruleset از API با HTTP 403 (محدودیت پلن/مجوز) ممکن نیست و نیازمند اقدام مالک در UI گیت‌هاب است.
