#!/usr/bin/env bash
set -Eeuo pipefail

workflow_dir=".github/workflows"
shopt -s nullglob
workflows=("$workflow_dir"/*.yml "$workflow_dir"/*.yaml)

if (("${#workflows[@]}" == 0)); then
  echo "No GitHub Actions workflow files were found." >&2
  exit 1
fi

for workflow in "${workflows[@]}"; do
  if ! grep -Eq '^[[:space:]]*runs-on:' "$workflow"; then
    echo "Workflow has no explicit runner selection: $workflow" >&2
    exit 1
  fi

  while IFS= read -r entry; do
    value="${entry#*runs-on:}"
    value="$(printf '%s' "$value" | tr -d '[:space:]')"
    if [[ ! "$value" =~ ^(ubuntu|windows|macos)-(latest|[0-9]{2}\.[0-9]{2})$ ]]; then
      echo "Non-standard or self-hosted runner is prohibited: $workflow: $entry" >&2
      exit 1
    fi
  done < <(grep -nE '^[[:space:]]*runs-on:' "$workflow")
done

echo "GitHub-hosted runner policy passed for ${#workflows[@]} workflow files."
