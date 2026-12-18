# Private GitHub Actions Runner — Operations Record

**Status:** Implemented; two smoke validations passed; short idle/clock checks were normal; long-term UTM/QEMU stability remains under observation.  
**Last verified:** 2026-12-18 UTC  
**Repository scope:** `telar-lab/otragh` only  
**Runner version:** 2.339.1

## 1. Purpose and boundary

A private self-hosted GitHub Actions runner is installed on the dedicated Ubuntu VM managed through UTM on the Mac host. It is currently registered at repository scope for Otragh only. It is not a company-wide shared runner and must not be attached to other repositories without a separate security review and approval.

The runner is intended for trusted, narrowly scoped CI tasks. GitHub-hosted runners remain the default for workflows that do not explicitly require this host.

## 2. Verified host and service configuration

| Item | Verified value |
| --- | --- |
| VM hostname | `telar-private-ci` |
| Virtualization | QEMU, managed with UTM |
| OS | Ubuntu 26.04.1 LTS, x86_64 |
| Kernel observed | `7.0.0-48-generic` |
| vCPU | 8 |
| Memory | approximately 3.3 GiB |
| Virtual disk | 40 GB |
| Root logical volume | 19 GB |
| Root free space at last check | approximately 9.9 GB |
| Runner account | `github-runner` (non-sudo; not in `lxd`) |
| Install directory | `/opt/actions-runner/otragh` |
| Work directory | `/opt/actions-runner/otragh/_work` |
| systemd unit | `actions.runner.telar-lab-otragh.telar-private-ci-otragh.service` |
| Service state at last check | `active`, `enabled` |
| Runner name | `telar-private-ci-otragh` |
| Labels | `self-hosted`, `Linux`, `X64`, `otragh` |

The runner process runs as the dedicated `github-runner` account. Do not run the runner as `ciadmin` or grant the runner account sudo privileges.

## 3. Validation evidence

- Smoke workflow: `.github/workflows/self-hosted-runner-smoke.yml`.
- PR #284 was reviewed and squash-merged to `main`.
- Merge commit: `9799c1a51687315256864c95930428849497e8b4`.
- GitHub Actions run: [50325234143](https://github.com/telar-lab/otragh/actions/runs/50325234143).
- Attempt 2 completed with conclusion `success`; all job steps passed, including checkout and runner identity assertion.
- The smoke workflow has read-only `contents: read` permission, a five-minute job timeout, and does not access secrets, deploy, migrate data, or contact production services.
- The VM was rebooted after a stuck first attempt. Following reboot, smoke run #50325234143 attempt 2 succeeded and the service returned to `active`.
- A second independent run on `main`, [#50338471495](https://github.com/telar-lab/otragh/actions/runs/50338471495), completed with conclusion `success` on runner ID `21` (`telar-private-ci-otragh`). Setup, checkout, runner identity/host verification and job completion all passed.

The first attempt was cancelled while the Worker process became stuck in kernel `synchronize_rcu_normal` / `membarrier`. The process was in uninterruptible `D` state and the service remained in `deactivating` until the VM reboot. Do not describe that attempt as a successful test.

## 4. Security and usage controls

1. Keep this runner registered only to `telar-lab/otragh`.
2. Only run workflows from trusted repository-controlled branches and trusted maintainers. Do not execute code from public forks, untrusted contributors, or unreviewed external pull-request content on this runner.
3. Do not expose production, staging, deployment, payment, SMS, database, or other sensitive secrets to the smoke workflow.
4. Keep workflow permissions minimal; default to `contents: read` unless a reviewed workflow has a documented need.
5. Every job must set a bounded `timeout-minutes`.
6. Use concurrency controls to avoid overlapping jobs on this small VM.
7. Do not add additional runner labels, repositories, services, or workflows without a security and capacity review.
8. Do not use the runner as a general-purpose shell host or store long-lived credentials in its workspace.
9. Keep `_work` disposable; do not put persistent application data or backups there.
10. Preserve GitHub-hosted runners for untrusted PR validation and workflows that do not need this private machine.

## 5. Outstanding reliability risk

The kernel logs recorded:
- TSC calibration failures (`Fast TSC calibration failed`, PIT and HPET/PMTIMER calibration failed);
- TSC marked unstable;
- active clocksource `acpi_pm`.

The initial Worker hang was observed in RCU synchronization, but the root cause has not been conclusively identified. The successful post-reboot smoke test proves basic runner operation, not sustained VM clock or kernel stability.

**Required follow-up before expanding runner use:**
- Observe idle CPU and memory over a longer period.
- Confirm monotonic uptime and wall-clock progression over repeated intervals without interrupting the test.
- Review UTM/QEMU virtual CPU and clock configuration and the Ubuntu kernel update path.
- A second controlled smoke test has now passed: run #50338471495 on `main`.
- A short idle check showed approximately 99% CPU idle, about 2.8 GiB available RAM, no swap use, and Runner.Listener sleeping rather than busy-looping.
- Three uninterrupted samples showed wall-clock and monotonic uptime advancing normally at roughly five-second intervals.
- Still required: a longer observation window, review of UTM/QEMU CPU/clock configuration and supported Ubuntu kernel path, and confirmation that no recurrence occurs.
- Record any recurrence as an incident with kernel and runner logs.

These new observations reduce immediate concern but do not close the reliability issue. Continue treating this runner as a limited Otragh CI pilot until Issue #286 is closed with evidence. Do not route production deployment or critical release gates to it.

## 6. Recovery

- Inspect the VM through UTM console if SSH is unavailable.
- Check service and process state before restarting:
  `systemctl status actions.runner.telar-lab-otragh.telar-private-ci-otragh.service`
- If the service is stuck in `deactivating` and a Worker remains in `D` state, collect kernel stack and journal evidence before taking action.
- Do not repeatedly send signals to an uninterruptible Worker. If a controlled VM reboot becomes necessary, preserve logs first and ensure UTM console access is available.
- After recovery, verify the service is `active`, the runner reconnects to GitHub, and a smoke workflow succeeds before relying on it again.

## 7. Change history

| Date | Change |
| --- | --- |
| 2026-12-18 | Installed runner 2.339.1, registered at Otragh repository scope, configured as a systemd service, validated by successful smoke run #50325234143 attempt 2, and documented the initial QEMU/clocksource reliability risk. |
| 2026-12-18 | Second smoke run #50338471495 on `main` passed on runner ID 21; short idle CPU/memory/swap and uninterrupted wall-clock/monotonic samples behaved normally. Long-term UTM/QEMU stability remains open under Issue #286. |
