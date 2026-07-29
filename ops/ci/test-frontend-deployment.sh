#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
temp_root="$(mktemp -d "${TMPDIR:-/tmp}/otragh-cpanel-test.XXXXXX")"
temp_root="$(cd "$temp_root" && pwd)"

cleanup() {
  rm -rf -- "$temp_root"
}
trap cleanup EXIT

release_repo="$temp_root/release"
publish_payload="$temp_root/publish-payload"
fake_home="$temp_root/home"
target="$fake_home/dev.otragh3.ir"
config="$fake_home/.config/otragh/frontend-deploy.env"
fake_uapi="$temp_root/uapi"
uapi_marker="$temp_root/uapi-called"

mkdir -p "$(dirname "$config")" "$target/.well-known"
printf '%s\n' 'keep-acme' > "$target/.well-known/acme-test.txt"
printf '%s\n' 'remove-stale' > "$target/stale.txt"

"$project_root/ops/ci/package-frontend-release.sh" "$project_root/dist" "$release_repo"
cp -a "$release_repo" "$publish_payload"

publisher_remote="$temp_root/publisher-remote.git"
publisher_source="$temp_root/publisher-source"
git init --bare "$publisher_remote" >/dev/null
git init -b main "$publisher_source" >/dev/null
git -C "$publisher_source" config user.name "Otragh CI Test"
git -C "$publisher_source" config user.email "ci-test@otragh.invalid"
cp "$project_root/package.json" "$publisher_source/package.json"
git -C "$publisher_source" add package.json
git -C "$publisher_source" commit -m "Source" >/dev/null
git -C "$publisher_source" remote add origin "$publisher_remote"
git -C "$publisher_source" push -u origin main >/dev/null

SOURCE_REPOSITORY="$publisher_source" PUBLISH_WORKTREE_DIR="$temp_root/publisher-worktree-1" \
  /bin/bash "$project_root/ops/ci/publish-frontend-release.sh" "$publish_payload" deploy/frontend
first_publish_commit="$(git --git-dir="$publisher_remote" rev-parse refs/heads/deploy/frontend)"

printf '%s\n' 'publish-next-release' > "$publish_payload/site/publish-test.txt"
SOURCE_REPOSITORY="$publisher_source" PUBLISH_WORKTREE_DIR="$temp_root/publisher-worktree-2" \
  /bin/bash "$project_root/ops/ci/publish-frontend-release.sh" "$publish_payload" deploy/frontend
second_publish_commit="$(git --git-dir="$publisher_remote" rev-parse refs/heads/deploy/frontend)"

[[ "$first_publish_commit" != "$second_publish_commit" ]]
git --git-dir="$publisher_remote" merge-base --is-ancestor "$first_publish_commit" "$second_publish_commit"

git -C "$release_repo" init -b deploy/frontend >/dev/null
git -C "$release_repo" config user.name "Otragh CI Test"
git -C "$release_repo" config user.email "ci-test@otragh.invalid"
git -C "$release_repo" add --all
git -C "$release_repo" commit -m "Initial test release" >/dev/null

printf '%s\n' \
  "DEPLOY_PATH=\"$target\"" \
  'DEPLOY_BRANCH="deploy/frontend"' \
  "GIT_BIN=\"$(command -v git)\"" \
  "RSYNC_BIN=\"$(command -v rsync)\"" \
  "UAPI_BIN=\"$fake_uapi\"" > "$config"

printf '%s\n' \
  '#!/usr/bin/env bash' \
  'set -Eeuo pipefail' \
  'printf "%s\n" "$*" > "${FAKE_UAPI_MARKER:?}"' > "$fake_uapi"
chmod 0755 "$fake_uapi"

HOME="$fake_home" OTRAGH_FRONTEND_CONFIG="$config" \
  /bin/bash "$release_repo/ops/cpanel/deploy-frontend.sh"

first_deployed_release="$(tr -d '\r\n' < "$target/.otragh-release")"

[[ -f "$target/index.html" ]]
[[ -f "$target/.htaccess" ]]
[[ -f "$target/release.json" ]]
[[ -f "$target/.otragh-release" ]]
[[ -f "$target/.well-known/acme-test.txt" ]]
[[ ! -e "$target/stale.txt" ]]
[[ ! -e "$target/src" ]]

printf '%s\n' 'corrupted' > "$target/index.html"
USE_CP_SYNC=1 HOME="$fake_home" OTRAGH_FRONTEND_CONFIG="$config" \
  /bin/bash "$release_repo/ops/cpanel/deploy-frontend.sh" "$first_deployed_release"
grep -F '<div id="root"></div>' "$target/index.html" >/dev/null

remote_repo="$temp_root/remote.git"
cron_clone="$temp_root/cron-clone"
git init --bare "$remote_repo" >/dev/null
git -C "$release_repo" remote add origin "$remote_repo"
git -C "$release_repo" push -u origin deploy/frontend >/dev/null
git clone --branch deploy/frontend "$remote_repo" "$cron_clone" >/dev/null

printf '%s\n' 'next-release' > "$release_repo/site/poll-test.txt"
git -C "$release_repo" add site/poll-test.txt
git -C "$release_repo" commit -m "Next test release" >/dev/null
git -C "$release_repo" push origin deploy/frontend >/dev/null

FAKE_UAPI_MARKER="$uapi_marker" HOME="$fake_home" OTRAGH_FRONTEND_CONFIG="$config" \
  /bin/bash "$cron_clone/ops/cpanel/poll-and-deploy-frontend.sh"

[[ "$(git -C "$cron_clone" rev-parse HEAD)" == "$(git -C "$release_repo" rev-parse HEAD)" ]]
grep -F "VersionControlDeployment create repository_root=$cron_clone" "$uapi_marker" >/dev/null

echo "cPanel frontend deployment simulation passed"
