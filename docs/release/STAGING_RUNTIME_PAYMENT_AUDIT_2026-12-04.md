## 2026-12-06 — Latest Staging runtime and payment boundary

- Develop source: `1ff748a288e23055334a16c0139675a5665cfde2`; official Backend CI and cPanel release workflow #146 / `47576082332`: SUCCESS.
- Current `deploy/staging` package SHA: `d2df8b106554f206f086fefc98bc570c5abc8954`; public `release.json` source/ref/run: `1ff748a288e23055334a16c0139675a5665cfde2` / `develop` / `47576082332`.
- Owner-supplied runtime checks: `/release.json` matches expected source/build; `/up` returns `Application up`; `/api/v1/meta` returns API 1.0.0, Asia/Tehran, toman. These are owner-provided outputs, not independent cPanel marker or served-asset verification.
- Owner reports the two read-only Staging DB preflight counts were zero and private approval was bound to this exact package SHA. Staging poller row 1 was restored to its original command and `* * * * *`; do not touch Scheduler/Queue or Production Cron.
- Mobile smoke: payment-link creation and opening the actual gateway page PASS. No amount was paid; callback, server-side verification, settlement, retry/idempotency and reconciliation remain NOT TESTED. Do not mark end-to-end payment as accepted.
- Admin auth/data, invoice/customer creation, invoice SMS, category/menu creation, invoice selection persistence after refresh, customer login, storefront order creation and customer account data are owner-reported PASS on mobile.
- One transient `session is not valid` message occurred once, then did not recur after refresh/retry and repeated tests. Cause unknown; do not claim fixed. Desktop/laptop QA remains pending.
- No real payment or SMS test is authorized by this checkpoint. Use Zibal Sandbox/mocks for payment lifecycle; any real SMS requires separate explicit approval and an owner-controlled test destination.
- Production and `deploy/production` remain **FROZEN / NO TOUCH**.
- Mandatory quality policy is documented in `docs/operations/QUALITY_GATE_POLICY_FA.md`; PR #191 adds all-PR/all-Develop CI triggers and the no-F12 automation-first rule. Issue #39 still needs Owner/Admin required-check configuration.

---

# Staging Runtime & Payment Audit — 2026-12-04

## Executive decision

**Staging is deployed and responds, but full Staging acceptance is NOT complete. Online checkout and Zibal payment are implemented in Develop, but end-to-end operation on the active Staging runtime is NOT VERIFIED. Do not enable Production or perform real-money transactions.**

This checkpoint supersedes older release notes where they conflict with the owner-supplied runtime evidence below.

## Exact current evidence

Owner supplied runtime evidence on 2026-12-04:

- `https://dev.otragh3.ir/api/v1/meta` returned API version `1.0.0`, minimum frontend `0.0.0`, timezone `Asia/Tehran`, money unit `toman`.
- `https://dev.otragh3.ir/release.json` returned:
  - source_commit: `e80a738fa2b9121bbf75302ee7bb1a408cab3b34`
  - source_ref: `develop`
  - build_run_id: `47365592891`
  - built_at: `2026-12-04T15:32:07Z`
- The same source SHA is current Develop HEAD at audit time.
- GitHub Actions run `47365592891` (Backend CI and cPanel release, workflow_dispatch, develop, exact SHA above) completed SUCCESS.
- Backend quality run `47362870904` completed SUCCESS on the same Develop SHA.
- `GET /` returned HTTP 200, `Content-Type: text/html`, but `Cache-Control: public`.
- `GET /release.json` returned HTTP 200 and `Cache-Control: no-store, no-cache, must-revalidate`.
- User supplied the cPanel `release.json` content and it matches the public endpoint's source identity. The active cPanel release marker/package SHA was not independently inspected in this audit.

## Runtime cache discrepancy — open

The Develop `backend/public/.htaccess` contains a `FilesMatch` rule intended to set `Cache-Control: no-store, no-cache, must-revalidate` for both `index.html` and `release.json`, and immutable one-year caching for fingerprinted assets.

Observed root response is `Cache-Control: public`, which does not match that intended rule. Possible explanations include a different document-root/.htaccess being applied, host-level cache/header override, or a stale/different served document. Do not assume the rule is effective merely because it exists in the Git artifact.

Required next diagnostic:
1. Inspect the active cPanel document-root `.htaccess` and exact active release path read-only.
2. Compare served `index.html` asset filenames with the current package.
3. Re-check response headers after identifying the effective config.
4. Do not edit cPanel or purge caches as part of this audit.

Note: the previous curl output included session and XSRF cookie values. Never store those values in issues/docs; redact `Set-Cookie` in future evidence.

## Online checkout implementation — code exists, runtime acceptance pending

Develop contains:
- `CheckoutController` and `CheckoutQuoteService`
- customer-authenticated `POST /api/v1/checkout/quote`
- customer-authenticated `POST /api/v1/orders`
- customer order payment initiation `POST /api/v1/orders/{order}/payments`
- customer payment status/read routes
- `PaymentService`, provider abstraction and payment lifecycle persistence
- frontend checkout submission helper using quote-authoritative `accepted_terms_version`.

Issue #109 documents the owner-observed checkout validation failure. The original storefront sales-channel bootstrap defect was addressed by PR #167 and merged into Develop; dedicated tests and post-merge Develop CI passed. However Issue #109 explicitly remains open until the exact active Staging package is tested and owner flow passes. Do not claim online order creation is fixed in live Staging based only on CI.

## Zibal implementation — code exists, gateway round-trip pending

Develop contains `ZibalPaymentProvider` implementing Request, Verify and Inquiry. The adapter converts Toman to Rial exactly once (x10), and server-side verification checks the reported amount/status. Callback route is `GET /api/v1/payments/zibal/callback`. Payment callback inbox, idempotency, reconciliation and review-required handling are present in code/tests.

Issue #37 records that Zibal replaced the historical Zarinpal implementation mismatch and that Staging payment flags are enabled only for sandbox QC. Its acceptance remains open:
- safely confirm Staging uses Zibal Sandbox without exposing secrets;
- customer Online Checkout and Payment Link request → redirect → callback → server Verify;
- duplicate/early/late callback, timeout/unknown, amount mismatch, inquiry/reconciliation;
- invoice/customer account/report consistency.

Issue #43 remains open for the full customer-owned online-checkout lifecycle (ownership, idempotency, retry, eligibility, concurrency and status behavior). Thus **Zibal integration is implemented in source, but actual Staging payment availability/success is unproven**.

## Current repository / release governance

- Canonical Develop HEAD: `e80a738fa2b9121bbf75302ee7bb1a408cab3b34`.
- `deploy/staging` package branch HEAD at audit: `730447b59425b09ed1b3c9dcfc50b628c5e8d859` (package SHA; do not confuse with source SHA in release manifest).
- `main` and `develop` histories are diverged. PR #32 (develop → main) remains open and explicitly BLOCKED — DO NOT MERGE until main-only commits are inventoried and reconciled. Do not force-update either branch.
- `deploy/production` remains frozen / no-touch.
- Branch inventory is paginated; at least 114 branches were returned across the first two pages. This audit identified the four canonical refs plus numerous payment, issue-fix, documentation and test branches. Do not bulk-merge or delete branches by name alone; reconcile each against merged PRs and its ancestry first.
- Only one open PR was returned by the first 100-item PR listing: PR #32. This does not imply all historical PRs are merged cleanly; inspect closed/merged PRs and branch ancestry for a complete cleanup inventory.
- Open issues include #109, #37, #43, #33, #115, #83, #82, #79, #56, #51, #50, #49, #39, #36, #31, #30, #29, #28, #27, #26, #23, #22, #21, #20, #6, #97, #111, #114, #138, #158, #159, #160 and #162. Some are implementation-complete but explicitly waiting for Staging owner QC; do not close them based on CI alone.

## Immediate execution order

1. Reconcile runtime cache discrepancy and verify active cPanel release marker + served asset hashes (read-only).
2. On the exact deployed SHA, reproduce #109 with synthetic data; capture only endpoint, HTTP status, sanitized validation field names and response structure.
3. Confirm sandbox mode and non-secret gateway selection. Never print or request merchant credentials.
4. Run mocked/sandbox-only Zibal lifecycle: payment request, redirect, callback, server verify, amount check, idempotency, retries, duplicate/early/late callbacks and reconciliation.
5. Verify Online, POS and Cash order creation independently and reconcile order/payment/invoice/account/report states.
6. Continue the remaining Staging QC matrix from Issue #33; close each issue only after explicit acceptance evidence.
7. Perform a paginated branch/PR/issue reconciliation. Preserve branches whose commits are not yet integrated or whose provenance is uncertain.
8. Keep Production frozen until all Staging gates are accepted and a separate explicit Production approval is recorded.

## Safety constraints

- No real-money charge, refund or settlement.
- No live Zibal credentials in chat, logs, PRs or docs.
- No real SMS without separate per-test approval to an owner-controlled number.
- No manual database writes, manual migrations, cPanel edits, cron/scheduler changes or Production access during diagnosis.
- Do not claim PASS for checkout/payment until a full sandbox/mock round-trip and consistency checks pass.
