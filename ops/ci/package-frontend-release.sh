#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
dist_dir="${1:-$project_root/dist}"
output_dir="${2:-}"

if [[ -z "$output_dir" || "$output_dir" == "/" ]]; then
  echo "Usage: $0 [dist-directory] <release-output-directory>" >&2
  exit 64
fi

if [[ ! -f "$dist_dir/index.html" ]]; then
  echo "Build output is missing: $dist_dir/index.html" >&2
  exit 66
fi

rm -rf -- "$output_dir"
mkdir -p "$output_dir/site" "$output_dir/ops/cpanel"

cp -a "$dist_dir/." "$output_dir/site/"
cp "$project_root/.cpanel.frontend.yml" "$output_dir/.cpanel.yml"
cp "$project_root/ops/cpanel/deploy-frontend.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/poll-and-deploy-frontend.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/prune-old-releases.sh" "$output_dir/ops/cpanel/"
cp "$project_root/ops/cpanel/frontend-deploy.env.example" "$output_dir/ops/cpanel/"

find "$output_dir/site" -type f -name '*.map' -delete
chmod 0755 "$output_dir/ops/cpanel/"*.sh

if [[ -n "${RELEASE_SOURCE_COMMIT:-}" ]]; then
  source_commit="$RELEASE_SOURCE_COMMIT"
elif git -C "$project_root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  source_commit="$(git -C "$project_root" rev-parse HEAD)"
else
  source_commit="local-unversioned"
fi

if [[ -n "${RELEASE_SOURCE_REF:-}" ]]; then
  source_ref="$RELEASE_SOURCE_REF"
elif git -C "$project_root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  source_ref="$(git -C "$project_root" branch --show-current)"
else
  source_ref="local"
fi
run_id="${RELEASE_RUN_ID:-local}"
built_at="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"

printf '%s\n' \
  '{' \
  "  \"source_commit\": \"$source_commit\"," \
  "  \"source_ref\": \"$source_ref\"," \
  "  \"build_run_id\": \"$run_id\"," \
  "  \"built_at\": \"$built_at\"" \
  '}' > "$output_dir/site/release.json"

if [[ ! -f "$output_dir/site/.htaccess" ]]; then
  echo "Packaged release is missing site/.htaccess" >&2
  exit 65
fi

echo "Packaged frontend release for $source_commit at $output_dir"
