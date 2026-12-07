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
        .map((node) => (node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120)),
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
        .map((node) => (node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 180))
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

/**
 * Regression for the main-Firefox-profile failure: a saved login is auto-filled
 * into the identifier field without any input event, so the React state stayed
 * empty while the field looked filled and the Admin password step never opened.
 * The form must trust the visible field value instead of component state.
 */
async function loginWithSilentIdentifierAutofill(page, browserName) {
  const navigationResponse = await page.goto(`${baseUrl}/admin`, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });

  const usernameField = page.locator('input[name="username"]');
  await usernameField.waitFor({ state: 'visible', timeout: 45000 });

  // Same effect as a password-manager fill: the DOM node changes, no events fire.
  await usernameField.evaluate((node, value) => {
    node.value = value;
  }, username);

  const signInForm = page.locator('form').filter({ has: usernameField });
  await signInForm.locator('button[type="submit"]').click();

  const passwordField = page.locator('input[name="password"]');
  try {
    await passwordField.waitFor({ state: 'visible', timeout: 15000 });
  } catch {
    console.log(JSON.stringify({
      browser: browserName,
      event: 'autofilled_identifier_did_not_open_admin_password_step',
      navigationStatus: navigationResponse?.status() ?? null,
      path: await page.evaluate(() => window.location.pathname).catch(() => null),
    }));
    throw new Error(
      `${browserName}: an auto-filled Admin identifier did not open the Admin password step.`,
    );
  }

  await passwordField.fill(password);
  const loginResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/v1/auth/admin/login'),
    { timeout: 30000 },
  );
  await signInForm.locator('button[type="submit"]').click();
  const loginResponse = await loginResponsePromise;

  if (loginResponse.status() !== 200) {
    const responseBody = await loginResponse.text().catch(() => '');
    let responseCode = 'unavailable';
    try {
      responseCode = JSON.parse(responseBody)?.code || responseCode;
    } catch {
      // Never emit response bodies: they can contain sensitive server details.
    }
    throw new Error(
      `${browserName}: login after an auto-filled identifier returned HTTP ${loginResponse.status()} (code=${responseCode}).`,
    );
  }

  await page.waitForResponse(
    (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
    { timeout: 30000 },
  );
  await usernameField.waitFor({ state: 'detached', timeout: 15000 });

  console.log(JSON.stringify({
    browser: browserName,
    event: 'autofilled_identifier_login_passed',
    loginStatus: loginResponse.status(),
  }));

  await logoutThroughAdminUi(page, browserName, 'autofill');
}

async function logoutThroughAdminUi(page, browserName, cycle) {
  const logoutButton = page.getByRole('button', { name: 'خروج از پنل مدیریت' });
  await logoutButton.waitFor({ state: 'visible', timeout: 15000 });

  const logoutResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/v1/auth/logout') && response.request().method() === 'POST',
    { timeout: 30000 },
  );

  // Exercise the real Admin UI logout path. The frontend must drain pending
  // same-origin API responses before sending this request.
  await logoutButton.click();

  const logoutResponse = await logoutResponsePromise;
  const logoutSetCookies = (await logoutResponse.headersArray())
    .filter((header) => header.name.toLowerCase() === 'set-cookie')
    .map((header) => safeCookieMetadata(header.value))
    .filter((cookie) => cookie.name.startsWith('remember_web_'));

  if (logoutResponse.status() !== 200) {
    console.log(JSON.stringify({
      browser: browserName,
      cycle,
      event: 'logout_endpoint_failed',
      logoutStatus: logoutResponse.status(),
    }));
    throw new Error(
      `${browserName} cycle ${cycle}: UI logout returned HTTP ${logoutResponse.status()}.`,
    );
  }

  const immediateMeStatus = await page.evaluate(async () => {
    const response = await fetch('/api/v1/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.status;
  });

  if (immediateMeStatus !== 401) {
    console.log(JSON.stringify({
      browser: browserName,
      cycle,
      event: 'immediate_logout_confirmation_failed',
      immediateMeStatus,
      logoutSetCookies,
    }));
    throw new Error(
      `${browserName} cycle ${cycle}: /api/v1/me returned ${immediateMeStatus} immediately after UI logout.`,
    );
  }

  return { immediateMeStatus, logoutSetCookies };
}

async function runBrowser(browserName, browserType) {
  const browser = await browserType.launch({ headless: true });
  const context = await browser.newContext();
  const pageErrors = [];
  let me401Count = 0;
  let me200Count = 0;

  const attachDiagnostics = (page) => {
    const cookieEvents = [];
    const responseEvents = [];
    const requestStartedAt = new WeakMap();

    page.on('request', (request) => {
      requestStartedAt.set(request, Date.now());
    });
    page.on('response', (response) => {
      const path = new URL(response.url()).pathname;
      const request = response.request();
      const method = request.method();
      if (path.startsWith('/api/v1/admin/') || (path === '/api/v1/auth/logout' && method === 'POST')) {
        responseEvents.push({
          path,
          method,
          status: response.status(),
          startedAt: requestStartedAt.get(request),
          receivedAt: Date.now(),
        });
      }
    });
    page.on('response', async (response) => {
      const receivedAt = Date.now();
      const request = response.request();
      const startedAt = requestStartedAt.get(request);
      const headers = await response.headersArray().catch(() => []);
      const cookies = headers
        .filter((header) => header.name.toLowerCase() === 'set-cookie')
        .map((header) => safeCookieMetadata(header.value))
        .filter((cookie) => cookie.name.startsWith('remember_web_') || cookie.name.toLowerCase().includes('session'));
      if (cookies.length > 0) {
        cookieEvents.push({
          path: new URL(response.url()).pathname,
          status: response.status(),
          startedAt,
          receivedAt,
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

    return { cookieEvents, responseEvents };
  };

  try {
    let page = await context.newPage();
    let diagnostics = attachDiagnostics(page);
    await login(page, browserName, 1);

    for (let cycle = 1; cycle <= cycles; cycle += 1) {
      const logoutResult = await logoutThroughAdminUi(page, browserName, cycle);

      if (cycle < cycles) {
        // Keep the just-logged-out page alive while the next page logs in.
        // This lets any late response from the old document race against the
        // new session cookie instead of being hidden by closing the page.
        const nextPage = await context.newPage();
        const nextDiagnostics = attachDiagnostics(nextPage);
        await login(nextPage, browserName, cycle + 1);

        await page.waitForTimeout(1200);
        const { logoutObserved, lateAdminSuccessResponses, lateAdminCookieResponses } =
          getLateAdminSuccessResponses(diagnostics.responseEvents, diagnostics.cookieEvents);
        const postLoginMeStatus = await nextPage.evaluate(async () => {
          const response = await fetch('/api/v1/me', {
            method: 'GET',
            credentials: 'same-origin',
            headers: { Accept: 'application/json' },
            cache: 'no-store',
          });
          return response.status;
        });

        if (
          !logoutObserved ||
          lateAdminSuccessResponses.length > 0 ||
          lateAdminCookieResponses.length > 0 ||
          postLoginMeStatus !== 200
        ) {
          const browserCookies = await context.cookies(baseUrl);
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
          console.log(JSON.stringify({
            browser: browserName,
            cycle,
            event: 'subsequent_login_not_stable_after_ui_logout',
            immediateMeStatus: logoutResult.immediateMeStatus,
            postLoginMeStatus,
            logoutSetCookies: logoutResult.logoutSetCookies,
            sessionCookies,
            logoutObserved,
            lateAdminSuccessResponses,
            lateAdminCookieResponses,
            recentAuthCookieResponses: diagnostics.cookieEvents.filter((event) => event.cookies.length > 0).slice(-30),
          }));
          throw new Error(
            `${browserName} cycle ${cycle}: subsequent login was not stable after UI logout (logoutObserved=${logoutObserved}, postLoginMe=${postLoginMeStatus}, lateAdminSuccesses=${lateAdminSuccessResponses.length}, lateAdminCookieResponses=${lateAdminCookieResponses.length}).`,
          );
        }

        await page.close();
        page = nextPage;
        diagnostics = nextDiagnostics;
      } else {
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

        const browserCookies = await context.cookies(baseUrl);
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
        const { logoutObserved, lateAdminSuccessResponses, lateAdminCookieResponses } =
          getLateAdminSuccessResponses(diagnostics.responseEvents, diagnostics.cookieEvents);

        if (
          !logoutObserved ||
          postIdleMeStatus !== 401 ||
          rememberCookies.length > 0 ||
          lateAdminSuccessResponses.length > 0 ||
          lateAdminCookieResponses.length > 0
        ) {
          console.log(JSON.stringify({
            browser: browserName,
            cycle,
            event: 'admin_session_not_durable_after_ui_logout',
            immediateMeStatus: logoutResult.immediateMeStatus,
            postIdleMeStatus,
            rememberCookies,
            sessionCookies,
            logoutSetCookies: logoutResult.logoutSetCookies,
            logoutObserved,
            lateAdminSuccessResponses,
            lateAdminCookieResponses,
            recentAuthCookieResponses: diagnostics.cookieEvents.filter((event) => event.cookies.length > 0).slice(-30),
          }));
          throw new Error(
            `${browserName} cycle ${cycle}: UI logout was not durable after pending API responses (logoutObserved=${logoutObserved}, postIdleMe=${postIdleMeStatus}, rememberCookies=${rememberCookies.length}, lateAdminSuccesses=${lateAdminSuccessResponses.length}, lateAdminCookieResponses=${lateAdminCookieResponses.length}).`,
          );
        }

        await page.close();
      }

      // One extra cycle per browser: the Admin identifier arrives through the
      // DOM only, exactly like a Firefox main-profile password-manager fill.
      if (cycle === cycles) {
        const autofillPage = await context.newPage();
        try {
          await loginWithSilentIdentifierAutofill(autofillPage, browserName);
        } finally {
          await autofillPage.close();
        }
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
