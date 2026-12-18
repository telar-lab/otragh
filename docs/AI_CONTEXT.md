## ۵. آخرین وضعیت وظیفه (Current Context / Active Task)

- **آخرین تغییرات اعمال‌شده:** رفع برش خوردن و سه‌نقطه در تاریخ پیوستن مشتری روی نمایشگرهای موبایل، اصلاح نحوه نمایش و جهت تاریخ تولد مشتری با تبدیل به فرمت تقویمی نام ماه‌های فارسی، اصلاح بارگذاری اقلام در مودال ویرایش فاکتور، پیاده‌سازی فرمت زمان رسمی ایران و فارسی‌سازی گزارش انتهای روز صندوق‌دار. (تکمیل شده - نسخه ۳.۳.۱)
- **وضعیت فعلی:** کلیه اسناد پروژه (CHANGELOG, WIKI, PRD, ROADMAP, AI_CONTEXT, ADR-010) به‌روزرسانی شده و با آخرین وضعیت پایگاه کد و نیازهای محصول کاملاً هماهنگ هستند.

## ۶. زیرساخت CI خصوصی (Private Self-hosted Runner)

- Runner خصوصی GitHub Actions با نام `telar-private-ci-otragh` در VM اوبونتو تحت UTM/QEMU ثبت شده و فقط به Repository `telar-lab/otragh` متصل است.
- نسخه Runner: `2.339.1`؛ حساب اجرا: `github-runner` بدون sudo؛ سرویس systemd فعال و enabled.
- برچسب‌ها: `self-hosted`, `Linux`, `X64`, `otragh`.
- Smoke workflow: `.github/workflows/self-hosted-runner-smoke.yml`؛ PR #284 ادغام شده؛ Run #50325234143، Attempt 2 با نتیجه SUCCESS.
- راهنمای عملیاتی، محدودیت‌های امنیتی، بازیابی و ریسک‌های VM در [SELF_HOSTED_CI_RUNNER_FA.md](operations/SELF_HOSTED_CI_RUNNER_FA.md) ثبت شده است.
- **ریسک باز:** کرنل 7.0.0-48 در بوت قبلی TSC را unstable اعلام کرد و clocksource فعلی `acpi_pm` است. اجرای موفق smoke پس از reboot اثبات پایداری بلندمدت نیست. تا تکمیل مشاهده طولانی‌تر و بررسی UTM/QEMU، این Runner فقط برای CI محدود و مورداعتماد Otragh استفاده شود؛ Production deployment یا jobهای حاوی secret به آن منتقل نشوند.
