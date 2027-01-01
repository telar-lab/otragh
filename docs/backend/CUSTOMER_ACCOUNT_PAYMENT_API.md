# Backend — Customer Account, Payment & Session Invariants

**Tracking:** #83 (related #26, #37, #43, #82) · **Status:** Implementation in progress; ledger-derived customer summary and invoice-list payment state are in the current Develop feature branch. Staging QC and session-policy work remain pending.

## Payment authority
Payment ledger + PaymentService are authoritative. Only exact-amount server-side provider Verify can settle. Browser redirect/query parameters are never authoritative. Keep Request/Verify/Inquiry HTTP outside outer DB-only atomic transactions; use short locked transactions for persistence/settlement.

## API contract expectations
Customer authenticated endpoints must enforce order/payment ownership. Account and invoice resources should expose, as appropriate: order/invoice identifiers and dates; total amount and currency/unit convention; payment status separate from order fulfillment status; verified paid amount and remaining amount; payment method and safe transaction reference; whether payment/retry is currently allowed; safe history/status metadata without merchant secrets or internal notes.

Use existing routes/contracts and avoid a parallel payment architecture. Update docs/backend/API_CONTRACT.md and docs/backend/openapi.yaml only when actual implementation changes the contract.

## Implemented API slice — customer financial summary

`GET /customer/profile` now includes `financial_summary`:
- `currency`: `IRT`.
- `order_count`: all customer orders, including cancelled/voided history.
- `order_value`: invoice value for non-cancelled/non-voided orders.
- `paid_amount`: amounts represented by `payments.status=paid` in the Payment ledger.
- `outstanding_amount`: active invoice balance where payment evidence exists or the order is not a legacy POS tender awaiting reconciliation. Deferred (credit) invoices with `orders.settlement_terms=deferred` are always shown here until a receipt is allocated.

## Manual receipts (admin)

- `GET /api/v1/admin/customers/{customer}/receipts` lists immutable receipts, their invoice allocations, `allocated_total` and `unallocated_credit`.
- `POST /api/v1/admin/customers/{customer}/receipts` records one receipt (`amount`, `tender`, optional `reference`, `note`, `received_at`, `idempotency_key`) and allocates it to one or more invoices (`allocations[]`).
- Every allocation writes a paid `payments` row with `provider=manual_receipt`; the receipt itself is never edited or deleted. Allocation is rejected when it exceeds the invoice remaining balance, belongs to another customer, or targets a cancelled/voided invoice.
- A repeated `idempotency_key` for the same customer returns the existing receipt instead of creating a second one.
- Partial receipts are allowed; the unallocated part is reported as customer credit and is not counted as paid invoice revenue.
- `legacy_pos_unreconciled_amount`: historical POS cash/card-reader invoice value with no Payment ledger row. This is neither counted as verified paid revenue nor exposed as customer debt until separately reconciled.
- `aging`: remaining balance of active invoices bucketed by invoice age (`age_0_30`, `age_31_60`, `age_61_90`, `over_90`). No due-date policy is approved, so this is an age report, not an overdue claim.

### Receipt reversal and legacy preview

- `POST /api/v1/admin/customers/{customer}/receipts/{receipt}/reverse` with `reason` (3..500) reverses a receipt without deleting it. The receipt and its allocations keep their rows and get `reversed_at`; the paid `manual_receipt` Payment rows move to `status=reversed`, so every paid-balance calculation excludes them. Repeating the call returns `reversed=false` and changes nothing.
- The ledger is never rewritten: `amount` and `paid_at` stay unchanged, and the reversed status is the audit event together with the actor and reason.
- `GET /api/v1/admin/customers/{customer}/legacy-unreconciled` is a read-only preview of POS cash/card-reader (and legacy Snappfood card-to-card) invoices without a paid Payment row. It returns `items`, `totals {count, amount}` and `read_only=true`. It does not backfill or mark anything paid or owed.

## Customer statement (admin) — #368

- `GET /api/v1/admin/customers/{customer}/statement` returns a read-only chronological statement with a running balance for one customer.
- Debit events: active non-cancelled/non-voided invoices (at `created_at`) and completed refunds (at `refunded_at`). Credit events: manual receipts (at `received_at`), receipt reversals as a debit event (at `reversed_at`), and paid payments not linked to a receipt allocation. Receipt allocations are represented by their receipt event only and are never counted twice.
- Filters: `from`/`to` as `YYYY-MM-DD` with inclusive Asia/Tehran day boundaries, `event_type` (`invoice|payment|receipt|receipt_reversal|refund`), `status`, `document` (case-insensitive reference/description match), `page` and `per_page` (max 100, default 50).
- Display filters (`event_type`, `status`, `document`) affect only which event rows are returned. `opening_balance`, `debit_total`, `credit_total`, each visible event's `balance_after`, and `closing_balance` are calculated from every ledger event in the selected date range; filtering must never change the actual customer balance.
- Response: `summary` (order_value, paid_amount, outstanding_amount, customer_credit, refunded_amount, receipts_reversed_amount, legacy_unreconciled_amount, net_balance), `opening_balance`, `debit_total`, `credit_total`, `closing_balance`, `events[]` with `occurred_at`, `type`, `description`, `document_type`, `document_id`, `reference`, `debit`, `credit`, `balance_after`, `status`, `tender`, and source IDs; `legacy_unreconciled` preview; `read_only=true`. `meta` has `page`, `per_page`, `total`, `last_page`.
- `net_balance = order_value - legacy_unreconciled_amount + refunded_amount - paid_amount - customer_credit`, matching the sum of all statement events. Legacy unreconciled POS tenders stay outside the balance. Opening balance reconciles a date-filtered range to the all-time balance.

`GET /orders` customer invoice summaries now include `payment_status`, `paid_amount`, `remaining_amount` and `payment_reconciliation_required`. For historical POS cash/card-reader orders with no Payment row, the status is `unknown`, remaining amount is null, and reconciliation is explicitly flagged. A payment method alone is never treated as proof of settlement.

The legacy `customers.total_spent` field remains unchanged and is not the source of truth for this financial summary. No historical totals are rewritten or backfilled in this slice. Online paid state still requires exact-amount server-side Verify; card-to-card still requires authorized approval.

## Aggregate semantics
Audit Customer.total_orders and Customer.total_spent. Define whether each is order count/value or captured money. Keep verified settled amount, outstanding balance and refund amount separate. Settlement callback and reconciliation must update aggregates exactly once under concurrency/replay. Do not mutate historical totals until all creation, edit, cancel, settlement and refund paths are traced and tested.

## Payment-link behavior
A paid/non-payable invoice must return a non-payable link status and no start-payment capability. Public responses must not include customer name, phone, address, email or internal notes.

## Session behavior
Inspect Sanctum guard, session driver, OTP login, session regeneration, CSRF, cookie secure/httpOnly/sameSite, lifetime, expire-on-close, idle/absolute timeout and logout revocation. A remember-me policy must be explicit, bounded and server-managed. Never place bearer tokens, OTPs, cookies or session secrets in Web Storage.

## Backend tests
Ownership/IDOR, exact amount, duplicate callback, late callback, concurrent settlement, payment-link disabled after paid, aggregate idempotency, stale retry rejection, session regeneration/revocation, remember window expiry and customer isolation.

## Customer payment-status and retry eligibility endpoint

`GET /api/v1/orders/{order}/payment-status` requires an authenticated customer session and order ownership. It returns the latest ledger snapshot only; it does not trust callback query parameters or initiate provider requests.

Response fields: `order_id`, `order_number`, `order_status`, `payment_method`, `payment_status`, `total_amount`, `paid_amount`, `remaining_amount` (nullable for unreconciled legacy POS tenders), `currency`, `can_retry_payment`, `latest_payment`, and sanitized `attempts`.

`can_retry_payment` is server-authoritative. It is false for Card-to-Card, paid, cancelled, voided, active/ambiguous payment reservations and review-required payment states. The customer UI may show a new Online payment action only when this flag is explicitly true. When false and the payment is pending/processing/unknown, the UI may offer a status check but must not start another attempt.

Customer invoice list and detail resources expose `can_retry_payment`; detail also returns paid/remaining amounts and reconciliation status. Cross-customer access returns 403.

## ادامه پرداخت از حساب مشتری — ۳۱ دسامبر ۲۰۲۶

- پاسخ‌های `GET /api/v1/orders`، `GET /api/v1/orders/{order}` و `GET /api/v1/orders/{order}/payment-status` اکنون فیلد `can_continue_payment` دارند.
- مقدار `true` فقط وقتی است که یک Payment فعال با وضعیت `Redirected`، مبلغ برابر با مبلغ فاکتور، لینک تغییر مسیر معتبر و نشست تازه (کمتر از ۳۰ دقیقه از `request_completed_at` و `expires_at` در آینده) برای همان سفارش وجود دارد و سفارش پرداخت‌شده/لغوشده/باطل‌شده نیست.
- UI حساب مشتری در این حالت دکمهٔ «ادامه پرداخت» را روی همان مسیر احراز هویت‌شدهٔ `POST /api/v1/orders/{order}/payments` با `Idempotency-Key` تازه نشان می‌دهد. سرور همان Payment فعال را برمی‌گرداند (HTTP 200 با `next_action.type=redirect`) و پرداخت یا PaymentAttempt دوم ساخته نمی‌شود.
- Payment فعال کهنه یا مبهم (`can_continue_payment=false` و `can_retry_payment=false`) فقط مسیر «بررسی پرداخت» دارد؛ سرور آن را منقضی یا باطل نمی‌کند و تلاش برای شروع دوباره 409 می‌گیرد.
- `can_continue_payment` هرگز برای فاکتور Card-to-Card، پرداخت‌شده، لغوشده یا باطل‌شده true نیست؛ دسترسی مشتری دیگر با 403 رد می‌شود.

## وضعیت پرداخت جزئی — ۳۱ دسامبر ۲۰۲۶ (#363)

- `payment_status` در پاسخ‌های سفارش/فاکتور مدیر و مشتری و `payment-status` اکنون از مجموع Paymentهای `status=paid` محاسبه می‌شود: `paid_amount=0` وضعیت قبلی را نگه می‌دارد، `0 < paid_amount < total_amount` مقدار `partially_paid` و `paid_amount >= total_amount` مقدار `paid` می‌دهد.
- `paid_amount` و `remaining_amount` همان مقادیر دفترکل هستند؛ یک پرداخت ثبت‌شده هرگز کل فاکتور را `paid` نشان نمی‌دهد.
- قفل ویرایش مالی (`isInvoiceEditable=false`) برای فاکتور دارای هر پرداخت قطعی، از جمله پرداخت جزئی، حفظ می‌شود.

---

