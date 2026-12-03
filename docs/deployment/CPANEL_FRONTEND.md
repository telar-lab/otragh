# Frontend CI/CD to cPanel


> **Historical / inactive for the owner-confirmed cPanel topology (rechecked 2026-12-03).** Do not follow this document as the active Staging or Production deployment runbook. The confirmed cPanel inventory has one Backend repository and no separate Frontend repository/Cron. The official Backend release workflow builds the SPA and bundles it into the Laravel release package. `deploy/frontend` remains tracked as a canonical artifact branch, but this standalone Frontend deployment path is not active on the current host. Re-activation requires a reviewed ADR, confirmed separate host/runtime, rollback plan, and explicit owner approval.

This pipeline deploys the React/Vite frontend to `dev.otragh3.ir` without allowing GitHub to connect to cPanel.

## Flow

1. A push to `main` runs `.github/workflows/frontend-cpanel.yml`.
2. GitHub Actions installs locked dependencies, type-checks, builds, audits production dependencies, and publishes a compiled release to `deploy/frontend`.
3. A cPanel Cron job runs every minute. It pulls `deploy/frontend` with fast-forward-only Git behavior.
4. When the commit changes, the script asks the local cPanel UAPI to run `.cpanel.yml`.
5. The deployment task copies only compiled files to the configured document root.

GitHub stores no cPanel hostname, password, API token, or SSH credential. cPanel needs read-only outbound access to the private GitHub repository.

## Files

- `.github/workflows/frontend-cpanel.yml`: build and deploy-branch publisher.
- `.cpanel.frontend.yml`: source template published as `.cpanel.yml`.
- `ops/ci/package-frontend-release.sh`: creates the deploy-branch contents.
- `ops/ci/publish-frontend-release.sh`: advances the deploy branch without force-pushing.
- `ops/cpanel/poll-and-deploy-frontend.sh`: cron pull and deployment trigger.
- `ops/cpanel/deploy-frontend.sh`: validated static-file deployment.
- `ops/cpanel/frontend-deploy.env.example`: cPanel-only path configuration.
- `public/.htaccess`: SPA fallback and safe cache headers.

## Safety properties

- Deploy branch history is fast-forward only; CI does not force-push it.
- cPanel refuses dirty working trees and divergent Git history.
- Pull and deployment operations use separate locks to prevent overlapping Cron/manual runs.
- Target and release directories must be inside the cPanel account home directory.
- `.well-known/` and `cgi-bin/` are preserved.
- Deployment prefers `rsync` and automatically falls back to validated `cp` synchronization when `rsync` is unavailable.
- Source code, `node_modules`, Git metadata, keys, and `.env` files are not published to the document root.
- Every build exposes a non-secret `/release.json` manifest and writes `.otragh-release` in the target.
- Previous compiled releases remain under `$HOME/otragh-releases/frontend/<deploy-commit>` for manual rollback. Deploys keep only the newest `KEEP_RELEASES` (default 3).

## cPanel configuration values

Create `$HOME/.config/otragh/frontend-deploy.env` with:

```bash
DEPLOY_PATH="$HOME/dev.otragh3.ir"
DEPLOY_BRANCH="deploy/frontend"
```

Replace `DEPLOY_PATH` with the exact document root shown in cPanel **Domains**. Do not place this config in Git.

The Cron command is:

```text
/bin/bash /home/CPANEL_USER/repositories/otragh-frontend/ops/cpanel/poll-and-deploy-frontend.sh >> /home/CPANEL_USER/logs/otragh-frontend-deploy.log 2>&1
```

Replace `CPANEL_USER` and the repository path with the exact values shown by cPanel Git Version Control.

## One-time GitHub setup

1. Commit these pipeline files and push `main` to `git@github.com:telar-lab/otragh.git`.
2. In GitHub, open **Settings → Actions → General → Workflow permissions**.
3. Select **Read and write permissions** and save. The workflow needs write access only to create and advance `deploy/frontend` inside the same repository.
4. Open **Actions → Frontend CI and cPanel release → Run workflow**.
5. Wait for every step to pass, then confirm that the `deploy/frontend` branch contains `.cpanel.yml`, `site/index.html`, `site/release.json`, and `ops/cpanel/`.

The workflow contains no cPanel secret. Do not add a cPanel password, API token, or SSH private key to GitHub Actions.

## One-time private-repository access from the dashboard

Skip this section if cPanel Git Version Control can already clone the new GitHub repository.

1. Generate a dedicated key on your own computer:

   ```bash
   ssh-keygen -t ed25519 -f otragh-cpanel-readonly -C "otragh-cpanel-readonly"
   ```

   Leave the passphrase empty because cPanel Cron cannot answer an interactive prompt.

2. In GitHub, open **Repository Settings → Deploy keys → Add deploy key**. Paste `otragh-cpanel-readonly.pub` and leave **Allow write access** unchecked.
3. In cPanel **File Manager**, enable **Show Hidden Files**. Create `$HOME/.ssh` if necessary and set its permission to `0700`.
4. Upload the private `otragh-cpanel-readonly` file to `$HOME/.ssh/` and set its permission to `0600`. Never upload this private file to GitHub or the project repository.
5. In `$HOME/.ssh/config`, add the following and set the file permission to `0600`. This uses GitHub's SSH-over-HTTPS endpoint because many shared hosts block outbound port 22:

   ```text
   Host ssh.github.com
     HostName ssh.github.com
     Port 443
     User git
     IdentityFile /home/CPANEL_USER/.ssh/otragh-cpanel-readonly
     IdentitiesOnly yes
   ```

6. Replace `CPANEL_USER` with the cPanel account username. The Git interface may ask you to confirm `[ssh.github.com]:443`; verify the displayed fingerprint against GitHub's published SSH fingerprints before choosing **Save and Continue**.

The private key stays on cPanel. It allows only outbound, read-only access from cPanel to this one GitHub repository. If the hosting provider prevents dashboard-created SSH configuration, ask the provider to install this read-only deploy key; do not place a personal access token inside the repository URL.

## HTTPS fallback when GitHub rejects the deploy key

Use this dashboard-only fallback if the SSH diagnostic log shows that cPanel offered the configured key but GitHub still returned `Permission denied (publickey)`. The token is stored outside the repository URL and is restricted to read-only access to this repository.

1. From a GitHub account that can read `telar-lab/otragh`, create a **fine-grained personal access token**:
   - Resource owner: `telar-lab`.
   - Repository access: **Only select repositories** → `otragh`.
   - Repository permission: **Contents: Read-only**. Metadata read access is automatic.
   - Set a short, practical expiration and arrange to rotate the token before it expires.
   - If GitHub marks the token **Pending**, a `telar-lab` organization owner must approve it before cPanel can use it.
2. In cPanel **File Manager**, create `/home/CPANEL_USER/.gitconfig`, set permission `0600`, and add:

   ```ini
   [credential "https://github.com"]
       helper = store --file /home/CPANEL_USER/.git-credentials
       username = YOUR_GITHUB_USERNAME
   ```

3. Create `/home/CPANEL_USER/.git-credentials`, set permission `0600`, and add exactly one line. Do not add comments or blank lines:

   ```text
   https://YOUR_GITHUB_USERNAME:YOUR_FINE_GRAINED_TOKEN@github.com
   ```

   Replace both placeholders and `CPANEL_USER`. Never paste this line into the repository, a Git remote URL, a support message, or a deployment log. Git's `store` helper keeps the token unencrypted on disk, so the one-repository/read-only scope and `0600` permission are important.
4. Test authentication with a temporary once-per-minute cPanel Cron job:

   ```text
   /bin/bash -c 'HOME=/home/CPANEL_USER GIT_TERMINAL_PROMPT=0 /usr/local/cpanel/3rdparty/bin/git ls-remote https://github.com/telar-lab/otragh.git > /home/CPANEL_USER/tmp/otragh-https-auth.log 2>&1; exit 0'
   ```

5. Wait for one run and immediately delete the temporary Cron entry. Open `$HOME/tmp/otragh-https-auth.log`:
   - Success lists commit hashes and refs such as `HEAD`, `refs/heads/main`, and `refs/heads/deploy/frontend`.
   - `401`, `403`, or `Authentication failed` means the token is incorrect, expired, pending organization approval, or lacks access to the selected repository.
6. In cPanel **Git Version Control → Create**, clone this URL into a new empty repository path:

   ```text
   https://github.com/telar-lab/otragh.git
   ```

The regular deployment Cron job uses the clone's HTTPS origin and the same credential helper. Revoke the token immediately if it is exposed. After HTTPS cloning works, remove the unused SSH deploy key and private key unless another process needs them.

## Create the staging deployment in cPanel

1. Open **Domains** and confirm that the document root for `dev.otragh3.ir` is `/home/ybvjnaiu/dev.otragh3.ir`. Back up any existing files there.
2. Open **Git Version Control → Create**.
3. Enable clone and use the URL for the authentication method that passed its test:

   ```text
   ssh://git@ssh.github.com:443/telar-lab/otragh.git
   ```

   If the deploy key was rejected and the HTTPS test passed, use:

   ```text
   https://github.com/telar-lab/otragh.git
   ```

   Choose a repository path outside the web root, for example `/home/CPANEL_USER/repositories/otragh-frontend`.
4. After cloning, click **Manage** and change **Checked-Out Branch** to `deploy/frontend`.
5. Confirm that cPanel reports a clean working tree and recognizes `.cpanel.yml`.
6. In File Manager, create `$HOME/.config/otragh/frontend-deploy.env`, set permission `0600`, and add:

   ```bash
   DEPLOY_PATH="$HOME/dev.otragh3.ir"
   DEPLOY_BRANCH="deploy/frontend"
   ```

   Use the exact document root from step 1 if it differs.

7. In **Git Version Control → Manage → Pull or Deploy**, click **Deploy HEAD Commit** once.
8. Open `https://dev.otragh3.ir/` and `https://dev.otragh3.ir/release.json`. The latter must show the GitHub source commit that was built.

## Enable automatic pull and deployment

1. Open **Cron Jobs** and choose **Once Per Minute**.
2. Add this command after replacing both occurrences of `CPANEL_USER` and checking the repository path:

   ```text
   /bin/bash /home/CPANEL_USER/repositories/otragh-frontend/ops/cpanel/poll-and-deploy-frontend.sh >> /home/CPANEL_USER/tmp/otragh-frontend-deploy.log 2>&1
   ```

3. Push a harmless UI change to `main` or manually run the GitHub workflow.
4. Confirm the GitHub workflow passes and advances `deploy/frontend` without a force-push.
5. Within approximately one minute, refresh `/release.json` and confirm `source_commit` changed.
6. In File Manager, inspect `$HOME/tmp/otragh-frontend-deploy.log`. Deployment-task logs are also available below `$HOME/.cpanel/logs/`.

Do not edit files inside the cPanel-managed repository. A dirty working tree intentionally stops automatic updates.

## Port 22 connection-refused error

An error containing `connect to host github.com port 22: Connection refused` means the hosting firewall rejected the connection before GitHub could check the deploy key or repository permissions.

1. Do not retry with `git@github.com:...`; it will continue using blocked port 22.
2. If cPanel retained the failed repository entry, remove that entry and use a new empty repository path such as `/home/CPANEL_USER/repositories/otragh-frontend-443`. Do not delete a directory containing unrelated files.
3. Confirm the `Host ssh.github.com` configuration above and the private-key permission `0600`.
4. Create the clone with `ssh://git@ssh.github.com:443/telar-lab/otragh.git`.
5. Approve the host key only after its fingerprint matches GitHub's published SSH fingerprint.

If the next error is `Permission denied (publickey)`, port 443 is working and the remaining problem is deploy-key selection or permission. If port 443 is also refused, the hosting provider must allow outbound TCP 443 to `ssh.github.com`; the GitHub/cPanel pipeline cannot bypass the hosting firewall.

## Public-key permission-denied error

An error containing `git@ssh.github.com: Permission denied (publickey)` proves that port 443 and GitHub host-key verification work. It means the private key offered by cPanel does not match an authorized key for this repository, or cPanel did not load the intended key.

Perform this audit without exposing the private key:

1. In File Manager, confirm:
   - `$HOME/.ssh` is owned by the cPanel user and has permission `0700`.
   - `$HOME/.ssh/otragh-cpanel-readonly` is the private key, is owned by the cPanel user, has permission `0600`, and was created without a passphrase.
   - `$HOME/.ssh/config` has permission `0600`, contains the exact absolute private-key path, and has Unix/LF line endings.
2. Use **Cron Jobs** to derive the public key from the private key. Replace `CPANEL_USER`, add this as a once-per-minute job, wait for it to run, and then delete the job:

   ```text
   /bin/bash -c 'umask 077; /usr/bin/ssh-keygen -y -f /home/CPANEL_USER/.ssh/otragh-cpanel-readonly > /home/CPANEL_USER/tmp/otragh-derived.pub 2> /home/CPANEL_USER/tmp/otragh-key-check.log'
   ```

3. Open `$HOME/tmp/otragh-key-check.log`. It must be empty. If it reports an invalid format, missing file, permissions problem, or passphrase prompt, replace the private key before continuing.
4. Open `$HOME/tmp/otragh-derived.pub`. In GitHub **Repository Settings → Deploy keys**, delete the incorrect Otragh key if necessary and add this exact derived public key with **Allow write access** unchecked.
5. Test the same key explicitly through a temporary once-per-minute Cron job, then remove the job:

   ```text
   /bin/bash -c 'umask 077; /usr/bin/ssh -T -p 443 -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -i /home/CPANEL_USER/.ssh/otragh-cpanel-readonly git@ssh.github.com > /home/CPANEL_USER/tmp/otragh-github-auth.log 2>&1; exit 0'
   ```

6. Open `$HOME/tmp/otragh-github-auth.log`. A successful deploy key reports successful authentication and explains that GitHub does not provide shell access. That message is success even though a normal SSH process uses a nonzero exit status.
7. Retry cloning with `ssh://git@ssh.github.com:443/telar-lab/otragh.git` into a new empty repository path.

If the verbose log contains `we sent a publickey packet` followed by `Authentications that can continue: publickey`, cPanel successfully loaded and offered the configured key, but GitHub rejected that key. Delete the existing Otragh deploy-key entry and add the exact single line from `$HOME/tmp/otragh-derived.pub` to **`telar-lab/otragh` → Settings → Deploy keys**. If GitHub reports **Key is already in use**, generate a new key pair dedicated to this repository. For organization-owned repositories, an organization owner must also confirm that deploy keys are enabled under the organization's member-privilege policy.

If the exact derived key was already re-added and the same rejection remains, stop repeating the SSH setup. Use the **HTTPS fallback when GitHub rejects the deploy key** section above; it avoids both outbound port 22 and organization deploy-key restrictions.

If the explicit Cron authentication succeeds but cPanel Git clone still reports `publickey`, the queued Git process is not reading `$HOME/.ssh/config`. Do not overwrite an existing default key. If `$HOME/.ssh/id_ed25519` does not already exist, copy the verified private key to that filename with permission `0600` and retry; otherwise ask the hosting provider to attach the verified key to the cPanel Git process.

## Dashboard-only rollback

Every successfully materialized deployment is retained under `$HOME/otragh-releases/frontend/<40-character-deploy-commit>` until pruned. `deploy-frontend.sh` keeps the newest `KEEP_RELEASES` (default 3; set in `frontend-deploy.env`). If the host file still has `KEEP_RELEASES=5`, edit it to `3`.

1. In File Manager, choose the earlier release directory and copy its 40-character directory name.
2. In **Cron Jobs**, temporarily add the following once-per-minute command:

   ```text
   /bin/bash /home/CPANEL_USER/repositories/otragh-frontend/ops/cpanel/deploy-frontend.sh FULL_40_CHARACTER_COMMIT >> /home/CPANEL_USER/tmp/otragh-frontend-rollback.log 2>&1
   ```

3. Wait for `.otragh-release` in the document root to contain that commit and verify the site.
4. Immediately delete the temporary rollback Cron entry. The normal pull Cron can remain enabled; it will not redeploy until `deploy/frontend` changes again.
