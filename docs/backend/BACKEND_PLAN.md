# Otragh Production Backend Discovery and Plan

> **اعتبار سند:** این فایل گزارش کشف/برنامه‌ریزی تاریخی است و برخی فرض‌های آن با تصمیم‌ها و پیاده‌سازی‌های بعدی superseded شده‌اند. وضعیت اجرایی جاری در [گزارش توسعه 2026-12-03](../operations/DEVELOPMENT_STATUS_2026-12-03_FA.md)، قرارداد جاری در [API_CONTRACT.md](API_CONTRACT.md)، [OpenAPI](openapi.yaml) و [Payment System](../PAYMENT_SYSTEM.md) نگهداری می‌شود. از بندهای تاریخی زیر به‌عنوان وضعیت فعلی Runtime استفاده نکنید.

Status: Core backend APIs are implemented; current acceptance is tracked in GitHub Issues and the Staging QC matrix. SMS.ir and payment adapters remain controlled by server-side drivers/configuration; never paste secrets into repository documentation. The Snappfood POS contract was updated by owner decision on 2026-12-02: new Snappfood POS orders use `payment_method=online`, provider `Snappfood`, and are Paid at order creation. The implementation was merged to Develop by PR #139 at `63b332c7951352935e8dabce42a968812a022fc0`; it is not yet verified on Staging. POS `card_to_card` is not accepted for new orders; public invoice-link receipt review remains separate. Customers persist `customer_source`. Core SPA tabs are wired to `/api/v1`; remaining gaps must be checked against current code and Issues.

Last UI review: GitHub `telar-lab/otragh`, commit `9988a4a2bf472e6982ffc13037737d4411235e91`.

## 1. Product capabilities found in the UI

The current React/Vite SPA implements these workflows with React state and `localStorage`:

- Public storefront: store availability, searchable categorized menu, product details, roasting/add-on notes, favorites, cart, delivery address, taxes, delivery fee, coupons, checkout, terms display, order confirmation, and live status tracking.
- Customer accounts: phone/password and simulated phone-OTP entry paths, signup, account claiming by phone, profile editing, birth date, multiple addresses, order history, ratings, and feedback.
- POS: customer lookup/creation, cart, manual discount, cash/POS/online/SnappFood payment method, stock validation, completed order creation, and thermal receipt printing.
- Order operations: pending/confirmed/completed/cancelled states, order editing, cancellation/deletion UI, customer history, and confirmation SMS simulation.
- CRM: customer creation/edit/archive, sequential membership/customer codes, purchase totals, birth date, order history, birthday-today/inactive/churn segmentation, and CSV export.
- Catalog/inventory: menu CRUD, availability, daily stock, category, description, price, and image upload/URL.
- Reporting: dashboard summaries, payment breakdown, popular items, sales history filters, feedback inbox, and Z-report.
- Messaging/configuration: SMS OTP, campaigns and templates, store identity, hours, tax, delivery fee, and online-order toggle.

Production gaps found:

- Passwords and the default admin password are stored in browser-readable clear text.
- Authorization is a client-side role check; any browser can alter it.
- IDs/order numbers and totals are generated in the browser and can collide or be manipulated.
- Inventory, loyalty, coupons, customer statistics, and orders are updated in separate non-atomic operations.
- Multiple terminals cannot safely share data and concurrent orders can oversell stock.
- Online payment and SMS are simulations; the displayed OTP is generated in the browser, and uploads are base64 data in browser storage.
- The UI currently derives a new customer's password from the membership code. This must never be copied into production authentication.
- Deletes/edits lack immutable audit history, actor identity, void reasons, and reconciliation.
- Reporting uses formatted Persian strings instead of queryable UTC database timestamps.
- No rate limiting, input validation boundary, CSRF/session protection, backups, monitoring, queue reliability, or recovery procedure exists.

## 2. Recommended stack

- Backend: Laravel 13, PHP 8.3+.
- Database: MySQL 8.0+ or MariaDB 10.6+ with InnoDB and `utf8mb4`.
- Authentication: Laravel Sanctum using secure, same-origin SPA session cookies. Customers use phone OTP only through SMS.ir. Admin uses username/password and may reset that password with an OTP sent to the admin's pre-verified phone.
- Authorization: two roles only, `admin` and `customer`, enforced with middleware and Laravel policies. Every admin currently has full management-panel access.
- API: versioned JSON REST API under `/api/v1`; OpenAPI contract maintained with the code.
- Async work: database queue. Prefer a supervised worker when the host supports it; otherwise run bounded `queue:work --stop-when-empty` from cPanel Cron every minute.
- Scheduler: cPanel Cron invokes `php artisan schedule:run` every minute.
- Files: private/public Laravel disks with validated image uploads; S3-compatible storage is optional later.
- Frontend: retain React/Vite and progressively replace `localStorage` writes with an API client and query cache.
- POS connectivity: version 1 is online-only. The management/POS UI requires an active connection to the Laravel API; offline caching, an IndexedDB outbox, and device synchronization are deferred to a separately approved post-version-1 phase.
- Integrations: provider adapters for SMS.ir and Zarinpal so provider payloads do not leak into the domain model.
- Deployment: GitHub Actions validates and builds a complete release because cPanel has no Terminal and only 128 MB PHP memory. cPanel Git Version Control pulls a deploy branch and a checked-in `.cpanel.yml` deploys the release to a non-public application directory whose `public/` directory is the domain document root.

Why PHP/Laravel: cPanel 136 can expose Node through Passenger only when the hosting provider enables Application Manager and installs Passenger. PHP, databases, cron, and Apache routing are the more portable shared-host path. Laravel 13 requires PHP 8.3 or newer, so the host capability check is a hard gate.

## 3. Confirmed hosting and integration constraints

- cPanel 136.0.28; PHP 8.4 and all Laravel-required extensions are available.
- MySQL 8.0.34 with database/user creation through Database Wizard.
- No Terminal/SSH. Application Manager, Cron Jobs, cPanel Git Version Control, File Manager, and dashboard deployment controls are available. GitHub cannot initiate an SSH or API connection to cPanel.
- Cron Jobs support a one-minute interval; no long-running worker is assumed.
- Custom domain/subdomain document roots are supported and AutoSSL is valid.
- PHP memory limit is 128 MB. Dependency installation and frontend compilation therefore happen in CI, not on cPanel.
- Full and partial cPanel backups are available. Off-host retention and restore targets remain to be approved.
- Production is `https://otragh3.ir`; staging is `https://dev.otragh3.ir` with document root `/home/ybvjnaiu/dev.otragh3.ir`. Each environment serves its React UI and Laravel `/api/v1` from the same origin.
- SMS and OTP provider: SMS.ir API.
- Online payment gateway: Zarinpal. Non-gateway tender types recorded by the application are physical POS/card-reader and cash; this does not imply offline application synchronization.
- Git source: `git@github.com:telar-lab/otragh.git`.

Still required before implementation: production/staging database credentials, SMS.ir API/template credentials, Zarinpal sandbox/merchant credentials, absolute cPanel repository/release paths and PHP/Git binaries, proof that a cPanel-managed clone can read the private GitHub repository, mail delivery choice, and approved branch/release promotion rules.

## 4. Proposed architecture

Same-origin deployment:

```text
Browser (React SPA)
  -> HTTPS /api/v1
Apache/cPanel -> Laravel public/index.php
  -> Controllers + Form Requests
  -> Application services / database transactions
  -> MySQL/MariaDB
  -> Database queue -> SMS.ir/email
  -> Zarinpal payment adapter
  -> Media storage
```

Design rules:

- The server recalculates prices, discount eligibility, tax, delivery, and totals. Client totals are previews only.
- `POST /orders`, admin POS order creation, payment creation, and provider callbacks are idempotent.
- Order creation locks applicable inventory rows and writes order, items, inventory movements, coupon redemption, payment intent, and audit record in one transaction.
- Order items snapshot product name, unit price, tax, and options so historical invoices never change with the catalog.
- Orders are voided/cancelled, not hard-deleted. Financial and inventory reversal records are append-only.
- Money is stored and calculated canonically as integer Tomans (`BIGINT`), never floating point. Store settings expose `display_money_unit=toman|rial`, defaulting to `toman`; choosing Rial changes presentation through an exact ×10 conversion and never rewrites historical monetary records.
- Store timestamps are stored in UTC; the API also returns ISO-8601. Persian dates are presentation-only. Business timezone is `Asia/Tehran` unless the owner chooses otherwise.
- Admin mutations require authorization policies and create audit records containing actor, action, before/after values, IP, user agent, and request ID.
- Pagination is mandatory for list endpoints. Filters are allow-listed and indexed.
- Public errors never expose stack traces or secrets.
- Tax defaults to disabled/zero until the owner supplies a rule; the value is never inferred from the demo UI.
- Delivery rules are server-owned and configurable through the settings API. Version 1 seeds the current UI behavior: the normal flat delivery fee comes from store settings, free delivery is enabled when the server-calculated item subtotal reaches 450,000 Tomans, and service-area restrictions are disabled. The schema/API also support changing the threshold, disabling free delivery, and defining service areas later without a backend redesign.
- Coupon rules are server-owned and configurable through coupon administration APIs. Version 1 seeds the three current UI coupons: `BERYOON1405` at 15 percent, `SARI_CITY` at 10 percent, and `WELCOME_OTRAGH` as 25,000 Tomans off a minimum 100,000-Toman subtotal. Initial behavior matches the UI by allowing one coupon per order; eligibility, activation, validity dates, usage limits, customer/category/item restrictions, stacking policy, and cancellation/refund treatment remain represented in the schema and API for later admin or AI-assisted UI development.
- Pre-order rules are server-owned and configurable. Initial values match the latest UI: immediate orders use today’s store state, inventory and daily capacity; pre-orders allow the next three days and the currently displayed delivery slots. The API/schema support future horizon, slot, cutoff and per-day/per-slot capacity controls.
- Historical discovery assumption (superseded by owner decision 2026-12-02): SnappFood was initially considered out of scope for version 1 and its POS tender/report option was to be hidden. The current approved contract is recorded at the top of this file and in `docs/PAYMENT_SYSTEM.md`.
- Loyalty is excluded from version 1. Existing UI loyalty fields are ignored/removed during API integration and reserved for a later approved version.
- Online order terms are versioned; each order stores the accepted terms version, timestamp, customer identity, IP, and user agent.
- Development starts from `docs/legal/DRAFT_POLICIES_FA.md`, an editable Persian privacy/consent/online-order/account-anonymization draft based on Iranian e-commerce and consumer-protection requirements. It is not represented as final legal advice; the owner must replace business placeholders and approve a published version before production.
- Customer order tracking uses authenticated conditional polling (`ETag`/`If-None-Match`) in version 1. WebSockets are not required on this cPanel host.

Authentication flow:

1. Customer login follows the existing modal: enter mobile number, receive a six-digit SMS.ir code, enter the code, and receive a Sanctum session. Customers do not have passwords.
2. Customer signup keeps the existing name/phone/address form, then adds the same OTP verification step before creating the account.
3. If an admin already created a customer with that normalized phone number, signup OTP is rejected with `409` and the customer is directed to login/activation. Successful login OTP claims the existing record and links its historical orders instead of creating a duplicate.
4. Membership/customer codes are display and lookup identifiers only; they are never credentials.
5. Admin login keeps the existing username/password form. Passwords are hashed. Forgotten admin passwords are reset only after an OTP sent to the admin's pre-verified SMS.ir phone.
6. OTPs expire after two minutes, are single-use and hashed at rest, allow at most five verification attempts, cannot be resent for 60 seconds, and are rate-limited by normalized phone and IP. Production responses and logs never reveal the code or whether a login phone exists.

## 5. Core data model

- `users` (`admin|customer` role), `password_reset_tokens`, `personal_access_tokens`
- `customers` (nullable `user_id`, unique normalized phone, sequential membership/customer codes, `birth_date`, `created_by_admin`, `claimed_at`, cached aggregates)
- `customer_addresses`
- `otp_challenges` (hashed code, purpose, expiry, attempts, resend limits, consumed timestamp)
- `menu_categories`, `menu_items`, `menu_item_options`, `menu_item_option_values`
- `daily_inventories`, `inventory_movements`
- `sales_channels`, `orders`, `order_items`, `order_item_options`, `order_status_history`
- `external_order_links`, `integration_events` (provider-neutral extension points; the earlier note that SnappFood was unused in version 1 is historical and superseded)
- `payments`, `payment_attempts`, `payment_webhook_events`
- `coupons`, `coupon_redemptions`
- `sms_campaigns`, `sms_messages`, `notification_templates`
- `register_shifts`, `z_reports`
- `store_settings`, `media`
- `idempotency_keys`
- `data_imports`, `data_import_rows`, `audit_logs`, `jobs`, `failed_jobs`

Database constraints include unique normalized phone, unique order number, unique membership code, non-negative amounts/quantities, foreign keys, order version for optimistic concurrency, and unique provider event IDs.

## 6. Security and operational requirements

- Argon2id/bcrypt password hashing, forced replacement of the demo admin password, secure/HttpOnly/SameSite cookies, session rotation, CSRF protection, and login throttling.
- Phone normalization, single-use hashed OTPs, short expirations, resend/attempt throttles, generic anti-enumeration responses, and a verified-phone gate for online customer accounts/orders.
- Strict request validation, output resources, policy checks, mass-assignment protection, upload MIME inspection, size limits, random filenames, and no executable uploads.
- CORS disabled for unrelated origins; security headers and Content Security Policy deployed in report-only mode before enforcement.
- Secrets only in server `.env`; never in Vite variables or Git.
- Payment callback signature/authority verification, exact amount/order matching, replay prevention, and asynchronous reconciliation.
- SMS.ir consent/status tracking, template allow-listing, retry limits, delivery status synchronization, and provider rate limits. OTP codes are never logged or returned to the production UI.
- Structured logs with request IDs, redaction, daily rotation, health endpoint, failed-job alerts, backup alerts, and disk/database capacity monitoring.
- Configurable retention jobs preserve orders, payments, invoices, inventory movements and audit logs for 10 years; SMS delivery records for 2 years; and OTP challenge metadata for 90 days. Inactive customer profiles remain until an approved deletion/anonymization request. Legal holds suspend scheduled removal, cleanup is idempotent, and every anonymization/purge run is audited.
- Recovery targets are RPO 24 hours and RTO 4 hours. Create encrypted off-host database and media backups daily, retain 30 daily and 12 monthly recovery points, verify integrity after each backup, alert on missed/failed backups, and perform a documented restore test on staging every quarter.
- PHPUnit/Pest feature tests, transaction/concurrency tests, policy tests, OpenAPI validation, frontend contract tests, static analysis, formatting, dependency audit, and a staging smoke test before production deployment.

## 7. Migration strategy

1. Freeze the current demo schema and export all retained values from one owner-designated authoritative browser. Because `localStorage` is browser-specific, unrelated browser copies are not merged automatically.
2. Build authentication, roles, schema, seeders, and public read APIs.
3. Connect storefront menu/settings without changing writes. ✅ (storefront reads + admin catalog/settings writes when API connected; order/customer writes remain local until Phase 3.)
4. Add customer profile/address APIs. ✅ (Slice A: `/customer/profile`, `/customer/addresses`, SPA OTP login/register/claim + admin password-reset screens.)
5. Add transactional order creation, inventory, coupons, versioned terms acceptance, and status polling. ✅ (Slice B/C.)
6. Add online admin/POS/CRM APIs, then reporting, SMS, and payment.
7. Run a controlled, idempotent localStorage-to-server import of categories, menu/items/images, customers, addresses, users/claim state, orders/items/status/feedback, inventory, campaigns and store settings. Preview and validate first, preserve legacy IDs in an import mapping, deduplicate by normalized phone, reject unsafe credentials, report every skipped/conflicting row, and audit the approved apply operation.
8. Switch server data to the source of truth and retain only session-safe client caching. Version 1 does not queue orders for later synchronization.

## 8. Implementation phases and approval gates

### Phase 0 — hosting proof and ADRs

- Finish owner decisions for authentication, delivery/coupons, currency, retention, and recovery targets; record the approved decision that version 1 requires active connectivity.
- Record ADRs superseding localStorage-only persistence and selecting the deployment topology.
- Produce deploy/rollback proof with an empty Laravel health endpoint.

Gate: owner approves confirmed hosting capabilities and architecture.

### Phase 1 — foundation ✅

- Laravel application, environment validation (`php artisan otragh:validate-environment`, enforced with `--deploy` in `deploy-backend.sh`), database migrations, seed strategy, API envelope, two-role authorization, SMS OTP foundation (fake driver until Phase 4 SMS.ir), audit logging, CI quality gates (Pint, PHPStan/Larastan, migration fresh/rollback, Composer audit, PHPUnit, OpenAPI path markers; PR workflow `backend-quality.yml`), health checks, and deployment scripts.

Gate: implementation complete on branch. Staging security/deployment review remains an ops checklist item before production cutover.

### Phase 2 — catalog and storefront ✅

- Public store/menu/settings APIs, media management, admin catalog/category CRUD, daily inventory, caching, SPA storefront hydration, and admin catalog/settings mutations against the API when connected.
- Acceptance coverage: unavailable/archived filtering, sellability/stock, cache invalidation, referenced-media delete rejection, archive visibility, store open/closed, seeded catalog smoke.

Gate: catalog and availability acceptance tests pass (feature suite).

### Phase 3 — customers and ordering ✅ (backend APIs; known partials below)

- Slice A ✅: customer OTP UI, admin forgotten-password OTP screens, profile/addresses APIs; membership-code-as-password removed from production auth flow. Caveat: SPA profile/address screens are not fully wired to the API clients yet (OTP UI is).
- Slice B ✅: versioned legal documents from draft FA policies, coupon admin CRUD + `POST /coupons/validate`, seeded `BERYOON1405` / `SARI_CITY` / `WELCOME_OTRAGH`. Caveats: registration `consents[]` is accepted but not persisted; coupon `allowed_*` category/item/segment fields are stored but not enforced at validate/checkout.
- Slice C ✅: `POST /checkout/quote`, idempotent `POST /orders`, cancel with inventory/coupon reversal, feedback, ETag status polling, `POST /admin/orders` (POS). Online payment next_action stubbed for Phase 4. Caveat: SPA checkout still largely localStorage; order API clients exist but are not the live UI path yet.

Gate: concurrency, idempotency, totals, cancellation, and authorization tests pass (Phase3OrderingTest + CouponAndLegalTest).

### Phase 4 — operations and integrations ✅

- Slice A ✅: Admin order management — list/show/transitions/void/invoice (+ PDF), and `PATCH /admin/orders/{order}` edit/reprice with inventory + version.
- Slice B ✅: SMS.ir Verify OTP adapter (fake default until `OTRAGH_SMS_DRIVER=smsir` + credentials), SMS campaigns/messages + webhook. Admin invoice SMS is explicit (`POST /admin/orders/{order}/invoice-sms`); creating a POS order does not send SMS.
- Slice C ✅: Zarinpal payments with Fake + Sandbox/live adapters (`OTRAGH_PAYMENT_DRIVER`), callback verify, reconcile job; online order next_action wired.
- Slice D ✅: Admin customers CRUD/segments/merge/archive, dashboard, reports/exports, shifts/Z-reports (+ PDF), audit-log list, admin account/revoke sessions, retention policy with floors.

Gate: provider adapters + fake/sandbox tests pass. Live SMS.ir/Zarinpal staging flip still requires owner secrets. Staging shared `.env` must use the public HTTPS `APP_URL` (not `localhost`) so payment callbacks return to the SPA; keep `OTRAGH_DEBUG_TOKEN` set only on staging for `_debug` OTP/session diagnostics.

### Phase 5 — production rollout

- Monitoring, backups, restore drill, data import if approved, operator training, connectivity/failure procedures, staged rollout, and rollback rehearsal.
- Debug-tooling cleanup: remove `App\Http\Controllers\Api\Debug\TempDebugController`, its `_debug` route group in `routes/api.php`, and the `OTRAGH_DEBUG_TOKEN` config/env entry (`docs/deployment/CPANEL_BACKEND.md` "Temporary diagnostic API"). Kept intentionally through Phase 4 for staging session/auth/OTP diagnostics; token-gated and non-production-only, so it carries no production risk while retained.

Gate: owner signs production readiness checklist.

### Post-version-1 candidate — offline POS synchronization

- Not included in version 1 and not required for production approval.
- If separately approved later: installable PWA caching, IndexedDB outbox, registered devices, stable mutation UUIDs, push/pull synchronization, per-mutation outcomes, conflict resolution, and explicit restrictions for payments and stale inventory.
- The Laravel server remains authoritative; an offline device never silently overwrites financial, inventory, or customer history.

### Git-managed UI and backend delivery

The source repository remains `git@github.com:telar-lab/otragh.git`. All network access is outbound from cPanel to GitHub; GitHub receives no cPanel SSH key, password, API token, hostname, or inbound access.

1. A pull request runs frontend lint/type checks/tests/build and backend formatting/static analysis/tests/migration checks.
2. After merge, GitHub Actions builds on Linux/PHP 8.4: `vendor/` with production Composer options and React's hashed `public/build/` assets. cPanel does not run Composer or Node.
3. CI creates an immutable release manifest containing the source commit, dependency lock hashes, build time, and release ID, then pushes the complete release to an environment-specific GitHub deploy branch. This uses only GitHub infrastructure.
4. In the cPanel dashboard, Git Version Control maintains separate clean clones for staging and production. A read-only deploy key belongs to cPanel and is registered on GitHub; this lets cPanel pull the private repository but does not let GitHub connect to cPanel. Because the hosting firewall blocks outbound SSH port 22, cPanel clones from `ssh://git@ssh.github.com:443/telar-lab/otragh.git`; host-key acceptance is completed through the cPanel Git interface.
5. A one-minute cPanel Cron invokes a checked-in, lock-protected direct deployment script for each environment. It performs a synchronous `git fetch` plus fast-forward-only update, compares repository HEAD with the deployed release marker, and directly materializes/retries the release. It does not depend on the host's broken cPanel UAPI executable.
6. The direct deployment script validates the manifest/environment, materializes a versioned release outside the web root, runs `php artisan migrate --force`, warms caches, switches the release, and runs local health checks. Persistent `.env`, `storage/`, and user uploads are never overwritten.
7. `deploy/staging` automatically follows a successful CI build from `main` and deploys to `dev.otragh3.ir`. `deploy/production` advances only through an owner-approved promotion of the exact staging-tested immutable release and deploys to `otragh3.ir`. Production never deploys directly from `main`.
8. Deployment and scheduler/queue cron commands use separate `flock` files so they cannot overlap. Each writes a redacted log visible through cPanel File Manager and emails only a short failure notification.
9. If the normal Cron fails, a temporary dashboard-created Cron can invoke the checked-in direct deploy script; cPanel UAPI and **Deploy HEAD Commit** are not required.
10. Rollback switches code/assets to the previous immutable release. Database migrations must be backward compatible because destructive schema rollback is not automatic.

Exact repository roots, release paths, executable paths, lock files and log files are environment configuration. The Cron entries are added through the cPanel dashboard after a staging proof confirms Git, locking, direct deployment and repository authentication under the cPanel account.

The release allow-list excludes `.git/`, development documentation, tests, source maps unless explicitly approved, local `.env` files, key files, and repository backup files such as the currently tracked `otragh-backup.bundle`.

## 9. Owner decisions

### Confirmed

- Roles: only `admin` (full management access) and `customer`.
- SMS: SMS.ir for operational messages, campaigns, and OTP.
- Authentication: customers use phone OTP only; signup and admin-created account claiming finish with OTP. Admin uses username/password and SMS OTP only for password recovery.
- Payment: online through Zarinpal; POS and cash are also recorded tender types.
- Online ordering: enabled, with terms displayed and acceptance recorded.
- Delivery: all delivery controls are persisted and exposed through the settings API. Initial values match the current UI—configurable flat fee, free delivery enabled from a 450,000-Toman subtotal, and unrestricted service area.
- Coupons: seed `BERYOON1405` (15 percent), `SARI_CITY` (10 percent), and `WELCOME_OTRAGH` (25,000 Tomans off with a 100,000-Toman minimum). Only one coupon applies per order initially. Full coupon lifecycle and rule fields are exposed for later UI development.
- Currency presentation: canonical storage/calculation remains integer Tomans. Admin can select Toman or Rial display through the settings API, defaulting to the current Toman UI; changing presentation never migrates stored financial values.
- Historical decision (superseded 2026-12-02): SnappFood was initially deferred from version 1. Current owner-approved contract is new POS source marker + `payment_method=online` + Provider `Snappfood` + Paid at order creation; see PR #139 and `docs/PAYMENT_SYSTEM.md`. Do not backfill historical `card_to_card` rows.
- Existing demo data: migrate all current values from one designated authoritative browser through a previewed and auditable one-time import. Production passwords/OTP secrets are never imported; customer records are claimed through OTP and the demo admin password is replaced.
- Pre-orders: seed the current three-day horizon and current UI delivery slots; expose configuration APIs for horizon, slots, cutoffs and capacities so future UI controls require no backend redesign.
- Retention: orders, payments, invoices, inventory movements and audit logs are retained for 10 years; SMS delivery records for 2 years; OTP challenge metadata for 90 days; inactive customer profiles until an approved deletion/anonymization request. Legal holds and financial-history preservation override routine deletion.
- Legal wording: use the repository’s Persian draft during development. The owner will edit and approve the final privacy policy, consent text, online-order terms and account anonymization notice before production; every published version and acceptance is retained.
- Recovery: RPO 24 hours and RTO 4 hours; encrypted off-host database/media backups daily; retention of 30 daily and 12 monthly recovery points; integrity verification and failure alerts; quarterly staging restore drill.
- Tax: not yet defined; version 1 starts with tax disabled/zero until a rule is approved.
- Loyalty: excluded from version 1; rules may be designed later.
- POS connectivity: version 1 is online-only. Offline order queuing and device synchronization are deferred to a separately approved post-version-1 phase.
- Domains and hosting constraints: recorded in section 3.
- Deployment promotion: `main` is source; `deploy/staging` auto-deploys passed CI to `dev.otragh3.ir`; `deploy/production` receives only an owner-approved promotion of the exact staging-tested release and deploys to `otragh3.ir`; rollback selects the previous immutable production release.

### Remaining

No product or architecture decisions remain. Provider credentials, database secrets, exact production filesystem paths and the authoritative browser export are deployment inputs collected during their corresponding implementation phase.
