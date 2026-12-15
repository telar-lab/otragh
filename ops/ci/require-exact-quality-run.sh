#!/usr/bin/env bash
set -euo pipefail

: "${GH_TOKEN:?GH_TOKEN is required to read GitHub Actions workflow runs}"
: "${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"
: "${GITHUB_SHA:?GITHUB_SHA is required}"

quality_runs="$(gh api --method GET \
  "repos/${GITHUB_REPOSITORY}/actions/workflows/backend-quality.yml/runs" \
  -f "head_sha=${GITHUB_SHA}" \
  -f "event=push" \
  -f "status=completed" \
  -f "per_page=100")"

if ! jq -e --arg sha "${GITHUB_SHA}" '
  any(.workflow_runs[]?;
    .head_sha == $sha and
    .head_branch == "develop" and
    .event == "push" and
    .status == "completed" and
    .conclusion == "success"
  )
' <<< "$quality_runs" >/dev/null; then
  echo "::error::No successful full backend-quality run exists for exact develop SHA ${GITHUB_SHA}. Staging package/publish is blocked." >&2
  exit 1
fi

echo "Full quality gates passed for exact develop SHA ${GITHUB_SHA}."
