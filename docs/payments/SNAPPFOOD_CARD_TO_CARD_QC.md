# Snappfood POS Card-to-Card — Staging QC Runbook

**Applies to:** ADR-019, Issue #31, Issue #130, Release Gate #33  
**Environment:** Staging only  
**Production:** FROZEN / NO TOUCH

## Objective

Verify that a Snappfood POS card-to-card tender is not treated as collected money until an authorized admin independently confirms receipt. The test uses isolated synthetic Staging data only. Do not make a real bank transfer for this QC unless the owner explicitly authorizes a separate controlled test.

## Preconditions

- PR #131 is merged and the exact staged package SHA is verified through Issue #33.
- The package's `release.json`, `/up` and `/api/v1/meta` identify the expected release.
- Read-only release-scoped DB preflight has passed and owner approval is recorded against the exact `deploy/staging` SHA.
- Use a dedicated test customer and synthetic POS order; do not use a real customer/order.
- Use the Staging admin account. No Production credentials, DB, or services.

## QC sequence

### 1. Create an unreconciled order

Create a POS order with:
- Snappfood customer flag enabled;
- payment method = `card_to_card`;
- a known non-zero invoice total.

Expected:
- order creation succeeds;
- no Payment row with `status=paid` is created;
- Admin API returns `payment_status=unknown` and `payment_reconciliation_required=true`;
- UI badge says «در انتظار بررسی کارت‌به‌کارت» and offers «تأیید واریز» only for this server-refreshed state;
- gross sales/order totals include the order, but collected payment totals and `payments.by_method.card_to_card` do not.

### 2. Verify edits do not settle

Edit notes or invoice details and save. Re-selecting `card_to_card` is not a confirmation action.

Expected:
- order remains unreconciled;
- no Paid Payment is created;
- collected totals remain unchanged.

### 3. Validate rejection paths

Using isolated test orders:
- submit an amount lower or higher than the exact current invoice total: expect HTTP 422 and no Payment;
- attempt confirmation as a customer/non-admin: expect HTTP 403 and no Payment;
- attempt confirmation for a cancelled/voided or non-Snappfood/non-POS order: expect HTTP 422 and no Payment;
- submit without `Idempotency-Key`: expect HTTP 422.

### 4. Confirm a synthetic, independently verified transfer

Only after the owner-approved Staging test evidence is available, use the «تأیید واریز» action. Enter:
- exact current invoice total;
- a meaningful review reason;
- optional non-sensitive synthetic bank reference (never a card number, password, OTP or receipt image).

Expected:
- API returns `payment_status=paid`, `paid_amount=invoice total`, `remaining_amount=0`;
- exactly one Paid Payment exists with `provider=card_to_card` and `request_state=manual_settled`;
- exactly one successful `PaymentAttempt` of type `reconcile` exists;
- exactly one AuditLog event `payment.pos_card_to_card_confirmed` records the actor and action;
- collected card-to-card totals increase exactly once.

### 5. Verify replay and duplicate protection

- Retry the exact request with the same Idempotency-Key and identical payload: the original response is replayed; no second Payment or AuditLog is created.
- Reuse the same key with a different payload: expect HTTP 409.
- Retry with a new key after successful settlement: expect HTTP 422 because a Payment already exists; no second Payment is created.

### 6. Verify concurrency

The CI MySQL/InnoDB gate runs two independent workers against the same order. Exactly one confirmation must succeed; the other must be rejected after acquiring the order lock. Final state must contain one Paid Payment, one reconcile PaymentAttempt and one AuditLog event.

## Evidence to attach to Issue #31 / #33

- staged package SHA and runtime identity;
- order ID/number (synthetic only);
- API response status and the three payment fields;
- before/after paid totals by method;
- Payment, PaymentAttempt and AuditLog counts/IDs;
- rejection status codes;
- CI run URL and MySQL concurrency result.

Do not attach customer PII, bank account details, card numbers, credentials, OTPs, receipt images or secrets.

## Safety boundary

- No real-money transfer, Zibal real transaction, refund, settlement, SMS send or customer campaign.
- No Production DB access, data mutation, migration, historical backfill or ledger correction.
- Existing legacy Paid rows remain unchanged; read-only investigation is tracked separately in Issue #132.
- Any deviation requires separate owner approval. Production remains FROZEN / NO TOUCH.
