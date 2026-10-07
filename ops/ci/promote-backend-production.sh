#!/usr/bin/env bash
# Publish one already-built deploy/staging release commit to deploy/production.
# Refuses commits that are not on deploy/staging, and refuses non-fast-forward updates.
# Pushing main does not call this script.

set -Eeuo pipefail

sha="${1:-}"
staging_branch="${STAGING_DEPLOY_BRANCH:-deploy/staging}"
production_branch="${PRODUCTION_DEPLOY_BRANCH:-deploy/production}"
repo="${SOURCE_REPOSITORY:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"

if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Usage: $0 <40-character deploy/staging commit>" >&2
  exit 64
fi

git -C "$repo" fetch origin "$staging_branch"

if ! git -C "$repo" merge-base --is-ancestor "$sha" "origin/$staging_branch"; then
  echo "Refusing: $sha is not on origin/$staging_branch" >&2
  exit 65
fi

if ! manifest="$(git -C "$repo" show "$sha:release-manifest.json")"; then
  echo "Refusing: release-manifest.json missing at $sha" >&2
  exit 66
fi

source_commit="$(printf '%s\n' "$manifest" | sed -n 's/.*"source_commit"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1)"
if [[ ! "$source_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Refusing: manifest source_commit is missing at $sha" >&2
  exit 67
fi

git -C "$repo" fetch origin "$production_branch" 2>/dev/null || true
if git -C "$repo" rev-parse --verify --quiet "origin/$production_branch" >/dev/null; then
  current="$(git -C "$repo" rev-parse "origin/$production_branch")"
  if [[ "$current" == "$sha" ]]; then
    echo "deploy/production already at $sha (source $source_commit)"
    exit 0
  fi
  if ! git -C "$repo" merge-base --is-ancestor "$current" "$sha"; then
    echo "Refusing: promoting $sha would not fast-forward deploy/production ($current)" >&2
    exit 68
  fi
fi

if [[ "${PROMOTE_DRY_RUN:-0}" == "1" ]]; then
  echo "Dry run: would publish $sha (source $source_commit) to $production_branch"
  exit 0
fi

git -C "$repo" push origin "$sha:refs/heads/$production_branch"
echo "Promoted $sha (source $source_commit) to $production_branch"
