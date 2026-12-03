# Backend-ready UI TODO

This file tracks backend capabilities that are required or intentionally modeled in the API but are absent or incomplete in the current React UI. It is the handoff list for future developer- or AI-assisted frontend work. Backend implementation must keep these contracts ready even when the first UI release does not expose every control.

## Required for the first backend-integrated release

- [x] Hydrate public storefront categories, menu items, and store settings from `GET /api/v1/storefront`.
- [x] Admin username/password login against Sanctum; admin catalog/category/settings mutations use `/api/v1/admin/*`.
- [x] Replace customer password login with the six-digit SMS.ir OTP request/verify flow.
- [x] Add OTP verification after customer signup and support claiming an admin-created customer by normalized phone.
- [x] Add the admin forgotten-password OTP and password-reset screens.
- [x] Session via `GET /api/v1/me` + logout; purge legacy localStorage keys on boot (discard demo browser data; no import wizard on staging).
- [x] Admin customers CRM/POS search-create against `/api/v1/admin/customers`.
- [x] Admin POS + history orders against `/api/v1/admin/orders` (transitions/void); Snappfood source marker is available behind the Staging feature flag and new Snappfood POS orders use Online / provider Snappfood / Paid-at-order-time (PR #139 merged to Develop at `63b332c...`; not yet Staging-verified).
- [x] Reports KPIs from `/api/v1/admin/dashboard`; SMS campaigns from `/api/v1/admin/sms/*`.
- [x] Public checkout via quote/order APIs; terms from `GET /legal/documents/online_order_terms/current`; online payment start + redirect.
- [x] Customer account orders/profile/addresses against customer APIs; loyalty tab hidden in v1.
- [ ] Add separate required privacy acknowledgement and optional marketing-SMS consent controls at signup/checkout.
- [ ] Send roasting level, add-ons and item notes as structured option IDs/values instead of synthetic menu-item IDs and names (when menu options are configured).
- [ ] Add dedicated Zarinpal return success/failure/retry routes in the SPA router (callback currently handled by backend + payment start redirect).
- [ ] Replace any remaining destructive account-deletion UX with deactivate/anonymize request that preserves financial history.
- [ ] Add richer API loading skeletons, conflict (`409`) retry UX, and rate-limit messaging throughout the SPA.
- [ ] Expand server pagination UI for very large customer/order lists (basic page/meta wired; polish infinite scroll / page controls).
- [ ] ~~localStorage import wizard~~ — deferred/discarded for staging cutover; revisit only if owner needs a one-time browser import.

## Settings and policy controls not currently exposed

- [ ] Add an admin Toman/Rial display selector backed by `display_money_unit`; default is Toman.
- [ ] Add free-delivery enable/disable and minimum-subtotal controls; defaults are enabled and 450,000 Tomans.
- [ ] Add service-area mode and postal-code/polygon management; default is unrestricted.
- [ ] Add full coupon administration UI (API exists; SPA settings do not expose CRUD yet).
- [ ] Add versioned online-order terms/privacy/consent content management UI.
- [ ] Add configurable pre-order horizon, delivery slots, per-day/per-slot capacity and cutoff controls.
- [ ] Add expanded tax-rule controls when the owner supplies the final tax policy.

## Operations and administration

- [ ] Add inventory movement history and reasoned stock-adjustment screens.
- [ ] Add customer merge UI (API exists; CRM archive is wired).
- [ ] Add immutable audit-log browsing with actor/resource/date/request-ID filters.
- [ ] Add admin account management and “revoke other sessions”.
- [ ] Add retention-policy visibility and guarded editing, legal-hold status, and cleanup-run summaries.
- [ ] Add real register-shift opening/closing, counted cash, variance and persisted Z-report history.
- [ ] Add asynchronous CSV/XLSX export job progress and download history.
- [x] Add SMS per-recipient delivery status detail view.
- [ ] Add payment attempt, verification, failure and reconciliation views.
- [ ] Add media metadata/alternative-text management and safe removal feedback.
- [ ] Add a read-only backup/recovery dashboard showing freshness, integrity, off-host replication, alerts and quarterly restore-drill results without exposing credentials or backup downloads.

## Optional or deferred

- [ ] Decide whether favorites remain device-local or synchronize to customer accounts (currently in-memory only).
- [ ] Design loyalty administration and customer UI only after loyalty rules receive separate approval.
- [ ] Add external SnappFood/marketplace API synchronization (automated order ingestion/status sync) only after an official integration is separately approved. This is distinct from the existing POS source marker and payment classification.
- [ ] Design offline POS/PWA synchronization only as a separately approved post-version-1 project.
