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

sync_tree() {
  local source_dir="$1"
  local target_dir="$2"
  local preserve_host_dirs="${3:-0}"

  mkdir -p "$target_dir"

  if [[ -n "$rsync_bin" ]]; then
    if [[ "$preserve_host_dirs" == "1" ]]; then
      "$rsync_bin" \
        --archive \
        --delete-after \
        --exclude='.well-known/' \
        --exclude='cgi-bin/' \
        "$source_dir/" "$target_dir/"
    else
      "$rsync_bin" --archive --delete-after "$source_dir/" "$target_dir/"
    fi
    return 0
  fi

  local entry
  local name
  shopt -s dotglob nullglob
  for entry in "$target_dir"/*; do
    name="$(basename "$entry")"
    if [[ "$preserve_host_dirs" == "1" && ( "$name" == ".well-known" || "$name" == "cgi-bin" ) ]]; then
      continue
    fi
    rm -rf -- "$entry"
  done
  shopt -u dotglob nullglob
  "$cp_bin" -a "$source_dir/." "$target_dir/"
}

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck disable=SC1091
source "$script_dir/prune-old-releases.sh"
repository_root="$(cd "$script_dir/../.." && pwd)"
config_file="${OTRAGH_FRONTEND_CONFIG:-$HOME/.config/otragh/frontend-deploy.env}"

[[ -f "$config_file" ]] || fail "Missing deployment config: $config_file"

# shellcheck disable=SC1090
source "$config_file"

: "${DEPLOY_PATH:?DEPLOY_PATH must be set in $config_file}"
DEPLOY_PATH="${DEPLOY_PATH%/}"
apply_lock_file="${APPLY_LOCK_FILE:-$HOME/tmp/otragh-frontend-apply.lock}"
mkdir -p "$(dirname "$apply_lock_file")"

if flock_bin="$(command_path "${FLOCK_BIN:-}" flock)"; then
  exec 8>"$apply_lock_file"
  "$flock_bin" -n 8 || fail "Another frontend deployment is active"
else
  apply_lock_dir="${apply_lock_file}.d"
  if ! mkdir "$apply_lock_dir" 2>/dev/null; then
    fail "Another frontend deployment is active"
  fi
  trap 'rmdir "$apply_lock_dir" 2>/dev/null || true' EXIT
fi

[[ "$DEPLOY_PATH" == /* ]] || fail "DEPLOY_PATH must be absolute"
[[ "$DEPLOY_PATH" != "$HOME" ]] || fail "DEPLOY_PATH must not be the cPanel home directory"

case "$DEPLOY_PATH/" in
  "$HOME/"*) ;;
  *) fail "DEPLOY_PATH must stay inside $HOME" ;;
esac

site_dir="$repository_root/site"
[[ -f "$site_dir/index.html" ]] || fail "Missing compiled site: $site_dir/index.html"
[[ -f "$site_dir/.htaccess" ]] || fail "Missing compiled site routing rules"
[[ -f "$site_dir/release.json" ]] || fail "Missing release manifest"

git_bin="$(command_path "${GIT_BIN:-}" git)" || fail "git executable not found"
rsync_bin=""
cp_bin=""

if [[ "${USE_CP_SYNC:-0}" != "1" ]]; then
  rsync_bin="$(command_path "${RSYNC_BIN:-}" rsync)" || rsync_bin=""
fi

if [[ -z "$rsync_bin" ]]; then
  cp_bin="$(command_path "${CP_BIN:-}" cp)" || fail "Neither rsync nor cp is available"
  log "rsync not found; using validated cp fallback"
fi
releases_root="${RELEASES_PATH:-$HOME/otragh-releases/frontend}"

case "$releases_root/" in
  "$HOME/"*) ;;
  *) fail "RELEASES_PATH must stay inside $HOME" ;;
esac

requested_release="${1:-}"

if [[ -n "$requested_release" ]]; then
  [[ "$requested_release" =~ ^[0-9a-f]{40}$ ]] || fail "Rollback release must be a full 40-character Git commit"
  release_id="$requested_release"
  release_dir="$releases_root/$release_id"
  [[ -f "$release_dir/index.html" ]] || fail "Stored release not found: $release_id"
  log "Using stored rollback release $release_id"
else
  release_id="$($git_bin -C "$repository_root" rev-parse --verify HEAD)"
  release_dir="$releases_root/$release_id"
  mkdir -p "$release_dir"

  log "Materializing frontend release $release_id"
  sync_tree "$site_dir" "$release_dir"
fi

mkdir -p "$DEPLOY_PATH"

log "Deploying frontend release to $DEPLOY_PATH"
sync_tree "$release_dir" "$DEPLOY_PATH" 1

printf '%s\n' "$release_id" > "$DEPLOY_PATH/.otragh-release"

live_marker="$(tr -d '\r\n' < "$DEPLOY_PATH/.otragh-release" 2>/dev/null || true)"
keep_releases="${KEEP_RELEASES:-3}"
PRUNE_RELEASE_KIND=frontend prune_old_releases "$releases_root" "$keep_releases" "$release_id" "$live_marker"

log "Frontend deployment complete: $release_id"
