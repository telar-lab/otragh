# Route Registration and Access-Control Architecture

## Purpose

Otragh separates **whether a URL is a registered page** from **which role is allowed to access that page**. This prevents a second per-page authentication allowlist from becoming a maintenance requirement as the storefront and Admin panel grow.

## Current access-policy inheritance

The frontend policy helper in `src/router.ts` applies segment-boundary inheritance:

- `/admin` and every descendant beginning with `/admin/` require the `admin` role.
- `/account` and every descendant beginning with `/account/` require the `customer` role.
- Existing legacy customer routes remain protected until migrated: `/profile`, `/orders`, `/my-orders`, `/club`, `/loyalty`, `/addresses`, `/payment/result`, and `/payment/callback`.
- Similar-looking paths such as `/administer`, `/admin-tools`, `/accounting`, and `/accounts` do not inherit a protected role.
- Role-safe post-login restoration uses the same policy helper; it does not maintain a second exact-path role allowlist.

## Registration remains explicit

Access inheritance does **not** make arbitrary URLs valid pages.

The SPA route parser (`parseRoute` in `src/router.ts`) remains responsible for registering/resolving concrete pages and rendering 404 for unregistered paths. A new customer or Admin page must be added to the appropriate route-resolution/rendering layer, but must not require a separate edit to the authorization matcher.

This distinction is intentional:
1. An unregistered `/account/new-page` remains 404 and must not be redirected to login.
2. Once `/account/new-page` is registered as a real page, it automatically inherits customer access.
3. Once `/admin/new-module` is registered as a real page, it automatically inherits Admin access.
4. Unknown routes never become public content or protected login destinations merely because their names resemble a route group.

The App-level guest redirect and wrong-role handling explicitly skip `route.notFound`, preserving this behavior.

## Security requirements

- Frontend route guards are navigation/UX controls, not the security boundary.
- Every protected backend API must independently enforce role/permission checks.
- Customer-specific records must enforce ownership at the backend, not just rely on a route guard.
- Wrong-role access to a registered protected page remains 403.
- Return destinations must remain same-origin, bounded, and sanitized; reject external/protocol-relative URLs, credentials, fragments, and sensitive query parameters.
- Payment-link routes remain public entry points and must not be captured by customer/Admin policies.
- Public login/auth aliases and storefront routes remain public.
- Route-prefix matching must use segment boundaries, never a loose `startsWith('/admin')` check without the slash boundary.

## Change checklist for future pages

When adding a page:
1. Register the concrete path and its page/tab rendering in the SPA router.
2. Place it under `/account/**` or `/admin/**` when it belongs to those protected areas.
3. Add route-resolution tests for the registered page and 404 tests for invalid siblings.
4. Add role-inheritance and safe post-login return tests where applicable.
5. Verify the backend endpoint's authorization and customer resource ownership.
6. Keep public exceptions explicit and test them.

Do not add a new per-page entry to an independent authentication allowlist.

## Admin login rate limiting

The backend enforces Admin login protection independently of the frontend:

- Route-level IP throttle: at most 10 login requests per IP per minute (counts all requests).
- Failed credentials: at most 5 failures for the same normalized identifier + IP in 15 minutes.
- Failed credentials: at most 10 failures for the same normalized identifier across IP addresses in 60 minutes.
- Identifier keys are normalized and SHA-256 hashed before storage; the limiter does not query whether an identifier belongs to an Admin before applying the limit.
- Invalid credentials return 422 `AUTH_FAILED`. Temporary rate limits return 429 `ADMIN_LOGIN_RATE_LIMITED` with `Retry-After`. The backend does not emit 423 for this policy.
- A successful Admin login clears the identifier and identifier+IP failure counters. The route-level IP request window remains in place.
- Existing frontend behavior distinguishes 429/423 from invalid credentials and stops automatic retries after three failed responses; the backend counters persist across page reloads and IP changes.
- All counters use the shared cache store. Staging/Production must use `CACHE_STORE=database` so limits are consistent across workers/instances.

The optional public-bundle `ADMIN_TRIGGERS` review is a separate security follow-up and is not part of this rate-limit policy.
