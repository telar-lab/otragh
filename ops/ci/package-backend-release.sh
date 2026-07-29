#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
backend_dir="$project_root/backend"
dist_dir="${1:-$project_root/dist}"
output_dir="${2:-}"

if [[ -z "$output_dir" || "$output_dir" == "/" ]]; then
  echo "Usage: $0 [frontend-dist-directory] <release-output-directory>" >&2
  exit 64
fi

if [[ ! -f "$backend_dir/artisan" ]]; then
  echo "Backend application is missing: $backend_dir/artisan" >&2
  exit 66
fi

if [[ ! -f "$dist_dir/index.html" ]]; then
  echo "Frontend build output is missing: $dist_dir/index.html" >&2
  exit 67
fi

rm -rf -- "$output_dir"
mkdir -p "$output_dir"

rsync -a \
  --exclude='.git/' \
  --exclude='node_modules/' \
  --exclude='tests/' \
  --exclude='storage/logs/' \
  --exclude='storage/framework/cache/data/' \
  --exclude='storage/framework/sessions/' \
  --exclude='storage/framework/views/' \
  --exclude='database/database.sqlite' \
  --exclude='.env' \
  "$backend_dir/" "$output_dir/"

mkdir -p "$output_dir/ops/cpanel"
cp "$project_root/ops/cpanel/deploy-backend.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/poll-and-deploy-backend.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/run-scheduler.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/run-queue-worker.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/backend-deploy.env.example" "$output_dir/ops/cpanel/"
chmod 0755 "$output_dir/ops/cpanel/"*.sh

mkdir -p "$output_dir/public"
rsync -a "$dist_dir/" "$output_dir/public/"
find "$output_dir/public" -type f -name '*.map' -delete

# Deploy-branch ignore rules must allow vendor/ (CI ships Composer deps; cPanel cannot install them).
cat > "$output_dir/.gitignore" <<'EOF'
.env
.env.*
!.env.example
*.log
.DS_Store
/node_modules
/public/hot
/public/storage
/storage/*.key
/storage/pail
/storage/logs/*
!/storage/logs/.gitignore
/storage/framework/cache/data/*
!/storage/framework/cache/data/.gitignore
/storage/framework/sessions/*
!/storage/framework/sessions/.gitignore
/storage/framework/views/*
!/storage/framework/views/.gitignore
EOF

[[ -f "$output_dir/vendor/autoload.php" ]] || {
  echo "Packaged release is missing vendor/autoload.php; run composer install before packaging." >&2
  exit 68
}

if [[ -n "${RELEASE_SOURCE_COMMIT:-}" ]]; then
  source_commit="$RELEASE_SOURCE_COMMIT"
elif git -C "$project_root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  source_commit="$(git -C "$project_root" rev-parse HEAD)"
else
  source_commit="local-unversioned"
fi

source_ref="${RELEASE_SOURCE_REF:-$(git -C "$project_root" branch --show-current 2>/dev/null || echo local)}"
run_id="${RELEASE_RUN_ID:-local}"
built_at="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"
composer_hash="$(shasum -a 256 "$backend_dir/composer.lock" | awk '{print $1}')"
package_hash="$(shasum -a 256 "$project_root/package-lock.json" | awk '{print $1}')"

cat > "$output_dir/release-manifest.json" <<EOF
{
  "release_id": "$source_commit",
  "source_commit": "$source_commit",
  "source_ref": "$source_ref",
  "build_run_id": "$run_id",
  "built_at": "$built_at",
  "composer_lock_sha256": "$composer_hash",
  "package_lock_sha256": "$package_hash"
}
EOF

printf '%s\n' \
  '{' \
  "  \"source_commit\": \"$source_commit\"," \
  "  \"source_ref\": \"$source_ref\"," \
  "  \"build_run_id\": \"$run_id\"," \
  "  \"built_at\": \"$built_at\"" \
  '}' > "$output_dir/public/release.json"

echo "Packaged backend release for $source_commit at $output_dir"
