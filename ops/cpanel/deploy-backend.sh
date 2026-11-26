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

# Publish new static assets without deleting files from previous releases.
# Existing browser sessions can continue loading their old hashed asset URLs.
sync_public_assets() {
  local source_dir="$1"
  local target_dir="$2"
  local entry
  local name

  mkdir -p "$target_dir"

  if [[ -n "$rsync_bin" ]]; then
    "$rsync_bin" --archive \
      --exclude='index.php' \
      --exclude='.well-known/' \
      --exclude='cgi-bin/' \
      --exclude='.otragh-release' \
      "$source_dir/" "$target_dir/"
    return 0
  fi

  shopt -s dotglob nullglob
  for entry in "$source_dir"/*; do
    name="$(basename "$entry")"
    case "$name" in
      index.php|.well-known|cgi-bin|.otragh-release)
        continue
        ;;
    esac

    if [[ -d "$entry" ]]; then
      mkdir -p "$target_dir/$name"
      "$cp_bin" -a "$entry/." "$target_dir/$name/"
    else
      "$cp_bin" -a "$entry" "$target_dir/"
    fi
  done
  shopt -u dotglob nullglob
}

# Sync source_dir/ into target_dir/. When preserve_host_dirs=1, keep
# .well-known/ and cgi-bin/ in the target (document-root AutoSSL / host dirs).
sync_tree() {
  local source_dir="$1"
  local target_dir="$2"
  local preserve_host_dirs="${3:-0}"
  shift 3 || true
  local -a extra_excludes=()
  if (($# > 0)); then
    extra_excludes=("$@")
  fi

  mkdir -p "$target_dir"

  if [[ -n "$rsync_bin" ]]; then
    local -a args=(--archive --delete-after)
    if [[ "$preserve_host_dirs" == "1" ]]; then
      args+=(--exclude='.well-known/' --exclude='cgi-bin/')
    fi
    local exclude
    for exclude in "${extra_excludes[@]+"${extra_excludes[@]}"}"; do
      args+=(--exclude="$exclude")
    done
    "$rsync_bin" "${args[@]}" "$source_dir/" "$target_dir/"
    return 0
  fi

  local entry
  local name
  local skip
  shopt -s dotglob nullglob
  for entry in "$target_dir"/*; do
    name="$(basename "$entry")"
    skip=0
    if [[ "$preserve_host_dirs" == "1" && ( "$name" == ".well-known" || "$name" == "cgi-bin" ) ]]; then
      skip=1
    fi
    for exclude in "${extra_excludes[@]+"${extra_excludes[@]}"}"; do
      if [[ "$name" == "${exclude%/}" || "$name/" == "$exclude" ]]; then
        skip=1
      fi
    done
    if [[ "$skip" == "1" ]]; then
      continue
    fi
    rm -rf -- "$entry"
  done
  shopt -u dotglob nullglob
  "$cp_bin" -a "$source_dir/." "$target_dir/"

  local exclude
  for exclude in "${extra_excludes[@]+"${extra_excludes[@]}"}"; do
    rm -rf -- "$target_dir/${exclude%/}"
  done
}

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck disable=SC1091
source "$script_dir/prune-old-releases.sh"

repository_root="$(cd "$script_dir/../.." && pwd)"
config_file="${OTRAGH_BACKEND_CONFIG:-$HOME/.config/otragh/backend-deploy.env}"

[[ -f "$config_file" ]] || fail "Missing deployment config: $config_file"

# shellcheck disable=SC1090
source "$config_file"

: "${APP_ROOT:?APP_ROOT must be set in $config_file}"
: "${PUBLIC_PATH:?PUBLIC_PATH must be set in $config_file}"

prune_only=0
requested_release=""
case "${1:-}" in
  --prune-only)
    prune_only=1
    [[ $# -eq 1 ]] || fail "Unexpected extra argument for --prune-only"
    ;;
  "")
    ;;
  -*)
    fail "Unknown option: $1"
    ;;
  *)
    requested_release="$1"
    ;;
esac

if [[ "$prune_only" -eq 0 ]]; then
  : "${PHP_BIN:?PHP_BIN must be set in $config_file}"
fi

APP_ROOT="${APP_ROOT%/}"
PUBLIC_PATH="${PUBLIC_PATH%/}"
apply_lock_file="${APPLY_LOCK_FILE:-$HOME/tmp/otragh-backend-apply.lock}"
mkdir -p "$(dirname "$apply_lock_file")"

if flock_bin="$(command_path "${FLOCK_BIN:-}" flock)"; then
  exec 9>"$apply_lock_file"
  if ! "$flock_bin" -n 9; then
    if [[ "$prune_only" -eq 1 ]]; then
      log "Skipping prune-only; another backend deployment is active"
      exit 0
    fi
    fail "Another backend deployment is active"
  fi
else
  apply_lock_dir="${apply_lock_file}.d"
  if ! mkdir "$apply_lock_dir" 2>/dev/null; then
    if [[ "$prune_only" -eq 1 ]]; then
      log "Skipping prune-only; another backend deployment is active"
      exit 0
    fi
    fail "Another backend deployment is active"
  fi
  trap 'rmdir "$apply_lock_dir" 2>/dev/null || true' EXIT
fi

[[ "$APP_ROOT" == /* && "$PUBLIC_PATH" == /* ]] || fail "APP_ROOT and PUBLIC_PATH must be absolute"
case "$APP_ROOT/" in "$HOME/"*) ;; *) fail "APP_ROOT must stay inside $HOME" ;; esac
case "$PUBLIC_PATH/" in "$HOME/"*) ;; *) fail "PUBLIC_PATH must stay inside $HOME" ;; esac

releases_root="${RELEASES_PATH:-$HOME/otragh-releases/backend}"
case "$releases_root/" in "$HOME/"*) ;; *) fail "RELEASES_PATH must stay inside $HOME" ;; esac

if [[ "${DEPLOY_BRANCH:-}" == "deploy/production" ]]; then
  case "$PUBLIC_PATH" in
    *dev.otragh3.ir*) fail "Production PUBLIC_PATH must not be the staging document root" ;;
  esac
  case "$APP_ROOT" in
    */otragh-app) fail "Production APP_ROOT must not reuse the staging app root" ;;
  esac
  case "$releases_root" in
    */otragh-releases/backend) fail "Production RELEASES_PATH must not reuse staging releases" ;;
  esac
fi

prune_backend_releases() {
  local extra_id="${1:-}"
  local marker="" current_id="" wrapper_id=""
  local keep_releases="${KEEP_RELEASES:-3}"

  marker="$(tr -d '\r\n' < "$PUBLIC_PATH/.otragh-release" 2>/dev/null || true)"
  if [[ -L "$APP_ROOT/current" ]]; then
    current_id="$(basename "$(readlink "$APP_ROOT/current")")"
  fi
  wrapper_id="$(wrapper_release_id "$PUBLIC_PATH/index.php" "$releases_root")"

  PRUNE_RELEASE_KIND=backend prune_old_releases "$releases_root" "$keep_releases" \
    "$extra_id" "$marker" "$current_id" "$wrapper_id"
}

if [[ "$prune_only" -eq 1 ]]; then
  prune_backend_releases
  log "Backend prune-only complete"
  exit 0
fi

git_bin="$(command_path "${GIT_BIN:-}" git)" || fail "git executable not found"
[[ -x "$PHP_BIN" ]] || fail "PHP_BIN is not executable: $PHP_BIN"

rsync_bin=""
cp_bin=""
if [[ "${USE_CP_SYNC:-0}" != "1" ]]; then
  rsync_bin="$(command_path "${RSYNC_BIN:-}" rsync)" || rsync_bin=""
fi
if [[ -z "$rsync_bin" ]]; then
  cp_bin="$(command_path "${CP_BIN:-}" cp)" || fail "Neither rsync nor cp is available"
  log "rsync not found; using validated cp fallback"
fi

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
  sync_tree "$repository_root" "$release_dir" 0 \
    '.git/' \
    'storage/logs/' \
    '.env'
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

release_public_index="$release_dir/public/index.php"
[[ -f "$release_public_index" ]] || fail "Release front controller missing: $release_public_index"

log "Validating environment and release-scoped database preflight"
(
  cd "$release_dir"
  "$PHP_BIN" artisan config:clear
  "$PHP_BIN" artisan otragh:validate-environment --deploy --release-sha="$release_id"
) || fail "Environment validation or database preflight failed"

log "Running database migrations"
(
  cd "$release_dir"
  "$PHP_BIN" artisan migrate --force
  "$PHP_BIN" artisan config:cache
  "$PHP_BIN" artisan route:cache
  "$PHP_BIN" artisan view:cache
)

# Do not expose the new application code or assets until validation and
# migrations have succeeded. Keep previous hashed assets for open sessions.
previous_current_target=""
if [[ -L "$APP_ROOT/current" ]]; then
  previous_current_target="$(readlink -f "$APP_ROOT/current")"
fi
ln -sfn "$release_dir" "$APP_ROOT/current"
mkdir -p "$PUBLIC_PATH"
log "Publishing public assets to $PUBLIC_PATH"
sync_public_assets "$release_dir/public" "$PUBLIC_PATH"

# Pin the document-root wrapper to the fully materialized release. This keeps
# __DIR__ inside that release so Laravel resolves its own vendor/autoload.php.
cat > "$PUBLIC_PATH/index.php" <<EOF
<?php

declare(strict_types=1);

require '$release_public_index';
EOF

[[ -d "$APP_ROOT/current" && -f "$APP_ROOT/current/artisan" ]] || fail "APP_ROOT/current does not point at a materialized release"
wrapper_id="$(wrapper_release_id "$PUBLIC_PATH/index.php" "$releases_root")"
if [[ -n "$wrapper_id" && ! -f "$releases_root/$wrapper_id/public/index.php" ]]; then
  fail "Document-root index.php requires missing release $wrapper_id"
fi

health_url="${HEALTHCHECK_URL:-}"
if [[ -n "$health_url" ]] && ! curl -fsS "$health_url/up" >/dev/null; then
  if [[ -n "$previous_current_target" && -f "$previous_current_target/public/index.php" ]]; then
    ln -sfn "$previous_current_target" "$APP_ROOT/current"
    previous_public_index="$previous_current_target/public/index.php"
    cat > "$PUBLIC_PATH/index.php" <<EOF
<?php

declare(strict_types=1);

require '$previous_public_index';
EOF
    log "Health check failed; application code was rolled back to $(basename "$previous_current_target"). Database migrations remain additive and were not rolled back."
  fi
  fail "Health check failed for $health_url/up"
fi

printf '%s\n' "$release_id" > "$PUBLIC_PATH/.otragh-release"
prune_backend_releases "$release_id"

log "Backend deployment complete: $release_id"
