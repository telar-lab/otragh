#!/usr/bin/env bash

# Fail CI on real production high/critical advisories. If npm's audit
# registry is unreachable (legacy /audits/quick brownout), warn and pass
# instead of treating a 400 as a vulnerability.

set -Eeuo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$project_root"

json_file="$(mktemp "${TMPDIR:-/tmp}/otragh-npm-audit.XXXXXX")"
err_file="$(mktemp "${TMPDIR:-/tmp}/otragh-npm-audit.XXXXXX")"
trap 'rm -f -- "$json_file" "$err_file"' EXIT

set +e
npm audit --omit=dev --audit-level=high --json >"$json_file" 2>"$err_file"
set -e

if [[ ! -s "$json_file" ]]; then
  echo "npm audit produced no JSON; failing closed." >&2
  cat "$err_file" >&2 || true
  exit 1
fi

node --input-type=module - "$json_file" "$err_file" <<'NODE'
import fs from 'node:fs';

const jsonFile = process.argv[2];
const errFile = process.argv[3];

let report;
try {
  const raw = fs.readFileSync(jsonFile, 'utf8').trim();
  report = JSON.parse(raw);
} catch {
  console.error('npm audit JSON was unreadable; failing closed.');
  process.exit(1);
}

const meta = report?.metadata?.vulnerabilities;
const isAudit =
  meta !== null &&
  typeof meta === 'object' &&
  ['high', 'critical', 'total'].some((key) => key in meta);

const blob = JSON.stringify(report);
const isEndpointError =
  !isAudit &&
  (report.statusCode != null ||
    typeof report.error === 'string' ||
    (report.error !== null && typeof report.error === 'object') ||
    /invalid package tree|audit endpoint returned an error|this endpoint is being retired/i.test(blob));

if (isEndpointError) {
  const detail = report.message ?? report.error ?? 'unavailable';
  console.warn(
    `npm audit registry error (${report.statusCode ?? 'unknown'}): ${detail}`,
  );
  console.warn('Production high/critical findings were NOT audited this run.');
  const stderr = fs.readFileSync(errFile, 'utf8').trim();
  if (stderr !== '') {
    console.warn(stderr);
  }
  process.exit(0);
}

if (!isAudit) {
  console.error('npm audit returned an unrecognised payload; failing closed.');
  process.exit(1);
}

const high = Number(meta.high ?? 0);
const critical = Number(meta.critical ?? 0);
console.log(`npm audit production: high=${high} critical=${critical}`);
process.exit(high > 0 || critical > 0 ? 1 : 0);
NODE
