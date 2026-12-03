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
cp "$project_root/ops/cpanel/prune-old-releases.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/prune-backend-releases.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/run-scheduler.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/run-queue-worker.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/backend-deploy.env.example" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/production-deploy.env.example" "$output_dir/ops/cpanel/"
chmod 0755 "$output_dir/ops/cpanel/"*.sh

# Overlay the compiled SPA into Laravel public/, but keep Laravel's front
# controller and rewrite rules so /api/v1 and /up keep working on the same origin.
mkdir -p "$output_dir/public"
rsync -a \
  --exclude='.htaccess' \
  --exclude='index.php' \
  --exclude='favicon.ico' \
  --exclude='robots.txt' \
  "$dist_dir/" "$output_dir/public/"
# SPA robots.txt may replace Laravel's; prefer the Vite-built one when present.
if [[ -f "$dist_dir/robots.txt" ]]; then
  cp "$dist_dir/robots.txt" "$output_dir/public/robots.txt"
fi
find "$output_dir/public" -type f -name '*.map' -delete
[[ -f "$output_dir/public/index.php" ]] || {
  echo "Packaged release is missing Laravel public/index.php" >&2
  exit 69
}
[[ -f "$output_dir/public/.htaccess" ]] || {
  echo "Packaged release is missing Laravel public/.htaccess" >&2
  exit 70
}
[[ -f "$output_dir/public/index.html" ]] || {
  echo "Packaged release is missing SPA public/index.html" >&2
  exit 71
}

# The printed /255 QR URL must survive the backend release package unchanged.
for qr_path in "255/index.html" "255/Top.jpg"; do
  [[ -s "$backend_dir/public/$qr_path" ]] || {
    echo "Backend source is missing required QR asset: $qr_path" >&2
    exit 72
  }
  [[ -s "$output_dir/public/$qr_path" ]] || {
    echo "Packaged release is missing required QR asset: $qr_path" >&2
    exit 73
  }
done
grep -Fq 'src="Top.jpg"' "$output_dir/public/255/index.html" || {
  echo "Packaged /255 page does not reference its colocated Top.jpg asset." >&2
  exit 74
}
[[ ! -e "$output_dir/public/256/index.html" ]] || {
  echo "The retired /256 QR landing page must not be included in the release." >&2
  exit 75
}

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
