# رویدادنگار مهندسی Otragh

**قاعده:** Append-only؛ اصلاح رویداد تاریخی فقط با رویداد اصلاحی و ارجاع به ورودی قبلی.
**Snapshot آغاز:** 2027-01-01

| زمان (UTC) | رویداد | مرجع | نتیجه / پیگیری |
|---|---|---|---|
| 2027-01-01 13:20 | ایجاد برنامه اجرایی آمادگی Production فاز اول و PR مستندات | PR #513 | برنامه Sprint 0–3، Release Candidate و Production approval gate ثبت شد؛ CI/review لازم است. |
| 2027-01-01 13:22 | همگام‌سازی AI_CONTEXT، Roadmap، Sprint Plan و Changelog | PR #513 | Snapshot جاری و مرجع برنامه اضافه شد؛ CI exact-head باید PASS شود. |
| 2027-01-01 13:22–13:27 | اصلاح PHPStan و منطق صورت‌حساب مشتری | PR #512 / Issue #368 | PHPDoc و Nullsafe اصلاح؛ legacy unreconciled از net_balance خارج؛ فیلترهای نمایشی از محاسبه مانده جدا؛ تست‌های رگرسیون اضافه شدند. CI نهایی هنوز pending در Snapshot. |
| 2027-01-01 13:26 | به‌روزرسانی Notion Continuity Log | Notion Execution Control | برنامه و وضعیت PRها ثبت شد؛ GitHub همچنان مرجع کد/CI است. |
| 2027-01-01 13:27 | ممیزی Central Engineering System | engineering-system main 584fd058... | POL-20 و Skillهای مرتبط v1.0.0 بررسی شدند؛ Project Profile، Control Register، Dependencies/Blockers، Event Log و Documentation Index به‌عنوان سوابق محلی ایجاد شدند. Conformance audit مستقل همچنان pending است. |

## الگوی رویداد بعدی
هر ورودی جدید باید زمان و timezone، Repository/Branch/SHA، Issue/PR، Actor role، تغییر/تصمیم، evidence، نتیجه و Next action را ثبت کند. Secret و داده واقعی مشتری ممنوع.

| 2027-01-01 13:37 | PR #513 Governance merge | Develop ff30b62... | Exact-head Backend Quality PASS؛ docs index/profile/control/dependency/event records فعال شدند. |
| 2027-01-01 13:39 | PR #512 superseded; PR #514 created | PR #514 head bed25daf... | History preserved via merge commit with Develop as first parent; exact-head Backend Quality PASS, Browser E2E pending, independent R2 review required. |

| 2027-01-01 13:45 | PR #514 exact-head quality gates | bed25dafc38d5cc07b6063c47075fd1c28634376 | Backend Quality #53146291812 و Browser E2E #53146291797 هر دو PASS؛ PR آماده independent R2 review است. |
