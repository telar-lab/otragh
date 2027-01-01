# رجیستری وابستگی‌ها و موانع Otragh

**Snapshot:** 2027-01-01
**مرجع:** برنامه آمادگی Production فاز اول.

| ID | وابستگی/مانع | اثر | وضعیت | شرط رفع / اقدام بعدی |
|---|---|---|---|---|
| BLK-001 | Issue #368: تکمیل UI/Export صورت‌حساب مشتری | مانع تکمیل Customer 360 و پذیرش مالی | IN PROGRESS | API PR #514 ادغام شد؛ UI، PDF/Excel، drill-down و آزمون کامل باقی است |
| BLK-003 | Staging package قدیمی | نسخه جاری Develop در Runtime پذیرش نشده | OPEN | Preflight read-only، exact Source/Package SHA، approval دقیق و package workflow رسمی؛ هیچ dispatch در این برنامه |
| BLK-004 | Issue #33 Release/QC | گیت پذیرش Staging باز | OPEN | بعد از Sprint 0 و Preflight، QC رفتاری کامل |
| BLK-005 | Issue #192 E2E critical journeys | پوشش Browser/Runtime کامل نیست | OPEN | تکمیل ماتریس Chromium/Firefox، responsive و session transitions |
| BLK-006 | Issue #372 RBAC | نقش‌ها و مجوزهای واقعی هنوز نیازمند تکمیل/اثبات‌اند | OPEN | Backend enforcement و negative authorization tests |
| BLK-007 | Branch protection | پنج شاخه canonical protected=false | GAP / OWNER DEFERRED | manual PR/review/exact-SHA CI؛ تغییر تنظیمات فقط با اقدام مجاز Owner |
| BLK-008 | Cron poller / cPanel live schedule | خطر انتشار خودکار در زمان نامناسب | NOT VERIFIED | قبل از package publication، snapshot تازه از Cron UI و Preflight توسط مالک؛ بدون تغییر Cron |
| BLK-009 | Backup restore drill | قابلیت بازیابی عملی اثبات نشده | NOT VERIFIED | non-production restore drill و ثبت زمان/نتیجه |
| BLK-010 | Main/Develop divergence و PR #32 | خطر ادغام تاریخچه ناسازگار | BLOCKED | PR #32 دست‌نخورده بماند تا ممیزی کامل و تصمیم مستقل؛ هیچ merge مستقیم |
| BLK-011 | Issue #39 Branch Protection | تنظیمات native عمداً به اقدام جداگانه مالک موکول شده | DEFERRED | فقط در دامنه اقدام جداگانه Owner/Admin |
| BLK-012 | Support/Incident owner و SLI/SLO | عملیات پشتیبانی و سطح خدمت کامل تعریف نشده | NOT VERIFIED | ثبت مسئول، escalation، baseline و آستانه‌های اندازه‌گیری |

## قواعد
- مانع فقط با تحقق شرط رفع و شواهد بسته می‌شود؛ صرفاً acknowledge یا comment کافی نیست.
- اگر وضعیت واقعی محیط یا Cron در دسترس نیست، NOT VERIFIED باقی می‌ماند.
- Production، DB write، Migration، Cron/env/access/DNS، پرداخت واقعی و پیامک انبوه خارج از این برنامه‌اند.
- این رجیستری append/update کنترل‌شده دارد؛ تاریخچه تغییر وضعیت در Event Log ثبت می‌شود.

| BLK-002 | Post-merge CI روی develop f4c2513 | اثبات کیفیت merge commit | IN PROGRESS | Backend Quality #53149075261 و Browser E2E #53149075309 هر دو PASS شوند |
| BLK-013 | PR #515 مستندات قدیمی | SHA/اختیارها با وضعیت جاری ناسازگار | SUPERSEDED | PR جدید مستندات پس از Merge #514 جایگزین شود |


## BLK-006 update — 2027-01-01

Issue #372 remains OPEN. PR #527 (order support/fulfilment projections) and PR #528 (business capability manifest) are merged to Develop with exact-head CI PASS. The capability manifest is not yet consumed by the SPA; broad legacy Admin endpoints and service actions remain under compatibility enforcement review. Post-merge CI for PR #528 is pending in this snapshot. Owner bootstrap remains dry-run-only/unexecuted; no legacy membership mapping, migration or backfill has occurred. Continue endpoint/service enforcement and separation-of-duties; do not close BLK-006 until complete acceptance and Staging QC.
