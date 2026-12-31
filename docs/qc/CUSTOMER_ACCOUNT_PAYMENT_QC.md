# Staging QC — Customer Invoice, Payment & Session

**Tracking:** #83 · **Status:** First API/UI slice merged to Develop via PR #87; full CI passed; Staging QC and remaining invoice/session lifecycle work pending; no Staging PASS implied.

| QC | Scenario | Expected |
|---|---|---|
| CUST-PAY-01 | Open unpaid invoice | Correct amount/status; pay only if API permits |
| CUST-PAY-02 | Start online payment | Processing state; no duplicate start |
| CUST-PAY-03 | Return from gateway before Verify | Still pending/unknown; URL parameters ignored |
| CUST-PAY-04 | Sandbox Verify exact amount | Invoice/order/account/history updated once |
| CUST-PAY-05 | Open paid invoice/link | No active payment/retry action |
| CUST-PAY-06 | Failed/cancelled/expired | Correct state; retry only if allowed |
| CUST-PAY-07 | Timeout/unknown | No false success; safe status refresh |
| CUST-PAY-08 | Duplicate/late callback | No double settlement or aggregate update |
| CUST-PAY-09 | Amount mismatch | Review required; not Paid |
| CUST-INV-01 | Invoice list/detail/filter | Consistent status, amount and ordering |
| CUST-ACC-01 | Account summary/history/reports | Reconciles to authoritative ledger |
| CUST-SEC-01 | Customer A attempts Customer B resource | Denied/not found; no data leak |
| CUST-SES-01 | Navigate/reload | Session remains valid under policy |
| CUST-SES-02 | Browser restart | Session persists only within approved remember window |
| CUST-SES-03 | Logout/back/reload | Server session revoked; account data cleared |
| CUST-ACC-02 | Online invoice before Verify | payment_status remains redirected/pending; paid_amount=0; outstanding equals invoice value |
| CUST-ACC-03 | Exact-amount sandbox Verify | invoice list becomes paid; paid_amount updates once; remaining=0; account summary refreshes |
| CUST-ACC-04 | Card-to-card pending then admin approval | pending review is not paid; authorized approval adds one paid ledger row and refreshes summary |
| CUST-ACC-05 | Legacy POS cash/card-reader with no Payment row | status unknown; payment_reconciliation_required=true; no false paid amount or customer debt; amount shown separately for reconciliation |
| CUST-SES-04 | Switch customer on shared device | No cross-customer state leakage |

For each case record exact Staging source/package SHA, time/role, PASS/FAIL/BLOCKED/NOT RUN and sanitized evidence. Use Sandbox/mock only; no real payments or SMS. CI success does not equal live Staging PASS.

## Customer payment status endpoint and retry safety — Develop QC

- [ ] Authenticated customer can read own `/api/v1/orders/{id}/payment-status`.
- [ ] A different customer receives 403 for another customer's payment-status endpoint.
- [ ] Online invoice with no payment attempt returns ledger-derived pending/unpaid state and `can_retry_payment=true`.
- [ ] Card-to-Card invoice returns `can_retry_payment=false`; customer UI does not show Zibal retry.
- [ ] Paid invoice returns `can_retry_payment=false`, paid amount and zero remaining amount; no pay CTA is shown.
- [ ] Active/ambiguous provider reservation returns `can_retry_payment=false`; status-check may be shown but retry is hidden.
- [ ] Failed terminal Online attempt with no active reservation may return `can_retry_payment=true`.
- [ ] Invoice detail refresh updates payment state and retry eligibility; stale cached CTA is removed.
- [ ] Callback query parameters alone never change payment state.

## ادامه پرداخت از حساب مشتری — بروزرسانی ۳۱ دسامبر ۲۰۲۶

- [ ] فاکتور آنلاین با Payment فعال و تازه، در `GET /api/v1/orders` و `GET /api/v1/orders/{id}/payment-status` مقدار `can_continue_payment=true` و `can_retry_payment=false` دارد.
- [ ] دکمهٔ «ادامه پرداخت» در حساب مشتری همان Payment فعال را بازمی‌گرداند (HTTP 200) و تعداد Payment و PaymentAttempt تغییری نمی‌کند.
- [ ] Payment فعال کهنه (بیش از ۳۰ دقیقه از `request_completed_at`) دیگر `can_continue_payment` ندارد؛ دکمهٔ ادامه پنهان است و تلاش مستقیم 409 می‌گیرد.
- [ ] فاکتور پرداخت‌شده، لغوشده، باطل‌شده یا Card-to-Card هیچ‌گاه دکمهٔ «ادامه پرداخت» ندارد.
- [ ] مشتری دیگر برای خواندن یا ادامهٔ پرداخت این فاکتور 403 می‌گیرد.

Use fake/sandbox provider fixtures only. No real payment or SMS operation.

---



## Payment history → invoice action synchronization — Develop regression

- [ ] Open an Online invoice with a retry action, then have the server ledger transition it to Paid.
- [ ] Refresh the payment-history panel; verify the parent invoice payment badge and account summary update from the same server snapshot.
- [ ] Confirm the retry and status-check payment actions disappear immediately without closing/reopening the invoice.
- [ ] Confirm opening or refreshing history does not create a Payment, PaymentAttempt, payment link or SMS.


## Customer session continuity — automated regression

- [ ] OTP login returns a customer session.
- [ ] A separate follow-up `GET /api/v1/me` authenticates the same customer through the first-party session.
- [ ] `POST /api/v1/auth/logout` returns `logged_out=true`.
- [ ] A subsequent `GET /api/v1/me` returns 401, proving server-side invalidation.
- [ ] Do not change session lifetime, browser-close behavior, cookie scope or remember-window policy without explicit owner approval.


## Public payment-link synchronization after external settlement — Develop regression

- [ ] Create an active public payment link for an unpaid Online invoice.
- [ ] Settle the invoice through the normal customer checkout path (not through the public link) using a verified sandbox/fake Payment ledger row.
- [ ] Open/refresh the old public link; it must report `link_status=paid`, `payment_status=paid` and the ledger-derived paid amount.
- [ ] Confirm the public payment page does not offer a pay/retry action.
- [ ] Confirm the link's `active_order_id` is cleared.
- [ ] Confirm the admin link endpoint reports the invoice as paid, remaining amount zero and `can_create_link=false`.
- [ ] No second link is created; no real provider call or SMS is performed.


## Customer A → logout → Customer B shared-device isolation — Develop regression

- [ ] Login as Customer A with OTP; verify only A's orders are listed.
- [ ] A can read A's invoice/payment-status endpoint.
- [ ] A receives 403 when requesting B's order detail or payment-status endpoint.
- [ ] Logout; verify `/api/v1/me` returns 401.
- [ ] In the same browser session, login as Customer B with OTP.
- [ ] Verify B's order list contains only B's orders and B can read B's payment-status endpoint.
- [ ] Verify B receives 403 for A's order detail and payment-status endpoint.
- [ ] Verify the previous customer's expanded invoice, profile/address fields, payment spinner/errors and checkout terms are cleared when the identity changes.
- [ ] Do not change session lifetime or remember-window policy as part of this test.
