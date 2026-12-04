# Checkout Blocker Diagnosis — Online Ordering Disabled
Date: 2026-12-04
Branch baseline: `develop` at `0b48e55e6b5532572be7b41abf71b4159bb07470`
Environment: Staging (`https://dev.otragh3.ir`)

## Owner-provided reproduction
A signed-in customer attempts checkout and receives:

```text
The given data was invalid.
Details:
- Order status: Online ordering is currently unavailable.
```

This is the validation message emitted by `CheckoutQuoteService::quote()` for the `POST /api/v1/checkout/quote` endpoint. It occurs before order creation, inventory consumption, payment initiation, or Zibal interaction.

## Exact source condition
The quote service loads the first `StoreSetting` row and rejects checkout when either condition is false:

- `store_settings.is_open`
- `store_settings.online_ordering_enabled`

The current implementation uses one generic validation message for both cases. The storefront settings resource exposes both flags. The Admin Dashboard's store-open control persists the same UI state to both fields (`is_open` and `online_ordering_enabled`).

## Important persistence behavior
- The database migration defaults both columns to true for newly created rows.
- `StoreSettingsService::defaults()` also defaults both to true.
- `StoreSettingsSeeder` deliberately returns without changing anything when a settings row already exists.
- Therefore, a previously saved closed/disabled state remains in the Staging database across deploys and reseeding. A code deployment alone will not turn online ordering back on.
- The live error proves that a settings row exists and at least one of the two flags is false at request time. It does not reveal which flag.

## Safe resolution procedure
1. In Staging Admin Dashboard, open **تنظیمات فروشگاه**.
2. Inspect the store status control. For accepting online orders, it must display **باز (دریافت فعال)**.
3. If intentionally accepting orders, enable it and save settings. The current UI writes both backend flags from this control.
4. Re-read `GET /api/v1/storefront` and verify `data.settings.is_open === true` and `data.settings.online_ordering_enabled === true`.
5. Retry only the quote step first. Confirm `POST /api/v1/checkout/quote` returns 200 and a quote token. Then proceed with order creation tests.
6. Only after a successful order should payment initiation and Zibal sandbox callback/verification be tested.

Do not modify database rows directly or change Production settings as part of this diagnosis. If the owner does not want orders accepted at this time, leave the flags disabled; checkout rejection is then expected behavior.

## Verification status
- [x] Source-level cause identified.
- [x] Customer reproduction mapped to quote endpoint and exact guard.
- [ ] Staging values of both flags independently read.
- [ ] Owner confirms online ordering should be open.
- [ ] Staging flags verified true through storefront API.
- [ ] Quote → order → payment initiation acceptance completed.
- [ ] Zibal sandbox end-to-end acceptance completed.

## Decision
No application-code hotfix is justified by this symptom alone. The code is enforcing the persisted store-availability policy. First verify the two live settings and owner intent. Keep Issue #109 open until the customer quote and order flow pass in Staging. Production remains frozen.
