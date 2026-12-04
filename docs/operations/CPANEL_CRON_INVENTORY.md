# cPanel Cron Inventory — Otragh Staging and Production

**Source:** Owner-supplied current cPanel Cron Jobs listing, captured 2026-12-04.  
**Purpose:** Canonical, reusable reference for all Otragh assistants and operators. Read this file before asking the owner to repeat Cron commands.

This is a private infrastructure inventory. Do not copy it outside authorized Otragh project systems. It contains paths and operational commands but no credentials or secret values.

## Staging

Repository: `/home/ybvjnaiu/repositories/otragh-backend`

### 1. Backend poll/deploy and release pruning

**Schedule:** `* * * * *` — every minute.

```bash
/bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-backend-deploy.log 2>&1; /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/prune-backend-releases.sh >> /home/ybvjnaiu/logs/otragh-backend-prune.log 2>&1
```

This is the only identified Staging poll/deploy Cron. Release pruning runs after the poll/deploy script in the same Cron command.

### 2. Scheduler

**Schedule:** `* * * * *` — every minute.

```bash
flock -n /home/ybvjnaiu/tmp/otragh-backend-scheduler.lock /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/run-scheduler.sh >> /home/ybvjnaiu/logs/otragh-backend-scheduler.log 2>&1
```

### 3. Queue worker

**Schedule:** `* * * * *` — every minute.

```bash
flock -n /home/ybvjnaiu/tmp/otragh-backend-queue.lock /bin/bash /home/ybvjnaiu/repositories/otragh-backend/ops/cpanel/run-queue-worker.sh >> /home/ybvjnaiu/logs/otragh-backend-queue.log 2>&1
```

## Production

Repository: `/home/ybvjnaiu/repositories/otragh-production`

### 4. Backend poll/deploy

**Schedule:** `* * * * *` — every minute.

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/poll-and-deploy-backend.sh >> /home/ybvjnaiu/logs/otragh-production-deploy.log 2>&1
```

### 5. Scheduler

**Schedule:** `1 * * * *` — minute 1 of every hour.

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env flock -n /home/ybvjnaiu/tmp/otragh-production-scheduler.lock /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/run-scheduler.sh >> /home/ybvjnaiu/logs/otragh-production-scheduler.log 2>&1
```

### 6. Queue worker

**Schedule:** `1 * * * *` — minute 1 of every hour.

```bash
OTRAGH_BACKEND_CONFIG=/home/ybvjnaiu/.config/otragh/production-deploy.env flock -n /home/ybvjnaiu/tmp/otragh-production-queue.lock /bin/bash /home/ybvjnaiu/repositories/otragh-production/ops/cpanel/run-queue-worker.sh >> /home/ybvjnaiu/logs/otragh-production-queue.log 2>&1
```

## Operational rules

1. **Staging deploy control:** only Cron row 1 above is the Staging backend poll/deploy job. It is separate from Scheduler and Queue.
2. **Do not stop or edit** Staging Scheduler or Queue when controlling the Staging deploy poller.
3. **Production is out of scope** for Staging work. Never change the Production poller, Scheduler, or Queue as part of a Staging release.
4. If a Staging release requires pausing the poller, record its original schedule, control only the identified Staging poller, and restore exactly the original schedule after the exact-package preflight approval.
5. No Cron setting was changed when this inventory was recorded.
6. These five-field expressions are transcribed from the owner-provided cPanel listing. If the live cPanel values later differ, the live listing is authoritative and this document must be updated.
7. Do not request the owner to repeat these commands in future chats unless a configuration change is suspected or a newer cPanel listing is required.
8. Do not record credentials, tokens, environment-file contents, or other secrets in this document.

## Assistant handoff requirement

Every Otragh assistant or developer agent must:
- Read this inventory and `docs/AI_CONTEXT.md` before proposing deployment or Cron actions.
- Treat the GitHub repository as the versioned technical source and the Otragh Notion Execution Control & Continuity Log as the shared operational continuity record.
- Respect the private repository/workspace permissions. Access is available only to assistants and people whose connected accounts have authorized access.
