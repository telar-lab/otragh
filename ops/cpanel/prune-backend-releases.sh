#!/usr/bin/env bash
# Cron-safe: prune $HOME/otragh-releases/backend to KEEP_RELEASES (default 3).
# Never deletes the live current symlink, .otragh-release marker, or the
# release required by document-root index.php.

set -Eeuo pipefail

log() {
  printf '[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$*"
}

fail() {
  log "ERROR: $*" >&2
  exit 1
}

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck disable=SC1091
source "$script_dir/prune-old-releases.sh"

config_file="${OTRAGH_BACKEND_CONFIG:-$HOME/.config/otragh/backend-deploy.env}"
[[ -f "$config_file" ]] || fail "Missing deployment config: $config_file"
# shellcheck disable=SC1090
source "$config_file"

: "${APP_ROOT:?APP_ROOT must be set in $config_file}"
: "${PUBLIC_PATH:?PUBLIC_PATH must be set in $config_file}"

APP_ROOT="${APP_ROOT%/}"
PUBLIC_PATH="${PUBLIC_PATH%/}"
releases_root="${RELEASES_PATH:-$HOME/otragh-releases/backend}"
keep_releases="${KEEP_RELEASES:-3}"

case "$releases_root/" in "$HOME/"*) ;; *) fail "RELEASES_PATH must stay inside $HOME" ;; esac

marker="$(tr -d '\r\n' < "$PUBLIC_PATH/.otragh-release" 2>/dev/null || true)"
current_id=""
if [[ -L "$APP_ROOT/current" ]]; then
  current_id="$(basename "$(readlink "$APP_ROOT/current")")"
fi
wrapper_id="$(wrapper_release_id "$PUBLIC_PATH/index.php" "$releases_root")"

PRUNE_RELEASE_KIND=backend prune_old_releases "$releases_root" "$keep_releases" \
  "$marker" "$current_id" "$wrapper_id"

log "Backend release prune complete (KEEP_RELEASES=$keep_releases)"
