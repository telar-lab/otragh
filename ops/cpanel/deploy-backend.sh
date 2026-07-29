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

: "${APP_ROOT:?APP_ROOT must be set in $config_file}"
: "${PUBLIC_PATH:?PUBLIC_PATH must be set in $config_file}"
: "${PHP_BIN:?PHP_BIN must be set in $config_file}"

APP_ROOT="${APP_ROOT%/}"
PUBLIC_PATH="${PUBLIC_PATH%/}"
apply_lock_file="${APPLY_LOCK_FILE:-$HOME/tmp/otragh-backend-apply.lock}"
mkdir -p "$(dirname "$apply_lock_file")"

if flock_bin="$(command_path "${FLOCK_BIN:-}" flock)"; then
  exec 9>"$apply_lock_file"
  "$flock_bin" -n 9 || fail "Another backend deployment is active"
else
  apply_lock_dir="${apply_lock_file}.d"
  mkdir "$apply_lock_dir" 2>/dev/null || fail "Another backend deployment is active"
  trap 'rmdir "$apply_lock_dir" 2>/dev/null || true' EXIT
fi

[[ "$APP_ROOT" == /* && "$PUBLIC_PATH" == /* ]] || fail "APP_ROOT and PUBLIC_PATH must be absolute"
case "$APP_ROOT/" in "$HOME/"*) ;; *) fail "APP_ROOT must stay inside $HOME" ;; esac
case "$PUBLIC_PATH/" in "$HOME/"*) ;; *) fail "PUBLIC_PATH must stay inside $HOME" ;; esac

git_bin="$(command_path "${GIT_BIN:-}" git)" || fail "git executable not found"
[[ -x "$PHP_BIN" ]] || fail "PHP_BIN is not executable: $PHP_BIN"

releases_root="${RELEASES_PATH:-$HOME/otragh-releases/backend}"
case "$releases_root/" in "$HOME/"*) ;; *) fail "RELEASES_PATH must stay inside $HOME" ;; esac

requested_release="${1:-}"
if [[ -n "$requested_release" ]]; then
  [[ "$requested_release" =~ ^[0-9a-f]{40}$ ]] || fail "Rollback release must be a full 40-character Git commit"
  release_id="$requested_release"
  release_dir="$releases_root/$release_id"
  [[ -f "$release_dir/artisan" ]] || fail "Stored release not found: $release_id"
  log "Using stored rollback release $release_id"
else
  release_id="$($git_bin -C "$repository_root" rev-parse --verify HEAD)"
  release_dir="$releases_root/$release_id"
  [[ -f "$repository_root/artisan" ]] || fail "Repository is missing backend artisan entrypoint"
  [[ -f "$repository_root/release-manifest.json" ]] || fail "Release manifest is missing"

  mkdir -p "$release_dir"
  log "Materializing backend release $release_id"
  rsync -a --delete \
    --exclude='.git/' \
    --exclude='storage/logs/' \
    --exclude='.env' \
    "$repository_root/" "$release_dir/"
fi

shared_env="${SHARED_ENV_PATH:-$APP_ROOT/shared/.env}"
shared_storage="${SHARED_STORAGE_PATH:-$APP_ROOT/shared/storage}"
mkdir -p "$APP_ROOT/shared" "$shared_storage"

if [[ -f "$shared_env" ]]; then
  ln -sfn "$shared_env" "$release_dir/.env"
else
  fail "Shared environment file not found: $shared_env"
fi

mkdir -p "$shared_storage/"{app/public,framework/{cache/data,sessions,views},logs}
rm -rf "$release_dir/storage"
ln -sfn "$shared_storage" "$release_dir/storage"

mkdir -p "$PUBLIC_PATH"
rsync -a --delete "$release_dir/public/" "$PUBLIC_PATH/"

log "Running database migrations"
(
  cd "$release_dir"
  "$PHP_BIN" artisan migrate --force
  "$PHP_BIN" artisan config:cache
  "$PHP_BIN" artisan route:cache
  "$PHP_BIN" artisan view:cache
)

ln -sfn "$release_dir" "$APP_ROOT/current"
printf '%s\n' "$release_id" > "$PUBLIC_PATH/.otragh-release"

health_url="${HEALTHCHECK_URL:-}"
if [[ -n "$health_url" ]]; then
  curl -fsS "$health_url/up" >/dev/null || fail "Health check failed for $health_url/up"
fi

log "Backend deployment complete: $release_id"
