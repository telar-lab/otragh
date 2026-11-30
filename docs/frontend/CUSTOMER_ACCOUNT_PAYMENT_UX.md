# Frontend — Customer Account, Invoice & Payment UX

**Tracking:** #83 · **Status:** First account-summary UI/API slice implemented in the current Develop feature branch; Staging QC and session remember policy remain pending.

## Screens
1. Customer account overview: total order count, active invoice value, ledger-confirmed paid amount and outstanding balance, plus a separate warning amount for historical POS tenders without ledger evidence. All figures come from `financial_summary`; never derive paid revenue from invoice totals.
2. Invoice list: stable ordering, filters, invoice total, date, payment method, payment status and fulfillment status.
3. Invoice detail: item/amount summary, payment attempts/history, provider reference when safe, allowed next action.
4. Gateway return: processing/verification state followed by a fresh API read; never trust query parameters as settlement proof.
5. Session: OTP login, remembered session as defined by server policy, explicit logout and expiry handling.

## State-to-copy contract
- unpaid: «پرداخت‌نشده»; pay button only when API says payable.
- initiating/redirected: «در حال انتقال / در انتظار نتیجه پرداخت»; prevent duplicate submit.
- unknown: «نتیجه پرداخت هنوز مشخص نیست؛ وضعیت را دوباره بررسی کنید»; no false success.
- paid: «پرداخت با موفقیت تأیید شد»; show receipt/reference and remove pay CTA.
- failed/cancelled/expired: accurate explanation; retry only if backend explicitly permits.
- review_required: «نیازمند بررسی»; do not show paid or invite unsafe retry.

Payment status and order fulfillment status must be separate badges/fields.

## Data freshness
Fetch authoritative account/order/payment resources on account entry, invoice detail open, route focus where applicable, and after gateway return. The current slice refreshes the customer financial summary after server payment-status verification. Invalidate affected customer/order/payment caches after successful API mutations. Local cache may support loading UX but must not be used as financial truth.

## Accessibility and responsive layout
RTL Persian, mobile-first invoice cards at narrow widths, desktop table at wider widths, clear loading/empty/error states, keyboard-accessible actions, no color-only status encoding.

## Session safety
No bearer token, OTP, cookie or session secret in localStorage/sessionStorage. Frontend uses server-managed cookie session/CSRF. On logout clear customer-specific in-memory/cache state and call server logout. A user switch must never reveal the previous customer's account or invoice data.

Legacy POS cash/card-reader invoices with no Payment ledger row show an unknown/reconciliation-required state, not Paid and not a customer debt balance.

## Frontend tests
Cover lifecycle badge mapping, pay CTA visibility, status refresh after return, stale-cache invalidation, duplicate submit prevention, invoice sorting/filtering, customer switch/logout cleanup and responsive empty/loading/error states.

## Customer payment actions — server-authorized retry

- Card-to-Card invoices never show the customer Zibal pay/retry action; payment continues through the operator-created public Card-to-Card link.
- The Online retry action is shown only when `can_retry_payment === true` in the latest customer order/status response.
- For pending, processing or unknown Online payments where retry is not safe, show status-check only. Never expose a second start action while an active/ambiguous reservation exists.
- Refresh payment status, paid/remaining amounts and retry eligibility when invoice detail opens and after gateway return. A missing retry flag is false.

---



## Develop implementation update — customer invoice payment history — 2026-11-30

- Expanded Online invoice details load the current payment snapshot from the authenticated payment-status API.
- The history panel shows current payment state, invoice amount, verified paid amount, remaining amount, and chronological payment attempts, with retryable error/loading states.
- Attempt labels distinguish provider request creation (`redirected`), final Verify (`verified`), Inquiry/Reconcile (`processing` when provider says paid but Verify is still required), and `unknown` / `review_required` states.
- No payment action is initiated by opening the history panel. The component performs a read-only status request and provides a manual refresh control.


## Payment history refresh and action synchronization — 2026-11-30

- Opening or refreshing the Online invoice payment-history panel must update the parent invoice's payment status, paid amount, remaining amount and server-provided retry eligibility.
- The account summary refreshes from the customer profile API after the authoritative payment snapshot is received.
- If the server reports `paid`, the expanded invoice must immediately remove both retry and status-check payment actions without requiring the customer to close/reopen the invoice.
- This remains read-only; opening history never starts a payment.
