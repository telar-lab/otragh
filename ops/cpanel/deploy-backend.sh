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

# Keep the newest KEEP_RELEASES dirs under releases_root. Always retain
# protected IDs (live / current) even if that briefly exceeds the cap.
prune_old_releases() {
  local releases_root="$1"
  local keep_count="$2"
  shift 2
  local id name entry pruned=0
  local -a ordered=()
  local -a sorted=()
  local -a keep_names=()

  [[ -d "$releases_root" ]] || return 0
  [[ "$keep_count" =~ ^[1-9][0-9]*$ ]] || fail "KEEP_RELEASES must be a positive integer (got: $keep_count)"

  release_is_kept() {
    local candidate="$1"
    local kept
    for kept in "${keep_names[@]+"${keep_names[@]}"}"; do
      [[ "$kept" == "$candidate" ]] && return 0
    done
    return 1
  }

  for id in "$@"; do
    if [[ "$id" =~ ^[0-9a-f]{40}$ && -d "$releases_root/$id" ]] && ! release_is_kept "$id"; then
      keep_names+=("$id")
    fi
  done

  shopt -s nullglob
  for entry in "$releases_root"/*; do
    [[ -d "$entry" ]] || continue
    name="$(basename "$entry")"
    [[ "$name" =~ ^[0-9a-f]{40}$ ]] || continue
    ordered+=("$entry")
  done
  shopt -u nullglob

  if ((${#ordered[@]} == 0)); then
    return 0
  fi

  while IFS= read -r entry; do
    [[ -n "$entry" ]] || continue
    sorted+=("$(basename "$entry")")
  done < <(ls -1dt "${ordered[@]}")

  for name in "${sorted[@]}"; do
    if ((${#keep_names[@]} >= keep_count)); then
      break
    fi
    if ! release_is_kept "$name"; then
      keep_names+=("$name")
    fi
  done

  for name in "${sorted[@]}"; do
    if release_is_kept "$name"; then
      continue
    fi
    log "Pruning old backend release $name"
    rm -rf -- "$releases_root/$name"
    pruned=$((pruned + 1))
  done

  if ((pruned > 0)); then
    log "Pruned $pruned old backend release(s); keeping up to $keep_count"
  fi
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
      # exclude patterns are like '.git/' or 'storage/logs/'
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

  # cp fallback cannot exclude source paths; remove after copy.
  local exclude
  for exclude in "${extra_excludes[@]+"${extra_excludes[@]}"}"; do
    rm -rf -- "$target_dir/${exclude%/}"
  done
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

rsync_bin=""
cp_bin=""
if [[ "${USE_CP_SYNC:-0}" != "1" ]]; then
  rsync_bin="$(command_path "${RSYNC_BIN:-}" rsync)" || rsync_bin=""
fi
if [[ -z "$rsync_bin" ]]; then
  cp_bin="$(command_path "${CP_BIN:-}" cp)" || fail "Neither rsync nor cp is available"
  log "rsync not found; using validated cp fallback"
fi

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

mkdir -p "$PUBLIC_PATH"
log "Publishing public/ to $PUBLIC_PATH"
sync_tree "$release_dir/public" "$PUBLIC_PATH" 1

# Document-root copies of public/index.php resolve ../vendor relative to
# PUBLIC_PATH's parent (wrong on cPanel). Require the release front controller
# so __DIR__ stays inside that release's public/ directory. Written immediately
# after the public/ sync so a later validation/migration failure still leaves
# the docroot serving the previous good release instead of a broken skeleton.
release_public_index="$release_dir/public/index.php"
[[ -f "$release_public_index" ]] || fail "Release front controller missing: $release_public_index"
cat > "$PUBLIC_PATH/index.php" <<EOF
<?php

declare(strict_types=1);

require '$release_public_index';
EOF

log "Validating environment (deploy rules)"
(
  cd "$release_dir"
  "$PHP_BIN" artisan otragh:validate-environment --deploy
) || fail "Environment validation failed"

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

live_marker="$(tr -d '\r\n' < "$PUBLIC_PATH/.otragh-release" 2>/dev/null || true)"
current_link=""
if [[ -L "$APP_ROOT/current" ]]; then
  current_link="$(basename "$(readlink "$APP_ROOT/current")")"
fi
keep_releases="${KEEP_RELEASES:-5}"
prune_old_releases "$releases_root" "$keep_releases" "$release_id" "$live_marker" "$current_link"

health_url="${HEALTHCHECK_URL:-}"
if [[ -n "$health_url" ]]; then
  curl -fsS "$health_url/up" >/dev/null || fail "Health check failed for $health_url/up"
fi

log "Backend deployment complete: $release_id"
