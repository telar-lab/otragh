# Staging Runtime QC Failure — 2026-12-04

## Verified runtime baseline (owner supplied)

- `/release.json`: source commit `52530e744c7360a5ff82fb78b2c2497727dafe67`, source ref `develop`, build run `47345985253`, built at `2026-12-04T13:41:09Z`.
- `/up`: `Application up`.
- `/api/v1/meta`: API version `1.0.0`, minimum frontend `0.0.0`, timezone `Asia/Tehran`, money unit `toman`.
- Exact cPanel active release marker and exact browser-served HTML/JS asset identity are not independently inspected.

## Owner-reported behavioral result

All four known defects still reproduce on this Staging environment:

| Issue | Owner-reported result | Status |
|---|---|---|
| #158 | Custom date and specific date report filters still do not work correctly | FAIL |
| #159 | Item set to unavailable disappears from Admin menu management | FAIL |
| #160 | Vertical scrolling remains in opened Admin menu/section/tab windows | FAIL; exact affected container must be clarified during reproduction |
| #109 | Customer account cannot create an online storefront order | FAIL |

These Issues must remain open. No Production promotion.

## Artifact observations

Read-only inspection of the GitHub `deploy/staging` artifact found:
- `public/assets/AdminDashboard-BuiVMHSl.js` contains `تاریخ مشخص`, `بازه دلخواه`, `اعمال فیلتر`, and `h-12`.
- `public/assets/index-BpduiTf8.js` contains `/api/v1/admin/menu/items?per_page=100`.
- The package contains source/build identity in `public/release.json`.

This only proves the built Git artifact contains expected code markers. It does not prove which exact HTML/JS assets the owner's browser loaded, nor does it prove correct runtime behavior.

## Required investigation

1. Obtain the exact active cPanel release marker and compare it to deploy package SHA `cd594d7e7d84e72822129ee27a222b1806202248`.
2. From the owner's browser session, identify the loaded `index.html` asset hashes/filenames without exposing cookies or tokens. Compare to `deploy/staging/public/index.html`.
3. Reproduce #158 with one selected Solar day and one inclusive custom range. Capture only the selected range and observed summary/row behavior.
4. Reproduce #159 with one synthetic menu item. Verify the Admin catalog GET response status and whether the unavailable item is present in sanitized response data; do not alter real inventory or historical records.
5. Clarify #160 exact UI container (tab strip vs modal/popup vs individual menu/section panel), viewport size and screenshot with customer data masked. Do not apply a broad global overflow change.
6. Reproduce #109 using the already-created customer account. Identify whether `POST /api/v1/checkout/quote` or `POST /api/v1/orders` fails; capture HTTP status, sanitized response message and field names only. Do not send real payment, SMS or duplicate orders.
7. Verify whether migration `2026_12_04_000001_seed_required_sales_channels` is recorded as applied through an authorized read-only Staging migration-status inspection. Do not manually insert/delete/update database rows.
8. Build test-first regression tests that reproduce the actual owner flow, then fix the root cause. Do not reuse the previous green tests as proof that the owner bug is solved.

## Safety and release

- No production access or deployment.
- No live data mutations, migrations by hand, payment, SMS, Cron or cPanel changes during diagnosis.
- Any future Staging code release requires the controlled release workflow, fresh package SHA, applicable read-only preflight and owner approval bound to that exact package SHA.
- Production requires a separate explicit owner approval after complete Staging acceptance.
