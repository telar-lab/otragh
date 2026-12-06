import { chromium, firefox } from 'playwright';

const baseUrlValue = process.env.STAGING_BASE_URL || 'https://dev.otragh3.ir';
const baseUrl = baseUrlValue.endsWith('/') ? baseUrlValue.slice(0, -1) : baseUrlValue;
const usernameInput = process.env.STAGING_ADMIN_USERNAME;
const passwordInput = process.env.STAGING_ADMIN_PASSWORD;
const iterations = Number(process.env.STAGING_AUTH_SMOKE_ITERATIONS || 20);
const browserName = process.env.STAGING_AUTH_BROWSER || 'chromium';
const browserType = browserName === 'firefox' ? firefox : browserName === 'chromium' ? chromium : null;

// Match the production AuthModal behavior: the visible admin phone/trigger is
// resolved to the backend account username "admin" before the API request.
// GitHub Actions secrets are intentionally allowed to contain the same value
// the operator types into the sign-in form (for example 09117400281).
function resolveAdminLoginUsername(raw) {
  const ascii = String(raw ?? '').replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 && code <= 0x06f9 ? code - 0x06f0 : code - 0x0660);
  });
  const normalized = ascii.trim().toLocaleLowerCase();
  const digits = [...ascii].filter((char) => char >= '0' && char <= '9').join('');
  const normalizedPhone = digits.startsWith('00989') && digits.length === 14
    ? `0${digits.slice(4)}`
    : digits.startsWith('989') && digits.length === 12
      ? `0${digits.slice(2)}`
      : digits.startsWith('9') && digits.length === 10
        ? `0${digits}`
        : digits;

  if (normalized === 'admin' || normalized === 'ادمین' || normalizedPhone === '09117400281') {
    return 'admin';
  }

  return normalized || 'admin';
}

const normalizationCases = [
  ['admin', 'admin'],
  [' ADMIN ', 'admin'],
  ['ادمین', 'admin'],
  ['09117400281', 'admin'],
  ['۰۹۱۱۷۴۰۰۲۸۱', 'admin'],
  ['+989117400281', 'admin'],
  ['989117400281', 'admin'],
  ['00989117400281', 'admin'],
  ['9117400281', 'admin'],
];
for (const [input, expected] of normalizationCases) {
  if (resolveAdminLoginUsername(input) !== expected) {
    throw new Error('Admin login identifier normalization self-check failed.');
  }
}

const username = usernameInput ? resolveAdminLoginUsername(usernameInput) : '';
// The actual sign-in form trims the password before calling adminLogin().
const password = typeof passwordInput === 'string' ? passwordInput.trim() : '';

if (!username || !password) {
  console.error('Missing required GitHub Actions secrets: STAGING_ADMIN_USERNAME and STAGING_ADMIN_PASSWORD.');
  process.exit(2);
}
if (!browserType) {
  console.error('STAGING_AUTH_BROWSER must be chromium or firefox.');
  process.exit(2);
}
if (!Number.isInteger(iterations) || iterations < 1 || iterations > 30) {
  console.error('STAGING_AUTH_SMOKE_ITERATIONS must be an integer from 1 to 30.');
  process.exit(2);
}

const browser = await browserType.launch({ headless: true });
const failures = [];

try {
  for (let attempt = 1; attempt <= iterations; attempt += 1) {
    // Stay below the Staging API (120/min) and Admin login (10/min) rate limits.
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, 8000));
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

      const result = await page.evaluate(async ({ username, password }) => {
        const cookieValue = (name) => {
          const prefix = name + '=';
          const item = document.cookie.split('; ').find((part) => part.startsWith(prefix));
          return item ? decodeURIComponent(item.slice(prefix.length)) : null;
        };

        const csrf = async () => {
          const response = await fetch('/sanctum/csrf-cookie', {
            method: 'GET',
            credentials: 'same-origin',
            headers: { Accept: 'application/json' },
          });
          return { status: response.status, token: cookieValue('XSRF-TOKEN') };
        };

        const request = async (path, init = {}) => fetch(path, {
          ...init,
          credentials: 'same-origin',
          headers: { Accept: 'application/json', ...(init.headers || {}) },
        });

        const csrfBeforeLogin = await csrf();
        if (csrfBeforeLogin.status !== 204 || !csrfBeforeLogin.token) {
          return { step: 'csrf-before-login', status: csrfBeforeLogin.status, tokenPresent: Boolean(csrfBeforeLogin.token) };
        }

        const login = await request('/api/v1/auth/admin/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': csrfBeforeLogin.token,
          },
          body: JSON.stringify({ username, password, remember: true }),
        });
        if (login.status !== 200) {
          // Read only structured, non-secret diagnostics. Never log response bodies,
          // submitted credentials, cookies, CSRF values, or session identifiers.
          let diagnostic = { responseType: login.headers.get('content-type') || 'unknown' };
          try {
            const body = await login.clone().json();
            const error = body?.error && typeof body.error === 'object' ? body.error : {};
            const code = error.code ?? body?.error_code ?? body?.code ?? body?.data?.code ?? null;
            const errorMaps = [
              body?.errors,
              error?.errors,
              error?.details,
              body?.data?.errors,
            ];
            const validationFields = [...new Set(errorMaps.flatMap((item) =>
              item && typeof item === 'object' && !Array.isArray(item) ? Object.keys(item) : []
            ))].filter((field) => /^[a-zA-Z0-9_.-]{1,64}$/.test(field)).slice(0, 20);
            diagnostic = {
              responseType: 'json',
              ...(typeof code === 'string' ? { errorCode: code.slice(0, 80) } : {}),
              ...(validationFields.length ? { validationFields } : {}),
            };
          } catch {
            // Non-JSON bodies are intentionally not logged.
          }
          return {
            step: 'login',
            status: login.status,
            requestId: login.headers.get('X-Request-Id'),
            ...diagnostic,
          };
        }

        const me = await request('/api/v1/me');
        if (me.status !== 200) {
          return { step: 'me-after-login', status: me.status, requestId: me.headers.get('X-Request-Id') };
        }
        const meBody = await me.json();
        const role = meBody?.data?.role ?? meBody?.data?.user?.role;
        if (role !== 'admin') {
          return { step: 'me-role', status: me.status, role: role ?? null, requestId: me.headers.get('X-Request-Id') };
        }

        const dashboard = await request('/api/v1/admin/dashboard?range=all');
        if (dashboard.status !== 200) {
          return { step: 'admin-dashboard', status: dashboard.status, requestId: dashboard.headers.get('X-Request-Id') };
        }

        return { step: 'dashboard-ready', status: 200 };
      }, { username, password });

      // page.reload() is a Playwright operation and must run outside page.evaluate().
      let finalResult = result;
      if (result.step === 'dashboard-ready') {
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
        finalResult = await page.evaluate(async () => {
          const cookieValue = (name) => {
            const prefix = name + '=';
            const item = document.cookie.split('; ').find((part) => part.startsWith(prefix));
            return item ? decodeURIComponent(item.slice(prefix.length)) : null;
          };

          const csrf = async () => {
            const response = await fetch('/sanctum/csrf-cookie', {
              method: 'GET',
              credentials: 'same-origin',
              headers: { Accept: 'application/json' },
            });
            return { status: response.status, token: cookieValue('XSRF-TOKEN') };
          };

          const request = async (path, init = {}) => fetch(path, {
            ...init,
            credentials: 'same-origin',
            headers: { Accept: 'application/json', ...(init.headers || {}) },
          });

          const meAfterReload = await request('/api/v1/me');
          if (meAfterReload.status !== 200) {
            return { step: 'me-after-reload', status: meAfterReload.status, requestId: meAfterReload.headers.get('X-Request-Id') };
          }
          const meBody = await meAfterReload.json();
          const role = meBody?.data?.role ?? meBody?.data?.user?.role;
          if (role !== 'admin') {
            return { step: 'me-role-after-reload', status: meAfterReload.status, role: role ?? null };
          }

          const csrfBeforeLogout = await csrf();
          if (csrfBeforeLogout.status !== 204 || !csrfBeforeLogout.token) {
            return { step: 'csrf-before-logout', status: csrfBeforeLogout.status, tokenPresent: Boolean(csrfBeforeLogout.token) };
          }

          const logout = await request('/api/v1/auth/logout', {
            method: 'POST',
            headers: { 'X-XSRF-TOKEN': csrfBeforeLogout.token },
          });
          if (logout.status !== 200) {
            return { step: 'logout', status: logout.status, requestId: logout.headers.get('X-Request-Id') };
          }

          const meAfterLogout = await request('/api/v1/me');
          if (meAfterLogout.status !== 401) {
            return { step: 'me-after-logout', status: meAfterLogout.status, requestId: meAfterLogout.headers.get('X-Request-Id') };
          }

          return { step: 'complete', status: 200 };
        });
      }

      if (finalResult.step !== 'complete') {
        failures.push({ attempt, ...finalResult });
        console.error(JSON.stringify({ attempt, ...finalResult }));
        if (finalResult.step === 'login') break;
        continue;
      }

      console.log(JSON.stringify({ attempt, result: 'passed' }));
    } catch {
      failures.push({ attempt, step: 'browser-or-network-error' });
      console.error(JSON.stringify({ attempt, step: 'browser-or-network-error' }));
      continue;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(`Staging Admin auth smoke failed: ${failures.length} failure(s).`);
  process.exit(1);
}

console.log(`Staging Admin auth smoke passed in ${browserName}: ${iterations} independent login/session/logout cycles.`);
