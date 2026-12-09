> **مرجع به‌روز زیرساخت و مسیرها:** پیش از اقدام سروری، `docs/operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md` را بخوانید. مسیرهای cPanel، فایل‌های env، cloneها، لاگ‌ها، Lockها، دیتابیس و Cronهای شناخته‌شده آنجا ثبت شده‌اند. این سند Owner Guide برای دستورالعمل UI باقی می‌ماند؛ وضعیت Release جاری را از `docs/AI_CONTEXT.md` Refresh کنید.

> **وضعیت Release:** Production Release در 2026-12-10 مستنداً بسته شده است. چک‌پوینت‌های پایین‌تر این فایل Snapshotهای تاریخی هستند و نباید به‌عنوان دستور اقدام جاری تلقی شوند.

## چک‌پوینت مالک — کد و CI کامل؛ آماده اقدام دستی Staging — ۲۰۲۶-۱۲-۰۹

- PRهای #231، #232، #233 و #235 ادغام شده‌اند. CI دقیق PR #235 [Run #48363755717](https://github.com/telar-lab/otragh/actions/runs/48363755717) و Post-merge CI [Run #48364449968](https://github.com/telar-lab/otragh/actions/runs/48364449968) هر دو SUCCESS هستند.
- ورود مشتری پس از OTP فقط وقتی در UI موفق تلقی می‌شود که `/api/v1/me` همان customer ID و role را تأیید کند. اگر نشست معتبر نباشد، UI دیگر ورود کاذب را نشان نمی‌دهد.
- بسته Staging هنوز قدیمی است: package SHA `82249a83177fbea5917a1f33d876e40b087c867d`, source SHA `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df`, build run `48346757068`. PRهای جدید هنوز روی Runtime فعال نیستند.
- GitHub Actions workflow `Backend CI and cPanel release` فقط دستی است؛ روی ref دقیق develop اجرا شود. Merge به develop deploy نمی‌کند.
- مالک باید فقط Staging Backend Poller ردیف ۱ را طبق Runbook موقتاً متوقف و پس از Build/approval به command و schedule اصلی بازگرداند. Staging Scheduler/Queue و تمام Cronهای Production دست‌نخورده بمانند.
- بعد از Build، source/package/build run و هر دو manifest تطبیق داده شوند؛ دو Query فقط‌خواندنی DB preflight Staging باید صفر باشند؛ approval خصوصی در shared Staging `.env` فقط به package SHA دقیق جدید مقید شود؛ Secret یا محتوای `.env` در چت ارسال نشود.
- پس از فعال‌سازی، `/release.json`, `/up`, `/api/v1/meta`, readiness مجاز بررسی شوند؛ سپس OTP → `/api/v1/me` 200 با شناسه یکسان → refresh → quote → ثبت سفارش → Zibal Sandbox. اگر /me شکست خورد، sanitized sessions/session-trace استفاده شود.
- Production و `deploy/production` FROZEN هستند؛ Backup کامل و SQL export قبلی توسط مالک تأیید شده‌اند و تکرار نمی‌خواهند. Candidate قدیمی Production برای این Release معتبر نیست.

مرجع کامل: [STAGING_RELEASE_HANDOFF.md](../payments/STAGING_RELEASE_HANDOFF.md).

## چک‌پوینت عملیاتی — تأیید نشست مشتری پس از OTP — ۲۰۲۶-۱۲-۰۹

- نقص فرانت‌اند پیدا شد: Customer OTP login پاسخ OTP را به‌تنهایی برای واردشده نشان دادن کاربر کافی می‌دانست؛ برخلاف Admin login، `/api/v1/me` را تأیید نمی‌کرد.
- PR #235 این مسیر را اصلاح می‌کند: پس از OTP باید همان شناسه مشتری و نقش customer از `/api/v1/me` تأیید شوند؛ در صورت پاسخ اولیه null یک retry انجام می‌شود. در صورت عدم تأیید، ورود موفق در UI اعلام نمی‌شود.
- Test-first Red: [Run #48363302604](https://github.com/telar-lab/otragh/actions/runs/48363302604) در Type-check شکست مورد انتظار داشت؛ پیاده‌سازی بعد از آن اضافه شده و CI نهایی PR باید سبز شود.
- Backend OTP از قبل Auth::login و session regenerate/save دارد و تست roundtrip مشتری در `backend/tests/Feature/Auth/CustomerOtpTest.php` موجود است؛ علت Runtime کوکی هنوز باید روی Staging بررسی شود.
- هیچ release جدید Staging تا ادغام PR #235 و CI سبز ساخته نشود. پس از انتشار، OTP → `/api/v1/me` 200 با شناسه یکسان → refresh → quote → ثبت سفارش → Zibal Sandbox تست شود.
- اگر `/me` تأیید نشد، فقط خروجی sanitized از Staging Debug API sessions/session-trace استفاده شود؛ Cookie، OTP، Token یا PII ارسال نشود.
- Production و deploy/production فریز هستند؛ Cron/DB/.env تولیدی تغییر نکند.

مرجع کامل: [STAGING_RELEASE_HANDOFF.md](../payments/STAGING_RELEASE_HANDOFF.md).

## چک‌پوینت عملیاتی معتبر — ۲۰۲۶-۱۲-۰۹

- PR #231 و #232 ادغام شده‌اند؛ CI دقیق هر دو PR سبز است. Post-merge Develop CI روی SHA نهایی `34387025445f2b94e35dde49ca8224ff5dd5473e` با SUCCESS پایان یافته است: [Run #48361266138](https://github.com/telar-lab/otragh/actions/runs/48361266138).
- آخرین بسته Staging هنوز package SHA `82249a83177fbea5917a1f33d876e40b087c867d` و source SHA `b167a8dd1b3ad9157871d08f2e39e8cb0d5801df` را گزارش می‌کند؛ PR #231/#232 هنوز در runtime نیستند.
- Workflow `Backend CI and cPanel release` در `.github/workflows/backend-cpanel.yml` فقط دستی است؛ در GitHub Actions روی ref دقیق `develop` اجرا شود. Merge به develop deploy ایجاد نمی‌کند.
- از Cron Jobs فقط Staging Backend Poller ردیف ۱ موقتاً متوقف/بعداً به command و schedule اصلی بازگردانده شود. Staging Scheduler/Queue و تمام Cronهای Production را دست نزنید.
- پس از Build، source SHA، package SHA، build run و هر دو manifest را تطبیق دهید؛ دو Query فقط‌خواندنی preflight پرداخت روی دیتابیس Staging باید صفر باشند؛ approval خصوصی در shared Staging `.env` فقط برای package SHA دقیق جدید تنظیم شود. هیچ Secret یا محتوای `.env` را در چت ارسال نکنید.
- پس از فعال‌سازی، `/release.json`، `/up`، `/api/v1/meta` و readiness مجاز را بررسی کنید. سپس سناریوی مشتری OTP → `/api/v1/me` 200 → quote → ثبت سفارش → Zibal Sandbox را اجرا کنید. اگر `/me` بعد از ورود 401 شد، sanitized Staging Debug API sessions/session-trace برای تشخیص cookie/session استفاده شود؛ token/cookie/OTP را منتشر نکنید.
- PR #231 رفتار Snappfood را اصلاح می‌کند: POS مستقل از Card-to-Card، بدون لینک پرداخت اتراق یا SMS لینک برای Snappfood، با حفظ SMS عادی فاکتور.
- PR #232 فقط guest response را به JSON 401 اصلاح می‌کند؛ علت واقعی از دست‌رفتن نشست مشتری هنوز حل‌شده نیست.
- Production و deploy/production فریز است. Backup کامل و SQL export قبلی توسط مالک تأیید شده؛ تکرار نخواهید. Candidate قدیمی Production دیگر package این Release نیست و پس از Staging PASS باید فقط Preflightهای متأثر از SHA جدید refresh شوند.

مرجع کامل: [STAGING_RELEASE_HANDOFF.md](../payments/STAGING_RELEASE_HANDOFF.md).

## چک‌پوینت معتبر انتشار Staging — ۲۰۲۶-۱۲-۰۸ (پس از PR #222)

این بخش مرجع وضعیت فعلی است و هر SHA یا وضعیت قدیمی‌تر در ادامهٔ این سند را در صورت تعارض supersede می‌کند.

- HEAD فعلی `develop`: `8025a7d904180577fa7e545ceb69c9bbb9432c94`؛ PR #222 ادغام شده است.
- اجرای پس از ادغام Backend quality، Run [#48066040126](https://github.com/telar-lab/otragh/actions/runs/48066040126)، روی همین SHA دقیق **SUCCESS** است. تمام Job اصلی و gateهای آن، از جمله Backend quality، تست‌های MySQL/InnoDB و audit، تکمیل شده‌اند.
- HEAD فعلی بستهٔ Staging در زمان این بررسی `deploy/staging`: `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e`. فایل `public/release.json` هنوز source `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را نشان می‌دهد. بنابراین بستهٔ موجود تغییرات PRهای #219 تا #222 را ندارد و Release Candidate جدید هنوز ساخته نشده است.
- مقایسهٔ `develop` با `deploy/staging` وضعیت `diverged` دارد؛ هیچ merge یا push مستقیم بین این شاخه‌ها مجاز نیست. فقط Workflow رسمی بستهٔ Staging را از روی `develop` تولید و fast-forward می‌کند.
- Workflow رسمی `Backend CI and cPanel release` در `.github/workflows/backend-cpanel.yml` فقط `workflow_dispatch` است و شرط اجرای آن ref برابر `develop` است. در اتصال GitHub فعلی ابزار dispatch در دسترس نیست؛ بنابراین این بررسی هیچ workflow، package publication یا deployment جدیدی اجرا نکرده است. اجرای آن باید از GitHub Actions UI انجام شود.
- گام بعدی: مالک فقط Staging Backend Poller ردیف ۱ را طبق دستورالعمل همین اسناد کنترل کند؛ سپس Workflow رسمی را روی ref دقیق `develop` اجرا کند. پس از ساخت بسته، source SHA، package SHA، build run و manifestها تطبیق داده شوند؛ دو DB preflight فقط‌خواندنی هر دو باید صفر باشند؛ approval خصوصی باید به package SHA دقیق جدید متصل شود؛ سپس فقط همان poller به command/schedule اصلی بازگردد.
- بعد از فعال‌شدن بسته، Runtime identity/health، `/release.json`، `/up`، `/api/v1/meta`، cache headers، assetهای واقعی SPA و QC رفتاری/واکنش‌گرا باید بررسی شوند. CI سبز به‌تنهایی اثبات انتشار یا پذیرش Staging نیست.
- پرداخت فقط Sandbox/Mock است؛ پرداخت واقعی، refund، settlement، پیامک انبوه و پیام واقعی مشتری در این روند مجاز نیست.
- این مسیر صرفاً برای انتشار نهایی روی **Staging** است. `deploy/production` و Production همچنان **FROZEN / NO TOUCH** می‌مانند.

---

## وضعیت معتبر — ۲۰۲۶-۱۲-۰۸

- آخرین HEAD تأییدشده شاخه `develop`: `6be8338641a86253c84318755342ffbef8d0e604`.
- PR #220 (اصلاح نوار تب‌های Admin)، PR #219 (دروازه‌های انتشار) و PR #221 (به‌روزرسانی چک‌پوینت) ادغام شده‌اند؛ PR #218 به‌دلیل دامنه ترکیبی و مستندات قدیمی بدون ادغام بسته شد و نباید merge شود.
- Post-merge Backend quality run [#47944965632](https://github.com/telar-lab/otragh/actions/runs/47944965632) روی همین SHA دقیق **SUCCESS** است؛ هر ۱۹ مرحله، شامل type-check، تست‌های Frontend، build، کنترل‌های Backend، تست‌های MySQL/InnoDB و dependency audit موفق شدند.
- بسته فعلی `deploy/staging` همچنان package/source SHA برابر `fc90e5a3af63ba0727033e7d77c6f180dcb6c66e` / `73ca39f0bfbdfd44f46b1c13d4d644b3267c7f21` و build run `47888102570` را دارد؛ manifest شاخه و `public/release.json` با یکدیگر منطبق‌اند. این بسته PRهای #220، #219 و #221 را شامل نمی‌شود.
- هنوز Release Candidate جدید Staging ساخته یا فعال نشده و Runtime یا QC رفتاری نسخه جدید تأیید نشده است. CI سبز به‌تنهایی به معنی deploy یا پذیرش Staging نیست.
- اجرای workflow رسمی Staging دستی است و از ابزار GitHub متصل امکان dispatch ندارم؛ مالک باید پس از کنترل فقط Staging Backend Poller طبق Runbook آن را از Actions روی ref دقیق `develop` اجرا کند. سپس تطبیق manifest/SHA، دو preflight فقط‌خواندنی با نتیجه صفر، approval خصوصی مقید به package SHA دقیق، بازگرداندن poller، Runtime verification و QC کامل الزامی است.
- Production و `deploy/production` همچنان **FROZEN / NO TOUCH** هستند. حتی پس از PASS کامل Staging، هیچ promotion یا deploy تولیدی بدون دستور جداگانه و صریح کاربر مجاز نیست.
- پرداخت واقعی، refund، settlement، پیامک انبوه یا پیام واقعی مشتری انجام نشود؛ تست پرداخت فقط Sandbox/Mock است.

## اقدام مالک برای Staging
1. فقط Cron ردیف ۱ مربوط به Staging Backend Poller را طبق رویه کنترل کنید و command/schedule اصلی را ثبت کنید.
2. workflow رسمی Backend CI and cPanel release را دستی از GitHub Actions روی ref دقیق develop اجرا کنید.
3. source SHA، package SHA، هر دو manifest و build run را تطبیق دهید.
4. دو query فقط‌خواندنی preflight مالی Staging باید هر دو صفر باشند؛ هیچ write یا migration دستی انجام ندهید.
5. approval خصوصی را فقط به package SHA دقیق ۴۰کاراکتری همان بسته مقید کنید.
6. poller ردیف ۱ را با command و schedule اصلی بازگردانید؛ Scheduler/Queue را تغییر ندهید.
7. release marker، /release.json، /up، /api/v1/meta، cache headers، assetهای SPA و سپس QC کامل را بررسی کنید.

---

## 2026-12-06 — Latest Staging runtime and payment boundary

- Develop source: `1ff748a288e23055334a16c0139675a5665cfde2`; official Backend CI and cPanel release workflow #146 / `47576082332`: SUCCESS.
- Current `deploy/staging` package SHA: `d2df8b106554f206f086fefc98bc570c5abc8954`; public `release.json` source/ref/run: `1ff748a288e23055334a16c0139675a5665cfde2` / `develop` / `47576082332`.
- Owner-supplied runtime checks: `/release.json` matches expected source/build; `/up` returns `Application up`; `/api/v1/meta` returns API 1.0.0, Asia/Tehran, toman. These are owner-provided outputs, not independent cPanel marker or served-asset verification.
- Owner reports the two read-only Staging DB preflight counts were zero and private approval was bound to this exact package SHA. Staging poller row 1 was restored to its original command and `* * * * *`; do not touch Scheduler/Queue or Production Cron.
- Mobile smoke: payment-link creation and opening the actual gateway page PASS. No amount was paid; callback, server-side verification, settlement, retry/idempotency and reconciliation remain NOT TESTED. Do not mark end-to-end payment as accepted.
- Admin auth/data, invoice/customer creation, invoice SMS, category/menu creation, invoice selection persistence after refresh, customer login, storefront order creation and customer account data are owner-reported PASS on mobile.
- One transient `session is not valid` message occurred once, then did not recur after refresh/retry and repeated tests. Cause unknown; do not claim fixed. Desktop/laptop QA remains pending.
- No real payment or SMS test is authorized by this checkpoint. Use Zibal Sandbox/mocks for payment lifecycle; any real SMS requires separate explicit approval and an owner-controlled test destination.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**.
- Mandatory quality policy is documented in `docs/operations/QUALITY_GATE_POLICY_FA.md`; PR #191 adds all-PR/all-Develop CI triggers and the no-F12 automation-first rule. Issue #39 still needs Owner/Admin required-check configuration.

---

## Final pre-Staging checkpoint — 2026-12-05 (Develop CI #808 PASS)

- Current Develop HEAD: `e0b726f2729858d4ace47cd7737986e46003135f`; PR #189 exact-head CI #807 and post-merge Develop CI #808 both passed.
- Current Staging artifact branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; `public/release.json` source `8f674d3516abff9c72467b3eeb04faafa6cf9838`, ref `develop`, build run `47531045346`. The source is eight commits behind Develop. This package does not include PR #186/#187/#188/#189; live activation has not been independently verified.
- No new Staging package dispatch, read-only DB preflight, exact-package owner approval, deployment, migration or behavioral QC has occurred. Approval for a previous package SHA cannot authorize a new package.
- The owner-supplied Cron inventory is already recorded below. Unless the live cPanel listing changed, no repeated screenshot or command is needed. Only Staging Cron row 1 is the backend poll/deploy+prune job at `* * * * *`; Staging Scheduler and Queue are separate rows. All Production rows are FROZEN / NO TOUCH.
- Final owner sequence after repository-side implementation and CI are complete: (1) pause only Staging poller row 1; (2) in GitHub Actions dispatch `Backend CI and cPanel release` from exact ref `develop`; (3) verify resulting `deploy/staging` package SHA and `public/release.json`; (4) run the two read-only payment-consistency queries in phpMyAdmin and require both counts zero; (5) in private Staging shared `.env`, set approval bound to the exact 40-character package SHA; (6) restore only Staging poller row 1 to `* * * * *`; (7) verify runtime identity/health and complete QC.
- Never edit Staging Scheduler/Queue or any Production Cron. Do not run shell/Terminal/SSH commands; the cPanel account has no usable Terminal. Use cPanel File Manager, Cron Jobs, phpMyAdmin (read-only checks only) and GitHub Actions UI.
- Do not share private `.env`, credentials, DB passwords, debug tokens, SMS API keys, merchant IDs, cookies or OTPs. Only non-secret package SHA and public manifest metadata may be shared.
- Production remains **FROZEN / NO TOUCH** and requires a separate explicit owner approval after complete Staging PASS.

---

## Latest authoritative checkpoint — 2026-12-05 (Develop CI #806 PASS; Staging package remains behind)

This checkpoint supersedes the older package/release snapshots below wherever they conflict. The cPanel UI instructions and environment separation remain in force.

- Current Develop HEAD: `e12f0146c8167d1c00a9497d379c31a6d7ec8e83`; PR #188 exact-head CI #805 / `47563590095` and post-merge Develop CI #806 / `47563871279` both completed **SUCCESS**.
- Current Staging artifact branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; its `public/release.json` identifies source `8f674d3516abff9c72467b3eeb04faafa6cf9838`, ref `develop`, build run `47531045346`. The source is seven commits behind current Develop. This package does not include PR #186, #187, #188 or #189; its live activation has not been independently verified.
- No new Staging package dispatch, new-package read-only DB preflight, exact-package owner approval, deployment, migration or behavioral QC has occurred. The previous approval for an older package SHA cannot authorize a new package.
- The owner-supplied Cron inventory is already recorded in `docs/operations/CPANEL_CRON_INVENTORY.md`. Unless the live cPanel listing has changed, do not ask the owner to repeat the Cron command or send another screenshot. Only Staging Cron row 1 is the backend poll/deploy+prune job at `* * * * *`; Staging Scheduler and Queue are separate rows. All three Production rows are FROZEN / NO TOUCH.
- When the repository-side release candidate and CI are complete, the owner-operated sequence is: (1) pause only the identified Staging poller row 1, preserving its original command/schedule; (2) in GitHub Actions manually dispatch `Backend CI and cPanel release` from exact ref `develop`; (3) verify the resulting `deploy/staging` package SHA and `public/release.json` source/build metadata; (4) in phpMyAdmin, run the two read-only payment-consistency preflight queries from this guide and require both counts to be zero; (5) in the private Staging shared `.env`, set release approval bound to the exact 40-character `deploy/staging` package SHA; (6) restore only the Staging poller to its original `* * * * *` schedule; (7) verify runtime identity/health and complete the Staging QC matrix.
- Never pause or edit the Staging Scheduler/Queue rows, and never touch any Production Cron. Do not run shell/Terminal/SSH commands; this cPanel account has no usable Terminal. Use cPanel File Manager, Cron Jobs, phpMyAdmin (read-only checks only), and GitHub Actions UI.
- Do not send private `.env`, credentials, DB passwords, debug tokens, SMS API keys, merchant IDs, cookies or OTPs to chat/GitHub/Notion. The owner performs the private approval edit; only the non-secret package SHA and public manifest metadata may be shared.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. Staging CI/build/preflight does not authorize Production promotion; Production requires complete Staging PASS and a separate explicit owner approval for the exact Production action/SHA.

---

## Latest authoritative checkpoint — 2026-12-05 (Develop CI #800 PASS; Staging package remains behind)

This checkpoint supersedes the older package/release snapshots below wherever they conflict. The cPanel UI instructions and environment separation remain in force.

- Current Develop HEAD: `89faa5b0cc8b28fde27f13fa03e4f7fc1618f227`; PR #187 exact-head CI #799 / `47562508539` and post-merge Develop CI #800 / `47562705006` both completed **SUCCESS**.
- Current Staging artifact branch HEAD: `8f731feaa9a9f43638ed6c11025dd21f68286cbb`; its `public/release.json` identifies source `8f674d3516abff9c72467b3eeb04faafa6cf9838`, ref `develop`, build run `47531045346`. The source is six commits behind current Develop. This package does not include PR #186 or #187; its live activation has not been independently verified.
- No new Staging package dispatch, new-package read-only DB preflight, exact-package owner approval, deployment, migration or behavioral QC has occurred. The previous approval for an older package SHA cannot authorize a new package.
- The owner-supplied Cron inventory is already recorded in `docs/operations/CPANEL_CRON_INVENTORY.md`. Unless the live cPanel listing has changed, do not ask the owner to repeat the Cron command or send another screenshot. Only Staging Cron row 1 is the backend poll/deploy+prune job at `* * * * *`; Staging Scheduler and Queue are separate rows. All three Production rows are FROZEN / NO TOUCH.
- When the repository-side release candidate and CI are complete, the owner-operated sequence is: (1) pause only the identified Staging poller row 1, preserving its original command/schedule; (2) in GitHub Actions manually dispatch `Backend CI and cPanel release` from exact ref `develop`; (3) verify the resulting `deploy/staging` package SHA and `public/release.json` source/build metadata; (4) in phpMyAdmin, run the two read-only payment-consistency preflight queries from this guide and require both counts to be zero; (5) in the private Staging shared `.env`, set release approval bound to the exact 40-character `deploy/staging` package SHA; (6) restore only the Staging poller to its original `* * * * *` schedule; (7) verify runtime identity/health and complete the Staging QC matrix.
- Never pause or edit the Staging Scheduler/Queue rows, and never touch any Production Cron. Do not run shell/Terminal/SSH commands; this cPanel account has no usable Terminal. Use cPanel File Manager, Cron Jobs, phpMyAdmin (read-only checks only), and GitHub Actions UI.
- Do not send private `.env`, credentials, DB passwords, debug tokens, SMS API keys, merchant IDs, cookies or OTPs to chat/GitHub/Notion. The owner performs the private approval edit; only the non-secret package SHA and public manifest metadata may be shared.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. Staging CI/build/preflight does not authorize Production promotion; Production requires complete Staging PASS and a separate explicit owner approval for the exact Production action/SHA.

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

> ## Latest authoritative checkpoint — 2026-12-04 (dependency gate resolved; no new Staging release yet)
>
> - Develop is `36b7410fcd4574a56b777c3fe7c934c1d56393a4`; post-merge CI Run #716 (`47315279301`) is **SUCCESS**. Laravel is locked to v13.45.0; Composer install/audit and all CI gates pass.
> - The previous dependency blocker was Composer audit on Laravel v13.43.0 (CVE-2026-142610), not a persistent Composer hang. Security PR #163 merged at `760ecfc39d9c71fac2ff55af33dad5bbcd4d699f`; no security gate was disabled.
> - PRs #161/#164/#165 are merged and CI-green. Issues #158/#159/#160 still require owner Staging retest.
> - Current Staging package remains `0c18ff550776fd5c8476d0eb74c71f86e223773b` (source `dcb67153fc3b966c141bfa31a6d843d9ee7e47d2`, Run #140); it does not contain these fixes or Laravel v13.45.0. No new deployment or package-SHA approval has occurred.
> - No cPanel Terminal/SSH is available. Owner actions must use cPanel UI only; never request shell commands or secrets. Do not edit Staging Cron until the exact row/command and schedule are identified. Do not touch Scheduler/Queue rows or any Production Cron.
> - Any new Staging release requires fresh artifact verification, read-only DB preflight, owner approval bound to the exact new package SHA, then runtime and behavioral QC. The old package approval cannot be reused.
> - Production and `deploy/production` remain **FROZEN / NO TOUCH**; every Production deployment requires separate explicit owner approval for that specific release SHA.
>
> ---
>
> ## Latest authoritative checkpoint — 2026-12-03 (PR #156 merged; post-merge CI #703 passed)
>
> - Current `develop` HEAD: `d10cd4b9c0d0d12d3223d58bbbd2fec060d9e3bc`. PR #156 merged to this SHA; its exact PR-head Backend quality Run #702 (`47150976919`) passed. Exact post-merge Develop Run #703 (`47151614182`) also completed **SUCCESS** on this exact SHA.
> - Five canonical refs: `develop` = `d10cd4b9c0d0d12d3223d58bbbd2fec060d9e3bc`; `main` = `66e4bf1152ea36b46746a607532ce29e835c5ddd`; `deploy/frontend` = `970bd6b177375ca8bc548126e2073ac0c69e7460`; `deploy/staging` = `f5229d19c58882a444b51ea32b587bbda7f8af09`; `deploy/production` = `68ca2ec99a337a714b353e9ebd362bf2b5e5963c`.
> - Current Develop vs Staging: diverged **751 ahead / 114 behind**, merge base `7a2563019adff4fb4be4410c81bada949dad3f71`; Develop vs Main: diverged **626 ahead / 12 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**. Do not merge artifact histories.
> - Existing `deploy/staging` package is historical: HEAD `f5229d19c58882a444b51ea32b587bbda7f8af09`, manifest source `39b326690feca1e9cc8b03f81d476cf6f2890d34`, build Run #46676382191. It is not the current Develop candidate.
> - Active owner-confirmed cPanel Staging topology is one Backend repository and one Backend poll/deploy Cron. The Backend workflow builds and bundles the SPA inside the Laravel package. No separate Frontend cPanel repository/Cron is confirmed; `deploy/frontend` remains in the five-branch inventory but its standalone publisher is inactive for this host.
> - No new Staging package, preflight, exact-package owner approval, Cron change, deployment, migration, runtime identity verification, or behavioral QC has occurred. Before release dispatch, the owner must provide a fresh Cron Jobs screenshot showing the exact Staging backend poll/deploy command and original schedule. Do not edit any Cron before it is positively identified; Scheduler, Queue and all Production Cron jobs remain untouched.
> - The owner must personally test Staging and explicitly confirm correctness before Production is considered. Production and `deploy/production` remain **FROZEN / NO TOUCH**; every Production deployment requires a separate explicit owner approval for that specific action and release SHA.
>
> ---

> ## Latest verified checkpoint — 2026-12-03 (PR #154 post-merge CI)
>
> - PR #154 (documentation-only continuity update) is merged. Merge commit and exact current Develop candidate: `0dd7f1dbdc45ab216c893436a5e7bb3dbf605ef1`.
> - Exact post-merge push workflow Run #47109711963 (Backend quality gates, run 697) completed **SUCCESS** on that exact SHA. All steps passed: secret scan; PHP/Node setup; backend/frontend dependency installation; frontend type-check, unit tests and production build; backend quality gates; MySQL/InnoDB idempotency storage/replay; MySQL/InnoDB payment reservation concurrency; production frontend dependency audit; cleanup.
> - This verifies CI only. It does **not** establish a Staging package, deployment, runtime identity, migration, or behavioral QC.
> - Canonical branches remain: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`. Preserve all five in every inventory and governance record.
> - No cPanel Cron/Poller change, release workflow dispatch, package publication, Staging SQL preflight, exact-package owner approval, deployment, migration, Runtime QC, real payment/SMS, or Production operation has occurred.
> - **Next owner gate:** inspect cPanel Cron Jobs and identify only the Staging backend poll/deploy job by its exact command `poll-and-deploy-backend.sh`. Record the complete command and original schedule. Do not edit or disable anything until the job is unambiguously identified and its schedule/command are recorded. Do not stop Scheduler, Queue, any Production Cron, or any unidentified job.
> - Once identified, pause/control only that Staging Poller as instructed, then manually dispatch the official Backend CI and cPanel release workflow from `develop`. Verify Source SHA, Package/Release SHA, manifest, Build Run ID, and package identity at `deploy/staging`; then run the two read-only Staging SQL preflight checks (both counts must be zero), obtain approval bound to the exact package SHA, restore the Poller, and perform runtime identity and QC.
> - PR #32 remains blocked; `main` reconciliation remains separate. Production and `deploy/production` remain **FROZEN / NO TOUCH**.
>
> ---


> ## Latest verified checkpoint — 2026-12-03 (PR #152 post-merge CI)
>
> - PR #152 (documentation-only) is merged. Its merge commit / post-merge Develop candidate is `923f5148abfe43f96f019102aac88442847bc395`.
> - Exact post-merge Push CI Run #`47102912630` completed **SUCCESS** on that exact SHA. Verified job `Format, analyse, migrate, test`; all steps passed, including frontend type-check/unit tests/build, backend quality gates, MySQL/InnoDB idempotency/replay and payment-reservation concurrency gates, and production frontend dependency audit.
> - This closes the CI verification gate for this SHA only. It does **not** establish a new Staging package, deployment, runtime identity, or behavioral QC.
> - Canonical branches remain exactly: `develop`, `main`, `deploy/frontend`, `deploy/staging`, `deploy/production`. Frontend must remain in every branch inventory and governance record.
> - No cPanel Cron/Poller change, release workflow dispatch, new package publication, Staging SQL preflight, exact-package owner approval, deployment, migration, Runtime QC, real payment/SMS, or Production operation has occurred in this checkpoint.
> - Next gate: owner reviews and records the original schedule/command for **only** the Staging backend poll/deploy Cron in cPanel and temporarily controls that Cron if required. Do not stop Scheduler, Queue, or any Production Cron. Do not dispatch the release workflow before this gate is confirmed.
> - PR #32 remains blocked; `main` reconciliation remains separate. All five canonical branches still require Owner/Admin branch-protection configuration and verification. Production remains **FROZEN / NO TOUCH**.
>
> ---

> ## Current authoritative snapshot — 2026-12-03 (supersedes older status blocks below)
>
> Fresh GitHub verification after PR #151 merge:
>
> ### Five canonical branches
> | Branch | HEAD SHA | GitHub protection |
> |---|---|---|
> | `develop` | `2dc1dccb3a03f28abcf0ebeb1e9f85601a3bff9f` | `false` |
> | `main` | `66e4bf1152ea36b46746a607532ce29e835c5ddd` | `false` |
> | `deploy/frontend` | `970bd6b177375ca8bc548126e2073ac0c69e7460` | `false` |
> | `deploy/staging` | `f5229d19c58882a444b51ea32b587bbda7f8af09` | `false` |
> | `deploy/production` | `68ca2ec99a337a714b353e9ebd362bf2b5e5963c` | `false` |
>
> These are the only five canonical long-lived branches. Keep Frontend in every branch inventory and governance policy.
>
> ### Exact CI evidence
> - Current Develop HEAD: `2dc1dccb3a03f28abcf0ebeb1e9f85601a3bff9f`.
> - Exact post-merge Push CI Run #`47100612176`: **SUCCESS** on that exact SHA.
> - PR #151 was documentation-only and merged; its exact PR-head CI Run #`47100178203` also succeeded.
> - CI PASS proves checks on this SHA only. It does not prove a new Staging package, deployment, runtime identity or behavioral QC.
>
> ### Current divergence
> - Develop vs Main: diverged, **603 ahead / 12 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE**.
> - Develop vs deploy/staging: diverged, **728 ahead / 114 behind**, merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
> - Develop vs deploy/production: diverged, **728 ahead / 103 behind**, same merge base `7a2563019adff4fb4be4410c81bada949dad3f71`.
> - Never merge artifact branch history into Develop or push Develop directly to an artifact branch. Use the official artifact workflow.
>
> ### Staging package provenance
> - Current `deploy/staging` HEAD: `f5229d19c58882a444b51ea32b587bbda7f8af09`.
> - Its `release-manifest.json` identifies release/source `39b326690feca1e9cc8b03f81d476cf6f2890d34`, build Run #`46676382191`, built `2026-12-01T15:14:01Z`.
> - This is a historical package, not the current Develop candidate.
> - No new Staging workflow dispatch, package publication, poller change, DB preflight, owner approval for a new package, deployment, migration, Runtime QC, real payment/SMS or Production operation has occurred.
>
> ### Release workflow and mandatory order
> - `.github/workflows/backend-cpanel.yml` is manual (`workflow_dispatch`) and its job runs only when the selected ref is `develop`.
> - It builds/tests the Frontend SPA and Backend, creates the release manifest, then publishes an artifact commit to `deploy/staging`; this is not a history merge.
> - The cPanel Staging backend poll/deploy Cron can fetch the new branch and start deployment. The repository script runs the release-scoped environment validator, then `php artisan migrate --force`, and only afterwards switches application code/assets. Therefore do not dispatch until the owner has safely controlled the Staging backend poll/deploy Cron.
> - Owner must pause/control **only the Staging backend poll/deploy Cron** if required, recording its original schedule/command and restoration plan. Do not stop Scheduler, Queue, or any Production Cron.
> - After package publication, read the exact `deploy/staging` package HEAD and manifest. Do not substitute Develop source SHA for package SHA.
> - Run the two read-only SQL checks in `OWNER_ACCESS_GUIDE_FA.md` against Staging only. Both counts must equal zero. If either is nonzero, stop; no manual data edits.
> - Only after both results are zero, owner sets `OTRAGH_DB_PREFLIGHT_APPROVED=true` and `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact 40-character deploy/staging package SHA>` in the private Staging environment. Any new package SHA invalidates the approval. Never put secrets, raw DB output, or customer data in GitHub/Notion/chat.
> - Restore/enable the Staging backend poll/deploy Cron only after the exact-SHA approval is in place; then verify `release.json`, `/up`, `/api/v1/meta`, and exact runtime identity before running the QC matrix.
>
> ### Inventory and governance
> - GitHub currently lists **97 branch refs**: five canonical plus 92 non-canonical. No non-canonical branch was deleted.
> - Only open PR: #32 (Develop → Main), blocked. Its 12 Main-only commits require a separate inventory/reconciliation; no merge or force-push.
> - Open Issues: 32 including deferred #6; **31** remain in current scope when #6 is excluded. Issue #33 is the release authority; #39 is branch governance.
> - All five canonical branches currently report `protected=false`; Owner/Admin must configure and verify rulesets/required checks.
> - Production and `deploy/production` remain **FROZEN / NO TOUCH**.
>
> ### Handoff rule
> Every assistant must refresh GitHub state before acting, preserve historical snapshots, and keep the status report, release handoff, AI Context, QC runbook/matrix, Owner guide, Changelog and Notion continuity log aligned. Do not claim a gate passed without exact evidence.
>
> ---
>
# راهنمای عملیات مالک Otragh در cPanel — بدون Terminal/SSH

**محدودیت قطعی:** پنل cPanel هاست Otragh هیچ Terminal/SSH در اختیار مالک قرار نمی‌دهد. همهٔ مراحل این راهنما فقط با رابط گرافیکی انجام می‌شوند. هیچ دستیار یا توسعه‌دهنده‌ای نباید از مالک اجرای دستور shell یا SSH بخواهد.

هیچ رمز، Token، کلید API، رمز دیتابیس، Merchant ID خصوصی یا اطلاعات بانکی را در چت، GitHub، Issue یا Notion ننویسید.

## ۱) ابزارهای در دسترس و روش کار

- **File Manager:** مشاهده/ویرایش فایل‌های مجاز، از جمله فایل محیطی خصوصی Staging.
- **Git Version Control:** مشاهده مخزن‌ها، شاخه checkoutشده و وضعیت مخزن؛ از گزینه Deploy HEAD Commit به‌عنوان جایگزین اسکریپت deploy استفاده نکنید مگر مستندات همان Release صریحاً آن را تأیید کند.
- **Cron Jobs:** مشاهده/مدیریت زمان‌بندی‌های از قبل پیکربندی‌شده. هیچ Cron موجود را بدون دستورالعمل مرحله‌ای و تأیید مالک تغییر ندهید.
- **phpMyAdmin:** فقط بررسی دیتابیس و اجرای Queryهای read-only در مرحله Preflight؛ اجرای Migration یا تغییر مستقیم داده از این مسیر ممنوع است.
- **GitHub Actions UI:** اجرای دستی Workflow انتشار Staging و مشاهده نتیجه آن.
- **Error Logs / فایل‌های لاگ:** بررسی پیام‌های خطا از طریق رابط cPanel و Debug API مجاز Staging.

اگر کاری با این ابزارها ممکن نیست، آن را صریحاً به‌عنوان محدودیت دسترسی گزارش کنید. Terminal را فرض نکنید.

## ۲) تفکیک محیط‌ها — هرگز جابه‌جا نشوند

| مورد | Staging | Production |
|---|---|---|
| دامنه | `https://dev.otragh3.ir` | `https://otragh3.ir` |
| مخزن cPanel | `otragh-backend` | `otragh-production` |
| شاخه | `deploy/staging` | `deploy/production` |
| ریشه برنامه | `~/otragh-app` | `~/otragh-production-app` |
| مسیر Release | `~/otragh-releases/backend` | `~/otragh-releases/production` |
| فایل env خصوصی | `~/otragh-app/shared/.env` | `~/otragh-production-app/shared/.env` |

در فهرست Git Version Control مالک دقیقاً همین دو مخزن را تأیید کرده است؛ مخزن Frontend جداگانه‌ای در این پنل وجود ندارد. Cronهای Backend Staging، Scheduler و Queue از قبل پیکربندی شده‌اند. Cron مستقلی برای poll/deploy فرانت‌اند در فهرست ارائه‌شده وجود ندارد. این شواهد به معنی مجوز تغییر Production نیست.

## ۳) مشاهده و ویرایش فایل env مخصوص Staging

1. وارد cPanel شوید و **File Manager** را باز کنید.
2. از **Settings** گزینه **Show Hidden Files (dotfiles)** را فعال کنید.
3. مسیر `otragh-app/shared/.env` را باز کنید.
4. فقط کلیدهای دقیقاً اعلام‌شده در تسک را تغییر دهید؛ فایل Production را باز یا ویرایش نکنید.
5. پس از ذخیره، فقط اعلام کنید «تغییر Staging ذخیره شد». مقدار Secretها را ارسال نکنید.
6. تغییرات env تا زمان اجرای deploy که config cache را بازسازی می‌کند ممکن است در Runtime دیده نشوند.

اگر ویرایشگر cPanel خطا داد، فایل را از File Manager دانلود، به‌صورت محلی ویرایش و با همان نام و گزینه Overwrite بارگذاری کنید. مراقب باشید فایل به `.env.txt` تبدیل نشود.

## ۴) Preflight دیتابیس پرداخت — فقط بررسی، نه تغییر

قبل از انتشار Migration پرداخت باید شواهد واقعی دیتابیس Staging بررسی شود. Migration دو وضعیت را رد می‌کند:
- بیش از یک پرداخت فعال با وضعیت `pending` یا `redirected` برای یک سفارش؛
- وجود هم‌زمان یک پرداخت `paid` و یک پرداخت فعال برای یک سفارش.

این Queryها فقط از phpMyAdmin روی دیتابیس Staging و در تب SQL قابل اجرا هستند. ابتدا نام دیتابیس را در cPanel → **Manage My Databases** بررسی کنید. هرگز این Queryها را روی دیتابیس Production اجرا نکنید.

**تعداد گروه‌های سفارش دارای بیش از یک پرداخت فعال:**

```sql
SELECT COUNT(*) AS duplicate_active_order_groups
FROM (
  SELECT order_id
  FROM payments
  WHERE status IN ('pending', 'redirected')
  GROUP BY order_id
  HAVING COUNT(*) > 1
) AS duplicates;
```

**تعداد سفارش‌هایی که هم پرداخت Paid و هم پرداخت فعال دارند:**

```sql
SELECT COUNT(DISTINCT active.order_id) AS paid_with_active_order_groups
FROM payments AS active
JOIN payments AS paid ON paid.order_id = active.order_id
WHERE active.status IN ('pending', 'redirected')
  AND paid.status = 'paid';
```

این دو Query کنترل‌های خواندنی و قابل اثبات Preflight هستند. هر دو باید صفر برگردانند. اگر نتیجه اول یا دوم غیرصفر بود، Migration متوقف می‌ماند و باید موارد با بررسی امن و مجوز مالک تعیین تکلیف شوند؛ هیچ رکوردی را دستی حذف یا تغییر ندهید.

فیلدهای مبهم Q1 تا Q6 از قرارداد انتشار حذف شده‌اند. قبل از Migration، مالک باید نتیجه صفر هر دو Query را بررسی کند و سپس فقط تأیید Release و SHA دقیق را در فایل خصوصی Staging ثبت کند. مقدارهای DB یا خروجی شامل شناسه‌ها را در چت/Issue/Notion منتشر نکنید.

## ۵) انتشار کنترل‌شده Staging

1. ابتدا SHA و وضعیت فعلی شاخه‌ها و Workflow را از GitHub تازه‌خوانی کنید.
2. پیش از اجرای Workflow، برنامه زمان‌بندی poll/deploy Staging را بررسی کنید تا Release جدید قبل از ثبت Preflight به Migration نرسد. اگر لازم است Cron مربوط به poll/deploy موقتاً متوقف شود، فقط با دستورالعمل دقیق، ثبت وضعیت فعلی و برنامه روشن برای فعال‌سازی مجدد انجام شود؛ Scheduler و Queue را با آن اشتباه نگیرید.
3. در GitHub → Actions، Workflow **Backend CI and cPanel release** را باز کنید، **Run workflow** را بزنید و حتماً Branch را روی `develop` قرار دهید.
4. پس از موفقیت Workflow، SHA دقیق بسته‌بندی‌شده در `deploy/staging` را از GitHub بخوانید. SHA منبع `develop` جایگزین آن نیست.
5. پس از اجرای دو Query خواندنی و تأیید صفر بودن هر دو نتیجه، فقط `OTRAGH_DB_PREFLIGHT_APPROVED=true` و SHA دقیق `deploy/staging` را در فایل خصوصی Staging تنظیم کنید.
6. poll/deploy Cron فقط پس از آماده بودن Preflight مجاز است. پس از deploy، از روی `release.json` و Health endpoint تأیید کنید که همان Release اجرا شده است.
7. اگر Cron را موقتاً غیرفعال کردید، پس از تکمیل تنظیمات و کنترل دوباره حتماً آن را فعال کنید. هیچ‌گاه آن را رهاشده/خاموش باقی نگذارید.

این مراحل فعلاً فقط برای Staging هستند. هیچ Workflow یا تنظیم Production را اجرا یا تغییر ندهید.

## ۶) تنظیمات پرداخت و محدودیت تست

- درگاه آنلاین این محدوده فقط **Zibal** است؛ Zarinpal جزو Scope فعلی نیست.
- Callback استیجینگ: `https://dev.otragh3.ir/api/v1/payments/zibal/callback`.
- در محیط غیر Production، Merchant آزمایشی Zibal می‌تواند `zibal` باشد؛ تنظیم واقعی Staging باید با Runtime و خروجی امن تأیید شود.
- کارت‌به‌کارت به‌صورت پیش‌فرض خاموش است. فقط در صورت تنظیم امن اطلاعات حساب تجاری در env خصوصی Staging فعال شود؛ اطلاعات بانکی در چت/مخزن ثبت نشود.
- رسید کارت‌به‌کارت فقط `pending_review` می‌سازد و پرداخت را تسویه نمی‌کند. فقط مدیر می‌تواند پس از بررسی آن را تأیید کند.
- SMS لینک پرداخت فقط پس از کلیک صریح اپراتور ارسال می‌شود. ایجاد سفارش/فاکتور نباید SMS خودکار بفرستد.
- SMS واقعی و پرداخت واقعی ممنوع‌اند مگر مالک جداگانه و صریحاً مجوز دهد. تست درگاه از Sandbox استفاده می‌کند.
- Template ID پرداخت `548987` قبلاً توسط مالک تأیید شده؛ وجود آن در env استیجینگ و نام دقیق placeholderهای پنل SMS.ir هنوز باید بدون افشای Secret بررسی شود.

## ۷) روش بررسی لاگ و سلامت

- ابتدا صفحه `https://dev.otragh3.ir/up` و `https://dev.otragh3.ir/api/v1/meta` را بررسی کنید.
- در صورت فعال بودن Debug API فقط روی Staging و با توکن محرمانه، از endpointهای مستندشده در `docs/deployment/CPANEL_BACKEND.md` استفاده کنید. مقدار توکن را در گزارش یا چت ننویسید.
- اگر از طریق UI به لاگ موردنیاز دسترسی نیست، این را به‌عنوان محدودیت دسترسی گزارش کنید؛ اجرای shell را از مالک نخواهید.

## ۸) موارد ممنوع

- هیچ تغییر، Migration، deploy یا ویرایش env روی Production بدون تأیید صریح و جداگانه مالک.
- اجرای SQL تغییردهنده، Migration دستی، حذف رکورد پرداخت یا تغییر وضعیت پرداخت از phpMyAdmin.
- ارسال SMS واقعی یا پرداخت واقعی بدون مجوز جداگانه.
- قراردادن Secret، داده مشتری یا اطلاعات بانکی در چت، Issue، GitHub یا Notion.
- درخواست Terminal/SSH یا دستور CLI از مالک.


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
