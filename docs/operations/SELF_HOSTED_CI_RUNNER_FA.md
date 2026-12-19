# Private GitHub Actions Runner — Operations Record

**Status:** Operational pilot; three smoke runs passed, a 10-minute idle observation passed, and native MySQL 8.4.13 connectivity/DDL permissions were verified. Full Quality Workflow integration and long-term UTM/QEMU stability are **not yet verified**.
**Last verified:** 2026-12-19 UTC
**Repository scope:** `telar-lab/otragh` only
**Runner version:** 2.339.1

## 1. Purpose and operating boundary

A private self-hosted GitHub Actions runner is installed on a dedicated Ubuntu VM managed through UTM/QEMU on the Mac host. It is registered at repository scope for Otragh only. It is not a company-wide shared runner.

The runner is a limited CI pilot. Do not treat it as a production release runner or route untrusted pull-request code, deployment jobs, secret-bearing jobs, or production operations to it. GitHub-hosted CI remains the default for untrusted PR validation until a separately reviewed safe execution design is implemented.

## 2. Verified VM, runner and service configuration

| Item | Verified value |
| --- | --- |
| VM hostname | `telar-private-ci` |
| Virtualization | QEMU managed with UTM |
| OS | Ubuntu 26.04.1 LTS, x86_64 |
| Kernel observed | `7.0.0-48-generic` |
| Active clocksource | `acpi_pm` |
| vCPU | 8 |
| Memory | approximately 3.3 GiB |
| Virtual disk | 40 GB |
| Root logical volume | 36.95 GiB after successful online expansion |
| Root filesystem at latest capacity check | 37 GB total; approximately 27–28 GB available |
| Runner account | `github-runner` (non-sudo; not in `lxd` or `docker`) |
| Install directory | `/opt/actions-runner/otragh` |
| Work directory | `/opt/actions-runner/otragh/_work` |
| systemd unit | `actions.runner.telar-lab-otragh.telar-private-ci-otragh.service` |
| Runner name | `telar-private-ci-otragh` |
| Labels | `self-hosted`, `Linux`, `X64`, `otragh` |
| Service state at last sampled observation | `active` |

The runner process runs as the dedicated `github-runner` account. Never grant this account sudo privileges. Do not add it to the Docker group: Docker daemon access is effectively root-equivalent.

## 3. Smoke and idle stability evidence

### Successful smoke workflows

Three independent smoke validations have succeeded:

1. Run [50325234143](https://github.com/telar-lab/otragh/actions/runs/50325234143), attempt 2, following recovery from the initial stuck Worker incident.
2. Run [50338471495](https://github.com/telar-lab/otragh/actions/runs/50338471495), on `main`.
3. Run [50509824280](https://github.com/telar-lab/otragh/actions/runs/50509824280), on `main`, commit `d72d297c8d6394935ebcd5e7eb11082c3189ea3a`.

For run #50509824280, the job completed successfully on runner `telar-private-ci-otragh`, version `2.339.1`, host `telar-private-ci`, as user `github-runner`. Checkout of the exact `main` commit succeeded, the smoke assertions passed, and post-job cleanup including orphan-process cleanup completed. The workflow grants only `contents: read` and `metadata: read`; it does not deploy, migrate, contact production, or use application secrets.

### Ten-minute idle observation — 2026-12-19

Twenty samples were collected approximately 30 seconds apart from `2026-12-19T16:00:42+00:00` through `2026-12-19T16:10:30+00:00`.

- Kernel remained `7.0.0-48-generic`; active clocksource remained `acpi_pm`.
- Runner systemd service was `active` in all 20 samples.
- `Runner.Listener` remained in sleeping state; no `Runner.Worker` was present while idle.
- Uptime advanced from approximately 9743.60 to 10329.81 seconds; epoch time advanced consistently over the observation interval.
- Available memory was approximately 2.3 GiB; swap use remained zero.
- Root disk remained approximately 24% used, with roughly 27 GB free.

**Result:** PASS for this bounded 10-minute idle/resource/time-progression observation only. This does not prove long-term QEMU stability or identify the root cause of the earlier kernel-level hang.

### Historical incident and unresolved reliability work

The first runner attempt previously left `Runner.Worker` in uninterruptible `D` state around `synchronize_rcu_normal` / `membarrier`; the service remained in `deactivating` until a controlled VM reboot. Kernel logs also recorded TSC calibration failures and TSC marked unstable. The active clocksource was `acpi_pm`.

The successful smoke runs and short idle observation reduce immediate concern but do not conclusively resolve this incident.

Still outstanding under [Issue #286](https://github.com/telar-lab/otragh/issues/286):
- Inspect the UTM host-side VM configuration, virtual CPU model and clock/timer settings; guest-only evidence is not a substitute for inspecting UTM configuration.
- Review available Ubuntu kernel updates/meta-packages and determine a supported stable kernel path. Do not install or switch kernels without reviewing package origin, compatibility and reboot/recovery plan.
- Capture service/Listener state and journal after the latest smoke run.
- Perform any additional controlled smoke only after the remaining reliability review.
- Update this record with exact evidence before closing Issue #286.

## 4. Docker and image-registry limitation

Docker Engine was installed from the official Ubuntu archive, not from an unverified third-party repository:

- Docker Engine `29.1.3-0ubuntu4.1`
- containerd `2.2.2-0ubuntu1.2`
- runc `1.4.0-0ubuntu1`
- Docker Compose v2 `2.40.3+ds-0ubuntu1`

The Docker daemon is active and `docker info` succeeds. However, image pulls from Docker Hub fail with HTTP 403 at both `registry-1.docker.io` and `auth.docker.io`. The same IPv4 403 behavior was independently observed from the macOS host and the Ubuntu VM; GitHub access returned HTTP 200. This rules out a VM-only Docker daemon configuration problem but does not conclusively identify the upstream cause.

The Docker CE repository could not be securely bootstrapped because its key endpoint returned HTTP 403. Its apt source was disabled; package signature checks were not bypassed. Do not use `trusted=yes`, disable signature verification, or install an unverified signing key to work around this.

**Operational consequence:** Do not rely on Docker Hub images or GitHub Actions service containers on this VM until registry access is resolved or a separately reviewed trusted image-distribution path is established. Docker is not currently a prerequisite for the native MySQL setup documented separately.

## 5. Security controls

1. Keep the runner registered only to `telar-lab/otragh`.
2. Never execute fork PRs, untrusted contributor code, or unreviewed external PR content on this runner.
3. Keep workflow permissions minimal and set bounded `timeout-minutes`.
4. Do not expose production, staging, deployment, payment, SMS, or production database secrets to smoke workflows.
5. Do not add the runner account to `docker`; do not grant it sudo.
6. Keep `_work` disposable; do not store persistent application data or backups there.
7. Do not store long-lived credentials in the repository or runner workspace.
8. Do not route deployment, production migration, or transactional workflows to this pilot.
9. Any future self-hosted quality workflow must use trusted code only, explicit trigger/approval controls, least privilege, bounded concurrency, and database isolation/serialization. A simple `runs-on` change on a `pull_request` workflow is prohibited.
10. Preserve all existing lint, test, build, static-analysis, secret-scan, dependency-audit, SQLite migration, and MySQL/InnoDB gates. No gate may be skipped or weakened to make CI green.

## 6. Recovery procedure

- Inspect the VM through the UTM console if SSH is unavailable.
- Check service and process state before restarting:
  `systemctl status actions.runner.telar-lab-otragh.telar-private-ci-otragh.service`
- If a Worker is stuck in uninterruptible `D` state, collect kernel stack, journal and runner logs before recovery.
- Do not repeatedly signal an uninterruptible Worker.
- If a controlled VM reboot is necessary, preserve logs first and ensure UTM console access is available.
- After recovery, verify the service is `active`, the runner reconnects to GitHub, and a smoke workflow succeeds before relying on it again.

## 7. Related records

- [Issue #286 — UTM/QEMU clocksource and runner stability](https://github.com/telar-lab/otragh/issues/286)
- [Private CI MySQL environment and validation](./PRIVATE_CI_MYSQL_SETUP_FA.md)
- [Smoke workflow](../../.github/workflows/self-hosted-runner-smoke.yml)

## 8. Change history

| Date | Change |
| --- | --- |
| 2026-12-18 | Installed runner 2.339.1, registered at Otragh repository scope, configured as a systemd service, and recorded initial QEMU/clocksource reliability risk. |
| 2026-12-19 | Expanded root LV online to 36.95 GiB; installed Docker from Ubuntu archive; documented Docker Hub 403 observed on both macOS and VM; installed native MySQL 8.4.13 and verified restricted CI connectivity/DDL privileges. |
| 2026-12-19 | Recorded 20-sample/10-minute idle observation and successful smoke run #50509824280 on `main`. Issue #286 remains open pending host-side UTM/QEMU and kernel-path review, post-job state verification and final runbook evidence. |
