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

## ترتیب اجرای مجاز
1. مالک فقط Staging Backend Poller Cron row 1 را کنترل می‌کند.
2. workflow رسمی Backend CI and cPanel release به‌صورت دستی روی develop اجرا می‌شود؛ dispatch از ابزار متصل در دسترس نیست.
3. source SHA، package SHA، build run و manifestها تطبیق داده شوند.
4. دو DB preflight فقط‌خواندنی باید هر دو صفر باشند.
5. approval خصوصی به package SHA جدید متصل شود.
6. poller اصلی Staging با command و schedule قبلی بازگردد؛ Scheduler/Queue و تمام Cronهای Production دست‌نخورده بمانند.
7. Runtime identity/health، cache policy و فایل‌های دقیق SPA بررسی شوند.
8. QC رفتاری بر اساس معیارهای اختصاصی هر Issue ثبت شود.

Desktop/laptop QA، چرخه کامل پرداخت، anomaly نشست مشاهده‌شده و Issueهای باز تا ثبت شواهد PENDING/NOT TESTED می‌مانند.

---

## 2026-12-06 — Mandatory automation-first QA and current Staging status

- Current Develop source `1ff748a288e23055334a16c0139675a5665cfde2`; Staging package `d2df8b106554f206f086fefc98bc570c5abc8954`; official release workflow #146 / `47576082332` succeeded.
- Owner-supplied `/release.json`, `/up` and `/api/v1/meta` responses match the expected source/build and report a healthy backend. These do not independently prove cPanel active marker or browser-served asset hashes.
- Owner-reported mobile smoke: Admin auth/data, invoice/customer creation, invoice SMS, payment-link creation and gateway page opening, categories/items, refresh persistence in invoice creation, customer login/storefront order and account data all worked in repeated tests. One transient `session is not valid` message was seen once, then unreproduced after refresh/retry. Desktop QA pending.
- The gateway page was opened, but no payment was made. Do not mark callback, verify, settlement or reconciliation as tested.
- DB preflight counts were owner-reported zero and approval was bound to the exact package SHA. Staging poller row 1 was restored to original command and `* * * * *`; do not touch Scheduler/Queue or Production Cron.

### Automation-first rule for all future QA

- All new changes require tests before implementation and full CI on every PR and every Push to `develop`; path filters must not exclude changes.
- Staging publish must run all applicable tests before packaging. A failed gate stops the release.
- Agents own technical QA: write/run unit, feature, integration and browser E2E tests; inspect CI/API/sanitized logs; generate Playwright diagnostics where needed.
- Never ask the owner to open F12, inspect Console/Network, export HAR, or share cookies/tokens. If a browser-only visual check cannot yet be automated, ask only for a simple observed outcome or screenshot after providing a precise safe scenario; the owner is not responsible for diagnosing technical causes.
- Do not close issues from generic smoke alone; issue-specific acceptance evidence is required.
- See `docs/operations/QUALITY_GATE_POLICY_FA.md` and `AGENTS.md`.

---

## Latest authoritative checkpoint — 2026-12-04 (cache-policy fix merged; Staging retest pending)

This checkpoint supersedes older statements below wherever they conflict.

- Current `develop` HEAD: `e62ebac89301dd8f8d01fd8c45f93007f4174923` (PR #170 merged). Exact PR-head Backend quality Run #734 (`47359590106`) completed **SUCCESS**, including the final-package cache-policy regression test, both MySQL/InnoDB gates and production frontend dependency audit. Exact post-merge Develop CI Run #735 (`47360380012`) is **IN_PROGRESS** at this checkpoint; do not claim post-merge CI PASS until it completes.
- PR #170 adds `no-store, no-cache, must-revalidate` to the Laravel `backend/public/.htaccess` for `index.html` and `release.json`, plus one-year immutable caching only for fingerprinted assets. It preserves the cPanel PHP handler, Authorization/XSRF forwarding and Laravel front-controller rewrite. The package smoke test explicitly passed against the final packaged `public/.htaccess`.
- Current Staging package remains `deploy/staging` SHA `cd594d7e7d84e72822129ee27a222b1806202248`, built from source `52530e744c7360a5ff82fb78b2c2497727dafe67`, workflow Run #141 (`47345985253`). It does **not** contain PR #170. Do not treat Develop HEAD `e62ebac...` as already deployed.
- Owner supplied `/release.json` with source SHA `52530e...` / run #141, `/up` = `Application up`, and healthy `/api/v1/meta`. These owner-supplied responses confirm API health and backend source/build identity. The exact active cPanel `.otragh-release` package marker and exact HTML/JS bundle served to the browser have not been independently inspected.
- Owner reports the two approved read-only Staging DB preflight counts were zero and the private shared Staging `.env` approval is bound to package SHA `cd594d7e7d84e72822129ee27a222b1806202248`. This approval applies only to that package SHA and must never be reused for a new package. Owner confirms Staging poller Cron row 1 was restored to the canonical combined poller/prune command at `* * * * *`; this is owner-reported.
- Latest owner behavioral retest supersedes the earlier report that all four defects still reproduced: #158, #159 and #160 now appear corrected on iPhone/Safari and macOS/Firefox after a hard reload. Normal reload behavior and live Cache-Control headers are still unverified, so keep these issues open. #109 customer-account storefront order creation remains unresolved.
- #162 Laravel security update to v13.45.0 is merged and CI-green; its Staging runtime acceptance remains tied to the current approved package and owner QC.
- Develop vs Main is diverged **635 ahead / 12 behind**, merge base `fe48031cdb4fdd158759512e991655fcd14b2368`. PR #32 remains **BLOCKED — DO NOT MERGE** until all 12 Main-only commits are inventoried and deliberately reconciled. Never merge artifact branch histories.
- Next: wait for exact Develop CI #735 PASS; then create a fresh Staging package only through the official `workflow_dispatch` workflow on `develop`. Verify source SHA, package SHA and manifests; rerun both read-only DB preflight queries; obtain owner approval bound to the new package SHA; then verify the active marker, `/release.json`, `/up`, `/api/v1/meta`, live Cache-Control headers, normal reload and issue-specific behavior.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**. No Staging CI/build/package authorizes Production promotion. Production requires full owner-accepted Staging QC and separate explicit approval for the exact Production release SHA/action.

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

## Follow-up regression QC — 2026-12-04

### QC-DASHBOARD-DATE — Issue #158
- Use synthetic orders on the day before, selected day, and day after; include both completed sales and pending/confirmed active kitchen orders.
- Select «تاریخ مشخص», enter one Persian date, and do not press Apply: displayed metrics must remain on the previously committed filter.
- Press «اعمال فیلتر»: sales, order count, pending count, top items and visible dashboard order rows must include only the selected Asia/Tehran business date.
- Select «بازه دلخواه», enter both boundaries and verify the start and end dates are inclusive. Change one input without applying; results must not change until Apply.
- Invalid dates, missing boundaries and reversed ranges must not be applied.
- Quick Today/Yesterday shortcuts must apply exactly their respective day.
- Record PASS only after the owner confirms the live Staging behavior on the exact new package SHA.

### QC-MENU-AVAILABILITY — Issue #159
- Mark a menu item unavailable from Admin. It must remain visible and editable in Admin, but disappear from the public storefront and remain impossible to add to POS/customer cart.
- Re-enable the same item. It must return to storefront ordering without recreating the record.
- Confirm archived_at remains null and historical order-item snapshots are unchanged.

### QC-ADMIN-TAB-STRIP — Issue #160
- Open one Admin tab, then several tabs until horizontal overflow is needed.
- Confirm the tab strip has no vertical scrollbar; horizontal scroll remains usable.
- Verify tab drag/reorder, close buttons, focus, active styling, and main workspace scrolling at desktop and mobile widths.

### QC-CUSTOMER-CHECKOUT-ORDER-CREATION — Issue #43
- Test storefront order creation separately for cash, physical card reader (pos), and online.
- Confirm each method creates exactly one order and order creation does not itself call the payment provider.
- Only after an online order is persisted may the separate payment-start flow be tested using Zibal Sandbox/mocks.
- No real-money charge, real SMS, or Production request. Capture only sanitized error field names/status; never capture credentials, cookies, OTPs, tokens, phone numbers, or customer data.

---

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
> ## Release-specific gate — 2026-12-03
>
> The dated package identifiers and runtime results in the historical sections below are not current release authorization. The current `deploy/staging` branch is `f5229d19c58882a444b51ea32b587bbda7f8af09`, with recorded source `39b326690feca1e9cc8b03f81d476cf6f2890d34`; it does not include PR #139. Current Develop HEAD is `a370bb1fa38a078367f86fb5c0ceee969ed9128c`.
>
> Do not start behavioral QC until a new package containing the approved source SHA is published, the exact package SHA and manifest are verified, the read-only database preflight is complete, the owner approval is bound to that exact package SHA, and live Runtime identity is confirmed. CI green or an old Runtime PASS does not satisfy these gates.
>
> Before any workflow dispatch, inspect the cPanel poll/deploy schedule: publishing to `deploy/staging` may cause the poller to attempt deployment. The deploy script runs the release-scoped environment validator before `php artisan migrate --force`; a mismatch or missing exact-SHA preflight must stop deployment. Never assume the private host configuration or Cron state.
>
> Production is FROZEN / NO TOUCH. Use synthetic data only. No real payment, real customer SMS, bulk SMS, destructive SQL, direct data edits or Production testing.
>
> ---
>
# راهنمای QC جامع Staging — Otragh
**نسخه:** 1.0  
**تاریخ مبنا:** 2026-11-29  
**محیط مجاز:** `https://dev.otragh3.ir`  
**محیط ممنوع برای تست:** Production / `https://otragh3.ir`

---

## 1. هدف و قواعد اجرا

این Runbook برای تست پذیرش عملیاتی Release فعلی Otragh است. تست‌ها باید با داده مصنوعی و فقط در Staging انجام شوند. هر سناریو جداگانه PASS / FAIL / BLOCKED / NOT RUN ثبت شود؛ «صفحه باز شد» معادل تأیید کامل قابلیت نیست.

قواعد:
- پیش از تست، `release.json` را بخوانید و Source Commit را ثبت کنید.
- Release مبنا در Snapshot مورخ 2026-11-29:
  - Source Commit: `29e74cef3fafa7098c308b119e90d4ad46bf8213`
  - `deploy/staging` package HEAD: `8f4ac50b2303349a40b05a49fd890275f9128406`
  - Build Run: `46149577343`
- اگر Source Commit یا package SHA با این Snapshot متفاوت بود، این Runbook را بدون تطبیق با Release جدید اجرا نکنید.
- هیچ داده واقعی Production را کپی نکنید.
- نام/شماره/آدرس مصنوعی استفاده کنید؛ شماره‌ای که متعلق به شخص واقعی است وارد نکنید.
- اگر `OTRAGH_SMS_DRIVER=smsir` است، هیچ دکمه ارسال واقعی SMS را نزنید. تست ارسال فقط با Fake/Mock یا پس از مجوز جداگانه و شماره تحت کنترل مالک انجام می‌شود.
- پرداخت فقط با Merchant آزمایشی Zibal و بدون برداشت واقعی مجاز است. اگر sandbox بودن Merchant قطعی نیست، تست پرداخت را BLOCKED ثبت کنید.
- کارت‌به‌کارت تا زمان تأیید پیکربندی امن و تستی Staging غیرفعال بماند. اطلاعات حساب واقعی در چت/سند ثبت نشود.
- هیچ Cron، Scheduler، private `.env` یا Migration را در حین QC تغییر ندهید.
- هیچ SQL تغییردهنده، Reset، Seed یا حذف دستی رکوردها مجاز نیست.
- برای هر FAIL، Issue ایجاد/به‌روزرسانی شود؛ بدون شواهد Issue را نبندید.

## 2. پیش‌شرط‌ها

| کنترل | انتظار |
|---|---|
| دامنه | فقط `dev.otragh3.ir` |
| Release identity | `release.json` با Source Commit دقیق |
| Health | `/up` پاسخ سالم |
| API metadata | `/api/v1/meta` پاسخ معتبر |
| Readiness | فقط با روش مجاز/توکن خصوصی؛ توکن گزارش نشود |
| DB | دیتابیس Staging مستقل، نه Production |
| SMS | Fake/Mock؛ ارسال واقعی ممنوع |
| Payment | Zibal sandbox تأییدشده؛ نه Merchant واقعی |
| Scheduler | خاموش به‌صورت پیش‌فرض |
| Backup | Staging قابل بازیابی؛ Production backup هنوز isolated-restore verified نیست |

## 3. تست‌های Smoke و دسترسی

### QC-01 — Release و سلامت
1. `https://dev.otragh3.ir/release.json` را باز کنید.
2. Source Commit را با Snapshot/Manifest مقایسه کنید.
3. `https://dev.otragh3.ir/up` را باز کنید.
4. `https://dev.otragh3.ir/api/v1/meta` را باز کنید.

انتظار:
- Release identity معتبر و مطابق Artifact؛
- Health پاسخ موفق؛
- API metadata بدون خطای 5xx.

### QC-02 — احراز هویت مدیر
1. صفحه ورود مدیریت را باز کنید.
2. با حساب تست مدیر مجاز وارد شوید.
3. صفحه را Refresh کنید و ماندگاری Session را بررسی کنید.
4. Logout کنید و مسیر محافظت‌شده را دوباره باز کنید.

انتظار:
- ورود موفق؛
- Session معتبر و Same-origin Sanctum؛
- پس از Logout، دسترسی محافظت‌شده رد شود؛
- هیچ Token/Cookie در گزارش یا تصویر نباشد.

### QC-03 — کنترل دسترسی و حریم خصوصی
1. پاسخ‌های عمومی Storefront، Order Detail و Payment Link را بررسی کنید.
2. از نمایش Notes، customer_source، is_snappfood، اطلاعات داخلی سفارش، رسید خصوصی، شماره/اطلاعات بانکی غیرمجاز جلوگیری را بررسی کنید.
3. endpointهای Admin بدون Session معتبر باید 401/403 بدهند.

انتظار:
- داده داخلی فقط از مسیر مجاز Admin؛
- هیچ PII اضافی در صفحه عمومی یا SMS؛
- رسید خصوصی بدون مجوز قابل دریافت نباشد.

## 4. تست فروشگاه، سفارش و POS

### QC-04 — Storefront و Cart
1. صفحه عمومی و منو را باز کنید.
2. دسته‌بندی، موجودی، گزینه‌ها و قیمت را بررسی کنید.
3. یک سبد با داده تست بسازید و مقدار/گزینه/یادداشت را تغییر دهید.
4. Quote/اعتبارسنجی قیمت را بررسی کنید.

انتظار:
- قیمت مرجع از Backend؛
- جمع مبلغ و تخفیف قابل بازتولید؛
- خطای موجودی/قیمت به‌درستی نمایش داده شود؛
- هیچ Order تکراری با Retry ساخته نشود.

### QC-05 — POS، سفارش حضوری و سفارش Snappfood
**Gate:** این سناریو فقط پس از ادغام اصلاح Issue #31 و تأیید Runtime SHA بسته Staging اجرا شود؛ Package فعلی هنوز نگاشت قدیمی `card_to_card` را دارد.
1. یک مشتری مصنوعی با برچسب QC ایجاد کنید.
2. یک سفارش POS با روش Cash و یک سفارش جداگانه با روش Card Reader ثبت کنید؛ انتخاب Card Reader پس از تأیید اپراتور روی دستگاه فیزیکی انجام می‌شود.
3. یک سفارش ورودی از Snappfood را با نشانگر Snappfood ثبت/بررسی کنید؛ روش پرداخت باید `online` و ارائه‌دهنده `Snappfood` باشد.
4. در دفتر پرداخت، دقیقاً یک Payment با `provider=Snappfood`، `status=paid`، مبلغ دقیق، `currency=IRT`، `request_state=snappfood_paid` و `paid_at` ثبت شده باشد. وضعیت فاکتور باید Paid باشد؛ منتظر واریز دوره‌ای Snappfood به حساب پذیرنده نمی‌مانیم.
5. برای Snappfood هیچ تأیید دستی کارت‌به‌کارت، دلیل/مرجع بانکی یا PaymentAttempt از نوع Reconcile اجرا نکنید.
6. مسیر عمومی Payment Link با روش Card-to-Card را جداگانه بررسی کنید؛ ارسال رسید مشتری باید تا تأیید مجاز اپراتور `pending_review` بماند.

#### پیش‌نویس POS و بازیابی پس از Refresh
1. مشتری QC را انتخاب کنید و حداقل دو قلم به سبد اضافه کنید.
2. تخفیف، روش پرداخت، نوع تحویل و هزینه ارسال را تنظیم کنید.
3. صفحه را Refresh کنید؛ مشتری، اقلام/تعدادها و تمام مقادیر مؤثر بر درخواست باید بازیابی شوند.
4. در صورت وجود مشتری در فهرست حافظه، بازیابی باید بدون ثبت دوباره مشتری انجام شود؛ اگر در فهرست نبود، جزئیات آن از API دریافت شود.
5. در محیط QC فقط با Cash یا داده آزمایشی سفارش را ثبت کنید؛ یک بار Submit کافی است. سفارش و فاکتور را بررسی و مطمئن شوید موجودی فقط یک بار کم شده است.
6. بعد از موفقیت، Refresh کنید و تأیید کنید پیش‌نویس قبلی دوباره ظاهر نمی‌شود.
7. بین تب‌های Admin جابه‌جا شوید و مطمئن شوید پیش‌نویس تا زمان موفقیت/Reset باقی می‌ماند.
8. Logout کنید و دوباره وارد شوید؛ پیش‌نویس نشست قبلی نباید بازیابی شود. در صورت وجود دو حساب QC، جداسازی پیش‌نویس بین دو مدیر را نیز بررسی کنید.

انتظار:
- Cash مطابق قرارداد جاری ثبت شود؛
- Cash و Card Reader پس از ثبت موفق سفارش و تأیید اپراتور، Paid باشند؛
- سفارش Snappfood با روش online و Provider=Snappfood در زمان پرداخت مشتری Paid باشد؛
- تأیید دستی کارت‌به‌کارت فقط در مسیر عمومی دریافت رسید کاربرد دارد، نه برای سفارش Snappfood؛
- تکرار درخواست، Payment تکراری نسازد؛
- Refresh قبل از Submit، همان کلید Idempotency و همان payload را حفظ کند؛
- بعد از ثبت موفق، پیش‌نویس پاک شود؛
- اطلاعات شخصی مشتری، Token و Cookie در sessionStorage ذخیره نشود؛
- اگر قلمی از منوی فعلی حذف شده باشد، ثبت سفارش ناقص مسدود و پاک‌سازی پیش‌نویس نیازمند بررسی سوابق فروش باشد.

### QC-06 — سفارش‌ها و ویرایش فاکتور
1. لیست سفارش‌ها، جزئیات و Pagination را بررسی کنید.
2. فاکتور تست را باز کنید، اقلام را ویرایش و ذخیره کنید.
3. صفحه را Refresh کنید و Persist شدن تغییرات را بررسی کنید.
4. فاکتور حرارتی را پیش‌نمایش/چاپ آزمایشی کنید (بدون چاپ فیزیکی غیرضروری).

انتظار:
- اقلام و مبالغ پس از Refresh باقی بمانند؛
- تعداد، جمع، تخفیف و وضعیت یکسان باشند؛
- Pagination و Meta با فیلترها هماهنگ باشند.

## 5. پیامک

### QC-07 — Invoice SMS state/history
پیش‌شرط: SMS Driver حتماً Fake/Mock باشد؛ اگر smsir است تست ارسال را متوقف کنید.

1. برای یک سفارش تست، دکمه ارسال فاکتور را یک بار بزنید.
2. وضعیت آخرین تلاش و History را در Admin بررسی کنید.
3. تلاش ناموفق را فقط با Fake failure شبیه‌سازی کنید.
4. تلاش مجدد پس از موفقیت قبلی را با Fake failure شبیه‌سازی کنید.
5. فیلترهای sent و unsent و Pagination را بررسی کنید.

انتظار:
- ارسال فقط پس از کلیک اپراتور؛
- موفقیت Provider در معنای دقیق `accepted/submitted` ثبت شود، نه delivered؛
- تلاش ناموفق قبلی موفق را پاک نکند؛
- Count فقط با موفقیت افزایش یابد؛
- سفارش با سابقه موفق، حتی پس از شکست Retry، در sent باقی بماند؛
- سفارش بدون موفقیت قبلی در unsent باشد.

هیچ SMS واقعی در این سناریو ارسال نمی‌شود.

## 6. پرداخت آنلاین و لینک پرداخت

### QC-08 — Payment Link بدون ارسال SMS
پیش‌شرط: Provider روی Zibal و Merchant آزمایشی تأییدشده باشد. ارسال SMS خاموش بماند.

1. از پنل Admin برای سفارش تست یک Payment Link بسازید.
2. لینک را در مرورگر ناشناس باز کنید.
3. وضعیت‌های معتبر/منقضی/غیرفعال/پرداخت‌شده را با داده تست یا تست خودکار بررسی کنید.
4. اطلاعات عمومی فاکتور را از نظر PII بررسی کنید.

انتظار:
- Token تصادفی و غیرقابل حدس؛
- مبلغ از Backend و فاکتور مرجع؛
- اطلاعات شخصی غیرضروری نمایش داده نشود؛
- لینک بدون OTP قابل استفاده باشد ولی به داده خصوصی دسترسی ندهد؛
- ساخت لینک به‌تنهایی SMS ارسال نکند.

### QC-09 — Zibal Sandbox Round-trip
فقط با Merchant sandbox قطعی:
1. پرداخت آزمایشی از لینک یا Checkout را آغاز کنید.
2. Redirect و Callback را بررسی کنید.
3. نتیجه نهایی را فقط از Verify سمت سرور بگیرید.
4. Callback تکراری و Refresh را بررسی کنید.
5. سناریوی amount mismatch / missing status / timeout را فقط با Mock/Automated tests اجرا کنید.

انتظار:
- Paid فقط پس از Verify معتبر با مبلغ دقیق و status=1؛
- query parameter مرورگر یا Inquiry به‌تنهایی تسویه نکند؛
- callback تکراری idempotent باشد؛
- وضعیت Unknown/Review به‌صورت خودکار Paid/Failed نشود؛
- تراکنش واقعی انجام نشود.

## 7. کارت‌به‌کارت و Reconciliation

### QC-10 — Public Card-to-card Review
فقط در صورت پیکربندی حساب تست غیرواقعی و فعال‌سازی مجاز Staging:
1. یک درخواست کارت‌به‌کارت با رسید مصنوعی ثبت کنید.
2. وضعیت را Pending Review بررسی کنید.
3. با Admin مجاز رسید را مشاهده کنید.
4. مسیر رد و تأیید را در سفارش‌های تست جداگانه بررسی کنید.

انتظار:
- آپلود رسید به‌تنهایی Payment/Paid نسازد؛
- فایل رسید خصوصی باشد؛
- تأیید مدیر مبلغ و سفارش را تطبیق دهد و Audit ثبت کند؛
- رد درخواست Paid نسازد.

### QC-11 — Reconciliation و Scheduler
- Commandهای reconciliation فقط از تست‌های خودکار/Mock و Dry-run استفاده کنند.
- هیچ اجرای واقعی Command با `--confirm` در QC اولیه انجام نشود.
- Scheduler باید خاموش بماند و Cron دستکاری نشود.
- بررسی شود که موارد `review_required` از reconciliation خودکار کنار گذاشته می‌شوند.
- Backoff، freshness، claim lease و attempt cap با CI/MySQL tests پوشش داده شوند.

## 8. گزارش و داشبورد

### QC-12 — Reports
1. گزارش فروش روزانه و بازه زمانی را باز کنید.
2. Cash، POS، Zibal، card_to_card و Pending Review را جداگانه مقایسه کنید.
3. سفارش‌های تست را با مجموع جزئیات تطبیق دهید.
4. خروجی گزارش را در صورت وجود با داده‌های صفحه تطبیق دهید.

انتظار:
- مبلغ Paid و Pending مخلوط نشود؛
- مجموع‌ها با داده سفارش‌ها تطبیق داشته باشند؛
- محدوده تاریخ با timezone `Asia/Tehran` سازگار باشد؛
- داده داخلی/خصوصی به کاربر غیرمجاز نرسد.

## 9. ثبت نتیجه هر تست

برای هر QC Record ثبت شود:
- Release Source Commit و deploy package SHA؛
- زمان و نقش اجراکننده؛
- QC ID؛
- PASS / FAIL / BLOCKED / NOT RUN؛
- مراحل و نتیجه مورد انتظار/واقعی؛
- تصویر یا پاسخ sanitized، بدون PII/Token؛
- Issue مرتبط و لینک؛
- محدودیت/بلاکر و اقدام بعدی.

## 10. گیت خروج از Staging و آمادگی Production

Production فقط وقتی قابل بررسی است که:
- همه سناریوهای P0/P1 مرتبط PASS باشند؛
- هیچ Sev-1/Sev-2 باز یا مغایرت مالی حل‌نشده نباشد؛
- Zibal sandbox round-trip و Card-to-card review (اگر در پکیج فعال است) تأیید شده باشد؛
- SMS واقعی بدون مجوز ارسال نشده باشد؛
- Migration/DB Preflight و Rollback مستند باشد؛
- Backup دیتابیس و Storage کامل، Integrity checked و isolated restore verified باشد؛
- Cron، Queue، Scheduler، Health و Release identity بررسی شده باشند؛
- Production Release SHA دقیقاً همان Artifact تأییدشده Staging باشد؛
- مالک مجوز صریح همان Production Release را صادر کند.

**هیچ‌یک از تست‌های این Runbook مجوز Production محسوب نمی‌شود.**

### QC-13 — POS tender ledger and payment labels (Issue #82)
1. یک سفارش POS Cash و یک سفارش جداگانه POS Card Reader ثبت کنید.
2. بررسی کنید هر سفارش موفق دقیقاً یک Payment ledger با مبلغ دقیق، IRT، `manual_settled` و `paid_at` داشته باشد.
3. همان Idempotency-Key/payload را تکرار کنید و مطمئن شوید Order، حرکت موجودی یا Payment ledger تکراری ایجاد نمی‌شود.
4. یک سفارش Snappfood را با نشانگر Snappfood، روش `online` و Provider `Snappfood` ثبت/بررسی کنید؛ پس از پرداخت مشتری، فاکتور باید Paid باشد.
5. مسیر عمومی Card-to-Card invoice link را جداگانه آزمایش کنید؛ ثبت رسید مشتری باید `pending_review` بماند و فقط تأیید مجاز آن را Paid کند.
6. Sales History، فیلترهای پرداخت، جزئیات سفارش، Dashboard و گزارش‌ها را از نظر تطابق وضعیت و مبالغ بررسی کنید.

No real payment or SMS. No direct database edits. CI and Staging QC are separate evidence; only owner-confirmed Staging results may be marked PASS.

## 2026-11-30 — Latest Develop changes awaiting Staging

PR #85 is merged into Develop at 1988b24070f6a11e9a8b2f6e92b318f18e6f217a. CI run #46386504900 passed all frontend/backend/MySQL gates.

The following QC cases are NOT RUN on the new package yet:
- QC-13 POS Cash/Card Reader manual tender ledger and reports.
- QC-05 POS Draft full lifecycle (only refresh restoration previously owner-observed).
- Customer invoice/account/session matrix CUST-PAY/CUST-INV/CUST-ACC/CUST-SES from docs/qc/CUSTOMER_ACCOUNT_PAYMENT_QC.md.

Do not infer Staging PASS from CI. Deploy through the approved staging workflow only after the owner confirms the Staging backup/preflight and exact release SHA approval. No real payment/SMS. Production remains blocked.


## ثبت تأیید مالک — 2026-11-29

مالک پروژه تأیید کرده است که Backup دیتابیس Staging، Preflight و تأیید SHA دقیق انتشار در Environment خصوصی Staging انجام شده‌اند. این گیت را دوباره از مالک مطالبه نکنید.

- مقدار خصوصی SHA از اتصال فعلی قابل خواندن نیست؛ مقدار آن را حدس نزنید یا در Issue/چت افشا نکنید.
- این تأیید فقط مربوط به Preflight و Release-SHA gate است و به‌تنهایی اثبات نمی‌کند که آخرین HEAD شاخه Develop روی Staging منتشر شده یا QC آن PASS شده است.
- پیش از هر انتشار بعدی، SHA تأییدشده را با SHA دقیق سورس انتشار مقایسه کنید؛ اگر Develop جلوتر رفته باشد، تأیید SHA جدید لازم است.
- Production همچنان نیازمند مجوز جداگانه و صریح مالک است.


## 2026-12-02 — Owner decision and Snappfood implementation correction (Issue #31 reopened)

- Admin identifies the order source using the Snappfood checkbox/flag.
- Target payment method is `online`; Payment provider is `Snappfood`.
- The customer pays when placing the order through Snappfood, so the invoice must be Paid at order registration.
- Snappfood's later periodic merchant payout is not a per-order payment confirmation or reconciliation task.
- Public Card-to-Card invoice-link receipt review remains separate and still requires authorized approval.
- The owner explicitly requested implementation before release. The correction is in progress on `fix/snappfood-online-provider-payment`; Issue #31 is reopened.
- The current Staging package still contains the legacy POS `card_to_card` mapping. Do not run or mark the new Snappfood QC PASS until a package containing the merged fix is deployed and its exact runtime source SHA is verified.
- No historical ledger backfill, manual per-invoice reconciliation, real payment, or Production action is authorized.

### OTP abuse-protection checks (Issue #23)

- Verify the effective shared cache store and lock support without printing environment secrets.
- Exercise normalized phone, hourly and 24-hour phone/IP caps, 60-second cooldown and `Retry-After` responses using mocks/dry-run only.
- Compare admin recovery status and JSON shape for eligible and unknown identifiers; never display or log destination/account-existence data.
- Admin recovery delivery is now queued through the encrypted `SendAdminPasswordOtpJob` for both known and unknown/ineligible accounts; the provider is no longer called inside the HTTP request. The job must recheck the active challenge, admin role, verified phone and normalized destination; dummy challenges (`user_id=null`) must never deliver.
- Before PASS, verify sanitized Staging config (`QUEUE_CONNECTION=database`, `CACHE_STORE=database`), `cache_locks` migration/table, recent Cron worker execution and queue processing. Then compare repeated response-time samples for known/unknown requests on Staging; identical enqueue paths are necessary but not sufficient proof of runtime timing equivalence. Keep BLOCKED until evidence is recorded.
- Do not send a real OTP/SMS without separate owner approval.


## الحاقیه وضعیت اجرای Staging — 2026-12-01 (مقدم بر Snapshotهای قدیمی)

این الحاقیه برای QC فعلی بر Snapshotهای قدیمی‌تر همین Runbook اولویت دارد.

### Release مبنای تأییدشده فعلی

- دامنه: `https://dev.otragh3.ir`
- Source commit: `879680b7b3038b572d2ea131486b32ca5673ade6`
- Source ref: `develop`
- Build run: `46598548275`
- Package HEAD روی `deploy/staging`: `bd15bf2cc25448656458b057112fd8da852d8b36`
- built_at: `2026-12-01T07:29:40Z`

Snapshot قدیمی ابتدای Runbook (Source `29e74cef...`) تاریخی است و برای Release فعلی معیار مقایسه نیست. Release identity از پاسخ HTTP cache-busting و هر دو فایل release.json روی دیسک تأیید شده است.

### نتیجه QC-01 — Release و سلامت

- Release identity: **PASS**.
- `/up`: **PASS** — `Application up`؛ پاسخ در 427ms.
- `/api/v1/meta`: **PASS** — JSON معتبر؛ API `1.0.0`، timezone برابر `Asia/Tehran` و display money unit برابر `toman`.
- نتیجه QC-01: **PASS**.

پاسخ قبلی plain `/release.json` که Source قدیمی main را نشان می‌داد، همچنان یک ناسازگاری مشاهده‌شده است؛ Cache محتمل است اما بدون Response Headers اثبات نشده است.

### وضعیت سناریوهای رفتاری

- QC-02 — Admin Authentication: **NOT RUN**.
- QC-03 — Access Control & Privacy: **NOT RUN**.
- QC-04 تا QC-13: **NOT RUN** مگر جایی که بعداً شواهد مالک ثبت شود.
- CI، Release identity و Health جایگزین Behavioral QC نیستند.

### گام بعدی کنترل‌شده

ابتدا QC-02 را با حساب تست مدیر مجاز روی Staging اجرا کنید:
1. صفحه ورود مدیریت را باز کنید و با حساب تست وارد شوید.
2. صفحه محافظت‌شده را Refresh کنید و ماندگاری Session را بررسی کنید.
3. Logout کنید و مسیر محافظت‌شده را دوباره باز کنید؛ باید دسترسی رد شود.

فقط نتیجه هر مرحله را گزارش کنید. Cookie، Token، رمز عبور، شماره تلفن یا داده مشتری را ارسال نکنید. اگر حساب تست مجاز در دسترس نیست، QC-02 را **BLOCKED** ثبت کنید و از حساب واقعی مشتری/کارمند بدون مجوز استفاده نکنید.

پس از QC-02، QC-03 را با بررسی read-only صفحات عمومی و پاسخ endpointهای Admin بدون Session معتبر انجام دهید. هیچ داده‌ای را تغییر ندهید.

ممنوعیت‌ها پابرجاست: هیچ SMS واقعی، پرداخت واقعی، عملیات مالی، SQL تغییردهنده، تغییر Cron/env/DB، Migration یا اقدام روی Production. Production همچنان **FROZEN / NO TOUCH** است.


### نتیجه مالک — QC-02 Admin Authentication (2026-12-01)

مالک پس از اجرای تست‌های ورود مدیر، Refresh صفحه محافظت‌شده، Logout و تلاش مجدد برای دسترسی به مسیر محافظت‌شده گزارش کرد: «همه چیز درست و عالی و رفتارها همونجوری که باید هست».

- QC-02 — Admin Authentication & Session: **PASS (owner-confirmed)**.
- جزئیات حساس ورود، حساب، Cookie و Token در گزارش ثبت نشده‌اند.
- QC-03 — Access Control & Privacy: **NOT RUN** و همچنان مرحله بعدی است.
- QC-04 تا QC-13: **NOT RUN** مگر پس از ثبت شواهد مستقل.



## 2026-12-01 — Owner-reported customer order flow observations (follow-up)

These are owner-reported Staging observations. They are recorded as partial/failed behavioral evidence, not as a full pass of the related QC scenarios.

### Observed results

- The owner created an order and generated its invoice.
- The owner initiated sending the order invoice by SMS and sending the payment link by SMS; the payment gateway page opened. This records that the owner observed these actions working. It does not establish successful payment, provider delivery, or a verified payment callback.
- In the Admin panel, the newly created order's items/details/reports were initially absent. After a manual page refresh, they appeared. Treat this as a confirmed UI/data-refresh defect for investigation; persistence appears to have succeeded, but the root cause is unknown.
- The customer-facing main website/order flow did not behave correctly.
- On attempting online payment, the application displayed: `The given data was invalid.`. No successful payment was reported.

### QC status adjustment

- QC-03 Access Control & Privacy: remains NOT RUN. The report does not establish unauthenticated Admin rejection or public-data privacy checks.
- QC-04 Storefront & Cart: FAIL (owner-reported). Customer-facing storefront/order flow did not complete as expected. Exact failing request, page, and reproduction path still need to be isolated.
- QC-06 Orders & Invoice: FAIL (owner-reported, partial). The new order's details were not visible in the Admin UI until manual refresh. After refresh, they appeared. Investigate client-side cache/state invalidation, list/detail refresh behavior, and API response timing before choosing a fix.
- QC-08 Payment Link: PARTIAL evidence only. The link was sent and gateway page opened, but this alone does not prove payment-link correctness or successful payment.
- QC-09 Zibal/online payment: FAIL (owner-reported validation response). The attempt returned `The given data was invalid.`; no successful payment/callback/verification is confirmed. Do not retry with real funds or change merchant settings during QC.

### Follow-up TODOs (Staging only)

1. Reproduce the customer-facing storefront and order journey from a clean browser session; record the exact page/step, sanitized request/response, and whether the issue occurs before order creation or at checkout.
2. Trace the `The given data was invalid.` response to its originating validation layer and field errors (frontend payload, API FormRequest/validator, payment initiation contract, or gateway adapter). Record sanitized field names only; never log tokens, phone numbers, or customer data.
3. Verify that the frontend checkout payload matches the backend's current request contract and that validation errors are mapped to useful customer-facing messages.
4. Investigate why a newly created order's items/reports were absent until Admin page refresh; check query invalidation/refetch, optimistic state, route navigation state, and API cache behavior. Confirm whether the order list, detail, and reports share the same stale state.
5. Re-run the affected flows after a fix using synthetic Staging data; verify first-load visibility without manual refresh, then verify refresh persistence.
6. Verify payment initiation and callback/verification only with a confirmed sandbox merchant or mocks. Do not perform a real charge.
7. Confirm SMS driver/mode and treat the owner-reported SMS sends as already performed; no additional real SMS tests without explicit separate authorization.

### Safety and release gate

No root cause or code fix is asserted by this report. Do not change Production, Staging environment variables, Cron, scheduler, database records, or merchant configuration as part of this follow-up. No real payment is authorized. Production remains FROZEN / NO TOUCH.


### GitHub follow-up issues created

Both owner-reported failures were classified as **QC Bug Report** and entered for later reproduction/root-cause work:
- #109 — [Customer storefront checkout returns validation error](https://github.com/telar-lab/otragh/issues/109)
- #110 — [Newly created order details appear in Admin only after refresh](https://github.com/telar-lab/otragh/issues/110)

These issues do not assert a root cause or authorize code/deployment changes. Reproduce on Staging with synthetic data before implementation.


## 2026-12-01 — Owner-reported auth deep-link behavior

### Observed Staging behavior

- After logout, opening `/admin/pos` displayed the Admin login page. After successful login, the app navigated to the Admin home/dashboard rather than restoring `/admin/pos`.
- After logout, opening `/orders` displayed the public homepage. The intended contract for this path has not yet been established from the route map; it may be a protected customer order-history route, public order-tracking route, or undefined route.
- No unauthorized data exposure was reported. These observations do not establish an authorization bypass.

### QC-03 status

- Admin UI route guard: **PARTIAL PASS (owner-observed)** — a guest was redirected to Admin login when opening `/admin/pos`.
- Intended destination restoration: **FAIL (owner-observed UX behavior)** — successful login did not return to `/admin/pos`.
- Customer `/orders` route classification: **BLOCKED / NEEDS CODE AUDIT** — actual route intent and route definition have not yet been verified.
- Backend/API access control and public-data privacy checks: **NOT RUN**. Therefore QC-03 overall is **INCOMPLETE**, not PASS.

### Recommended UX contract

For a valid protected deep link, redirect guests to the appropriate login page, preserve only a validated same-origin relative destination (including safe query parameters), then re-check role and resource ownership after login before returning to that destination. Invalid or unauthorized destinations must show a clear safe fallback. Unknown routes should render a real not-found state rather than silently showing the homepage. Never place tokens, OTPs, cookies, PII, or sensitive identifiers in a return URL. Client route guards are UX only; backend authorization remains mandatory.

The exact intended behavior for `/orders` must be decided after auditing current route definitions and product intent. If it is customer order history, it should require customer authentication and return there after login; if public order tracking, it needs an explicitly safe public lookup contract.

### Follow-up issue

- #111 — [Preserve intended protected destination after login](https://github.com/telar-lab/otragh/issues/111) — classified as **UI Feature / Change Request**. It includes route classification, safe return-path validation, role/ownership re-checks, and test-first acceptance criteria.

No code, route configuration, authentication policy, backend, database, environment, Cron, deployment, SMS, or payment changes were made. Production remains FROZEN / NO TOUCH.


### Code-level root-cause confirmation — exact Staging source SHA

Read-only review was performed against the exact deployed source commit `879680b7b3038b572d2ea131486b32ca5673ade6` (package `bd15bf2cc25448656458b057112fd8da852d8b36`):

- `src/router.ts` recognizes `/orders` as a customer account orders route.
- `src/App.tsx` redirects a guest from `/orders` to login only when a valid `invoice` query parameter exists. Bare `/orders` stays in the public view.
- `src/components/PublicView.tsx` renders the account modal only when both `showMyAccountModal` and `currentUser` are truthy. This explains why a guest at bare `/orders` sees the public homepage.
- `src/App.tsx` unconditionally navigates to `/admin` after Admin login success, discarding the original requested Admin tab/path. This explains the `/admin/pos` → login → `/admin` behavior.
- `backend/routes/api.php` groups customer order endpoints under `auth:sanctum` + `role:customer`, and Admin APIs under `auth:sanctum` + `role:admin`. This is source-level evidence only; live unauthenticated API response codes/data were not independently observed in this QC step.

Issue #111 has been reclassified as **QC Bug Report** and updated with these exact code findings and regression-test acceptance criteria. No code change or test execution has occurred yet.

### Revised next step

Start Issue #111 on a short-lived branch from refreshed `develop`: write failing tests for Admin deep-link restoration, guest `/orders` customer-login flow, invalid return paths/open-redirect rejection, wrong-role access, and unknown routes. Only then implement. Keep QC-03 overall INCOMPLETE until live API authorization and public-data privacy checks are independently verified.

## وضعیت فعلی Release و QC — 2026-12-02

این بخش بر Snapshotهای تاریخی همین Runbook مقدم است:

- Develop پس از PRهای #129 و #134 تا #137 در SHA برابر `0dc325f4667f216baafd54f49d9c7e502149ab84` قرار دارد.
- Package فعلی شاخه `deploy/staging` برابر `f5229d19c58882a444b51ea32b587bbda7f8af09` است و Manifest آن Source برابر `39b326690feca1e9cc8b03f81d476cf6f2890d34` و Build Run برابر `46676382191` را نشان می‌دهد.
- Develop نسبت به Source بسته فعلی 59 commit جلوتر است. Runtime verification مورخ 2026-12-01 مربوط به Package قدیمی‌تر با Source برابر `879680b7b3038b572d2ea131486b32ca5673ade6` بود و PASS آن به Package فعلی منتقل نمی‌شود.
- PR #129 در Develop ادغام شده و پرچم‌های پرداخت فقط در Backend Staging build فعال‌اند؛ هیچ workflow dispatch یا انتشار جدیدی انجام نشده است.
- پیش از QC رفتاری روی Release جدید، باید Package SHA دقیق، دو Query فقط‌خواندنی Preflight، تأیید مالک برای همان SHA، و سپس Runtime identity، `/up` و `/api/v1/meta` دوباره بررسی شوند.
- Issue #109 پس از ادغام اصلاح checkout همچنان منتظر تأیید رفتاری روی Staging است؛ Issue #110 بسته شده؛ اصلاح مسیرهای عمیق از PR #112 و سیاست سلسله‌مراتبی از PR #118 در Develop ادغام شده‌اند، اما QC رفتاری Staging آن‌ها هنوز باید ثبت شود.
- قرارداد هدف Snappfood طبق تصمیم مالک در 2026-12-02 شامل نشانگر منبع، روش `online` و Provider `Snappfood` و وضعیت Paid در زمان ثبت سفارش است؛ اما Package فعلی Staging هنوز رفتار قدیمی `card_to_card` دارد. اصلاح کد در Branch `fix/snappfood-online-provider-payment` و Issue #31 باز است؛ QC این رفتار تا انتشار و تأیید SHA جدید **NOT RUN** می‌ماند. واریز دوره‌ای پلتفرم، رویداد تسویه جداگانه برای هر فاکتور نیست.
- هیچ SMS واقعی یا پرداخت واقعی بدون مجوز جداگانه انجام نشود. Production همچنان FROZEN / NO TOUCH است.


---

## وضعیت اجرایی و Gate جدید QC — 2026-12-03

این بخش بر Snapshotهای قدیمی‌تر Runbook مقدم است. گزارش جامع: [DEVELOPMENT_STATUS_2026-12-03_FA.md](DEVELOPMENT_STATUS_2026-12-03_FA.md).

- PR #139 برای اصلاح Snappfood هنوز باز و Merge نشده است؛ آخرین SHA کد اصلاحی ثبت‌شده `f2c48bb3d70a1c9cba5310d12606e0f44c4d84f8` است.
- اجرای CI روی SHA قبلی `813394d...` در PHPStan به علت شرط منطقی زائد شکست خورد؛ شرط در SHA جاری حذف شده است. اجرای کامل روی SHA نهایی باید PASS شود و دو گیت MySQL/InnoDB نیز باید واقعاً اجرا شوند.
- اجرای کامل بعدی روی SHA `aaded9aa...` (Run #47030135798) از Type-check، 110 تست فرانت‌اند، Build، Pint و PHPStan عبور کرد؛ 345 تست Backend موفق و یک fixture قدیمی `InvoiceSmsTest` که Snappfood را `card_to_card` می‌ساخت شکست خورد. Fixture در Commit `f778e28...` به `online` اصلاح شده است؛ اجرای کامل مجدد روی HEAD نهایی و اجرای دو گیت MySQL/InnoDB الزامی است.
- اجرای نهایی روی SHA `52c4bd621755d61de7c637cfc59cf441d4430b8b` با Run #47030871993 کاملاً PASS شد: 110 تست Frontend، 346 تست Backend / 2122 assertion، Pint/PHPStan، Type-check/Build و هر دو گیت MySQL/InnoDB موفق. این فقط CI است؛ QC-05 مربوط به Snappfood همچنان تا Merge، Package دقیق، Preflight، تأیید مالک، انتشار مجاز و Runtime identity verification اجرا نمی‌شود.
- Package فعلی Staging همچنان Source برابر `39b326690feca1e9cc8b03f81d476cf6f2890d34` را دارد و اصلاح Snappfood را شامل نمی‌شود.
- سناریوی QC-05 برای Snappfood تا Merge PR #139، ساخت Package از SHA ادغام‌شده، Preflight، تأیید مالک، انتشار مجاز و بررسی Runtime identity باید **BLOCKED / NOT RUN** باقی بماند.
- هیچ QC با پرداخت واقعی، backfill تاریخی، تغییر دستی Payment ledger یا تأیید دستی فاکتورهای Snappfood انجام نشود.
- مسیر عمومی Card-to-Card همچنان `pending_review` است؛ Zibal فقط Sandbox/Mock و SMS فقط تست تراکنشی با مجوز و شماره تست تحت کنترل مالک.
- Production / `otragh3.ir` همچنان **FROZEN / NO TOUCH** است.

### شواهد لازم برای بستن QC-05

1. ثبت Source SHA در `release.json` و تطبیق با SHA ادغام‌شده PR #139.
2. ثبت دقیقاً یک Payment برای سفارش جدید Snappfood با مبلغ صحیح، Provider=`Snappfood`، وضعیت Paid و زمان پرداخت سمت سرور.
3. بررسی اینکه نشانگر منبع بعد از ایجاد سفارش قابل تغییر نیست.
4. بررسی عدم ایجاد Payment تکراری در replay همان درخواست.
5. Regression مستقل برای Cash، Card Reader، Zibal Verify و Public Card-to-Card `pending_review`.
6. تأیید اینکه سفارش‌های تاریخی Snappfood `card_to_card` بدون تغییر مانده‌اند.


## وضعیت جاری پس از ادغام اصلاح Snappfood — 2026-12-03

- PR #139 در Develop ادغام شد؛ Merge commit: 63b332c7951352935e8dabce42a968812a022fc0.
- CI روی PR head 3d27313447e66a4c6341d957efbd9f763d5c7f38 در Run #47031543591 موفق بود: 110 تست Frontend، 346 تست Backend با 2,122 assertion، Pint روی 387 فایل، PHPStan، Type-check، Build و دو گیت MySQL/InnoDB (Idempotency: 4 تست/22 assertion؛ Payment reservation concurrency: 1 تست/9 assertion).
- بسته ثبت‌شده Staging هنوز Source SHA برابر 39b326690feca1e9cc8b03f81d476cf6f2890d34 دارد و اصلاح Snappfood را شامل نمی‌شود.
- develop و deploy/staging در GitHub Diverged هستند؛ مقایسه در Snapshot برابر 705 جلو و 114 عقب است. هرگونه ساخت/انتشار باید از Workflow رسمی و با Manifest دقیق انجام شود؛ push مستقیم به deploy/staging ممنوع است.
- QC سناریوی Snappfood تا زمانی که Runtime SHA دقیق حاوی Merge commit شناسایی نشود، **BLOCKED** است.
- هیچ Staging deployment جدید، Migration عملیاتی، پرداخت واقعی یا SMS واقعی در این به‌روزرسانی انجام نشده است.

در QC نسخه‌ای که بعداً مجازانه منتشر می‌شود، Snappfood باید با online / provider Snappfood / Paid-at-order-time بررسی شود؛ Cash، Card Reader، Zibal Sandbox و Public Card-to-Card pending_review نیز باید جداگانه regression-test شوند. Production همچنان FROZEN / NO TOUCH است.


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


---

## مرزبندی Browser E2E محلی و Staging — 2026-12-30

### Local PR CI
- Workflow: `.github/workflows/local-admin-browser-e2e.yml`.
- API لاراول و SPA در همان GitHub-hosted Runner اجرا می‌شوند؛ دیتابیس MySQL برای هر Job تازه و موقت است.
- حساب Admin و مشتریان مصنوعی، و درایورهای Fake پرداخت و پیامک استفاده می‌شوند.
- این مسیر باید در PR اجرا شود و به هیچ Secret مربوط به Staging/Production دسترسی ندارد.
- Screenshot شکست فقط در همین محیط محلی و با دادهٔ مصنوعی مجاز است؛ HAR خام، Cookie، Session/XSRF Token، OTP، Authorization Header، PII و Trace ممنوع‌اند.

### Protected Staging E2E
- Workflowهای credentialed Staging فقط روی Revision معتبر `develop` و با Secretهای protected اجرا می‌شوند.
- در PR event فقط Syntax/Contract validation انجام می‌شود؛ اجرای Browser با Secret روی کد پیشنهادی PR ممنوع است.
- نتیجه Local CI را به‌عنوان Runtime PASS استیجینگ ثبت نکنید. پس از انتشار Package دقیق، فقط سناریوهای مشخص‌شده را روی همان SHA اجرا و نتیجه را جدا ثبت کنید.

### وضعیت Issue #192
Local Admin SPA Browser E2E foundation در PR #430 در حال اعتبارسنجی است. حتی پس از PASS این PR، پوشش Browser برای Invoice/Customer/Catalog، Customer OTP/Account، guest-cart merge، exactly-once checkout، Payment Link mock/sandbox، SMS mock و Release identity باید در trancheهای مستقل تکمیل شود. تا پایان این موارد، #192 و Release QC #33 بسته نمی‌شوند.

---

## به‌روزرسانی Issue #192 — تفکیک OTP محلی از Staging Auth (2026-12-30)

- Customer OTP Browser E2E در Local CI و با MySQL موقت، Fake SMS و Debug API محدود به `APP_ENV=testing` اجرا می‌شود. Post-merge Local run #52794380125 در Chromium و Firefox موفق است.
- Protected Staging Auth profile با `E2E_SCENARIO_PROFILE=auth-session` فقط Admin login/session/recovery/logout را اجرا می‌کند. Post-merge Staging run #52794380150 در Chromium و Firefox موفق است؛ این سناریو Customer OTP یا Debug API محلی را فراخوانی نمی‌کند.
- رگرسیون پس از PR #451 در run #52793126617 با PR #452 اصلاح شد. در صورت تکرار خطای `Customer OTP E2E debug token is not configured` در Staging، بررسی کنید که Customer OTP helper فقط در پروفایل `full` فراخوانی شود؛ هرگز Debug Token محلی را به Staging اضافه نکنید.
- این PASS محدود، Full Product Staging QC نیست و به معنی package deploy، Checkout، payment callback، SMS provider یا Production acceptance نیست. Full Release QC همچنان از Release Gate #33 و package/source SHA دقیق پیروی می‌کند. Production FROZEN / NO TOUCH.
