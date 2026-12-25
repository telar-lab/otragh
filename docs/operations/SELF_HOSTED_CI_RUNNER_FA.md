# سابقهٔ تاریخی Self-hosted Runner — بازنشسته

**وضعیت:** RETIRED — 2026-12-25  
**مرجع اجرایی جایگزین:** [GitHub-hosted CI](./GITHUB_HOSTED_CI_FA.md)  
**سیاست مرکزی:** POL-19 v1.1.0 در Engineering System  
**تصمیم:** تمام اجرای مهندسی Otragh فقط با GitHub Actions و GitHub-hosted standard runners انجام می‌شود.

این سند دیگر Runbook عملیاتی نیست. اطلاعات میزبان، VM، UTM/QEMU، سرویس systemd، حساب سیستم‌عامل، مسیرهای نصب، Runner labels، kernel/clocksource، Docker daemon، یا recovery procedure عمداً از این سند حذف شده‌اند؛ هیچ‌کدام پیش‌نیاز توسعه، تست، CI، بسته‌بندی یا انتشار نیستند.

## تصمیم بازنشستگی

- Workflow آزمایشی `.github/workflows/self-hosted-runner-smoke.yml` از مسیر اصلی حذف شد.
- Workflowهای Backend Quality و Staging packaging به GitHub-hosted runners منتقل می‌شوند؛ PR #303 این مهاجرت را برای شاخه `develop` پیاده‌سازی می‌کند.
- تست‌های MySQL/InnoDB باید با GitHub Actions service containers اجرا شوند، نه MySQL نصب‌شده روی VM.
- هیچ self-hosted runner، Mac، MSI، UTM یا WSL مجاز نیست.
- Issue #286 دربارهٔ پایداری UTM/QEMU دیگر معیار پذیرش محصول نیست و به‌عنوان کار منسوخ‌شده بسته می‌شود.
- سوابق قدیمی Smoke و VM صرفاً تاریخچه‌اند؛ آن‌ها CI، تست کامل یا تأیید انتشار محسوب نمی‌شوند.

## مرزهای باقی‌مانده

این بازنشستگی به معنی حذف یا توقف خودکار VM، runner registration یا فایل‌های خارج از مخزن نیست. هیچ عملیات محلی/میزبانی در این PR انجام نشده است. اما هیچ‌یک از آن‌ها در مسیر اجرایی پروژه استفاده نمی‌شوند یا کار باقی‌ماندهٔ توسعه را مسدود نمی‌کنند.

برای وضعیت واقعی CI، exact SHA و نتایج جاری فقط به GitHub Actions و PRهای فعال مراجعه کنید.
