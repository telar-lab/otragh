# Otragh Production Backend Discovery and Plan

Status: Discovery in progress — implementation requires owner approval after the remaining decisions in section 9 are answered.

Last UI review: GitHub `telar-lab/otragh`, commit `744575306acc77c6e9e7366a2d681fbbc6997cbb`.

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
- Offline POS: IndexedDB outbox with idempotency keys and explicit push/pull synchronization. Do not use `localStorage` as the source of truth.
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
- Production is `https://otragh.ir`; staging is `https://dev.otragh.ir`. Each environment serves its React UI and Laravel `/api/v1` from the same origin.
- SMS and OTP provider: SMS.ir API.
- Online payment gateway: Zarinpal. Offline tender types are POS and cash.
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
- `POST /orders`, payment creation, sync mutations, and provider callbacks are idempotent.
- Order creation locks applicable inventory rows and writes order, items, inventory movements, coupon redemption, payment intent, and audit record in one transaction.
- Order items snapshot product name, unit price, tax, and options so historical invoices never change with the catalog.
- Orders are voided/cancelled, not hard-deleted. Financial and inventory reversal records are append-only.
- Money is stored as integer Tomans (`BIGINT`), never floating point.
- Store timestamps are stored in UTC; the API also returns ISO-8601. Persian dates are presentation-only. Business timezone is `Asia/Tehran` unless the owner chooses otherwise.
- Admin mutations require authorization policies and create audit records containing actor, action, before/after values, IP, user agent, and request ID.
- Pagination is mandatory for list endpoints. Filters are allow-listed and indexed.
- Public errors never expose stack traces or secrets.
- Tax defaults to disabled/zero until the owner supplies a rule; the value is never inferred from the demo UI.
- Loyalty is excluded from version 1. Existing UI loyalty fields are ignored/removed during API integration and reserved for a later approved version.
- Online order terms are versioned; each order stores the accepted terms version, timestamp, customer identity, IP, and user agent.
- Customer order tracking uses authenticated conditional polling (`ETag`/`If-None-Match`) in version 1. WebSockets are not required on this cPanel host.

Authentication flow:

1. Customer login follows the existing modal: enter mobile number, receive a six-digit SMS.ir code, enter the code, and receive a Sanctum session. Customers do not have passwords.
2. Customer signup keeps the existing name/phone/address form, then adds the same OTP verification step before creating the account.
3. If an admin already created a customer with that normalized phone number, successful OTP verification claims the existing record and links its historical orders instead of creating a duplicate.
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
- `orders`, `order_items`, `order_item_options`, `order_status_history`
- `payments`, `payment_attempts`, `payment_webhook_events`
- `coupons`, `coupon_redemptions`
- `sms_campaigns`, `sms_messages`, `notification_templates`
- `register_shifts`, `z_reports`
- `store_settings`, `media`
- `idempotency_keys`, `sync_clients`, `sync_mutations`
- `audit_logs`, `jobs`, `failed_jobs`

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
- Daily database backup, media backup, encryption in transit, off-host retention, and quarterly restore drills. Proposed starting targets: RPO 24 hours and RTO 4 hours, subject to owner approval.
- PHPUnit/Pest feature tests, transaction/concurrency tests, policy tests, OpenAPI validation, frontend contract tests, static analysis, formatting, dependency audit, and a staging smoke test before production deployment.

## 7. Migration strategy

1. Freeze the current demo schema and export local data only if it must be retained.
2. Build authentication, roles, schema, seeders, and public read APIs.
3. Connect storefront menu/settings without changing writes.
4. Add customer profile/address APIs.
5. Add transactional order creation, inventory, coupons, versioned terms acceptance, and status polling.
6. Add admin/POS/CRM APIs, then reporting, SMS, payment, and offline sync.
7. Run a controlled localStorage-to-server import once, with validation and duplicate resolution by normalized phone.
8. Switch server data to the source of truth; retain only session-safe cache and the POS IndexedDB outbox.

## 8. Implementation phases and approval gates

### Phase 0 — hosting proof and ADRs

- Finish owner decisions for authentication, delivery/coupons, currency, retention, recovery targets, and offline requirements.
- Record ADRs superseding localStorage-only persistence and selecting the deployment topology.
- Produce deploy/rollback proof with an empty Laravel health endpoint.

Gate: owner approves confirmed hosting capabilities and architecture.

### Phase 1 — foundation

- Laravel application, environment validation, database migrations, seed strategy, API envelope, two-role authorization, SMS OTP foundation, audit logging, CI quality gates, health checks, and deployment scripts.

Gate: security and deployment review passes on staging.

### Phase 2 — catalog and storefront

- Public store/menu/settings APIs, media management, admin catalog/category CRUD, daily inventory, caching, and frontend read integration.

Gate: catalog and availability acceptance tests pass.

### Phase 3 — customers and ordering

- Customer registration/login/recovery, addresses, coupons, transactional orders, terms acceptance, inventory movements, history, feedback, polling-based live tracking, and POS creation.

Gate: concurrency, idempotency, totals, cancellation, and authorization tests pass.

### Phase 4 — operations and integrations

- Admin order workflows, SMS.ir campaigns/OTP delivery, Zarinpal, delivery status/callback handling, shifts, Z-reports, exports, dashboard, and reconciliation.

Gate: provider sandbox and financial reconciliation tests pass.

### Phase 5 — offline POS and production rollout

- IndexedDB outbox, sync protocol, conflict rules, monitoring, backups, restore drill, data import, operator training, staged rollout, and rollback rehearsal.

Gate: owner signs production readiness checklist.

### Git-managed UI and backend delivery

The source repository remains `git@github.com:telar-lab/otragh.git`. All network access is outbound from cPanel to GitHub; GitHub receives no cPanel SSH key, password, API token, hostname, or inbound access.

1. A pull request runs frontend lint/type checks/tests/build and backend formatting/static analysis/tests/migration checks.
2. After merge, GitHub Actions builds on Linux/PHP 8.4: `vendor/` with production Composer options and React's hashed `public/build/` assets. cPanel does not run Composer or Node.
3. CI creates an immutable release manifest containing the source commit, dependency lock hashes, build time, and release ID, then pushes the complete release to an environment-specific GitHub deploy branch. This uses only GitHub infrastructure.
4. In the cPanel dashboard, Git Version Control maintains separate clean clones for staging and production. A read-only deploy key belongs to cPanel and is registered on GitHub; this lets cPanel pull the private repository but does not let GitHub connect to cPanel. GitHub host-key acceptance is completed through the cPanel Git interface.
5. A one-minute cPanel Cron invokes a checked-in, lock-protected `ops/cpanel/pull-and-deploy.sh` for each environment. The script performs a synchronous `git fetch` plus fast-forward-only update. It invokes cPanel's local `VersionControlDeployment create` UAPI command only when the checked-out commit changed.
6. The checked-in `.cpanel.yml` materializes a versioned release outside the web root, validates the manifest/environment, runs `php artisan migrate --force`, warms caches, switches the release, and runs local health checks. Persistent `.env`, `storage/`, and user uploads are never overwritten.
7. Staging automatically follows its deploy branch. Production follows a separate deploy branch that GitHub Actions updates only after the exact staging-tested commit receives owner approval. cPanel then detects and deploys it on the next cron run.
8. Deployment and scheduler/queue cron commands use separate `flock` files so they cannot overlap. Each writes a redacted log visible through cPanel File Manager and emails only a short failure notification.
9. If Cron is unavailable or fails, the dashboard fallback is **Git Version Control → Update from Remote → Deploy HEAD Commit**.
10. Rollback switches code/assets to the previous immutable release. Database migrations must be backward compatible because destructive schema rollback is not automatic.

Exact repository roots, release paths, executable paths, lock files, log files, and branch names are environment configuration. The Cron entries are added through the cPanel dashboard after a staging proof confirms that Git, `flock`, UAPI, and the deploy key work under the cPanel account.

The release allow-list excludes `.git/`, development documentation, tests, source maps unless explicitly approved, local `.env` files, key files, and repository backup files such as the currently tracked `otragh-backup.bundle`.

## 9. Owner decisions

### Confirmed

- Roles: only `admin` (full management access) and `customer`.
- SMS: SMS.ir for operational messages, campaigns, and OTP.
- Authentication: customers use phone OTP only; signup and admin-created account claiming finish with OTP. Admin uses username/password and SMS OTP only for password recovery.
- Payment: online through Zarinpal; POS and cash are also recorded tender types.
- Online ordering: enabled, with terms displayed and acceptance recorded.
- Tax: not yet defined; version 1 starts with tax disabled/zero until a rule is approved.
- Loyalty: excluded from version 1; rules may be designed later.
- Domains and hosting constraints: recorded in section 3.

### Remaining — ask and answer one at a time

1. Delivery pricing rules and service-area restrictions.
2. Coupon types, eligibility, limits, stacking, expiry, cancellation, and refund behavior.
3. Currency confirmation (the UI currently assumes Tomans).
4. Whether SnappFood orders are manual POS entries or imported through an official integration.
5. Offline POS expectations and maximum acceptable sync delay.
6. Whether existing browser demo data should be migrated or discarded.
7. Data retention, privacy/consent/terms wording ownership, RPO/RTO, and off-host backup retention.
8. Git deployment branches and promotion rule for `dev.otragh.ir` and `otragh.ir`.
