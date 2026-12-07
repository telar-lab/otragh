# گزارش ممیزی مخزن Otragh و اصلاح نوار تب‌های Admin

تاریخ: 2026-12-07

## تصمیم UX

تب‌ها باید در تمام تعدادها اندازه و تراز ثابت داشته باشند. اسکرول افقی فقط در tablist انجام می‌شود و scrollbar باریک در lane رزروشدهٔ زیر تب‌ها دیده می‌شود. هیچ اسکرول عمودی در strip مجاز نیست. کنترل + بیرون از scrollport باقی می‌ماند.

## تغییر فنی در حال بررسی

- شاخه: `fix/admin-tab-strip-visible-scrollbar`
- پایه: `develop` در SHA `a85fd1422633f1ccd47cee6598a9ff4a116bc759`
- ابتدا تست قرارداد layout تغییر داده شد تا وجود lane قابل مشاهده را الزام کند.
- سپس کلاس‌های layout، CSS scrollbar و ارتفاع wrapper کنترل‌های کنار تب‌ها اصلاح شدند.
- مسیرهای تغییر: `src/adminTabs.test.ts`, `src/utils.ts`, `src/components/AdminDashboard.tsx`, `src/index.css`.
- هنوز CI و پذیرش Staging انجام نشده؛ هیچ ادعای PASS یا انتشار مطرح نیست.

## ممیزی Issues

در snapshot GitHub: ۶۶ Issue واقعی، ۳۸ باز و ۲۸ بسته.

Issueهای باز شامل #192، #185، #174، #162، #160، #159، #158، #138، #115، #114، #111، #109، #97، #83، #82، #79، #56، #51، #50، #49، #43، #42، #41، #39، #37، #36، #33، #31، #30، #29، #28، #27، #26، #23، #22، #21، #20 و #6 هستند.

دسته‌بندی اجرایی:
- پذیرش Staging/UX: #160 و #185 (تب‌ها)، #158 و #159 (داشبورد/کاتالوگ)، #109 و #111 (checkout و deep-link)، #97، #79، #82، #83 و #20.
- پرداخت و POS: #26، #31، #37، #41، #42، #43، #49، #50، #51، #56، #82، #83 و #115.
- SMS و احراز هویت: #6 (تعویق‌داده‌شده)، #23، #30، #36، #20 و #22.
- معماری/امنیت/حاکمیت: #114، #162، #39.
- محصول/roadmap: #174.
- کنترل انتشار و کیفیت: #33 و #192.
این دسته‌بندی صرفاً inventory است؛ issueها بدون بررسی شواهد اختصاصی، merge commit، runtime و معیار پذیرش بسته نمی‌شوند.

## ممیزی Pull Requests

در snapshot: ۱۴۹ PR؛ ۱۱۲ merged، ۳۵ بسته بدون merge و ۲ باز:
- #202: PR مستنداتی به Develop.
- #32: PR از Develop به Main؛ **BLOCKED — DO NOT MERGE** تا reconciliation تاریخچهٔ Main/Develop.
هیچ PR قدیمی صرفاً به دلیل closed بودن حذف/بازنویسی نشده است. PRهای closed-unmerged باید از نظر unique commits و جایگزین‌شدن قبل از cleanup بررسی شوند.

## ممیزی Branchها

۱۵۶ branch ref در snapshot:
- ۵ canonical: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`.
- ۱۱۲ head مربوط به PRهای merged.
- ۳۴ head مربوط به PRهای closed-unmerged که نباید بدون بررسی unique work حذف شوند.
- ۱ head مربوط به PR #202.
- ۴ branch بدون association مستقیم با PR در snapshot اولیه؛ شامل branch جدید این اصلاح و سه ref قدیمی.
- یک PR بستهٔ بدون merge در فهرست PRها branch head قابل مشاهده نداشت؛ بنابراین تعداد PRها و branch refs الزاماً یک‌به‌یک نیست.

### پنج شاخهٔ canonical

| Branch | SHA | وضعیت |
|---|---|---|
| develop | `a85fd1422633f1ccd47cee6598a9ff4a116bc759` | baseline کد پیش از این تغییر |
| main | `94bfdebc9966c99af99c36c67932b9b44c134d2c` | شاخهٔ اصلی؛ ادغام PR #32 ممنوع تا reconciliation |
| deploy/frontend | `970bd6b177375ca8bc548126e2073ac0c69e7460` | artifact branch |
| deploy/staging | `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e` | artifact branch؛ source ثبت‌شدهٔ Staging برابر `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` |
| deploy/production | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | **FROZEN / NO TOUCH** |

هیچ branch حذف یا force-updated نشده است.

## ایمنی و انتشار

- تغییر فعلی فقط frontend/CSS/test است؛ هیچ API، DB، migration، Cron، cPanel، پرداخت، SMS یا Production تغییری ندارد.
- اجرای Staging فقط پس از CI سبز، ساخت بسته از مسیر رسمی، تطبیق manifest/source/package SHA، read-only preflight و تأیید صریح مالک مقید به همان SHA مجاز است.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH.


## 2026-12-07 — اصلاح تکمیلی نوار تب‌ها و وضعیت ممیزی جاری

- PR #218 روی شاخهٔ `fix/admin-tab-strip-visible-scrollbar` باز است؛ کد UI و CSS این اصلاح در commit `7c65549eee10119d07a803054df8d6efc1b3019b` ثبت شده است و base Develop `a85fd1422633f1ccd47cee6598a9ff4a116bc759`.
- اصلاح قبلی `scrollbar-none` را از tablist حذف می‌کند و scrollbar افقی باریک را در lane رزروشدهٔ زیر تب‌ها نمایش می‌دهد؛ ارتفاع تب‌ها ثابت می‌ماند و overflow عمودی ممنوع است.
- PR #218 با #160 و #185 مرتبط است؛ هر دو issue تا پذیرش بصری روی SHA دقیق Staging باز می‌مانند.
- CI PR هنوز در وضعیت queued است و هیچ نتیجهٔ سبز ثبت نشده؛ تا دریافت نتیجه، merge ممنوع است.
- Develop: `a85fd1422633f1ccd47cee6598a9ff4a116bc759`. بستهٔ فعلی Staging: branch `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e`، source `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21`، build run `47888102570`. PR #218 روی Staging منتشر نشده است.
- مقایسهٔ Develop با Staging: ۸۰۰ ahead / ۱۲۸ behind؛ مقایسهٔ Develop با Main: ۶۷۵ ahead / ۱۴ behind. هر دو diverged هستند؛ branch historyها را merge نکنید.
- PR #32 همچنان BLOCKED — DO NOT MERGE؛ PR #202 نیز به‌دلیل base قدیمی و divergence باید پیش از هر merge با checkpoint جدید تطبیق داده شود.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH.


## ممیزی نهایی پس از بازشدن PR #218 — 2026-12-07

Snapshot به‌روز GitHub پس از ایجاد PR #218:
- Issues: ۶۶ واقعی؛ ۳۸ باز و ۲۸ بسته. همهٔ ۳۸ Issue باز با عنوان، بدنه، برچسب‌ها و آخرین کامنت‌های مرتبط مرور شدند؛ هیچ Issue بدون پذیرش اختصاصی بسته نشد.
- Pull Requests: ۱۵۰؛ ۱۱۲ merged، ۳۵ closed-unmerged و ۳ open: #218 (اصلاح نوار تب‌ها به Develop)، #202 (checkpoint مستنداتی قدیمی به Develop) و #32 (ادغام Develop به Main).
- Branch refs: ۱۵۶؛ ۵ canonical، ۱۱۲ شاخهٔ head مربوط به PRهای merged، ۳۴ شاخهٔ head مربوط به PRهای closed-unmerged، ۲ شاخهٔ head مربوط به PRهای باز (#202 و #218)، و ۳ شاخهٔ orphan بدون PR فعال.
- PR #208 یک PR بستهٔ بدون merge است که head branch آن دیگر در refs وجود ندارد؛ ۳ orphan موجود عبارت‌اند از `fix/issue-43-storefront-order-creation-2026-12-04`, `fix/issue-109-checkout-validation-rebased-2026-12-01`, `review/zibal-core-f6d35e2`.
- هیچ branch حذف، rename یا force-updated نشده است. هیچ PR تاریخی بسته‌ای دوباره باز یا merge نشده است.
- PR #202: base آن Develop قدیمی است و در مقایسه با Develop فعلی ۳ commit جلو و ۱۴ commit عقب است؛ محتوای یکتای payment handoff باید قبل از هر تصمیم حفظ/تطبیق داده شود. فعلاً merge نشود.
- PR #32: Develop نسبت به Main برابر ۶۷۵ ahead و ۱۴ behind است، merge base `fe48031cdb4fdd158759512e991655fcd14b2368`; همچنان BLOCKED — DO NOT MERGE.
- Develop نسبت به Staging artifact branch برابر ۸۰۰ ahead و ۱۲۸ behind است، merge base `7a2563019adff4fb4be4410c81bada949dad3f71`. manifestهای Staging source `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را ثبت می‌کنند؛ PR #218 هنوز روی Staging منتشر نشده است.
- CI PR #218 هنوز نتیجهٔ GitHub Actions ندارد؛ check suiteهای خارجی queued هستند. queued به معنی PASS نیست؛ merge تا دریافت CI واقعی ممنوع است.
- Production و `deploy/production` همچنان FROZEN / NO TOUCH.
