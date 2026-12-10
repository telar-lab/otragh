#!/usr/bin/env bash
# Fail when a tracked file looks like it contains a credential, or when a real
# environment file is tracked. Values are never printed: only path, line and the
# detected secret kind, plus a 4-character hint.
#
# Usage: ops/ci/secret-scan.sh [git-work-tree]

set -Eeuo pipefail

scan_root="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
cd "$scan_root"

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "secret-scan: not a git work tree: $scan_root" >&2
  exit 2
fi

failures=0

fail() {
  printf 'secret-scan: %s — %s\n' "$1" "$2" >&2
  failures=$((failures + 1))
}

# Template environment files are safe to track; everything else is not.
while IFS= read -r -d '' path; do
  base="${path##*/}"
  case "$base" in
    .env | .env.*)
      case "$base" in
        .env.example | .env.sample | .env.template) ;;
        *) fail "$path:0" "tracked environment file (move it to a template and keep the real file untracked)" ;;
      esac
      ;;
  esac
done < <(git ls-files -z)

# High-signal credential formats. Line content stays out of the output.
scan_format() {
  local label="$1" regex="$2" matches
  matches="$(git grep -nEI -e "$regex" -- . 2>/dev/null || true)"
  [[ -z "$matches" ]] && return 0
  while IFS= read -r match; do
    [[ -z "$match" ]] && continue
    local path lineno
    path="${match%%:*}"
    lineno="${match#*:}"
    lineno="${lineno%%:*}"
    fail "$path:$lineno" "$label"
  done <<<"$matches"
}

scan_format 'private key block' '-----BEGIN ([A-Z]+ )?PRIVATE KEY-----'
scan_format 'AWS access key id' '(AKIA|ASIA)[0-9A-Z]{16}'
scan_format 'GitHub token' 'gh[pousr]_[A-Za-z0-9]{30,}'
scan_format 'GitHub fine-grained token' 'github_pat_[A-Za-z0-9_]{30,}'
scan_format 'GitLab token' 'glpat-[A-Za-z0-9_-]{20,}'
scan_format 'Google API key' 'AIza[0-9A-Za-z_-]{35}'
scan_format 'Slack token' 'xox[abprs]-[0-9A-Za-z-]{10,}'
scan_format 'Stripe live secret key' 'sk_live_[0-9A-Za-z]{16,}'
scan_format 'Telegram bot token' '[0-9]{8,10}:AA[A-Za-z0-9_-]{30,}'
scan_format 'Laravel APP_KEY' 'APP_KEY=base64:[A-Za-z0-9+/]{40,}={0,2}'
scan_format 'debug/API token header literal' 'X-(Debug|Monitoring)-Token["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9_-]{20,}["'"'"']'

# Generic assignment of a long literal to a secret-ish name. Placeholder values
# used by templates, tests and docs are ignored on purpose.
generic_regex='(password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"']{16,}["'"'"']'
allowlist='changeme|change-me|change_me|placeholder|example|sample|dummy|fake|stub|your[_-]|redacted|not[_-]?a[_-]?real|<[^>]*>|\$\{?[A-Za-z0-9_]+\}?|MY_|\.\.\.|x{6,}|\*{3,}|test[_-]?secret|test[_-]?token|test[_-]?password|invalid'
generic_matches="$(git grep -nEI -e "$generic_regex" -- . 2>/dev/null | grep -vEi -e "$allowlist" || true)"
if [[ -n "$generic_matches" ]]; then
  while IFS= read -r match; do
    [[ -z "$match" ]] && continue
    path="${match%%:*}"
    lineno="${match#*:}"
    lineno="${lineno%%:*}"
    fail "$path:$lineno" "hard-coded credential-looking assignment"
  done <<<"$generic_matches"
fi

if ((failures > 0)); then
  printf '\nsecret-scan: %s finding(s). Remove the value, rotate the credential if it was real, and use a template or CI secret instead.\n' "$failures" >&2
  exit 1
fi

echo "secret-scan: no committed credentials detected"
