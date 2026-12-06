import { chromium, firefox } from 'playwright';

const baseUrl = process.env.SPA_E2E_BASE_URL || 'http://127.0.0.1:3000';
const upstreamUrl = process.env.STAGING_BASE_URL || 'https://dev.otragh3.ir';
const username = process.env.STAGING_ADMIN_USERNAME;
const password = process.env.STAGING_ADMIN_PASSWORD;

if (!username || !password) {
  throw new Error('Missing required Staging Admin credentials.');
}

const browserTypes = [
  ['chromium', chromium],
  ['firefox', firefox],
];

async function runBrowser(name, browserType) {
  const browser = await browserType.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];

  page.on('pageerror', () => pageErrors.push('uncaught-page-error'));

  try {
    // Open the protected route directly; the SPA must preserve the requested
    // Admin destination while presenting the real sign-in flow.
    await page.goto(`${baseUrl}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 });

    const usernameField = page.locator('input[name="username"]');
    await usernameField.waitFor({ state: 'visible', timeout: 20000 });
    await usernameField.fill(username);

    const passwordField = page.locator('input[name="password"]');
    await passwordField.waitFor({ state: 'visible', timeout: 10000 });
    await passwordField.fill(password);

    const signInForm = page.locator('form').filter({ has: usernameField });
    const loginResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/auth/admin/login'),
      { timeout: 30000 },
    );
    await signInForm.locator('button[type="submit"]').click();
    const loginResponse = await loginResponsePromise;
    if (loginResponse.status() !== 200) {
      throw new Error(`${name}: Admin login endpoint returned HTTP ${loginResponse.status()}.`);
    }

    await page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
      { timeout: 30000 },
    );
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 });
    await usernameField.waitFor({ state: 'detached', timeout: 15000 });

    // Simulate exactly one transient /me 401 after a valid Admin session has
    // been established. The next request reaches the real Staging API.
    let injected401 = false;
    let meRequestCount = 0;
    await page.route('**/api/v1/me', async (route) => {
      meRequestCount += 1;
      if (!injected401) {
        injected401 = true;
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Unauthenticated.' }),
        });
        return;
      }
      await route.continue();
    });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
      { timeout: 30000 },
    );
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 });
    await usernameField.waitFor({ state: 'detached', timeout: 15000 });

    if (!injected401 || meRequestCount < 2) {
      throw new Error(`${name}: transient /me 401 was not followed by a confirmation request.`);
    }
    if (pageErrors.length > 0) {
      throw new Error(`${name}: SPA emitted an uncaught page error.`);
    }

    console.log(JSON.stringify({
      browser: name,
      result: 'passed',
      directAdminEntry: true,
      realAdminLogin: true,
      dashboardLoaded: true,
      reloadWithTransientMe401Recovered: true,
      meConfirmationRequests: meRequestCount,
    }));
  } finally {
    await context.close();
    await browser.close();
  }
}

for (const [name, browserType] of browserTypes) {
  await runBrowser(name, browserType);
}

console.log('Staging-backed Admin SPA E2E passed in Chromium and Firefox.');
