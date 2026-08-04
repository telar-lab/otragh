# Handoff: Phase 4 — Admin Order Management (Slice A only — Phase 4 NOT complete)

> **Do not read this as “Phase 4 done.”** Only the admin-orders slice is implemented.
> SMS.ir live OTP, Zarinpal, dashboard, customers CRUD, reports/shifts, etc. are still open.

## What was fixed in the follow-up session

1. **Failing test** `test_customer_cannot_access_admin_order_endpoints` (401 vs 403):
   Prior admin HTTP + Sanctum cookies left `actingAs(customer)` unauthenticated.
   Fix: seed order via `Order::query()->create()`, assert as customer first.
2. Quality gates green for this slice (see below).
3. Docs corrected to stop overstating Phase 4 completion.

## Quality gates (verified for this slice)

| Gate | Result |
|---|---|
| `AdminOrderManagementTest` | 5/5 |
| Full `php artisan test` | 64/64 |
| Pint / PHPStan / `ops/ci/test-backend-quality.sh` | passed |

## Implemented in this slice only

- Routes: `GET/POST /admin/orders`, `GET /admin/orders/{order}`,
  `POST .../transitions`, `POST .../void`, `GET .../invoice`
- Migration: `voided_at`, `void_reason`, `refund_method`
- Enum: `OrderStatus::Voided`
- **Deferred even within orders:** `PATCH /admin/orders/{order}` edit/reprice

## Explicitly NOT done (Phase 4 remainder)

- SMS.ir live OTP (`SmsIrProvider` still throws; driver remains `fake`)
- SMS campaigns / webhooks
- Zarinpal
- Dashboard, admin customers, shifts/Z-reports, reports/exports, audit-log API
- Delivery callbacks, payment reconciliation

## Next steps

1. Owner reviews admin-orders diff; approve **commit** (not “Phase 4 complete”).
2. Push only when ready for staging (push to `main` → cPanel deploy).
3. Next Phase 4 work (SMS.ir) needs `SMSIR_API_KEY` + `SMSIR_OTP_TEMPLATE_ID` from owner.
