> **LATEST CHECKPOINT — 2026-12-09 (Production Release و بررسی مجدد Firefox) — supersedes older current-status claims below**
>
> - Production Package `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a` از Source `f4f0c9c19be380e145de57523004a31ec090b365` مستقر شد؛ CI #48371115257 و Promotion #48378607199 موفق‌اند؛ لاگ مالک تکمیل Deploy را در `2026-12-09T19:00:57Z` ثبت می‌کند.
> - خروجی مالک برای هر دو دامنه Staging و Production، `/up`، `/release.json` و `/api/v1/meta` را سالم و با Release identity یکسان نشان می‌دهد. URL Asset JS یکسان در هر دو دامنه نیز از نظر مالک باز شده است.
> - Chrome درست کار می‌کرد. Firefox پس از پاک‌کردن Cookies و Site Data نیز درست شد. چون چند نوع داده هم‌زمان پاک شده‌اند، علت دقیق این رخداد جدید مشخص نیست؛ آن را به‌عنوان recovery مشاهده‌شده ثبت کنید، نه root cause قطعی.
> - کد Production شامل `Cache-Control: no-store, no-cache, must-revalidate` برای SPA shell، سیاست no-store برای `index.html` و `release.json` در `public/.htaccess` و میدل‌ور `SuppressUnauthenticatedSessionCookie` است. تست‌های موجود `SpaShellCacheTest` و `SessionCookieStabilityTest` در سورس Release وجود دارند. فایل Service Worker در درخت Repository یافت نشد.
> - اقدام مهندسی بعدی: Issue #192 را برای E2E روی پروفایل مرورگر warm/دارای Site Data قبلی گسترش دهید؛ پیش از Deploy و پس از Deploy، shell/asset identity و session recovery را با Playwright بررسی کنید، بدون ذخیره Cookie/Token/HAR.
> - پذیرش HTTP/Asset/Browser بر اساس شواهد موجود PASS است؛ مقایسهٔ Baseline فقط‌خواندنی دیتابیس پس از Deploy هنوز انجام/گزارش نشده و باید جداگانه در phpMyAdmin توسط مالک تکمیل شود. تا آن زمان Data-Preservation Gate را کامل اعلام نکنید.
> - هیچ تغییر Production، Migration، SQL write، Cron/Scheduler/Queue، private env یا تست واقعی پرداخت/SMS در این بررسی جدید انجام نشد. Production پس از این Release دوباره NO TOUCH است مگر مجوز مستقل مالک.
>
> ---
>
> **LATEST CHECKPOINT — 2026-12-07 (رفع ریشه‌ای نشست مدیریت: کوکی در پاسخ‌های احرازنشده) — supersedes all below**  
>
> - ریشهٔ نهایی: `StartSession` لاراول به هر پاسخ (از جمله `401`، مسیرهای عمومی API، تصاویر `/storage/*` و پوستهٔ SPA) یک کوکی نشست تازه می‌چسباند. پاسخ دیررسِ احرازنشده/عمومی می‌توانست کوکی نشست معتبری را که ورود تازه ساخته بود با شناسهٔ خالی بازنویسی کند و کاربر «خارج‌شده» دیده شود؛ پاک‌کردن کوکی‌ها همان وضعیت ناسازگار را حذف می‌کرد و موقتاً درست به نظر می‌رسید.
> - اصلاح: میدل‌ور سراسری `SuppressUnauthenticatedSessionCookie` (ثبت در `backend/bootstrap/app.php`) در پاسخ‌های بدون کاربر احرازشده کوکی‌های `SESSION_COOKIE` و `XSRF-TOKEN` را حذف می‌کند؛ فقط `api/v1/auth/*` و `sanctum/csrf-cookie` (نشست‌ساز) و پاسخ‌های احرازشده کوکی خود را نگه می‌دارند. چرخش `remember_token` در خروج و قفل مسیر `session:{id}` حفظ شده‌اند.
> - شواهد: `SessionCookieStabilityTest` ۸ تست قرمز→سبز؛ `php artisan test --exclude-group=mysql` = ۳۹۱ سبز؛ Pint و PHPStan سبز. گزارش کامل: [`ADMIN_SESSION_ROOT_FIX_2026-12-07_FA.md`](../release/ADMIN_SESSION_ROOT_FIX_2026-12-07_FA.md).
> - ادغام: PR #214 (نسخهٔ rebase‌شدهٔ #213) با squash در `develop` ادغام شد؛ merge SHA برابر `b16439368363571158700a8422efbbbf65ec50d9`؛ Post-merge push CI run `47863723987` **SUCCESS** روی همان SHA. PR #213 بسته شد.
> - بستهٔ Staging منتشر شد: Source `b5a4ac3a7452a64f2a97be30351246bd604711a7` (run‌های `47868230866` / `47870355191` سبز)، Package SHA `deploy/staging` = `b7170a0f417d4e76196f6c0c69f0b6f43a2cf8e5`. `release.json` زنده هنوز `b1e68c21` (run `47827345538`) است؛ تأیید Preflight باید به Package SHA `b7170a0f…` مقید شود، نه Source SHA.
> - پذیرش runtime پس از فعال‌سازی بستهٔ Staging باز است (۲۰ چرخه Chromium + ۲۰ چرخه Firefox). هیچ Cron، `.env` یا Production در این کار تغییر نکرد. `deploy/production` همچنان **FROZEN / NO TOUCH** است.
>
> ---
>
> **پیش‌ازاین چک‌پوینت — 2026-12-07 (اصلاح UX خروج/تب‌ها/سایدبار — ریشهٔ نشست پس از چک‌پوینت بالا بسته شد)**  
>
> - سه اصلاح SPA در یک تغییر جدا: (۱) حذف فلش صفحهٔ ورود پس از «خروج از پنل مدیریت» با گارد `shouldRedirectAdminRouteToLogin` و وضعیت `isLoggingOut`؛ (۲) تعریف واقعی `.scrollbar-none` و اتصال آن به نوار تب‌ها تا با بیش از پنج تب، اسکرول‌بار بومی چیدمان را به‌هم نریزد؛ (۳) دکمهٔ ثابت «باشگاه مشتریان» در سایدبار بین پیامک و لاگ‌های دیباگ.
> - این تغییر **ریشهٔ ناپایداری نشست را رفع نمی‌کند**. صدور `Set-Cookie` نشست تازه در هر پاسخ `401` و ماندن قفل مسیر روی شناسهٔ قدیمی بعد از `session()->regenerate()` همچنان باز است و رفع قطعی آن به PR جداگانهٔ دو لایه (عدم صدور نشست در پاسخ احرازنشده + retry/confirm در `adminLogin`) نیاز دارد.
> - شواهد: `npm test` = ۱۶۳ تست سبز، `npm run lint` و `npm run build` سبز. رفتار runtime روی Staging پس از انتشار بررسی نشده است. هیچ deploy، Cron، `.env` یا Production تغییر نکرد. گزارش کامل: [`ADMIN_LOGOUT_FLASH_TABS_CLUB_2026-12-07_FA.md`](../release/ADMIN_LOGOUT_FLASH_TABS_CLUB_2026-12-07_FA.md).
>
> ---
>
> **LATEST CHECKPOINT — 2026-12-07 (ورود ادمین در Firefox: auto-fill بی‌رویداد)**  
>
> - نشانهٔ تعیین‌کننده: پروفایل **عادی** Firefox همهٔ تلاش‌های ورود ادمین را رد می‌کرد، اما همان حساب در تب Private همان مرورگر، در Chromium و در موبایل وارد می‌شد؛ Staging بستهٔ `0e55a92d` را سرو می‌کرد و Live-Origin E2E در اجرای دوم (`47683431525`) با ۲۰ چرخه Chromium + ۲۰ چرخه Firefox سبز بود (اجرای اول `47683025570` وسط deploy شکست خورد، نه به‌خاطر کد).
> - ریشه: مدیر رمز عبور Firefox فقط در پروفایل عادی auto-fill می‌کند (در Private هرگز، طبق مستند Mozilla) و رویداد `input`/`change` هم ارسال نمی‌کند؛ پس state ری‌اکت خالی/قدیمی می‌ماند، فیلد رمز ادمین باز نمی‌شد و فرم مقدار نادرست می‌فرستاد.
> - فرضیه‌های کوکی رد شد: با curl روی Staging، کوکی نشست/XSRF خراب و `remember_web_*` خراب همه `401/422` عادی می‌دهند (نه ۵۰۰ یا حلقهٔ ۴۱۹)؛ `EncryptCookies` لاراول آن‌ها را ترمیم می‌کند.
> - اصلاح در یک PR: `resolveLoginSubmission` + خواندن مقدار زندهٔ DOM در `AuthModal`، `autoComplete="off"` برای رمز ادمین، و `Cache-Control: no-store` برای پوستهٔ SPA در `backend/routes/web.php`؛ تست رگرسیون auto-fill هم به Live-Origin E2E اضافه شد.
> - پذیرش runtime همچنان باز است: پس از بستهٔ Staging از SHA همین تغییر و اجرای دستی Live-Origin E2E، ورود از پروفایل عادی Firefox باید تأیید شود. هیچ deploy/Cron/env/Production در این کار تغییر نکرد. گزارش کامل: [`FIREFOX_ADMIN_LOGIN_AUTOFILL_FIX_FA.md`](FIREFOX_ADMIN_LOGIN_AUTOFILL_FIX_FA.md).
>
> ---
>
> **آخرین چک‌پوینت نشست مدیریت — ۲۰۲۶-۱۲-۰۶ (PR #206 ادغام شد؛ پذیرش runtime باز است)**
>
> - HEAD فعلی Develop: `12d0d9ecff71dc838fed18148380ce06a33e48ef`.
> - PR #206 با merge commit `70a7fe2221be88c9b15acb2df6ae9afd46992f46` ادغام شده است. هماهنگ‌کنندهٔ درخواست‌های API/CSRF، قفل اشتراکی برای ترافیک عادی و قفل انحصاری برای ورود/خروج (با Web Locks و fallback محلی) اکنون در Develop است.
> - Backend quality پس از ادغام، run [#47671205410](https://github.com/telar-lab/otragh/actions/runs/47671205410)، روی HEAD فعلی **SUCCESS** شد. Live-Origin push run [#47671196903](https://github.com/telar-lab/otragh/actions/runs/47671196903) فقط validator را موفق کرد؛ job واقعی Staging به‌علت push عمداً skip شد.
> - runtime فعال Staging طبق یادداشت [CUSTOMER_CLUB_STAGING_APPLIED_2026-12-06_FA.md](../release/CUSTOMER_CLUB_STAGING_APPLIED_2026-12-06_FA.md) منبع `e344c5c1dd0bf668ac92e7794bcce298f3b00d5d` و run `47668005154` را گزارش می‌کند؛ شاخهٔ بسته `deploy/staging` برابر `4ce8b7b1cd1efc6f842da7d0038a730494b43d82` است. این runtime اصلاح route lock در PR #196 را دارد، اما چون پیش از PR #206 ساخته شده، هماهنگ‌کنندهٔ فرانت‌اند PR #206 را ندارد.
> - Live-Origin run #33 [#47665797954](https://github.com/telar-lab/otragh/actions/runs/47665797954) نشان داد logout با ۲۰۰ و `/api/v1/me` بلافاصله/پس از مکث با ۴۰۱ تمام شده، اما پاسخ دیررس Admin orders بعد از logout کوکی نشست و Remember را دوباره نوشته است. این race ترتیب پاسخ/کوکی است، نه احراز هویت مجدد سمت سرور.
> - Live-Origin E2E جدید دکمهٔ واقعی خروج را کلیک می‌کند، صفحهٔ قبلی را باز نگه می‌دارد و در صفحهٔ جدید همان Browser Context بلافاصله ورود بعدی را اجرا می‌کند. زمان شروع درخواست و دریافت پاسخ برای تشخیص پاسخ و Set-Cookie دیررس ثبت می‌شود؛ مقدار کوکی هرگز ثبت نمی‌شود.
> - **پذیرش runtime هنوز باز است.** بستهٔ جدید باید از Develop فعلی `12d0d9ecff71dc838fed18148380ce06a33e48ef` ساخته و از مسیر Preflight/تأیید خصوصی مالک فعال شود. پس از تأیید runtime identity، Live-Origin دستی باید ۲۰ چرخه در Chromium و ۲۰ چرخه در Firefox را بگذراند.
> - باشگاه مشتریان در runtime فعلی عمداً با Feature Flag خاموش است؛ آن را به‌عنوان بخشی از اصلاح نشست فعال نکنید.
> - Cron مربوط به Scheduler/Queue استیجینگ و تمام Cronهای Production نباید تغییر کنند. Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند.
>
> این چک‌پوینت جایگزین تمام وضعیت‌های فعلی قبلی در ادامهٔ این سند است؛ بخش‌های پایین‌تر فقط سابقهٔ تاریخی‌اند.
>
> ---
>
> **LATEST CHECKPOINT — 2026-12-06 (after PR #198)**  
>
> - Current Develop HEAD: `e99ddcf4f290f8c4f12dc47793cab676763136aa`.
> - PR #198 (this handoff's status correction) is merged. Exact-head quality CI [#47645365709](https://github.com/telar-lab/otragh/actions/runs/47645365709) and post-merge Develop CI [#47645614540](https://github.com/telar-lab/otragh/actions/runs/47645614540) both completed **SUCCESS**.
> - PR #196 remains the merged runtime fix (`bd2a84174ffdfba777d94234275f8999a88b0e72)); PR #197 remains the merged cross-agent documentation follow-up (`b75c68d9eccefbc553ff4468cd0272aa2be58489`).
> - Current Staging manifest remains package `d2df8b106554f206f086fefc98bc570c5abc8954`, source `1ff748a288e23055334a16c0139675a5665cfde2`, build run `47576082332`. Current Develop is six commits ahead of that Staging source; the six commits include the Admin session recovery mitigation, SPA E2E, route-lock fix, and documentation/CI follow-ups.
> - **Live runtime acceptance remains OPEN** until an approved new Staging package is built from the current Develop SHA, deployed through the existing cPanel/poller/preflight/private-approval process, and the manual live-origin Chromium + Firefox workflow passes against that deployed SHA.
> - No Staging release, cPanel/Cron, DB, private environment, SMS, payment, or Production operation has been performed by this checkpoint. Production and `deploy/production` remain **FROZEN / NO TOUCH**.
> - Owner-only release gate: pause only Staging poll/deploy Cron row 1; manually dispatch **Backend CI and cPanel release** on exact ref `develop`; verify the resulting `deploy/staging` package SHA and manifest; run the two read-only preflight checks (both must be zero); bind private Staging approval to the exact package SHA; restore only Staging poller row 1 to its original schedule; then verify runtime identity/health and QC. Never touch Staging Scheduler/Queue or any Production Cron.
>
> This checkpoint supersedes the earlier current-status header below. Historical investigation records remain for auditability.
>
> ---
>
> **CURRENT STATUS — 2026-12-06 (authoritative; supersedes historical sections below)**  
> 
> - Current Develop HEAD at this checkpoint: `b75c68d9eccefbc553ff4468cd0272aa2be58489`. The Develop push workflow run #851 ([#47638969280](https://github.com/telar-lab/otragh/actions/runs/47638969280)) completed **SUCCESS**.
> - PR #196 is **merged**, not active. Merge commit: `bd2a84174ffdfba777d94234275f8999a88b0e72`. Its route-level session-lock fix is in Develop.
> - PR #197 is also **merged**; it updated the cross-agent documentation. Do not follow the older PR #196 head, branch, or “not yet verified” instructions in the historical investigation sections as current work.
> - Post-merge verification previously recorded: Backend quality run #47638649788 **SUCCESS**; workflow validation #47638649871 **SUCCESS** for syntax validation, with the live-origin job intentionally skipped until an approved Staging deployment.
> - **Runtime acceptance remains OPEN.** The updated backend has not been deployed to Staging as part of this Admin-session work. Do not dispatch the live-origin test against an older deployed backend and do not infer acceptance from CI.
> - The latest Staging release snapshot in `docs/payments/STAGING_RELEASE_HANDOFF.md` identifies deployed/source metadata from an earlier Develop SHA (`1ff748a288e23055334a16c0139675a5665cfde2`), not this Develop HEAD. Treat the Staging release snapshot as requiring refresh before any new release decision; previous package approval does not authorize a new package.
> - Owner-controlled Staging release steps remain governed by `AGENTS.md`, `docs/payments/STAGING_RELEASE_HANDOFF.md`, and `docs/operations/OWNER_ACCESS_GUIDE_FA.md`. No agent may bypass the cPanel poller, preflight, exact-package approval, or private environment gate. Production and `deploy/production` remain **FROZEN / NO TOUCH**.
> - Next engineering action: refresh the five canonical branch heads and current CI; compare Develop with the current Staging package/source; then prepare a release-readiness delta and a minimal owner action list only if the release gate genuinely requires owner operation. After an approved deployment, dispatch the manual live-origin Chromium/Firefox acceptance workflow and evaluate its exact deployed-SHA results.
>
> Historical sections below are retained for audit trail. Their “active PR”, “latest known head”, and “required next steps” statements are snapshots from earlier stages and are superseded by this checkpoint.
>
> ---
>
# Admin Session Reliability — Cross-Agent Handoff

**Status date:** 2026-12-06  
**Project:** Otragh  
**Repository:** https://github.com/telar-lab/otragh  
**Active PR:** https://github.com/telar-lab/otragh/pull/196  
**Staging origin:** https://dev.otragh3.ir

This document is the durable, self-contained handoff for any ChatGPT conversation, coding agent, or engineer continuing the intermittent Admin authentication/session investigation. Read this before changing authentication, session, cookie, CSRF, routing, or deployment behavior.

## 1. User-visible problem

Admin users intermittently see a false session-invalid/login redirect, reported most often in Firefox desktop. Some requests return 401 or transient fetch errors; the SPA may redirect to login and then recover to Admin. The issue was reported far less frequently in Chrome and was not reproduced in the same way on iPhone Safari.

Do not claim the original issue is fixed. The frontend recovery mitigation is merged, but the naturally occurring Firefox failure's root cause has not yet been proven.

## 2. Non-negotiable execution and safety rules

- Work autonomously: inspect, implement, add regression tests, run CI, inspect failures, fix them, and rerun without asking the project owner to approve each ordinary engineering iteration.
- Never ask the owner to collect F12, Console, Network, HAR, cookies, storage, headers, tokens, or screenshots for routine debugging. Use repository code, sanitized CI logs, automated browser tests, integration tests, and approved diagnostics.
- Never print or store credentials, passwords, cookies, session IDs, CSRF values, tokens, customer data, or response bodies containing sensitive data.
- Never weaken login throttles, CSRF, session security, assertions, secret scans, dependency audits, or CI gates just to get a green result.
- Never change Production, `deploy/production`, production data/configuration, or production workflows. Production is **FROZEN / NO TOUCH**.
- Staging deployment is not implied by a green CI run. The cPanel poller, package publication, private environment approval, database preflight, and release dispatch remain owner-controlled operations documented in the existing release runbooks. Do not bypass them.
- No real payments, SMS, or customer-impacting actions in tests. Use test credentials and non-billable test paths.
- Keep claims evidence-based: distinguish a passing test from a proven root cause and from live runtime acceptance.

## 3. Merged work already in Develop

### PR #193 — bounded session confirmation

https://github.com/telar-lab/otragh/pull/193  
Merge SHA: `2500fb8557125fb3abfd25ad0ee393b9d9b47225`

- Added one bounded confirmation after the first null `/api/v1/me` result in session bootstrap/admin checks.
- Distinguishes persistent unauthenticated state, transient failures, and non-Admin identities.
- Does not explain why the first 401 occasionally occurs.

### PR #194 — SPA-level recovery E2E

https://github.com/telar-lab/otragh/pull/194  
Merge SHA: `42360432ad0f89b84af7659be42aecc9b67c4aef`

- Real SPA login and Admin dashboard flow tested in Chromium and Firefox against the Staging backend via a local Vite proxy.
- Injects one synthetic transient `/me` 401 and verifies recovery.
- Validates frontend route recovery, not native deployed-origin cookie behavior or the original intermittent cause.

## 4. Current investigation PR and evidence

### PR #196

https://github.com/telar-lab/otragh/pull/196  
Branch: `test/live-origin-auth-diagnostics`  
Latest known head at this handoff: `b10f8405284731b12cd758a1d1899a0646bdaef4`

PR #195 was closed without merge because its diagnostic commit did not update the expected head reference. PR #196 supersedes it.

### Earlier live-origin run

- Backend quality run `47635116288`: **SUCCESS**.
- Live-origin browser run `47635116339`: **FAILURE**, with a useful real-origin observation.
- Chromium completed 17 login/logout cycles. The run encountered the configured 10-per-minute IP login throttle and correctly waited for the server's `Retry-After` value; it did not bypass the limit.
- At cycle 18, the real `/admin` page returned HTTP 200, `/api/v1/storefront` returned 200, and `/api/v1/me` returned 200. The Admin dashboard was rendered and there were no visible inputs, so the test did not see a login form.
- This occurred after earlier cycles had passed an immediate logout roundtrip where `/api/v1/me` returned 401.
- This is evidence that authentication appeared to return after logout in the same browser context. It is not yet proof of the underlying cause.

### Latest test changes (not yet verified at this handoff)

The latest PR #196 head adds:

1. A backend feature test, `test_admin_logout_invalidates_persistent_remember_cookie`, intended to prove that:
   - Remember Me login issues a persistent recaller cookie.
   - Logout expires the recaller cookie.
   - Logout rotates the user's remember token.
   - Reusing the pre-logout recaller cookie with the post-logout session cannot authenticate `/api/v1/me`.
2. A live-origin Playwright assertion that waits briefly after logout and checks:
   - `/api/v1/me` remains 401 after in-flight Admin API responses have had time to complete.
   - No Laravel `remember_web_*` cookie remains in the browser cookie jar.
   - Diagnostic output contains cookie metadata only, never cookie values.

Latest runs triggered on head `b10f8405284731b12cd758a1d1899a0646bdaef4`:
- Backend quality: https://github.com/telar-lab/otragh/actions/runs/47636494389
- Staging Live-Origin Admin Auth E2E: https://github.com/telar-lab/otragh/actions/runs/47636494453

Read their final conclusions and logs before making the next change. Do not assume they passed.

## 5. Relevant implementation facts

Inspect the current source before modifying it; these facts were confirmed from Develop at the last investigation:

- `src/api/admin.ts`: `adminLogin(username, password, remember = true)`. The normal UI Admin login therefore requests Remember Me by default.
- `src/components/AuthModal.tsx`: Admin form calls `adminLogin(...)`.
- `backend/app/Http/Controllers/Api/V1/Auth/AdminLoginController.php`:
  - Uses Laravel's `web` SessionGuard.
  - Performs Admin-only credential authentication.
  - Sets or forgets `admin_remembered`.
  - Regenerates and explicitly saves the session before returning.
- `backend/app/Http/Controllers/Api/V1/Auth/LogoutController.php`:
  - Records audit.
  - Calls `Auth::guard('web')->logout()`.
  - Invalidates the session and regenerates CSRF token.
- `backend/app/Http/Middleware/RefreshAdminRememberCookie.php`:
  - Runs on authenticated `/me` and Admin API routes.
  - For a remembered Admin, queues a refreshed Laravel recaller cookie and stores `admin_remembered=true`.
- `backend/routes/api.php`:
  - `POST /api/v1/auth/logout` uses `auth:sanctum`.
  - The authenticated `/me` and Admin API group uses `auth:sanctum` plus `RefreshAdminRememberCookie`.
  - Logout is outside the refresh middleware group.
- `backend/app/Providers/AppServiceProvider.php`: named `login` route throttle is 10 requests/minute per IP.
- `backend/app/Http/Controllers/Api/V1/Auth/AdminLoginController.php`: additional failed-login limits exist per account and account+IP. Do not disable them.
- `backend/config/session.php`: default session driver is database.
- `src/api/sessionBootstrap.ts`: one bounded 300ms confirmation after a null `/me` response is already merged.

### Working hypothesis — explicitly unconfirmed

Because the normal UI sends `remember=true`, and the live-origin test saw `/me` return 401 immediately after logout but 200 on a later fresh page, investigate whether a remembered Admin recaller cookie can survive or be re-issued after logout. In particular, inspect the interaction between:
- Laravel SessionGuard logout and remember-token rotation;
- `RefreshAdminRememberCookie` on concurrent authenticated API requests;
- queued Set-Cookie response ordering and late responses;
- the browser's cookie jar after logout and after pending requests finish.

Do not assume the middleware race is the cause. The new backend and browser regression tests should establish or reject it. Also inspect whether the logout request resolves the same `web` guard user as Sanctum's stateful guard.

## 6. Required next engineering steps

1. Poll and inspect the latest PR #196 exact-head CI and live-origin run logs.
2. If the remember-cookie regression test fails, fix the actual LogoutController/guard/cookie behavior. Do not merely loosen the test.
3. If the backend test passes but live-origin E2E still reproduces authentication after logout, add safe cookie metadata and response-order diagnostics; determine whether a late authenticated API response reissues the recaller cookie and whether the remember token is invalidated.
4. Add a deterministic regression test for any proven race. If concurrency is involved, simulate delayed in-flight authenticated API responses and logout ordering; ensure stale recaller material cannot authenticate after logout.
5. Keep Remember Me functional: login, browser restart/independent request, rolling expiry behavior, logout invalidation, and customer-session isolation all require tests.
6. Re-run focused backend tests, all frontend type/unit/build gates, backend quality, MySQL/InnoDB idempotency, payment reservation concurrency, MySQL-backed session persistence, dependency audit, and real-origin Chromium + Firefox tests.
7. Run post-merge Develop CI after merge. Do not merge until exact-head CI and the relevant live-origin regression pass.
8. Update this document, `docs/AI_CONTEXT.md`, `AGENTS.md`, Notion's Otragh Execution Control & Continuity Log, and relevant GitHub issue/PR notes with exact SHAs, run URLs, outcomes, and remaining limitations.
9. Keep Staging deployment separate from repository CI and follow the existing owner-controlled release gate. Production stays frozen.

## 7. Definition of Done

- A reproducible test demonstrates the previously observed post-logout reauthentication or transient false-invalid behavior before the fix.
- The root cause is supported by code-level and test evidence, not inference alone.
- The fix preserves Remember Me, session security, CSRF, rate limits, customer auth, and concurrent request correctness.
- A regression test fails before the fix and passes after it.
- Exact PR-head CI passes all applicable gates.
- Real-origin Chromium and Firefox tests pass repeated login, Admin navigation/dashboard, logout, and post-logout unauthenticated checks without synthetic responses or cookie rewriting.
- Exact post-merge Develop CI passes.
- Documentation, issue/PR history, and Notion continuity record are updated for other agents.
- No Production change or unapproved Staging deployment occurred.

## 8. Required agent reporting format

Every continuation must state:
- current Develop SHA and active PR head SHA;
- exact CI and browser run IDs/URLs and final conclusions;
- what was changed and which files;
- which tests passed, failed, or were not run;
- what the evidence proves and what remains a hypothesis;
- deployment status and explicit confirmation that Production was untouched;
- links to the updated Notion continuity record and this handoff.

**Do not ask the project owner to say “continue” between normal engineering iterations.** Continue autonomously until the Definition of Done is met or a genuinely owner-controlled operation is reached.


## 9. Later checkpoint — 2026-12-06, route-level session-lock fix and exact-head CI

This section supersedes the earlier "latest known head" and "not yet verified" status above.

### Reproduced race evidence

- Live-origin run [#47637281180](https://github.com/telar-lab/otragh/actions/runs/47637281180) showed an authenticated `/api/v1/admin/orders` response completing after the logout response and reissuing both `otragh-session` and `remember_web_*` cookies.
- Other real-origin runs observed immediate `/api/v1/me` 401 followed by a later independent 200.
- Logout itself emitted the expired recaller cookie with expected attributes. Backend regression coverage confirmed the SessionGuard rotates the remember token on logout.
- This supports a concurrent same-session request/write race: a response from an authenticated Admin request can arrive after logout and overwrite browser session state. The fix is designed to serialize these routes so logout waits for prior same-session work.

### Fix implemented in PR #196

Latest code head at this checkpoint: `4eb8e5d3c7abede32eee8a35e89155fdfe9602ed`.

- `backend/app/Providers/AppServiceProvider.php` listens for `RouteMatched` and applies Laravel route-level `block(30, 30)` to:
  - `api/v1/admin/*`
  - `api/v1/me`
  - `api/v1/auth/admin/login`
  - `api/v1/auth/logout`
  - `sanctum/csrf-cookie`
- `backend/config/session.php` sets `SESSION_BLOCK_STORE` default to `database`, so locks are shared between web workers using the existing `cache_locks` table.
- `backend/phpunit.xml` uses `SESSION_BLOCK_STORE=array` for normal SQLite tests, avoiding a dependency on a MySQL cache-lock table in that isolated environment.
- `AdminLoginTest` verifies Remember Me token rotation/session invalidation, route lock assignment, and a dedicated MySQL database lock-store request.
- `.github/workflows/backend-quality.yml` runs the MySQL session persistence test and MySQL cache-lock test together.
- The live-origin script now records safe session/remember cookie metadata and asserts no authenticated Admin success response completes after logout.

### Exact-head verification

- Backend quality run [#47638114442](https://github.com/telar-lab/otragh/actions/runs/47638114442): **SUCCESS** on the exact code head `4eb8e5d3c7abede32eee8a35e89155fdfe9602ed`.
- Passed: frontend type-check, unit tests, production build, backend quality gates, all feature tests, MySQL/InnoDB idempotency, payment reservation concurrency, MySQL-backed Admin session persistence, MySQL-backed session-lock acquisition, and dependency audit.
- Live-origin workflow [#47638114435](https://github.com/telar-lab/otragh/actions/runs/47638114435): syntax validation **SUCCESS**; live Staging acceptance job correctly **SKIPPED** on PR because it tests the currently deployed backend rather than un-deployed PR code.

### Remaining release/acceptance boundary

- PR #196 is ready for merge after its exact-head CI success.
- The code has not been deployed to Staging, so the real-origin acceptance test has not yet verified the new backend behavior. The live-origin job is manual-only and must be dispatched after the approved Staging deployment.
- No Staging deployment or environment mutation occurred in this work. Production and `deploy/production` remain FROZEN / NO TOUCH.
- Do not claim final live resolution until post-deployment Chromium and Firefox live-origin cycles pass, including logout, delayed in-flight Admin responses, and a fresh unauthenticated `/api/v1/me`.


## 10. Post-merge checkpoint — 2026-12-06

- PR #196 was squash-merged to `develop`: `bd2a84174ffdfba777d94234275f8999a88b0e72`.
- Post-merge Develop backend-quality run [#47638649788](https://github.com/telar-lab/otragh/actions/runs/47638649788): **SUCCESS**. This includes frontend type-check/unit/build, backend quality and feature tests, MySQL/InnoDB idempotency, payment reservation concurrency, MySQL-backed Admin session persistence, MySQL-backed route-lock acquisition, and dependency audit.
- Post-merge Staging workflow validation [#47638649871](https://github.com/telar-lab/otragh/actions/runs/47638649871): syntax validation **SUCCESS**; live-origin acceptance job **SKIPPED** by design because it must run after an approved Staging deployment.
- Develop now points to the merge SHA above. No Staging deployment or environment mutation occurred. Production remains FROZEN / NO TOUCH.
- Status: code-level fix is merged and post-merge CI is green. Do not report the issue as fully runtime-resolved until the new backend is deployed to Staging through the approved release path and the live-origin Chromium + Firefox tests pass on that deployed SHA.
