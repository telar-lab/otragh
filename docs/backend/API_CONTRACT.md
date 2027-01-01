# Otragh API v1 — Proposed Contract

Status: Phase 1–3 complete. OpenAPI 3.1 at `docs/backend/openapi.yaml`. Customer OTP/profile/addresses, legal docs, coupons, checkout quote, and transactional orders are implemented. Zarinpal/SMS.ir provider ops remain Phase 4.

Base URL: `/api/v1`

## Conventions

- JSON request and response bodies use `snake_case`.
- Success: `{ "data": ..., "meta": { ... } }`.
- Validation/error: `{ "message": "...", "code": "VALIDATION_FAILED", "errors": { "field": ["..."] }, "request_id": "..." }`.
- List query parameters: `page` (default 1), `per_page` (default 25, max 100), `sort`, `direction`, and resource-specific filters.
- Mutating order, payment, campaign, adjustment, and export endpoints require an `Idempotency-Key` UUID header where specified.
- Admin updates send `If-Match: <version>` or a body `version`; stale updates return `409 CONFLICT`.
- Dates are ISO-8601 UTC. Monetary request fields and canonical numeric response fields are integer Tomans. Menu/order/inventory **quantities** are numbers: integers for `unit=portion`, up to 3 decimal places for `unit=kg` (`0.001` kg = 1 gram). Order/invoice line items snapshot `unit` so kg lines are weight (e.g. `2.4` kg), not item counts. Line totals are `round(unit_price × quantity)` to integer Tomans. Responses also identify `display_money_unit=toman|rial`; clients convert Tomans to Rials by exactly ×10 for presentation only.
- `401` means unauthenticated, `403` unauthorized, `409` conflict/out of stock, `422` invalid input, and `429` rate limited.

## Authentication and session

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /sanctum/csrf-cookie` | None; framework route outside `/api/v1` | Empty response plus CSRF cookie |
| `POST /auth/admin/login` | `username`, `password`, optional `remember` | Authenticated admin `user`, `role` |
| `POST /auth/logout` | None | `{ "logged_out": true }` |
| `POST /auth/customer/otp/request` | `phone`, `purpose=login|register|change_phone`; changing phone requires customer auth | Generic accepted result, `challenge_id`, `expires_at`, `resend_at`, masked destination; never returns the code. `purpose=register` returns `409` when that normalized phone already belongs to a customer so the client can send the user to login/activation instead of creating a duplicate |
| `POST /auth/customer/otp/verify` | `challenge_id`, six-digit `code`; for registration also `name`, optional `address`, `consents[]` | Login/register returns authenticated customer; login OTP claims an existing unclaimed admin-created record with the same normalized phone; phone change returns a short-lived verification token |
| `POST /auth/admin/password/otp/request` | `username` or verified `phone` | Generic accepted result and challenge metadata |
| `POST /auth/admin/password/reset` | `challenge_id`, six-digit `code`, `password`, `password_confirmation` | `{ "reset": true }`; revokes other admin sessions |
| `GET /me` | Authenticated | `user`, `role`, `customer` |
| `PATCH /me` | Customer: optional `name`, `birth_date`, `address`, or `new_phone` plus its OTP `verification_token` | Updated `user` and `customer` |

## Public storefront

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /storefront` | Optional `include=categories,featured` | Public store settings, categories, available menu items, server time; delivery and pre-order settings include flat fee, free-delivery state/threshold, service-area availability, horizon, slots, cutoffs and capacity availability |
| `GET /menu/categories` | Optional `active` | Category collection |
| `GET /menu/items` | Query `category_id`, `search`, `available`, pagination | Paginated menu item summaries including `unit` (`portion`\|`kg`, default `portion`) and current sellable stock |
| `GET /menu/items/{item}` | Path item ID | Menu item, `unit`, option groups, images, availability |
| `GET /store/status` | None | `is_open`, working hours, message, next opening time |
| `POST /checkout/quote` | `items[{menu_item_id,quantity,options[]}]` (`quantity` integer for portion, up to 3 decimals for kg), `order_type=immediate|preorder`; for pre-order: `delivery_date`, `delivery_slot_id`; optional `address_id|delivery_address`, `coupon_code`, `payment_method` | Server-priced quote; kg line total is unit price × quantity rounded to integer Tomans |
| `POST /coupons/validate` | `code`, `items[]`, optional `customer_id` inferred from session | `valid`, coupon summary, discount preview, rejection reason |

## Legal documents and consent

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /legal/documents/{type}/current` | `type=privacy|online_order_terms|account_anonymization|marketing_consent` | Current published Persian document, version, effective timestamp and content hash |
| `GET /admin/legal/documents` | Type/status/pagination | Draft and published document versions |
| `POST /admin/legal/documents` | `type`, Persian `title` and `body`, optional `effective_at`; creates a draft | Draft document/version |
| `PATCH /admin/legal/documents/{document}` | Draft fields plus `version`; published versions are immutable | Updated draft |
| `POST /admin/legal/documents/{document}/publish` | Explicit confirmation and `Idempotency-Key` | Published version, content hash and audit ID |
| `GET /admin/consents` | Customer/document/version/date/pagination | Immutable acceptance and withdrawal records |

## Customer profile and addresses

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /customer/profile` | Customer auth | Customer profile, legacy counters and `financial_summary` (`currency`, `order_count`, `order_value`, ledger-confirmed `paid_amount`, `outstanding_amount`, `legacy_pos_unreconciled_amount`, `legacy_online_unreconciled_amount`, `legacy_unreconciled_amount`). Legacy `total_spent` is not financial truth. `created_at` is included so account join date matches admin CRM |
| `PATCH /customer/profile` | Optional `name`, `phone`, `birth_date` (`YYYY-MM-DD` Gregorian); phone change requires OTP | Updated customer; UI may render `birth_date` in the Persian calendar |
| `GET /customer/addresses` | Pagination | Address collection |
| `POST /customer/addresses` | `label`, `recipient_name`, `recipient_phone`, `address_line`, optional `postal_code`, `latitude`, `longitude`, `is_default` | Created address |
| `GET /customer/addresses/{address}` | Owned address ID | Address |
| `PATCH /customer/addresses/{address}` | Any address fields plus `version` | Updated address |
| `DELETE /customer/addresses/{address}` | Owned address ID | `{ "deleted": true }`; default reassigned if needed |

## Customer orders and feedback

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `POST /orders` | `quote_token`, `address_id|delivery_address`, `payment_method=online|pos|cash`, `accepted_terms_version`, optional `notes`; quote already binds immediate/pre-order type and any delivery date/slot; `Idempotency-Key` | Created order with validated order type/delivery window; Zarinpal next action only for `online` |
| `GET /orders` | Customer auth; `status`, `order_number` (exact invoice number), date range, pagination | Customer's paginated invoices with `payment_status`, `paid_amount`, `remaining_amount` and `payment_reconciliation_required`; legacy POS cash/card-reader invoices with no Payment row are `unknown` with null remaining amount. `order_number` never returns another customer's invoice |
| `GET /orders/{order}` | Owned order ID/number | Order, item snapshots, totals, status history, payment summary |
| `POST /orders/{order}/cancel` | `reason`; only allowed states | Updated order and reversal summary |
| `PUT /orders/{order}/feedback` | `rating` 1–5, optional `comment` max 2000 | Feedback record and order reference |
| `GET /orders/{order}/status` | Owned order; supports `If-None-Match` | Lightweight status/version/timestamps for polling |

## Payments and provider webhooks

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `POST /orders/{order}/payments` | Selected driver (`zibal` primary, `zarinpal` fallback), optional allow-listed `return_url`; idempotent | Payment attempt, amount, redirect URL/authority, expiry |
| `GET /payments/{payment}` | Owned payment ID | Status, amount, provider reference, paid/refunded timestamps |
| `GET /payments/zibal/callback` | Zibal browser-return `trackId` (query flags are ignored) | Server calls Zibal `/v1/verify`, checks `result IN (100,201)`, paid status and `amount === stored * 10`, then redirects to the same-origin payment result page |
| `GET /payments/zarinpal/callback` | Zarinpal browser-return parameters such as authority/status | Server verifies the stored amount/order with Zarinpal, records the result idempotently, then redirects to the same-origin payment result page |
| `POST /webhooks/payments/{provider}` | Reserved for a future provider that documents signed server webhooks; not assumed for Zarinpal | Provider-required acknowledgement; event stored idempotently |

## Admin dashboard and orders

Legacy Admin endpoints require authenticated `admin` and retain their current broad compatibility contract. The scoped `GET /admin/customers/pos-lookup` projection is an additive exception: it additionally requires `business.permission:customers.pos_lookup.view` and an explicit active business context.

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /admin/dashboard` | `range=today|yesterday|7d|30d|custom`, optional `from`, `to` | Sales/payment/order/customer/top-item summaries |
| `GET /admin/orders` | `search`, `status`, `order_type=immediate|preorder`, `delivery_date`, `delivery_slot_id`, `payment_method`, `sales_channel`, `customer_id`, `from`, `to`, pagination (`per_page` 1–100, default 25), `sort` in `created_at\|total_amount\|status` (default `created_at`), `direction` asc/desc (default desc) | Paginated order summaries (includes nested `customer` `{id,name,phone}` when loaded) and aggregate `meta.orders_count` / `meta.total_amount_sum`; version 1 channels are `storefront` and `pos` |
| `GET /admin/orders/support` | `per_page` 1–100 (default 25) | Business-scoped, paginated support projection: order reference/status/type/timestamps, delivery date/slot/type, customer id/name/phone and item name/unit/quantity. Excludes all monetary/payment/receipt/balance fields, address, internal notes and consent. Requires `orders.support.view` and active explicit business membership. |
| `GET /admin/orders/fulfilment` | `per_page` 1–100 (default 25) | Business-scoped, paginated fulfilment projection: order reference/status/type, preparation/delivery schedule and packaging, item/option labels and quantities, plus allow-listed delivery snapshot fields only. Excludes all financial/payment/receipt/balance fields, customer dossier and internal notes. Requires `orders.fulfilment.view` and active explicit business membership. |
| `POST /admin/orders` | POS: `customer_id`, `items[]`, `discount`, `payment_method=online\|pos\|cash`, optional `is_snappfood`, `delivery_fee`, `notes`; `is_snappfood=true` requires `payment_method=online`; POS `card_to_card` is rejected; idempotent; server assigns the `pos` sales channel | Transactionally created order and printable invoice payload including `is_snappfood` (does **not** send SMS); Snappfood creates one Paid Payment ledger row with provider `Snappfood` and request_state `snappfood_paid` at order creation |
| `GET /admin/orders/{order}` | Order ID | Full order (`items.options`, `status_history`, `customer`, `sales_channel`, void fields); payments/audit references deferred |
| `PATCH /admin/orders/{order}` | `version` required; optional `items[]`, `manual_discount`, `delivery_fee`, `payment_method`, `notes`; `reason` required for financial edits. Allowed on pending/confirmed and completed-but-unpaid invoices only; Paid invoices are locked | Repriced order, inventory adjustments, new version |
| `POST /admin/orders/{order}/transitions` | `to_status` in `confirmed\|completed\|cancelled`; optional `reason`, `estimated_ready_at`. Allowed: `pending→confirmed\|cancelled`, `confirmed→completed\|cancelled` | `{ order }` (updated); cancel path reverses inventory/coupon |
| `POST /admin/orders/{order}/void` | `reason` required; optional `refund_method` in `cash\|pos\|online\|none` | `{ order, reversal: { inventory: true, refund_method } }`; rejects already cancelled/voided. `refund_method` alone is not a refund event; it does not change Payment rows or reports |
| `GET /admin/orders/{order}/refunds` | Order ID | `{ order_id, refunds[], summary: { paid_amount, refunded_amount, refundable_amount } }`; only completed refund events count |
| `POST /admin/orders/{order}/refunds` | `amount` (>=1), `tender` in `cash\|pos\|online\|card_to_card\|other`, `reason` 3–500 chars, optional `reference`, `notes`, `provider`, `provider_ref`, `payment_id`, `refunded_at`, `idempotency_key` | `{ refund, created, summary }`; records an independent completed refund linked to the order/customer. Original Payment rows are never modified. Total completed refunds cannot exceed the order's paid ledger amount. Same idempotency key with the same payload replays the original refund; changed payload returns 422 |
| `GET /admin/orders/{order}/invoice` | Optional `format=json\|pdf` (JSON default) | Printable invoice JSON or PDF stream |
| `POST /admin/orders/{order}/invoice-sms` | `Idempotency-Key` required; no body | Sends one invoice SMS via SMS.ir **Verify** (`SMSIR_INVOICE_TEMPLATE_ID`) in the request; already-sent returns the same record; failed rows may be retried. Allowed for non-cancelled/non-voided orders, including Snappfood POS orders classified as online; sending is operator-initiated and no bulk fallback exists. Parameters: `NAME` (customer name), `PRICE` (invoice number), `CODE` (total), `TOKEN` (`customer_code` / Admin «کد اشتراک»), `DOMAIN` (`APP_URL` host, max 25 chars). Stored body matches the approved invoice copy: intro line «جزئیات فاکتور در سایت» then `https://{host}/orders?invoice={order_number}` (no extra host-only line). SMS.ir panel template must contain that URL as `https://#DOMAIN#/orders?invoice=#PRICE#` because Verify parameter values cannot exceed 25 characters ([status 114](https://sms.ir/rest-api/)). Unauthenticated visits replace to `/login?invoice={order_number}` and return to Account → Orders after login; the return path is only a validated invoice id (no open redirect). Missing template id returns `422`. No bulk fallback. |

## Admin customers

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /admin/customers` | `search`, `segment=all|birthday_today|inactive|churn`, date filters, pagination; `sort=created_at|name|total_orders|total_spent|last_purchase_at|outstanding`, `direction=asc|desc` | Paginated customer summaries include server-derived `last_purchase_at` (latest completed order) and `is_churn_risk`; churn filter and badge share the store's configured threshold |
| `GET /admin/customers/pos-lookup` | Required `search` (2–100 chars), optional `limit` (1–50, default 20), and `X-Business-Id` unless business is route-bound | Minimal projection only: `id`, `name`, `phone`, `customer_code`, `membership_code`; requires active/activated/non-suspended membership with `customers.pos_lookup.view`; excludes other-business and unassigned legacy records and omits financial, address, notes, birth-date and consent fields |
| `POST /admin/customers` | `name`, `phone`, optional `birth_date`, `address`, `addresses[]`, `notes`, `customer_source=snappfood\|direct` | Created unclaimed customer, membership/customer codes and `customer_source` |
| `GET /admin/customers/{customer}` | Customer ID, membership code, or customer code | Profile, addresses, aggregates, claim state, recent orders |
| `PATCH /admin/customers/{customer}` | `version`; editable fields including `birth_date` | Updated customer |
| `DELETE /admin/customers/{customer}` | `reason`; archive/anonymize policy, never delete financial records | Archive/anonymization result |
| `POST /admin/customers/{customer}/merge` | `source_customer_id`, conflict choices for profile/address | Canonical customer, moved orders, audit ID |
| `GET /admin/customers/{customer}/orders` | Status/date/pagination | Paginated orders |
| `GET /admin/customers/{customer}/statement` | `from`, `to` (YYYY-MM-DD, Tehran day, inclusive), `event_type`, `status`, `document`, `page`, `per_page` (max 100) | Read-only chronological statement with opening/running/closing balance, debit/credit totals, summary reconciled with `CustomerFinancialSummary`, and separate `legacy_unreconciled` preview |

## Admin menu, options, media, and inventory

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /admin/menu/categories` | Pagination/sort | Categories |
| `POST /admin/menu/categories` | `name`, `slug`, `sort_order`, `is_active` | Created category |
| `PATCH /admin/menu/categories/{category}` | Fields plus `version` | Updated category |
| `DELETE /admin/menu/categories/{category}` | `reason`; rejected if active dependencies exist | Archive result |
| `GET /admin/menu/items` | Search/category/availability/pagination | Menu items |
| `POST /admin/menu/items` | `name`, `category_id`, `price`, optional `unit` (canonical; `sales_unit` accepted as write alias), `description`, `is_available`, optional `daily_stock` (decimal for kg), `media_id`, `option_groups[]` | Created item; responses use `unit` only |
| `GET /admin/menu/items/{item}` | Item ID | Item and options/inventory |
| `PATCH /admin/menu/items/{item}` | Editable fields plus `version` | Updated item |
| `DELETE /admin/menu/items/{item}` | `reason`; soft delete | Archive result |
| `POST /admin/media` | `multipart/form-data`: `file`, optional `alt_text` | Media ID, dimensions, MIME, URL |
| `DELETE /admin/media/{media}` | Media ID; only if not referenced | Deletion result |
| `GET /admin/inventory` | `date`, optional `menu_item_id`, pagination | Daily inventory and reserved/available quantities |
| `PUT /admin/inventory/{date}/{item}` | `opening_quantity`, optional `reason`, `version` | Updated inventory and movement |
| `POST /admin/inventory/{date}/{item}/adjustments` | Signed `quantity_delta`, `reason`; idempotent | Inventory balance and movement |
| `GET /admin/inventory/movements` | Item/date/type/pagination | Movement ledger |

## Coupon administration

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /admin/coupons` | Search/status/date/pagination | Coupons and redemption counts |
| `POST /admin/coupons` | `code`, `type=percent|fixed|free_delivery`, `value`, activation and validity dates, stacking policy, cancellation/refund behavior, optional total/per-customer limits, minimum subtotal, categories, items and customer segments | Created coupon |
| `GET /admin/coupons/{coupon}` | Coupon ID | Coupon and usage summary |
| `PATCH /admin/coupons/{coupon}` | Editable rule/lifecycle fields plus `version` | Updated coupon |
| `DELETE /admin/coupons/{coupon}` | `reason`; deactivate/archive | Archive result |

## SMS campaigns and notifications

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /admin/sms/campaigns` | Status/segment/date/pagination | Campaigns |
| `POST /admin/sms/campaigns` | `title`, `message|smsir_template_id`, `segment=all|birthday_today|inactive|churn|loyal`, optional `scheduled_at`, `dry_run`; idempotent | Campaign, estimated recipients/cost, status |
| `GET /admin/sms/campaigns/{campaign}` | Campaign ID | Campaign summary and delivery aggregates |
| `POST /admin/sms/campaigns/{campaign}/cancel` | Optional `reason` | Cancellation status |
| `GET /admin/sms/messages` | Campaign/customer/order/status/pagination | Per-recipient delivery records (`order_id` is set for POS invoice SMS) |
| `POST /webhooks/sms/smsir` | Signed delivery payload if enabled by the SMS.ir account; otherwise delivery state is reconciled by queued provider-status queries | Provider acknowledgement |

## Settings, admin account, audit, reports, and shifts

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /admin/settings` | None | Full typed store settings |
| `PATCH /admin/settings` | `version`; store identity, hours, tax and ordering configuration; `display_money_unit=toman|rial`; delivery fields include `delivery_fee`, `free_delivery_enabled`, `free_delivery_minimum_subtotal`, `service_area_mode=unrestricted|postal_codes|polygons`, and validated `service_areas[]`; pre-order fields include enablement, horizon, slots, cutoff and per-day/per-slot capacities; `customer_churn_days` is 14–365 (default 90) and `customer_churn_min_orders` is 1–100 (default 3) | Updated settings/version; customer lifecycle threshold is scoped to the current StoreSetting/business and both recency and minimum completed-purchase frequency drive server-side churn classification |
| `PATCH /admin/account` | Name/username/verified phone/password fields plus `version` | Updated admin account |
| `POST /admin/account/revoke-other-sessions` | Current password or recently verified recovery token | Revocation result |
| `GET /admin/retention-policy` | None | Effective per-resource retention periods, legal-hold state and last cleanup summary |
| `PATCH /admin/retention-policy` | `version`, supported retention periods and explicit confirmation; cannot weaken mandatory financial-history safeguards | Updated policy/version and audit ID |
| `GET /admin/audit-logs` | Actor/action/resource/date/request ID/pagination | Immutable audit events |
| `GET /admin/reports/sales` | `from`, `to`, group interval, payment/status filters | Sales totals and series |
| `GET /admin/reports/items` | `from`, `to`, category, pagination | Quantity/revenue/item margin-ready data |
| `GET /admin/reports/customers` | `from`, `to`, segment | Acquisition, repeat, churn, spend metrics |
| `POST /admin/reports/exports` | `report_type`, filters, `format=csv|xlsx`; idempotent | Export job/status URL |
| `GET /admin/shifts` | Status/cashier/date/pagination | Register shifts |
| `POST /admin/shifts` | `opening_cash`, register identifier | Open shift |
| `POST /admin/shifts/{shift}/close` | `counted_cash`, `notes`, `version`; idempotent | Z-report از دریافت واقعی Payment/Receipt در بازه شیفت؛ `cash_sales/pos_sales/online_sales` بر اساس tender وصول‌شده، `refunds` از برگشت رسیدها، `net_sales = gross - discounts - refunds`، `payload.legacy_unreconciled_amount` جدا از صندوق، و expected/actual cash و variance |
| `GET /admin/shifts/{shift}/z-report` | Optional `format=json|pdf` | Z-report or PDF |

## Controlled legacy-data import

These admin-only endpoints support the approved one-time migration from the owner-designated authoritative browser. Imported passwords and OTP values are always rejected.

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `POST /admin/data-imports/browser-demo/preview` | Validated JSON export or uploaded JSON file containing supported localStorage collections; idempotent | Import ID, collection/row counts, normalized-phone duplicates, validation errors, conflicts and proposed mappings; writes no business data |
| `POST /admin/data-imports/{import}/apply` | Previewed import ID, explicit confirmation and `Idempotency-Key`; rejected if source hash or schema version changed | Queued/applied status, inserted/merged/skipped counts and audit ID |
| `GET /admin/data-imports/{import}` | Import ID | Status, redacted summary, errors, mappings and completion timestamp |

## Post-version-1 offline POS synchronization — reserved draft

These routes are not implemented, exposed, or required by version 1. Version 1 POS order entry requires an active authenticated connection to the API. This draft is retained only to prevent an incompatible future design if offline synchronization is approved later.

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `POST /sync/register` | `device_uuid`, `name`, app version | `sync_client_id`, credentials/scope, cursor |
| `POST /sync/push` | `client_id`, `mutations[{mutation_id,type,occurred_at,payload}]`; each mutation idempotent | Per-mutation accepted/rejected/conflict result and server IDs |
| `GET /sync/pull` | `client_id`, `cursor`, optional `limit` | Ordered changes, tombstones, next cursor, `has_more` |
| `POST /sync/conflicts/{conflict}/resolve` | Authorized staff; `resolution`, optional merged payload | Resolution and resulting version |

## Operations

| Method/path | Parameters/body | Response `data` |
|---|---|---|
| `GET /up` | Public shallow health | Framework health result; no secrets |
| `GET /api/v1/health/ready` | Protected by monitoring token/IP | Database, cache, queue freshness, storage checks |
| `GET /api/v1/meta` | None | API version, minimum frontend version, server time, timezone |
| `GET /admin/operations/backups` | Admin auth | Redacted recovery policy, latest database/media backup status, integrity result, off-host replication state and next scheduled run; never returns credentials or archive URLs |
| `POST /admin/operations/prelaunch-reset` | Admin auth; `Idempotency-Key`; `confirmation=RESET` or `ریست`; `backup_acknowledged=true` | One-shot pre-launch wipe of customers/orders/menu/coupons/SMS/inventory plus counts of deleted vs retained rows; next invoice `101` and next customer code `1001`. Replay of the same key returns the original summary. Audit logs and admin users are kept. See `docs/backend/PRELAUNCH_DATA_RESET.md`. |
| `GET /admin/operations/restore-drills` | Admin auth; pagination | Quarterly staging restore-drill history, achieved RPO/RTO, verification checks and audit references |

## POS manual tender settlement semantics (Issue #82)

On successful POST /api/v1/admin/orders, POS `payment_method=cash` or `pos` creates a single operator-confirmed Payment ledger entry inside the same database transaction as order creation. Payment is Paid for the exact order total in IRT, request_state `manual_settled` and `paid_at` set by the server. An audit event records the acting administrator. Idempotency replay must not duplicate the Payment row.

Owner-confirmed Snappfood exception: a new POS order with `is_snappfood=true` must use `payment_method=online`; it creates exactly one Paid Payment ledger row with provider `Snappfood`, exact IRT amount, request_state `snappfood_paid` and server-side `paid_at` at order creation. The customer paid Snappfood at order time; later periodic platform-to-merchant payout is not a per-invoice payment or reconciliation event. The source flag is immutable after POS order creation.

Public/customer Card-to-Card invoice links remain a separate flow: receipt submissions stay `pending_review` until authorized review approval. New POS Card-to-Card tender creation is rejected. Historical Snappfood POS `card_to_card` rows remain unchanged; no automatic backfill or manual per-invoice reconciliation is supported. Customer Online Checkout remains pending/redirected until exact-amount server-side provider Verify. API payment_status is derived from the ledger and must not infer Paid merely from a method label.



## Customer payment status and retry eligibility (Issue #83)

`GET /api/v1/orders/{order}/payment-status` is available only to an authenticated customer who owns the order. The endpoint returns the current Payment ledger snapshot and safe retry eligibility. A `trackId` query parameter is correlation data only; it never proves payment.

Customer order list and detail resources include `can_retry_payment`. It is true only when the order is an active Online invoice, no payment is already paid, no active reservation exists, and the latest payment is not review-required/unknown. Card-to-Card orders never qualify for customer Zibal retry. `remaining_amount` is nullable for unreconciled legacy POS cash/card-reader and legacy POS-online rows without Payment ledger evidence. Both remain unknown, not paid or confirmed debt, until an operator reconciles them.

The UI must show retry only when `can_retry_payment` is explicitly true. Pending/processing/unknown active attempts are status-check-only. Cross-customer reads return 403.

---

## Paid ledger aggregates and Snappfood POS tender (Issue #31)

- `GET /admin/dashboard` exposes `payments.paid_amount` and `payments.by_method`, calculated only from Paid Payment rows grouped by the related order's `payment_method`.
- `GET /admin/reports/sales` keeps `totals.total_amount` as sales/order value and separately exposes `totals.paid_amount` plus `totals.paid_by_method` from Paid ledger rows. The selected order date range and optional payment-method/status filters apply to this ledger aggregate.
- POS cash/card-reader behavior remains manually settled as before. New Snappfood POS orders use `online` with Provider `Snappfood` and are Paid at order creation because the customer paid the platform.
- The Snappfood source marker is immutable after POS order creation. Historical POS Snappfood `card_to_card` invoices without a Payment row remain unknown and immutable in payment classification; no operator re-confirmation, manual reconciliation, migration or backfill is supported.
- Public customer Card-to-Card receipt approval remains a separate `pending_review` flow.


## Customer payment attempt history (Issue #83)

`GET /api/v1/orders/{order}/payment-status` returns `attempts` ordered by ascending database ID for a stable event sequence. Each item includes `attempt_type` (`request`, `verify`, `reconcile`) and a normalized `status`.

- A successful `request` attempt means the gateway session was created (`redirected`), not that funds were collected.
- A successful `verify` attempt is the only attempt type exposed as `verified` and receives `verified_at`.
- A successful `reconcile`/Inquiry call is not settlement proof. Provider state `paid` remains `processing` until server-side Verify succeeds.
- Failed/ambiguous Verify and Reconcile results preserve `unknown`, `pending`, `processing`, or `review_required` where applicable; they are not promoted to Paid.
- Request authority is not exposed as `ref_number`; no raw error text, provider secrets, card data or internal metadata is returned.


## Customer OTP session lifecycle — regression coverage — 2026-11-30

- Successful customer OTP verification authenticates through Laravel's first-party web session, regenerates the session ID and persists the session before returning.
- A follow-up authenticated API request must resolve the same customer via the session cookie.
- Logout must invalidate the server-side session and regenerate the CSRF token; a subsequent `/api/v1/me` request must return 401.
- Session lifetime remains environment-configured (current code default: 120 minutes) with `expire_on_close` default false. No remember-me duration or policy was changed by this work.
- Browser authentication secrets remain cookie/session-managed; no bearer token or OTP is added to browser storage.


## Public payment-link ledger synchronization — 2026-11-30

- Public payment-link view/status reads reconcile link availability against the order's authoritative Payment ledger.
- An invoice paid through a different checkout path must cause an active public link to become non-payable (`link_status=paid`), return the ledger-derived payment status/paid amount, and clear the link's active-order reservation.
- Admin link listing must reflect the invoice-level paid amount and block creating a second link when the order is settled.


## Customer order/payment ownership and session switching — 2026-11-30

- Authenticated customer order list, order detail and `GET /api/v1/orders/{order}/payment-status` are scoped to the current customer. Cross-customer reads must be denied (403).
- Logout must revoke the current server-side session. If the same browser subsequently authenticates as another customer, order lists and payment status must resolve only for the new authenticated customer.
- The frontend clears account-scoped order, address, financial-summary and payment-verification state when the customer identity changes.
- No bearer tokens, OTP values or authentication secrets are persisted in Web Storage; no session remember-window policy is introduced by this regression.


## OTP request and verification protection — 2026-11-30

### Request limits

- Customer OTP request: `POST /api/v1/auth/customer/otp/request`.
- Admin password recovery request: `POST /api/v1/auth/admin/password/otp/request`.
- OTP verification/reset: `POST /api/v1/auth/customer/otp/verify` and `POST /api/v1/auth/admin/password/reset`.
- Default request limits: 5 per normalized phone/hour, 20 per IP/hour, 10 per normalized phone/24-hour window and 100 per IP/24-hour window. All limits and lock durations are configurable under `otragh.otp` / `OTRAGH_OTP_*`.
- A single 60-second resend cooldown applies across OTP purposes for the same normalized phone. Phone/IP request locks serialize concurrent issue attempts; cache keys contain SHA-256 hashes, not raw phone/IP values.
- 429 responses for rate limit, resend cooldown, lock contention and exhausted verification attempts include `Retry-After`.
- The default cache store is database. Staging must use a shared lock-capable store (database/Redis) for cross-worker enforcement; a per-process cache is insufficient for multi-node deployments.

### Generic account responses

- Unknown customer login requests return the same accepted challenge response shape as eligible customer login, but no OTP is dispatched for an unknown phone.
- Admin password recovery returns the same HTTP status and JSON key shape whether an eligible admin exists or not. `destination` is omitted from this response. Both known and unknown/ineligible requests enqueue the same encrypted `SendAdminPasswordOtpJob`; unknown/ineligible requests create a non-verifiable dummy challenge (`user_id=null`), and the job exits without invoking an OTP delivery channel.
- Admin recovery still requires a valid delivered OTP challenge tied to an eligible admin user before password reset.

### Verification safety and remaining work

- Invalid OTP attempts are incremented conditionally; challenge consumption is protected by a database row lock so concurrent valid verification requests cannot consume the same challenge twice.
- Admin OTP provider delivery is no longer synchronous on the HTTP request path. Both known and unknown/ineligible requests enqueue the same Laravel `ShouldBeEncrypted` job; the job revalidates challenge state, admin role, verified phone and normalized destination before delivery. The job uses one attempt to avoid duplicate SMS after ambiguous provider timeouts; terminal failure removes the unconsumed challenge and logs sanitized metadata.
- Deploy validation requires `QUEUE_CONNECTION=database` and `CACHE_STORE=database` for the cPanel database worker and shared OTP request locks (`cache_locks`). Actual Staging private env values, worker execution, and repeated response-time samples remain runtime acceptance gates. Keep Issue #23 open until those Staging checks pass.
- No real SMS was sent as part of these changes.

## SnappFood next-purchase discount and occasion discount campaigns

- `POST /admin/orders` accepts optional `is_snappfood` and `coupon_code`. A SnappFood order sets `is_snappfood` and, if the customer's normalized phone has never received a SnappFood next-order coupon, issues a single-use `15%` coupon bound to the order customer with a 7-day validity window and returns it as `order.snappfood_discount`. The SnappFood coupon is issued only once per phone number; repeat SnappFood orders do not issue a code, so the invoice shows no discount code or SMS button. New codes have no source prefix (8 unambiguous uppercase alphanumeric characters).
- `POST /admin/orders/{order}/snappfood-discount-sms` sends the issued coupon through SMS.ir Verify (`SMSIR_SNAPPFOOD_TEMPLATE_ID`) with parameters `NAME`, `CODE`, `PERCENT`, `DAYS`, `DOMAIN`; requires `Idempotency-Key`. Replays return the same `sms_messages` row (`coupon_id` unique). Missing template returns `422`.
- `GET /admin/snappfood-discounts` lists SnappFood coupons (`search`, `status=all|active|used|expired`, pagination).
- `GET /admin/customers/{customer}/snappfood-discount` returns `{ discount }` for the active unused SnappFood coupon of the customer or `null`.
- `GET /admin/discount-codes` lists all issued discount codes (SnappFood and occasion campaigns) with `search`, `status`, `source=all|snappfood|campaign`, pagination. Each row includes `source`, `label`, customer, expiry, status and SMS state.
- `POST /admin/coupons/validate` validates a coupon live for POS with `code`, `customer_id`, and `items[]` (`menu_item_id`, `quantity`); returns `valid`, `subtotal`, `discount_amount`, `rejection_reason`, and coupon summary. Requires admin permission; customers receive `403`.
- `GET /admin/discount-codes/templates` lists built-in and custom marketing templates. `POST /admin/discount-codes/templates` creates a custom title/message preset (`mode=coupon|sms`, optional `discount_type`, `discount_value`, `valid_days`, `segment`). `PATCH /admin/discount-codes/templates/{template}` updates any template; `DELETE` removes custom templates only (built-in templates return `422`).
- `POST /admin/discount-codes/campaign-preview` returns `{ count, customers }` (up to 10 samples) for `target.mode=all|filter|selected`; `filter` supports `segment=all|birthday_today|loyal|inactive|churn`, `gender`, and the legacy `birthday_today` boolean; `selected` takes `customer_ids`.
- `POST /admin/discount-codes/campaigns` requires `Idempotency-Key` and, when `include_coupon` is true (default), creates one single-use, customer-bound coupon (`source=campaign`, `label=title`, unique neutral code) per recipient plus one SMS per customer using the supplied `message` text with placeholders `{نام}` `{عنوان_نام}` `{عنوان}` `{تلفن}` `{تاریخ_تولد}` `{کد}` `{درصد}` `{مبلغ}` `{روز}` `{اعتبار_تا}` `{مناسبت}` (or `#NAME#` `#CODE#` `#PERCENT#` `#AMOUNT#` `#DAYS#` `#DATE#` `#TITLE#`). With `include_coupon=false`, no coupons are created and the SMS is sent as a plain notification; `type`, `value`, and `valid_days` are then optional. Campaign SMS uses the SMS.ir bulk line; no Verify template is needed. Empty targets and percent values above 100 return `422`.
- `POST /coupons/validate` rejects customer-bound coupons unless the authenticated customer owns the coupon.
- The Admin UI has one marketing center at `/admin/coupons`; legacy `/admin/sms` is redirected there by the SPA router.

See `docs/backend/SNAPPFOOD_DISCOUNT_FA.md` for the SMS.ir template text, parameters and campaign placeholders.


## Business capability manifest — 2027-01-01

- `GET /api/v1/admin/capabilities` requires an authenticated Admin session and the explicit `X-Business-Id` header.
- The selected business must be active and the caller must have an active, activated, non-suspended membership in that business.
- Response fields: `version=1` (manifest schema version), selected `business_id`, the membership's known role keys, and the sorted unique canonical permission keys granted by those roles.
- Role/permission assignments from other business memberships are never included. Unknown role keys and unknown permission keys fail closed and do not contribute permissions.
- This endpoint exposes only the caller's own capability manifest. It does not grant access, infer branch/register scope, select a default business, bootstrap an Owner or change any role assignment.
- It is not yet consumed by the Admin SPA; UI migration is a later RBAC slice after the controlled legacy Admin compatibility/bootstrap gate.

## Scoped customer support and marketing consent projections — 2027-01-01

All endpoints below require an authenticated Admin session and an explicit active business membership. The caller must send `X-Business-Id`; the backend verifies active business, active/activated/non-suspended membership and the exact permission. Customer records are always constrained to that business; archived, cross-business and legacy `business_id=NULL` records are not visible.

- `GET /api/v1/admin/customers/{customerId}/support` requires `customers.support.view`. It returns only customer id, name, normalized phone, customer/membership codes, claimed status, claimed timestamp and creation timestamp. It excludes notes, address, birth date, gender, financial totals, orders, receipts and all marketing-consent fields.
- `GET /api/v1/admin/customers/{customerId}/marketing-consent` requires `marketing.consent.view`. It returns a customer id and a marketing-consent status (`not_granted`, `current`, `withdrawn`, or `outdated`), current eligibility, accepted/withdrawn timestamps, document version and consent source. Name, phone and customer codes are returned only while the consent is current; they are omitted for not-granted, withdrawn or outdated records. It never returns IP address, user-agent, content hash, raw withdrawal evidence or financial/customer-note fields.
- `GET /api/v1/admin/consents` requires `marketing.consent.view` and the same explicit business context. It lists only marketing-consent records belonging to customers in the selected business. The response is redacted to consent id, customer id, document type/version, accepted timestamp, source and withdrawn timestamp. It no longer exposes privacy/terms records or raw IP/user-agent/content-hash evidence. Optional filters: `customer_id`, `per_page` (1–100).

The permission boundary is intentional: Manager has customer support access but not marketing-consent access; Marketing has marketing-consent access but not customer support access; Customer Service has both capabilities. Cashier has only the separate POS lookup capability. No scoped permission grants access to the broad legacy `GET /customers` or `GET /customers/{customer}` endpoints.

These are additive read-only routes. No schema change, migration, ownership backfill, Owner bootstrap or external side effect is performed.
