# Admin Session Bootstrap Reliability

**Status:** Merged to `develop` and deployed to Staging on 2026-12-04; follow-up Admin data reliability work is tracked in `ADMIN_DASHBOARD_DATA_RELIABILITY.md`  
**Scope:** Frontend session bootstrap and initial application data loading  
**Branch:** `fix/admin-session-bootstrap-reliability`

## Confirmed source-level failure modes

1. The previous `fetchMe()` implementation treated both HTTP 401 and 403 as an absent session. A 403 is an authorization response and must not be interpreted as proof that the browser has no authenticated session.
2. The previous implementation returned `null` for other API errors and could synthesize an Admin user from the `otragh_admin_session` localStorage marker after a network failure. A browser cache marker is not authentication evidence.
3. The application bootstrap used `Promise.all()` for the public storefront snapshot and session lookup. A failure in either request could prevent the successful result of the other from being applied.
4. The CSRF-cookie bootstrap did not check the HTTP response status, allowing an unsuccessful CSRF endpoint response to pass as a successful bootstrap step.

## Changes in this branch

- The server's `GET /api/v1/me` response is the only source of authenticated identity, including immediately after an Admin login.
- Admin login now confirms the new browser session with `/api/v1/me` before the UI accepts the login and writes its non-authoritative local display marker. Both a missing Admin identity and any `/me` confirmation failure (including 403, 419, 429, 5xx, or network errors) use the stable `ADMIN_SESSION_NOT_CONFIRMED` classification, preserve the underlying status for diagnostics, and are not misreported as incorrect credentials or counted as failed password attempts.
- Only an explicit HTTP 401 from `/api/v1/me` clears the cached Admin marker and resolves as unauthenticated.
- HTTP 403, 419, 429, 5xx, and network failures remain errors; they are not converted into logout.
- The CSRF-cookie request now throws a typed API error when the endpoint returns a non-success HTTP status.
- Concurrent callers share one in-flight CSRF-cookie handshake. This prevents parallel initial Admin data requests from issuing competing Sanctum cookie handshakes during dashboard bootstrap.
- Session bootstrap has explicit outcomes: `authenticated`, `unauthenticated`, and `unavailable`.
- Transient session bootstrap failures receive at most two retries (300 ms and 900 ms delays). Exhaustion preserves the requested Admin route and presents a retry action rather than forcing logout.
- Storefront snapshot loading and session validation are independent. A failure in one no longer discards a successful result from the other.
- Post-login catalog refresh applies the public storefront snapshot and the full Admin catalog independently; a failure in one request no longer discards the successful result of the other, and the UI retains a clear partial-load error.
- Added deterministic tests for authenticated, unauthenticated, transient failure, forbidden authorization response, recovery, actual `/me` 401/403/503 classification, CSRF endpoint failure, and concurrent CSRF handshake deduplication.

## Verification still required

- Complete repository CI on exact PR head `47029882db642aeeebe11c1d8efe8cb814a941c6`: TypeScript check, frontend unit tests, production frontend build, backend quality gates, MySQL/InnoDB idempotency/replay, payment reservation concurrency, committed-secret scan, and production dependency audit — all passed in workflow `47392402881`.
- Final source diff reviewed: nine files, scoped to session/bootstrap, independent catalog refresh, regression tests and release documentation; no unrelated changes identified.
- On Staging, verify the exact deployed commit SHA before runtime checks.
- With sanitized browser/network evidence, inspect status codes for `/sanctum/csrf-cookie`, `POST /api/v1/auth/admin/login`, `GET /api/v1/me`, and the first Admin data requests. Never collect or publish cookies, session IDs, XSRF tokens, Authorization headers, passwords, or secret environment values.
- Verify effective runtime session configuration on the server without exposing secret values: session driver/table availability, stable APP_KEY, APP_URL and SESSION_DOMAIN alignment, SANCTUM_STATEFUL_DOMAINS, HTTPS cookie flags, and session persistence.
- Staging acceptance: fresh login, immediate `/me`, parallel Admin requests, reload, delayed first response, CSRF refresh, expired/revoked session, and isolated partial API failure/recovery.
- Record the exact tested SHA and evidence in the release checkpoint.

## Release safety

- The original session-bootstrap fix is included in `develop` commit `8ef0c1e623138b16ea1cf93ec19a742d80e00fed` and was verified live on Staging (`build_run_id=47404213448`).
- Owner runtime feedback identified intermittent Admin data-loading warnings after deployment; see `ADMIN_DASHBOARD_DATA_RELIABILITY.md` for the follow-up investigation and remediation.
- Production remains **FROZEN / NO TOUCH**.
- Do not merge to `main` or deploy Production as part of this issue.
- Staging deployment and runtime validation are separate gates after CI and review pass.
