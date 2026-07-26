# Frontend CI/CD to cPanel

This pipeline deploys the React/Vite frontend to `dev.otragh.ir` without allowing GitHub to connect to cPanel.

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
- Previous compiled releases remain under `$HOME/otragh-releases/frontend/<deploy-commit>` for manual rollback.

## cPanel configuration values

Create `$HOME/.config/otragh/frontend-deploy.env` with:

```bash
DEPLOY_PATH="$HOME/dev.otragh.ir"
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
5. In `$HOME/.ssh/config`, add the following and set the file permission to `0600`:

   ```text
   Host github.com
     HostName github.com
     User git
     IdentityFile /home/CPANEL_USER/.ssh/otragh-cpanel-readonly
     IdentitiesOnly yes
   ```

6. Replace `CPANEL_USER` with the cPanel account username. The Git interface may ask you to confirm GitHub's host key during cloning; verify the displayed fingerprint against GitHub's published SSH fingerprints before choosing **Save and Continue**.

The private key stays on cPanel. It allows only outbound, read-only access from cPanel to this one GitHub repository. If the hosting provider prevents dashboard-created SSH configuration, ask the provider to install this read-only deploy key; do not place a personal access token inside the repository URL.

## Create the staging deployment in cPanel

1. Open **Domains** and record the exact document root for `dev.otragh.ir`. Back up any existing files there.
2. Open **Git Version Control → Create**.
3. Enable clone, use `git@github.com:telar-lab/otragh.git`, and choose a repository path outside the web root, for example `/home/CPANEL_USER/repositories/otragh-frontend`.
4. After cloning, click **Manage** and change **Checked-Out Branch** to `deploy/frontend`.
5. Confirm that cPanel reports a clean working tree and recognizes `.cpanel.yml`.
6. In File Manager, create `$HOME/.config/otragh/frontend-deploy.env`, set permission `0600`, and add:

   ```bash
   DEPLOY_PATH="$HOME/dev.otragh.ir"
   DEPLOY_BRANCH="deploy/frontend"
   ```

   Use the exact document root from step 1 if it differs.

7. In **Git Version Control → Manage → Pull or Deploy**, click **Deploy HEAD Commit** once.
8. Open `https://dev.otragh.ir/` and `https://dev.otragh.ir/release.json`. The latter must show the GitHub source commit that was built.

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

## Dashboard-only rollback

Every successfully materialized deployment is retained under `$HOME/otragh-releases/frontend/<40-character-deploy-commit>`.

1. In File Manager, choose the earlier release directory and copy its 40-character directory name.
2. In **Cron Jobs**, temporarily add the following once-per-minute command:

   ```text
   /bin/bash /home/CPANEL_USER/repositories/otragh-frontend/ops/cpanel/deploy-frontend.sh FULL_40_CHARACTER_COMMIT >> /home/CPANEL_USER/tmp/otragh-frontend-rollback.log 2>&1
   ```

3. Wait for `.otragh-release` in the document root to contain that commit and verify the site.
4. Immediately delete the temporary rollback Cron entry. The normal pull Cron can remain enabled; it will not redeploy until `deploy/frontend` changes again.
