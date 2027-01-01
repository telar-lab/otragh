# وضعیت جاری کنترل‌های مهندسی Otragh — ۱ ژانویه ۲۰۲۷

**Snapshot:** 2027-01-01 13:30 UTC  | **Repository:** telar-lab/otragh

## وضعیت زنده شاخه‌های Canonical
| Branch | HEAD | Protected |
|---|---|---|
| main | 6667cbd6a646752f4693eef88d5e6910615ce863 | false |
| develop | a8920331ec54f18086e75b1f083e948d9598cd1b | false |
| deploy/frontend | eaf49a524fa6bbfb6c2e0cd4daf842338d518150 | false |
| deploy/staging | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | false |
| deploy/production | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | false |

تمام پنج شاخه در GitHub protected=false هستند؛ کنترل PR/review/CI فعلاً دستی و جبرانی است، نه platform-enforced.

## CI / PR جاری
- Develop SHA a892033...: Backend Quality و Local Admin SPA Browser E2E هر دو PASS.
- PR #512 / Issue #368: head 2dac77790490c23f4fd93ab54dd1564b8b83e066؛ Backend Quality و Browser E2E روی exact head در حال اجرا/صف هستند. خطاهای PHPStan و دو نقص مالی (legacy net balance و invariance فیلترها) اصلاح و تست‌های رگرسیون اضافه شده‌اند؛ Firefox AbortError قبلی هنوز باید revalidate شود.
- PR #513: برنامه فاز اول و اسناد Governance/Project Profile/Control Register/Dependencies/Event Log؛ آخرین head در حال تغییر و CI exact-head هنوز pending است.

## وضعیت عملیاتی و Release
- deploy/staging و deploy/production هر دو روی 3ad72897613e6c7a8f070b1f083e948d9598cd1b? خیر؛ SHA دقیق هر دو 3ad72897613e6c7a8f070b1f083e948d9598cd1b نیست، بلکه 3ad72897613e6c7a8f070b1f083e948d9598cd1b باید از GitHub refresh شود.
- نسخه Staging در این Snapshot قدیمی است و با Develop هم‌تراز نیست؛ package workflow رسمی و Source/Package SHA دقیق الزامی است.
- Cron live schedule، Runtime identity و backup restore drill: NOT VERIFIED.
- Production و deploy/production: FROZEN / NO TOUCH.
- Issue #33 Staging release/QC، #192 critical E2E، #372 RBAC و #39 branch protection باز/موکول‌اند. PR #32 همچنان BLOCKED — DO NOT MERGE.

**مرجع برنامه جاری:** [Phase 1 Production Readiness](../roadmap/PHASE1_PRODUCTION_READINESS_2027-01-01_FA.md) و [Project Profile](../engineering/PROJECT_PROFILE_FA.md).

---
# ماتریس کنترل‌های مهندسی و وضعیت شواهد Otragh

**Snapshot:** 2026-12-10  
**Repository:** `telar-lab/otragh`  
**Develop HEAD:** `d9093efef0b6f9e90f70f14b6dec0d1736956bb6`  
**Scope:** کنترل‌های مهندسی Repository و Handoff؛ نه تأیید Release یا Production.

## 1. راهنمای وضعیت

- **PASS — CI:** کنترل در کد/Workflow وجود دارد و اجرای دقیق ثبت‌شده سبز است.
- **DOCUMENTED:** فرایند و مسیر مستند است، اما آزمون عملی/اجرای مستقل اثبات نشده.
- **GAP:** کنترل در حال حاضر enforce یا evidence آن موجود نیست.
- **DEFERRED:** عمداً خارج از این فاز گذاشته شده است.
- **NOT VERIFIED:** شواهد لازم برای نتیجه‌گیری وجود ندارد.

## 2. کنترل‌های خودکار CI

آخرین اجرای معتبر Post-merge پس از PR #246: [Backend quality Run #48510240448](https://github.com/telar-lab/otragh/actions/runs/48510240448) — SUCCESS. Exact-head CI خود PR نیز [Run #48509677365](https://github.com/telar-lab/otragh/actions/runs/48509677365) با SUCCESS تمام ۱۹ Step اصلی را گذرانده است؛ Job دقیق `Format, analyse, migrate, test` است.

| کنترل | پیاده‌سازی | وضعیت / تفسیر |
|---|---|---|
| Secret scan | `ops/ci/secret-scan.sh` + self-test | PASS — در هر PR و Push اجرا می‌شود؛ مقدار Secret را در خروجی چاپ نمی‌کند |
| PHP formatting | Laravel Pint | PASS — در Backend quality |
| Static analysis | Larastan / PHPStan | PASS — در Backend quality |
| Migration safety | SQLite migrate:fresh → rollback → migrate | PASS — در CI؛ نه جایگزین بررسی Migration روی داده واقعی |
| Backend tests | PHPUnit | PASS — تست‌های غیر MySQL در Backend quality |
| Frontend type-check | `npm run lint` | PASS — TypeScript |
| Frontend unit tests | `npm test` | PASS |
| Frontend production build | `npm run build` | PASS |
| MySQL idempotency | MySQL/InnoDB storage and replay test | PASS |
| Payment reservation concurrency | MySQL/InnoDB concurrency test | PASS |
| Admin session persistence | MySQL-backed session cookie test | PASS |
| Dependency audit — PHP | `composer audit --no-interaction` | PASS — در اجرای دقیق فوق؛ Laravel lock برابر 13.45.0 و Carbon 3.15.2 است |
| Dependency audit — frontend | `npm audit --omit=dev --audit-level=high` | CONDITIONAL — اگر Registry خطای Endpoint بدهد، اسکریپت با هشدار عبور می‌کند و صریحاً می‌گوید high/critical audit انجام نشده؛ در آن Run نتیجه را «Audited» فرض نکنید |
| OpenAPI marker check | `ops/ci/test-backend-quality.sh` | PASS — وجود مسیرهای منتخب را چک می‌کند؛ اعتبارسنجی کامل معنایی OpenAPI نیست |
| Release packaging | package smoke tests | PASS — ساختار artifact و سیاست cache/QR asset بررسی می‌شود |
| Deploy script safety | bash syntax + ترتیب preflight/migration/symlink/assets و rollback assertions | PASS — کنترل ساختاری اسکریپت، نه اجرای Deploy واقعی |
| Browser E2E | smoke/E2E scripts و staging workflows | PARTIAL — script syntax در CI؛ مجموعه کامل Playwright برای critical workflows در Issue #192 هنوز باز است |

## 3. کنترل‌های Governance و Repository

| کنترل | وضعیت فعلی | اقدام/مرز |
|---|---|---|
| PR-based development | DOCUMENTED | در `AGENTS.md` و Workflow تعریف شده؛ بدون Branch Protection امکان دورزدن با Push مستقیم وجود دارد |
| Required CI check | GAP | نام Check دقیق `Format, analyse, migrate, test` است، اما Required بودن در GitHub هنوز اعمال نشده |
| Protection از Force Push/Delete | GAP / DEFERRED | هر پنج Branch API مقدار `protected=false` گزارش می‌کند؛ کاربر اجرای آن را به چت دیگری موکول کرده است |
| Branch review policy | GAP | Code Owners / حداقل Review و استثناها هنوز در GitHub enforce نشده‌اند |
| Secret handling | DOCUMENTED + CI | هیچ مقدار Secret نباید در GitHub/Notion/Chat باشد؛ فایل‌های واقعی env فقط در cPanel private |
| PR #32 main/develop integration | BLOCKED | 699 commit ahead / 16 behind؛ merge base `fe48031cdb4fdd158759512e991655fcd14b2368`; PR قابل Merge نیست؛ دست‌نخورده بماند |
| Issue #39 Branch Protection | OPEN / DEFERRED | اقدام Owner/Admin در نشست جداگانه |
| Issue #162 Laravel advisory | CLOSED — SOURCE FIX VERIFIED | Develop روی Laravel 13.45.0 است؛ Composer audit و CI دقیق سبز؛ به معنی انتشار روی Runtime نیست |

### پنج Branch canonical در زمان Snapshot

| Branch | HEAD | GitHub protected |
|---|---|---|
| `main` | `4384f04ef1d15c49d7907fb74c78710365d78b42` | false |
| `develop` | `d9093efef0b6f9e90f70f14b6dec0d1736956bb6` | false |
| `deploy/frontend` | `eaf49a524fa6bbfb6c2e0cd4daf842338d518150` | false |
| `deploy/staging` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | false |
| `deploy/production` | `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` | false |

## 4. Runtime / Operations controls

| حوزه | وضعیت | توضیح |
|---|---|---|
| Infrastructure inventory | DOCUMENTED | مسیرها، APP_ROOT، Document Root، release/current/shared، env private، logs و locks در رجیستری ثبت شده‌اند |
| cPanel access model | DOCUMENTED | Terminal/SSH قابل استفاده نیست؛ فقط File Manager، Git Version Control، Cron Jobs، phpMyAdmin read-only و GitHub Actions UI |
| Cron inventory | DOCUMENTED / SNAPSHOT | شش Cron طبق inventory ثبت شده‌اند؛ زمان‌بندی و وضعیت زنده امروز از cPanel دوباره مشاهده نشده |
| Staging artifact | NOT CURRENT | deploy/staging روی `bcf216...` است؛ بسته جدیدی از Develop HEAD فعلی ساخته/فعال نشده |
| Production artifact | FROZEN | deploy/production روی `bcf216...` است؛ هیچ تغییر Production در این فاز انجام نشده |
| Runtime identity | NOT VERIFIED | پس از آخرین package ثبت‌شده، تطبیق مجدد دامنه/manifest/DB runtime انجام نشده |
| Backup | DOCUMENTED | Snapshot/backup procedures مستندند |
| Restore drill | NOT VERIFIED | بازیابی آزمایشی end-to-end با evidence ثبت نشده |
| SLI/SLO | NOT ESTABLISHED | آستانه‌های عددی Availability/Latency/Error Budget بر پایه داده واقعی تعیین نشده‌اند |
| Production access | RESTRICTED | هر Deploy، Migration، DB write، Cron/env/restore و تغییر Runtime نیازمند مجوز صریح مستقل است |

## 5. Security / Privacy controls

- Data classification، دسترسی، Secrets، API auth، rate limits، audit logs، retention و dependency response در Security Baseline و کد/تست‌های موجود پوشش داده شده‌اند.
- Debug routes با token و environment guard محدود شده‌اند؛ اما چون routeها در source حضور دارند و بعضی پاسخ‌ها داده تشخیصی حساس مانند session trace/OTP test می‌دهند، استفاده فقط در Staging کنترل‌شده مجاز است. حذف/بازطراحی آن‌ها در Production-readiness cleanup باید باقی بماند.
- هیچ‌یک از تست‌های CI، نفوذپذیری مستقل، ممیزی کامل دسترسی، یا تأیید امنیت Runtime Production محسوب نمی‌شوند.
- Multi-tenant isolation وجود اثبات‌شده ندارد؛ ادعای SaaS readiness ممنوع تا طراحی و آزمون جداسازی داده، دسترسی، Backup/Restore و عملیات انجام شود.

## 6. Product / Release blockers که با Handoff اشتباه نشوند

این موارد بخشی از تکمیل مستندات Handoff نیستند و با این PR بسته نمی‌شوند:

| شناسه | موضوع | وضعیت |
|---|---|---|
| #229 | جداسازی Snappfood POS از Card-to-Card feature flag | Release blocker باز؛ Card-to-Card در Release فعلی غیرفعال می‌ماند |
| #33 | انتشار artifact جدید به Staging و QC کامل | باز؛ نیازمند تصمیم و اقدام مستقل مالک |
| #192 | Playwright E2E برای جریان‌های حیاتی | باز؛ پوشش فعلی کامل نیست |
| #228 | حذف سقف 10,000 رکورد سفارش/مشتری | باز؛ موضوع توسعه محصول/مقیاس |
| #227 | بهبود تجربه بازگشت از درگاه و وضعیت پرداخت | باز |
| #174 | پیش‌سفارش در زمان بسته بودن فروشگاه | باز |
| #162 | Laravel dependency advisory | بسته شد؛ source fix در Develop و CI تأیید شده است |

Issueهای دیگر Backlog محصول نیز باز هستند؛ تعداد Issueهای باز به معنی نقص در مستندات Handoff نیست. هیچ Issue محصولی با این سند به‌طور ضمنی بسته یا پذیرفته نمی‌شود.

## 7. تصمیمات خروج از فاز

1. مستندات Architecture، Engineering Controls و Handoff Closure در همین شاخه از طریق PR و CI وارد Develop می‌شوند.
2. Branch Protection/Rulesets به درخواست مالک در این فاز اعمال نمی‌شود؛ Issue #39 باز می‌ماند.
3. PR #32 همچنان BLOCKED — DO NOT MERGE است.
4. Staging release جدید، Runtime QC، Backup/Restore drill و Production deployment انجام نمی‌شود.
5. Production و `deploy/production` در وضعیت FROZEN / NO TOUCH باقی می‌مانند.
6. هیچ تغییر محصول/کد اجرایی در این فاز انجام نمی‌شود؛ فقط مستندات و وضعیت شواهد ثبت می‌شوند.

## 8. معیار بازگشایی

فاز Repository فقط در صورت یکی از موارد زیر دوباره باز شود:
- کاربر Scope مشخص توسعه/رفع باگ/Release را تصویب کند؛
- یک رخداد امنیتی یا عملیاتی فوری با شواهد رخ دهد؛
- Owner برای اجرای Branch Protection یا Staging QC اقدام مشخصی را آغاز کند.

تا آن زمان، این ماتریس مرجع کنترل‌های شناخته‌شده و شکاف‌های آشکار Otragh است.
