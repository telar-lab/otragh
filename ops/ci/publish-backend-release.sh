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

git -C "$worktree_dir" add --all
git -C "$worktree_dir" commit -m "Publish backend release $(jq -r .source_commit "$worktree_dir/release-manifest.json")"
git -C "$worktree_dir" push origin "$deploy_branch"

echo "Published backend release to $deploy_branch"
