#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
openapi="$project_root/docs/backend/openapi.yaml"
backend_dir="$project_root/backend"

required_paths=(
  '/meta:'
  '/health/ready:'
  '/auth/admin/login:'
  '/auth/customer/otp/request:'
  '/auth/customer/otp/verify:'
  '/customer/profile:'
  '/customer/addresses:'
  '/legal/documents/{type}/current:'
  '/coupons/validate:'
  '/checkout/quote:'
  '/orders:'
  '/admin/coupons:'
  '/admin/orders:'
  '/admin/orders/{order}/transitions:'
  '/admin/orders/{order}/void:'
  '/admin/orders/{order}/invoice:'
  '/admin/orders/{order}/invoice-sms:'
  '/admin/customers:'
  '/admin/sms/campaigns:'
  '/admin/dashboard:'
  '/admin/shifts:'
  '/admin/audit-logs:'
  '/admin/retention-policy:'
  '/orders/{order}/payments:'
  '/payments/zibal/callback:'
  '/payments/zarinpal/callback:'
  '/storefront:'
)

for route in "${required_paths[@]}"; do
  grep -Fq "$route" "$openapi" || {
    echo "OpenAPI contract missing path marker: $route" >&2
    exit 1
  }
done

echo "OpenAPI contract path markers passed"

(
  cd "$backend_dir"

  echo "Running Pint"
  php vendor/bin/pint --test

  echo "Running PHPStan (Larastan)"
  php vendor/bin/phpstan analyse --memory-limit=512M --no-progress

  echo "Validating cron/deploy shell scripts"
  bash -n "$project_root/ops/cpanel/deploy-backend.sh"
  bash -n "$project_root/ops/cpanel/poll-and-deploy-backend.sh"
  bash -n "$project_root/ops/ci/promote-backend-production.sh"
  bash -n "$project_root/ops/ci/secret-scan.sh"
  bash -n "$project_root/ops/ci/test-secret-scan.sh"
  bash -n "$project_root/ops/ci/test-backend-quality.sh"

  echo "Validating environment (local/testing defaults)"
  php artisan otragh:validate-environment

  sqlite_db="$(mktemp "${TMPDIR:-/tmp}/otragh-migrate-XXXXXX.sqlite")"
  cleanup() {
    rm -f "$sqlite_db"
  }
  trap cleanup EXIT

  migrate_env=(
    env
    "DB_CONNECTION=sqlite"
    "DB_DATABASE=$sqlite_db"
    "DB_URL="
    "CACHE_STORE=array"
    "SESSION_DRIVER=array"
    "QUEUE_CONNECTION=sync"
  )

  echo "Running migration fresh + rollback check on SQLite file"
  "${migrate_env[@]}" php artisan migrate:fresh --force --no-interaction
  "${migrate_env[@]}" php artisan migrate:rollback --no-interaction --step=100
  "${migrate_env[@]}" php artisan migrate --force --no-interaction

  echo "Running Composer dependency audit"
  composer audit --no-interaction

  echo "Running PHPUnit"
  php artisan test
)

echo "Backend quality checks passed"
