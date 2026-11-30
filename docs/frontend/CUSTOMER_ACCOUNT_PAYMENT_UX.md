# Frontend — Customer Account, Invoice & Payment UX

**Tracking:** #83 · **Status:** Specification; implementation pending.

## Screens
1. Customer account overview: order count, settled amount, outstanding balance and latest refresh time, each backed by API semantics.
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
Fetch authoritative account/order/payment resources on account entry, invoice detail open, route focus where applicable, and after gateway return. Invalidate affected customer/order/payment caches after successful API mutations. Local cache may support loading UX but must not be used as financial truth.

## Accessibility and responsive layout
RTL Persian, mobile-first invoice cards at narrow widths, desktop table at wider widths, clear loading/empty/error states, keyboard-accessible actions, no color-only status encoding.

## Session safety
No bearer token, OTP, cookie or session secret in localStorage/sessionStorage. Frontend uses server-managed cookie session/CSRF. On logout clear customer-specific in-memory/cache state and call server logout. A user switch must never reveal the previous customer's account or invoice data.

## Frontend tests
Cover lifecycle badge mapping, pay CTA visibility, status refresh after return, stale-cache invalidation, duplicate submit prevention, invoice sorting/filtering, customer switch/logout cleanup and responsive empty/loading/error states.
