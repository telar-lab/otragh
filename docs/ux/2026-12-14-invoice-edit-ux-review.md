# UX/UI Review — Invoice Source Correction and Safe Editability

## Review metadata
- Product / Project: Otragh / OTRAGH-CORE
- Feature / Module / Screen: Admin POS → Sales History → Invoice Edit
- Review date: 2026-12-14
- Review owner: Engineering review (owner-requested bug correction)
- Product / Business owner: Company Owner / Otragh owner
- Technical owner: Project engineering
- Design source / version: Existing Otragh AdminDashboard UI; no new Figma artifact
- Repository / branch / SHA: telar-lab/otragh / fix/97-invoice-editability-audit-corrections / see PR #274 exact head
- Risk class: R2 — financial record integrity and audited business metadata

## 1. User and task
- Target user / role: Restaurant owner, cashier or authorized admin operator.
- User goal: Correct an existing invoice's source classification (for example, mark it as Snappfood) without recreating the invoice or changing its recorded payment.
- Context of use: Busy POS operation; several customers and invoices may be handled in parallel.
- Current pain point: The Snappfood checkbox is disabled in the edit form and the backend rejects source changes. The operator cannot correct an existing invoice.
- Desired outcome: The operator can make a reasoned, audited metadata correction on an existing invoice, including a paid invoice, while preserving payment method, payment ledger and invoice totals.

## 2. Scope
- Included: Enable the existing source checkbox; keep source classification independent from payment method; require a valid edit reason; use optimistic versioning; record before/after in Audit; send only changed fields; preserve totals and payment ledger on metadata-only edits.
- Excluded: Changing line items, discounts, delivery fee or invoice total on a settled invoice; creating/reversing Payment rows; refunds; real payments; SMS; historical bulk backfill.
- Business rules and permissions: Existing admin authorization remains. Reason is mandatory. Source correction is per-invoice, not a bulk rewrite. Existing Payment rows are immutable.
- Data meaning / source: is_snappfood is order-source classification; payment_method and Payment rows represent recorded tender/payment facts.
- Dependencies / assumptions / unknowns: Paid-invoice financial adjustment workflow is not yet implemented; Issue #270 tracks it. Staging acceptance and actual operator walkthrough remain pending.

## 3. Journey and information architecture
- Entry point: Admin → Sales History / invoice details → Edit.
- Primary journey: Open invoice → inspect source/payment facts → toggle source classification → enter correction reason → save → receive explicit success/error feedback → verify row and audit trail.
- Alternate journeys:
  - Paid invoice with metadata-only correction: allowed.
  - Paid invoice with amount/item change: blocked with an explicit statement that the financial adjustment path is not yet available; do not silently fail.
  - Cancelled/voided invoice metadata correction: allowed if the server accepts the authorized audit event; financial mutation remains blocked.
  - Version conflict: show conflict and require reload/review; never overwrite concurrent changes.
- Navigation / hierarchy: Source classification and payment method are shown as separate facts.
- Labels and domain terminology: Use "منبع سفارش اسنپ‌فود" separately from "روش پرداخت".
- Empty / loading / error / recovery paths: Save pending, validation error, permission error, version conflict and backend failure must preserve operator input and show actionable feedback.

## 4. Design decisions
- Wireframe / prototype: Not created; this is a bounded correction to an existing form, not a visual redesign.
- Visual direction: Preserve current Otragh Admin visual language and layout.
- Product tokens / typography: Reuse existing typography, colors and spacing.
- Component patterns: Existing checkbox and select controls; do not couple their state.
- Responsive breakpoints / behavior: Preserve current modal layout; verify 360×800, 390×844, 768×1024 and 1440×900.
- RTL / localization: Persian RTL; mixed English/Persian source names, payment identifiers and amounts must remain readable.
- Accessibility decisions: Persistent checkbox label; keyboard toggle; visible focus; reason field label and inline validation; status/error not color-only.
- Important trade-offs / ADR links: ADR-005 mobile-first strategy; ADR-006 responsive POS elements. The company UX/UI standard is currently Draft v1.0 and is used here as a quality guide, not claimed as an approved policy.

## 5. Findings
| ID | Screen / step | Finding | Severity | User impact | Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| INV-UX-01 | Invoice Edit | Snappfood checkbox hard-disabled | High | Operator cannot correct source | Enable per-invoice source correction with reason/audit | Engineering | Implemented in Draft PR #274; CI pending |
| INV-UX-02 | Backend update | Request rejects source changes | High | UI action cannot succeed even if enabled | Allow source-only correction while retaining payment-classification validation | Engineering | Implemented in Draft PR #274; CI pending |
| INV-UX-03 | Metadata save | Service recalculated subtotal/total for metadata-only update | Critical | A non-financial correction could silently alter invoice value | Recalculate totals only for financial changes; assert totals and ledger unchanged | Engineering | Implemented in Draft PR #274; CI pending |
| INV-UX-04 | Paid invoice | Financial edits remain blocked without adjustment ledger | High | Operator still needs a safe way to correct settled amounts/items | Build immutable adjustment/credit/debit flow; tracked by #270 | Engineering | Open / not implemented |

## 6. Acceptance criteria
- [x] Source checkbox is enabled for authorized invoice editing.
- [x] Source-only correction does not change payment_method or Payment rows.
- [x] Source-only correction does not recalculate subtotal, discount, delivery fee or total.
- [x] Edit reason and version control remain required.
- [x] Frontend sends only fields that actually changed.
- [ ] Backend and Frontend regression tests execute and pass on exact PR SHA.
- [ ] Staging task walkthrough with synthetic invoices, including paid/unpaid and conflict cases.
- [ ] Responsive and keyboard/accessibility checks recorded.
- [ ] No critical or high-severity UX defect remains open.
- [ ] Paid-invoice financial adjustment capability completed under #270 before claiming all invoice edits are fully supported.

## 7. Verification evidence
- User/task walkthrough: Not run in Staging.
- Browser/device/viewport matrix: Not run.
- Keyboard/accessibility review: Not run.
- Automated test / visual diff: Backend regression test and Frontend change-set unit tests added. GitHub Actions currently fails before runner allocation (runner_id=0, steps=[]); this is not a test result.
- Screenshots or recordings: None; no Figma artifact or visual regression claimed.
- Defects and follow-up Issues: #97, #270.
- Known limitations: Financial changes to paid invoices still require the future adjustment ledger. No Production data was touched.

## 8. Decision
- Result: BLOCKED
- Rationale: Implementation slice exists in Draft PR #274, but exact-head CI did not execute on a runner and no Staging task walkthrough or responsive/accessibility evidence exists.
- Reviewer: Engineering review
- Approval authority (if required): Owner approval already covers bug-fix development; Staging and Production actions remain separately gated.
- Date: 2026-12-14
- Follow-up / expiry: Re-run exact-head CI when GitHub-hosted runner allocation is restored; complete Staging acceptance before merge/release.
