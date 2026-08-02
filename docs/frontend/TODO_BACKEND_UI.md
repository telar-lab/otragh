# Backend-ready UI TODO

This file tracks backend capabilities that are required or intentionally modeled in the API but are absent or incomplete in the current React UI. It is the handoff list for future developer- or AI-assisted frontend work. Backend implementation must keep these contracts ready even when the first UI release does not expose every control.

## Required for the first backend-integrated release

- [x] Hydrate public storefront categories, menu items, and store settings from `GET /api/v1/storefront` (localStorage remains write/fallback until Phase 3).
- [x] Admin username/password login against Sanctum; admin catalog/category/settings mutations use `/api/v1/admin/*` when the API is connected.
- [x] Replace customer password login with the six-digit SMS.ir OTP request/verify flow.
- [x] Add OTP verification after customer signup and support claiming an admin-created customer by normalized phone.
- [x] Add the admin forgotten-password OTP and password-reset screens.
- [x] Backend: versioned terms APIs + order acceptance fields (`GET /legal/documents/{type}/current`, quote/order `accepted_terms_version`). SPA checkout terms UI still needs wiring to these endpoints.
- [ ] Add explicit versioned terms display and acceptance at checkout (SPA).
- [ ] Add separate required terms/privacy acknowledgement and optional marketing-SMS consent controls; never infer consent from silence or bundle optional marketing with ordering.
- [ ] Send roasting level, add-ons and item notes as structured option IDs/values instead of synthetic menu-item IDs and names.
- [ ] Add Zarinpal redirect, return, success, failure and retry routes.
- [ ] Replace destructive customer account deletion with a deactivate/anonymize request that preserves financial history.
- [ ] Add API loading, validation, authorization, conflict, rate-limit and retry states throughout the SPA.
- [ ] Replace full local arrays with server pagination/filtering in admin orders, customers, inventory, campaigns, reports and audit views.
- [ ] Handle optimistic `409` conflicts when administrators edit stale records.
- [ ] Hide loyalty earning/redemption/account controls in version 1 while loyalty remains deferred.
- [ ] Hide the current SnappFood POS payment/report controls in version 1.
- [ ] Add a one-time admin export/preview/apply migration wizard for the owner-designated browser’s localStorage data, including validation/conflict review and an explicit final confirmation.

## Settings and policy controls not currently exposed

- [ ] Add an admin Toman/Rial display selector backed by `display_money_unit`; default is Toman.
- [ ] Add free-delivery enable/disable and minimum-subtotal controls; defaults are enabled and 450,000 Tomans.
- [ ] Add service-area mode and postal-code/polygon management; default is unrestricted.
- [ ] Add full coupon administration: activation, validity, usage limits, eligibility, stacking, cancellation and refund behavior.
- [ ] Add versioned online-order terms/privacy/consent content management.
- [ ] Add configurable pre-order horizon, delivery slots, per-day/per-slot capacity and cutoff controls.
- [ ] Add expanded tax-rule controls when the owner supplies the final tax policy.

## Operations and administration

- [ ] Add inventory movement history and reasoned stock-adjustment screens.
- [ ] Add customer merge, archive/anonymization status and account-claim state screens.
- [ ] Add immutable audit-log browsing with actor/resource/date/request-ID filters.
- [ ] Add admin account management and “revoke other sessions”.
- [ ] Add retention-policy visibility and guarded editing, legal-hold status, and cleanup-run summaries.
- [ ] Add real register-shift opening/closing, counted cash, variance and persisted Z-report history.
- [ ] Add asynchronous CSV/XLSX export job progress and download history.
- [ ] Add SMS campaign scheduling/cancellation and per-recipient delivery status.
- [ ] Add payment attempt, verification, failure and reconciliation views.
- [ ] Add media metadata/alternative-text management and safe removal feedback.
- [ ] Add a read-only backup/recovery dashboard showing freshness, integrity, off-host replication, alerts and quarterly restore-drill results without exposing credentials or backup downloads.

## Optional or deferred

- [ ] Decide whether favorites remain device-local or synchronize to customer accounts.
- [ ] Design loyalty administration and customer UI only after loyalty rules receive separate approval.
- [ ] Add SnappFood/marketplace connection, import monitoring, external-order reconciliation and channel reporting only after an official integration is separately approved; use the provider-neutral sales-channel/external-order backend extension points.
- [ ] Design offline POS/PWA synchronization only as a separately approved post-version-1 project.
