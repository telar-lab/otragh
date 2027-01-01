# رجیستری کنترل‌های مهندسی Otragh

**Snapshot:** 2027-01-01
**Project Profile:** PROJECT_PROFILE_FA.md
**مرجع مرکزی:** telar-lab/engineering-system؛ current effective main HEAD 649501f79ce6862ab81528792f85113907a897f1.

**مدل وضعیت:** NOT ASSESSED / PLANNED / IMPLEMENTED / VERIFIED / GAP / EXCEPTION / NOT APPLICABLE. Implemented بدون شواهد جاری، Verified نیست.

| Control | وضعیت | شواهد/مرجع | اقدام بعدی |
|---|---|---|---|
| GOV-01 Project identity/profile | IMPLEMENTED | Project Profile | تکمیل Ownerهای نام‌دار و تأیید پروفایل |
| GOV-05 Central version pin | IMPLEMENTED | immutable baseline 66d6cc... + current effective HEAD 649501f... | بازبینی سازگاری دوره‌ای |
| GOV-06 Capability tailoring | IMPLEMENTED | دامنه و Non-goals در Project Profile | بازبینی پس از تغییر دامنه |
| GOV-07 Traceability | PARTIAL | GitHub Issues/PRs/CI + Changelog + AI_CONTEXT | تکمیل event/dependency records برای همه کارهای R2+ |
| GOV-08 Independent conformance audit | NOT ASSESSED | این رجیستری baseline اولیه است | ممیزی مستقل پس از تثبیت Sprint 0 |
| DEV-01 Issue/Branch/PR | IMPLEMENTED | AGENTS.md؛ PR #514 و PRهای مستندات | کنترل برای هر تغییر |
| DEV-02 Review و کنترل جبرانی | PARTIAL / MANUAL | پنج شاخه protected=false؛ AGENTS.md اختیار Agent و بازبینی دومرحله‌ای را ثبت می‌کند | بازبینی مرحله دوم مستند برای هر PR؛ عدم ادعای تأیید انسانی یا enforcement پلتفرمی |
| DEV-03 Exact-SHA CI | IMPLEMENTED / PARTIAL | PR #519 exact-head Backend #53159775411 + Browser #53159775424 PASS؛ post-merge #53160400316 + #53160400340 PASS؛ PR #521 exact-head #53160710868 PASS؛ post-merge #53161212368 PASS؛ current Develop `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d` | ثبت exact SHA برای هر PR/merge؛ Staging و Production gates جدا باقی می‌مانند |
| DEV-04 Secret/data handling | IMPLEMENTED | CI secret scan + AGENTS.md | ادامه پایش؛ هیچ secret در docs/fixtures |
| QA-01 Acceptance/Test plan | IMPLEMENTED | Issue #368 و CustomerStatementTest | توسعه تست بر اساس ریسک |
| QA-02 Critical regression | PARTIAL | CI + E2E؛ Issue #192 باز | تکمیل ماتریس مرورگر و critical journeys |
| QA-03 QA status semantics | IMPLEMENTED | Quality Gate Policy | تفکیک PASS/FAIL/BLOCKED/NOT RUN |
| ARC-01 Architecture decisions | IMPLEMENTED | docs/decisions/001–021 و architecture docs | ADR جدید فقط برای تصمیم پایدار |
| ARC-02 R2/R3 design/failure review | PARTIAL | PR #519 و #521 با بازبینی دومرحله‌ای Agent و exact-SHA CI؛ Issue #372 هنوز RBAC/SoD کامل را باز نگه می‌دارد؛ R3/Production گیت مالک | ثبت review دومرحله‌ای و Staging evidence برای تغییرات مالی/امنیتی |
| SEC-01 Data classification | PARTIAL | Security/Infrastructure docs | تکمیل inventory/retention owner |
| SEC-02 Least privilege / access review | GAP / PARTIAL | Backend auth tests؛ RBAC Issue #372 باز | تکمیل enforcement و access review |
| SEC-03 Threat review R2/R3 | PARTIAL | auth/payment controls and tests | threat review برای RBAC/customer finance |
| OPS-01 Artifact/source SHA | IMPLEMENTED / PARTIAL | package workflow + Staging runbook | RC manifest and runtime identity on new package |
| OPS-02 Backup/restore tested | NOT VERIFIED | backup documented; restore drill evidence absent | non-production restore drill |
| OPS-03 Health/logs/runbook | PARTIAL | staging QC, health endpoints, infra registry | verify current runtime, monitoring and incident owner |
| UX-01 Critical journeys | IMPLEMENTED | Project Profile and E2E issues | validate with representative tasks |
| UX-05 Responsive matrix | PARTIAL | Browser E2E and UI docs | complete viewport evidence |
| UX-06 Accessibility | NOT ASSESSED | no current independent audit evidence | audit keyboard/focus/contrast on critical flows |
| UX-07 UI state coverage | PARTIAL | current components and tests | cover empty/loading/error/success/permission |
| AI-01 Agent scope/permissions | IMPLEMENTED as policy / NOT technically verified | AGENTS.md + POL-20 / ACDP-01 | review tool permission boundaries per agent |
| AI-02 Continuous work selection and resumable handoff | IMPLEMENTED as project instruction / NOT independently audited | AGENTS.md §17, AI_CONTEXT.md, AI Agent Handoff Protocol, central ACDP-01; PR #521 merged at 9651a27; exact-head #53160710868 and post-merge #53161212368 full quality PASS | verify operational queue/checkpoint behavior in conformance audit |
| DEL-01 Scope/acceptance | IMPLEMENTED | Product Operating Model + Issues | keep acceptance criteria current |

## قواعد رجیستری
1. هر وضعیت باید Evidence URL/path، SHA، محیط، تاریخ و Owner داشته باشد.
2. هر کنترل جدید یا تغییر وضعیت در PR و Changelog ثبت شود.
3. Not Applicable فقط با دلیل و تأیید مجاز؛ Exception دارای Risk Owner، Mitigation و Expiry.
4. PASS CI، Staging Verified، Released و Production Verified وضعیت‌های جدا هستند.
5. کنترل‌هایی که enforcement آن‌ها دستی است، به‌عنوان GitHub-enforced معرفی نشوند.
6. این رجیستری ممیزی مستقل نهایی نیست؛ وضعیت NOT ASSESSED تا زمان بررسی مستقل باقی می‌ماند.
