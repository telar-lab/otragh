# Backend — Customer Account, Payment & Session Invariants

**Tracking:** #83 (related #26, #37, #43, #82) · **Status:** Specification; implementation pending.

## Payment authority
Payment ledger + PaymentService are authoritative. Only exact-amount server-side provider Verify can settle. Browser redirect/query parameters are never authoritative. Keep Request/Verify/Inquiry HTTP outside outer DB-only atomic transactions; use short locked transactions for persistence/settlement.

## API contract expectations
Customer authenticated endpoints must enforce order/payment ownership. Account and invoice resources should expose, as appropriate: order/invoice identifiers and dates; total amount and currency/unit convention; payment status separate from order fulfillment status; verified paid amount and remaining amount; payment method and safe transaction reference; whether payment/retry is currently allowed; safe history/status metadata without merchant secrets or internal notes.

Use existing routes/contracts and avoid a parallel payment architecture. Update docs/backend/API_CONTRACT.md and docs/backend/openapi.yaml only when actual implementation changes the contract.

## Aggregate semantics
Audit Customer.total_orders and Customer.total_spent. Define whether each is order count/value or captured money. Keep verified settled amount, outstanding balance and refund amount separate. Settlement callback and reconciliation must update aggregates exactly once under concurrency/replay. Do not mutate historical totals until all creation, edit, cancel, settlement and refund paths are traced and tested.

## Payment-link behavior
A paid/non-payable invoice must return a non-payable link status and no start-payment capability. Public responses must not include customer name, phone, address, email or internal notes.

## Session behavior
Inspect Sanctum guard, session driver, OTP login, session regeneration, CSRF, cookie secure/httpOnly/sameSite, lifetime, expire-on-close, idle/absolute timeout and logout revocation. A remember-me policy must be explicit, bounded and server-managed. Never place bearer tokens, OTPs, cookies or session secrets in Web Storage.

## Backend tests
Ownership/IDOR, exact amount, duplicate callback, late callback, concurrent settlement, payment-link disabled after paid, aggregate idempotency, stale retry rejection, session regeneration/revocation, remember window expiry and customer isolation.
