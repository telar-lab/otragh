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

| 2027-01-01 15:35 UTC | Company project operations adoption | PR #520 / POL-21 | Branch `docs/pol21-project-operations-adoption-2027-01-01`; merge SHA `f1eec11e58064d7fcc285c6e605ed46b31bbfa3c` | Repository AGENTS, AI_CONTEXT, Project Profile, docs index and Event Log updated with POL-21, Notion Portfolio and pending GitHub Projects board adoption. Exact PR-head Backend Quality #53159722926 PASS; post-merge #53160120800 cancelled by subsequent Develop update. | Merged to develop; Production/Release boundaries unchanged. |
| 2027-01-01 15:41 UTC | Scoped POS RBAC projection merged | PR #519 / Issue #372 | Exact PR head `82ed1560690a93e22fa65ec3fed9df895c594adc`; merge SHA `792d0ad81b01c2456bdff68c7ca12e0e5066b6bd` | Backend Quality #53159775411 PASS (553 tests / 3,657 assertions); Browser E2E #53159775424 PASS (Chromium + Firefox); post-merge Backend Quality #53160400316 PASS; post-merge Browser E2E #53160400340 PASS. | Issue #372 remains open for complete RBAC and Separation of Duties; no Staging/Production acceptance. |

| 2027-01-01 15:49 UTC | Documentation status refresh validated | PR #522 | Exact head `47b27351256787c87bf8cc81daa3859fe6954e7a` | Backend Quality #53160999585 PASS; all workflow steps completed. One non-blocking Node.js 20 deprecation warning was emitted by pinned actions/checkout. | Current snapshot records post-merge Browser E2E #53160400340 PASS; maintain runner action deprecation as a separate CI maintenance item. |
