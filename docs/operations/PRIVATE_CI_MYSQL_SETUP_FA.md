# سابقهٔ تاریخی MySQL محلی برای CI — بازنشسته

**وضعیت:** RETIRED — 2026-12-25  
**مرجع اجرایی جایگزین:** [GitHub-hosted CI](./GITHUB_HOSTED_CI_FA.md)

این سند دیگر دستورالعمل نصب، اتصال یا بازیابی MySQL روی ماشین شخصی/VM نیست. هرگونه اشارهٔ قدیمی به MySQL نصب‌شده روی UTM/QEMU، حساب OS runner، فایل credential محلی، Docker rootless یا محدودیت Docker Hub فقط سابقهٔ تاریخی است و نباید مبنای اجرای Workflow باشد.

## تصمیم جایگزین

- تمام تست‌های MySQL 8.4 و InnoDB در GitHub Actions روی GitHub-hosted runner اجرا می‌شوند.
- دیتابیس به‌صورت ephemeral service container و با image digest ثابت provision می‌شود.
- داده و credential تست فقط برای همان job هستند؛ هیچ credential یا دیتابیس محلی/پایدار لازم نیست.
- تست‌های MySQL-specific حذف یا به SQLite تبدیل نمی‌شوند.
- هم‌زمانی تست‌ها در یک job کنترل می‌شود؛ هر run محیط دیتابیس مستقل دارد.
- Staging real-origin تست‌ها فقط از Workflow دستی و با secretهای محدود اجرا می‌شوند.

## نکتهٔ امنیتی

هیچ رمز عبور یا فایل secret از محیط قدیمی در این سند نگهداری نمی‌شود. این تغییر سند، credential خارج از GitHub را حذف یا revoke نمی‌کند؛ هیچ عملیات روی Mac/MSI/VM انجام نشده است. با این حال، آن credentialها دیگر نباید در هیچ Workflow یا فرآیند توسعه مصرف شوند. هرگونه پاک‌سازی بیرونی فقط در صورت نیاز و با عملیات جداگانهٔ دارای مجوز انجام می‌شود.

## سوابق

اعتبارسنجی اتصال/DDL محلی در دسامبر ۲۰۲۶ صرفاً آزمایش محیط pilot بود؛ نه اجرای کامل تست‌ها و نه شواهد CI محصول. مرجع معتبر از این پس exact-head GitHub Actions است.
