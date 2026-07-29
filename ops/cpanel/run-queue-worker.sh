#!/usr/bin/env bash

set -Eeuo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
config_file="${OTRAGH_BACKEND_CONFIG:-$HOME/.config/otragh/backend-deploy.env}"

[[ -f "$config_file" ]] || {
  echo "Missing deployment config: $config_file" >&2
  exit 1
}

# shellcheck disable=SC1090
source "$config_file"

: "${PHP_BIN:?PHP_BIN must be set}"
: "${APP_ROOT:?APP_ROOT must be set}"

current="$APP_ROOT/current"
[[ -L "$current" && -f "$current/artisan" ]] || {
  echo "Current backend release is not configured." >&2
  exit 1
}

exec "$PHP_BIN" "$current/artisan" queue:work database --stop-when-empty --max-time=50 --tries=3 "$@"
