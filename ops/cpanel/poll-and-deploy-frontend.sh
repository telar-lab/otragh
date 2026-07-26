#!/usr/bin/env bash

set -Eeuo pipefail

log() {
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"
}

fail() {
  log "ERROR: $*" >&2
  exit 1
}

command_path() {
  local configured="$1"
  local fallback="$2"

  if [[ -n "$configured" && -x "$configured" ]]; then
    printf '%s\n' "$configured"
    return 0
  fi

  command -v "$fallback" 2>/dev/null || return 1
}

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repository_root="$(cd "$script_dir/../.." && pwd)"
config_file="${OTRAGH_FRONTEND_CONFIG:-$HOME/.config/otragh/frontend-deploy.env}"

[[ -f "$config_file" ]] || fail "Missing deployment config: $config_file"

# shellcheck disable=SC1090
source "$config_file"

deploy_branch="${DEPLOY_BRANCH:-deploy/frontend}"
git_bin="$(command_path "${GIT_BIN:-}" git)" || fail "git executable not found"
lock_file="${DEPLOY_LOCK_FILE:-$HOME/tmp/otragh-frontend-pull.lock}"
mkdir -p "$(dirname "$lock_file")"

if flock_bin="$(command_path "${FLOCK_BIN:-}" flock)"; then
  exec 9>"$lock_file"
  "$flock_bin" -n 9 || exit 0
else
  lock_dir="${lock_file}.d"
  if ! mkdir "$lock_dir" 2>/dev/null; then
    log "Another frontend pull is active; skipping"
    exit 0
  fi
  trap 'rmdir "$lock_dir" 2>/dev/null || true' EXIT
fi

cd "$repository_root"

if [[ -n "$($git_bin status --porcelain)" ]]; then
  fail "cPanel-managed repository is not clean; refusing to overwrite local changes"
fi

before_commit="$($git_bin rev-parse --verify HEAD)"
log "Checking origin/$deploy_branch from $before_commit"
"$git_bin" fetch --prune origin "$deploy_branch"
remote_commit="$($git_bin rev-parse --verify FETCH_HEAD)"

if [[ "$before_commit" == "$remote_commit" ]]; then
  log "No frontend release change"
  exit 0
fi

"$git_bin" merge --ff-only "$remote_commit"
after_commit="$($git_bin rev-parse --verify HEAD)"
[[ "$after_commit" == "$remote_commit" ]] || fail "Checked-out commit does not match fetched release"

if [[ -n "${UAPI_BIN:-}" ]]; then
  [[ -x "$UAPI_BIN" ]] || fail "Configured UAPI_BIN is not executable: $UAPI_BIN"
  uapi_bin="$UAPI_BIN"
elif [[ -x /usr/local/cpanel/bin/uapi ]]; then
  uapi_bin=/usr/local/cpanel/bin/uapi
elif [[ -x /usr/bin/uapi ]]; then
  uapi_bin=/usr/bin/uapi
else
  fail "cPanel UAPI executable not found"
fi

log "Creating cPanel deployment task for $after_commit"
"$uapi_bin" VersionControlDeployment create "repository_root=$repository_root"
log "cPanel deployment task accepted"

