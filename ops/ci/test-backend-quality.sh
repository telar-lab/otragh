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
)

for route in "${required_paths[@]}"; do
  grep -Fq "$route" "$openapi" || {
    echo "OpenAPI contract missing path marker: $route" >&2
    exit 1
  }
done

echo "OpenAPI contract validation passed"

(
  cd "$backend_dir"
  php vendor/bin/pint --test
  php artisan test
)

echo "Backend quality checks passed"
