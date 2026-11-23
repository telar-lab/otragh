#!/usr/bin/env bash
# Tests for ops/ci/secret-scan.sh. Fixture values are assembled at runtime so
# this test file never contains a contiguous credential pattern itself.

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
scanner="$project_root/ops/ci/secret-scan.sh"

tmp_root="$(mktemp -d "${TMPDIR:-/tmp}/otragh-secret-scan-test.XXXXXX")"
cleanup() {
  rm -rf -- "$tmp_root"
}
trap cleanup EXIT

fail() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

new_repo() {
  local dir="$1"
  mkdir -p "$dir"
  git -C "$dir" init -q
  git -C "$dir" config user.email "ci-test@otragh.invalid"
  git -C "$dir" config user.name "Otragh CI Test"
}

commit_all() {
  local dir="$1"
  git -C "$dir" add -A
  git -C "$dir" commit -qm "fixture"
}

expect_pass() {
  local label="$1" dir="$2"
  if ! bash "$scanner" "$dir" >/dev/null 2>"$tmp_root/stderr"; then
    cat "$tmp_root/stderr" >&2
    fail "expected pass but scan failed: $label"
  fi
}

expect_fail() {
  local label="$1" dir="$2" expected="$3"
  if bash "$scanner" "$dir" >/dev/null 2>"$tmp_root/stderr"; then
    fail "expected failure but scan passed: $label"
  fi
  grep -Fq "$expected" "$tmp_root/stderr" || {
    cat "$tmp_root/stderr" >&2
    fail "failure reason missing for $label (wanted: $expected)"
  }
}

# --- clean repository with placeholders only -------------------------------
clean_repo="$tmp_root/clean"
new_repo "$clean_repo"
cat >"$clean_repo/.env.example" <<'EOF'
DB_PASSWORD=changeme
APP_KEY=
API_KEY=${API_KEY}
SMSIR_API_KEY="your-api-key-here"
EOF
cat >"$clean_repo/app.php" <<'EOF'
<?php
$password = $request->input('password');
$config = ['api_key' => 'not-a-real-key', 'secret' => 'test secret value'];
EOF
commit_all "$clean_repo"
expect_pass "clean repository" "$clean_repo"

# --- AWS access key --------------------------------------------------------
aws_repo="$tmp_root/aws"
new_repo "$aws_repo"
aws_prefix='AKIA'
aws_body='IOSFODNN7EXAMPLE'
printf 'aws_key = "%s%s"\n' "$aws_prefix" "$aws_body" >"$aws_repo/config.txt"
commit_all "$aws_repo"
expect_fail "AWS access key" "$aws_repo" "AWS access key id"

# --- GitHub token ----------------------------------------------------------
gh_repo="$tmp_root/github"
new_repo "$gh_repo"
gh_prefix='ghp'
gh_body='A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'
printf 'token: "%s_%s"\n' "$gh_prefix" "$gh_body" >"$gh_repo/creds.yml"
commit_all "$gh_repo"
expect_fail "GitHub token" "$gh_repo" "GitHub token"

# --- private key block -----------------------------------------------------
key_repo="$tmp_root/private-key"
new_repo "$key_repo"
printf -- '-----BEGIN %s PRIVATE KEY-----\n' 'RSA' >"$key_repo/id_rsa"
commit_all "$key_repo"
expect_fail "private key block" "$key_repo" "private key block"

# --- generic hard-coded credential -----------------------------------------
generic_repo="$tmp_root/generic"
new_repo "$generic_repo"
printf "api_key = '%s'\n" 'a9f8e7d6c5b4a3f2e1d0' >"$generic_repo/settings.py"
commit_all "$generic_repo"
expect_fail "hard-coded credential" "$generic_repo" "hard-coded credential"

# --- tracked real environment file ----------------------------------------
env_repo="$tmp_root/env"
new_repo "$env_repo"
printf 'DB_PASSWORD=%s\n' 'runtime-value-not-a-placeholder' >"$env_repo/.env"
commit_all "$env_repo"
expect_fail "tracked .env" "$env_repo" "tracked environment file"

# --- untracked real environment file must not matter ----------------------
untracked_repo="$tmp_root/untracked"
new_repo "$untracked_repo"
printf '.env\n' >"$untracked_repo/.gitignore"
printf 'placeholder\n' >"$untracked_repo/README.md"
printf 'DB_PASSWORD=%s\n' 'runtime-value-not-a-placeholder' >"$untracked_repo/.env"
commit_all "$untracked_repo"
expect_pass "untracked .env" "$untracked_repo"

echo "secret-scan tests passed"
