#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
promote="$project_root/ops/ci/promote-backend-production.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

git init --bare "$tmp/origin.git" >/dev/null
git init -b deploy/staging "$tmp/src" >/dev/null
git -C "$tmp/src" config user.email "promote-test@example.com"
git -C "$tmp/src" config user.name "promote-test"
printf '%s\n' '{
  "source_commit": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
}' > "$tmp/src/release-manifest.json"
git -C "$tmp/src" add release-manifest.json
git -C "$tmp/src" commit -m "staging release" >/dev/null
git -C "$tmp/src" remote add origin "$tmp/origin.git"
git -C "$tmp/src" push origin deploy/staging >/dev/null
sha="$(git -C "$tmp/src" rev-parse HEAD)"

dry="$(
  SOURCE_REPOSITORY="$tmp/src" \
  PROMOTE_DRY_RUN=1 \
  bash "$promote" "$sha"
)"
printf '%s\n' "$dry" | grep -q "would publish $sha"

if SOURCE_REPOSITORY="$tmp/src" PROMOTE_DRY_RUN=1 bash "$promote" abc; then
  echo "Expected a short SHA to be refused" >&2
  exit 1
fi

echo "Production promotion checks passed"
