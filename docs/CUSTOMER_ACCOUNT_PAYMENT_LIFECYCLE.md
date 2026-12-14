# Customer Account, Invoice & Payment Lifecycle

**Status:** Core implementation and regression slices merged to Develop; owner-led Staging QC pending  
**Tracking:** GitHub Issue #83  
**Date:** 2026-11-30  
**Release path:** develop → deploy/staging → owner QC → explicit owner approval → production

## Purpose
Ensure a verified payment is reflected consistently across invoice, order, customer account, payment history, payment link and financial reports. A customer must never be prompted to pay an already-settled invoice.

## Source of truth
The server-side Payment ledger and PaymentService settlement result are authoritative. Browser redirects, callback query parameters and cached frontend state are not proof of payment. Paid requires successful server-side provider verification for the exact expected amount.

Provider HTTP requests (Request, Verify, Inquiry) must remain outside an outer database-only atomic transaction. Use short database transactions with row locks for reservation, settlement and aggregate updates.

## Lifecycle
| State | Meaning | Customer UX |
|---|---|---|
| unpaid | No verified settlement | Show amount and pay action only if backend says payable |
| initiating | Payment start request in progress | Disable duplicate start; show progress |
| redirected/pending | Provider session started, result not final | Explain awaiting confirmation |
| unknown | Timeout/inconclusive response | No false success; safe status refresh/reconciliation |
| paid | Server-side Verify succeeded for exact amount | Receipt/reference; remove pay action |
| failed | Definitive failure | Explain failure; retry only if backend permits |
| cancelled/expired | Attempt/order no longer payable | Explain state; no stale action |
| review_required | Amount/status/collision requires human review | Do not settle or invite another payment automatically |
| refunded | Approved refund recorded | Show refund ledger only after refund policy/capability approval |

## Customer account consistency
Keep separate concepts: order count and order value; verified captured/settled amount; outstanding amount; refunded amount; payment-attempt totals. Audit current semantics and update paths for Customer.total_orders and Customer.total_spent before changing them. Do not count an unpaid online order as cash received. All aggregate changes must be idempotent and consistent with callback/reconciliation replay.

## Invoice list and detail
Show order number, date, summary/items, total amount, payment method, order fulfillment status and payment status separately. List/detail/filter must agree with the ledger. Refresh from API on account entry, invoice navigation and gateway return. A Paid invoice must have no active payment link or retry CTA.

## Payment link lifecycle
Public link status is server-derived. Paid, expired, disabled or otherwise non-payable invoices must not present an actionable pay control. Public endpoints must not expose customer PII or internal notes.

## Session continuity
Review OTP authentication, Sanctum/session issuance, CSRF, cookie flags, session lifetime, frontend bootstrap and logout. Keep a customer signed in across normal navigation and reloads. Browser-restart persistence may be enabled only through a defined remember policy and safe server-managed revocable cookie/session. Enforce idle and absolute expiry, explicit logout/revocation, shared-device isolation and customer ownership. Never persist bearer tokens, OTPs, cookies or auth secrets in localStorage/sessionStorage.

## Frontend responsibilities
- Display lifecycle states distinctly and accessibly in Persian RTL.
- Treat API state as authoritative; re-fetch after gateway return and when opening account/invoice pages.
- Avoid stale optimistic Paid state.
- Hide payment/retry action when API says invoice is settled or not payable.
- Show a non-misleading processing/unknown state during asynchronous verification.
- Keep order fulfillment status separate from payment status.

## Backend responsibilities
- Preserve existing PaymentProvider/PaymentService architecture.
- Enforce customer ownership on every order/payment endpoint.
- Return authoritative payment status, paid amount, remaining amount and allowed actions.
- Make callback, Verify and reconciliation settlement idempotent.
- Update customer aggregates and reports once only.
- Ensure public payment links cannot be used to view private account data.
- Keep provider HTTP outside the outer database-only transaction.

## Required regression scenarios
1. Unpaid invoice is payable and amount is correct.
2. Start payment disables duplicate starts and returns a safe redirect.
3. Browser return never marks Paid by URL parameter.
4. Verified exact-amount success updates all views once.
5. Paid invoice has no active payment link/action.
6. Failure, cancellation, expiry, timeout, unknown and review_required are distinct.
7. Duplicate/late callback and reconciliation do not double-settle or double-count.
8. Customer A cannot access Customer B invoice/payment/account.
9. Invoice list/detail, customer summary, history, dashboard and reports agree.
10. Session persists across navigation/reload and approved remember window; logout/expiry/revocation work.
11. Shared-device login switch never leaks previous customer's state.
12. No auth secrets or unnecessary PII in Web Storage/logs.

## Release evidence
CI success is not Staging verification. Record exact source SHA, package SHA, workflow run, QC case, actor/time, PASS/FAIL/BLOCKED/NOT RUN and sanitized evidence. No real payment/SMS. Production is blocked until explicit owner approval.


## Develop implementation update — customer payment-status and retry slice

- Added authenticated `GET /api/v1/orders/{order}/payment-status`, scoped through the existing order ownership policy. It returns a ledger snapshot only; it does not trust callback query parameters or initiate provider requests.
- Customer order list and detail now expose server-derived `can_retry_payment`; detail also returns paid amount, remaining amount and legacy POS reconciliation state.
- Retry eligibility is false for Card-to-Card, paid/cancelled/voided orders, active/ambiguous reservations and review-required payment states. The UI offers status-check for unresolved online attempts and a retry action only when the server explicitly allows it.
- Card-to-Card invoices do not show the customer Zibal action; their payment continues through the operator-created Card-to-Card payment link.
- This is a Develop implementation slice, not full Issue #83 completion. Invoice detail history polish, session remember policy, full Staging owner QC and remaining acceptance checks are still open.

---


## Develop implementation update — invoice payment history — 2026-11-30

- Customer invoice detail now includes a payment-history panel that fetches the authenticated `/api/v1/orders/{order}/payment-status` snapshot when the invoice is expanded.
- The panel displays server-derived current payment state, invoice total, verified paid amount, remaining amount (or an explicit reconciliation-required label), and payment attempts in reverse chronological order.
- Payment attempt records include `attempt_type` (`request`, `verify`, `reconcile`) and a normalized status. A successful Request is only `redirected`; a successful Reconcile/Inquiry whose provider state is `paid` remains `processing`; only a successful Verify is `verified` and receives `verified_at`.
- Request authority is not exposed as a customer-facing reference number. Provider errors, credentials, raw metadata and card data are not returned by this history representation.
- Regression coverage asserts Request → Reconcile → Verify semantics. Session remember-window policy remains unapproved and unchanged. PR #91 is merged to Develop at `cad8eaeba2fa562ba2ba51b58f68baa50b7c4f96`; no Staging/Production or live payment/SMS activity occurred.


## Develop implementation update — synchronize payment history with invoice actions — 2026-11-30

- When the expanded invoice payment-history panel loads or is manually refreshed, its authoritative payment snapshot is propagated to the parent customer account state.
- The invoice's payment badge and retry/status actions now derive from the same fresh server response as the history panel. A newly paid invoice therefore immediately suppresses any stale retry action.
- The customer financial summary is refreshed after the payment snapshot read. This is a read-only synchronization; it does not initiate a payment or change session behavior.


## Payment-link synchronization after external settlement — Develop regression — 2026-11-30

- Public-link reads must reconcile the link against the order's authoritative Payment ledger, even when the successful payment was initiated through the customer's normal checkout rather than through that link.
- If the invoice is settled, the public response must report `link_status=paid`, `payment_status=paid` and the ledger-derived `paid_amount`; the link's active order reservation is cleared and the public payment page resolves to a non-payable Paid state.
- The admin payment-link endpoint must report the settled invoice amount and must not allow a second link to be created.
- This regression is covered with a local Payment ledger fixture; no real provider request is made.


## Customer ownership and shared-device session switch — Develop regression — 2026-11-30

- Customer A may list and read only A's orders and payment-status snapshots. Attempts to read Customer B's order detail or payment-status endpoint must be denied.
- After A logs out and the same browser authenticates as B, the orders list and payment-status resources must contain only B's data; A's resources remain denied.
- Frontend account-scoped state (orders, addresses, financial summary, expanded invoice/detail loading/errors, payment verification/retry state, profile/address fields, checkout terms and idempotency key) is reset when the authenticated customer identity changes or logs out.
- This regression does not change session lifetime, browser-restart persistence, cookie flags or remember policy.


## Active payment link access from customer account — owner requirement 2026-12-14

- Customer purchase history must expose an active, unexpired payment link for the customer's own unpaid invoice when a valid Otragh payment link already exists. Deleting the original SMS must not remove the customer's access path.
- The customer account must fetch this link through an authenticated, ownership-checked API. Never expose another customer's token, payment attempts, or private details.
- Do not show an actionable link when the invoice is paid, cancelled/voided, expired, disabled, amount-changed, or blocked by a pending card-to-card review. Unknown/pending gateway state must remain distinct from failed and paid.
- After a successful payment, the public payment page and customer account must refresh from authoritative server status; browser return parameters alone never prove payment.
- Implementation and acceptance are tracked by Issue #83; no live payment/SMS is part of development CI.

## Invoice edit policy — owner requirement 2026-12-14

- Every invoice must have a reasoned correction path; the UI must not silently disable all editing.
- Non-financial metadata/source corrections may be made with reason, optimistic version control and audit, even after settlement, without changing invoice totals or Payment ledger rows.
- Financial changes to a settled invoice require a separate immutable adjustment/credit/debit record and customer balance reconciliation. Until Issue #270 is implemented, do not claim that paid-item/amount adjustments are available and do not mutate historical Payment rows.
