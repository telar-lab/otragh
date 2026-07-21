#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source_repository="${SOURCE_REPOSITORY:-$project_root}"
release_dir="${1:-}"
deploy_branch="${2:-deploy/frontend}"
publish_dir="${PUBLISH_WORKTREE_DIR:-${RUNNER_TEMP:-${TMPDIR:-/tmp}}/otragh-frontend-publish}"
worktree_added=0

cleanup() {
  if [[ "$worktree_added" == "1" ]]; then
    git -C "$source_repository" worktree remove --force "$publish_dir" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if [[ -z "$release_dir" || ! -f "$release_dir/.cpanel.yml" || ! -f "$release_dir/site/index.html" ]]; then
  echo "Usage: $0 <packaged-release-directory> [deploy-branch]" >&2
  exit 64
fi

git -C "$source_repository" rev-parse --is-inside-work-tree >/dev/null

if git -C "$source_repository" ls-remote --exit-code --heads origin "$deploy_branch" >/dev/null 2>&1; then
  git -C "$source_repository" fetch origin "+$deploy_branch:refs/remotes/origin/$deploy_branch"
  git -C "$source_repository" worktree add -B "$deploy_branch" "$publish_dir" "origin/$deploy_branch"
else
  git -C "$source_repository" worktree add --detach "$publish_dir" HEAD
  git -C "$publish_dir" checkout --orphan "$deploy_branch"
  git -C "$publish_dir" rm -rf . >/dev/null 2>&1 || true
fi
worktree_added=1

find "$publish_dir" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf -- {} +
cp -a "$release_dir/." "$publish_dir/"

git -C "$publish_dir" config user.name "github-actions[bot]"
git -C "$publish_dir" config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git -C "$publish_dir" add --all

if git -C "$publish_dir" diff --cached --quiet; then
  echo "Deploy branch already contains this release"
  exit 0
fi

source_commit="$(sed -n 's/.*"source_commit": "\([^"]*\)".*/\1/p' "$release_dir/site/release.json" | head -n 1)"
git -C "$publish_dir" commit -m "Deploy frontend from ${source_commit:-unknown}"
git -C "$publish_dir" push origin "HEAD:$deploy_branch"

