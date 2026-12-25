# اجرای CI و تست‌ها فقط با GitHub Actions

**وضعیت:** GitHub-hosted-only — 2026-12-25  
**دامنه:** مخزن Otragh  
**سیاست مرکزی:** POL-19 v1.1.0 در Engineering System

## تصمیم قطعی

تمام توسعه، lint، type-check، build، تست‌های frontend/backend، تست‌های MySQL/InnoDB، audit، تست مرورگر، بسته‌بندی و اتوماسیون انتشار باید در GitHub Actions و روی GitHub-hosted standard runners اجرا شوند.

هیچ کار یا وابستگی اجرایی به Mac، MSI، UTM، WSL، self-hosted runner، دیتابیس محلی یا CI provider دیگر مجاز نیست. اجرای محلی صرفاً convenience است و جایگزین CI دقیق SHA نمی‌شود.

## وضعیت شاخه‌ها در زمان این ثبت

- `main`: Workflowهای فعال quality/release از GitHub-hosted `ubuntu-latest` استفاده می‌کنند. Workflow آزمایشی self-hosted حذف می‌شود. پوشش MySQL/InnoDB توسعه‌ایِ موجود در develop هنوز نباید به main نسبت داده شود.
- `develop`: PR #303 Backend Quality را به `ubuntu-24.04` منتقل می‌کند و MySQL 8.4 را با GitHub Actions service container provision می‌کند. Staging package/publish نیز به hosted runner منتقل شده و دستی باقی می‌ماند.
- PR #301: تغییرات امنیتی برای جداکردن PRهای untrusted از تست‌های واقعی Staging و محافظت از secretها؛ این تغییر مستقل از runner migration است و باید جداگانه exact-head بررسی شود.

## MySQL در GitHub Actions

- از GitHub Actions service container برای MySQL 8.4 استفاده می‌شود.
- image از Public ECR و با digest ثابت pin می‌شود.
- دیتابیس برای هر job ephemeral است و پس از job از بین می‌رود.
- تست‌های Idempotency، Payment Reservation Concurrency و Admin DB Session باید حفظ شوند.
- SQLite جایگزین تست‌های MySQL/InnoDB نیست.
- هیچ MySQL نصب‌شده روی Mac/MSI/VM یا credential file محلی لازم نیست.

## Workflowهای انتشار و Staging

- Staging packaging/publish فقط با `workflow_dispatch` از ref مورد تأیید انجام می‌شود.
- قبل از انتشار، Workflow باید موفقیت Quality روی exact source SHA را بررسی کند.
- این سند مجوز اجرای Staging dispatch یا Production promotion نیست.
- Production promotion یک عملیات جداگانهٔ R3 است و approval دقیق target/version/SHA و recovery plan لازم دارد.
- Real-origin Staging E2E فقط از Workflow دستی و با secrets حداقلی اجرا می‌شود؛ fork PRها هرگز به secret دسترسی نمی‌گیرند.

## Regression guard

`scripts/test-github-hosted-runner-policy.sh` تمام فایل‌های workflow را بررسی می‌کند. هر job باید صریحاً runner استاندارد GitHub-hosted داشته باشد. `runner-policy.yml` این guard را روی PRهای تغییر Workflow اجرا می‌کند.

## شواهد لازم

برای هر تغییر، exact SHA، Workflow run/job، runner label، نتایج تست، artifact/log و محدودیت‌های باقی‌مانده ثبت می‌شود. Run روی SHA قدیمی یا smoke ساده جایگزین Full Quality نیست.

## سوابق قدیمی

اسناد `SELF_HOSTED_CI_RUNNER_FA.md` و `PRIVATE_CI_MYSQL_SETUP_FA.md` صرفاً سوابق بازنشسته‌اند. بررسی پایداری UTM/QEMU، نصب سرویس، runner registration و اجرای local MySQL معیار تکمیل هیچ Issue یا پروژه‌ای نیست.


## Adoption result refresh — 2026-12-25

- PR #304 merged to `main` as `23722db6ae45f720868208d4a2b5fca3f537f1e8`. Main no longer contains the self-hosted runner smoke workflow or GitLab Pages pipeline. The hosted-only regression guard is active; exact runner-policy run #51782495052 passed.
- PR #303 exact head `97d26675ce026f0ec12a8f12a7c22d34cb2903ef`: Backend Quality #51782468144 and runner-policy #51782468152 both passed. The full MySQL/InnoDB suite now runs entirely on a GitHub-hosted runner with ephemeral MySQL 8.4 service container. PR remains open pending independent review; no Staging dispatch was performed.
- Composer audit found zero advisories. Three moderate npm advisories observed during `npm ci` are tracked in [Issue #305](https://github.com/telar-lab/otragh/issues/305); the existing High-severity production audit gate passed.
- Issues #277 and #295 are closed as completed; #286 and #292 are closed as superseded/retired. No Mac/MSI/UTM/WSL task remains a project acceptance criterion.


## Final migration evidence refresh — 2026-12-25

- Otragh PR #303 exact head `f53a2d66e69ee1e1fbe5dc307194fbef8f0b0aa2`: Backend Quality #51785659348 and runner-policy #51785659362 both SUCCESS on GitHub-hosted Ubuntu 24.04.
- 397 PHPUnit tests / 2,392 assertions passed; Composer audit reported zero advisories; MySQL/InnoDB gates passed (idempotency 4/22 assertions, payment concurrency 1/9, Admin session 2/14); frontend type-check, tests, production build and production High-severity audit gate passed.
- PR #308 merged to develop as `35ab7f1399a54238343fcaa237719eec372d9337`; Express 4.22.3, qs 6.16.3, semver 6.3.2 and path-to-regexp 0.1.13 are lockfile-only updates; npm audit now reports zero vulnerabilities.
- Legacy queued self-hosted runs #51784944377 and #51784174925 were canceled by GitHub-hosted run #51785283811; both are completed/cancelled. The temporary cleanup workflow was removed after the one-time cleanup.
- PR #303 remains open for independent review before integration to develop. No Staging dispatch or Production action occurred.
