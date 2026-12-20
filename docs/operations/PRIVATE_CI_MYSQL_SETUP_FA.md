# Private CI MySQL Environment — Otragh

**Status:** Native MySQL 8.4.13 installed. CLI, PHP PDO, and actual Laravel bootstrap/database connection via `auth_socket` as `github-runner` are verified. Migrations and all MySQL integration tests remain **NOT RUN**; Issue #286 blocks private workflow activation.
**Last verified:** 2026-12-20 UTC
**Host:** `telar-private-ci` (Ubuntu 26.04.1 LTS, UTM/QEMU)
**Repository scope:** `telar-lab/otragh`

## 1. Why native MySQL was selected

The existing Otragh backend Quality Workflow requires MySQL 8.4 for InnoDB-backed idempotency, payment reservation concurrency, and database-backed Admin session/lock tests.

Docker Engine is installed and running on the VM, but Docker Hub registry and authentication endpoints return HTTP 403 from both the macOS host and the VM. Docker image pulls and service-container startup are therefore not currently reliable. Rather than weakening the MySQL gates or substituting SQLite, MySQL was installed natively from the Ubuntu archive.

## 2. Installed services and versions

| Component | Verified version/state |
| --- | --- |
| Ubuntu | 26.04.1 LTS |
| MySQL Server | `8.4.13.1-0ubuntu0.26.04.1 (Ubuntu)` |
| MySQL client | `8.4.13-0ubuntu0.26.04.1` |
| MySQL service | `active` |
| MySQL bind address | `127.0.0.1` |
| MySQL port | `3306` |
| Docker Engine | `29.1.3-0ubuntu4.1` |
| Docker daemon | `active`; image pulls blocked by upstream HTTP 403 |

MySQL listens only on loopback. Do not expose port 3306 externally.

## 3. Dedicated database and least-privilege account

A dedicated database `otragh_test` was created with `utf8mb4`. A separate account `otragh_ci`@ `127.0.0.1` was created using a generated random password.

The account has privileges only on `otragh_test.*`; it does not have global privileges. The exact grants were verified as:

- `USAGE` on `*.*`
- `ALL PRIVILEGES` on `otragh_test.*`

The credential was rotated after accidental disclosure during setup. The current credential must be treated as secret and must never be copied into Git, an issue, a PR, a chat message, a shell transcript, or workflow logs.

### Secret file

Credential configuration is stored outside the repository:

- Directory: `/etc/otragh-ci`
- File: `/etc/otragh-ci/mysql.env`
- Directory ownership/mode: `root:github-runner`, `0750`
- File ownership/mode: `root:github-runner`, `0640`

The file contains `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`. Do not print or source it in a shell with tracing enabled. Never paste the password into diagnostic output.

## 4. Verified checks

### MySQL service and version

The following read-only verification returned service state `active`, MySQL 8.4.13, port 3306, and bind address 127.0.0.1:

```bash
sudo systemctl is-active mysql
mysql --version
sudo mysql -NBe "SELECT VERSION(), @@version_comment, @@port, @@bind_address;"
```

### Runner-account connectivity

The test was executed as the actual `github-runner` service account by sourcing the root-owned, group-readable environment file. It connected over TCP to `127.0.0.1:3306`, selected `otragh_test`, authenticated as `otragh_ci`@ `127.0.0.1`, and returned the installed MySQL version.

**Result:** PASS for file access, authentication and local TCP connectivity.

### Scoped DDL privilege probe

As `github-runner`, a disposable table was created, altered, inserted into and dropped in `otragh_test`.

**Result:** PASS for the tested CREATE/ALTER/INSERT/DROP operations. The probe table was removed.

**Important boundary:** These probes do not prove that Laravel migrations, PHPUnit MySQL feature tests, process-concurrency tests, or the complete GitHub Actions Quality Workflow pass.

## 5. Workflow integration requirements — do not bypass

The current `.github/workflows/backend-quality.yml` on `develop` uses:

- MySQL 8.4 service container with root test credentials;
- PHP 8.4 and Composer v2;
- Node.js 22;
- staging release fail-closed checks;
- committed-secret scans;
- frontend lint, unit tests and production build;
- backend Pint, PHPStan, shell/env checks, SQLite fresh/rollback/re-migrate, Composer audit and PHPUnit gates;
- three explicit MySQL/InnoDB test groups;
- high-severity production frontend dependency audit.

All gates must remain intact. SQLite must not replace the three MySQL-specific gates.

Before a self-hosted workflow is enabled:

1. **Trusted-code boundary:** Never change the current all-PR `pull_request` workflow to run on this private runner. A self-hosted runner executing untrusted PR code can compromise the host and local credentials. Start with a maintainer-controlled trusted-branch/manual workflow or another reviewed approval boundary. Fork PRs and untrusted code must remain on GitHub-hosted infrastructure.
2. **No Docker service container:** The VM's native MySQL service is the candidate backend. The workflow must validate that the MySQL service is active and reachable before tests. Do not retain a Docker service declaration that cannot start.
3. **Credential loading:** Read the root-owned `/etc/otragh-ci/mysql.env` only from a trusted job on this host. Do not echo values, enable shell tracing, upload the file, or expose it to PR-controlled scripts before the trust boundary is established.
4. **Database concurrency:** The current shared `otragh_test` schema is not safe for concurrent test runs. The MySQL feature tests perform migrations/DDL and spawn concurrent processes. Serialize the entire MySQL test section with a host-level lock (for example, a carefully managed `flock` wrapper) or design isolated per-run schemas with a separately reviewed provisioning mechanism. Do not grant the CI account global `CREATE DATABASE` or global administrative privileges just to simplify setup.
5. **Cleanup and interruption:** Ensure locks are released on exit, stale state is handled safely, and no overlapping run can mutate the same schema.
6. **Capacity and timeouts:** The VM has approximately 3.3 GiB RAM and 8 vCPU. Measure actual peak memory/disk use during the full suite before increasing parallelism or declaring capacity adequate.
7. **Evidence:** Record exact commit SHA, workflow run, job logs, test results, and post-run service/lock/database state. A smoke run is not a Quality Workflow pass.


## 6. Runner credential exposure and hardening

The current pilot stores the dedicated test-database credential in `/etc/otragh-ci/mysql.env`, owned by `root:github-runner` with mode `0640`. This prevents access by other unprivileged OS accounts, but **does not isolate the credential to one GitHub Actions step**: every process running as `github-runner` can read the file, including dependency-install lifecycle scripts. The account is restricted to the disposable `otragh_test` schema and has no production database access, so the blast radius is limited, but the file must not be described as step-scoped secret isolation.

Preferred hardening before enabling the full workflow:

1. Verify that MySQL 8.4 has the `auth_socket` plugin active and confirm the configured Unix socket path.
2. Create a dedicated MySQL account named for the OS runner identity (`github-runner`) using `auth_socket`, grant it privileges only on `otragh_test.*`, and connect through the Unix socket. MySQL's official documentation confirms socket peer-credential authentication checks the OS process identity and does not permit TCP authentication. See [MySQL 8.4 socket peer-credential authentication](https://dev.mysql.com/doc/refman/8.4/en/socket-pluggable-authentication.html).
3. Verify the MySQL CLI, PHP PDO, and actual Laravel bootstrap/database connection as the OS account `github-runner`. These connection checks are complete (see sections 9–10). Migration DDL and the three integration tests are a separate stateful verification stage and remain unrun pending Issue #286 sign-off.
4. Only after those checks pass, remove the password-based `otragh_ci` account and delete `/etc/otragh-ci/mysql.env`. Do not remove the current working credential before the socket-auth replacement is proven.

This hardening does not override Issue #286's current pilot restriction: no migration or secret-bearing Quality Workflow may run until host-side UTM review and explicit reliability sign-off are complete.

## 7. Prohibited shortcuts

- Do not disable or skip tests, static analysis, lint, build, security scans or dependency audits.
- Do not substitute SQLite for MySQL-specific integration/concurrency tests.
- Do not grant global MySQL privileges to `otragh_ci`.
- Do not expose MySQL outside loopback.
- Do not add `github-runner` to the Docker group.
- Do not bypass package signature verification or install an unverified Docker repository key.
- Do not put credentials in the repository, GitHub issue text, PR text, logs or chat.

## 8. Change history

| Date | Change |
| --- | --- |
| 2026-12-19 | Installed MySQL 8.4.13 from Ubuntu archive; created `otragh_test` and scoped `otragh_ci` account; rotated credential and stored it in `/etc/otragh-ci/mysql.env` with root:github-runner ownership and restricted permissions. |
| 2026-12-19 | Verified connectivity as `github-runner` and disposable DDL privileges. Docker Hub 403 was independently reproduced from macOS and VM; native MySQL chosen to avoid dependency on Docker image pulls. |


## 9. Update — 2026-12-20: socket authentication verification

The following host-side checks have now passed, without running migrations or the Laravel test suite:

| Check | Result |
| --- | --- |
| MySQL `auth_socket` plugin | `ACTIVE` |
| Unix socket | `/var/run/mysqld/mysqld.sock` |
| MySQL peer account | `'github-runner'@'localhost'` using `auth_socket` |
| Account grants | Scoped to `otragh_test.*`; no global privileges |
| CLI connection as OS `github-runner` | PASS |
| PHP PDO connection as OS `github-runner` | PASS |
| Laravel bootstrap + database query | **Pending at this intermediate checkpoint; subsequently PASS — see section 10** |
| Laravel migrations / MySQL integration tests | **Not run** — blocked by Issue #286 |

The successful CLI/PDO identity query returned:

- `login_identity`: `github-runner@localhost`
- `authenticated_account`: `github-runner@localhost`
- `selected_database`: `otragh_test`
- `mysql_version`: `8.4.13-0ubuntu0.26.04.1`

The `github-runner`@`localhost` account currently has `ALL PRIVILEGES` on the disposable `otragh_test.*` schema only. This is not a global grant, but it is broader than a read-only account; retain it only as needed for test migrations and review the exact privilege requirements before enabling the suite.

### Credential migration status

The legacy `otragh_ci`@`127.0.0.1` account and `/etc/otragh-ci/mysql.env` have **not** been removed. The password file remains readable by all processes running as `github-runner` and must continue to be treated as a host-local secret. Do not print, source under shell tracing, upload, or copy its contents.

Draft PR [#290](https://github.com/telar-lab/otragh/pull/290) still uses the legacy password-file path and requires a reviewed update to `DB_SOCKET=/var/run/mysqld/mysqld.sock`, `DB_USERNAME=github-runner`, and an empty password, with no credential-file read or `DB_PASSWORD` export. Do not run or merge it while Issue #286 remains open.

### Next safe step

The one-off Laravel bootstrap and read-only identity/version `SELECT` have since passed (section 10). The three test groups and migration privilege requirements have been reviewed (section 11). Draft PR #290 has since been converted to socket authentication (section 11), but remains Draft and unexecuted. Do not invoke migrations, PHPUnit, or the private Quality Workflow until Issue #286 host-side UTM/QEMU review and reliability sign-off are complete. Remove the legacy account/file only after the approved replacement workflow and full test path have passed and Issue #292 closure criteria are satisfied.


## 10. Update — 2026-12-20: Laravel auth_socket connection verified

The actual Laravel application was bootstrapped as OS user `github-runner`, using explicit environment overrides for MySQL socket authentication and a non-existent `APP_CONFIG_CACHE` path. No repository file or Laravel cache was modified.

A read-only identity/version query through Laravel returned:

| Check | Result |
| --- | --- |
| Laravel default connection | `mysql` |
| Laravel MySQL Unix socket config | `yes` |
| MySQL login identity | `github-runner@localhost` |
| Authenticated MySQL account | `github-runner@localhost` |
| Selected database | `otragh_test` |
| MySQL version | `8.4.13-0ubuntu0.26.04.1` |

**Result:** CLI, PDO, and Laravel bootstrap/database connection via `auth_socket` are now verified. This is connection proof only: no migrations, PHPUnit tests, integration gates, DDL, or data writes were executed. It is not a full CI PASS and does not resolve VM reliability.

The legacy `otragh_ci`@`127.0.0.1` account and `/etc/otragh-ci/mysql.env` remain in place. Do not remove them until the draft workflow has been converted, the new path is reviewed, and the Issue #292 completion conditions are met.

Draft PR #290 was converted in commit `3da85846c6d5c4875d4d3948aaa12d83636d6d13` to use `DB_SOCKET=/var/run/mysqld/mysqld.sock`, `DB_USERNAME=github-runner`, an empty password, and socket-only validation while preserving all quality gates and serialization. It remains Draft and unexecuted. Issue #286 remains a hard blocker until host-side UTM/QEMU CPU and clock/timer review and explicit reliability sign-off. The all-PR GitHub-hosted workflow remains unchanged.


## 11. Update — 2026-12-20: MySQL test requirements and private workflow auth conversion

Source review of the three MySQL gates found:

- Idempotency gate: Laravel `DatabaseMigrations`, temporary table create/drop, idempotency row writes/deletes, and two independent worker processes for concurrency.
- Payment reservation gate: Laravel `DatabaseMigrations`, seeder/factory and order/payment row writes, plus two independent worker processes; the provider is explicitly faked.
- Admin auth gates: database-backed session persistence through the `sessions` table and a database-backed session lock (`session.block_store=database`). The lock store is explicitly selected, so `CACHE_STORE=array` for other tests does not turn off the MySQL lock gate.

These are schema-mutating integration tests, not read-only probes. The current grant `ALL PRIVILEGES ON otragh_test.*` is schema-scoped and has no global privileges, but it is intentionally powerful enough for migration DDL and test data changes. It must never be used against a non-disposable or business database. The shared schema lock (`flock`) must remain in place across workflow runs; per-test concurrency workers must remain concurrent.

Draft PR #290 has been updated in commit `3da85846c6d5c4875d4d3948aaa12d83636d6d13` to remove the legacy password-file/TCP authentication block and use `DB_SOCKET=/var/run/mysqld/mysqld.sock`, `DB_USERNAME=github-runner`, and an empty password. It validates `CURRENT_USER()` and `DATABASE()` over the Unix socket before running the unchanged three test gates. Trusted-branch restrictions, quality steps, and schema locking are preserved. `bash -n` on the extracted gate shell script passed; this is syntax-only evidence, not a workflow run or test PASS.

The PR remains Draft and inactive. No MySQL test, migration, or private workflow has been executed. Issue #286 remains a hard activation blocker pending host-side UTM/QEMU review and reliability sign-off. The legacy account/file remain until approved verification and Issue #292 completion. The all-PR GitHub-hosted workflow is unchanged.
