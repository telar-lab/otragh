# Deployment documentation

## Current Production runbook

For the actual cPanel Production layout, verified pre-release database baseline, backup details, current release SHA, deployment incident, and next diagnostic action, use:

- [Production release history and cPanel runbook (2026-12-08)](./PRODUCTION_RELEASE_HISTORY_2026-12-08_FA.md)

## Existing design / setup documents

- [CPANEL_BACKEND.md](./CPANEL_BACKEND.md) — original backend CI/CD and first-time cPanel setup design.
- [CPANEL_FRONTEND.md](./CPANEL_FRONTEND.md) — frontend deployment design.

**Precedence:** The 2026-12-08 Production release history is the current operational record for the live account paths and the Zibal production gateway. Some original setup sections in `CPANEL_BACKEND.md` predate the current deployment architecture and still contain old paths/provider assumptions. Do not use those old Production values without reconciling them with the current runbook and `ops/cpanel/production-deploy.env.example`.

Never commit actual environment files, credentials, API keys, tokens, or database passwords.
