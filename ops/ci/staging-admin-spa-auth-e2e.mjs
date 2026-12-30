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


async function openAdminTableRegion(page, { mobile, buttonName, regionLabel }) {
  if (mobile) {
    const menuToggle = page.getByRole('button', { name: 'منوی مدیریت' });
    await menuToggle.waitFor({ state: 'visible', timeout: 10000 });
    await menuToggle.click();
  }

  // Scope to the sidebar navigation so an already-open workspace tab with the
  // same name (or its close button) cannot make the locator ambiguous.
  const navButton = page.getByRole('navigation').getByRole('button', { name: buttonName, exact: true }).first();
  await navButton.waitFor({ state: 'visible', timeout: 10000 });
  await navButton.click();

  const region = page.locator(`[role="region"][aria-label="${regionLabel}"]`);
  await region.waitFor({ state: 'visible', timeout: 20000 });
  await region.scrollIntoViewIfNeeded();
  return region;
}

async function verifyAdminTableScroller(page, browserName, viewportName, options) {
  const region = await openAdminTableRegion(page, options);
  await region.evaluate(async (element) => {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      if (element.querySelectorAll('tbody tr').length > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });

  // DOM-only fixture: create horizontal and document-level vertical overflow
  // without creating or changing any Staging business records.
  await region.evaluate((element) => {
    const table = element.querySelector('table');
    if (!table) throw new Error('Admin table scroller does not contain a table.');
    const body = table.tBodies[0] || table.createTBody();
    const columns = Math.max(12, table.tHead?.rows[0]?.cells.length || 12);
    for (let rowIndex = 0; rowIndex < 80; rowIndex += 1) {
      const row = document.createElement('tr');
      row.dataset.e2eScrollFixture = 'true';
      for (let columnIndex = 0; columnIndex < columns; columnIndex += 1) {
        const cell = document.createElement('td');
        cell.className = 'p-4';
        cell.style.minWidth = '160px';
        cell.textContent = `fixture-${rowIndex}-${columnIndex}`;
        row.appendChild(cell);
      }
      body.appendChild(row);
    }
  });

  const geometry = await region.evaluate((element) => {
    const style = getComputedStyle(element);
    const header = element.querySelector('thead th');
    return {
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      overflowY: style.overflowY,
      maxHeight: style.maxHeight,
      touchAction: style.touchAction,
      headerPosition: header ? getComputedStyle(header).position : null,
    };
  });
  if (geometry.scrollWidth <= geometry.clientWidth) {
    throw new Error(`${browserName}/${viewportName}: ${options.regionLabel} has no horizontal overflow.`);
  }
  // CSS computes overflow-y: visible to auto when overflow-x is auto (CSS Overflow
  // axis coupling). That computed value alone does not create a nested scroller:
  // the region must have no constrained max-height and no vertical overflow.
  if (geometry.scrollHeight > geometry.clientHeight + 1 || geometry.maxHeight !== 'none') {
    throw new Error(
      `${browserName}/${viewportName}: ${options.regionLabel} creates a constrained vertical scroller `
      + `(scrollHeight=${geometry.scrollHeight}, clientHeight=${geometry.clientHeight}, overflowY=${geometry.overflowY}, maxHeight=${geometry.maxHeight}).`,
    );
  }
  if (geometry.headerPosition !== 'static') {
    throw new Error(`${browserName}/${viewportName}: table header must follow document scrolling, not remain sticky.`);
  }
  if (options.mobile && !geometry.touchAction.includes('pan-x')) {
    throw new Error(`${browserName}/${viewportName}: table does not expose native horizontal touch panning.`);
  }

  const topScrollbar = region.locator('xpath=..').locator('.admin-table-top-scroll');
  const topGeometry = await topScrollbar.evaluate((bar, element) => ({
    above: bar.getBoundingClientRect().bottom <= element.getBoundingClientRect().top + 1,
    scrollable: bar.scrollWidth > bar.clientWidth,
  }), await region.elementHandle());
  if (!topGeometry.above || !topGeometry.scrollable) {
    throw new Error(`${browserName}/${viewportName}: top horizontal scrollbar is missing or not scrollable.`);
  }

  await region.evaluate((element) => { element.scrollLeft = 0; });
  const regionBox = await region.boundingBox();
  if (!regionBox) throw new Error(`${browserName}/${viewportName}: table region has no bounding box.`);
  const startX = regionBox.x + Math.min(regionBox.width - 30, Math.max(30, regionBox.width * 0.75));
  const pointY = regionBox.y + Math.min(60, Math.max(20, regionBox.height / 2));

  if (options.mobile) {
    if (browserName !== 'chromium') throw new Error('Touch drag validation is configured for Chromium mobile only.');
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: startX, y: pointY, id: 1 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x: startX - 180, y: pointY, id: 1 }],
    });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await session.detach();
  } else if (browserName === 'firefox') {
    // Firefox does not consistently synthesize native overflow panning from
    // mouse drag events. Exercise its real horizontal wheel path instead;
    // Chromium desktop retains pointer-drag coverage and Chromium mobile
    // above retains CDP touch-drag coverage.
    await page.mouse.move(startX, pointY);
    await page.mouse.wheel(-500, 0);
  } else {
    await page.mouse.move(startX, pointY);
    await page.mouse.down();
    await page.mouse.move(startX - 180, pointY, { steps: 8 });
    await page.mouse.up();
  }
  await page.waitForTimeout(150);
  const horizontal = await region.evaluate((element) => ({
    left: Math.abs(element.scrollLeft),
    top: element.scrollTop,
  }));
  if (horizontal.left <= 0) {
    throw new Error(`${browserName}/${viewportName}: horizontal drag did not pan ${options.regionLabel}.`);
  }
  const synced = await topScrollbar.evaluate((bar, element) => Math.abs(bar.scrollLeft - element.scrollLeft), await region.elementHandle());
  if (synced > 1) {
    throw new Error(`${browserName}/${viewportName}: top horizontal scrollbar is out of sync after drag.`);
  }

  // The Admin shell uses its <main> element as the page-level vertical
  // scroller (max-h-screen + overflow-y-auto). Vertical input over a table
  // must move that shell, never the horizontally scrollable table region.
  const pageScroller = page.locator('main').first();
  const pageScrollBefore = await pageScroller.evaluate((element) => {
    element.scrollTop = 0;
    return { top: element.scrollTop, height: element.scrollHeight, client: element.clientHeight };
  });
  if (pageScrollBefore.height <= pageScrollBefore.client) {
    throw new Error(
      `${browserName}/${viewportName}: Admin page shell has no vertical overflow `
      + `(scrollHeight=${pageScrollBefore.height}, clientHeight=${pageScrollBefore.client}).`,
    );
  }
  // Resetting the page shell above can move the table out of the viewport;
  // reacquire its live geometry before dispatching the wheel event.
  await region.scrollIntoViewIfNeeded();
  const verticalRegionBox = await region.boundingBox();
  if (!verticalRegionBox) {
    throw new Error(`${browserName}/${viewportName}: table region has no vertical-test bounding box.`);
  }
  await page.mouse.move(
    verticalRegionBox.x + Math.min(50, verticalRegionBox.width / 2),
    verticalRegionBox.y + Math.min(90, verticalRegionBox.height / 2),
  );
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(150);
  const vertical = await page.evaluate(() => ({
    page: document.querySelector('main')?.scrollTop ?? 0,
    root: document.scrollingElement?.scrollTop ?? 0,
    nested: [...document.querySelectorAll('.admin-data-table-scroll')].map((element) => element.scrollTop),
  }));
  if (vertical.page <= pageScrollBefore.top || vertical.nested.some((top) => top !== 0)) {
    throw new Error(
      `${browserName}/${viewportName}: vertical wheel did not scroll the Admin page shell exclusively `
      + `(page=${vertical.page}, root=${vertical.root}, nested=${JSON.stringify(vertical.nested)}).`,
    );
  }

  console.log(JSON.stringify({
    browser: browserName,
    viewport: viewportName,
    region: options.regionLabel,
    result: 'passed',
    horizontalOverflow: true,
    nativeHorizontalDrag: true,
    topScrollbarSynced: true,
    documentVerticalScroll: true,
    noNestedVerticalScroll: true,
    nonStickyHeader: true,
  }));
}
async function verifyWorkspaceTabNavigation(page, name) {
  const readState = () => page.evaluate(() => ({
    path: window.location.pathname,
    notFound: document.body.innerText.includes('صفحه موردنظر پیدا نشد'),
    tabs: [...document.querySelectorAll('[role="tab"]')].map((tab) => (tab.textContent || '').trim()),
    active: (document.querySelector('[role="tab"][aria-selected="true"]')?.textContent || '').trim(),
  }));
  const assertSafe = (state, step) => {
    if (state.notFound) {
      throw new Error(`${name}/${step}: navigation landed on the SPA 404 page at ${state.path}.`);
    }
    if (!/^\/admin(?:\/[a-z]+)?$/.test(state.path)) {
      throw new Error(`${name}/${step}: navigation produced invalid Admin path ${state.path}.`);
    }
  };

  await page.evaluate(() => {
    const button = [...document.querySelectorAll('aside button')].find((item) => item.textContent?.includes('ثبت سفارش جدید'));
    if (!button) throw new Error('POS sidebar button not found.');
    button.click();
  });
  await page.waitForFunction(() => window.location.pathname === '/admin/pos', null, { timeout: 15000 });
  assertSafe(await readState(), 'open pos');

  for (let attempt = 0; attempt < 2; attempt += 1) {
    await page.evaluate(() => {
      const plus = [...document.querySelectorAll('button')].find((item) => (item.getAttribute('aria-label') || '').includes('باز کردن بخش در تب جدید'));
      if (!plus) throw new Error('New workspace tab button not found.');
      plus.click();
    });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const item = [...document.querySelectorAll('button')].find((candidate) => (candidate.textContent || '').trim().startsWith('ثبت سفارش جدید (POS)') && candidate.closest('.absolute'));
      if (!item) throw new Error('POS picker item not found.');
      item.click();
    });
    await page.waitForTimeout(400);
  }

  let state = await readState();
  assertSafe(state, 'open duplicate pos tabs');
  const posLabels = state.tabs.filter((label) => label.includes('ثبت سفارش جدید'));
  if (posLabels.length < 3) {
    throw new Error(`${name}: expected three independent POS workspace tabs, saw ${JSON.stringify(state.tabs)}.`);
  }

  for (const filter of ['داشبورد و گزارشات', '(۲)', '(۱)']) {
    await page.evaluate((needle) => {
      const tab = [...document.querySelectorAll('[role="tab"]')].find((candidate) => (candidate.textContent || '').includes(needle));
      if (!tab) throw new Error(`Workspace tab not found: ${needle}`);
      const button = tab.querySelector('button');
      if (!button) throw new Error(`Workspace tab button not found: ${needle}`);
      button.click();
    }, filter);
    await page.waitForTimeout(400);
    state = await readState();
    assertSafe(state, `switch tab ${filter}`);
    if (!state.active.includes(filter === 'داشبورد و گزارشات' ? filter : filter)) {
      throw new Error(`${name}: clicking workspace tab ${filter} did not activate it; active=${state.active}.`);
    }
  }

  // Refresh while the second POS instance is active. The complete tab
  // registry and active instance must survive the reload in the same session.
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((candidate) => (candidate.textContent || '').includes('(۲)'));
    const button = tab?.querySelector('button');
    if (!button) throw new Error('Second POS workspace tab was not found before refresh.');
    button.click();
  });
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll('[role="tab"]').length >= 3, null, { timeout: 20000 });
  state = await readState();
  assertSafe(state, 'restore workspace after refresh');
  const restoredPosLabels = state.tabs.filter((label) => label.includes('ثبت سفارش جدید'));
  if (restoredPosLabels.length < 3 || !state.active.includes('(۲)')) {
    throw new Error(
      `${name}: workspace tabs/active POS instance did not survive refresh; tabs=${JSON.stringify(state.tabs)}, active=${state.active}.`,
    );
  }

  // Close the temporary POS tabs so later checks start from the dashboard only.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const closed = await page.evaluate(() => {
      const close = [...document.querySelectorAll('button')].find((item) => (item.getAttribute('aria-label') || '').startsWith('بستن تب ثبت سفارش جدید'));
      if (!close) return false;
      close.click();
      return true;
    });
    if (!closed) break;
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => { window.history.replaceState({}, '', '/admin'); });

  console.log(JSON.stringify({
    browser: name,
    workspaceTabs: 'passed',
    independentPosTabs: 3,
    stripTabSwitchingWithout404: true,
  }));
}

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

    await verifyWorkspaceTabNavigation(page, name);

    // Exercise both affected tables with deterministic DOM-only rows. The
    // proposed SPA is used with the read-only Staging API; no business data is written.
    await page.setViewportSize({ width: 1024, height: 768 });
    await verifyAdminTableScroller(page, name, 'desktop', {
      mobile: false,
      buttonName: 'مدیریت مشتریان',
      regionLabel: 'فهرست مشتریان',
    });
    await verifyAdminTableScroller(page, name, 'desktop', {
      mobile: false,
      buttonName: 'سوابق و فیلتر فروش',
      regionLabel: 'سوابق فروش و فاکتورها',
    });

    if (name === 'chromium') {
      await page.setViewportSize({ width: 390, height: 844 });
      await verifyAdminTableScroller(page, name, 'mobile-viewport', {
        mobile: true,
        buttonName: 'مدیریت مشتریان',
        regionLabel: 'فهرست مشتریان',
      });
      await verifyAdminTableScroller(page, name, 'mobile-viewport', {
        mobile: true,
        buttonName: 'سوابق و فیلتر فروش',
        regionLabel: 'سوابق فروش و فاکتورها',
      });
    }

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

    // The table checks above end on a section route (for example
    // /admin/history). The reload below must boot the Admin root, which is the
    // view that fetches the dashboard.
    await page.evaluate(() => { window.history.replaceState({}, '', '/admin'); });

    // Attach the waiter before reload so a fast retry cannot finish before
    // the listener starts (seen with Firefox against Staging).
    const recoveryTrace = [];
    const recordResponse = (response) => {
      const url = response.url();
      if (url.includes('/api/v1/') || url.includes('/sanctum/')) {
        recoveryTrace.push(`${response.status()} ${new URL(url).pathname}`);
      }
    };
    const recordFailed = (request) => {
      const url = request.url();
      if (url.includes('/api/v1/') || url.includes('/sanctum/')) {
        recoveryTrace.push(`FAILED ${new URL(url).pathname} ${request.failure()?.errorText ?? ''}`);
      }
    };
    page.on('response', recordResponse);
    page.on('requestfailed', recordFailed);
    const dashboardResponse = page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
      { timeout: 30000 },
    );
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    try {
      await dashboardResponse;
    } catch (error) {
      const bodyText = await page.locator('body').innerText({ timeout: 2000 }).catch(() => '');
      throw new Error(
        `${name}: dashboard 200 did not arrive after transient /me 401 ` +
          `(path=${new URL(page.url()).pathname}, meRequests=${meRequestCount}, injected401=${injected401}, ` +
          `trace=${JSON.stringify(recoveryTrace)}, pageErrors=${JSON.stringify(pageErrors)}, body=${JSON.stringify(bodyText.slice(0, 200))}).`,
        { cause: error },
      );
    } finally {
      page.off('response', recordResponse);
      page.off('requestfailed', recordFailed);
    }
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
