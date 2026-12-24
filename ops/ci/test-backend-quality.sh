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
  '/storefront:'
)

for route in "${required_paths[@]}"; do
  grep -Fq "$route" "$openapi" || {
    echo "OpenAPI contract missing path marker: $route" >&2
    exit 1
  }
done

echo "OpenAPI contract path markers passed"

workflow="$project_root/.github/workflows/backend-cpanel.yml"
grep -Fq '  workflow_dispatch:' "$workflow" || {
  echo "Backend staging release must be manually dispatched." >&2
  exit 1
}
grep -Fq "if: github.ref == 'refs/heads/develop'" "$workflow" || {
  echo "Backend staging release must only run from develop." >&2
  exit 1
}
if grep -Fq '  push:' "$workflow"; then
  echo "Backend staging release must not auto-deploy partial develop merges." >&2
  exit 1
fi
grep -Fq 'DEPLOY_BRANCH: deploy/staging' "$workflow" || {
  echo "Backend release workflow must publish only to deploy/staging." >&2
  exit 1
}
for flag in VITE_PAYMENT_LINKS VITE_ONLINE_PAYMENT VITE_SNAPFOOD_POS; do
  grep -Fq "$flag: 'true'" "$workflow" || {
    echo "Staging release must explicitly enable $flag." >&2
    exit 1
  }
done
grep -Fq "VITE_CARD_TO_CARD: 'false'" "$workflow" || {
  echo "Staging release must keep Card-to-Card disabled while preserving Snappfood POS." >&2
  exit 1
}
frontend_workflow="$project_root/.github/workflows/frontend-cpanel.yml"
grep -Fq "VITE_CARD_TO_CARD: 'false'" "$frontend_workflow" || {
  echo "Standalone frontend release pipeline must remain unchanged and keep card-to-card disabled; Staging uses the backend-bundled SPA." >&2
  exit 1
}
if grep -A3 -F 'branches:' "$workflow" | grep -Fq '      - main'; then
  echo "Backend staging release must not publish from main." >&2
  exit 1
fi
echo "Backend develop-to-staging trigger and independent payment feature flags passed"

deploy_script="$project_root/ops/cpanel/deploy-backend.sh"
poll_script="$project_root/ops/cpanel/poll-and-deploy-backend.sh"
config_clear_line="$(grep -nF 'artisan config:clear' "$deploy_script" | cut -d: -f1)"
preflight_line="$(grep -nF 'artisan otragh:validate-environment --deploy --release-sha="$release_id"' "$deploy_script" | cut -d: -f1)"
migration_line="$(grep -nF 'artisan migrate --force' "$deploy_script" | cut -d: -f1)"
switch_line="$(grep -nF 'ln -sfn "$release_dir" "$APP_ROOT/current"' "$deploy_script" | cut -d: -f1)"
publish_line="$(grep -nF 'sync_public_assets "$release_dir/public" "$PUBLIC_PATH"' "$deploy_script" | cut -d: -f1)"

if [[ -z "$config_clear_line" || -z "$preflight_line" || -z "$migration_line" || -z "$switch_line" || -z "$publish_line" ]] \
  || (( config_clear_line >= preflight_line || preflight_line >= migration_line || migration_line >= switch_line || switch_line >= publish_line )); then
  echo "Backend deploy must validate release preflight before migrations and publish code only afterward." >&2
  exit 1
fi

grep -Fq 'not marked deployed; retrying after preflight or deployment recovery' "$poll_script" || {
  echo "Backend poller must retry a release after preflight/deploy failure." >&2
  exit 1
}

grep -Fq 'application code was rolled back' "$deploy_script" || {
  echo "Backend deploy must roll application code back when the post-deploy health check fails." >&2
  exit 1
}

echo "Backend deploy safety ordering passed"

# Preserve the owner-approved /255 printed QR landing page and its relative image.
qr_landing_page="$backend_dir/public/255/index.html"
qr_landing_image="$backend_dir/public/255/Top.jpg"
[[ -s "$qr_landing_page" ]] || {
  echo "Required /255 QR landing page is missing." >&2
  exit 1
}
[[ -s "$qr_landing_image" ]] || {
  echo "Required /255 QR landing image is missing." >&2
  exit 1
}
grep -Fq 'src="Top.jpg"' "$qr_landing_page" || {
  echo "The /255 QR landing page must reference its colocated Top.jpg asset." >&2
  exit 1
}
[[ ! -e "$backend_dir/public/256/index.html" ]] || {
  echo "The retired /256 QR landing page must not be restored." >&2
  exit 1
}
echo "Approved /255 QR landing page source checks passed"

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
  bash -n "$project_root/ops/ci/test-release-cache-policy.sh"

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
  audit_attempt=1
  while true; do
    audit_status=0
    timeout 180 composer audit --no-interaction || audit_status=$?
    if (( audit_status == 0 )); then
      break
    fi
    if (( audit_status == 100 || audit_status == 124 )) && (( audit_attempt < 3 )); then
      echo "Composer dependency audit network timeout (attempt ${audit_attempt}); retrying..." >&2
      audit_attempt=$((audit_attempt + 1))
      sleep 10
      continue
    fi
    exit "${audit_status}"
  done

  echo "Running PHPUnit"
  php artisan test --exclude-group=mysql
)

echo "Running backend release package smoke test"
package_smoke_dir="$(mktemp -d "${TMPDIR:-/tmp}/otragh-package-smoke.XXXXXX")"
cleanup_package_smoke() {
  rm -rf -- "$package_smoke_dir"
}
trap cleanup_package_smoke EXIT
RELEASE_SOURCE_COMMIT="ci-package-smoke" \
RELEASE_SOURCE_REF="ci-smoke" \
RELEASE_RUN_ID="ci-smoke" \
  bash "$project_root/ops/ci/package-backend-release.sh" "$project_root/dist" "$package_smoke_dir/release"

bash "$project_root/ops/ci/test-release-cache-policy.sh" \
  "$package_smoke_dir/release/public/.htaccess" \
  "$backend_dir/public/.htaccess"

for qr_path in "255/index.html" "255/Top.jpg"; do
  [[ -s "$package_smoke_dir/release/public/$qr_path" ]] || {
    echo "Package smoke test is missing QR asset: $qr_path" >&2
    exit 1
  }
done
[[ ! -e "$package_smoke_dir/release/public/256/index.html" ]] || {
  echo "Package smoke test unexpectedly included retired /256 page." >&2
  exit 1
}
echo "Backend release package smoke test passed"

echo "Backend quality checks passed"
