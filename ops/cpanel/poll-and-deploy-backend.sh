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
config_file="${OTRAGH_BACKEND_CONFIG:-$HOME/.config/otragh/backend-deploy.env}"

[[ -f "$config_file" ]] || fail "Missing deployment config: $config_file"

# shellcheck disable=SC1090
source "$config_file"

: "${DEPLOY_BRANCH:?DEPLOY_BRANCH must be set in $config_file}"

pull_lock_file="${PULL_LOCK_FILE:-$HOME/tmp/otragh-backend-pull.lock}"
mkdir -p "$(dirname "$pull_lock_file")"

if flock_bin="$(command_path "${FLOCK_BIN:-}" flock)"; then
  exec 7>"$pull_lock_file"
  "$flock_bin" -n 7 || fail "Another backend pull is active"
else
  pull_lock_dir="${pull_lock_file}.d"
  mkdir "$pull_lock_dir" 2>/dev/null || fail "Another backend pull is active"
  trap 'rmdir "$pull_lock_dir" 2>/dev/null || true' EXIT
fi

git_bin="$(command_path "${GIT_BIN:-}" git)" || fail "git executable not found"

run_prune() {
  /bin/bash "$script_dir/prune-backend-releases.sh"
}

if ! "$git_bin" -C "$repository_root" diff --quiet || ! "$git_bin" -C "$repository_root" diff --cached --quiet; then
  log "ERROR: Repository working tree is dirty; refusing to pull"
  run_prune || true
  fail "Repository working tree is dirty; refusing to pull"
fi

before="$("$git_bin" -C "$repository_root" rev-parse HEAD)"
"$git_bin" -C "$repository_root" fetch origin "$DEPLOY_BRANCH"
"$git_bin" -C "$repository_root" merge --ff-only "origin/$DEPLOY_BRANCH"
after="$("$git_bin" -C "$repository_root" rev-parse HEAD)"

deployed_marker="${PUBLIC_PATH:-$HOME/dev.otragh3.ir}/.otragh-release"
if [[ -f "$deployed_marker" ]] && [[ "$(tr -d '\r\n' < "$deployed_marker")" == "$after" ]]; then
  log "Release $after is already deployed"
  run_prune
  exit 0
fi

if [[ "$before" == "$after" ]]; then
  log "Release $after is present but not marked deployed; retrying after preflight or deployment recovery"
else
  log "New backend release detected: $after"
fi

/bin/bash "$script_dir/deploy-backend.sh"
log "Backend pull and deploy completed for $after"
run_prune
