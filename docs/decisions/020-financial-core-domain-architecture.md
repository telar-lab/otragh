# ADR-020 — Financial Core Domain, Event Lifecycle and Ledger Boundaries

**Status:** Accepted design baseline — #364 architecture phase complete; implementation remains separately gated  
**Date:** 2026-12-30  
**Target:** Otragh / current single-store deployment, with a migration path to multi-business operation  
**Related:** #352, #364, #270, #372, #360, #376, #363, #367, #373, #362, #368

## 1. Context and verified current state

The current application is a working POS, order/invoice, payment, customer-receipt, inventory and operational-reporting system. It is not yet a complete accounting package or a multi-tenant SaaS.

Current persisted concepts include:

- `Order` / `OrderItem`: sales document and item/price snapshots.
- `Payment`: provider or operator-confirmed settlement event. Current providers include gateway payments, POS cash/card-reader and `manual_receipt` allocation payments.
- `CustomerReceipt` / `CustomerReceiptAllocation`: manual customer receipt, actual tender, receipt time, actor, reference/note, allocations, reversal metadata and linked Payment rows.
- `PaymentAttempt` / `PaymentLink`: gateway lifecycle and retry evidence.
- `Coupon` / `CouponRedemption`: discount issuance and redemption.
- `DailyInventory` / `InventoryMovement`: menu-item daily availability and quantity movements.
- `RegisterShift` / `ZReport`: shift and close report, currently not linked to order/payment/receipt events by register.
- `AuditLog`: actor and before/after operational audit.

Confirmed gaps:

1. There is no Chart of Accounts, JournalEntry/JournalLine, general ledger, supplier/AP, expense, cash-bank account, tax-rule history, fiscal period or closing/lock model.
2. There is no Refund document/event. Voiding an order stores `refund_method` but does not prove that money was returned.
3. Financial adjustment and customer credit/debit documents are not yet modeled as independent immutable documents.
4. RegisterShift has a register identifier, but Order, Payment and CustomerReceipt have no reliable register/shift attribution.
5. CustomerReceipt reversal currently marks the receipt/allocation reversed and changes linked Payment status to Reversed. This is a compatibility behavior, not a fully append-only reversal journal; the target model must preserve historical state and represent each reversal as its own immutable event.
6. The current integer amount/currency contract needs a formal unit audit before any conversion or cross-currency design is implemented. Existing values must not be reinterpreted during this ADR.

## 2. Decision principles

- Preserve the existing single-store product while designing explicit Business and Branch boundaries.
- Keep commercial document, settlement event, receipt, allocation, refund, adjustment and ledger posting as separate concepts.
- Payment reservation/provider lifecycle may transition before settlement. Once a financial event is posted/settled, corrections use separate immutable reversal/adjustment/refund documents with actor, reason, timestamp and source linkage; do not silently rewrite the original settled fact.
- Existing CustomerReceipt reversal currently changes the linked Payment status to Reversed. The compatibility/read-model transition must preserve old data and introduce explicit reversal events for future operations; this ADR does not claim that current storage is already append-only.
- Derive balances and reports from authoritative events, not from an order's intended payment method or mutable customer summary columns.
- Keep unknown/legacy amounts in an explicit unreconciled bucket. Never infer payment from order status, payment method, age or amount.
- Use transaction boundaries, row locks, unique constraints, idempotency and optimistic version checks for concurrent financial operations.
- Separate a business event's effective time from when the system recorded it.
- Do not implement double-entry posting or tenant migration as an ad-hoc extension of current tables.

## 3. Domain boundaries and lifecycle

### 3.1 Sales document

Keep `Order` as the current sales/invoice aggregate for the existing POS until a concrete workflow requires a separate Invoice entity. This is a deliberate compatibility decision, not a claim that Order and Invoice are universally identical.

The future domain must preserve a document identity and immutable posted snapshots. Quotes, fulfillment, multiple invoices, recurring/service invoices, returns and credit/debit notes are explicit future capabilities to evaluate before splitting the aggregate.

### 3.2 Settlement and receipt

- `Payment` represents a verified gateway settlement or an operator-confirmed tender event, not the order's payment intention.
- `CustomerReceipt` represents a manual receipt. Its `tender`, `received_at`, actor and reference are authoritative for the actual collection.
- `CustomerReceiptAllocation` links a receipt to one or more invoices. Each allocation may link to one Payment row for invoice paid-balance calculations.
- A receipt with several allocations must be counted once in receipt/tender totals, not once per linked Payment.
- Gateway Payment and manual receipt are separate event families; reports must not join both and double-count the same money.
- An unallocated receipt is customer credit, not an invoice payment.
- Partial payment is a derived invoice state based on the sum of active paid ledger events versus the effective invoice total.

### 3.3 Refund, void and customer credit

These are three different operations:

1. **Void/Cancel:** changes the commercial document state and may reverse inventory/coupon effects. It does not imply a cash movement.
2. **Customer credit:** creates a liability/credit balance for the customer without claiming a cash refund occurred.
3. **Refund:** records an actual full or partial return of money, with source Payment/Receipt, tender/provider, amount, status, reference, reason, actor, timestamps and idempotency.

Pending/failed refund requests do not reduce confirmed cash collections. A completed cash refund is a cash outflow in its effective shift; a completed card/gateway refund is reported under its own tender/provider. A CustomerReceipt reversal is a correction to the receipt allocation ledger and must not automatically be interpreted as a cash refund.

### 3.4 Adjustment and credit/debit note

- Non-financial metadata corrections may be audited on the source document without changing posted financial events.
- Financial changes after settlement create immutable Debit/Credit Adjustment or Credit/Debit Note documents.
- Increasing the effective amount creates a receivable; decreasing it creates customer credit or a separately approved refund.
- Existing Payment/Receipt rows are never overwritten to simulate an adjustment.

### 3.5 Accounting ledger

The accounting ledger is a separate posting layer over source documents/events. It must not be introduced by repurposing `Payment` or `CustomerReceipt`.

A posted JournalEntry has at least two JournalLines, and total debit equals total credit for the same currency/base-currency and posting policy. Source mappings are versioned and deterministic. The ledger can be delivered in a later phase after the financial source-event model is stable.


## 3.6 Domain relationship and event flow

```mermaid
flowchart TD
  Business[Business / Tenant]
  Branch[Branch / Location]
  Register[Register]
  Shift[Register Shift]
  Order[Order / Sales Invoice]
  Payment[Verified Payment]
  Receipt[Customer Receipt]
  Allocation[Receipt Allocation]
  Refund[Refund Event]
  Adjustment[Debit / Credit Adjustment]
  Credit[Customer Credit]
  Journal[Journal Entry]
  Lines[Journal Lines]
  Audit[Audit Log]

  Business --> Branch
  Branch --> Register
  Register --> Shift
  Branch --> Order
  Order --> Payment
  Receipt --> Allocation
  Allocation --> Order
  Allocation --> Payment
  Payment --> Refund
  Receipt --> Refund
  Order --> Adjustment
  Receipt --> Credit
  Payment --> Journal
  Receipt --> Journal
  Refund --> Journal
  Adjustment --> Journal
  Journal --> Lines
  Shift --> Payment
  Shift --> Receipt
  Shift --> Refund
  Order --> Audit
  Payment --> Audit
  Receipt --> Audit
  Refund --> Audit
  Adjustment --> Audit
```

The diagram is a target relationship, not a claim that every foreign key currently exists. Optional relationships are shown as conceptual links for readability; current schema gaps are listed in Section 1.

```mermaid
sequenceDiagram
  participant POS as POS / Admin UI
  participant API as Admin API
  participant Shift as Register Shift
  participant Receipt as Receipt / Payment Service
  participant DB as Financial Event Store
  participant Report as Z-Report

  POS->>API: Submit sale or receipt + active shift context
  API->>Shift: Validate open shift, register and branch scope
  Shift-->>API: Valid shift context
  API->>Receipt: Record payment/receipt event + idempotency key
  Receipt->>DB: Lock source, validate balance, persist event and audit
  DB-->>Receipt: Immutable event identity
  Receipt-->>API: Authoritative result
  API-->>POS: Receipt/payment confirmation
  Report->>DB: Query effective-time events assigned to this shift
  DB-->>Report: Tender inflows, completed outflows, unattributed items
```

## 3.7 Current-source mapping

| Current source | Meaning today | Target reporting treatment |
|---|---|---|
| `Order.total_amount` | Commercial invoice total | Sales/invoiced metric only; never cash collection by itself |
| `Payment(provider=cash/pos)` | Immediate operator-confirmed POS tender | Actual cash/POS inflow by `paid_at` and explicit register attribution |
| `Payment(provider=zibal/...)` | Gateway settlement | Online collection by verified settlement time; not drawer cash |
| `Payment(provider=Snappfood)` | Platform-paid POS invoice | Platform collection bucket; not cash drawer |
| `Payment(provider=manual_receipt)` | Child Payment generated for a receipt allocation | Invoice paid-balance link; exclude from standalone receipt aggregation |
| `CustomerReceipt` | Manual receipt, tender, received time, actor and reference | Count once by tender/time; allocation rows only distribute invoice paid amount |
| `CustomerReceiptAllocation` | Receipt-to-invoice allocation | Invoice subledger link; not a second cash event |
| `CustomerReceipt.reversed_at` / allocation reversal | Correction/reversal of a receipt allocation | Exclude from active receipt/allocation totals; retain history; not a cash refund by itself |
| `Order.refund_method` | Legacy void metadata | Not proof of a refund; do not aggregate as cash outflow |
| `Refund` (not yet implemented) | Actual returned money | Count only completed events, linked to source settlement and tender |
| `RegisterShift` | Opening/counting/closing record | Must be explicitly linked to each collection/outflow event |


## 3.8 Proposed source-to-ledger posting map (illustrative, not yet enabled)

The mapping below defines the minimum accounting intent to validate with an accountant before implementing JournalEntry posting. Account codes and tax treatment are deliberately symbolic.

| Source event | Debit | Credit | Posting boundary |
|---|---|---|---|
| Invoice issued | Accounts Receivable (effective invoice total) | Sales Revenue (net of discount), Delivery/Service Revenue, Output Tax Payable as applicable | Post once per invoice version; discount is contra-revenue or embedded in net sales per approved policy |
| Verified gateway settlement | Gateway Clearing / Bank | Accounts Receivable | Only after provider Verify confirms exact amount |
| Immediate POS cash tender | Cash Drawer | Accounts Receivable | Only when an operator confirms cash receipt and an open register shift is linked |
| Immediate POS card-reader tender | POS Clearing | Accounts Receivable | Operator-confirmed tender; do not claim terminal integration |
| Snappfood/platform settlement | Platform Clearing | Accounts Receivable | Separate provider/platform receivable and settlement reconciliation |
| Allocated manual customer receipt | Cash Drawer / POS Clearing / Other Clearing by receipt tender | Accounts Receivable | Receipt is counted once; child allocation Payment rows are subledger links only |
| Unallocated manual receipt | Cash Drawer / POS Clearing / Other Clearing | Customer Advances / Unallocated Customer Credit | Do not reduce invoice AR until a separate allocation event |
| Allocation of prior customer credit | Customer Advances / Unallocated Customer Credit | Accounts Receivable | No second cash movement |
| Completed refund | Refunds / Customer Credit liability / contra-revenue per approved policy | Cash Drawer / POS Clearing / Bank / Gateway Clearing | Only completed actual refund; link source settlement and current refund shift |
| Receipt reversal without money returned | Accounts Receivable or Customer Advances, depending original allocation | Reverse original allocation posting | No cash outflow unless a separate Refund event proves money was returned |
| Invoice void before settlement | Reverse original AR/revenue/tax posting | Reverse original AR/revenue/tax posting | Inventory/coupon reversal is separate; no refund is implied |
| Financial debit/credit adjustment | AR and relevant revenue/tax/expense accounts | Corresponding balancing account | New immutable adjustment; never rewrite source invoice or Payment |
| COGS recognition (future inventory phase) | Cost of Goods Sold | Inventory Asset | Only after recipe/stock valuation and cost-layer policy are implemented |

This table is a target accounting map, not an instruction to create these accounts or post them in the current application. Exact recognition timing, tax, returns, delivery/packaging and refund account selection require explicit policy.

## 4. Core invariants

1. A posted financial source event has a stable identity, source type/id/version, effective time, recorded time, actor, currency, amount and audit trail.
2. A source event can be applied at most once per operation/idempotency scope. Same key + same canonical payload replays the original result; same key + changed payload conflicts.
3. A receipt allocation belongs to the receipt's customer and to an eligible invoice for that customer.
4. Sum of active allocations cannot exceed receipt amount; allocation to an invoice cannot exceed its remaining collectible balance unless an explicit credit/overpayment policy is invoked.
5. Reversed allocation/payment history remains queryable; it is excluded from active paid balance and active collection totals.
6. Refund completed amount cannot exceed the remaining refundable amount of its source settlement.
7. A void alone does not create a refund or credit.
8. An unallocated receipt is customer credit; it is not also counted as invoice paid.
9. Invoice status is derived from effective total and active paid amount; the existence of one paid Payment row is not sufficient to mark a partially paid invoice as paid.
10. A register cash expectation uses confirmed cash inflows and completed cash outflows assigned to that register/shift. Invoice creation time and payment intent are not cash events.
11. Every event used in a report has a drill-down to the source document; no aggregate silently combines sales, collections, credit, refunds or unknown legacy values.
12. Historical unknown events stay unknown until evidence-backed reconciliation; no automatic backfill or guessed cutoff.

## 5. Register and branch attribution

A register/shift must be explicitly associated with the actual collection event. Do not infer the register from the invoice creation time, order payment method, current operator, or the only currently open shift.

Proposed contract:

- A financial collection event carries an optional/required `register_shift_id` where the operation is performed at a register.
- The backend verifies that the shift exists, is open at the event's effective time, and belongs to the same business/branch/register context.
- POS order creation and manual receipt entry carry explicit active-shift context.
- Gateway settlement initiated online is not assigned to a POS register unless a supported workflow explicitly collects it there.
- A receipt allocated to an old invoice belongs to the shift in which the money was received, not the shift in which the invoice was created.
- Legacy events without register context are reported as unattributed/unreconciled, not injected into an arbitrary shift.
- A branch/register membership boundary must be modeled before multi-branch isolation is claimed.

**Preferred minimal first implementation (for review):**
- Add nullable `register_shift_id` to direct register-originated `Payment` events and `CustomerReceipt` source documents.
- Add the same optional register-shift reference to future `Refund` and `RegisterCashMovement` events when the cash/card movement physically occurs at that register.
- Do not set `register_shift_id` on `Payment(provider=manual_receipt)` child allocation rows; their parent CustomerReceipt is the one collection event and must be counted once.
- POS order creation and manual receipt APIs accept explicit `register_shift_id`; the backend verifies the shift is open and register scope matches. The UI obtains the active shift from the server and must not invent a default register.
- Gateway payments from storefront remain unassigned to a cash drawer. Platform settlements use their own clearing account and are not cash drawer receipts.
- Historical rows remain NULL/unattributed. No inferred backfill.

The dedicated immutable collection-event alternative remains viable if multiple tender components, cash-in/cash-out movements or branch reconciliation make direct links too narrow. The schema choice must be validated against concurrent shift close and event posting. Avoid redundant linkage on both a receipt and its child allocation Payment rows unless a consistency invariant is documented.

## 6. Money, time and currency

- Source audit confirms current DB/API money amounts are integer **Toman**; frontend default display is **Rial**, converted at 10 Rial per Toman. `src/utils/currency.ts` defines `API_MONEY_UNIT = 'toman'`, and rejects Rial input not divisible by 10 to avoid silent rounding. Existing DB/API amounts must remain Toman; never multiply or divide persisted values during this architecture migration.
- Current payment/receipt rows use currency code `IRT`; this code must be documented as the current Toman-denominated application contract and must not be interpreted as a standard ISO minor-unit rule. API integer unit and currency code are separate pieces of metadata.
- Every future financial document/event must carry explicit currency plus unit/scale metadata. Future multi-currency support requires currency minor-unit metadata, rounding policy, FX rate/source/time and realized/unrealized FX treatment. No multi-currency conversion is part of the current single-store migration.
- Use event-specific `effective_at` (e.g. `paid_at` / `received_at`) for collection reports and a separate immutable `recorded_at` for audit/reconciliation.
- Store timestamps in UTC and render using the business timezone policy. Tehran-day business reporting is a separate calendar-boundary concern.

## 7. KPI dictionary

| Metric | Definition | Source |
|---|---|---|
| Gross sales | Sum of valid invoice item values before discounts, with inclusion policy for delivery/tax documented separately | Order/Invoice snapshots |
| Discounts | Applied discounts by document and redemption source | Order/Coupon snapshots |
| Net sales | Gross sales minus discounts and recognized returns/credit adjustments according to the approved revenue policy | Sales documents + adjustment/return events |
| Invoiced | Effective amount of issued sales documents | Order/Invoice + adjustments |
| Collected | Confirmed settlement/receipt events by effective time | Payment and CustomerReceipt |
| Outstanding | Effective invoice amount minus active allocations/paid events | AR subledger |
| Customer credit | Unallocated receipts and approved credit notes, net of applied/reversed events | Receipt/credit ledger |
| Refunds | Completed actual refund events, separated by tender/provider | Refund |
| Unreconciled legacy | Historical events lacking sufficient payment/register evidence | Reconciliation queue |
| Expected cash | Opening cash + confirmed cash inflows − completed cash refunds/withdrawals + approved cash adjustments | Register event ledger |

The terms “sales”, “paid”, “collected”, “cash”, “balance” and “profit” must not be used interchangeably.

## 8. Proposed phased implementation

- **Phase A — Stabilization:** complete current POS, receipt, customer and idempotency acceptance. No broad ledger rewrite.
- **Phase B — Architecture (this ADR):** domain map, invariants, lifecycle, source mapping, KPI dictionary, permission and migration plan.
- **Phase C — Financial source events:** explicit adjustment, refund and register cash-movement documents with idempotent APIs, audit, MySQL concurrency and read models.
- **Phase D — Double-entry ledger:** chart of accounts, journal posting, period close/lock, reversal, AR/AP reconciliation and trial balance.
- **Phase E — Business operations:** supplier/AP, expenses, cash/bank, tax and procurement.
- **Phase F — Industry packs:** shared business core with restaurant-specific recipes, ingredient consumption and COGS.

Each phase requires its own issue/PR, migration plan, exact-SHA CI and Staging acceptance. Do not combine a full accounting rewrite with the current bug-fix sprint.

## 9. Migration and compatibility strategy

- Additive migrations first; do not rename/drop current columns while old application versions or Staging packages may still run.
- Introduce new foreign keys nullable initially, dual-read/dual-write only with a documented reconciliation invariant.
- Backfill only deterministic metadata from source records; financial classification or register attribution requires evidence and preview.
- No Production backfill or migration outside a separately approved release.
- Every migration must pass fresh-install, upgrade-from-current, rollback and data-integrity tests on synthetic data.
- Rollback must preserve posted source events; schema rollback cannot silently erase financial history.


## 9.1 Target DB and API contract inventory

This is a logical target inventory; exact physical names and normalization remain part of the implementation ADR for each source-event tranche.

| Entity/table | Key fields to design | Compatibility rule |
|---|---|---|
| `businesses` | id, legal/display identity, base currency, timezone, status | New boundary; current Otragh is migrated as one business only after isolation plan |
| `branches` | business_id, code, name, timezone, status | Branch belongs to one business; no implicit global branch |
| `registers` | branch_id, code, name, status | Stable register identity; shifts reference register, not free-form text forever |
| `business_memberships` | business_id, user_id, branch scope, role/permission grant, status, audit | Default-deny; no implicit membership from legacy admin role |
| `register_shifts` | existing register_identifier plus future register_id/business/branch scope | Preserve current shift history; new IDs nullable during transition |
| `orders` | existing commercial snapshots plus future business/branch identity and versioned effective total | Existing Order IDs and financial snapshots remain stable |
| `payments` | existing settlement fields plus optional register_shift_id, effective/recorded time and source reference | Gateway rows remain unassigned to cash drawer unless explicitly collected there |
| `customer_receipts` | current tender/amount/received_at/actor/idempotency/fingerprint plus optional register_shift_id | Receipt is the collection event; allocation child Payments are not separately counted |
| `customer_receipt_allocations` | receipt_id, order_id, amount, payment_id, reversal state | Allocation is an AR subledger link, not a second cash movement |
| `refunds` | source payment/receipt, amount, currency, tender/provider, status, idempotency, reason, actor, approval, effective/recorded time, register_shift_id | New immutable document; completed only after evidence of actual return |
| `financial_adjustments` | source order, delta, reason, before/after snapshot, actor, effective time, approval, idempotency | Immutable adjustment; no mutation of posted source/payment |
| `register_cash_movements` | register_shift_id, kind (cash-in/out/withdrawal/adjustment), amount, reason, actor, evidence, idempotency | Explicitly changes expected cash; no unexplained balancing field |
| `journal_entries` / `journal_lines` | source_type/id/version, posting status, currency, effective/posted time, idempotency; account, debit, credit, branch | Posted rows immutable; unique source posting and balanced lines |
| `accounts` / `account_periods` | chart code/type, business, currency policy, period start/end/lock/reopen audit | Introduced only with double-entry phase |

### API evolution proposal

- Keep existing receipt list/create/reverse routes backward-compatible while adding optional explicit `register_shift_id` for eligible register-originated receipts. Validate that the shift is open and matches branch/register membership.
- Extend POS order creation with explicit active shift context; immediate cash/card-reader payments require it once the product adopts mandatory shift control. During transition, absent context is stored as unattributed and never silently assigned to a shift.
- Add separate Refund request/approval/completion endpoints; never overload `orders/{order}/void` to mean a refund.
- Add Adjustment/Credit/Debit Note endpoints separate from ordinary order metadata edits.
- Add RegisterCashMovement endpoints for withdrawals, deposits and approved cash adjustments.
- Keep Z-report endpoint stable initially but version its payload with explicit sales, collections, cash inflows/outflows, refunds, legacy-unattributed and reconciliation sections; do not silently repurpose existing `cash_sales` fields without a compatibility contract.
- Journal posting endpoints are internal service operations; user-facing UI should call source-document workflows, not create arbitrary debit/credit lines.

### Migration sequence

1. Add Business/Branch/Register identity and membership tables; migrate current store into one synthetic test Business/Branch/Register fixture only.
2. Add nullable foreign keys to existing source-event tables; no historical financial classification backfill.
3. Require explicit register context for new register-originated events after the compatible UI/API release; old rows remain unattributed.
4. Add Refund, Adjustment and RegisterCashMovement source documents with idempotency, approval and audit.
5. Add journal schema and posting services only after source-event reconciliation tests pass.
6. Enable reports from source events with dual-run comparisons and reconciliation diffs before switching KPI consumers.

## 10. Security and authorization

RBAC (#372) must be default-deny and enforced server-side. Permission checks include business/branch/register scope, not only role labels.

Separate permissions for recording receipts, reversing receipts, editing financial documents, approving adjustments, requesting/approving/completing refunds, closing/reopening shifts, changing accounts, exporting sensitive reports and managing roles. High-risk operations require reason, audit, re-authentication and optionally a second approver.


## 10.1 Guided UX for non-accountants and accounting users

The product must expose one consistent financial truth through two levels of detail:

- **Operational mode:** plain-language tasks such as “ثبت دریافت”، “مانده قابل دریافت”، “اعتبار مشتری”، “برگشت دریافت” and “مغایرت نیازمند بررسی”. Avoid requiring cashiers or business owners to understand debit/credit terminology.
- **Accounting mode:** expose source document, tender/provider, account mapping, journal posting, allocation, reversal, effective/recorded timestamps, reconciliation status and audit details.
- Before a financial action, show a preview with source document, amount, current paid/remaining balance, tender, expected balance impact and whether the action changes cash, customer credit or only the invoice ledger.
- Never present “unreconciled legacy” as a confirmed debt or paid amount. Provide a separate queue with evidence status, reviewer, decision reason and source links.
- A receipt workflow should select a customer, show eligible open invoices and current balances, accept one or more allocations, distinguish allocated from unallocated amount, show the selected tender and shift, and require confirmation before posting.
- A refund workflow must show the original settlement, refundable remainder, prior refunds, tender/provider, actual return channel, approval status and effect on the current shift. Void and credit are separate choices.
- Every KPI should drill down to source documents and explain its date basis (invoice date versus collection/refund effective time).
- UI must remain Persian RTL, responsive and accessible; terminology, number formatting and currency display must follow the verified API Toman / UI Rial contract without changing the stored unit.
- Forms should use scenario-based labels and contextual explanations; advanced accounting details remain available without overwhelming an ordinary operator.

This UX contract is a design constraint for #360/#376/#363/#367/#373/#368, not a request to ship all screens in the ADR PR.

## 11. Test matrix

- Unpaid cash-intent invoice: invoiced amount is present; collected cash and expected cash remain zero.
- Immediate POS cash/card-reader: one confirmed tender event is counted once.
- Deferred invoice with partial cash/POS receipts: each receipt is counted in its actual tender and receipt shift.
- Multiple allocations in one receipt: receipt total counted once; invoice paid amounts follow allocation rows.
- Unallocated receipt: customer credit, not invoice collection double count.
- Snappfood and online gateway: separated from POS cash drawer; provider settlement time used.
- Reversed receipt: active collection/allocation excluded; reversal remains visible; not automatically labeled cash refund.
- Completed cash/card/gateway refund: reflected only after completion and under the correct tender.
- Old invoice received in a later shift: collection belongs to the later shift.
- Two registers open concurrently: no event leaks between shifts.
- Legacy event without register context: unattributed bucket.
- Same idempotency key/payload: replay; changed payload: conflict.
- Concurrent receipt/refund/adjustment attempts: no over-allocation or over-refund.
- Posted journal entries balance; retries do not duplicate; reversal links to original.
- Closed fiscal period rejects ordinary posting; authorized reopen is audited.

## 12. Proposed baseline decisions and remaining validation

The following baseline decisions are recommended for implementation planning. Statutory tax/accounting treatment and provider-specific refund capabilities still require specialist validation before live operation.

1. **Money unit:** current API/DB is integer Toman and default UI display is Rial (10:1). Preserve stored values; do not convert historical rows. The full audit must still check every report/export boundary before adding new conversion behavior.
2. **Currency:** current Otragh business remains single-currency IRT/Toman for the first implementation. Currency and scale metadata are explicit in new source documents; multi-currency posting is deferred until FX policy and reporting are approved.
3. **Timezone:** store event timestamps in UTC. Current restaurant business uses the existing Tehran business-day policy; a future Branch may override timezone, otherwise inherit Business timezone.
4. **Register requirement:** physical POS cash/card-reader sales and manual cash/POS receipts should require an explicit open register shift once the updated UI/API rollout is ready. During backward-compatible rollout, missing context is recorded as unattributed and excluded from any register's expected cash; no default register is inferred.
5. **Register attribution schema:** prefer nullable direct `register_shift_id` on direct Payment events, CustomerReceipt source documents, Refund events and RegisterCashMovement. Do not put shift linkage on child `manual_receipt` allocation Payment rows. If future mixed-tender receipts require multiple register events, introduce a dedicated collection-event table then.
6. **Revenue policy baseline:** invoice item value, discount, delivery/packaging/service fees and tax remain separate source amounts. Discounts reduce net sales; tax is a liability, not revenue; delivery/packaging treatment is configured by business policy. Returns/credit adjustments and cash refunds remain distinct documents.
7. **Refund policy:** a refund is not complete until actual return evidence is recorded. Manual cash/card refunds require operator/approver, reference/evidence and completed status; gateway refunds require provider-confirmed result. No live refund provider integration is enabled by this ADR.
8. **Invoice aggregate:** retain Order as the current restaurant sales/invoice aggregate. Evaluate a separate Invoice entity only when a new vertical requires quotes, multiple invoices, recurring/service invoices or a different fulfillment lifecycle.
9. **First vertical:** use the current restaurant/food-service deployment as the first industry pack over the shared core. Recipe/BOM, ingredients, yield, waste and COGS remain a restaurant pack and must not be hard-coded into the shared financial core.
10. **Statutory reports:** chart of accounts and tax reports must be validated for the target jurisdiction by a qualified accounting/tax specialist before the system is represented as statutory accounting software.



## 13. Acceptance and release boundary

This ADR is the accepted design baseline for #364. The source mapping, domain/event diagrams, logical API/DB inventory, migration/rollback strategy, KPI dictionary and regression invariants have been reviewed and recorded. Acceptance approves the architecture direction only; it does not mean an accounting ledger, refund workflow, adjustment service, RBAC or register attribution is implemented or deployed. Statutory tax treatment, provider-specific refund capability and any new currency/scale behavior require specialist validation before their respective implementation. Every implementation tranche requires its own issue/PR, exact-head quality, post-merge CI and Staging acceptance. Production and `deploy/production` remain FROZEN / NO TOUCH.
