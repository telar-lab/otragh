# پروفایل مهندسی پروژه Otragh

**نسخه پروفایل:** 1.0.0
**وضعیت:** Working Baseline — Conformance Audit Pending
**تاریخ بازبینی:** 2027-01-01
**Repository:** telar-lab/otragh
**مرجع شاخه توسعه:** develop
**مسئولیت اجرا و بازبینی:** Agent مسئول پروژه با اختیار مستمر مالک برای توسعه، بازبینی دومرحله‌ای، Merge به develop و Staging پس از Preflight؛ Production فقط با تأیید صریح و موردی مالک. مسئول پشتیبانی/Incident جداگانه هنوز ثبت نشده است.

## 1. هویت و دامنه
Otragh محصول نرم‌افزاری عملیات کسب‌وکار، سفارش‌گیری، مدیریت، POS، مشتریان و جریان‌های مالی عملیاتی است. هدف فاز اول یک استقرار مستقل و قابل اتکا برای کسب‌وکار آغازین است؛ نه ادعای آمادگی SaaS چندمستاجری یا ERP کامل.
دامنه فاز اول: فروشگاه/سفارش، پنل مدیریت، POS، مشتری/CRM پایه، فاکتور و دریافت/پرداخت/Refund، گزارش فروش و صندوق، امنیت دسترسی، تجربه RTL/responsive، CI/E2E و عملیات قابل پشتیبانی.
Non-goals فاز اول: Multi-tenant SaaS، چندشعبه‌ای پیشرفته، AI Operations، Native App، Microservices، COGS پیشرفته و حسابداری جامع؛ مگر آنکه در محصول فعال یا تعهدشده باشند. قابلیت ناقص در معرض کاربر باید تکمیل یا کنترل‌شده غیرفعال شود.

## 2. معماری و Stack
- Frontend: React + TypeScript + Vite SPA؛ RTL فارسی.
- Backend: Laravel API / PHP؛ معماری Modular Monolith.
- Data: MySQL در Runtime؛ CI شامل SQLite و MySQL/InnoDB تستی.
- قرارداد API: docs/backend/openapi.yaml و مستندات docs/backend/.
- معماری و تصمیم‌ها: docs/architecture/ و docs/decisions/.
- Hosting: cPanel؛ مالک Terminal/SSH قابل استفاده ندارد. اجرای سروری از طریق Workflowها و Cronهای موجود.
- Version/runtime دقیق Production و Staging باید از manifest و رجیستری محیط خوانده شود؛ از نسخه‌های حدسی استفاده نشود.

## 3. Branch topology و release
پنج شاخه Canonical:
| Branch | HEAD در Snapshot 2027-01-01 | Protected status |
|---|---|---|
| main | 6667cbd6a646752f4693eef88d5e6910615ce863 | NOT VERIFIED |
| develop | 9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d | NOT VERIFIED |
| deploy/frontend | eaf49a524fa6bbfb6c2e0cd4daf842338d518150 | NOT VERIFIED |
| deploy/staging | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | NOT VERIFIED |
| deploy/production | 3ad72897613e6c7a8f070a8e90cfdc6c642f85f0 | NOT VERIFIED |
این جدول Snapshot است، نه وضعیت دائمی. پیش از هر اقدام Release پنج SHA از GitHub تازه‌خوانی شوند.
- Develop مرجع توسعه؛ Main مرجع کد پایدار.
- Staging از مسیر package/artifact رسمی و Source SHA + Package SHA دقیق منتشر می‌شود؛ تاریخچه Diverged با merge/cherry-pick گسترده حل نمی‌شود.
- در توپولوژی فعلی cPanel، SPA در بسته یکپارچه Backend قرار دارد؛ Runtime/Cron مستقل Frontend تأیید نشده.
- Production و deploy/production در این مأموریت FROZEN / NO TOUCH هستند.
- وضعیت branch protection از اتصال فعلی قابل تأیید نیست: endpointهای branch-protection برای `main` و `develop` با 403 برگشتند و rulesets API فهرست خالی داد. این داده اثبات نبود branch protection نیست؛ تا تأیید مالک/ادمین، هیچ ادعای platform enforcement نکنید.

## 4. محیط‌ها و عملیات
- Staging: https://dev.otragh3.ir
- Production: https://otragh3.ir
- cPanel: File Manager، Git Version Control، Cron Jobs، phpMyAdmin برای read-only و GitHub Actions UI؛ بدون Terminal/SSH.
- Cron inventory: docs/operations/CPANEL_CRON_INVENTORY.md؛ زمان‌بندی زنده قبل از اقدام حساس باید تأیید شود.
- Release runbook: docs/operations/STAGING_QC_RUNBOOK_FA.md و docs/payments/STAGING_RELEASE_HANDOFF.md.
- Backup procedures مستندند؛ Restore drill end-to-end در Snapshot حاضر NOT VERIFIED است.
- SLI/SLO عددی بر اساس داده عملیاتی هنوز تثبیت نشده است.

## 5. داده، امنیت و مجوز
داده‌های مشتری، سفارش و مالی در دامنه محصول وجود دارند. طبقه‌بندی، دسترسی، retention، حذف/خروج داده و مالک داده باید مطابق رجیستری امنیتی تکمیل و بازبینی شوند. هیچ داده واقعی مشتری، Secret، OTP، Cookie، Token یا اطلاعات مالی خصوصی در Issue/PR/Notion/fixture ثبت نشود.
- احراز هویت و Authorization باید سمت Backend enforce شود.
- RBAC کامل نقش‌های فعال هنوز در Issue #372 باز است.
- تست‌ها از داده مصنوعی استفاده می‌کنند.
- پرداخت/Refund واقعی، SMS انبوه، Migration دستی، DB write، تغییر Cron/env/access/DNS و هر Production operation خارج از اختیار این برنامه‌اند.
- هر اقدام Production/R3 نیازمند تأیید صریح و موردی مالک برای Action، Target، Environment، Version/SHA و Scope است؛ Staging در محدوده Runbook و پس از Preflight تحت اختیار Agent است.

## 6. Critical journeys
1. Storefront → cart → checkout → order.
2. Admin login/session → dashboard → order management.
3. POS create/edit/reorder/void و حفظ Draft.
4. Customer 360 → invoice → payment/receipt → refund/reversal.
5. Shift close / cash / Z-Report / sales reporting.
6. Transactional SMS/payment callback با fake/sandbox در تست.
7. RBAC و رد دسترسی غیرمجاز.
8. Responsive RTL، keyboard/focus و loading/empty/error/permission states.

## 7. Engineering System adoption
Canonical repository: telar-lab/engineering-system.
- Approved baseline v1.0.0 (untagged): 66d6cc02784a8145c165dcae26908dd74da2dedc.
- Current effective main HEAD at review: 649501f79ce6862ab81528792f85113907a897f1؛ شامل POL-20 v1.1.0، ACDP-01، POL-21 و قالب‌های عملیاتی. این SHA مرجع زنده مرکزی است، نه semantic release منتشرشده.
- POL-20 v1.1.0 file SHA: de2aa6a203c32404288ffc61fc7a0240ba5c7e67.
- POL-21 v1.0.0 file SHA: 680766b7838d09c72c70966cdf4950ebeeb02701.
- ACDP-01 v1.0.0 file SHA: bc8397f88542a980b5a0e93bc3b63091699a4067.
- Domain Skills baseline: 1.0.0؛ agent-operating-protocol Skill: 1.1.0. Relevant immutable Skill file SHAs:
- agent-operating-protocol v1.1.0: 2618914b10374c71bfc020b2a96562df57b360f2
- product-management: 41a63bc37cda7fcf4270cd34dd6b1bcc23ba4a81
- software-architecture: 8ca1fd617cd3250026586d4141e7031503c36d7d
- backend-engineering: bf6e5cfc2c42088e373b6faca38916d0d5c98f7c
- frontend-engineering: a53eaf45fa7c118361a4dfe171d2e4fec172e9a5
- database-engineering: e3aa911669d244fc3e77e98b0f47d1d0ecc2a32e
- quality-engineering: 7e9bc4e89f6a297d7597ef73f10aa3146b282b87
- security-engineering: 850c7120661c3163d324f3e28352920ec0b17eb5
- devops-sre: a76e6469bdb7fdfe720ab03e836849d798c7aef2
- documentation-engineering: 8464e6f57d59db5bcfc8859235f586c0ebe20204
- release-management: baf10e9d84cb74246931f16bdf1f9aa53a0790ad
- ux-ui-engineering: a133265d65370bbe4cabb8130e51360835cace5a
- Central standards and Skills do not grant permissions or override Otragh AGENTS.md, contracts or human approval boundaries.
- Project tailoring: cPanel/no-SSH, five canonical branches, artifact-based Staging, manual compensating controls because branch protection status cannot be verified through the current GitHub integration, and serial task execution with test-first and Issue comments.

## 8. Required local records
| Central required record | Otragh canonical location |
|---|---|
| Documentation index | docs/README.md |
| Project Engineering Profile | This file |
| Control register | docs/engineering/CONTROL_REGISTER_FA.md and docs/operations/ENGINEERING_CONTROL_MATRIX_FA.md |
| ADR / architecture decisions | docs/decisions/ and docs/architecture/ |
| Engineering event log | docs/engineering/EVENT_LOG_FA.md and docs/CHANGELOG.md |
| Dependencies / blockers | docs/engineering/DEPENDENCIES_AND_BLOCKERS_FA.md |
| Current handoff | docs/AI_CONTEXT.md and docs/operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md |

## 9. Open profile gaps
- Named support/incident owner and RPO/RTO values: NOT VERIFIED.
- Backup restore drill: NOT VERIFIED.
- Full conformance audit and independent verifier: PENDING.
- Branch protection / required checks: NOT VERIFIED through current GitHub integration (403 on branch-protection endpoints; rulesets list empty). Owner/admin verification is required; do not treat empty rulesets as proof that branch protection is disabled.
- Current Runtime identity and exact deployed package: must be revalidated before Staging QC.
- RBAC completion and negative permission evidence: pending Issue #372.
- Staging Release Candidate and full behavioral QC: pending Issues #33/#192.


## 10. Company Project Operations — POL-21 (2027-01-01)

- Company standard: [POL-21 v1.0.0](https://github.com/telar-lab/engineering-system/blob/main/docs/34-project-operations-management.md), merged and effective.
- Company Portfolio record: https://app.notion.com/p/448b73a448ec81c39902cf583f9cbb2b.
- GitHub Project execution board: NOT CREATED / NOT VERIFIED; central adoption tracker: https://github.com/telar-lab/engineering-system/issues/58.
- GitHub Issues/PRs/Actions remain the canonical execution and evidence sources. Notion is a portfolio/continuity view and must not duplicate technical tasks.
- Company default cadence: weekly planning and two-week Iteration Review. Otragh's project-specific WIP=1 and serial execution rule is stricter and remains controlling.
- Daily async updates belong on the active Issue/PR; report observable outcome, next step and blocker.


## ۱۱) مرجع مرکزی ACDP و توسعه پیوسته — 2027-01-01

- Central Engineering System main: 649501f79ce6862ab81528792f85113907a897f1.
- POL-20 v1.1.0 file SHA: de2aa6a203c32404288ffc61fc7a0240ba5c7e67.
- ACDP-01 v1.0.0 file SHA: bc8397f88542a980b5a0e93bc3b63091699a4067.
- Mandatory agent-operating-protocol Skill v1.1.0 file SHA: 2618914b10374c71bfc020b2a96562df57b360f2.
- Local ACDP adoption merged through PR #521 at `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`; exact PR-head Backend Quality #53160710868 PASS and post-merge Backend Quality #53161212368 PASS.
- POL-21 adoption merged through PR #520 at `f1eec11e58064d7fcc285c6e605ed46b31bbfa3c`; its post-merge run #53160120800 was cancelled by the subsequent Develop push and is not recorded as PASS.
- POS customer lookup PR #519 merged at `792d0ad81b01c2456bdff68c7ca12e0e5066b6bd`; exact-head Backend/Browser and post-merge Backend/Browser gates all PASS. Full RBAC remains OPEN in #372.
- Immutable approved baseline v1.0.0 remains 66d6cc02784a8145c165dcae26908dd74da2dedc; the current main SHA above is a live operating reference, not a tagged release.


## 12. وضعیت زنده و شواهد ادغام — 2027-01-01

- Develop HEAD در زمان ثبت Snapshot و پیش از ادغام PR #525: `9651a27fc1f6d9ec86afc1d88c9f4a9de9e5632d`؛ ACDP-01 / POL-20 v1.1.0 در PR #521 ادغام و post-merge Backend Quality #53161212368 PASS شد.
- PR #519 / Issue #372 در `792d0ad81b01c2456bdff68c7ca12e0e5066b6bd` ادغام شد؛ exact PR-head Backend #53159775411 و Browser E2E #53159775424 PASS؛ post-merge Backend #53160400316 و Browser E2E #53160400340 نیز PASS. این فقط نخستین POS read projection است و Issue #372 باز می‌ماند.
- PR #520 / POL-21 در `f1eec11e58064d7fcc285c6e605ed46b31bbfa3c` ادغام شد؛ exact PR-head Backend #53159722926 PASS؛ post-merge #53160120800 به‌علت Push بعدی cancelled شد و evidence موفق محسوب نمی‌شود.
- `deploy/staging` نسبت به `develop` DIVERGED است: 1054 ahead / 143 behind؛ merge-base `7a2563019adff4fb4be4410c81bada949dad3f71`. هیچ merge/cherry-pick تاریخچه یا Staging deployment انجام نشده است.
- Sprint 0 همچنان IN PROGRESS / NOT ACCEPTED؛ Production و `deploy/production` FROZEN / NO TOUCH.
- گام بعدی در #372: customer-support projection با `customers.support.view` و consent projection جداگانه با `marketing.consent.view`; دسترسی به consent، IP/UA و داده‌های حساس باید مستقل و حداقلی بماند.
