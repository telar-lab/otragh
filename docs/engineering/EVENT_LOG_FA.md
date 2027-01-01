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

| 2027-01-01 14:00 UTC | اختیار اجرایی مستمر مالک | AGENTS.md §5.1 | توسعه، بازبینی دومرحله‌ای، Merge به develop و Staging پس از Preflight به Agent واگذار شد؛ Production فقط با تأیید صریح مالک. |
| 2027-01-01 14:05 UTC | PR #514 صورت‌حساب Backend ادغام شد | f4c25131f7341c4e987935f875517bf04942484a | Backend Quality و Browser E2E exact-head PASS پیش از Merge؛ post-merge CI در حال اجرا؛ #368 باز و UI/Export باقی است. |

| 2027-01-01 | Company operations adoption | POL-21 / Engineering System Issue #58 | develop HEAD `c670cafe85b79b0d82ea6057df84734c07f3a432`; branch `docs/pol21-project-operations-adoption-2027-01-01` | Central POL-21 merged; Notion Otragh Portfolio record created; GitHub Projects board not yet created. Otragh WIP=1 remains stricter than company default cadence. Repository operating instructions and current status references prepared in this PR. |

| 2027-01-01 | Engineering reviewer | ACDP-01 adoption | Central POL-20 v1.1.0 / ACDP-01; Otragh docs PR | branch docs/acdp-adoption-2027-01-01 | Central main ca739da3de1b0d6511ea3a7702ba88357a8af22f; PR exact-head validation pending | Adopt continuous next-work selection, duplicate prevention and exact-SHA checkpointing; WIP=1, serial execution and Production freeze remain controlling. |

| 2027-01-01 14:28 UTC | PR #517 / Customer Statement UI ادغام شد | Merge SHA `c670cafe85b79b0d82ea6057df84734c07f3a432` | Post-merge Backend Quality #53151819001 و Local Admin SPA Browser E2E #53151819032 هر دو PASS؛ Issue #368 برای ledger/statement acceptance کامل باز ماند. |
| 2027-01-01 15:47 UTC | Post-merge verification PR #519 | Develop SHA `792d0ad81b01c2456bdff68c7ca12e0e5066b6bd` | Backend Quality #53160400316 PASS (553 tests / 3,657 assertions)؛ Local Admin SPA Browser E2E #53160400340 PASS در Chromium و Firefox؛ صفر سناریوی مستقل ناموفق. Issue #372 همچنان OPEN است. |
| 2027-01-01 15:48 UTC | پذیرش ACDP-01 / POL-20 v1.1.0 در Otragh | PR #521 / Develop | merge SHA `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`؛ exact PR-head Backend Quality #53160710868 PASS؛ post-merge Backend Quality #53161212368 PASS. WIP=1 و اجرای ترتیبی حفظ شد. |
| 2027-01-01 15:48 UTC | تازه‌خوانی شاخه‌های Canonical | GitHub refs | `main=6667cbd6a646752f4693eef88d5e6910615ce863`; `develop=9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`; `deploy/frontend=eaf49a524fa6bbfb6c2e0cd4daf842338d518150`; `deploy/staging=deploy/production=3ad72897613e6c7a8f070a8e90cfdc6c642f85f0`. پنج شاخه بدون branch protection؛ Staging نسبت به Develop DIVERGED، 1054 ahead / 143 behind. هیچ Release انجام نشد. |

| 2027-01-01 15:57 UTC | اصلاح دامنه شواهد Branch Protection | GitHub integration | درخواست‌های GET برای branch protection شاخه‌های `main` و `develop` با 403 برگشتند؛ repository rulesets list خالی بود. این شواهد برای نتیجه‌گیری «بدون protection» کافی نیستند؛ وضعیت هر پنج شاخه NOT VERIFIED تا تأیید مالک/ادمین ثبت می‌شود. |
