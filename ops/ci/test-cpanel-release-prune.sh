#!/usr/bin/env bash

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

log() {
  printf '%s\n' "$*"
}

fail() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

assert() {
  local message="$1"
  shift
  if "$@"; then
    return 0
  fi
  fail "$message"
}

# shellcheck disable=SC1091
source "$project_root/ops/cpanel/prune-old-releases.sh"

hex_id() {
  printf '%040x' "$1"
}

dir_count() {
  local root="$1"
  local entry count=0
  shopt -s nullglob
  for entry in "$root"/*; do
    [[ -d "$entry" ]] || continue
    count=$((count + 1))
  done
  shopt -u nullglob
  printf '%s\n' "$count"
}

tmp_root="$(mktemp -d "${TMPDIR:-/tmp}/otragh-prune-test.XXXXXX")"
cleanup() {
  rm -rf -- "$tmp_root"
}
trap cleanup EXIT

releases_root="$tmp_root/releases"
mkdir -p "$releases_root"

# Six 40-hex dirs; id 1 is oldest (live), 6 is newest.
for i in 1 2 3 4 5 6; do
  mkdir -p "$releases_root/$(hex_id "$i")"
  touch -t "20200101010${i}.00" "$releases_root/$(hex_id "$i")"
done

live_id="$(hex_id 1)"
PRUNE_RELEASE_KIND=backend prune_old_releases "$releases_root" 3 "$live_id"

assert "live oldest release must remain" test -d "$releases_root/$live_id"
assert "newest release must remain" test -d "$releases_root/$(hex_id 6)"
assert "second newest release must remain" test -d "$releases_root/$(hex_id 5)"
assert "third newest unprotected release must be pruned" test ! -d "$releases_root/$(hex_id 4)"
assert "must keep exactly 3 hex release dirs" test "$(dir_count "$releases_root")" -eq 3

# Wrapper requires A (oldest leftover), marker is B; KEEP=3 must still keep A.
rm -rf -- "$releases_root"
mkdir -p "$releases_root"
id_a="$(hex_id 10)"
id_b="$(hex_id 11)"
id_c="$(hex_id 12)"
id_d="$(hex_id 13)"
mkdir -p "$releases_root/$id_a/public" "$releases_root/$id_b" "$releases_root/$id_c" "$releases_root/$id_d"
printf '%s\n' 'ok' > "$releases_root/$id_a/public/index.php"
touch -t 202001010101.00 "$releases_root/$id_a"
touch -t 202001010102.00 "$releases_root/$id_b"
touch -t 202001010103.00 "$releases_root/$id_c"
touch -t 202001010104.00 "$releases_root/$id_d"

docroot="$tmp_root/docroot"
mkdir -p "$docroot"
cat > "$docroot/index.php" <<EOF
<?php
require '$releases_root/$id_a/public/index.php';
EOF
printf '%s\n' "$id_b" > "$docroot/.otragh-release"
mkdir -p "$releases_root/not-a-sha"

wrapper_id="$(wrapper_release_id "$docroot/index.php" "$releases_root")"
assert "wrapper parser must return release A" test "$wrapper_id" = "$id_a"

PRUNE_RELEASE_KIND=backend prune_old_releases "$releases_root" 3 "$id_b" "$wrapper_id"

assert "wrapper target A must not be deleted" test -d "$releases_root/$id_a"
assert "marker B must remain" test -d "$releases_root/$id_b"
assert "newest D must remain to fill KEEP_RELEASES=3" test -d "$releases_root/$id_d"
assert "unprotected C must be pruned" test ! -d "$releases_root/$id_c"
assert "non-hex leftover dir must be ignored" test -d "$releases_root/not-a-sha"

if (
  prune_old_releases "$releases_root" "0"
); then
  fail "KEEP_RELEASES=0 must fail closed"
fi

if (
  prune_old_releases "$releases_root" "nope"
); then
  fail "non-numeric KEEP_RELEASES must fail closed"
fi

echo "cPanel release prune tests passed"
