#!/usr/bin/env bash

set -Eeuo pipefail

packaged_htaccess="${1:?Usage: test-release-cache-policy.sh <packaged-htaccess> <source-htaccess>}"
source_htaccess="${2:?Usage: test-release-cache-policy.sh <packaged-htaccess> <source-htaccess>}"

[[ -s "$packaged_htaccess" ]] || {
  echo "Packaged Laravel public/.htaccess is missing." >&2
  exit 1
}
[[ -s "$source_htaccess" ]] || {
  echo "Source Laravel public/.htaccess is missing." >&2
  exit 1
}

cmp -s "$source_htaccess" "$packaged_htaccess" || {
  echo "Release package did not preserve the Laravel public/.htaccess file." >&2
  exit 1
}

grep -Fq 'Header always set Cache-Control "no-store, no-cache, must-revalidate"' "$packaged_htaccess" || {
  echo "SPA entry document and release manifest must not be cached." >&2
  exit 1
}
grep -Fq '<FilesMatch "(?:^|[-.])[A-Za-z0-9_-]{8,}\\.(?:css|js|png|jpe?g|gif|svg|webp|woff2?)$">' "$packaged_htaccess" || {
  echo "Only fingerprinted static assets should receive immutable caching." >&2
  exit 1
}
grep -Fq 'Header always set Cache-Control "public, max-age=31536000, immutable"' "$packaged_htaccess" || {
  echo "Fingerprint assets must receive long-lived immutable caching." >&2
  exit 1
}

# Preserve the cPanel PHP handler and Laravel's same-origin/API rewrite behavior.
grep -Fq 'AddHandler application/x-httpd-ea-php84 .php .php8 .phtml' "$packaged_htaccess" || {
  echo "The cPanel PHP handler was lost from the packaged .htaccess." >&2
  exit 1
}
grep -Fq 'RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]' "$packaged_htaccess" || {
  echo "Authorization header forwarding was lost." >&2
  exit 1
}
grep -Fq 'RewriteRule .* - [E=HTTP_X_XSRF_TOKEN:%{HTTP:X-XSRF-Token}]' "$packaged_htaccess" || {
  echo "XSRF header forwarding was lost." >&2
  exit 1
}
grep -Fq 'RewriteRule ^ index.php [L]' "$packaged_htaccess" || {
  echo "Laravel front-controller routing was lost." >&2
  exit 1
}

echo "Packaged SPA cache policy and Laravel routing checks passed"
