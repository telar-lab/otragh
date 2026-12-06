import { chromium, firefox } from 'playwright';
import { getLateAdminSuccessResponses } from './admin-auth-response-order.mjs';

const baseUrl = (process.env.STAGING_BASE_URL || 'https://dev.otragh3.ir').replace(/\/$/, '');
const username = process.env.STAGING_ADMIN_USERNAME;
const password = process.env.STAGING_ADMIN_PASSWORD;
const cycles = Math.max(1, Math.min(Number(process.env.STAGING_AUTH_CYCLES || 20), 50));
const maxRateLimitRetries = 3;

if (!username || !password) {
  throw new Error('Missing required Staging Admin credentials.');
}

const browserTypes = [
  ['chromium', chromium],
  ['firefox', firefox],
];

async function login(page, browserName, cycle) {
  const observedResponses = [];
  let navigationStatus = null;

  page.on('response', (response) => {
    const url = response.url();
    if (
      url.includes('/api/v1/me') ||
      url.includes('/sanctum/csrf-cookie') ||
      url.includes('/api/v1/storefront') ||
      url.includes('/api/v1/auth/admin/login')
    ) {
      observedResponses.push({
        path: new URL(url).pathname,
        status: response.status(),
      });
    }
  });

  const navigationResponse = await page.goto(`${baseUrl}/admin`, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });
  navigationStatus = navigationResponse?.status() ?? null;

  const usernameField = page.locator('input[name="username"]');
  try {
    // The app waits for its parallel storefront/session bootstrap before it
    // opens the sign-in modal. Allow that real-origin bootstrap to settle.
    await usernameField.waitFor({ state: 'visible', timeout: 45000 });
  } catch {
    const diagnostic = await page.evaluate(() => ({
      path: window.location.pathname,
      title: document.title,
      inputs: Array.from(document.querySelectorAll('input')).slice(0, 8).map((input) => ({
        name: input.getAttribute('name'),
        type: input.getAttribute('type'),
        placeholder: input.getAttribute('placeholder'),
      })),
      headings: Array.from(document.querySelectorAll('h1, h2, [role="alert"], [role="status"]'))
        .slice(0, 6)
        .map((node) => (node.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 120)),
    })).catch(() => ({ diagnosticUnavailable: true }));

    console.log(JSON.stringify({
      browser: browserName,
      cycle,
      event: 'admin_login_form_not_visible',
      navigationStatus,
      observedResponses,
      diagnostic,
    }));
    throw new Error(`${browserName} cycle ${cycle}: Admin login form did not become visible after session bootstrap.`);
  }

  // Entering the configured Admin identifier switches the shared auth modal
  // from customer OTP mode to the Admin password form.
  await usernameField.fill(username);
  const passwordField = page.locator('input[name="password"]');
  await passwordField.waitFor({ state: 'visible', timeout: 10000 });
  const signInForm = page.locator('form').filter({ has: usernameField });

  let successfulLoginResponse = null;
  for (let attempt = 0; attempt <= maxRateLimitRetries; attempt += 1) {
    await usernameField.fill(username);
    await passwordField.fill(password);

    const loginResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/auth/admin/login'),
      { timeout: 30000 },
    );
    await signInForm.locator('button[type="submit"]').click();
    const loginResponse = await loginResponsePromise;

    if (loginResponse.status() === 200) {
      successfulLoginResponse = loginResponse;
      break;
    }

    if (loginResponse.status() === 429 && attempt < maxRateLimitRetries) {
      const retryAfterHeader = await loginResponse.headerValue('retry-after');
      const retryAfterSeconds = Number.parseInt(retryAfterHeader || '', 10);
      if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds < 1) {
        throw new Error(`${browserName} cycle ${cycle}: login was rate limited without a valid Retry-After header.`);
      }

      // Respect the server's security limit instead of weakening or bypassing it in the test.
      console.log(JSON.stringify({
        browser: browserName,
        cycle,
        event: 'login_rate_limited_wait',
        retryAfterSeconds,
      }));
      await page.waitForTimeout((retryAfterSeconds + 1) * 1000);
      continue;
    }

    const responseBody = await loginResponse.text().catch(() => '');
    let responseCode = 'unavailable';
    try {
      responseCode = JSON.parse(responseBody)?.code || responseCode;
    } catch {
      // Do not emit response bodies: they may contain sensitive server details.
    }
    throw new Error(
      `${browserName} cycle ${cycle}: login returned HTTP ${loginResponse.status()} (code=${responseCode}).`,
    );
  }

  if (!successfulLoginResponse) {
    throw new Error(`${browserName} cycle ${cycle}: login did not produce a successful response.`);
  }
  const loginSetCookies = (await successfulLoginResponse.headersArray())
    .filter((header) => header.name.toLowerCase() === 'set-cookie')
    .map((header) => safeCookieMetadata(header.value))
    .filter((cookie) => cookie.name.toLowerCase().includes('session') || cookie.name.startsWith('remember_web_'));

  try {
    await page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
      { timeout: 30000 },
    );
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 });
    await usernameField.waitFor({ state: 'detached', timeout: 15000 });
  } catch (error) {
    const browserCookies = await page.context().cookies(baseUrl);
    const safeBrowserCookies = browserCookies
      .filter((cookie) => cookie.name.toLowerCase().includes('session') || cookie.name.startsWith('remember_web_'))
      .map((cookie) => ({
        name: cookie.name,
        domain: cookie.domain,
        path: cookie.path,
        sameSite: cookie.sameSite,
        secure: cookie.secure,
        httpOnly: cookie.httpOnly,
        expires: cookie.expires,
      }));
    const visibleAuthMessages = await page.locator('[role="alert"], [role="status"]')
      .evaluateAll((nodes) => nodes
        .map((node) => (node.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 180))
        .filter(Boolean))
      .catch(() => []);

    console.log(JSON.stringify({
      browser: browserName,
      cycle,
      event: 'admin_session_confirmation_failed_after_successful_login',
      loginStatus: successfulLoginResponse.status(),
      navigationStatus,
      observedResponses,
      loginSetCookies,
      browserCookies: safeBrowserCookies,
      visibleAuthMessages,
    }));
    throw new Error(
      `${browserName} cycle ${cycle}: successful login response was not followed by a confirmed Admin session. ${error instanceof Error ? error.message : 'Session confirmation timed out.'}`,
    );
  }
}
function safeCookieMetadata(headerValue) {
  const [cookiePair, ...attributes] = headerValue.split(';');
  const metadata = { name: cookiePair.split('=')[0] };
  for (const attribute of attributes) {
    const [rawName, ...rawValue] = attribute.trim().split('=');
    const name = rawName.toLowerCase();
    const value = rawValue.join('=');
    if (['domain', 'path', 'expires', 'max-age', 'samesite'].includes(name)) {
      metadata[name] = value || true;
    } else if (name === 'secure' || name === 'httponly') {
      metadata[name] = true;
    }
  }
  return metadata;
}

async function logoutThroughSameOrigin(page, browserName, cycle, cookieEvents, responseEvents) {
  const logoutResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/v1/auth/logout') && response.request().method() === 'POST',
    { timeout: 30000 },
  );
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

  const logoutResponse = await logoutResponsePromise;
  const logoutSetCookies = (await logoutResponse.headersArray())
    .filter((header) => header.name.toLowerCase() === 'set-cookie')
    .map((header) => safeCookieMetadata(header.value))
    .filter((cookie) => cookie.name.startsWith('remember_web_'));

  if (result.csrfStatus !== 204 || result.logoutStatus !== 200) {
    console.log(JSON.stringify({
      browser: browserName,
      cycle,
      event: 'logout_endpoint_failed',
      csrfStatus: result.csrfStatus,
      logoutStatus: result.logoutStatus,
      immediateMeStatus: result.meStatus,
    }));
    throw new Error(
      `${browserName} cycle ${cycle}: logout endpoint failed (csrf=${result.csrfStatus}, logout=${result.logoutStatus}).`,
    );
  }

  // Authenticated Admin API responses can still be in flight when logout
  // completes. Give those responses time to finish, then verify that neither
  // a late Admin success, remember-cookie refresh, or recaller can restore the session.
  await page.waitForTimeout(1200);
  const postIdleMeStatus = await page.evaluate(async () => {
    const response = await fetch('/api/v1/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.status;
  });
  const browserCookies = await page.context().cookies(baseUrl);
  const rememberCookies = browserCookies
    .filter((cookie) => cookie.name.startsWith('remember_web_'))
    .map((cookie) => ({
      name: cookie.name,
      expires: cookie.expires,
      domain: cookie.domain,
      path: cookie.path,
      sameSite: cookie.sameSite,
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
    }));
  const sessionCookies = browserCookies
    .filter((cookie) => cookie.name.toLowerCase().includes('session'))
    .map((cookie) => ({
      name: cookie.name,
      expires: cookie.expires,
      domain: cookie.domain,
      path: cookie.path,
      sameSite: cookie.sameSite,
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
    }));
  const { logoutObserved, lateAdminSuccessResponses } = getLateAdminSuccessResponses(responseEvents);

  if (
    !logoutObserved ||
    result.meStatus !== 401 ||
    postIdleMeStatus !== 401 ||
    rememberCookies.length > 0 ||
    lateAdminSuccessResponses.length > 0
  ) {
    console.log(JSON.stringify({
      browser: browserName,
      cycle,
      event: 'admin_session_not_durable_after_logout',
      immediateMeStatus: result.meStatus,
      postIdleMeStatus,
      rememberCookies,
      sessionCookies,
      logoutSetCookies,
      logoutObserved,
      lateAdminSuccessResponses,
      recentAuthCookieResponses: cookieEvents.filter((event) => event.cookies.length > 0).slice(-30),
    }));
    throw new Error(
      `${browserName} cycle ${cycle}: logout was not durable after in-flight Admin responses (logoutObserved=${logoutObserved}, immediateMe=${result.meStatus}, postIdleMe=${postIdleMeStatus}, rememberCookies=${rememberCookies.length}, lateAdminSuccesses=${lateAdminSuccessResponses.length}).`,
    );
  }
}
async function runBrowser(browserName, browserType) {
  const browser = await browserType.launch({ headless: true });
  const context = await browser.newContext();
  const pageErrors = [];
  let me401Count = 0;
  let me200Count = 0;

  try {
    for (let cycle = 1; cycle <= cycles; cycle += 1) {
      // Use a fresh document for each cycle. Logout is intentionally performed
      // through the real same-origin API; closing the page also clears any
      // stale in-memory SPA auth state before the next protected-route entry.
      const page = await context.newPage();
      const cookieEvents = [];
      const responseEvents = [];
      page.on('response', (response) => {
        const path = new URL(response.url()).pathname;
        const method = response.request().method();
        if (path.startsWith('/api/v1/admin/') || (path === '/api/v1/auth/logout' && method === 'POST')) {
          responseEvents.push({ path, method, status: response.status() });
        }
      });
      page.on('response', async (response) => {
        const headers = await response.headersArray().catch(() => []);
        const cookies = headers
          .filter((header) => header.name.toLowerCase() === 'set-cookie')
          .map((header) => safeCookieMetadata(header.value))
          .filter((cookie) => cookie.name.startsWith('remember_web_') || cookie.name.toLowerCase().includes('session'));
        if (cookies.length > 0) {
          cookieEvents.push({
            path: new URL(response.url()).pathname,
            status: response.status(),
            cookies,
          });
        }
      });
      page.on('pageerror', () => pageErrors.push('uncaught-page-error'));
      page.on('response', (response) => {
        if (!response.url().includes('/api/v1/me')) return;
        if (response.status() === 401) me401Count += 1;
        if (response.status() === 200) me200Count += 1;
      });

      try {
        await login(page, browserName, cycle);
        await logoutThroughSameOrigin(page, browserName, cycle, cookieEvents, responseEvents);
      } finally {
        await page.close();
      }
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
