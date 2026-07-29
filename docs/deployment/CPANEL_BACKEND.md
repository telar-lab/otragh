# Backend CI/CD to cPanel (direct deploy)

Phase 1 uses a lock-protected direct deployment path that does **not** depend on cPanel UAPI or **Deploy HEAD Commit**.

## Flow

1. Push to `main` runs `.github/workflows/backend-cpanel.yml`.
2. GitHub Actions installs Composer/npm dependencies, runs Pint + PHPUnit, builds the React bundle, packages `vendor/` + Laravel app + compiled SPA, and fast-forwards `deploy/staging`. The deploy branch must contain top-level `vendor/` (Composer is never run on cPanel). Source branch `main` intentionally omits `backend/vendor/`.
3. A cPanel Cron job runs every minute, pulls `deploy/staging` with fast-forward-only Git behavior, and invokes `ops/cpanel/deploy-backend.sh` when HEAD changes.
4. The deploy script materializes an immutable release, links shared `.env`/`storage`, runs `migrate --force`, warms caches, publishes `public/`, and checks `/up`.

## Files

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

## One-time cPanel setup

1. Create MySQL database/user through **Database Wizard** (InnoDB, `utf8mb4`).
2. Clone the repository outside the web root, e.g. `/home/CPANEL_USER/repositories/otragh-backend`, using the same GitHub SSH-over-443 or HTTPS method documented in [CPANEL_FRONTEND.md](./CPANEL_FRONTEND.md).
3. Check out branch `deploy/staging`.
4. Create shared paths:

   ```bash
   mkdir -p "$HOME/otragh-app/shared/storage/"{app/public,framework/{cache/data,sessions,views},logs}
   cp /path/to/repo/backend/.env.example "$HOME/otragh-app/shared/.env"
   chmod 600 "$HOME/otragh-app/shared/.env"
   ```

5. Edit `$HOME/otragh-app/shared/.env` with production/staging values (see below). Never commit this file.
6. Create `$HOME/.config/otragh/backend-deploy.env` from `ops/cpanel/backend-deploy.env.example` with account-specific paths and PHP binary.
7. Point the domain document root to `PUBLIC_PATH` (same origin for SPA + `/api/v1`).
8. Run one manual deploy:

   ```bash
   /bin/bash /home/CPANEL_USER/repositories/otragh-backend/ops/cpanel/deploy-backend.sh
   ```

## Cron jobs (separate flock files)

Pull + deploy every minute:

```text
/bin/bash /home/CPANEL_USER/repositories/otragh-backend/ops/cpanel/poll-and-deploy-backend.sh >> /home/CPANEL_USER/logs/otragh-backend-deploy.log 2>&1
```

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

- `APP_KEY` (from `php artisan key:generate --show`)
- `APP_ENV`, `APP_DEBUG=false`, `APP_URL`
- `DB_*` credentials
- `SESSION_SECURE_COOKIE=true`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`
- `OTRAGH_ADMIN_PASSWORD` before first `db:seed`
- `OTRAGH_MONITORING_TOKEN` or `OTRAGH_MONITORING_ALLOWED_IPS` for `/api/v1/health/ready`
- `OTRAGH_SMS_DRIVER=fake` until SMS.ir credentials are approved (`SMSIR_API_KEY`, `SMSIR_OTP_TEMPLATE_ID`)

## Smoke checks after deploy

- `GET /up`
- `GET /api/v1/meta`
- `GET /api/v1/health/ready` with monitoring token
- `GET /sanctum/csrf-cookie` then admin login against `/api/v1/auth/admin/login`
- Confirm `public/release.json` matches the deployed Git commit

## Rollback

Re-run `deploy-backend.sh` with the previous 40-character release ID copied from `$HOME/otragh-releases/backend/`.
