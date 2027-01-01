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

| 2027-01-01 15:48 UTC | ACDP-01 local adoption merged | PR #521 / POL-20 v1.1.0 | Exact head `f83f4d1473530ef67c90500d82b8c1643e7b861e`; merge SHA `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d` | Exact PR-head Backend Quality #53160710868 PASS; post-merge Backend Quality #53161212368 PASS (completed 2027-01-01 15:52:21Z). WIP=1 and serial execution preserved. | Adopt ACDP continuous next-Ready selection and resumable SHA checkpoints; Production remains FROZEN / NO TOUCH. |
| 2027-01-01 15:50 UTC | Status refresh PR superseded | PR #522 / subsequent Develop merge | PR #522 head `bb96ce6b291d0bd9d8ade914684792574e4ca2e2`; base advanced to `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d` | Exact-head Backend Quality #53160999585 PASS, but later ACDP adoption changed the same canonical status files and made PR #522 mergeable_state dirty. No merge performed; refresh reissued on current Develop. | Close PR #522 as superseded; new status PR based on current Develop is the canonical continuation. |

| 2027-01-01 | ACDP-01 RBAC capability manifest merged | PR #528 / Issue #372 | PR head `264e0d1726570983b242bf76880f21978854efaa`; merge SHA `199cea6ede2d356cb224952e8918a61ffd86beb6` | Exact-head Backend Quality #53197226210 PASS (565 tests / 3,847 assertions; MySQL/InnoDB and dependency audit); Browser E2E #53197226247 PASS in Chromium/Firefox; second-pass review #6585958539 no blocker. Post-merge runs #53197859985/#53197859906 pending at snapshot. | Read-only explicit-business capability manifest; unknown role/permission default-deny. Issue #372 remains open; no Owner bootstrap, data migration, Staging/Production or real-world side effect. |
