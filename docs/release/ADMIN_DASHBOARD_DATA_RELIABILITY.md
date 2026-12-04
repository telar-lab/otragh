# Admin Dashboard Data Reliability

**Status:** Implemented on `fix/admin-dashboard-data-reliability`; exact-head CI passed; Staging deployment and owner acceptance pending  
**Base:** `8ef0c1e623138b16ea1cf93ec19a742d80e00fed`  
**Scope:** Admin connectivity bootstrap, session recovery after isolated 401 responses, and complete order-history loading

## Owner-observed Staging behavior

After the session-bootstrap fix was deployed and its live release identity verified, the owner reported intermittent behavior during Admin entry:

- A red server-data/connectivity warning appeared.
- The all-time order list reported that its full history might be incomplete even though server summary statistics loaded.
- Once, a bottom-left “Admin session is invalid” toast appeared.
- Repeated refresh/login attempts eventually produced a normal panel.

This is not accepted as a successful resolution. Warnings must not be hidden and partial order data must not be represented as complete.

## Source-level findings

1. **Storefront and Admin connectivity were coupled.** In `App.tsx`, `apiOnline` was set only from the public storefront snapshot result. A transient storefront failure could therefore disable all Admin API loading even when `/api/v1/me` had just confirmed an authenticated Admin session. The Admin catalog effect could also set the entire API offline after one catalog request failed.
2. **Every CSRF helper call could issue another cookie request.** `ensureCsrfCookie()` deduplicated only in-flight calls. Existing readable Sanctum XSRF cookies were not reused, so repeated Admin GETs and sequential order pages could trigger unnecessary cookie handshakes. A 419 must still force a fresh handshake.
3. **Order history used offset pagination.** A new order inserted at the front while pages were being fetched could shift later offsets. Deduplication prevented duplicates but could not recover a skipped row.
4. **Full history scans could overlap.** Initial loading, manual refresh and a poll-triggered full refresh could start independent scans.
5. **A single orders-poll 401 immediately logged out the UI.** The poller did not independently verify whether the shared Sanctum session was still valid through `/api/v1/me`.

## Changes in this branch

- Decouple Admin API availability from the public storefront snapshot. A confirmed session can proceed to Admin data loading; a successful Admin catalog response also establishes API reachability. A single resource failure no longer marks the entire API offline or clears the last known catalog.
- Reuse an existing readable `XSRF-TOKEN` cookie. Only issue a cookie handshake when no token is present; a 419 explicitly forces a new, shared handshake.
- Add an optional cursor mode to the Admin orders endpoint. It uses deterministic `created_at DESC, id DESC` keyset pagination.
- Freeze each cursor scan to the maximum order ID captured on its first page. All pages use the same `snapshot_max_id`, so records inserted during the scan cannot shift the result set or corrupt its expected total.
- Add a strict cursor collector that checks cursor progress and exact unique-record coverage. It throws instead of returning partial history as complete.
- Replace the Admin full-history offset loop with the cursor collector. Keep the last known complete order list if a later page fails.
- Deduplicate full-history refreshes with a shared in-flight promise. A visible refresh can promote an already-running silent scan to the loading state.
- After an orders endpoint returns 401, verify the shared session with `/api/v1/me`. Only an explicit unauthenticated result triggers logout; a confirmed Admin session is retained and the failed endpoint is retried or backed off. A transient failure of `/me` is not treated as logout.
- Keep the order polling effect stable when the parent recreates its logout callback.
- Include nested API test files in the standard frontend test command.

## Regression coverage added

- Cursor collector returns only complete unique collections, preserves the first-page snapshot token, rejects incomplete totals, rejects missing/non-progressing cursors, propagates request failures and enforces a page safety limit.
- Session recheck distinguishes authenticated, unauthenticated and unavailable outcomes.
- CSRF tests verify existing-cookie reuse and forced refresh after a 419.
- Backend API test inserts a newer order between cursor pages and verifies the remaining original snapshot is returned without offset shifts.

## Verification and release gates

- PR #177 exact head `7063ade7959cd21a015f2b3256c6365b842a9926` passed Backend quality gates workflow run #768 (`47413260145`).
- Verified successful steps: secret scan; TypeScript; all root and nested frontend tests; production frontend build; Pint (389 PHP files); PHPStan; SQLite migration fresh/rollback/re-migrate; Composer audit; 350 PHP tests / 2,162 assertions; MySQL/InnoDB idempotency; MySQL/InnoDB payment reservation concurrency; production npm audit; backend release package smoke test.
- Run frontend TypeScript check, all root and nested frontend tests, production frontend build, backend quality gates and the complete repository CI on the exact PR head after any subsequent code change.
- Review the full diff and exact backend cursor pagination behavior before merge.
- After merge to `develop`, publish and activate the exact Staging package through the official release process; verify live `/release.json` before asking the owner to test.
- Focused Staging acceptance: fresh Admin login; initial load when the public storefront snapshot is independently unavailable; all-time history with more than 100 orders; an order arriving while history is being fetched; one failed cursor page followed by retry; transient orders endpoint 401 while `/me` remains authenticated; and a true expired session where `/me` returns 401.
- Never ask the owner to repeat unrelated already-accepted product tests.

## Release safety

- This branch targets `develop` only.
- Do not merge to `main`, change `deploy/production`, or touch Production configuration, database, or runtime.
- Production remains **FROZEN / NO TOUCH**.
- Staging acceptance is a separate gate; a successful CI or merge is not a Production deployment approval.
