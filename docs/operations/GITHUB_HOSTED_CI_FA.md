# اجرای CI و تست‌ها فقط با GitHub Actions

**وضعیت:** سیاست GitHub-hosted-only — 2026-12-25  
**دامنه:** تمام Workflowهای مخزن Otragh، مستقل از شاخه و Visibility  
**مرجع:** POL-19 v1.1.0 در Engineering System

## تصمیم قطعی

تمام توسعه، lint، type-check، build، تست‌های frontend/backend، تست‌های MySQL/InnoDB، audit، تست مرورگر، بسته‌بندی و اتوماسیون انتشار باید در GitHub Actions و روی GitHub-hosted standard runners اجرا شوند.

هیچ کار یا وابستگی اجرایی به Mac، MSI، UTM، WSL، self-hosted runner، دیتابیس محلی یا CI provider دیگر مجاز نیست. اجرای محلی صرفاً convenience است و هیچ‌گاه جایگزین CI دقیق SHA نمی‌شود.

## گردش‌کارهای اصلی

| Workflow | هدف | Runner | Trigger |
|---|---|---|---|
| `backend-quality.yml` | کیفیت frontend/backend، migration، تست‌ها، MySQL/InnoDB و audit | `ubuntu-24.04` | PR و push روی `develop` با path filters (شامل `docs/operations/**`) |
| `backend-cpanel.yml` | ساخت بسته و انتشار شاخه `deploy/staging` پس از تأیید exact-SHA quality | `ubuntu-24.04` | فقط `workflow_dispatch` از develop |
| `frontend-cpanel.yml` | ساخت و انتشار بسته frontend | GitHub-hosted | فقط `workflow_dispatch` از `main` |
| `promote-production.yml` | ترفیع نسخهٔ مشخص staging به production | GitHub-hosted | فقط `workflow_dispatch` از `develop` و نیازمند مجوز جداگانه |
| `staging-*-e2e.yml` | تست واقعی Staging | GitHub-hosted | validation خودکار بدون secret؛ آزمون real-origin فقط dispatch دستی از `develop` |
| `runner-policy.yml` | جلوگیری از بازگشت self-hosted/custom runner | `ubuntu-24.04` | PR/push تغییر Workflow و dispatch دستی |

## MySQL در CI

- تست‌های MySQL 8.4 از GitHub Actions service container استفاده می‌کنند.
- Image با digest ثابت از Public ECR دریافت می‌شود.
- دیتابیس برای هر job ephemeral است و بعد از پایان job حذف می‌شود.
- پورت فقط به محیط job نگاشت می‌شود؛ هیچ MySQL روی Mac/MSI یا شبکهٔ بیرونی لازم نیست.
- تست‌های Idempotency، Payment Reservation Concurrency و Admin DB Session باید بدون حذف یا جایگزینی با SQLite اجرا شوند.
- SQLite فقط برای تست‌هایی است که در قرارداد تست به‌عنوان SQLite-compatible تعریف شده‌اند.

## امنیت و مرزهای انتشار

- Workflowهای PR فقط GitHub-hosted runner و `contents: read` دارند.
- هیچ Secret در اختیار fork PR یا کد تأییدنشده قرار نمی‌گیرد.
- آزمون واقعی Staging فقط با dispatch دستی، روی ref/target مشخص و secretهای حداقلی انجام می‌شود.
- انتشار Staging از طریق `backend-cpanel.yml` همچنان دستی و پس از موفقیت quality gate دقیق همان SHA است.
- Promotion به Production عملیات جداگانهٔ R3 است و نیازمند approval دقیق برای نسخه، هدف، زمان و rollback است.
- سبز بودن CI مجوز deploy یا migration نیست.

## Regression guard

`scripts/test-github-hosted-runner-policy.sh` تمام فایل‌های workflow را بررسی می‌کند. هر job باید صریحاً از runner استاندارد GitHub-hosted استفاده کند؛ `self-hosted`، label سفارشی یا runner ماشین شخصی باعث شکست می‌شود. `runner-policy.yml` این guard را روی PRهای تغییر Workflow اجرا می‌کند.

## شواهد لازم برای بستن کار

برای هر تغییر، این موارد ثبت می‌شود:
1. exact commit SHA؛
2. Workflow run و job؛
3. runner label تأییدشده؛
4. تست‌های اجراشده و PASS/FAIL/BLOCKED؛
5. artifact/log/screenshot لازم؛
6. محدودیت‌های باقی‌مانده و دلیل آن‌ها.

هیچ run روی SHA قدیمی، smoke ساده یا اجرای محلی به‌جای quality gate کامل پذیرفته نیست.

## سوابق زیرساخت قدیمی

اسناد قدیمی self-hosted runner و MySQL روی VM فقط سابقهٔ تاریخی‌اند و دیگر دستورالعمل اجرایی نیستند. Runner ماشین شخصی، VM، Docker daemon محلی، credential file محلی یا مشاهدهٔ پایداری UTM شرط ادامهٔ توسعه یا بستن Issue نیست. تمام نیازهای تستی باید در GitHub Actions بازتولید شوند.

## Legacy queued run cleanup — completed 2026-12-25

Two obsolete self-hosted Backend Quality runs queued on `develop` before the hosted-only migration were canceled by GitHub-hosted run #51785283811 (job #160093920404): #51784944377 and #51784174925. Both now show `completed / cancelled`. The temporary cancellation workflow was removed after cleanup; no permanent write-enabled cleanup job remains. No workstation, VM, runner host or local database action was performed.

## Integration and Staging publish — 2026-12-25

- PR #303 (GitHub-hosted execution) squash-merged into `develop` as `bd4c20ff5e699b8cf7f6b7d08ce6dd5e39d99f21`; post-merge Backend quality run [#51806087910](https://github.com/telar-lab/otragh/actions/runs/51806087910) and runner-policy run [#51806087918](https://github.com/telar-lab/otragh/actions/runs/51806087918) passed on hosted `ubuntu-24.04` in about 2 minutes.
- PR #301 (trusted-ref workflow boundaries) merged as `5c844ca198f83b98c1f8bfd47b9df63799272d27` after exact-head quality run [#51806348670](https://github.com/telar-lab/otragh/actions/runs/51806348670).
- PR #300 (admin order customer identity snapshot) merged as `06adfdb170ab49a8bc1926ae847f119f6f8954d6` after exact-head quality run [#51807311850](https://github.com/telar-lab/otragh/actions/runs/51807311850); post-merge quality run [#51807795306](https://github.com/telar-lab/otragh/actions/runs/51807795306) passed.
- Manual `backend-cpanel.yml` dispatch run [#51808126236](https://github.com/telar-lab/otragh/actions/runs/51808126236) published Staging from `develop` `06adfdb170ab49a8bc1926ae847f119f6f8954d6` on hosted `ubuntu-24.04` (1m19s). `deploy/staging` is `eb45ee8e8dbeff3a2f894c157445056b755aa25a`; `release-manifest.json` records the same source SHA and build run. `deploy/production` stays `bcf21678f2268abaea0b6fdab5a3d7e8663bc81a`.
- `docs/operations/**` is now part of the Backend quality path filters so operational runbook changes receive an exact-SHA quality run.
- Self-hosted runners id 21 and 22 remain registered for parallel runner development, but no Otragh workflow schedules them and no queued self-hosted runs remain.
- Artifact publication is verified. Live Staging runtime and the Issue #33 QC matrix remain unverified; no Production, secret, DB, SMS or payment action was performed.
