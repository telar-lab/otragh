#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RELEASE_WORKFLOW="$ROOT/.github/workflows/backend-cpanel.yml"
QUALITY_WORKFLOW="$ROOT/.github/workflows/backend-quality.yml"

# Full Quality remains Active-Active, but the secret-bearing Staging publisher
# must stay pinned to the MSI runner while Issue #286 remains open.
grep -Fq 'runs-on: [self-hosted, Linux, X64, otragh, telar-msi]' "$RELEASE_WORKFLOW"
grep -Fq 'test "$RUNNER_NAME" = "msi-wsl-otragh"' "$RELEASE_WORKFLOW"
grep -Fq 'test "$(id -un)" = "telar-runner"' "$RELEASE_WORKFLOW"
grep -Fq "if: github.ref == 'refs/heads/develop'" "$RELEASE_WORKFLOW"
grep -Fq 'workflow_dispatch:' "$RELEASE_WORKFLOW"
grep -Fq 'runs-on: [self-hosted, Linux, X64, otragh]' "$QUALITY_WORKFLOW"

if grep -Fq 'runs-on: [self-hosted, Linux, X64, otragh]' "$RELEASE_WORKFLOW"; then
  echo "Staging publisher must not use the shared Mac/MSI runner label." >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/bin"

cat > "$TMP/bin/gh" <<'MOCK_GH'
#!/usr/bin/env bash
set -euo pipefail
[[ "${1:-}" == "api" ]] || exit 90
shift
[[ "${1:-}" == "--method" && "${2:-}" == "GET" ]] || exit 91
shift 2
[[ "${1:-}" == "repos/telar-lab/otragh/actions/workflows/backend-quality.yml/runs" ]] || exit 92
shift
declare -A params=()
while (($#)); do
  [[ "${1:-}" == "-f" && -n "${2:-}" ]] || exit 93
  key="${2%%=*}"
  value="${2#*=}"
  params["$key"]="$value"
  shift 2
done
[[ "${params[head_sha]:-}" == "$GITHUB_SHA" ]] || exit 94
[[ "${params[event]:-}" == "push" ]] || exit 95
[[ "${params[status]:-}" == "completed" ]] || exit 96
[[ "${params[per_page]:-}" == "100" ]] || exit 97
cat "$QUALITY_RUNS_FIXTURE"
MOCK_GH
chmod +x "$TMP/bin/gh"

write_fixture() {
  local sha="$1" branch="$2" event="$3" status="$4" conclusion="$5"
  cat > "$TMP/runs.json" <<JSON
{"workflow_runs":[{"head_sha":"$sha","head_branch":"$branch","event":"$event","status":"$status","conclusion":"$conclusion"}]}
JSON
}

run_gate() {
  PATH="$TMP/bin:$PATH" \
    GH_TOKEN=test-token \
    GITHUB_REPOSITORY=telar-lab/otragh \
    GITHUB_SHA=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa \
    QUALITY_RUNS_FIXTURE="$TMP/runs.json" \
    bash "$ROOT/ops/ci/require-exact-quality-run.sh"
}

expect_pass() {
  if ! run_gate >/dev/null; then
    echo "Expected exact-SHA quality gate to PASS." >&2
    exit 1
  fi
}

expect_fail() {
  if run_gate >/dev/null 2>&1; then
    echo "Expected exact-SHA quality gate to FAIL closed." >&2
    exit 1
  fi
}

SHA=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
write_fixture "$SHA" develop push completed success
expect_pass

write_fixture bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb develop push completed success
expect_fail

write_fixture "$SHA" feature/example push completed success
expect_fail

write_fixture "$SHA" develop pull_request completed success
expect_fail

write_fixture "$SHA" develop push in_progress success
expect_fail

write_fixture "$SHA" develop push completed failure
expect_fail

cat > "$TMP/runs.json" <<'JSON'
{"workflow_runs":[]}
JSON
expect_fail

echo "PASS: exact-SHA release gate accepts only a completed successful develop push and fails closed for all negative fixtures."
