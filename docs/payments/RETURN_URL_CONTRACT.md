# Payment Return URL Contract

## Scope

This contract applies to customer online order payment initiation:

`POST /api/v1/orders/{order}/payments`

Payment links use their own tokenized return route. Their `/pay/{token}` destination is generated server-side and allowed only in the payment-link flow; a customer-supplied `return_url` cannot target `/pay/{token}`.

## Accepted URL

`return_url` is optional. When supplied, it must:

- Be an absolute URL using the same scheme as `APP_URL`.
- Use the application host, or a host explicitly listed in `ZIBAL_ALLOWED_RETURN_HOSTS`.
- Use the expected port for that origin.
- Have the exact path `/orders`.
- Contain only the optional `invoice` and `orderId` query keys.
- Use an invoice value of 1–64 ASCII letters, digits, underscore or hyphen; `orderId` must be a positive numeric ID.
- Contain no user-info, fragment, backslash, control/whitespace characters, protocol-relative authority or alternate path.

Unsafe, external, malformed, or non-order destinations return 422 before a provider request or Payment row is created. If the explicit host allowlist is empty, the only accepted host is the host in `APP_URL`.

## Active reservation behavior

An active Payment reservation has one callback destination:

1. If it already has a valid non-null `return_url`, retries preserve it. A later request cannot replace it.
2. If the active reservation has no valid approved `return_url` (missing or legacy-invalid), a retry may fill it with a valid approved order result URL.
3. Invalid values never overwrite an existing value.
4. Only a reusable active reservation may be updated; non-reusable reservations keep their existing state.
5. The first accepted non-null destination wins. This prevents a later retry from redirecting the callback to a different route.

This is deliberately narrower than "last request wins": the callback destination is part of the payment attempt context and must not be mutable after a valid destination has been accepted.

## Callback defense in depth

The callback redirect re-validates a stored `return_url` before using it. Legacy or corrupted external destinations are ignored and the application-generated internal order result URL is used instead. The callback still verifies payment server-side; the browser return URL is navigation only and is not proof of payment.

## Verification

- Feature tests cover same-origin accepted destination, fill-on-reuse when null, first-destination preservation, external-host rejection, protocol-relative rejection, path allowlist rejection and final callback query parameters.
- Provider calls are mocked in tests. No real payment operation is required.
- The URL sanitizer is shared by request validation, persistence and callback redirect handling.
