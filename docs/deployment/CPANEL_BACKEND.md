# Backend CI/CD to cPanel (direct deploy)

> **Canonical server map:** Before any cPanel, Cron, DB, deploy-path or log investigation, read [INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md](../operations/INFRASTRUCTURE_AND_ACCESS_REGISTRY_FA.md) and [CPANEL_CRON_INVENTORY.md](../operations/CPANEL_CRON_INVENTORY.md). Do not ask the owner to repeat known paths or commands.
>
> **Active Staging topology (owner-confirmed, rechecked 2026-12-03):** this is the only confirmed cPanel Staging publisher. It builds the React/Vite SPA and packages it together with Laravel. No separate Frontend repository or Cron is active on the current host. Keep `deploy/frontend` in the five-branch inventory, but do not dispatch the standalone historical Frontend publisher for this host. See the latest release handoff and root `AGENTS.md`.

Phase 1 uses a lock-protected direct deployment path that does **not** depend on cPanel UAPI or **Deploy HEAD Commit**.

## Flow

1. Pull requests run `.github/workflows/backend-quality.yml` (frontend lint/build + backend Pint, PHPStan, env validation, migration fresh/rollback, Composer audit, PHPUnit).
2. After the complete dependency chain is reviewed and merged into `develop`, manually run `.github/workflows/backend-cpanel.yml` using `workflow_dispatch` with `develop` selected. The job refuses any other source branch and publishes only to `deploy/staging`. Payment-link, online-payment and card-to-card UI flags must be explicitly enabled in the backend Staging build for owner-led Zibal Sandbox/card-to-card QC; this build packages the SPA. The standalone historical `deploy/frontend` workflow is not part of the confirmed Staging publisher and must remain unchanged/not dispatched. Production build behavior remains separate and unchanged. See the current release handoff.
3. GitHub Actions installs Composer/npm dependencies, runs the same backend quality script, builds the React bundle, packages `vendor/` + Laravel app + compiled SPA, and fast-forwards `deploy/staging`. The deploy branch must contain top-level `vendor/` (Composer is never run on cPanel). Source branch `main` intentionally omits `backend/vendor/`.
4. A cPanel Cron job runs every minute, pulls `deploy/staging` with fast-forward-only Git behavior, and invokes `ops/cpanel/deploy-backend.sh` when HEAD changes.
5. The deploy script materializes an immutable release, links shared `.env`/`storage`, runs `php artisan otragh:validate-environment --deploy`, then `migrate --force`, warms caches, publishes `public/`, and checks `/up`.

## Files

- `.github/workflows/backend-quality.yml`
- `.github/workflows/backend-cpanel.yml`
- `ops/ci/package-backend-release.sh`
- `ops/ci/publish-backend-release.sh`
- `ops/ci/test-backend-quality.sh`
- `ops/cpanel/poll-and-deploy-backend.sh`
- `ops/cpanel/deploy-backend.sh`
- `ops/cpanel/run-scheduler.sh`
- `ops/cpanel/run-queue-worker.sh`
- `ops/cpanel/backend-deploy.env.example`
- `docs/backend/openapi.yaml`

## Staging inventory (owner-provided)

Recorded for staging (`https://dev.otragh3.ir`). Passwords stay only in cPanel / shared `.env`, never in Git.

| Item | Short name entered in Database Wizard | Likely full MySQL identifier |
|---|---|---|
| Database | `otragh_staging` | `ybvjnaiu_otragh_staging` |
| Database user | `otragh_stg` | `ybvjnaiu_otragh_stg` |

Confirm the **full** names in **Manage My Databases** (cPanel usually prefixes with the account username). Document root for this environment is `/home/ybvjnaiu/dev.otragh3.ir`.

Shared `.env` `DB_*` template for staging (password omitted on purpose):

```env
DB_CONNECTION=mysql
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=ybvjnaiu_otragh_staging
DB_USERNAME=ybvjnaiu_otragh_stg
DB_PASSWORD=<from Database Wizard; never commit>
```

## Current Staging publisher topology (owner-confirmed 2026-11-26)

The owner inspected cPanel Git Version Control and confirmed exactly two repositories:

- `otragh-backend`, checked out to `deploy/staging`.
- `otragh-production`, checked out to `deploy/production`.

The owner-provided Cron inventory contains the Staging backend poll/deploy, scheduler and queue jobs, plus the corresponding Production jobs. It does not contain a separate frontend poll/deploy Cron, and the cPanel Git Version Control list contains no frontend repository. Therefore the observed Staging publisher is the backend release pipeline, which packages and publishes the compiled SPA together with Laravel. Do not assume that the sample `frontend-deploy.env.example` is active configuration.

The example `deploy/frontend` pipeline and the old frontend deployment notes below are historical/reference material only. Do not create another frontend clone, enable a frontend Cron, or run the frontend publisher against the shared Staging document root unless a separately reviewed architecture change and explicit owner approval authorize it.

**Owner access constraint:** this cPanel account has no usable Terminal/SSH. Never ask the owner to run shell commands. All owner-operated actions must use File Manager, Git Version Control, Cron Jobs, phpMyAdmin for read-only SQL checks, and GitHub Actions UI. Server scripts run through configured Cron/workflows only. See [OWNER_ACCESS_GUIDE_FA.md](../operations/OWNER_ACCESS_GUIDE_FA.md) and root `AGENTS.md`.

## One-time cPanel setup

1. Create MySQL database/user through **Database Wizard** (InnoDB, `utf8mb4`). Staging names are recorded in **Staging inventory** above.
2. Clone the repository outside the web root, e.g. `/home/ybvjnaiu/repositories/otragh-backend`, using the **HTTPS** method already proven for `deploy/frontend` in [CPANEL_FRONTEND.md](./CPANEL_FRONTEND.md).
3. Check out branch `deploy/staging`.
4. Create shared paths:

   ```bash
   mkdir -p "$HOME/otragh-app/shared/storage/"{app/public,framework/{cache/data,sessions,views},logs}
   cp /path/to/repo/backend/.env.example "$HOME/otragh-app/shared/.env"
   chmod 600 "$HOME/otragh-app/shared/.env"
   ```

5. Edit `$HOME/otragh-app/shared/.env` with production/staging values (see below and **Staging inventory**). Never commit this file.
6. Create `$HOME/.config/otragh/backend-deploy.env` from `ops/cpanel/backend-deploy.env.example` with account-specific paths and PHP binary.
7. Point the domain document root to `PUBLIC_PATH` (same origin for SPA + `/api/v1`).
8. Run one manual deploy:

   ```bash
   /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/deploy-backend.sh
   ```

## Cron jobs (separate flock files)

Pull + deploy every minute. Use a **semicolon** so prune still runs when pull/deploy fails (dirty git tree, lock, health check). That is what caps `$HOME/otragh-releases/backend` to `KEEP_RELEASES` (default 3). Set `KEEP_RELEASES=3` in `$HOME/.config/otragh/backend-deploy.env` (host file, not in git; if it still says 5, change it).

```text
/bin/bash /home/CPANEL_USER/repositories/otragh-backend/ops/cpanel/poll-and-deploy-backend.sh >> /home/CPANEL_USER/logs/otragh-backend-deploy.log 2>&1; /bin/bash /home/CPANEL_USER/repositories/otragh-backend/ops/cpanel/prune-backend-releases.sh >> /home/CPANEL_USER/logs/otragh-backend-prune.log 2>&1
```

The prune script never deletes the live `APP_ROOT/current` symlink, the `.otragh-release` marker, or the release required by document-root `index.php`.

If `prune-backend-releases.sh` is not on the host yet, copy `ops/cpanel/prune-old-releases.sh` and `ops/cpanel/prune-backend-releases.sh` into that same `ops/cpanel/` directory on the server, then run the prune command once by hand.

Scheduler:

```text
flock -n /home/CPANEL_USER/tmp/otragh-backend-scheduler.lock /bin/bash /home/CPANEL_USER/repositories/otragh-backend/ops/cpanel/run-scheduler.sh >> /home/CPANEL_USER/logs/otragh-backend-scheduler.log 2>&1
```

Database queue worker:

```text
flock -n /home/CPANEL_USER/tmp/otragh-backend-queue.lock /bin/bash /home/CPANEL_USER/repositories/otragh-backend/ops/cpanel/run-queue-worker.sh >> /home/CPANEL_USER/logs/otragh-backend-queue.log 2>&1
```

## Required environment values

Set in `$HOME/otragh-app/shared/.env`:

- `QUEUE_CONNECTION=database` — required for encrypted asynchronous Admin OTP delivery and the configured cPanel database worker.
- `CACHE_STORE=database` — required for shared OTP request locks (`cache_locks`); deploy validation enforces both settings.
- `APP_KEY` (from `php artisan key:generate --show`)
- `APP_ENV`, `APP_DEBUG=false`, `APP_URL`
- `DB_*` credentials
- `SESSION_DRIVER=database` (the `sessions` table must exist; do not use `file` or `array` on cPanel), `SESSION_COOKIE=otragh-session` (canonical across Otragh environments; deploy validation rejects a drifted name such as `laravel-session`), `SESSION_LIFETIME=120`, `SESSION_SECURE_COOKIE=true`, `SESSION_SAME_SITE=lax`, and `SESSION_HTTP_ONLY=true`.
- `CACHE_STORE=database` with the `cache` and `cache_locks` tables present. OTP locks, payment reservations, and Admin login failure counters must be shared across backend workers/instances; do not use `file` or `array` on cPanel.
- Admin login protection defaults: 10 requests/minute per IP; 5 failed attempts per normalized identifier+IP per 15 minutes; 10 failed attempts per normalized identifier across IPs per 60 minutes. Temporary blocks return 429 `ADMIN_LOGIN_RATE_LIMITED` with `Retry-After`; invalid credentials remain 422. These limits can be adjusted with `ADMIN_LOGIN_ACCOUNT_MAX_ATTEMPTS`, `ADMIN_LOGIN_ACCOUNT_DECAY_SECONDS`, `ADMIN_LOGIN_ACCOUNT_IP_MAX_ATTEMPTS`, and `ADMIN_LOGIN_ACCOUNT_IP_DECAY_SECONDS`.
- `SESSION_DOMAIN` must exactly match the `APP_URL` host: `dev.otragh3.ir` on Staging and `otragh3.ir` on Production. Do not use `.otragh3.ir` or another shared parent-domain cookie scope; Staging and Production sessions must remain isolated.
- `SANCTUM_STATEFUL_DOMAINS` must include the exact `APP_URL` host. Production must not include `localhost`, `127.0.0.1`, or the Staging host.
- Admin persistent login uses a 14-day remember cookie renewed on authenticated Admin API activity; customer session lifetime and remember behavior are not extended by this policy.
- `OTRAGH_ADMIN_PASSWORD` before first `db:seed`
- `OTRAGH_MONITORING_TOKEN` or `OTRAGH_MONITORING_ALLOWED_IPS` for `/api/v1/health/ready`
- `OTRAGH_SMS_DRIVER=fake` is the safe default for a new/unconfigured environment. On the existing Staging environment, preserve the already-working approved SMS.ir driver/configuration; do not switch Staging to `fake`, disable SMS, or overwrite private `SMSIR_*` credentials/template IDs during release/QC. Production SMS configuration remains independent and requires its own explicit approval.
- Invoice SMS uses SMS.ir **Verify** (`POST /v1/send/verify`) with `SMSIR_INVOICE_TEMPLATE_ID` (separate from `SMSIR_OTP_TEMPLATE_ID`). Campaign SMS still uses **bulk** (`/v1/send/bulk`) and needs `SMSIR_LINE_NUMBER`. After changing shared `.env`, redeploy or run `php artisan config:cache`.
- Payment-link SMS uses the separate `SMSIR_PAYMENT_LINK_TEMPLATE_ID` setting. Use the approved Staging template ID in the Staging server environment only; do not copy its value into repository files or commits. Default placeholders are `NAME`, `CODE` (order number), `PRICE` (formatted amount), `DOMAIN` (current environment host), and `LINK` (payment token). SMS.ir parameter names must exactly match the placeholders configured in the template; if template 548987 uses different names, set `SMSIR_PAYMENT_LINK_NAME_PARAM`, `SMSIR_PAYMENT_LINK_ORDER_PARAM`, `SMSIR_PAYMENT_LINK_AMOUNT_PARAM`, `SMSIR_PAYMENT_LINK_DOMAIN_PARAM`, and `SMSIR_PAYMENT_LINK_TOKEN_PARAM` to the exact names. Each Verify parameter value is limited to 25 characters; the service clips display values and preserves the 24-character payment token. Verify the exact placeholder names in the SMS.ir panel before the first real SMS. The SMS is sent only after an operator explicitly clicks send.
- Invoice SMS Verify parameters include `PRICE` (invoice number) and `DOMAIN` (`APP_URL` host). SMS.ir parameter values are limited to 25 characters ([status 114](https://sms.ir/rest-api/)), so the live template must contain `جزئیات فاکتور در سایت` then `https://#DOMAIN#/orders?invoice=#PRICE#` (no extra host-only line). After login, that path opens Account → Orders for that invoice only.
- Optional multi-channel OTP (same generated code fan-out; works on staging and production):
  - `OTRAGH_OTP_TELEGRAM_GATEWAY_ENABLED=true` + `TELEGRAM_GATEWAY_TOKEN` from [Telegram Gateway](https://gateway.telegram.org) ([API](https://core.telegram.org/gateway/api)) — delivery to Telegram **Verification Codes** by phone (no bot `/start`)
  - `OTRAGH_OTP_BALE_SAFIR_ENABLED=true` + `BALE_SAFIR_API_ACCESS_KEY` + `BALE_SAFIR_BOT_ID` from Bale business [Safir](https://docs.bale.ai/safir)
  - Staging-only ops mirror (plaintext OTP to staff chats): `OTRAGH_OTP_OPS_MIRROR_ENABLED=true` + `OTRAGH_OTP_OPS_TELEGRAM_BOT_TOKEN` + `OTRAGH_OTP_OPS_TELEGRAM_CHAT_ID` (and/or Bale bot token + chat id). **Leave disabled on production.** After editing shared `.env`, you must **redeploy backend** (or run `php artisan config:cache`) — deploy writes `config:cache`, so flag changes are invisible until then. Empty git commits do **not** trigger Backend CI (path filters).
  - If cPanel cannot reach Telegram (outbound timeouts to `api.telegram.org` / `gatewayapi.telegram.org`), deploy [`ops/telegram-relay`](../../ops/telegram-relay/README.md) on Vercel and set `OTRAGH_OTP_TELEGRAM_RELAY_URL` + `OTRAGH_OTP_TELEGRAM_RELAY_SECRET` (same secret as Vercel `RELAY_SECRET`). Ops mirror and Gateway then call Vercel; tokens stay in Laravel `.env`.
- Payment gateway (Zibal only): `OTRAGH_PAYMENT_DRIVER=zibal`, `ZIBAL_MERCHANT_ID` (from panel.zibal.ir → درگاه پرداخت), and `ZIBAL_CALLBACK_URL=https://<host>/api/v1/payments/zibal/callback`. Outside production, `ZIBAL_MERCHANT_ID` falls back to the sandbox merchant `zibal`, so staging can pass a sandbox round-trip before the live merchant is configured. `ZIBAL_ALLOWED_RETURN_HOSTS` is a comma-separated allow-list for SPA return URLs (empty = same-request Host only). Zarinpal is not an active or supported gateway.
- Before any deployment migration, the cPanel shared `.env` must contain only the release-scoped approval values: `OTRAGH_DB_PREFLIGHT_APPROVED=true` and `OTRAGH_DB_PREFLIGHT_RELEASE_SHA=<exact 40-character deploy branch HEAD>`. The previous opaque Q1–Q6 fields were removed because Q1/Q3–Q6 had no defined semantics in the repository. Before approval, the owner must run the two read-only payment consistency queries in `docs/operations/OWNER_ACCESS_GUIDE_FA.md`; both counts must be zero. The payment migrations independently repeat the duplicate-active and paid+active guards before schema changes. The approval is bound to one release SHA and cannot authorize a later release. If the gate fails, migrations and code publication do not proceed; the cPanel poller retries the same release after the shared `.env` is corrected. The deploy script publishes the new front controller/assets only after environment validation and migrations pass, and preserves previous hashed assets.
- Payment reconciliation is scheduled every 15 minutes only when the private flag `OTRAGH_PAYMENT_RECONCILIATION_ENABLED=true`; the default is false. The scheduler uses a 30-minute overlap lock. Enable it on Staging only after the matching release, release Preflight and Staging QC are approved. `EnvironmentValidator` rejects this flag on the official Production host until a separate approved release changes that guard. The manual `php artisan payments:reconcile-pending` command remains dry-run by default and requires `--confirm --reason="..." --actor-id=<admin-id>` to apply. `php artisan payments:review-unknown` is also dry-run by default; use `--payment-id=<id>` for an unknown payment and/or `--orphaned-callbacks` for orphaned callback events, then pass `--confirm --reason="..." --actor-id=<admin-id>` to mark them for manual review. Unknown records are never automatically settled or failed, and orphaned callbacks are never deleted.
- Optional manual card-to-card on payment links: `OTRAGH_CARD_TO_CARD_ENABLED=true` plus `OTRAGH_CARD_TO_CARD_BANK_NAME`, `OTRAGH_CARD_TO_CARD_ACCOUNT_NAME`, `OTRAGH_CARD_TO_CARD_CARD_NUMBER` (16 digits), and `OTRAGH_CARD_TO_CARD_IBAN` (`IR` + 24 digits). It is disabled by default. Bank details are read from the server environment and are never hardcoded in the frontend. A customer submission is `pending_review`; only an admin's explicit approval records a manual `card_to_card` payment and settles the order. Rejection does not settle. Set the real business account details directly in each environment's private `.env`; do not paste them into source control or chat. `php artisan otragh:validate-environment --deploy` validates them when enabled.
- `OTRAGH_DEBUG_TOKEN` on staging only, for the temporary diagnostic API (see below); leave unset on production so the routes 404

`ops/cpanel/deploy-backend.sh` runs `php artisan otragh:validate-environment --deploy` before migrations. Locally: `php artisan otragh:validate-environment`.

### Staging OTP without SMS.ir

With `OTRAGH_SMS_DRIVER=fake`, codes are still logged (non-production) and available via:

```bash
curl -sS -H "X-Debug-Token: $OTRAGH_DEBUG_TOKEN" 'https://dev.otragh3.ir/api/v1/_debug/logs?grep=Fake%20SMS%20OTP&lines=20'
```

After enabling Gateway/Safir (or ops mirror), request OTP in the UI and confirm delivery on the customer phone / staff chat. Own Telegram number is free for Gateway tests.

Ops mirror via relay: after Vercel + relay env + backend redeploy, expect log `OTP ops mirror sent` (not cURL 28 to `api.telegram.org`).

## Smoke checks after deploy

- `GET /up`
- `GET /api/v1/meta`
- `GET /api/v1/health/ready` with monitoring token
- `GET /sanctum/csrf-cookie` then admin login against `/api/v1/auth/admin/login`
- Confirm `public/release.json` matches the deployed Git commit

## Temporary diagnostic API

Added to work around cPanel having no Terminal/SSH: `GET /api/v1/_debug/{logs,sessions,session-trace}`
(`App\Http\Controllers\Api\Debug\TempDebugController`) lets the agent/operator read `storage/logs/laravel.log`,
list `sessions` table rows, and trace a request's resolved session/auth state directly over HTTPS instead of
cron-based file dumps.

- Gated by `app()->environment('production')` (always 404s in production) and header `X-Debug-Token` matched
  against `OTRAGH_DEBUG_TOKEN` via `hash_equals`.
- Set `OTRAGH_DEBUG_TOKEN` on staging only; keep it unset in production `.env`.
- Intentionally kept through Phase 4/5 for ongoing staging diagnostics (session/auth/OTP issues, deploy verification).
- Must be deleted (controller, `_debug` route group, `OTRAGH_DEBUG_TOKEN` env/config) as part of the Phase 5
  production-readiness checklist — see `docs/backend/BACKEND_PLAN.md`.

On local/staging (never production), 4xx/5xx `/api/*` responses also write a `Failed API response` line to
`laravel.log`: method, path, status, client JSON (`message`, `code`, `errors`, truncated `body`), and for 500s
the real `exception_message`. The same `request_id` is attached to other logs for that request (OTP/SMS
warnings, exception stacks). In `/admin/logs`, grep `Failed API` or a `request_id`. Disable with
`OTRAGH_LOG_FAILED_API=false` if needed (requires `config:cache` / backend redeploy). `_debug` routes are not logged.

## Rollback

Re-run `deploy-backend.sh` with the previous 40-character release ID copied from `$HOME/otragh-releases/backend/`.

Successful deploys prune older copies under `RELEASES_PATH`, keeping the newest `KEEP_RELEASES` (default **3**, override in `backend-deploy.env`). The live marker, `APP_ROOT/current`, and the release required by document-root `index.php` are never pruned. Poll also runs `--prune-only` when HEAD did not change, so leftovers are cleaned without a new apply. If the host file still has `KEEP_RELEASES=5`, edit it to `3` (that file is not in git). Health check runs before prune so a failing `/up` keeps rollback copies.

## Production (`otragh3.ir`)

A manually approved workflow run from `develop` publishes **`deploy/staging` only**. Production moves only when someone runs **Promote staging release to production** (`.github/workflows/promote-production.yml`) with the full 40-character commit that is already on `deploy/staging`. That push is fast-forward only. It does not rebuild the app and it does not deploy from `main`.

The value to promote is the **packaged** `deploy/staging` commit (the one cPanel checks out), not the `source_commit` inside `release-manifest.json`. Read it with:

```bash
git fetch origin deploy/staging
git rev-parse origin/deploy/staging
git show origin/deploy/staging:release-manifest.json
```

### Isolation

Production must not reuse the staging database, app root, document root, storage, or release directory.

| | Staging | Production |
|---|---|---|
| Domain | `https://dev.otragh3.ir` | `https://otragh3.ir` |
| Deploy branch | `deploy/staging` | `deploy/production` |
| Config file | `$HOME/.config/otragh/backend-deploy.env` | `$HOME/.config/otragh/production-deploy.env` |
| App root | `$HOME/otragh-app` | `$HOME/otragh-production-app` |
| Releases | `$HOME/otragh-releases/backend` | `$HOME/otragh-releases/production` |
| Git clone | `repositories/otragh-backend` | `repositories/otragh-production` |

`deploy-backend.sh` refuses a production config whose `PUBLIC_PATH` contains `dev.otragh3.ir`, whose `APP_ROOT` is `$HOME/otragh-app`, or whose `RELEASES_PATH` is the staging release directory.

On `APP_URL=https://otragh3.ir`, `php artisan otragh:validate-environment --deploy` requires `APP_ENV=production`, `OTRAGH_SMS_DRIVER=smsir`, invoice and payment-link template IDs, `OTRAGH_PAYMENT_DRIVER=zibal` and `ZIBAL_CALLBACK_URL` on `otragh3.ir`, and a database name that does not contain `staging`. `OTRAGH_DEBUG_TOKEN` and the OTP ops mirror must be unset. Do not commit that `.env`.

### One-time cPanel setup

Do this in the cPanel dashboard. This repository cannot create the database, document root, or cron.

1. Create a **new** MySQL database and user (InnoDB, `utf8mb4`). Do not grant it the staging database. Suggested short names: database `otragh_prod`, user `otragh_prd`. Confirm the cPanel-prefixed full names.
2. Set the `otragh3.ir` document root to the production `PUBLIC_PATH` (not `dev.otragh3.ir`). The domain is not serving the app until this points at the Laravel `public/` publish path.
3. Clone `https://github.com/telar-lab/otragh.git` outside the web root, for example `$HOME/repositories/otragh-production`, and check out `deploy/production`. Reuse the existing HTTPS token. Do not use the staging clone.
4. Create `$HOME/otragh-production-app/shared/storage/{app/public,framework/{cache/data,sessions,views},logs}` and `$HOME/otragh-production-app/shared/.env` (`chmod 600`). Copy from `backend/.env.example`, then set production values: `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://otragh3.ir`, the new `DB_*`, secure session cookies, `SESSION_DOMAIN=otragh3.ir`, live SMS.ir and Zibal values, and a new `APP_KEY`. Leave `OTRAGH_DEBUG_TOKEN` unset. Leave `OTRAGH_OTP_OPS_MIRROR_ENABLED` false.
5. Copy `ops/cpanel/production-deploy.env.example` to `$HOME/.config/otragh/production-deploy.env` and set `PUBLIC_PATH` to the document root from step 2.
6. After `deploy/production` exists, add cron. Every command must set `OTRAGH_BACKEND_CONFIG` so it does not read the staging config:

```text
OTRAGH_BACKEND_CONFIG=$HOME/.config/otragh/production-deploy.env /bin/bash $HOME/repositories/otragh-production/ops/cpanel/poll-and-deploy-backend.sh >> $HOME/logs/otragh-production-deploy.log 2>&1; OTRAGH_BACKEND_CONFIG=$HOME/.config/otragh/production-deploy.env /bin/bash $HOME/repositories/otragh-production/ops/cpanel/prune-backend-releases.sh >> $HOME/logs/otragh-production-prune.log 2>&1
```

```text
OTRAGH_BACKEND_CONFIG=$HOME/.config/otragh/production-deploy.env flock -n $HOME/tmp/otragh-production-scheduler.lock /bin/bash $HOME/repositories/otragh-production/ops/cpanel/run-scheduler.sh >> $HOME/logs/otragh-production-scheduler.log 2>&1
```

```text
OTRAGH_BACKEND_CONFIG=$HOME/.config/otragh/production-deploy.env flock -n $HOME/tmp/otragh-production-queue.lock /bin/bash $HOME/repositories/otragh-production/ops/cpanel/run-queue-worker.sh >> $HOME/logs/otragh-production-queue.log 2>&1
```

7. First boot migrates only. Seed once from the materialized release (`php artisan db:seed --force`) so the admin user and store settings exist. `DatabaseSeeder` also loads the demo catalog and coupons. Do **not** run **«بازنشانی داده عملیاتی روی سرور»** until the hosting owner comments `backup done` on the go-live issue. That reset stays on production only and keeps admin, settings, and audit logs.

### Rollback

Use a previous release id under `$HOME/otragh-releases/production` with the production config:

```bash
OTRAGH_BACKEND_CONFIG=$HOME/.config/otragh/production-deploy.env /bin/bash $HOME/repositories/otragh-production/ops/cpanel/deploy-backend.sh <40-character-release-id>
```



## Owner-confirmed cPanel access limitation (2026-11-26)

The hosting account has no usable cPanel Terminal/SSH. Do not ask the owner to run shell commands or provide CLI output. All owner-operated tasks must use cPanel's graphical interfaces: File Manager, Git Version Control, Cron Jobs, phpMyAdmin (read-only SQL checks only), and GitHub Actions UI. Deployment shell scripts are invoked only by the preconfigured Cron/deployment mechanism; do not ask the owner to run them manually. Private env files are edited through File Manager and secrets must never be pasted into chat or committed.

Owner-confirmed cPanel Git Version Control inventory contains exactly two repositories: `otragh-backend` checked out to `deploy/staging`, and `otragh-production` checked out to `deploy/production`. The supplied Cron inventory contains Staging backend poll/deploy, scheduler and queue jobs and corresponding Production jobs; no separate frontend poll/deploy Cron or third repository was listed. The backend release is the single observed Staging publisher. Any uncertainty about unlisted manual/UAPI hooks must be treated as unverified, not assumed active.
