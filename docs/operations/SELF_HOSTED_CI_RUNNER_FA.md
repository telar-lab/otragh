# Private GitHub Actions Runner — Operations Record

**Status:** Operational pilot; three smoke runs and a 10-minute idle observation passed. MySQL 8.4.13 CLI, PHP PDO, and actual Laravel bootstrap/database connection via `auth_socket` are verified for `github-runner`. The MySQL integration gates and private Quality Workflow remain **NOT RUN**. Long-term UTM/QEMU stability remains unresolved; Issue #286 still blocks activation.
**Last verified:** 2026-12-20 UTC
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

## 7. Follow-up guest diagnostics — 2026-12-19 after Smoke #3

A non-invasive guest-side inspection was captured after the third smoke workflow. No package installation, service restart, kernel change, or configuration mutation was performed during this inspection.

### Virtual hardware exposed to the guest

- Hypervisor: QEMU; machine type reports `Standard PC _Q35 + ICH9, 2009_`, QEMU versioned machine `pc-q35-10.0`.
- Guest CPU model: `Intel Core Processor (Haswell)`, GenuineIntel family 6/model 60/stepping 4.
- 8 online vCPUs presented as 4 cores × 2 threads, one socket.
- Guest reports x86_64, AVX2 and RDTSCP flags; TSC is exposed but kernel calibration fails.
- Current and only available clocksource reported by sysfs: `acpi_pm`.

This is guest-visible virtual hardware information. It does **not** reveal the host-side UTM CPU mode, QEMU command-line timer options, host clock source, or UTM synchronization settings. Those remain unverified.

### Kernel and package state

- Running kernel: `7.0.0-48-generic`; `linux-generic` and `linux-image-generic` installed version and repository candidate are both `7.0.0-48.48`.
- No newer kernel candidate was shown by the configured Ubuntu archive/security repositories during this inspection.
- No relevant QEMU package upgrade was shown.
- Several systemd packages are upgradable from `259.5-0ubuntu3.4` to `259.9-0ubuntu0.1`. No upgrade was performed. This is a separate maintenance update and is not evidence of a clocksource fix.
- Kernel boot log continues to report failed Fast TSC calibration, failed PIT and HPET/PMTIMER calibration, and TSC marked unstable before switching to `acpi_pm`.

### Runner state after Smoke #3

- Runner service reported `active (running)`, enabled, with service uptime approximately 3 hours at inspection.
- The journal recorded the Smoke #3 job starting at 16:15:38 UTC and completing successfully at 16:16:39 UTC.
- After job completion, only `Runner.Listener` remained, in sleeping state; no `Runner.Worker` remained.
- Listener sampled at approximately 0.8% CPU.
- Runner service memory was approximately 275 MiB current / 367 MiB peak.
- Host memory: 3.3 GiB total, approximately 2.3 GiB available; swap 3.8 GiB total and 0 used.
- Root filesystem: 37 GiB total, 8.0 GiB used, 27 GiB available (24%).

**Result:** PASS for post-smoke service recovery and idle Listener state at the time sampled. The guest-side inspection still cannot satisfy the UTM host-configuration acceptance criterion.

### Assessment and next action

The kernel candidate is current within the configured repositories, so there is no evidence-based reason to switch kernels now. Do not change kernel, clocksource boot parameters, CPU model, or QEMU machine type speculatively. The remaining meaningful evidence requires inspection of the UTM configuration on the Mac host; that UI/configuration is not exposed through the guest or the currently connected GitHub integration.

## 8. Related records

- [Issue #286 — UTM/QEMU clocksource and runner stability](https://github.com/telar-lab/otragh/issues/286)
- [Private CI MySQL environment and validation](./PRIVATE_CI_MYSQL_SETUP_FA.md)
- [Smoke workflow](../../.github/workflows/self-hosted-runner-smoke.yml)

## 9. Change history

| Date | Change |
| --- | --- |
| 2026-12-18 | Installed runner 2.339.1, registered at Otragh repository scope, configured as a systemd service, and recorded initial QEMU/clocksource reliability risk. |
| 2026-12-19 | Expanded root LV online to 36.95 GiB; installed Docker from Ubuntu archive; documented Docker Hub 403 observed on both macOS and VM; installed native MySQL 8.4.13 and verified restricted CI connectivity/DDL privileges. |
| 2026-12-19 | Recorded 20-sample/10-minute idle observation and successful smoke run #50509824280 on `main`. Issue #286 remains open pending host-side UTM/QEMU configuration review and reliability assessment. |


## 10. Intermediate update — 2026-12-20: MySQL socket-authentication progress (before Laravel verification)

The host-side setup has progressed beyond the 2026-12-19 baseline:

- MySQL 8.4.13 reports the `auth_socket` plugin as `ACTIVE`.
- Configured Unix socket: `/var/run/mysqld/mysqld.sock`.
- A dedicated MySQL account `'github-runner'@'localhost'` exists and authenticates through `auth_socket`.
- Its grants are scoped to `otragh_test.*`; no global database privileges were granted. The current schema-level grant is `ALL PRIVILEGES` and should be reviewed against the actual migration/test requirements before the full suite is enabled.
- MySQL CLI and PHP PDO connections both succeeded when executed as the actual OS identity `github-runner`. The read-only identity check returned `github-runner@localhost`, selected `otragh_test`, and MySQL `8.4.13`.
- At this intermediate checkpoint, Laravel bootstrap had not yet been verified; that check subsequently passed and is recorded in section 11 below. No migrations, PHPUnit tests, or schema mutations had been run.
- The previous `otragh_ci`@`127.0.0.1` password account and `/etc/otragh-ci/mysql.env` remain in place as a fallback. Do not remove either until Laravel and the authorized full test path are verified and Issue #292's removal conditions are met.
- At this intermediate checkpoint, Draft PR #290 still referenced the legacy password file/account. It was subsequently converted to socket authentication in commit `3da85846c6d5c4875d4d3948aaa12d83636d6d13`, as recorded in section 12. It remains unrun and unmerged.

**Activation hold remains:** Issue [#286](https://github.com/telar-lab/otragh/issues/286) is still open because host-side UTM/QEMU CPU and clock/timer configuration has not been reviewed. No private-runner Quality Workflow, migration, or MySQL integration suite may run until that review and explicit reliability sign-off are complete. The all-PR GitHub-hosted workflow remains unchanged.


## 11. Update — 2026-12-20: Laravel socket connection verified

A one-off Laravel application bootstrap was executed as the OS account `github-runner` with explicit environment overrides selecting MySQL over the Unix socket. The command used a non-existent `APP_CONFIG_CACHE` override path to avoid loading a cached config without modifying the repository or cache files. It executed only a read-only identity/version `SELECT`.

Observed output:

- Laravel default connection: `mysql`
- Laravel MySQL socket configured: `yes`
- `login_identity`: `github-runner@localhost`
- `authenticated_account`: `github-runner@localhost`
- `selected_database`: `otragh_test`
- `mysql_version`: `8.4.13-0ubuntu0.26.04.1`

**Result:** Laravel bootstrap and its runtime database connection through `auth_socket` are verified. This closes the application-connection proof for the replacement authentication path. It does **not** prove migrations, the three MySQL integration gates, full CI, or long-term VM reliability. No migration, PHPUnit test, DDL, or write query was run.

The legacy `otragh_ci` TCP account and `/etc/otragh-ci/mysql.env` remain intentionally present pending the separate workflow conversion, migration/test privilege review, and Issue #292 completion criteria. Do not remove them yet.

At the time of this intermediate note, Draft PR #290 still needed conversion. That conversion is now recorded in section 12. The PR remains inactive; Issue #286 remains an independent blocker pending host-side UTM/QEMU CPU and clock/timer review and reliability sign-off. The all-PR GitHub-hosted workflow remains unchanged.


## 12. Update — 2026-12-20: MySQL gate requirements reviewed and PR #290 converted

The three MySQL integration gate sources on `develop` were reviewed:

1. `backend/tests/Feature/Idempotency/MySqlIdempotencyKeyStorageTest.php` uses `DatabaseMigrations`, creates and drops a temporary test table, inserts/reads/deletes idempotency records, and starts two independent PHP workers for a concurrency barrier. The worker processes inherit the job's DB environment and must authenticate through the same Unix socket.
2. `backend/tests/Feature/Payments/MySqlPaymentReservationConcurrencyTest.php` uses `DatabaseMigrations`, runs a seeder/factories, creates order/payment-related rows, and starts two independent workers to validate payment reservation concurrency. The payment driver is explicitly set to `fake`; no live provider should be contacted.
3. Two filtered tests in `backend/tests/Feature/Auth/AdminLoginTest.php` verify database-backed session persistence and route session locks. `SESSION_DRIVER=database` uses the `sessions` table; the lock test explicitly sets `session.block_store=database`, so it exercises the database cache lock store even though the general `CACHE_STORE` is set to `array` for unrelated test behavior.

These tests are stateful and schema-mutating. `DatabaseMigrations` requires migration lifecycle DDL; the tests additionally perform inserts/updates/deletes and use the session/cache tables. The current `ALL PRIVILEGES` grant remains restricted to `otragh_test.*`, with no global grants. It is not a read-only grant. Do not run these tests against any business, staging, or production database. Keep the host-level `flock` serialization because all workflow runs share one disposable schema; the independent workers inside each test must still run concurrently.

### Draft PR #290 auth conversion

The private workflow's MySQL gate block has now been updated on its existing draft branch (`ci/private-runner-native-mysql-quality`) in commit `3da85846c6d5c4875d4d3948aaa12d83636d6d13`:

- Removed reads of `/etc/otragh-ci/mysql.env`, TCP password authentication, and `MYSQL_PWD`.
- Uses `DB_SOCKET=/var/run/mysqld/mysqld.sock`, `DB_USERNAME=github-runner`, and an explicitly empty `DB_PASSWORD`.
- Performs a socket-only identity/schema check before acquiring the shared schema lock and invoking the same three MySQL gates.
- Preserves the trusted `develop` push condition, runner identity checks, quality steps, test order, and schema lock.
- A standalone `bash -n` syntax check of the updated gate script passed. This is static syntax validation only; the workflow and all tests remain **NOT RUN**.

The PR remains Draft and must not be merged or executed while Issue #286 is open. The old account and password file remain as fallback until the revised workflow has passed its approved verification path and Issue #292 closure criteria are satisfied. No all-PR workflow was changed.


## 13. Host-side UTM/QEMU inspection — 2026-12-20

A read-only inspection was completed on the macOS host and the running guest. No VM configuration, kernel parameter, package, service, or runner state was changed.

### Host and effective QEMU command

- Host OS: macOS 11.7.11 (Build 20G1443).
- Host CPU: Intel Core i7-4770HQ (4 cores / 8 threads); VMX and AVX are exposed by the host CPU.
- UTM: 4.7.5.
- Active VM bundle: `Telar-Private_CI.utm`; a separate backup bundle dated 2026-12-17 exists. Their inspected plist values matched for the queried fields.
- Effective QEMU process: `qemu-x86_64-softmmu`, QEMU arguments include `-cpu Haswell`, `-smp cpus=8,sockets=1,cores=4,threads=2`, `-machine q35,vmport=off,i8042=off,hpet=off`, `-accel hvf`, and `-m 4096`. No additional QEMU arguments were configured. No explicit `-rtc` or `-icount` argument was observed; plist `RTCLocalTime=false`.
- The plist stores CPU as `default` and CPU count 0, while the actual launched command resolves to Haswell and 8 vCPUs. Operational diagnosis must use the live QEMU command, not infer effective values from plist alone.

### Guest timing diagnostics — current boot

- Kernel: `7.0.0-48-generic`; 8 online vCPUs, Haswell, 4 cores × 2 threads.
- Kernel command line contains no explicit clocksource/TSC override.
- Only available and active clocksource: `acpi_pm`.
- Clockevent device on all eight vCPUs: `lapic`.
- No HPET ACPI table is exposed to the guest.
- Of the specifically queried CPU flags, only `arat` and `hypervisor` were present; `constant_tsc`, `nonstop_tsc`, and `tsc_deadline_timer` were not reported.
- Current-boot kernel log repeats failed fast TSC calibration, failed PIT calibration, failed HPET/PMTIMER calibration, TSC marked unstable, fallback through `refined-jiffies` to `acpi_pm`, and APIC calibration mismatch (104 ms vs 100 ms).
- NTP is active and the system clock reports synchronized. This confirms wall-clock synchronization only; it does not negate the kernel clocksource/TSC failure.

### Source-level findings and revised hypothesis

- UTM v4.7.5 source (tag commit `048ca7498ea3a374439149d51739d94c5300bcda`) intentionally appends `hpet=off` to PC-compatible machine properties, with a source comment that HPET causes issues for some operating systems and hinders performance. Therefore, HPET-off is UTM's normal default, not evidence by itself of a malformed VM configuration. Do not enable HPET as an assumed fix.
- The same UTM version supports optional `CPUFlagsAdd`; its x86 CPU flag enum includes `invtsc`. The current effective command uses an explicit `Haswell` CPU model and does not include `+invtsc`.
- QEMU's HVF accelerator gained CPUID passthrough support for `invtsc` in 2024. UTM v4.7.5 bundles QEMU 10.0.2. This makes invariant-TSC exposure a technically grounded test candidate, not a proven fix. The host CPUID invariant-TSC bit (CPUID leaf `0x80000007`, EDX bit 8) must be verified before enabling it.
- The QEMU patch notes that enabling `invtsc` installs a migration blocker. This VM is a single-host local runner, but snapshot/restore and migration assumptions must still be documented before any production-like use.

### Next controlled action — NOT YET PERFORMED

1. Read-only check the Mac host's CPUID invariant-TSC bit and TSC frequency.
2. If the host advertises invariant TSC and the exact UTM/QEMU build supports it, preserve the current VM and test on an independent clone/backup only, adding `invtsc` through UTM's supported CPU flag mechanism. Do not edit the live VM's plist manually.
3. On the test clone, verify the launched QEMU command, guest CPU flags, kernel boot diagnostics, clocksource availability, monotonic progression under load and idle, and reboot repeatability.
4. If the experiment does not remove the calibration failures and produce stable timing evidence, revert the clone and investigate an alternative virtualization host/runtime rather than masking the warning with a forced clocksource.
5. Keep Issue #286 open and the private quality workflow inactive until repeated stability evidence and explicit sign-off exist.

**Current conclusion:** the timing failure is reproduced and the live QEMU configuration is now known. A specific, source-supported invariant-TSC experiment has been identified, but host CPUID support and the experiment outcome remain unverified. No fix is claimed.



## 14. Separate GitHub-hosted Actions allocation blocker — 2026-12-20

The private UTM runner reliability issue (#286) is not the only CI blocker. GitHub-hosted ubuntu-latest jobs are also failing before their first step because of the account-level Actions billing/spending restriction already documented in Issue #277.

### Fresh evidence

- Develop exact-head Backend quality run [#49816936641](https://github.com/telar-lab/otragh/actions/runs/49816936641), SHA 32b75892b03302dca680eb81665aaecdd812bc77, failed immediately. Job #153488631852 reported runner_id=0, empty runner name, steps=[], and no retrievable log.
- The corresponding Staging Admin SPA E2E run [#49816936501](https://github.com/telar-lab/otragh/actions/runs/49816936501) also failed before any step; job #153488630965 had runner_id=0 and steps=[].
- Newer pull-request Backend quality run [#50626962481](https://github.com/telar-lab/otragh/actions/runs/50626962481) on 2026-12-20 also failed before execution; job #156216944018 returned steps=null and logs_url=null.
- The latest Actions run inventory on 2026-12-20 shows multiple PR quality and staging E2E jobs ending in the same pre-step failure pattern. These are not test failures: no lint, build, PHP, MySQL, audit, or browser test step ran.

### Root-cause record and operating decision

Issue #277 records the owner-provided unique GitHub Check Run annotation from 2026-12-15: “The job was not started because recent account payments have failed or your spending limit needs to be increased.” The issue correctly notes that this generic annotation does not distinguish exhausted included Free compute from an independent billing restriction; the exact Usage and reset date have not been verified from account Billing settings. The connected GitHub integration does not expose account-level Billing/Usage settings. An attempted connected Gmail search for GitHub billing notices was rate-limited and provided no evidence.

- Do not change payment method, plan, spending limit, repository visibility, or Actions policy without the owner's direct action and explicit authorization.
- Do not make the repository public to obtain free public-repository minutes.
- Do not rerun workflows repeatedly while the account-level restriction persists.
- After the included compute allowance resets or the account-level restriction is otherwise resolved by the owner, run the minimal isolated allocation probe tracked in Issue #277. Only after it starts successfully should full exact-head quality workflows be rerun.
- Do not route all-PR/fork code to the private runner. Its trust boundary remains separate and Issue #286 still blocks its expansion.

**Current result:** GitHub-hosted CI is also BLOCKED at job allocation. This is an account-level execution/billing issue, not a defect in the Otragh workflow or application code. The exact billing state and reset date remain unknown to the connected tools.



## 15. Host invariant-TSC capability confirmed — 2026-12-20

A read-only CPUID and sysctl check was completed on the macOS host. This satisfies the prerequisite for a controlled clone experiment; it does not prove that the guest can safely use the host TSC.

### Host evidence

- Host CPUID maximum extended leaf: 0x80000008.
- CPUID leaf 0x80000007 EDX = 0x00000100; bit 8 is set. The host reports **Invariant TSC: YES**.
- macOS reports `machdep.tsc.frequency=2194919166` (about 2.195 GHz).
- Host also reports `machdep.cpu.thermal.invariant_APIC_timer=1`, `machdep.tsc.deep_idle_rebase=1`, and nanotime generation 2.
- The diagnostic program printed CPUID leaves 0x15 and 0x16 values, but it did not first query the maximum basic CPUID leaf. Those leaf values are therefore not used for frequency derivation; the macOS sysctl TSC frequency is the recorded frequency evidence.
- Disk availability: 88 GiB free on the Mac data volume. Active UTM bundle is 6.0 GiB; 2026-12-17 backup bundle is 4.3 GiB. Space is sufficient for a separate VM copy at the observed size, subject to normal growth headroom.

### Decision

**Proceed to a controlled, isolated clone experiment.** Host invariant-TSC capability is confirmed, so testing guest exposure of `invtsc` is technically justified. No change has been made to either existing VM bundle, UTM settings, kernel parameters, or the running runner.

### Clone experiment constraints

1. Preserve `Telar-Private_CI.utm` and `telar-private-ci-backup-2026-12-17.utm` unchanged.
2. Create a third, independent UTM duplicate of the active VM using UTM's own duplicate/clone operation; do not copy a running qcow2 disk and do not edit the plist manually.
3. Shut down the active guest cleanly before cloning if UTM requires a consistent disk image. The original bundle and the backup remain untouched.
4. Keep the clone isolated from GitHub Actions registration and production credentials. Disable or remove the runner service/registration on the clone before booting it, so two VMs cannot present the same runner identity. The clone is for timing diagnostics only.
5. On the clone only, configure the supported CPU flag `invtsc` (UTM configuration model field `CPUFlagsAdd`; verify the UI exposes it in this build before making the change). Keep the existing CPU model and all other settings unchanged.
6. Verify the effective QEMU command contains the intended flag, then boot and inspect CPUID flags, kernel calibration messages, available/current clocksource, clockevent devices, and monotonic progression across idle/load and repeated boots.
7. Do not force a clocksource or add `tsc=reliable` to suppress diagnostics. A successful experiment requires the kernel to recognize a stable TSC naturally and repeated measurements to remain consistent.
8. QEMU's `invtsc` support introduces a migration blocker. Treat the clone as pinned to this host; document snapshot/restore limitations. Do not promote the clone to the production runner.

### Acceptance criteria

- The guest exposes the invariant-TSC capability expected from the host.
- No TSC/PIT/HPET-PMTIMER calibration failure and no TSC-unstable warning on repeated cold boots.
- A suitable stable clocksource is available and selected without forcing it.
- Monotonic time does not jump or drift materially during idle, CPU load, and host sleep/wake scenarios that are within the intended operating model.
- Runner idle/job/reboot soak tests complete without D-state stalls or timing regressions.
- Original VM and backup remain recoverable.

Issue #286 remains open until all criteria and explicit reliability sign-off are met. The private quality workflow remains Draft and must not run on this clone. GitHub-hosted CI allocation/billing blocker #277 is separate and remains unresolved.



## 16. UTM 4.7.5 CPU Flags UI and exact clone configuration — 2026-12-20

A source-level verification against the exact UTM v4.7.5 tag confirmed that the CPU flag control is present in the System settings UI:
- System settings include a CPU model picker and a “Force Enable CPU Flags” list.
- The x86_64 CPU flag enum contains `invtsc`.
- Important implementation detail: in UTM v4.7.5, when the CPU model remains the special `default` value, the CPU argument builder selects the host's highest Intel model but does not append `cpuFlagsAdd`. The current plist stores CPU as `default`, while the live QEMU command resolves that to `Haswell`. Therefore merely checking `invtsc` while leaving CPU set to Default may silently fail to pass the flag.
- For the clone experiment only, explicitly select CPU model **Haswell** in the System CPU picker, then add `invtsc` under **Force Enable CPU Flags**. This should produce a QEMU CPU argument equivalent to `-cpu Haswell,+invtsc`. Verify the actual launched command; do not assume the UI selection was applied.
- Keep all other CPU flags at default, keep 8 vCPUs and all other hardware settings unchanged. Do not select host passthrough or change the machine type, HPET, accelerator, clock settings, or RAM as part of this single-variable experiment.
- The UI/source verification is from UTM tag v4.7.5: `Platform/Shared/VMConfigSystemView.swift`, `Configuration/UTMQemuConfiguration+Arguments.swift`, and `Configuration/QEMUConstantGenerated.swift`. The relevant source files were reviewed read-only.
- Clone must be offline before first boot (set its network mode to disconnected in UTM settings). Once booted, stop and disable the cloned Actions runner service before any network reconnection; preferably keep it disconnected throughout clock testing. Do not allow duplicate runner identity registration.
