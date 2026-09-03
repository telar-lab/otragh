#!/usr/bin/env bash
# Sourced library. Callers must define log() and fail().

# Print the 40-hex release id required by a document-root index.php wrapper,
# if that path lives under releases_root. Prints nothing when it cannot tell.
wrapper_release_id() {
  local wrapper="$1"
  local releases_root="$2"
  local content prefix rest id ids

  [[ -f "$wrapper" ]] || return 0
  [[ -d "$releases_root" ]] || return 0

  content="$(tr -d '\r' < "$wrapper")"
  prefix="${releases_root%/}/"
  if [[ "$content" == *"$prefix"* ]]; then
    rest="${content#*"$prefix"}"
    id="${rest%%/*}"
    id="${id%%\'*}"
    id="${id%%\"*}"
    if [[ "$id" =~ ^[0-9a-f]{40}$ ]]; then
      printf '%s\n' "$id"
      return 0
    fi
  fi

  # No process substitution: cPanel cron often has no /dev/fd.
  ids="$(printf '%s\n' "$content" | grep -oE '[0-9a-f]{40}' || true)"
  while IFS= read -r id; do
    [[ "$id" =~ ^[0-9a-f]{40}$ ]] || continue
    if [[ -d "$releases_root/$id" ]]; then
      printf '%s\n' "$id"
      return 0
    fi
  done <<< "$ids"
}

# Keep the newest KEEP_RELEASES dirs under releases_root. Always retain
# protected IDs (live / current / wrapper) even if that briefly exceeds the cap.
# Usage: prune_old_releases <releases_root> <keep_count> [protected_id...]
# Optional env: PRUNE_RELEASE_KIND=backend|frontend (log wording only)
prune_old_releases() {
  local releases_root="$1"
  local keep_count="$2"
  shift 2
  local id name entry pruned=0
  local kind="${PRUNE_RELEASE_KIND:-release}"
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

  # ls -1dt into a temp file: process substitution needs /dev/fd, which
  # cPanel cron jails often lack, so prune logged success and deleted nothing.
  local list_file
  list_file="$(mktemp "${TMPDIR:-/tmp}/otragh-prune.XXXXXX")" || fail "mktemp failed"
  ls -1dt "${ordered[@]}" > "$list_file"
  while IFS= read -r entry; do
    [[ -n "$entry" ]] || continue
    sorted+=("$(basename "$entry")")
  done < "$list_file"
  rm -f -- "$list_file"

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
    log "Pruning old ${kind} release $name"
    rm -rf -- "$releases_root/$name"
    pruned=$((pruned + 1))
  done

  if ((pruned > 0)); then
    log "Pruned $pruned old ${kind} release(s); keeping up to $keep_count"
  fi
}
