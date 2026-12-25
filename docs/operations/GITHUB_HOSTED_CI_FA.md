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
| `backend-quality.yml` | کیفیت frontend/backend، migration، تست‌ها، MySQL/InnoDB و audit | `ubuntu-24.04` | PR به develop با path filters و push به شاخه‌های کاری |
| `backend-cpanel.yml` | ساخت بسته و انتشار شاخه `deploy/staging` پس از تأیید exact-SHA quality | `ubuntu-24.04` | فقط `workflow_dispatch` از develop |
| `frontend-cpanel.yml` | ساخت و انتشار بسته frontend | GitHub-hosted | triggerهای تعریف‌شده در فایل Workflow |
| `promote-production.yml` | ترفیع نسخهٔ مشخص staging به production | GitHub-hosted | فقط `workflow_dispatch` و نیازمند مجوز جداگانه |
| `staging-*-e2e.yml` | تست واقعی Staging | GitHub-hosted | validation خودکار بدون secret؛ آزمون real-origin فقط dispatch دستی |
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


## Legacy queued run cleanup — 2026-12-25

Two pushes to the pre-migration `develop` branch queued old self-hosted Backend Quality runs before the hosted-only migration PR was ready: #51784944377 and #51784174925. The migration branch adds `.github/workflows/cancel-obsolete-self-hosted-runs.yml`, a one-time GitHub-hosted workflow that cancels only those exact run IDs after the hosted-only migration is merged. It does not cancel any new GitHub-hosted quality run, and it performs no host/VM operation.
