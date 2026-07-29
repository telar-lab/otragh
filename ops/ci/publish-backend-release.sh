#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
release_dir="${1:-}"
deploy_branch="${2:-deploy/staging}"

if [[ -z "$release_dir" || ! -d "$release_dir" ]]; then
  echo "Usage: $0 <release-directory> [deploy-branch]" >&2
  exit 64
fi

source_repo="${SOURCE_REPOSITORY:-$project_root}"
worktree_dir="${PUBLISH_WORKTREE_DIR:-$project_root/../otragh-backend-publish-worktree}"

git -C "$source_repo" fetch origin "$deploy_branch" 2>/dev/null || true

if [[ -d "$worktree_dir/.git" || -f "$worktree_dir/.git" ]]; then
  git -C "$worktree_dir" reset --hard
  git -C "$worktree_dir" clean -fdx
else
  rm -rf -- "$worktree_dir"
  git -C "$source_repo" worktree add -B "$deploy_branch" "$worktree_dir" "origin/$deploy_branch" 2>/dev/null \
    || git -C "$source_repo" worktree add -B "$deploy_branch" "$worktree_dir"
fi

find "$worktree_dir" -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
rsync -a "$release_dir/" "$worktree_dir/"

[[ -f "$worktree_dir/vendor/autoload.php" ]] || {
  echo "Release is missing vendor/autoload.php; refusing to publish." >&2
  exit 68
}

git -C "$worktree_dir" config user.name "github-actions[bot]"
git -C "$worktree_dir" config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git -C "$worktree_dir" add --all
# Force-include vendor even if an old ignore rule remains in the worktree history.
git -C "$worktree_dir" add -f vendor

if git -C "$worktree_dir" diff --cached --quiet; then
  echo "Deploy branch already contains this release"
  exit 0
fi

source_commit="$(sed -n 's/.*"source_commit": "\([^"]*\)".*/\1/p' "$worktree_dir/release-manifest.json" | head -n 1)"
git -C "$worktree_dir" commit -m "Publish backend release ${source_commit:-unknown}"
git -C "$worktree_dir" push origin "HEAD:$deploy_branch"

echo "Published backend release to $deploy_branch"
