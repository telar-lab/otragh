# فهرست مستندات Otragh

**Repository:** telar-lab/otragh
**مرجع وضعیت جاری:** [AI_CONTEXT.md](AI_CONTEXT.md)
**برنامه اجرایی فاز اول:** [PHASE 1 Production Readiness](roadmap/PHASE1_PRODUCTION_READINESS_2027-01-01_FA.md)

## Company Project Operations
- Company-wide policy: [POL-21 — Project Operations & Portfolio Management](https://github.com/telar-lab/engineering-system/blob/main/docs/34-project-operations-management.md).
- Company Portfolio record: https://app.notion.com/p/448b73a448ec81c39902cf583f9cbb2b.
- GitHub Project execution board: NOT CREATED / NOT VERIFIED; follow Engineering System Issue #58.

## Source of truth
- کد، شاخه‌ها، Commitها، Issueها، PRها و CI: همین مخزن GitHub.
- معماری، قراردادها و تصمیم‌های فنی: مستندات همین مخزن، OpenAPI و تصمیم‌های ثبت‌شده.
- وضعیت اجرا و handoff: AI_CONTEXT و Notion Execution Control & Continuity Log.
- اسناد رسمی مشتری/مالی: سامانه‌ها و فایل‌های رسمی مربوطه؛ این مخزن جایگزین دفاتر مالی یا قراردادها نیست.

## نقشه اسناد
| نیاز | مرجع |
|---|---|
| قوانین پروژه و Delivery Law | [AGENTS.md](../AGENTS.md) |
| Project Engineering Profile | [PROJECT_PROFILE_FA.md](engineering/PROJECT_PROFILE_FA.md) |
| Engineering Control Register | [CONTROL_REGISTER_FA.md](engineering/CONTROL_REGISTER_FA.md) |
| Dependencies / Blockers | [DEPENDENCIES_AND_BLOCKERS_FA.md](engineering/DEPENDENCIES_AND_BLOCKERS_FA.md) |
| Engineering Event Log | [EVENT_LOG_FA.md](engineering/EVENT_LOG_FA.md) |
| وضعیت جاری و handoff | [AI_CONTEXT.md](AI_CONTEXT.md)، [AI Agent Handoff Protocol](operations/AI_AGENT_HANDOFF_PROTOCOL_FA.md) |
| Roadmap و برنامه فاز اول | [ROADMAP.md](ROADMAP.md)، [Phase 1 Plan](roadmap/PHASE1_PRODUCTION_READINESS_2027-01-01_FA.md) |
| Sprint و Regression | [Sprint Plan](roadmap/ADMIN_FINANCE_REMEDIATION_SPRINT_PLAN_2026-12-29_FA.md)، [Regression Register](admin-finance-audit/SPRINT-REGRESSION-2026-12-30.md) |
| Architecture / ADR | [Architecture](architecture/SYSTEM_ARCHITECTURE_AND_CRITICAL_FLOWS_FA.md)، [Decisions](decisions/) |
| API / OpenAPI | [API Contract](backend/API_CONTRACT.md)، [OpenAPI](backend/openapi.yaml) |
| Product / Scope | [Product Operating Model](operations/PRODUCT_OPERATING_MODEL_FA.md)، [PRD](PRD.md) |
| Quality / QC | [Quality Gate Policy](operations/QUALITY_GATE_POLICY_FA.md)، [QC Checklist](qc/QC_CHECKLIST_FA.md) |
| Infrastructure / Release | [Infrastructure Registry](operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md)، [Staging QC Runbook](operations/STAGING_QC_RUNBOOK_FA.md)، [Cron Inventory](operations/CPANEL_CRON_INVENTORY.md) |
| Payments | [Payment System](PAYMENT_SYSTEM.md)، [Staging Release Handoff](payments/STAGING_RELEASE_HANDOFF.md) |
| Change history | [CHANGELOG.md](CHANGELOG.md) |

## قواعد مستندسازی
- تاریخ و SHA برای Snapshotها الزامی است؛ اسناد تاریخی حذف نمی‌شوند و سند جاری آن‌ها را supersede می‌کند.
- هر تغییر مؤثر باید Issue/PR/SHA، تست، ریسک و rollback متناسب داشته باشد.
- وضعیت‌های Implemented، Validated، Merged، Released، Deployed و Staging Verified جدا هستند.
- Secret، OTP، Cookie، Token، داده واقعی مشتری و خروجی حساس در مستندات ممنوع است.
- اگر وضعیت زنده قابل‌تأیید نیست، NOT VERIFIED ثبت شود.


## Autonomous Continuous Development — ACDP-01

- Central protocol: [ACDP-01](https://github.com/telar-lab/engineering-system/blob/main/docs/35-autonomous-continuous-development.md).
- Central operating standard: [POL-20 v1.1.0](https://github.com/telar-lab/engineering-system/blob/main/docs/31-agent-operating-and-api-efficiency.md).
- The active agent re-checks the live work queue after each completed Issue/PR/Sprint and continues with the next Ready item; do not wait for a repeated owner prompt.
- Otragh's WIP=1 serial-delivery rule remains stricter and controlling.
- Checkpoint and resume through exact-SHA handoff; no background execution is implied.
