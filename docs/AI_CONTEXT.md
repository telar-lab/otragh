# Project AI Context (راهنمای هوش مصنوعی و توسعه‌دهندگان)

این فایل به عنوان مرجع اصلی برای هوش مصنوعی (AI Code Agents) و توسعه‌دهندگان جدید طراحی شده است تا ساختار، پشته فناوری، معماری و اصول حاکم بر پروژه را به سرعت درک کنند.

---

## ۱. پشته فناوری (Tech Stack)

- **Frontend Core:** React 18+ (با Vite به عنوان ابزار ساخت)
- **Programming Language:** TypeScript (رعایت شدید انضباط تایپ‌ها)
- **Styling & UI:** Tailwind CSS (طراحی کاملاً سفارشی، بدون کتابخانه‌های سنگین کامپوننت خارجی نظیر Material UI یا Ant Design)
- **Animations:** Motion (وارد شده از کتابخانه `motion/react` برای ترانزیشن‌های روان و انیمیشن‌های باز شدن مودال‌ها)
- **Icons:** Lucide React (تمام آیکون‌ها بدون استثنا از این کتابخانه هستند)
- **Typography:** فونت‌های هماهنگ فارسی به همراه اعداد فارسی و فونت مونو اسپیس عددی برای فاکتورها.

---

## ۲. معماری برنامه و جریان داده (Architecture & State Flow)

- **ساختار پروژه:** یک اپلیکیشن Single-Page Application (SPA) بسیار غنی با دو نمای اصلی:
  - **PublicView (نمای مشتری):** منوی آنلاین سفارش‌گیری، حساب کاربری، سوابق فاکتورها، سبد خرید، کدهای تخفیف، سیستم پیش‌سفارش و پیگیری زنده سفارش.
  - **AdminDashboard (پنل مدیریت و صندوق‌داری):** پنل POS ثبت سفارش سریع، مدیریت منوی غذا، موجودی روزانه، پرونده الکترونیکی مشتریان (CRM)، پنل پیامک، گزارشات مالی، مدیریت پیش‌سفارش‌ها و گزارش انتهای روز صندوق‌دار.
- **معماری ذخیره‌سازی و جریان داده دوگانه (Dual Architecture: API + Resilient LocalStorage):**
  - ارتباط با بک‌اند از طریق لایه سرویس‌های مستقل در `/src/api/*` با پشتیبانی از CSRF، اعتبارسنجی توکن و مدیریت خطای استاندارد `ApiError`.
  - وضعیت کلی سیستم در صورت اتصال به سرور از API دریافت شده و همزمان با `localStorage` به عنوان پشتیبان آفلاین (Offline-first Fallback) همگام‌سازی می‌شود.
  - در صورت قطعی اینترنت یا در دسترس نبودن سرور، سیستم با پایداری کامل از طریق کش لوکال به فعالیت خود ادامه می‌دهد.
  - مکانیزم هیدراتاسیون هوشمند (Smart Hydration) برای سفارشات: در زمان ویرایش فاکتور یا پیش‌نمایش چاپ، اقلام سفارش به صورت چند لایه‌ای (آبجکت محلی ➔ استیت سراسری ➔ حافظه لوکال ➔ واکشی زنده از API) تجمیع و بارگذاری می‌شوند.

---

## ۳. نگاشت فایل‌های کلیدی (Core File Map)

```bash
/src
├── App.tsx                    # کامپوننت ریشه، مدیریت استیت‌های سراسری، روتینگ و سوئیچ بین نمای کاربر و ادمین
├── types.ts                   # تعاریف و اینترفیس‌های جامع TypeScript (شامل Order, Customer, MenuItem, StoreSettings)
├── index.css                  # فایل استایل اصلی حاوی تعاریف تم‌ها، متغیرهای Tailwind و استایل‌های چاپ فاکتور
├── main.tsx                   # نقطه ورود اصلی اپلیکیشن
├── utils.ts                   # ابزارهای کمکی (تبدیل تاریخ‌های شمسی به وقت ایران، محاسبات مالی، نرمال‌سازی کدها)
├── api/                       # لایه تعاملی REST API با سرور
│   ├── client.ts              # کلاینت مرکزی HTTP با پشتیبانی از توکن، CSRF و هندلینگ خطا
│   ├── adminOrders.ts         # مدیریت سفارشات ادمین، واکشی، تغییر وضعیت، ویرایش و حذف
│   ├── adminCustomers.ts      # مدیریت پایگاه مشتریان CRM ادمین
│   ├── adminOps.ts            # مدیریت منو، دسته‌بندی‌ها، موجودی روزانه و تنظیمات فروشگاه
│   ├── customer.ts            # پروفایل و آدرس‌های سمت کاربر
│   └── orders.ts              # ثبت سفارش و پیگیری سفارشات سمت کاربر
├── data/
│   └── initialData.ts         # منوی پیش‌فرض، داده‌های نمایشی مشتریان و تنظیمات اولیه
└── components/
    ├── PublicView.tsx         # سیستم سمت مشتری، سبد خرید، حساب کاربری و پیگیری زنده سفارش
    ├── AdminDashboard.tsx     # پنل صندوق‌داری POS، تعریف غذا، CRM مشتریان، ویرایش فاکتور و گزارش صندوق‌دار
    ├── AuthModal.tsx          # مودال ورود/عضویت هوشمند با پیامک OTP
    ├── ThermalInvoice.tsx     # کامپوننت تخصصی ساختار فاکتور حرارتی ۸۰ میلی‌متری
    ├── OrderStatusBadge.tsx   # بج نشان‌دهنده وضعیت رنگی سفارشات
    └── PersianBirthDatePicker.tsx # انتخابگر تقویم شمسی تاریخ تولد مشتری
```

---

## ۴. قوانین حیاتی توسعه (Rules of the Codebase)

1. **طراحی ریسپانسیو و کنترل شکستگی خطوط:** تمامی کامپوننت‌ها باید به طور کامل روی دسکتاپ، تبلت (iPad) و موبایل تست شوند. استفاده از کلاس‌های منعطف با ویژگی `whitespace-nowrap` و `truncate` همراه با عرض مناسب جهت جلوگیری از سرریز یا شکست نامتقارن متون در کارت‌ها.
2. **عدم استفاده از کتابخانه‌های موک یا ساختگی:** برای تعاملات خارجی (مانند چاپ یا کپی)، از کدهای استاندارد وب (نظیر `window.print` به همراه استایل‌های `@media print` یا کلاس `no-print`) استفاده کنید.
3. **فرمت یکپارچه تاریخ و زمان بر پایه افق رسمی ایران و ایزولاسیون BiDi:** تمامی تاریخ‌ها و ساعات باید با توابع `formatIranDateTimeParts` و `formatOrderDateTime` بر اساس منطقه زمانی `Asia/Tehran` و تقویم هجری شمسی نمایش داده شوند. همچنین تاریخ‌های تولد در مودال‌ها با `formatBirthDateDisplay` به فرمت خوانای جلالی (روز ماه سال) همراه با صفت صریح `dir="rtl"` تبدیل می‌شوند تا از باگ معکوس شدن روز و سال در موتورهای متن دوجهته جلوگیری شود.
4. **بارگذاری و هیدراتاسیون چندمرحله‌ای اقلام فاکتور:** قبل از باز کردن مودال ویرایش سفارش یا فاکتور حرارتی، از وجود لیست کامل اقلام (`items`) اطمینان حاصل کرده و در صورت نیاز از اندپوینت API یا حافظه لوکال بازخوانی کنید.
5. **استایل‌دهی یکپارچه:** از پالت رنگی گرم برند (نارنجی متمایل به قرمز برای غذاها و طعم‌ها، خاکستری تیره برای تایپوگرافی) استفاده کنید. هیچ استایل CSS مستقیم یا Inline مجاز نیست و همه باید از ابزارهای Tailwind پیاده‌سازی شوند.

---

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


## ۷. نتیجه تکمیلی اعتبارسنجی Private Runner — 2026-12-18

- Smoke run دوم روی `main` با اجرای دستی Workflow، Run [#50338471495](https://github.com/telar-lab/otragh/actions/runs/50338471495)، با نتیجه نهایی `success` تکمیل شد.
- Job به Runner ID `21` با نام `telar-private-ci-otragh` تخصیص یافت؛ Setup، Checkout و Verify runner identity/host همگی موفق بودند. Job با موفقیت خاتمه یافت.
- پیش از این تست، مشاهده کوتاه idle نشان داد CPU در نمونه‌های `top` حدود 99% idle و Listener در حالت sleep بود؛ RAM available حدود 2.8 GiB و swap بدون مصرف بود.
- سه نمونه wall clock و `/proc/uptime` در بازه‌های پنج‌ثانیه‌ای به‌صورت یکنواخت جلو رفتند؛ در این بازه کوتاه پرش یا عقب‌گرد مشاهده نشد.
- این شواهد، عملکرد پایه و یک بازه کوتاه رفتار عادی را تأیید می‌کنند؛ پایداری بلندمدت UTM/QEMU و علت ریشه‌ای رخداد قبلی هنوز اثبات نشده است. Issue [#286](https://github.com/telar-lab/otragh/issues/286) باز می‌ماند.
- مجوز Runner همچنان فقط برای CI محدود و مورداعتماد مخزن Otragh است؛ هیچ مجوزی برای secrets، deployment، production یا اتصال به مخازن دیگر ایجاد نشده است.


## ۸. وضعیت جاری CI خصوصی و MySQL — 2026-12-20

- Runner خصوصی Otragh روی VM `telar-private-ci` همچنان در وضعیت pilot محدود قرار دارد. سه smoke run و مشاهده idle ده‌دقیقه‌ای موفق بوده‌اند؛ پایداری بلندمدت UTM/QEMU هنوز اثبات نشده و Issue [#286](https://github.com/telar-lab/otragh/issues/286) باز و مانع فعال‌سازی است.
- MySQL 8.4.13 روی VM فعال است. Plugin `auth_socket` فعال است و حساب `'github-runner'@'localhost'` به‌صورت socket peer authentication استفاده می‌شود. اتصال CLI، PDO و Bootstrap واقعی Laravel با `DB_SOCKET=/var/run/mysqld/mysqld.sock` و Query فقط‌خواندنی موفق شده است؛ هویت و دیتابیس به‌ترتیب `github-runner@localhost` و `otragh_test` تأیید شده‌اند.
- سه گیت MySQL از نظر سورس بررسی شده‌اند و schema-mutating هستند: migration DDL، داده‌های تست، دو worker مستقل برای concurrency در گیت‌های idempotency/payment، و session/cache-lock دیتابیسی در گیت Admin. مجوز `ALL PRIVILEGES` فقط روی `otragh_test.*` است و هیچ مجوز global ندارد؛ این دیتابیس باید صرفاً disposable test schema بماند.
- Draft PR [#290](https://github.com/telar-lab/otragh/pull/290) در commit `3da85846c6d5c4875d4d3948aaa12d83636d6d13` از password-file/TCP به `auth_socket` تبدیل شده است: `DB_SOCKET`, `DB_USERNAME=github-runner`, password خالی، و بررسی socket identity/schema. همه quality gateها و `flock` حفظ شده‌اند. `bash -n` روی بلوک shell PASS شده؛ این فقط بررسی نحوی است.
- **هیچ Migration، PHPUnit/MySQL integration test یا private Quality Workflow اجرا نشده است.** PR #290 همچنان Draft و غیرفعال است تا Issue #286 با بازبینی CPU و clock/timer در UTM/QEMU میزبان و sign-off پایداری بسته شود. Workflow عمومی PRها همچنان روی GitHub-hosted runner باقی می‌ماند.
- حساب قدیمی `otragh_ci`@`127.0.0.1` و فایل `/etc/otragh-ci/mysql.env` هنوز نگه داشته شده‌اند؛ تا عبور مسیر جدید از تأیید کامل و تکمیل معیارهای Issue #292 حذف نشوند.
- Runbookهای عملیاتی و این AI Context در PR مستندات [#294](https://github.com/telar-lab/otragh/pull/294) به‌روزرسانی شده‌اند. دفتر Notion نیز به‌روز است.


## 9. Host UTM/QEMU and timing investigation — 2026-12-20

- Host inspection: macOS 11.7.11 (20G1443), Intel Core i7-4770HQ, UTM 4.7.5. The active QEMU command resolves to `-cpu Haswell`, 8 vCPUs (4 cores × 2 threads), `-machine q35,...,hpet=off`, and `-accel hvf`; no explicit `-rtc` or `-icount` argument was observed. A 2026-12-17 backup UTM bundle exists; queried plist values matched the active bundle.
- Guest current boot: kernel `7.0.0-48-generic`; only clocksource `acpi_pm`; all eight clockevent devices use `lapic`; no HPET ACPI table is exposed. Queried CPU flags include `arat` and `hypervisor`, but not `constant_tsc`, `nonstop_tsc`, or `tsc_deadline_timer`. Kernel again reports fast TSC/PIT/HPET-PMTIMER calibration failures, marks TSC unstable, and reports APIC calibration mismatch 104 ms vs 100 ms. NTP synchronization is active but does not establish monotonic clocksource stability.
- Source review of UTM v4.7.5 confirms HPET is intentionally disabled by default for PC-compatible machines; do not treat `hpet=off` alone as a misconfiguration or enable HPET speculatively. UTM's configuration supports CPUFlagsAdd and the x86 enum includes `invtsc`; the current effective `-cpu Haswell` command does not expose `+invtsc`. QEMU HVF support for the invariant-TSC CPUID bit was added in 2024; UTM v4.7.5 bundles QEMU 10.0.2.
- Next test candidate: verify the Mac host CPUID leaf `0x80000007` EDX bit 8 (invariant TSC) and TSC frequency. Only if host support is confirmed, test `invtsc` on an independent VM clone using UTM's supported CPU flag control. Do not edit the live VM config manually. Verify guest flags, boot logs, clocksource, monotonic progression, load/idle behavior, and repeated boots. QEMU notes that invtsc introduces a migration blocker; account for this in snapshot/migration policy.
- No VM or guest configuration has been changed. No fix is claimed. Issue [#286](https://github.com/telar-lab/otragh/issues/286) remains open; PR [#290](https://github.com/telar-lab/otragh/pull/290) remains Draft and unexecuted. GitHub-hosted all-PR CI remains unchanged. See [SELF_HOSTED_CI_RUNNER_FA.md](operations/SELF_HOSTED_CI_RUNNER_FA.md) section 13 for full evidence.



## 10. GitHub-hosted CI allocation restriction — 2026-12-20

- Separate from the private VM/UTM issue, GitHub-hosted ubuntu-latest jobs are failing before step execution due to the account-level Actions billing/spending restriction tracked in Issue [#277](https://github.com/telar-lab/otragh/issues/277).
- Fresh examples: Develop exact-head Backend quality run [#49816936641](https://github.com/telar-lab/otragh/actions/runs/49816936641) had runner_id=0, no runner name, steps=[], and no job log; its matching Admin SPA E2E run [#49816936501](https://github.com/telar-lab/otragh/actions/runs/49816936501) also had no allocated runner or steps. PR Backend quality run [#50626962481](https://github.com/telar-lab/otragh/actions/runs/50626962481) on 2026-12-20 returned steps=null and logs_url=null.
- Issue #277 contains the owner-provided GitHub Check Run annotation: “The job was not started because recent account payments have failed or your spending limit needs to be increased.” It does not distinguish exhausted included Free compute from an independent billing restriction; exact account Usage and reset date remain unavailable to connected tools.
- Do not change payment method, plan, spending limit, repository visibility, or Actions policy; do not rerun repeatedly. Once the owner resolves the account-level restriction or included compute resets, run the minimal isolated allocation probe in #277, then rerun full exact-head CI.
- Do not route PR/fork/untrusted code to the private runner. Issue #286 independently blocks expanding the private runner.
- Current Develop Staging workflow is designed with a fail-closed exact-SHA full-quality check: require-exact-quality-run.sh accepts only a completed successful backend-quality.yml push run for the same Develop SHA. The latest Develop exact-head quality run is not successful because no hosted runner was allocated; Staging package/publish is therefore blocked by design. Production remains frozen and no deployment was performed.



## 11. Host invariant-TSC confirmed; clone experiment authorized as next diagnostic — 2026-12-20

- Mac host CPUID max extended leaf is 0x80000008. CPUID 0x80000007 EDX is 0x00000100; invariant-TSC bit 8 is set. Host invariant TSC is confirmed.
- macOS machdep.tsc.frequency=2194919166 (~2.195 GHz). The diagnostic did not query maximum basic CPUID leaf before printing leaves 0x15/0x16; do not use those raw values for frequency derivation.
- Mac data volume has 88 GiB free; active VM bundle is 6.0 GiB and the 2026-12-17 backup is 4.3 GiB.
- Next: create a third independent UTM duplicate via UTM's own clone operation; preserve active and backup bundles untouched. Shut down the original cleanly if required for a consistent disk copy. Ensure the clone cannot register as the same GitHub runner: disable/remove runner service/registration on clone before booting. Configure invtsc only on the clone via a supported UTM UI control for CPUFlagsAdd, if exposed in UTM 4.7.5. Do not edit plist manually or change other CPU/machine/timer settings.
- Verify effective QEMU command and guest timing diagnostics. No forced clocksource or tsc=reliable. Repeat cold boots, idle/load/monotonic checks, then runner soak only after the guest clock evidence is good. QEMU invtsc introduces a migration blocker; treat clone as host-pinned and document snapshot/restore limitations.
- No VM has been modified yet. Issue #286 remains open. PR #290 remains Draft/unexecuted. GitHub-hosted runner allocation issue #277 is separate and unresolved.
- Full constraints and acceptance criteria are in SELF_HOSTED_CI_RUNNER_FA.md section 15.



## 12. Exact UTM 4.7.5 CPU flag UI behavior — 2026-12-20

- Exact v4.7.5 source confirms System settings have a CPU model picker and “Force Enable CPU Flags” list; x86_64 enum includes invtsc.
- Critical: UTM 4.7.5's QEMU argument builder does not append CPUFlagsAdd when CPU is the special Default value. The active plist says Default, while runtime resolves it to Haswell. On the isolated clone only, explicitly choose CPU model Haswell and then Force Enable CPU Flags = invtsc. Expected QEMU argument: -cpu Haswell,+invtsc. Verify the live command line.
- Keep 8 vCPUs and all other settings unchanged. No host passthrough, HPET, accelerator, clock, machine, RAM or other CPU flag changes.
- Clone must be network-disconnected before first boot. Stop/disable the cloned Actions runner service before any possible network reconnection; preferably keep clone offline for clock testing.
- Exact sources reviewed read-only: UTM v4.7.5 Platform/Shared/VMConfigSystemView.swift, Configuration/UTMQemuConfiguration+Arguments.swift, Configuration/QEMUConstantGenerated.swift.
