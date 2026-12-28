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
  // Wait for the first real data row so a late initial render cannot wipe the
  // deterministic fixture rows while the scroll checks run.
  await region.evaluate(async (element, label) => {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const rows = element.querySelectorAll('tbody tr:not([data-e2e-scroll-fixture="true"])');
      if (rows.length > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }, options.regionLabel);
  let fixtureCount = 0;
  for (let attempt = 0; attempt < 4 && fixtureCount < 80; attempt += 1) {
    await region.evaluate((element) => {
      const table = element.querySelector('table');
      if (!table) throw new Error('Admin table scroller does not contain a table.');
      const body = table.tBodies[0] || table.createTBody();
      const columnCount = Math.max(1, table.tHead?.rows[0]?.cells.length || 9);

      // Deterministic DOM-only fixture: create enough rows to exercise real
      // browser overflow without creating or changing any Staging records.
      for (let rowIndex = 0; rowIndex < 80; rowIndex += 1) {
        const row = document.createElement('tr');
        row.dataset.e2eScrollFixture = 'true';
        for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
          const cell = document.createElement('td');
          cell.className = 'p-4';
          cell.textContent = `fixture-${rowIndex}-${columnIndex}`;
          row.appendChild(cell);
        }
        body.appendChild(row);
      }
    });
    await page.waitForTimeout(150);
    fixtureCount = await region.evaluate((element) =>
      element.querySelectorAll('tr[data-e2e-scroll-fixture="true"]').length,
    );
  }
  if (fixtureCount < 80) {
    throw new Error(`${browserName}/${viewportName}: ${options.regionLabel} fixture rows were replaced before scrolling checks.`);
  }

  const initial = await region.evaluate((element) => {
    element.scrollTop = 0;
    element.scrollLeft = 0;
    const rect = element.getBoundingClientRect();
    return {
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  });

  if (initial.scrollWidth <= initial.clientWidth) {
    throw new Error(`${browserName}/${viewportName}: ${options.regionLabel} has no horizontal overflow.`);
  }
  if (initial.scrollHeight <= initial.clientHeight) {
    throw new Error(`${browserName}/${viewportName}: ${options.regionLabel} has no vertical overflow.`);
  }

  await region.focus();
  await region.press('ArrowDown');
  // Let the browser apply the keyboard scroll before reading scrollTop.
  await region.evaluate(async (element) => {
    const deadline = Date.now() + 1000;
    while (Date.now() < deadline && element.scrollTop <= 0) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  });
  const keyboard = await region.evaluate((element) => ({
    scrollTop: element.scrollTop,
    focused: document.activeElement === element,
    activeTag: document.activeElement?.tagName ?? null,
    activeLabel: document.activeElement?.getAttribute('aria-label') ?? null,
    fixtures: element.querySelectorAll('tr[data-e2e-scroll-fixture="true"]').length,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  if (!keyboard.focused || keyboard.scrollTop <= 0) {
    throw new Error(
      `${browserName}/${viewportName}: keyboard focus or ArrowDown scrolling failed for ${options.regionLabel} `
      + `(focused=${keyboard.focused}, active=${keyboard.activeTag}/${keyboard.activeLabel}, scrollTop=${keyboard.scrollTop}, `
      + `fixtures=${keyboard.fixtures}, scrollHeight=${keyboard.scrollHeight}, clientHeight=${keyboard.clientHeight}).`,
    );
  }

  await region.evaluate((element) => { element.scrollTop = 0; });
  const box = await region.boundingBox();
  if (!box) throw new Error(`${browserName}/${viewportName}: ${options.regionLabel} has no browser bounding box.`);
  await page.mouse.move(box.x + Math.min(box.width / 2, 100), box.y + Math.min(box.height / 2, 80));
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(100);
  const wheelVertical = await region.evaluate((element) => element.scrollTop);
  if (wheelVertical <= 0) {
    throw new Error(`${browserName}/${viewportName}: vertical wheel did not scroll ${options.regionLabel}.`);
  }

  const topScrollbar = region.locator('xpath=..').locator('.admin-table-top-scroll');
  const topScrollbarGeometry = await topScrollbar.evaluate((bar, regionElement) => {
    const barRect = bar.getBoundingClientRect();
    const regionRect = regionElement.getBoundingClientRect();
    return {
      aboveRegion: barRect.bottom <= regionRect.top + 1,
      scrollable: bar.scrollWidth > bar.clientWidth,
    };
  }, await region.elementHandle());
  if (!topScrollbarGeometry.aboveRegion) {
    throw new Error(`${browserName}/${viewportName}: horizontal scrollbar is not above ${options.regionLabel}.`);
  }
  if (!topScrollbarGeometry.scrollable) {
    throw new Error(`${browserName}/${viewportName}: top horizontal scrollbar for ${options.regionLabel} is not scrollable.`);
  }

  await region.evaluate((element) => { element.scrollLeft = 0; });
  const topScrollbarBox = await topScrollbar.boundingBox();
  if (!topScrollbarBox) {
    throw new Error(`${browserName}/${viewportName}: top horizontal scrollbar for ${options.regionLabel} has no browser bounding box.`);
  }
  await page.mouse.move(topScrollbarBox.x + Math.min(topScrollbarBox.width / 2, 100), topScrollbarBox.y + Math.min(topScrollbarBox.height / 2, 4));
  await page.mouse.wheel(500, 0);
  await page.waitForTimeout(100);
  let wheelHorizontal = await region.evaluate((element) => Math.abs(element.scrollLeft));
  if (wheelHorizontal <= 0) {
    await page.mouse.wheel(-1000, 0);
    await page.waitForTimeout(100);
    wheelHorizontal = await region.evaluate((element) => Math.abs(element.scrollLeft));
  }
  if (wheelHorizontal <= 0) {
    throw new Error(`${browserName}/${viewportName}: horizontal wheel did not scroll ${options.regionLabel} in either direction.`);
  }
  const topScrollbarSynced = await topScrollbar.evaluate(
    (bar, regionElement) => Math.abs(bar.scrollLeft - regionElement.scrollLeft),
    await region.elementHandle(),
  );
  if (topScrollbarSynced > 1) {
    throw new Error(`${browserName}/${viewportName}: top horizontal scrollbar is out of sync with ${options.regionLabel}.`);
  }

  const sticky = await region.evaluate((element) => {
    element.scrollTop = 320;
    const header = element.querySelector('thead th');
    if (!header) return { found: false };
    const regionTop = element.getBoundingClientRect().top;
    const headerTop = header.getBoundingClientRect().top;
    return {
      found: true,
      position: getComputedStyle(header).position,
      offset: Math.abs(headerTop - regionTop),
    };
  });
  if (!sticky.found || sticky.position !== 'sticky' || sticky.offset > 3) {
    throw new Error(`${browserName}/${viewportName}: sticky header did not remain at the top of ${options.regionLabel}.`);
  }

  const chainBefore = await region.evaluate((element) => {
    const positions = [];
    let ancestor = element.parentElement;
    let hasScrollableAncestorRoom = false;
    while (ancestor) {
      const style = getComputedStyle(ancestor);
      if (/(auto|scroll)/.test(style.overflowY) && ancestor.scrollHeight > ancestor.clientHeight) {
        positions.push(ancestor.scrollTop);
        if (ancestor.scrollTop < ancestor.scrollHeight - ancestor.clientHeight - 1) {
          hasScrollableAncestorRoom = true;
        }
      }
      ancestor = ancestor.parentElement;
    }
    const root = document.scrollingElement;
    if (root) {
      positions.push(root.scrollTop);
      if (root.scrollTop < root.scrollHeight - root.clientHeight - 1) {
        hasScrollableAncestorRoom = true;
      }
    }
    element.scrollTop = element.scrollHeight;
    return { positions, hasScrollableAncestorRoom, overscrollY: getComputedStyle(element).overscrollBehaviorY };
  });

  const chainBox = (await region.boundingBox()) ?? box;
  const chainPoint = {
    x: chainBox.x + Math.min(chainBox.width / 2, 100),
    y: chainBox.y + Math.min(chainBox.height / 2, 80),
  };
  const wheelTarget = await page.evaluate(({ x, y, regionLabel }) => {
    const target = document.elementFromPoint(x, y);
    return target
      ? {
          tag: target.tagName,
          region: target.closest('[role="region"]')?.getAttribute('aria-label') ?? null,
          insideRegion: target.closest('[role="region"]') === document.querySelector(`[role="region"][aria-label="${regionLabel}"]`),
        }
      : null;
  }, { ...chainPoint, regionLabel: options.regionLabel });
  const readAncestorPositions = () => region.evaluate((element) => {
    const positions = [];
    let ancestor = element.parentElement;
    while (ancestor) {
      const style = getComputedStyle(ancestor);
      if (/(auto|scroll)/.test(style.overflowY) && ancestor.scrollHeight > ancestor.clientHeight) {
        positions.push(ancestor.scrollTop);
      }
      ancestor = ancestor.parentElement;
    }
    const root = document.scrollingElement;
    if (root) positions.push(root.scrollTop);
    return positions;
  });

  // Firefox may handle the first synthetic wheel in its compositor before the
  // scroll frame is layerized (Mozilla bug 1425573). Restore ancestor offsets
  // and retry; a real containment failure still fails every attempt.
  let chainAfter = chainBefore.positions;
  let ancestorMoved = true;
  const chainAttempts = [];
  for (let attempt = 0; attempt < 3 && ancestorMoved; attempt += 1) {
    if (attempt > 0) {
      await region.evaluate((element, positions) => {
        let index = 0;
        let ancestor = element.parentElement;
        while (ancestor) {
          const style = getComputedStyle(ancestor);
          if (/(auto|scroll)/.test(style.overflowY) && ancestor.scrollHeight > ancestor.clientHeight) {
            ancestor.scrollTop = positions[index] ?? 0;
            index += 1;
          }
          ancestor = ancestor.parentElement;
        }
        const root = document.scrollingElement;
        if (root) root.scrollTop = positions[index] ?? root.scrollTop;
        element.scrollTop = element.scrollHeight;
      }, chainBefore.positions);
    }
    await page.waitForTimeout(attempt === 0 ? 200 : 500);
    await page.mouse.move(chainPoint.x, chainPoint.y);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
    chainAfter = await readAncestorPositions();
    if (chainAfter.length !== chainBefore.positions.length) {
      throw new Error(`${browserName}/${viewportName}: scrollable ancestor set changed during the scroll-chain check.`);
    }
    ancestorMoved = chainBefore.positions.some((top, index) => Math.abs(chainAfter[index] - top) > 0);
    chainAttempts.push(chainAfter);
  }
  if (chainBefore.overscrollY !== 'contain') {
    throw new Error(`${browserName}/${viewportName}: ${options.regionLabel} does not configure vertical scroll containment.`);
  }
  if (chainBefore.hasScrollableAncestorRoom && ancestorMoved) {
    throw new Error(
      `${browserName}/${viewportName}: wheel input escaped ${options.regionLabel} and moved an ancestor ` +
        `(before=${JSON.stringify(chainBefore.positions)}, attempts=${JSON.stringify(chainAttempts)}, ` +
        `box=${JSON.stringify(chainBox)}, point=${JSON.stringify(chainPoint)}, wheelTarget=${JSON.stringify(wheelTarget)}, ` +
        `overscrollY=${chainBefore.overscrollY}).`,
    );
  }

  console.log(JSON.stringify({
    browser: browserName,
    viewport: viewportName,
    region: options.regionLabel,
    result: 'passed',
    horizontalOverflow: true,
    topHorizontalScrollbar: true,
    verticalOverflow: true,
    keyboardScroll: true,
    wheelBothAxes: true,
    stickyHeader: true,
    scrollChainContainmentConfigured: chainBefore.overscrollY === 'contain',
    ancestorHadScrollRoom: chainBefore.hasScrollableAncestorRoom,
    scrollableAncestorsUnchanged: !ancestorMoved,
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
