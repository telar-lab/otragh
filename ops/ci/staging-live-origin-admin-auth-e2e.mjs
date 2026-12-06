import { chromium, firefox } from 'playwright';

const baseUrl = (process.env.STAGING_BASE_URL || 'https://dev.otragh3.ir').replace(/\/$/, '');
const username = process.env.STAGING_ADMIN_USERNAME;
const password = process.env.STAGING_ADMIN_PASSWORD;
const cycles = Math.max(1, Math.min(Number(process.env.STAGING_AUTH_CYCLES || 20), 50));

if (!username || !password) {
  throw new Error('Missing required Staging Admin credentials.');
}

const browserTypes = [
  ['chromium', chromium],
  ['firefox', firefox],
];

async function login(page, browserName, cycle) {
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
    throw new Error(`${browserName} cycle ${cycle}: login returned HTTP ${loginResponse.status()}.`);
  }

  await page.waitForResponse(
    (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
    { timeout: 30000 },
  );
  await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 });
  await usernameField.waitFor({ state: 'detached', timeout: 15000 });
}

async function logoutThroughSameOrigin(page, browserName, cycle) {
  const result = await page.evaluate(async () => {
    const csrfResponse = await fetch('/sanctum/csrf-cookie', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!csrfResponse.ok) {
      return { csrfStatus: csrfResponse.status, logoutStatus: null, meStatus: null };
    }

    const xsrfCookie = document.cookie
      .split('; ')
      .find((row) => row.startsWith('XSRF-TOKEN='));
    if (!xsrfCookie) {
      return { csrfStatus: csrfResponse.status, logoutStatus: null, meStatus: null };
    }

    const xsrf = decodeURIComponent(xsrfCookie.slice('XSRF-TOKEN='.length));
    const logoutResponse = await fetch('/api/v1/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-XSRF-TOKEN': xsrf,
      },
    });

    const meResponse = await fetch('/api/v1/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });

    return {
      csrfStatus: csrfResponse.status,
      logoutStatus: logoutResponse.status,
      meStatus: meResponse.status,
    };
  });

  if (result.csrfStatus !== 204 || result.logoutStatus !== 200 || result.meStatus !== 401) {
    throw new Error(
      `${browserName} cycle ${cycle}: logout roundtrip failed (csrf=${result.csrfStatus}, logout=${result.logoutStatus}, me=${result.meStatus}).`,
    );
  }
}

async function runBrowser(browserName, browserType) {
  const browser = await browserType.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  let me401Count = 0;
  let me200Count = 0;

  page.on('pageerror', () => pageErrors.push('uncaught-page-error'));
  page.on('response', (response) => {
    if (!response.url().includes('/api/v1/me')) return;
    if (response.status() === 401) me401Count += 1;
    if (response.status() === 200) me200Count += 1;
  });

  try {
    for (let cycle = 1; cycle <= cycles; cycle += 1) {
      await login(page, browserName, cycle);
      await logoutThroughSameOrigin(page, browserName, cycle);
    }

    if (pageErrors.length > 0) {
      throw new Error(`${browserName}: SPA emitted ${pageErrors.length} uncaught page error(s).`);
    }

    console.log(JSON.stringify({
      browser: browserName,
      result: 'passed',
      liveOrigin: baseUrl,
      cycles,
      realAdminLogins: cycles,
      realAdminLogouts: cycles,
      me200Count,
      me401Count,
      uncaughtPageErrors: pageErrors.length,
    }));
  } finally {
    await context.close();
    await browser.close();
  }
}

for (const [browserName, browserType] of browserTypes) {
  await runBrowser(browserName, browserType);
}

console.log(`Live-origin Admin auth E2E passed: ${cycles} cycles in Chromium and Firefox.`);
