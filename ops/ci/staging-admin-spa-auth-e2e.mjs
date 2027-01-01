import { chromium, firefox } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { randomInt } from 'node:crypto';

const baseUrl = process.env.SPA_E2E_BASE_URL || 'http://127.0.0.1:3000';
const apiTargetLabel = process.env.E2E_API_TARGET || 'Staging';
const scenarioProfile = process.env.E2E_SCENARIO_PROFILE || 'full';
if (!['full', 'auth-session'].includes(scenarioProfile)) {
  throw new Error(`Unsupported E2E_SCENARIO_PROFILE: ${scenarioProfile}`);
}
const captureFailureScreenshots = process.env.E2E_CAPTURE_FAILURE_SCREENSHOTS === '1';
const username = process.env.E2E_ADMIN_USERNAME || process.env.STAGING_ADMIN_USERNAME;
const password = process.env.E2E_ADMIN_PASSWORD || process.env.STAGING_ADMIN_PASSWORD;

if (!username || !password) {
  throw new Error(`Missing required ${apiTargetLabel} Admin E2E credentials.`);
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
  // without creating or changing any backend business records.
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

  let horizontalInput = options.mobile ? 'touch-drag' : browserName === 'firefox' ? 'horizontal-wheel' : 'pointer-drag';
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
    // mouse drag events. Exercise horizontal wheel first, then the region's
    // keyboard-accessible scroll path if the synthetic wheel is not delivered;
    // Chromium desktop retains pointer-drag and Chromium mobile retains touch-drag.
    await page.mouse.move(startX, pointY);
    await page.mouse.wheel(-500, 0);
    await page.waitForTimeout(100);
    let firstWheelPosition = await region.evaluate((element) => Math.abs(element.scrollLeft));
    if (firstWheelPosition <= 0) {
      // RTL overflow can expose opposite scrollLeft conventions depending on
      // browser and table content direction. Try the reverse horizontal wheel
      // direction before concluding that native panning is unavailable.
      await page.mouse.wheel(500, 0);
      await page.waitForTimeout(100);
      firstWheelPosition = await region.evaluate((element) => Math.abs(element.scrollLeft));
    }
    if (firstWheelPosition <= 0) {
      // Firefox desktop automation does not consistently deliver a native
      // horizontal wheel to overflow regions. The region is keyboard-focusable;
      // verify its accessible horizontal-scroll path rather than treating a
      // synthetic mouse wheel as proof that the table itself is broken.
      horizontalInput = 'keyboard-arrow';
      await region.focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(100);
      firstWheelPosition = await region.evaluate((element) => Math.abs(element.scrollLeft));
      if (firstWheelPosition <= 0) {
        await page.keyboard.press('ArrowLeft');
        await page.waitForTimeout(100);
      }
    }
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
    throw new Error(`${browserName}/${viewportName}: ${horizontalInput} did not pan ${options.regionLabel} (scrollLeft=${horizontal.left}, clientWidth=${geometry.clientWidth}, scrollWidth=${geometry.scrollWidth}).`);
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
    horizontalInput,
    horizontalOverflow: true,
    nativeHorizontalDrag: horizontalInput === 'touch-drag' || horizontalInput === 'pointer-drag',
    horizontalWheel: horizontalInput === 'horizontal-wheel',
    keyboardHorizontalScroll: horizontalInput === 'keyboard-arrow',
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

  // Trace only same-origin SPA navigation primitives for the first sidebar
  // activation. This remains non-PII and distinguishes missed click, history
  // update, route event and a subsequent route reset in Firefox.
  await page.evaluate(() => {
    const trace = [];
    window.__otraghE2eRouteTrace = trace;
    const originalPushState = window.history.pushState.bind(window.history);
    window.history.pushState = (...args) => {
      trace.push({ event: 'pushState', target: String(args[2] ?? '') });
      return originalPushState(...args);
    };
    const originalReplaceState = window.history.replaceState.bind(window.history);
    window.history.replaceState = (...args) => {
      trace.push({ event: 'replaceState', target: String(args[2] ?? '') });
      return originalReplaceState(...args);
    };
    window.addEventListener('approutechange', () => {
      trace.push({ event: 'approutechange', path: window.location.pathname });
    });
    window.addEventListener('popstate', () => {
      trace.push({ event: 'popstate', path: window.location.pathname });
    });
  });

  const sidebar = page.locator('aside').first();
  await sidebar.waitFor({ state: 'visible', timeout: 15000 });
  const posSidebarButton = sidebar.getByRole('button', { name: 'ثبت سفارش جدید (POS)', exact: true }).first();
  if (await posSidebarButton.count() !== 1) {
    const sidebarButtons = await sidebar.locator('button').evaluateAll((buttons) =>
      buttons.map((button) => ({
        text: (button.textContent || '').trim(),
        ariaLabel: button.getAttribute('aria-label'),
        title: button.getAttribute('title'),
      })),
    );
    throw new Error(`${name}/open pos: exact POS sidebar control not found; buttons=${JSON.stringify(sidebarButtons)}`);
  }
  await posSidebarButton.waitFor({ state: 'visible', timeout: 15000 });
  await posSidebarButton.click();

  try {
    await page.waitForFunction(() => window.location.pathname === '/admin/pos', null, { timeout: 20000 });
  } catch {
    const state = await readState();
    const diagnostics = await page.evaluate(() => ({
      trace: window.__otraghE2eRouteTrace ?? [],
      sidebarMatches: [...document.querySelectorAll('nav button')]
        .filter((button) => (button.innerText || '').includes('ثبت سفارش جدید'))
        .map((button) => ({
          text: (button.innerText || '').trim().slice(0, 100),
          disabled: button.disabled,
          activeClass: button.className.includes('bg-orange-600'),
        })),
    }));
    throw new Error(`${name}/open pos: sidebar activation did not reach /admin/pos; state=${JSON.stringify(state)}; diagnostics=${JSON.stringify(diagnostics)}`);
  }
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

  // Use three pre-seeded synthetic identities and catalog items to seed isolated
  // POS drafts. This scenario writes only browser sessionStorage; no order is submitted.
  const me = await adminApi(page, 'GET', '/api/v1/me');
  const adminUserId = String(me.user?.id ?? me.id ?? '');
  const menuResponse = await adminApi(page, 'GET', '/api/v1/admin/menu/items?per_page=100&page=1');
  const draftItems = (Array.isArray(menuResponse) ? menuResponse : [])
    .filter((item) => item?.id && item?.name);
  const uniqueItems = [...new Map(draftItems.map((item) => [String(item.id), item])).values()].slice(0, 3);
  if (!adminUserId || uniqueItems.length !== 3) {
    throw new Error(`${name}: workspace draft isolation requires an authenticated Admin and three catalog items.`);
  }

  // Reuse pre-seeded synthetic customers. The local E2E database is ephemeral
  // and discarded after the job; the protected Staging run remains read-only here.
  const customerResponse = await adminApi(
    page,
    'GET',
    '/api/v1/admin/customers?per_page=100&page=1',
  );
  const workspaceCustomers = (Array.isArray(customerResponse) ? customerResponse : [])
    .filter((customer) => customer?.id && customer?.name)
    .filter((customer, index, customers) => customers.findIndex((candidate) => String(candidate.id) === String(customer.id)) === index)
    .slice(0, 3);
  if (workspaceCustomers.length !== 3) {
    throw new Error(`${name}: workspace draft isolation requires three pre-seeded synthetic customers; found ${workspaceCustomers.length}.`);
  }

  const workspaceDrafts = [
    { tabId: 'pos-1', customer: workspaceCustomers[0], item: uniqueItems[0], quantity: 1, packagingType: 'none', deliveryType: 'pickup' },
    { tabId: 'pos-2', customer: workspaceCustomers[1], item: uniqueItems[1], quantity: 2, packagingType: 'simple', deliveryType: 'delivery' },
    { tabId: 'pos-3', customer: workspaceCustomers[2], item: uniqueItems[2], quantity: 3, packagingType: 'special', deliveryType: 'pickup' },
  ];
  const draftTimestamp = Date.now();
  await page.evaluate(({ adminUserId, workspaceDrafts, draftTimestamp }) => {
    const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
    for (const draft of workspaceDrafts) {
      const key = draft.tabId === 'pos-1' ? baseKey : `${baseKey}:${draft.tabId}`;
      window.sessionStorage.setItem(key, JSON.stringify({
        version: 1,
        updatedAt: draftTimestamp,
        customerId: String(draft.customer.id),
        items: [{ menuItemId: String(draft.item.id), quantity: draft.quantity, options: [] }],
        idempotencyKey: `pos-e2e-workspace-${draft.tabId}-${draftTimestamp}`,
        paymentMethod: 'pos',
        isSnappfood: false,
        deferredSettlement: false,
        initialPayment: 0,
        couponCode: '',
        discountMode: 'amount',
        discount: 0,
        discountPercent: 0,
        discountInput: '',
        deliveryType: draft.deliveryType,
        deliveryFee: 0,
        packagingType: draft.packagingType,
      }));
    }
  }, { adminUserId, workspaceDrafts, draftTimestamp });

  const assertRestoredDraft = async (draft, step) => {
    const storageKey = draft.tabId === 'pos-1'
      ? `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`
      : `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}:${draft.tabId}`;
    try {
      await page.waitForFunction(({ customerName, itemName }) => {
        const body = document.body.innerText;
        return body.includes(customerName) && [...document.querySelectorAll('p')].some((node) =>
          node.textContent?.trim() === itemName && node.parentElement?.innerText.includes('مقدار:'),
        );
      }, { customerName: draft.customer.name, itemName: draft.item.name }, { timeout: 15000 });
    } catch (error) {
      // Keep diagnostics non-PII: never emit customer names, phone numbers,
      // tokens, or raw sessionStorage values into GitHub Actions logs.
      const diagnostics = await page.evaluate(({ customerName, itemName, storageKey }) => {
        const body = document.body.innerText;
        const rawDraft = window.sessionStorage.getItem(storageKey);
        let parsedDraft = null;
        try { parsedDraft = rawDraft ? JSON.parse(rawDraft) : null; } catch { /* diagnostic only */ }
        return {
          route: window.location.pathname,
          customerVisible: body.includes(customerName),
          itemVisible: [...document.querySelectorAll('p')].some((node) =>
            node.textContent?.trim() === itemName && node.parentElement?.innerText.includes('مقدار:'),
          ),
          draftPresent: rawDraft !== null,
          draftItemCount: Array.isArray(parsedDraft?.items) ? parsedDraft.items.length : 0,
          expectedItemInDraft: Array.isArray(parsedDraft?.items)
            && parsedDraft.items.some((item) => String(item.menuItemId) === String(expectedItemId)),
          missingItemWarningVisible: body.includes('برخی اقلام پیش‌نویس این تب در منوی فعلی وجود ندارند'),
          posTabVisible: body.includes('ثبت سفارش جدید'),
          bodyLength: body.length,
        };
      }, { customerName: draft.customer.name, itemName: draft.item.name, storageKey, expectedItemId: draft.item.id });
      throw new Error(`${name}/${step}: POS draft restore timed out; non-PII diagnostics=${JSON.stringify(diagnostics)}.`, { cause: error });
    }
    const result = await page.evaluate(({ customerName, itemName, packagingLabel, deliveryLabel, adminUserId, tabId }) => {
      const buttonLabel = (button) => (button.innerText || '').split('\n')[0].trim();
      const packagingButton = [...document.querySelectorAll('button')].find((button) => buttonLabel(button) === packagingLabel);
      const deliveryButton = [...document.querySelectorAll('button')].find((button) => (button.innerText || '').trim() === deliveryLabel);
      const cartItem = [...document.querySelectorAll('p')].find((node) =>
        node.textContent?.trim() === itemName && node.parentElement?.innerText.includes('مقدار:'),
      );
      const storageKey = tabId === 'pos-1'
        ? `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`
        : `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}:${tabId}`;
      const rawDraft = window.sessionStorage.getItem(storageKey);
      let storedDraft = null;
      try { storedDraft = rawDraft ? JSON.parse(rawDraft) : null; } catch { /* diagnostic only */ }
      const packagingButtons = [...document.querySelectorAll('button')]
        .filter((button) => ['بدون بسته', 'بسته ساده', 'بسته ویژه'].includes(buttonLabel(button)))
        .map((button) => ({
          label: buttonLabel(button),
          selected: button.className.includes('bg-orange-600'),
        }));
      return {
        customerRestored: document.body.innerText.includes(customerName),
        distinctCartItemRestored: Boolean(cartItem),
        packagingRestored: Boolean(packagingButton?.className.includes('bg-orange-600')),
        deliveryRestored: Boolean(deliveryButton?.className.includes('bg-orange-600')),
        storedPackagingType: typeof storedDraft?.packagingType === 'string' ? storedDraft.packagingType : null,
        packagingButtons,
      };
    }, {
      customerName: draft.customer.name,
      itemName: draft.item.name,
      packagingLabel: draft.packagingType === 'none' ? 'بدون بسته' : draft.packagingType === 'simple' ? 'بسته ساده' : 'بسته ویژه',
      deliveryLabel: draft.deliveryType === 'delivery' ? 'ارسال با پیک' : 'تحویل حضوری',
      adminUserId,
      tabId: draft.tabId,
    });
    if (!result.customerRestored || !result.distinctCartItemRestored || !result.packagingRestored || !result.deliveryRestored) {
      throw new Error(`${name}/${step}: POS instance draft was not restored independently: ${JSON.stringify(result)}`);
    }
  };

  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => document.querySelectorAll('[role="tab"]').length >= 3, null, { timeout: 20000 });
  // Give the initial React effects a chance to run, then verify the persisted
  // drafts were not overwritten by an empty pre-hydration POS form.
  await page.waitForTimeout(150);
  const draftPersistence = await page.evaluate(({ adminUserId, expectedDrafts }) => {
    const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
    return expectedDrafts.map(({ tabId, itemId }) => {
      const key = tabId === 'pos-1' ? baseKey : `${baseKey}:${tabId}`;
      const raw = window.sessionStorage.getItem(key);
      let draft = null;
      try { draft = raw ? JSON.parse(raw) : null; } catch { /* diagnostic only */ }
      const items = Array.isArray(draft?.items) ? draft.items : [];
      return {
        tabId,
        present: raw !== null,
        itemCount: items.length,
        expectedItemPresent: items.some((item) => String(item.menuItemId) === String(itemId)),
      };
    });
  }, {
    adminUserId,
    expectedDrafts: workspaceDrafts.map(({ tabId, item }) => ({ tabId, itemId: String(item.id) })),
  });
  if (draftPersistence.some((draft) => !draft.present || draft.itemCount === 0 || !draft.expectedItemPresent)) {
    throw new Error(`${name}: POS drafts were overwritten before hydration completed: ${JSON.stringify(draftPersistence)}.`);
  }
  state = await readState();
  assertSafe(state, 'restore workspace after refresh');
  const restoredPosLabels = state.tabs.filter((label) => label.includes('ثبت سفارش جدید'));
  if (restoredPosLabels.length < 3 || !state.active.includes('(۲)')) {
    throw new Error(
      `${name}: workspace tabs/active POS instance did not survive refresh; tabs=${JSON.stringify(state.tabs)}, active=${state.active}.`,
    );
  }
  await assertRestoredDraft(workspaceDrafts[1], 'restore second POS draft after refresh');

  for (const draft of [workspaceDrafts[0], workspaceDrafts[2]]) {
    await page.evaluate((needle) => {
      const tab = [...document.querySelectorAll('[role="tab"]')].find((candidate) => (candidate.textContent || '').includes(needle));
      const button = tab?.querySelector('button');
      if (!button) throw new Error(`Workspace tab not found for draft ${needle}.`);
      button.click();
    }, draft.tabId === 'pos-1' ? '(۱)' : '(۳)');
    await page.waitForTimeout(300);
    await assertRestoredDraft(draft, `switch to ${draft.tabId}`);
  }

  // Closing a POS tab with a non-empty draft must warn first. Dismissal
  // preserves both the tab and its persisted draft; acceptance clears only it.
  const closeThirdPosTab = async (accept) => {
    const dialogPromise = page.waitForEvent('dialog', { timeout: 15000 });
    const clickPromise = page.evaluate(() => {
      const close = [...document.querySelectorAll('button')].find((item) => (
        (item.getAttribute('aria-label') || '').startsWith('بستن تب ثبت سفارش جدید')
        && (item.getAttribute('aria-label') || '').includes('(۳)')
      ));
      if (!close) return false;
      close.click();
      return true;
    });
    const dialog = await dialogPromise;
    if (!dialog.message().includes('پیش‌نویس')) {
      await dialog.dismiss();
      throw new Error(`${name}: POS tab close confirmation did not explain draft deletion.`);
    }
    if (accept) await dialog.accept();
    else await dialog.dismiss();
    if (!(await clickPromise)) throw new Error(`${name}: could not click the third POS tab close control.`);
  };

  await closeThirdPosTab(false);
  const draftsAfterCloseCancel = await page.evaluate((adminUserId) => {
    const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
    return [baseKey, `${baseKey}:pos-2`, `${baseKey}:pos-3`]
      .map((key) => window.sessionStorage.getItem(key) !== null);
  }, adminUserId);
  if (draftsAfterCloseCancel.some((exists) => !exists)) {
    throw new Error(`${name}: dismissing POS close confirmation discarded a draft.`);
  }

  await closeThirdPosTab(true);
  const draftsAfterCloseAccept = await page.evaluate((adminUserId) => {
    const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
    return [baseKey, `${baseKey}:pos-2`, `${baseKey}:pos-3`]
      .map((key) => window.sessionStorage.getItem(key) !== null);
  }, adminUserId);
  if (!draftsAfterCloseAccept[0] || !draftsAfterCloseAccept[1] || draftsAfterCloseAccept[2]) {
    throw new Error(`${name}: accepting one POS tab close did not clear only the selected draft.`);
  }

  // Close-other must also warn; cancellation keeps every remaining POS draft.
  const reportsTab = page.getByRole('button', { name: 'داشبورد و گزارشات', exact: true }).last();
  await reportsTab.click();
  const closeOthers = page.getByRole('button', { name: 'بستن سایر تب‌ها', exact: true });
  const closeOthersCancelledPromise = page.waitForEvent('dialog', { timeout: 15000 });
  // A native confirm blocks the page; trigger it without awaiting the Playwright
  // locator click, then resolve the dialog before awaiting the click promise.
  const closeOthersCancelledClick = page.evaluate(() => {
    const button = [...document.querySelectorAll('button')]
      .find((candidate) => (candidate.textContent || '').trim() === 'بستن سایر تب‌ها');
    if (!button) return false;
    button.click();
    return true;
  });
  const closeOthersCancelledDialog = await closeOthersCancelledPromise;
  if (!closeOthersCancelledDialog.message().includes('پیش‌نویس')) {
    await closeOthersCancelledDialog.dismiss();
    throw new Error(`${name}: close-other confirmation did not explain draft deletion.`);
  }
  await closeOthersCancelledDialog.dismiss();
  if (!(await closeOthersCancelledClick)) {
    throw new Error(`${name}: could not trigger close-other cancellation confirmation.`);
  }
  const draftsAfterCloseOthersCancel = await page.evaluate((adminUserId) => {
    const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
    return [baseKey, `${baseKey}:pos-2`].every((key) => window.sessionStorage.getItem(key) !== null);
  }, adminUserId);
  if (!draftsAfterCloseOthersCancel) {
    throw new Error(`${name}: dismissing close-other confirmation discarded a POS draft.`);
  }

  const closeOthersAcceptedPromise = page.waitForEvent('dialog', { timeout: 15000 });
  const closeOthersAcceptedClick = page.evaluate(() => {
    const button = [...document.querySelectorAll('button')]
      .find((candidate) => (candidate.textContent || '').trim() === 'بستن سایر تب‌ها');
    if (!button) return false;
    button.click();
    return true;
  });
  const closeOthersAcceptedDialog = await closeOthersAcceptedPromise;
  await closeOthersAcceptedDialog.accept();
  if (!(await closeOthersAcceptedClick)) {
    throw new Error(`${name}: could not trigger close-other acceptance confirmation.`);
  }
  const leftoverDrafts = await page.evaluate((adminUserId) => {
    const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
    return [baseKey, `${baseKey}:pos-2`, `${baseKey}:pos-3`].filter((key) => window.sessionStorage.getItem(key) !== null);
  }, adminUserId);
  if (leftoverDrafts.length > 0) {
    throw new Error(`${name}: accepting close-other left persisted POS drafts behind.`);
  }
  console.log(JSON.stringify({ browser: name, workspaceDraftCloseWarning: 'passed', cancelPreservesDraft: true, acceptClearsOnlySelectedTab: true, closeOtherWarning: 'passed' }));
  await page.evaluate(() => { window.history.replaceState({}, '', '/admin'); });

  console.log(JSON.stringify({
    browser: name,
    workspaceTabs: 'passed',
    independentPosTabs: 3,
    independentPosDraftRestore: 'passed',
    closedTabDraftCleanup: 'passed',
    stripTabSwitchingWithout404: true,
  }));

  return async () => {
    const seededSessionKeys = await page.evaluate((adminUserId) => {
        const encodedId = encodeURIComponent(adminUserId);
        const workspaceKey = `otragh:admin:workspace:v1:${encodedId}`;
        const draftPrefix = `otragh:admin:pos-draft:v1:${encodedId}`;
        window.sessionStorage.setItem(workspaceKey, JSON.stringify({
          version: 1,
          updatedAt: Date.now(),
          tabs: [{ id: 'pos-1', section: 'pos' }, { id: 'pos-2', section: 'pos' }],
          activeTabId: 'pos-2',
          isNewTabScreen: false,
        }));
        window.sessionStorage.setItem(draftPrefix, JSON.stringify({ fixture: 'logout-cleanup-default' }));
        window.sessionStorage.setItem(`${draftPrefix}:pos-2`, JSON.stringify({ fixture: 'logout-cleanup-secondary' }));
        return [workspaceKey, draftPrefix, `${draftPrefix}:pos-2`];
      }, adminUserId);
    
      const logoutButton = page.getByRole('button', { name: 'خروج از پنل مدیریت', exact: true });
      await logoutButton.waitFor({ state: 'visible', timeout: 10000 });
      await logoutButton.click();
      await logoutButton.waitFor({ state: 'detached', timeout: 15000 });
      const retainedSessionKeys = await page.evaluate((keys) =>
        keys.filter((key) => window.sessionStorage.getItem(key) !== null), seededSessionKeys);
      if (retainedSessionKeys.length > 0) {
        throw new Error(`${name}: Admin logout left workspace session state behind: ${JSON.stringify(retainedSessionKeys)}.`);
      }
    
    
    console.log(JSON.stringify({ browser: name, workspaceLogoutCleanup: 'passed' }));
  };

}

async function adminApi(page, method, path, body, idempotencyKey) {
  const result = await page.evaluate(async ({ method, path, body, idempotencyKey }) => {
    const csrf = await fetch('/sanctum/csrf-cookie', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!csrf.ok) return { status: csrf.status, payload: { message: 'CSRF handshake failed.' } };

    const token = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
      ?.slice('XSRF-TOKEN='.length);
    const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
    if (token) headers['X-XSRF-TOKEN'] = decodeURIComponent(token);
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    return { status: response.status, payload };
  }, { method, path, body, idempotencyKey });

  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      `${apiTargetLabel} API ${method} ${path} returned HTTP ${result.status}: ${JSON.stringify(result.payload).slice(0, 1200)}`,
    );
  }
  return result.payload?.data ?? result.payload;
}

async function verifyPosReorder(page, browserName) {
  const customerName = 'Otragh Reorder E2E';
  const customerSearch = await adminApi(
    page,
    'GET',
    `/api/v1/admin/customers?search=${encodeURIComponent(customerName)}&per_page=20`,
  );
  let customer = (Array.isArray(customerSearch) ? customerSearch : []).find((item) => item.name === customerName);
  if (!customer) {
    let customerPhone = '';
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const phone = `0999${String(randomInt(0, 10_000_000)).padStart(7, '0')}`;
      const collision = await adminApi(
        page,
        'GET',
        `/api/v1/admin/customers?search=${encodeURIComponent(phone)}&per_page=20`,
      );
      if (!(Array.isArray(collision) ? collision : []).some((item) => item.phone === phone)) {
        customerPhone = phone;
        break;
      }
    }
    if (!customerPhone) throw new Error(`${apiTargetLabel} E2E could not allocate a unique synthetic customer phone after three collision checks.`);
    customer = await adminApi(page, 'POST', '/api/v1/admin/customers', {
      name: customerName,
      phone: customerPhone,
      address: {
        label: 'E2E',
        recipient_name: customerName,
        recipient_phone: customerPhone,
        address_line: 'نشانی آزمایشی — فقط برای تست سفارش مجدد Otragh',
      },
    });
  }
  if (!customer?.id) throw new Error(`${apiTargetLabel} E2E could not resolve the synthetic reorder customer.`);
  const customerPhone = customer.phone;

  const menuResponse = await adminApi(
    page,
    'GET',
    `/api/v1/admin/menu/items?search=${encodeURIComponent('Otragh Reorder E2E Item')}&per_page=100&page=1`,
  );
  const menuItems = Array.isArray(menuResponse) ? menuResponse : [];
  let candidate = menuItems.find((item) => item.slug === 'otragh-reorder-e2e-item');
  if (!candidate) {
    const catalogResponse = await adminApi(page, 'GET', '/api/v1/admin/menu/items?per_page=100&page=1');
    const catalogItems = Array.isArray(catalogResponse) ? catalogResponse : [];
    const categoryId = catalogItems.find((item) => item.category_id)?.category_id;
    if (!categoryId) throw new Error(`${apiTargetLabel} E2E cannot create its synthetic menu item because no active category exists.`);
    candidate = await adminApi(page, 'POST', '/api/v1/admin/menu/items', {
      name: 'Otragh Reorder E2E Item',
      slug: 'otragh-reorder-e2e-item',
      category_id: Number(categoryId),
      price: 100000,
      is_available: true,
      is_featured: false,
      tracks_daily_stock: false,
      option_groups: [{
        name: 'گزینه آزمایشی E2E',
        key: 'e2e-option',
        selection_type: 'single',
        is_required: true,
        min_selections: 1,
        max_selections: 1,
        sort_order: 0,
        values: [{
          name: 'مقدار آزمایشی E2E',
          price_delta: 25000,
          is_default: true,
          is_available: true,
          sort_order: 0,
        }],
      }],
    });
  }
  if (!candidate?.id) throw new Error(`${apiTargetLabel} E2E could not resolve the synthetic menu item.`);
  const candidateDetailsResponse = await adminApi(page, 'GET', `/api/v1/admin/menu/items/${candidate.id}`);
  candidate = candidateDetailsResponse.item ?? candidateDetailsResponse;
  if (!candidate.is_available || !candidate.is_sellable_today || !Array.isArray(candidate.option_groups) || candidate.option_groups.length === 0) {
    throw new Error(`${apiTargetLabel} E2E synthetic menu item is not sellable or its option group is missing.`);
  }
  const selectedValues = [];
  let selectedOptional = false;
  for (const group of candidate.option_groups || []) {
    const values = (group.values || []).filter((value) => value.is_available);
    const minimum = group.is_required ? Math.max(1, Number(group.min_selections || 0)) : Number(group.min_selections || 0);
    const desired = minimum > 0 ? minimum : (!selectedOptional && values.length > 0 ? 1 : 0);
    if (desired > 0) {
      selectedValues.push(...values.slice(0, desired));
      if (minimum === 0) selectedOptional = true;
    }
  }
  if (selectedValues.length === 0) throw new Error(`${apiTargetLabel} E2E could not select an available option value.`);

  const optionValueIds = selectedValues.map((value) => Number(value.id));
  const expectedAddress = 'نشانی آزمایشی — فقط برای تست سفارش مجدد Otragh';
  const existingOrders = await adminApi(
    page,
    'GET',
    `/api/v1/admin/orders?customer_id=${customer.id}&status=cancelled&per_page=100`,
  );
  let sourceOrder = (Array.isArray(existingOrders) ? existingOrders : []).find((order) => {
    const existingIds = (order.items?.[0]?.options || []).map((option) => Number(option.value_id)).sort((a, b) => a - b);
    const expectedIds = [...optionValueIds].sort((a, b) => a - b);
    return order.items?.length === 1
      && Number(order.items[0].menu_item_id) === Number(candidate.id)
      && JSON.stringify(existingIds) === JSON.stringify(expectedIds)
      && order.delivery_type === 'delivery'
      && order.packaging_type === 'simple'
      && order.delivery_address?.address_line === expectedAddress;
  });

  if (!sourceOrder) {
    const idempotencyKey = `pos-staging-reorder-e2e-${customer.id}-${candidate.id}-${optionValueIds.join('-').slice(0, 50)}`;
    const createResult = await adminApi(page, 'POST', '/api/v1/admin/orders', {
      customer_id: Number(customer.id),
      items: [{
        menu_item_id: Number(candidate.id),
        quantity: 1,
        options: optionValueIds.map((value_id) => ({ value_id })),
      }],
      payment_method: 'pos',
      settlement_terms: 'deferred',
      initial_payment: 0,
      delivery_type: 'delivery',
      delivery_fee: 0,
      packaging_type: 'simple',
      delivery_address: {
        label: 'E2E',
        recipient_name: customerName,
        recipient_phone: customerPhone,
        address_line: expectedAddress,
      },
    }, idempotencyKey);
    sourceOrder = createResult.order ?? createResult;
    if (!sourceOrder.id || !sourceOrder.order_number) {
      throw new Error(`${apiTargetLabel} E2E order creation returned an invalid response: ${JSON.stringify(createResult).slice(0, 1200)}`);
    }
  }

  const currentOrderResponse = await adminApi(page, 'GET', `/api/v1/admin/orders/${sourceOrder.id}`);
  sourceOrder = currentOrderResponse.order ?? currentOrderResponse;
  if (Number(sourceOrder.customer_id) !== Number(customer.id)) {
    throw new Error(
      `${browserName}: Reorder fixture customer mismatch (expected=${customer.id}, source=${sourceOrder.customer_id}).`,
    );
  }
  console.log(JSON.stringify({
    browser: browserName,
    scenario: 'pos-reorder-source-snapshot',
    sourceOrderId: Number(sourceOrder.id),
    sourceOrderNumber: String(sourceOrder.order_number),
    expectedCustomerName: customerName,
    expectedCustomerId: Number(customer.id),
    sourceCustomerId: Number(sourceOrder.customer_id),
    sourceCustomerName: sourceOrder.customer_name ?? sourceOrder.customer?.name ?? null,
    deliveryType: sourceOrder.delivery_type ?? null,
    packagingType: sourceOrder.packaging_type ?? null,
    deliveryAddress: sourceOrder.delivery_address?.address_line ?? null,
    settlementTerms: sourceOrder.settlement_terms ?? null,
    itemCount: sourceOrder.items?.length ?? 0,
    optionSnapshotCount: sourceOrder.items?.reduce((total, item) => total + (item.options?.length ?? 0), 0) ?? 0,
    optionValueNames: sourceOrder.items?.flatMap((item) => (item.options ?? []).map((option) => option.value_name ?? option.valueName)) ?? [],
  }));
  if (sourceOrder.status !== 'cancelled' && sourceOrder.status !== 'voided') {
    await adminApi(page, 'POST', `/api/v1/admin/orders/${sourceOrder.id}/transitions`, {
      to_status: 'cancelled',
      reason: `Automated ${apiTargetLabel} E2E cleanup — unpaid synthetic reorder fixture`,
    });
  }

  const sourceTotalBeforeReorder = Number(sourceOrder.total_amount);
  const before = await adminApi(page, 'GET', `/api/v1/admin/orders?customer_id=${customer.id}&per_page=100`);
  const beforeCount = Array.isArray(before) ? before.length : 0;
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 30000 });

  const historyNav = page.getByRole('navigation').getByRole('button', { name: 'سوابق و فیلتر فروش', exact: true });
  await historyNav.waitFor({ state: 'visible', timeout: 15000 });
  await historyNav.click();
  const region = page.locator('[role="region"][aria-label="سوابق فروش و فاکتورها"]');
  await region.waitFor({ state: 'visible', timeout: 20000 });

  const rawOrderNumber = String(sourceOrder.order_number);
  const persianOrderNumber = rawOrderNumber.replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  await page.waitForFunction(({ raw, persian }) => {
    const text = document.querySelector('[role="region"][aria-label="سوابق فروش و فاکتورها"]')?.innerText || '';
    return text.includes(raw) || text.includes(persian);
  }, { raw: rawOrderNumber, persian: persianOrderNumber }, { timeout: 20000 });

  let reorderDialogMessage = '';
  const reorderDialogPromise = page.waitForEvent('dialog', { timeout: 15000 });
  page.once('dialog', (dialog) => {
    reorderDialogMessage = dialog.message();
    void dialog.accept();
  });
  const reorderTarget = await region.evaluate((root, identity) => {
    const matchingRows = [...root.querySelectorAll('tr')].filter((row) => {
      const text = row.innerText || '';
      // Match the invoice number cell exactly; substring matching on the whole
      // row collides with digits inside customer phone numbers (for example
      // "101" inside "09991311013") and makes the lookup non-unique.
      const orderNumberCell = row.querySelector('td');
      const orderNumber = (orderNumberCell?.innerText || '').trim().split(/\s+/)[0] || '';
      const hasOrderNumber = orderNumber === identity.raw || orderNumber === identity.persian;
      return hasOrderNumber
        && text.includes(identity.customerName)
        && text.includes(identity.itemName);
    });
    if (matchingRows.length !== 1) {
      return {
        clicked: false,
        matchingRows: matchingRows.length,
        rowExcerpts: matchingRows.slice(0, 3).map((row) => (row.innerText || '').slice(0, 500)),
      };
    }
    const reorderButton = [...matchingRows[0].querySelectorAll('button')]
      .find((button) => (button.innerText || '').includes('سفارش مجدد'));
    if (!reorderButton) {
      return { clicked: false, matchingRows: 1, reason: 'matching-row-has-no-reorder-button' };
    }
    reorderButton.click();
    return { clicked: true, matchingRows: 1 };
  }, {
    raw: rawOrderNumber,
    persian: persianOrderNumber,
    customerName,
    itemName: candidate.name,
  });
  if (!reorderTarget.clicked) {
    throw new Error(
      `${browserName}: could not uniquely locate the Reorder row by invoice, customer and item; ${JSON.stringify(reorderTarget)}.`,
    );
  }

  await reorderDialogPromise;
  if (!reorderDialogMessage.includes('پیش‌نویس فاکتور جدید آماده شد')) {
    throw new Error(`${browserName}: reorder did not confirm a new draft: ${reorderDialogMessage}`);
  }
  await page.waitForFunction(() => window.location.pathname === '/admin/pos', null, { timeout: 15000 });
  await page.waitForTimeout(500);

  const draftState = await page.evaluate(({ customerName, itemName, valueNames }) => {
    const body = document.body.innerText;
    const customerCard = document.querySelector('div[class*="bg-orange-50/40"]');
    const customerCardText = customerCard?.innerText ?? '';
    const deliveryButton = [...document.querySelectorAll('button')].find((button) => (button.innerText || '').includes('ارسال با پیک'));
    const packagingButton = [...document.querySelectorAll('button')].find((button) => (button.innerText || '').includes('بسته ساده'));
    const deferredCheckbox = [...document.querySelectorAll('input[type="checkbox"]')].find((input) =>
      input.parentElement?.innerText.includes('فروش نسیه'),
    );
    return {
      customerRestored: customerCardText.includes(customerName),
      deliveryAddressRestored: customerCardText.includes('نشانی آزمایشی — فقط برای تست سفارش مجدد Otragh'),
      customerCardText: customerCardText.slice(0, 500),
      itemRestored: body.includes(itemName),
      optionsRestored: valueNames.every((name) => body.includes(name)),
      deliverySelected: Boolean(deliveryButton?.className.includes('bg-orange-600')),
      packagingSelected: Boolean(packagingButton?.className.includes('bg-orange-600')),
      deferredUnpaidDraft: Boolean(deferredCheckbox?.checked),
      route: window.location.pathname,
      deliveryButtonClass: deliveryButton?.className ?? null,
      packagingButtonClass: packagingButton?.className ?? null,
      deferredCheckboxCount: document.querySelectorAll('input[type="checkbox"]').length,
      bodyExcerpt: body.slice(-2200),
    };
  }, {
    customerName,
    itemName: candidate.name,
    valueNames: selectedValues.map((value) => value.name),
  });
  const requiredDraftFlags = [
    'customerRestored',
    'deliveryAddressRestored',
    'itemRestored',
    'optionsRestored',
    'deliverySelected',
    'packagingSelected',
    'deferredUnpaidDraft',
  ];
  const failedDraftFlags = requiredDraftFlags.filter((key) => draftState[key] !== true);
  if (failedDraftFlags.length > 0) {
    await page.screenshot({
      path: `artifacts/e2e/${browserName}-pos-reorder-failure.png`,
      fullPage: true,
    });
    throw new Error(
      `${browserName}: reorder draft did not faithfully restore POS state; ` +
      `failedFlags=${failedDraftFlags.join(',')}; diagnostics=${JSON.stringify(draftState)}`,
    );
  }

  const after = await adminApi(page, 'GET', `/api/v1/admin/orders?customer_id=${customer.id}&per_page=100`);
  const afterCount = Array.isArray(after) ? after.length : 0;
  if (afterCount !== beforeCount) {
    throw new Error(`${browserName}: reorder draft unexpectedly created an order (before=${beforeCount}, after=${afterCount}).`);
  }

  const sourceDetailsResponse = await adminApi(page, 'GET', `/api/v1/admin/orders/${sourceOrder.id}`);
  const sourceDetails = sourceDetailsResponse.order ?? sourceDetailsResponse;
  if (sourceDetails.status !== 'cancelled'
    || sourceDetails.delivery_type !== 'delivery'
    || sourceDetails.packaging_type !== 'simple'
    || sourceDetails.delivery_address?.address_line !== 'نشانی آزمایشی — فقط برای تست سفارش مجدد Otragh'
    || !Array.isArray(sourceDetails.items?.[0]?.options)
    || sourceDetails.items[0].options.length === 0) {
    throw new Error(`${browserName}: source invoice changed or lost its option snapshot during reorder.`);
  }

  // Negative regression uses a dedicated synthetic item. Never mutate the
  // happy-path item because later independent scenarios reuse its option IDs.
  const negativeItemName = 'Otragh Reorder Negative E2E Item';
  const negativeItemSlug = 'otragh-reorder-negative-e2e-item';
  const negativeMenuSearch = await adminApi(
    page,
    'GET',
    `/api/v1/admin/menu/items?search=${encodeURIComponent(negativeItemName)}&per_page=100&page=1`,
  );
  let negativeCandidate = (Array.isArray(negativeMenuSearch) ? negativeMenuSearch : [])
    .find((item) => item.slug === negativeItemSlug);
  if (!negativeCandidate) {
    negativeCandidate = await adminApi(page, 'POST', '/api/v1/admin/menu/items', {
      name: negativeItemName,
      slug: negativeItemSlug,
      category_id: Number(candidate.category_id),
      price: 100000,
      is_available: true,
      is_featured: false,
      tracks_daily_stock: false,
      option_groups: [{
        name: 'گزینه منفی آزمایشی E2E',
        key: 'e2e-negative-option',
        selection_type: 'single',
        is_required: true,
        min_selections: 1,
        max_selections: 1,
        sort_order: 0,
        values: [{
          name: 'مقدار منفی آزمایشی E2E',
          price_delta: 25000,
          is_default: true,
          is_available: true,
          sort_order: 0,
        }],
      }],
    });
  }
  if (!negativeCandidate?.id) throw new Error(`${browserName}: negative Reorder item could not be created.`);
  const negativeDetailsResponse = await adminApi(page, 'GET', `/api/v1/admin/menu/items/${negativeCandidate.id}`);
  negativeCandidate = negativeDetailsResponse.item ?? negativeDetailsResponse;
  if (!negativeCandidate.is_available || !negativeCandidate.is_sellable_today || !Array.isArray(negativeCandidate.option_groups)) {
    throw new Error(`${browserName}: negative Reorder item is not currently sellable.`);
  }

  const negativeSelectedValues = [];
  for (const group of negativeCandidate.option_groups || []) {
    const values = (group.values || []).filter((value) => value.is_available);
    const minimum = group.is_required ? Math.max(1, Number(group.min_selections || 0)) : Number(group.min_selections || 0);
    const desired = minimum > 0 ? minimum : (negativeSelectedValues.length === 0 && values.length > 0 ? 1 : 0);
    if (desired > 0) negativeSelectedValues.push(...values.slice(0, desired));
  }
  if (negativeSelectedValues.length === 0) {
    throw new Error(`${browserName}: negative Reorder item has no available option values.`);
  }
  const negativeOptionValueIds = negativeSelectedValues.map((value) => Number(value.id));
  const negativeCreateResponse = await adminApi(page, 'POST', '/api/v1/admin/orders', {
    customer_id: Number(customer.id),
    items: [{
      menu_item_id: Number(negativeCandidate.id),
      quantity: 1,
      options: negativeOptionValueIds.map((value_id) => ({ value_id })),
    }],
    payment_method: 'pos',
    settlement_terms: 'deferred',
    initial_payment: 0,
    delivery_type: 'delivery',
    delivery_fee: 0,
    packaging_type: 'simple',
    delivery_address: {
      label: 'E2E',
      recipient_name: customerName,
      recipient_phone: customerPhone,
      address_line: expectedAddress,
    },
  }, `pos-reorder-negative-e2e-${browserName}-${customer.id}-${negativeCandidate.id}-${negativeOptionValueIds.join('-')}`);
  const negativeSourceOrder = negativeCreateResponse.order ?? negativeCreateResponse;
  if (!negativeSourceOrder?.id || !negativeSourceOrder?.order_number) {
    throw new Error(`${browserName}: negative Reorder source invoice could not be created.`);
  }
  if (negativeSourceOrder.status !== 'cancelled' && negativeSourceOrder.status !== 'voided') {
    await adminApi(page, 'POST', `/api/v1/admin/orders/${negativeSourceOrder.id}/transitions`, {
      to_status: 'cancelled',
      reason: 'E2E: create a cancelled source invoice for unavailable-option Reorder coverage.',
    });
  }
  const beforeNegativeOrders = await adminApi(page, 'GET', `/api/v1/admin/orders?customer_id=${customer.id}&per_page=100`);
  const beforeNegativeCount = Array.isArray(beforeNegativeOrders) ? beforeNegativeOrders.length : 0;

  // Mutate only the dedicated negative-test item. Its source invoice must retain
  // its old option name/price snapshot while the current option becomes unavailable.
  let optionDefinitionMutated = false;
  try {
    await adminApi(page, 'PATCH', `/api/v1/admin/menu/items/${negativeCandidate.id}`, {
      version: Number(negativeCandidate.version ?? 1),
      option_groups: (negativeCandidate.option_groups || []).map((group) => ({
        name: group.name,
        key: group.key,
        selection_type: group.selection_type,
        is_required: group.is_required,
        min_selections: group.min_selections,
        max_selections: group.max_selections,
        sort_order: group.sort_order,
        values: (group.values || []).map((value) => ({
          name: value.name,
          price_delta: Number(value.price_delta) + 1000,
          is_default: value.is_default,
          is_available: false,
          sort_order: value.sort_order,
        })),
      })),
    });
    optionDefinitionMutated = true;

    const negativeSourceAfterMutationResponse = await adminApi(page, 'GET', `/api/v1/admin/orders/${negativeSourceOrder.id}`);
    const negativeSourceAfterMutation = negativeSourceAfterMutationResponse.order ?? negativeSourceAfterMutationResponse;
    const sourceSnapshotAfterMutation = negativeSourceAfterMutation.items?.[0]?.options ?? [];
    const sourceSnapshotNamesAfterMutation = sourceSnapshotAfterMutation.map((option) => option.value_name ?? option.valueName);
    const sourceSnapshotPricesAfterMutation = sourceSnapshotAfterMutation.map((option) => Number(option.price_delta ?? option.priceDelta));
    if (negativeSourceAfterMutation.status !== 'cancelled'
      || sourceSnapshotAfterMutation.length !== negativeSelectedValues.length
      || negativeSelectedValues.some((value) => !sourceSnapshotNamesAfterMutation.includes(value.name))
      || negativeSelectedValues.some((value) => !sourceSnapshotPricesAfterMutation.includes(Number(value.price_delta)))) {
      throw new Error(`${browserName}: changing the negative item's current option altered its immutable source invoice snapshot.`);
    }

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.location.pathname === '/admin/pos', null, { timeout: 30000 });
    await historyNav.waitFor({ state: 'visible', timeout: 15000 });
    await historyNav.click();
    await region.waitFor({ state: 'visible', timeout: 20000 });
    await region.locator('tr').filter({ hasText: negativeCandidate.name }).first().waitFor({ state: 'visible', timeout: 20000 });

    let unavailableDialogMessage = '';
    const unavailableDialogPromise = page.waitForEvent('dialog', { timeout: 15000 });
    page.once('dialog', (dialog) => {
      unavailableDialogMessage = dialog.message();
      void dialog.accept();
    });
    const unavailableTarget = await region.evaluate((root, identity) => {
      const rows = [...root.querySelectorAll('tr')].filter((row) => {
        const text = row.innerText || '';
        return (text.includes(identity.raw) || text.includes(identity.persian))
          && text.includes(identity.customerName)
          && text.includes(identity.itemName);
      });
      if (rows.length !== 1) return { clicked: false, matchingRows: rows.length };
      const button = [...rows[0].querySelectorAll('button')]
        .find((candidateButton) => (candidateButton.innerText || '').includes('سفارش مجدد'));
      if (!button) return { clicked: false, matchingRows: 1, reason: 'missing-reorder-button' };
      button.click();
      return { clicked: true, matchingRows: 1 };
    }, {
      raw: String(negativeSourceOrder.order_number),
      persian: String(negativeSourceOrder.order_number).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]),
      customerName,
      itemName: negativeCandidate.name,
    });
    if (!unavailableTarget.clicked) {
      throw new Error(`${browserName}: unavailable-option Reorder target was not unique: ${JSON.stringify(unavailableTarget)}`);
    }
    await unavailableDialogPromise;
    if (!unavailableDialogMessage.includes('ثبت مجدد سفارش') || !unavailableDialogMessage.includes('متوقف شد')) {
      throw new Error(`${browserName}: unavailable option did not fail closed: ${unavailableDialogMessage}`);
    }
    const afterUnavailableOrders = await adminApi(page, 'GET', `/api/v1/admin/orders?customer_id=${customer.id}&per_page=100`);
    const afterUnavailableCount = Array.isArray(afterUnavailableOrders) ? afterUnavailableOrders.length : 0;
    if (afterUnavailableCount !== beforeNegativeCount) {
      throw new Error(`${browserName}: unavailable-option Reorder created an order (before=${beforeNegativeCount}, after=${afterUnavailableCount}).`);
    }
  } finally {
    if (optionDefinitionMutated) {
      const latestNegativeItemResponse = await adminApi(page, 'GET', `/api/v1/admin/menu/items/${negativeCandidate.id}`);
      const latestNegativeItem = latestNegativeItemResponse.item ?? latestNegativeItemResponse;
      await adminApi(page, 'PATCH', `/api/v1/admin/menu/items/${negativeCandidate.id}`, {
        version: Number(latestNegativeItem.version),
        option_groups: (negativeCandidate.option_groups || []).map((group) => ({
          name: group.name,
          key: group.key,
          selection_type: group.selection_type,
          is_required: group.is_required,
          min_selections: group.min_selections,
          max_selections: group.max_selections,
          sort_order: group.sort_order,
          values: (group.values || []).map((value) => ({
            name: value.name,
            price_delta: value.price_delta,
            is_default: value.is_default,
            is_available: value.is_available,
            sort_order: value.sort_order,
          })),
        })),
      });
      const restoredResponse = await adminApi(page, 'GET', `/api/v1/admin/menu/items/${negativeCandidate.id}`);
      const restoredItem = restoredResponse.item ?? restoredResponse;
      const restoredValues = (restoredItem.option_groups || []).flatMap((group) => group.values || []);
      if (negativeSelectedValues.some((value) => !restoredValues.some((restored) => (
        restored.name === value.name
        && Number(restored.price_delta) === Number(value.price_delta)
        && restored.is_available === true
      )))) {
        throw new Error(`${browserName}: negative Reorder option fixture was not restored after the test.`);
      }
    }
    const preCleanupState = await page.evaluate(() => ({
      path: window.location.pathname,
      posTabLabels: [...document.querySelectorAll('[role="tab"]')]
        .map((tab) => (tab.textContent || '').trim())
        .filter((label) => label.includes('ثبت سفارش جدید')),
      posDraftKeys: Object.keys(window.sessionStorage).filter((key) => (
        key.startsWith('otragh:admin:pos-draft:v1:')
      )),
      workspaceKeys: Object.keys(window.sessionStorage).filter((key) => (
        key.startsWith('otragh:admin:workspace:v1:')
      )),
    }));
    console.log(JSON.stringify({ browser: browserName, scenario: 'pos-reorder-pre-cleanup', ...preCleanupState }));

      // Close every remaining POS tab, not merely the first close control in
      // document order. The Reorder fixture may have created or focused an
      // independent instance, and the next scenario must start with no POS draft.
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const posTabs = page.locator('[role="tab"]').filter({ hasText: 'ثبت سفارش جدید' });
        if (await posTabs.count() === 0) break;
    
        await posTabs.last().locator('button').first().click();
        const activeCloseButton = page.locator(
          '[role="tab"][aria-selected="true"] button[aria-label^="بستن تب ثبت سفارش جدید"]',
        );
        await activeCloseButton.waitFor({ state: 'visible', timeout: 10000 });
    
        const closeDialogPromise = page.waitForEvent('dialog', { timeout: 3000 }).catch(() => null);
        const closeClickPromise = activeCloseButton.evaluate((button) => {
          button.click();
          return true;
        });
        const closeDialog = await Promise.race([
          closeDialogPromise,
          closeClickPromise.then(() => null),
        ]);
        if (closeDialog) {
          if (!closeDialog.message().includes('پیش‌نویس')) {
            await closeDialog.dismiss();
            throw new Error(`${browserName}: Reorder cleanup close confirmation did not explain draft deletion.`);
          }
          await closeDialog.accept();
        }
        if (!(await closeClickPromise)) {
          throw new Error(`${browserName}: Reorder cleanup could not trigger active POS tab close.`);
        }
        await page.waitForTimeout(100);
        const closeProgress = await page.evaluate(() => ({
          posTabLabels: [...document.querySelectorAll('[role="tab"]')]
            .map((tab) => (tab.textContent || '').trim())
            .filter((label) => label.includes('ثبت سفارش جدید')),
          posDraftKeys: Object.keys(window.sessionStorage).filter((key) => (
            key.startsWith('otragh:admin:pos-draft:v1:')
          )),
        }));
        console.log(JSON.stringify({ browser: browserName, scenario: 'pos-reorder-close-progress', attempt, ...closeProgress }));
      }

    await page.goto(new URL('/admin', page.url()).toString(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 30000 });
  }

  console.log(JSON.stringify({
    browser: browserName,
    scenario: 'pos-reorder-unavailable-option',
    result: 'passed',
    historicalOptionValueUnavailable: true,
    reorderAbortedBeforeDraftMutation: true,
    sourceInvoiceSnapshotUnchanged: true,
    syntheticOptionFixtureRestored: true,
    noPartialOrderCreated: true,
  }));

  const remainingPosTabs = await page.locator('[role="tab"]').filter({ hasText: 'ثبت سفارش جدید' }).count();
  if (remainingPosTabs > 0) {
    throw new Error(`${browserName}: Reorder cleanup left ${remainingPosTabs} POS workspace tab(s) open.`);
  }

  const residualDraftKeys = await page.evaluate(() => Object.keys(window.sessionStorage).filter((key) => (
    key.startsWith('otragh:admin:pos-draft:v1:')
  )));
  if (residualDraftKeys.length > 0) {
    throw new Error(`${browserName}: Reorder cleanup left POS draft storage keys: ${residualDraftKeys.join(', ')}.`);
  }

  // Open a fresh POS instance immediately after Reorder cleanup and assert
  // that the live shared form is empty before the following invoice scenario.
  await page.getByRole('navigation').getByRole('button', {
    name: 'ثبت سفارش جدید (POS)',
    exact: true,
  }).click();
  await page.getByText('۲. انتخاب مشتری فاکتور', { exact: true }).waitFor({
    state: 'visible',
    timeout: 15000,
  });
  const residualCartItems = await page.getByTestId('pos-cart-item').allInnerTexts();
  if (residualCartItems.length > 0) {
    throw new Error(`${browserName}: fresh POS instance inherited stale Reorder cart rows: ${JSON.stringify(residualCartItems)}.`);
  }

  return {
    customerId: Number(customer.id),
    customerName,
    customerPhone,
    menuItemId: Number(candidate.id),
    optionValueIds,
    orderNumber: rawOrderNumber,
  };
}

async function verifyCustomerDossier(page, browserName, fixture) {
  // Reorder's source invoice is intentionally cancelled during its own cleanup.
  // Create a fresh active deferred synthetic invoice so the statement has a
  // legitimate ledger event to render without changing any real customer data.
  const statementOrderResult = await adminApi(page, 'POST', '/api/v1/admin/orders', {
    customer_id: Number(fixture.customerId),
    items: [{
      menu_item_id: Number(fixture.menuItemId),
      quantity: 1,
      options: fixture.optionValueIds.map((value_id) => ({ value_id: Number(value_id) })),
    }],
    payment_method: 'pos',
    settlement_terms: 'deferred',
    initial_payment: 0,
    delivery_type: 'delivery',
    delivery_fee: 0,
    packaging_type: 'simple',
    delivery_address: {
      label: 'E2E Statement',
      recipient_name: fixture.customerName,
      recipient_phone: fixture.customerPhone,
      address_line: 'Synthetic statement E2E address — no real delivery.',
    },
  }, `customer-statement-ui-${browserName}-${randomInt(100000, 999999)}`);
  const statementOrder = statementOrderResult.order ?? statementOrderResult;
  if (!statementOrder?.id || !statementOrder?.order_number) {
    throw new Error(`${browserName}: statement E2E could not create an active synthetic invoice.`);
  }
  const statementOrderNumber = String(statementOrder.order_number);

  const navigation = page.getByRole('navigation').first();
  const customersNavigation = navigation.getByRole('button', {
    name: 'مدیریت مشتریان',
    exact: true,
  });
  await customersNavigation.waitFor({ state: 'visible', timeout: 15000 });
  // The customer nav control can sit outside the viewport after Chromium's
  // synthetic table-scroll checks. Trigger its real DOM click handler here;
  // sidebar pan/scroll is covered by the dedicated workspace/browser checks.
  await customersNavigation.evaluate((button) => button.click());
  await page.waitForFunction(() => window.location.pathname === '/admin/customers', null, { timeout: 15000 });

  const search = page.getByPlaceholder('جستجو نام، تلفن یا کد اشتراک...', { exact: true });
  await search.waitFor({ state: 'visible', timeout: 15000 });
  await search.fill(fixture.customerName);

  const customerRow = page.locator('tr').filter({ hasText: fixture.customerName }).first();
  await customerRow.waitFor({ state: 'visible', timeout: 20000 });
  if (!(await customerRow.innerText()).includes(fixture.customerPhone)) {
    throw new Error(`${browserName}: customer search result did not preserve the synthetic phone identity.`);
  }

  await customerRow.getByRole('button', {
    name: 'مشاهده سوابق و فاکتورها',
    exact: true,
  }).click();

  const dossierHeading = page.getByRole('heading', {
    name: 'سوابق خرید و پرونده مشتری',
    exact: true,
  });
  await dossierHeading.waitFor({ state: 'visible', timeout: 15000 });

  const dossier = page.locator('div.fixed.inset-0').filter({ has: dossierHeading }).last();
  await dossier.waitFor({ state: 'visible', timeout: 10000 });
  const dossierText = await dossier.innerText();
  if (!dossierText.includes(fixture.customerName) || !dossierText.includes(fixture.customerPhone)) {
    throw new Error(`${browserName}: customer dossier did not display the matching synthetic customer identity.`);
  }

  await dossier.getByText('مجموع مبلغ فاکتورها', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  await dossier.getByText('پرداخت قطعی', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  await dossier.getByText('مانده بدهی', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });

  await page.getByRole('button', { name: 'فاکتورها و سوابق خرید', exact: true }).click();
  const persianOrderNumber = statementOrderNumber.replace(/\\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  await page.waitForFunction(({ raw, persian }) => {
    const text = document.body.innerText;
    return text.includes(raw) || text.includes(persian);
  }, { raw: statementOrderNumber, persian: persianOrderNumber }, { timeout: 15000 });

  await page.getByRole('button', { name: 'دریافت‌ها و تسویه', exact: true }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'صورت‌حساب یکپارچه', exact: true }).click();
  await page.getByRole('heading', { name: 'صورت‌حساب یکپارچه مشتری', exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await dossier.getByText('مانده پایان بازه', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await dossier.getByText('جمع بدهکار', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await dossier.getByText('جمع بستانکار', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await dossier.getByText('مانده نهایی', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForFunction(({ raw, persian }) => {
    const text = document.body.innerText;
    return text.includes(raw) || text.includes(persian);
  }, { raw: statementOrderNumber, persian: persianOrderNumber }, { timeout: 15000 });

  const statementExport = page.waitForEvent('download', { timeout: 15000 });
  await dossier.getByRole('button', { name: 'خروجی Excel (CSV)', exact: true }).click();
  const statementDownload = await statementExport;
  if (!statementDownload.suggestedFilename().startsWith('otragh-customer-statement-')) {
    throw new Error(`${browserName}: customer statement export returned an unexpected filename.`);
  }

  await page.getByRole('button', { name: 'فاکتورها و سوابق خرید', exact: true }).click();

  // Select the invoice card created for this statement scenario. The customer
  // may have older invoices too, so choosing the last print button is not a
  // reliable association between the preview and the source invoice.
  const statementInvoiceCard = dossier.locator('div.rounded-2xl.border').filter({
    hasText: new RegExp(`${statementOrderNumber}|${persianOrderNumber}`),
  }).first();
  await statementInvoiceCard.waitFor({ state: 'visible', timeout: 10000 });
  const printInvoiceButton = statementInvoiceCard.getByRole('button', { name: 'چاپ فاکتور', exact: true });
  await printInvoiceButton.waitFor({ state: 'visible', timeout: 10000 });
  await printInvoiceButton.click();
  await page.getByText('پیش‌نمایش فاکتور چاپی (POS)', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
  const printArea = page.locator('#thermal-print-area');
  await printArea.waitFor({ state: 'visible', timeout: 10000 });
  const printText = await printArea.innerText();
  if (!printText.includes(persianOrderNumber) && !printText.includes(statementOrderNumber)) {
    throw new Error(`${browserName}: thermal invoice preview did not contain the source invoice number.`);
  }
  const closePrintPreview = page.locator('div.fixed.inset-0').last().getByRole('button').first();
  await closePrintPreview.click();

  console.log(JSON.stringify({
    browser: browserName,
    scenario: 'customer-dossier-read-only',
    result: 'passed',
    customerSearch: true,
    customerIdentity: true,
    financialSummarySections: true,
    invoiceHistory: true,
    thermalInvoicePreview: true,
    settlementTabNavigation: true,
    customerStatementTab: true,
    customerStatementExport: true,
    noCustomerOrFinancialMutation: true,
  }));

  const closeDossier = dossier.getByRole('button').first();
  await closeDossier.click().catch(() => {});
}

async function verifyAdminCatalogCrudAvailability(page, browserName) {
  if (apiTargetLabel !== 'Local CI') {
    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'admin-catalog-crud-availability',
      result: 'skipped',
      reason: 'local-ci-only',
    }));
    return;
  }

  // Earlier responsive table checks leave Chromium at the mobile viewport.
  // The catalog workflow is a desktop Admin interaction and must not inherit that state.
  await page.setViewportSize({ width: 1024, height: 768 });

  const suffix = browserName + '-' + randomInt(100000, 999999);
  const categoryName = 'Local E2E Catalog ' + suffix;
  const renamedCategoryName = categoryName + ' Updated';
  const itemName = 'Local E2E Menu Item ' + suffix;
  const updatedItemName = itemName + ' Updated';
  let categoryId = null;
  let itemId = null;
  let scenarioError = null;
  const cleanupErrors = [];

  const readAdminItems = async (name) => {
    const result = await adminApi(
      page,
      'GET',
      '/api/v1/admin/menu/items?search=' + encodeURIComponent(name) + '&per_page=100&page=1',
    );
    return Array.isArray(result) ? result : [];
  };

  const readStorefrontItems = async () => {
    const storefront = await adminApi(page, 'GET', '/api/v1/storefront?include=categories');
    return Array.isArray(storefront?.items) ? storefront.items : [];
  };

  const waitForMutation = async (method, path, expectedStatus, action) => {
    const responsePromise = page.waitForResponse(
      (response) => response.url().includes(path) && response.request().method() === method,
      { timeout: 30000 },
    );
    await action();
    const response = await responsePromise;
    if (response.status() !== expectedStatus) {
      throw new Error(
        browserName + ': catalog ' + method + ' ' + path + ' returned HTTP ' + response.status() + ', expected ' + expectedStatus + '.',
      );
    }
    return response.json();
  };

  try {
    const menuNavigation = page.getByRole('navigation').getByRole('button', {
      name: 'مدیریت منوی غذاها',
      exact: true,
    });
    await menuNavigation.waitFor({ state: 'visible', timeout: 15000 });
    await menuNavigation.click();
    await page.getByRole('heading', { level: 1, name: 'اصلاح و بارگذاری آیتم‌های منو', exact: true }).waitFor({
      state: 'visible',
      timeout: 20000,
    });

    await page.getByRole('button', { name: 'مدیریت دسته‌بندی‌ها', exact: true }).click();
    let categoryModal = page.locator('div.fixed.inset-0').last();
    const categoryNameInput = categoryModal.locator('input[placeholder^="نام دسته"]');
    await categoryNameInput.waitFor({ state: 'visible', timeout: 10000 });
    await categoryNameInput.fill(categoryName);

    const createdCategoryPayload = await waitForMutation(
      'POST',
      '/api/v1/admin/menu/categories',
      201,
      async () => {
        await categoryModal.getByRole('button', { name: 'افزودن دسته‌بندی', exact: true }).click();
      },
    );
    categoryId = Number(createdCategoryPayload?.data?.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new Error(browserName + ': category create response did not contain a valid synthetic category ID.');
    }

    await categoryModal.getByText(categoryName, { exact: true }).waitFor({
      state: 'visible',
      timeout: 15000,
    });
    const categoryEditButton = categoryModal
      .getByText(categoryName, { exact: true })
      .locator('xpath=../..')
      .getByRole('button', { name: 'ویرایش', exact: true });
    await categoryEditButton.click();
    await categoryModal.locator('input[type="text"]').last().fill(renamedCategoryName);
    await categoryModal.locator('input[type="number"]').fill('777');

    await waitForMutation(
      'PATCH',
      '/api/v1/admin/menu/categories/' + categoryId,
      200,
      async () => {
        await categoryModal.getByRole('button', { name: 'ذخیره', exact: true }).click();
      },
    );
    await categoryModal.getByText(renamedCategoryName, { exact: true }).waitFor({
      state: 'visible',
      timeout: 15000,
    });
    const persistedCategories = await adminApi(page, 'GET', '/api/v1/admin/menu/categories?per_page=100&page=1');
    const persistedCategory = (Array.isArray(persistedCategories) ? persistedCategories : [])
      .find((category) => Number(category.id) === categoryId);
    if (
      !persistedCategory
      || persistedCategory.name !== renamedCategoryName
      || Number(persistedCategory.sort_order) !== 777
    ) {
      throw new Error(browserName + ': renamed category did not persist in the Admin API.');
    }
    await categoryModal.getByRole('button', { name: 'بستن', exact: true }).click();

    await page.getByRole('button', { name: 'تعریف غذای جدید منو', exact: true }).click();
    let itemModal = page.locator('div.fixed.inset-0').last();
    await itemModal.getByRole('heading', { name: 'افزودن آیتم جدید به منو', exact: true }).waitFor({
      state: 'visible',
      timeout: 10000,
    });
    await itemModal.locator('input[placeholder="مثال: بریونی طعم لیمویی (۸ تایی)"]').fill(itemName);
    await itemModal.locator('input[inputmode="numeric"]').first().fill('195000');
    await itemModal.locator('select').nth(1).selectOption(String(categoryId));
    await itemModal.locator('textarea').first().fill('Synthetic Local CI catalog browser fixture.');

    const createdItemPayload = await waitForMutation(
      'POST',
      '/api/v1/admin/menu/items',
      201,
      async () => {
        await itemModal.getByRole('button', { name: 'ذخیره و افزودن به منو', exact: true }).click();
      },
    );
    itemId = Number(createdItemPayload?.data?.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw new Error(browserName + ': menu item create response did not contain a valid synthetic item ID.');
    }

    const initialAdminItem = (await readAdminItems(itemName)).find((item) => Number(item.id) === itemId);
    if (
      !initialAdminItem
      || initialAdminItem.is_available !== true
      || Number(initialAdminItem.category_id) !== categoryId
    ) {
      throw new Error(browserName + ': newly created menu item did not persist in the Admin catalog under the synthetic category.');
    }
    const initiallyVisible = (await readStorefrontItems()).some((item) => Number(item.id) === itemId);
    if (!initiallyVisible) {
      throw new Error(browserName + ': available synthetic menu item was not visible in the public storefront.');
    }

    const menuSearch = page.getByPlaceholder('جستجو در نام و دسته‌بندی...');
    await menuSearch.fill(itemName);
    let itemRow = page.locator('tbody tr').filter({ hasText: itemName }).first();
    await itemRow.waitFor({ state: 'visible', timeout: 15000 });
    await itemRow.getByText('موجود', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
    await itemRow.getByRole('button', { name: 'ویرایش', exact: true }).click();

    itemModal = page.locator('div.fixed.inset-0').last();
    await itemModal.getByRole('heading', { name: 'ویرایش آیتم غذایی منو', exact: true }).waitFor({
      state: 'visible',
      timeout: 10000,
    });
    await itemModal.locator('input[placeholder="مثال: بریونی طعم لیمویی (۸ تایی)"]').fill(updatedItemName);
    await itemModal.locator('input[inputmode="numeric"]').first().fill('210000');
    await itemModal.locator('textarea').first().fill('Updated synthetic catalog description.');
    await itemModal.locator('label').filter({ hasText: 'ناموجود موقت' }).locator('input[type="radio"]').check({ force: true });

    await waitForMutation(
      'PATCH',
      '/api/v1/admin/menu/items/' + itemId,
      200,
      async () => {
        await itemModal.getByRole('button', { name: 'ثبت و بروزرسانی تغییرات', exact: true }).click();
      },
    );

    const unavailableAdminItem = (await readAdminItems(updatedItemName)).find((item) => Number(item.id) === itemId);
    if (
      !unavailableAdminItem
      || unavailableAdminItem.is_available !== false
      || unavailableAdminItem.archived_at !== null
      || unavailableAdminItem.description !== 'Updated synthetic catalog description.'
      || Number(unavailableAdminItem.price) <= Number(initialAdminItem.price)
    ) {
      throw new Error(browserName + ': unavailable item was not retained with updated fields in the Admin catalog.');
    }
    const hiddenFromStorefront = !(await readStorefrontItems()).some((item) => Number(item.id) === itemId);
    if (!hiddenFromStorefront) {
      throw new Error(browserName + ': unavailable synthetic menu item remained visible in the public storefront.');
    }

    await menuSearch.fill(updatedItemName);
    itemRow = page.locator('tbody tr').filter({ hasText: updatedItemName }).first();
    await itemRow.waitFor({ state: 'visible', timeout: 15000 });
    await itemRow.getByText('ناموجود', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByRole('navigation').getByRole('button', {
      name: 'مدیریت منوی غذاها',
      exact: true,
    }).waitFor({ state: 'visible', timeout: 20000 });
    await page.getByRole('navigation').getByRole('button', {
      name: 'مدیریت منوی غذاها',
      exact: true,
    }).click();

    const reloadedCategories = await adminApi(page, 'GET', '/api/v1/admin/menu/categories?per_page=100&page=1');
    const reloadedCategory = (Array.isArray(reloadedCategories) ? reloadedCategories : [])
      .find((category) => Number(category.id) === categoryId);
    if (
      !reloadedCategory
      || reloadedCategory.name !== renamedCategoryName
      || Number(reloadedCategory.sort_order) !== 777
    ) {
      throw new Error(browserName + ': category name or sort order did not persist after full page reload.');
    }

    const reloadedItem = (await readAdminItems(updatedItemName))
      .find((item) => Number(item.id) === itemId);
    if (
      !reloadedItem
      || reloadedItem.is_available !== false
      || reloadedItem.archived_at !== null
      || reloadedItem.description !== 'Updated synthetic catalog description.'
      || Number(reloadedItem.price) !== 210000
    ) {
      throw new Error(browserName + ': menu item fields or unavailable state did not persist after full page reload.');
    }

    const reloadedSearch = page.getByPlaceholder('جستجو در نام و دسته‌بندی...');
    await reloadedSearch.waitFor({ state: 'visible', timeout: 20000 });
    await reloadedSearch.fill(updatedItemName);
    itemRow = page.locator('tbody tr').filter({ hasText: updatedItemName }).first();
    await itemRow.waitFor({ state: 'visible', timeout: 15000 });
    await itemRow.getByText('ناموجود', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });

    await itemRow.getByRole('button', { name: 'ویرایش', exact: true }).click();
    itemModal = page.locator('div.fixed.inset-0').last();
    await itemModal.getByRole('heading', { name: 'ویرایش آیتم غذایی منو', exact: true }).waitFor({
      state: 'visible',
      timeout: 10000,
    });
    await itemModal.locator('label').filter({ hasText: 'موجود در منو' }).locator('input[type="radio"]').check({ force: true });

    await waitForMutation(
      'PATCH',
      '/api/v1/admin/menu/items/' + itemId,
      200,
      async () => {
        await itemModal.getByRole('button', { name: 'ثبت و بروزرسانی تغییرات', exact: true }).click();
      },
    );

    const availableAdminItem = (await readAdminItems(updatedItemName)).find((item) => Number(item.id) === itemId);
    if (!availableAdminItem || availableAdminItem.is_available !== true) {
      throw new Error(browserName + ': re-enabled item did not persist as available in the Admin catalog.');
    }
    const visibleAfterReenable = (await readStorefrontItems()).some((item) => Number(item.id) === itemId);
    if (!visibleAfterReenable) {
      throw new Error(browserName + ': re-enabled synthetic menu item did not return to the public storefront.');
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'admin-catalog-crud-availability',
      result: 'passed',
      categoryCreatedAndRenamed: true,
      itemCreatedAndEdited: true,
      unavailableRetainedInAdmin: true,
      unavailableHiddenFromStorefront: true,
      availabilityRestoredAfterReload: true,
    }));
  } catch (error) {
    scenarioError = error;
    throw error;
  } finally {
    if (!itemId) {
      const possibleItems = await readAdminItems(itemName).catch(() => []);
      const recoveredItem = possibleItems.find((item) => item?.id);
      if (recoveredItem) itemId = Number(recoveredItem.id);
    }
    if (!categoryId) {
      const possibleCategories = await adminApi(page, 'GET', '/api/v1/admin/menu/categories?per_page=100&page=1').catch(() => []);
      const recoveredCategory = (Array.isArray(possibleCategories) ? possibleCategories : [])
        .find((category) => category?.name === categoryName || category?.name === renamedCategoryName);
      if (recoveredCategory) categoryId = Number(recoveredCategory.id);
    }

    // Attempt each archive independently so one cleanup failure never suppresses
    // the second attempt. Category archival may correctly reject while an item remains active.
    if (itemId) {
      try {
        const archivedItem = await adminApi(page, 'DELETE', '/api/v1/admin/menu/items/' + itemId, {
          reason: 'Local CI E2E cleanup — synthetic catalog browser fixture',
        });
        if (archivedItem?.archived !== true && archivedItem?.data?.archived !== true) {
          throw new Error('Item archive endpoint did not confirm archived=true.');
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cleanupErrors.push('item: ' + message.slice(0, 250));
      }
    }
    if (categoryId) {
      try {
        const archivedCategory = await adminApi(page, 'DELETE', '/api/v1/admin/menu/categories/' + categoryId, {
          reason: 'Local CI E2E cleanup — synthetic catalog browser fixture',
        });
        if (archivedCategory?.archived !== true && archivedCategory?.data?.archived !== true) {
          throw new Error('Category archive endpoint did not confirm archived=true.');
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cleanupErrors.push('category: ' + message.slice(0, 250));
      }
    }
    if (cleanupErrors.length > 0) {
      console.error(JSON.stringify({
        browser: browserName,
        scenario: 'admin-catalog-crud-availability',
        cleanup: 'failed',
        errors: cleanupErrors,
      }));
    }

    if (cleanupErrors.length > 0 && !scenarioError) {
      throw new Error(browserName + ': synthetic catalog cleanup failed: ' + cleanupErrors.join('; '));
    }
  }
}

const THERMAL_INVOICE_MODAL_SELECTOR = '[data-testid="thermal-invoice-modal"]';
const POS_WORKSPACE_TAB_SELECTOR = '[data-testid="admin-workspace-tab"][data-tab-section="pos"]';
const ACTIVE_POS_TAB_CLOSE_SELECTOR = '[data-testid="admin-workspace-tab"][data-tab-section="pos"][aria-selected="true"] button[aria-label^="بستن تب ثبت سفارش جدید"]';
const POS_TAB_CLOSE_BUTTONS_SELECTOR = POS_WORKSPACE_TAB_SELECTOR + ' button[aria-label^="بستن تب ثبت سفارش جدید"]';

async function closeThermalInvoicePreview(page, { waitForOpen = false, timeout = 15000, viaDom = false } = {}) {
  const modal = page.locator(THERMAL_INVOICE_MODAL_SELECTOR);
  if (waitForOpen) {
    await modal.waitFor({ state: 'visible', timeout });
  } else {
    const appeared = await modal.waitFor({ state: 'visible', timeout: 1500 }).then(() => true).catch(() => false);
    if (!appeared) return false;
  }
  const closeButton = modal.getByRole('button', { name: 'بستن پیش‌نمایش فاکتور', exact: true });
  await closeButton.waitFor({ state: 'visible', timeout });
  if (viaDom) {
    await closeButton.evaluate((button) => { button.click(); return true; });
  } else {
    await closeButton.click({ timeout });
  }
  await modal.waitFor({ state: 'detached', timeout });
  return true;
}

async function describeVisibleAdminOverlays(page) {
  return page.evaluate(() => [...document.querySelectorAll('div.fixed.inset-0')]
    .filter((element) => {
      const style = window.getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && element.getBoundingClientRect().width > 0;
    })
    .map((element) => ({
      testId: element.getAttribute('data-testid') || '',
      text: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
    })));
}

async function verifyDuplicateNonPosWorkspaceState(page, browserName) {
  if (apiTargetLabel !== 'Local CI') {
    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'admin-duplicate-non-pos-view-state',
      result: 'skipped',
      reason: 'local-ci-only',
    }));
    return;
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(baseUrl + '/admin', { waitUntil: 'domcontentloaded' });
  await page.getByTestId('admin-new-tab-button').waitFor({ state: 'visible', timeout: 20000 });

  const workspaceTab = (section, index) =>
    page.locator(`[data-testid="admin-workspace-tab"][data-tab-section="${section}"]`).nth(index);

  const closeTabsOfSection = async (section) => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const count = await page.locator(`[data-testid="admin-workspace-tab"][data-tab-section="${section}"]`).count();
      if (count === 0) return;
      await page.locator(`[data-testid="admin-workspace-tab"][data-tab-section="${section}"] button[aria-label^="بستن تب"]`).last().click();
      await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 0, `[data-testid="admin-workspace-tab"][data-tab-section="${section}"]`, { timeout: 10000 }).catch(() => {});
    }
    if (await page.locator(`[data-testid="admin-workspace-tab"][data-tab-section="${section}"]`).count() !== 0) {
      throw new Error(`${browserName}: could not close ${section} workspace tabs before duplicate-state check.`);
    }
  };

  const openSectionTabViaPicker = async (section) => {
    await page.getByTestId('admin-new-tab-button').click();
    const option = page.locator(`[data-testid="admin-new-tab-option"][data-tab-section="${section}"]`);
    await option.waitFor({ state: 'visible', timeout: 10000 });
    await option.click();
    await page.waitForFunction((sectionName) => {
      const active = document.querySelector('[data-testid="admin-workspace-tab"][aria-selected="true"]');
      return Boolean(active && active.getAttribute('data-tab-section') === sectionName);
    }, section, { timeout: 10000 });
  };

  try {
    const waitActiveTabId = async (tabId) => {
      await page.waitForFunction((id) => {
        const active = document.querySelector('[data-testid="admin-workspace-tab"][aria-selected="true"]');
        return active?.getAttribute('data-tab-id') === id;
      }, tabId, { timeout: 10000 });
    };

    // --- Duplicate Customers tabs: search state must not bleed. ---
    await closeTabsOfSection('customers');
    await openSectionTabViaPicker('customers');
    await openSectionTabViaPicker('customers');
    await waitActiveTabId('customers-2');
    const customerSearch = page.getByTestId('admin-customers-search');
    await customerSearch.waitFor({ state: 'visible', timeout: 15000 });
    if ((await customerSearch.inputValue()) !== '') {
      throw new Error(`${browserName}: a new duplicate Customers tab inherited another tab's search value.`);
    }
    await customerSearch.fill('09120000002');
    await workspaceTab('customers', 0).locator('button').first().click();
    await waitActiveTabId('customers-1');
    if ((await customerSearch.inputValue()) !== '') {
      throw new Error(`${browserName}: Customers tab 2 search bled into Customers tab 1.`);
    }
    await customerSearch.fill('09120000001');
    await workspaceTab('customers', 1).locator('button').first().click();
    await waitActiveTabId('customers-2');
    if ((await customerSearch.inputValue()) !== '09120000002') {
      throw new Error(`${browserName}: Customers tab 2 search was lost after switching away.`);
    }
    await workspaceTab('customers', 0).locator('button').first().click();
    await waitActiveTabId('customers-1');
    if ((await customerSearch.inputValue()) !== '09120000001') {
      throw new Error(`${browserName}: Customers tab 1 search was lost after switching back.`);
    }

    // --- Duplicate History tabs: search state must not bleed. ---
    await closeTabsOfSection('history');
    await openSectionTabViaPicker('history');
    await openSectionTabViaPicker('history');
    await waitActiveTabId('history-2');
    const historySearch = page.getByTestId('admin-history-search');
    await historySearch.waitFor({ state: 'visible', timeout: 15000 });
    if ((await historySearch.inputValue()) !== '') {
      throw new Error(`${browserName}: a new duplicate History tab inherited another tab's search value.`);
    }
    await historySearch.fill('E2E-HISTORY-2');
    await workspaceTab('history', 0).locator('button').first().click();
    await waitActiveTabId('history-1');
    if ((await historySearch.inputValue()) !== '') {
      throw new Error(`${browserName}: History tab 2 search bled into History tab 1.`);
    }
    await historySearch.fill('E2E-HISTORY-1');
    await workspaceTab('history', 1).locator('button').first().click();
    await waitActiveTabId('history-2');
    if ((await historySearch.inputValue()) !== 'E2E-HISTORY-2') {
      throw new Error(`${browserName}: History tab 2 search was lost after switching away.`);
    }
    await workspaceTab('history', 0).locator('button').first().click();
    await waitActiveTabId('history-1');
    if ((await historySearch.inputValue()) !== 'E2E-HISTORY-1') {
      throw new Error(`${browserName}: History tab 1 search was lost after switching back.`);
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'admin-duplicate-non-pos-view-state',
      result: 'passed',
      duplicateCustomersIsolated: true,
      duplicateHistoryIsolated: true,
      independentRestore: true,
      noStateBleed: true,
    }));
  } finally {
    await closeTabsOfSection('history').catch(() => {});
    await closeTabsOfSection('customers').catch(() => {});
  }
}

async function verifyAdminPosUiInvoiceCreation(page, browserName) {
  if (apiTargetLabel !== 'Local CI') {
    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'admin-pos-ui-invoice-creation',
      result: 'skipped',
      reason: 'local-ci-only',
    }));
    return;
  }

  await page.setViewportSize({ width: 1280, height: 900 });

  const suffix = browserName + '-' + randomInt(100000, 999999);
  const customerName = 'Local POS UI E2E ' + suffix;
  let customerPhone = '';
  const customerAddress = 'نشانی مصنوعی POS UI E2E — فقط Local CI';
  const itemName = 'Local POS UI Item ' + suffix;
  const itemSlug = 'local-pos-ui-' + suffix.toLowerCase();
  let customerId = null;
  let customerVersion = 1;
  let adminUserId = null;
  let itemId = null;
  let orderId = null;
  let idempotencyKey = null;
  let scenarioError = null;
  const cleanupErrors = [];

  const readCustomerByPhone = async () => {
    if (!customerPhone) return null;
    const result = await adminApi(
      page,
      'GET',
      '/api/v1/admin/customers?search=' + encodeURIComponent(customerPhone) + '&per_page=20',
    ).catch(() => []);
    return (Array.isArray(result) ? result : []).find((customer) => customer?.phone === customerPhone) ?? null;
  };

  const readItemBySlug = async () => {
    const result = await adminApi(
      page,
      'GET',
      '/api/v1/admin/menu/items?search=' + encodeURIComponent(itemName) + '&per_page=100&page=1',
    ).catch(() => []);
    return (Array.isArray(result) ? result : []).find((item) => item?.slug === itemSlug) ?? null;
  };

  const readCustomerOrders = async () => {
    if (!customerId) return [];
    const result = await adminApi(
      page,
      'GET',
      '/api/v1/admin/orders?customer_id=' + customerId + '&per_page=100&page=1',
    ).catch(() => []);
    return Array.isArray(result) ? result : [];
  };

  try {
    const categories = await adminApi(page, 'GET', '/api/v1/admin/menu/categories?per_page=100&page=1');
    const activeCategory = (Array.isArray(categories) ? categories : []).find((category) => category?.id && !category?.archived_at);
    if (!activeCategory) {
      throw new Error(apiTargetLabel + ' E2E cannot create its POS UI fixture because no active menu category exists.');
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidatePhone = '09' + String(randomInt(100000000, 999999999)).padStart(9, '0');
      const collisions = await adminApi(
        page,
        'GET',
        '/api/v1/admin/customers?search=' + encodeURIComponent(candidatePhone) + '&per_page=20',
      );
      if (Array.isArray(collisions) && collisions.length === 0) {
        customerPhone = candidatePhone;
        break;
      }
    }
    if (!customerPhone) {
      throw new Error(browserName + ': could not allocate a unique synthetic customer phone after three collision checks.');
    }

    const createdItem = await adminApi(page, 'POST', '/api/v1/admin/menu/items', {
      name: itemName,
      slug: itemSlug,
      category_id: Number(activeCategory.id),
      price: 180000,
      unit: 'portion',
      description: 'Synthetic item for Local POS UI Browser E2E.',
      is_available: true,
      is_featured: false,
      tracks_daily_stock: false,
      option_groups: [],
    });
    itemId = Number(createdItem?.id ?? createdItem?.item?.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw new Error(browserName + ': POS UI synthetic menu item response did not contain a valid ID.');
    }

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByRole('navigation').waitFor({ state: 'visible', timeout: 15000 });

    const posNavigation = page.getByRole('navigation').getByRole('button', {
      name: 'ثبت سفارش جدید (POS)',
      exact: true,
    });
    await posNavigation.waitFor({ state: 'visible', timeout: 15000 });
    await posNavigation.click();
    await page.getByText('۲. انتخاب مشتری فاکتور', { exact: true }).waitFor({
      state: 'visible',
      timeout: 20000,
    });

    // Open a second POS instance. The invoice will be submitted from pos-2
    // while a separate pos-1 draft is retained and restored afterwards.
    await page.evaluate(() => {
      const plus = [...document.querySelectorAll('button')].find((button) =>
        (button.getAttribute('aria-label') || '').includes('باز کردن بخش در تب جدید'),
      );
      if (!plus) throw new Error('POS workspace duplicate-tab control was not found.');
      plus.click();
    });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const item = [...document.querySelectorAll('button')].find((candidate) =>
        (candidate.textContent || '').trim().startsWith('ثبت سفارش جدید (POS)')
        && candidate.closest('.absolute'),
      );
      if (!item) throw new Error('POS workspace picker item was not found.');
      item.click();
    });
    await page.waitForFunction(() => {
      const labels = [...document.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent || '');
      return labels.some((label) => label.includes('(۱)')) && labels.some((label) => label.includes('(۲)'));
    }, null, { timeout: 15000 });

    const quickCustomerButton = page.getByRole('button', { name: 'مشتری جدید', exact: true }).last();
    await quickCustomerButton.click();
    const quickCustomerModal = page.locator('div.fixed.inset-0').last();
    await quickCustomerModal.locator('input[placeholder="مثال: سینا الطافی"]').fill(customerName);
    await quickCustomerModal.locator('input[placeholder="مثال: 09117400281"]').fill(customerPhone);
    await quickCustomerModal.locator('textarea[placeholder="خیابان، کوچه، پلاک، واحد"]').fill(customerAddress);

    const customerResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/customers')
        && response.request().method() === 'POST',
      { timeout: 30000 },
    );
    await quickCustomerModal.getByRole('button', { name: 'ثبت مشتری در دیتابیس', exact: true }).click();
    const customerResponse = await customerResponsePromise;
    if (customerResponse.status() !== 201) {
      throw new Error(browserName + ': Quick Customer UI returned HTTP ' + customerResponse.status() + ', expected 201.');
    }
    const customerPayload = await customerResponse.json();
    const createdCustomer = customerPayload?.data;
    customerId = Number(createdCustomer?.id);
    customerVersion = Number(createdCustomer?.version ?? 1);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      throw new Error(browserName + ': Quick Customer UI response did not contain a valid synthetic customer ID.');
    }
    const me = await adminApi(page, 'GET', '/api/v1/me');
    adminUserId = String(me.user?.id ?? me.id ?? '');
    if (!adminUserId) throw new Error(browserName + ': Admin identity was unavailable for cross-instance draft assertions.');

    await page.getByText(customerName, { exact: true }).waitFor({ state: 'visible', timeout: 15000 });

    const itemCard = page.locator('[role="button"]:visible').filter({ hasText: itemName }).first();
    await itemCard.waitFor({ state: 'visible', timeout: 20000 });
    await itemCard.click({ position: { x: 30, y: 20 } });
    await page.locator('p').filter({ hasText: itemName }).last().waitFor({
      state: 'visible',
      timeout: 10000,
    });

    const deferredCheckbox = page.getByRole('checkbox', {
      name: 'فروش نسیه (دریافت بعدی)',
      exact: true,
    });
    await deferredCheckbox.check();

    const draftHandle = await page.waitForFunction(({ prefix, expectedCustomerId, expectedItemId }) => {
      for (const key of Object.keys(window.sessionStorage)) {
        if (!key.startsWith(prefix)) continue;
        try {
          const draft = JSON.parse(window.sessionStorage.getItem(key) || 'null');
          if (
            draft
            && draft.customerId === expectedCustomerId
            && draft.deferredSettlement === true
            && Number(draft.initialPayment || 0) === 0
            && Array.isArray(draft.items)
            && draft.items.some((item) => item.menuItemId === expectedItemId && Number(item.quantity) === 1)
          ) return draft;
        } catch {
          // Ignore unrelated or malformed draft keys.
        }
      }
      return false;
    }, {
      prefix: 'otragh:admin:pos-draft:v1:',
      expectedCustomerId: String(customerId),
      expectedItemId: String(itemId),
    }, { timeout: 20000 });
    const draftSnapshot = await draftHandle.jsonValue();
    idempotencyKey = draftSnapshot?.idempotencyKey;
    if (typeof idempotencyKey !== 'string' || !/^pos-[A-Za-z0-9-]{8,120}$/.test(idempotencyKey)) {
      throw new Error(browserName + ': POS draft did not persist a valid idempotency key before reload.');
    }

    // Seed a valid, distinct pos-1 draft after capturing pos-2's live draft.
    // This lets the UI submit pos-2 and prove that only its own key is removed.
    const preservedDraftKey = `pos-e2e-preserved-${suffix.toLowerCase()}`;
    await page.evaluate(({ adminUserId, customerId, itemId, preservedDraftKey }) => {
      const key = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
      window.sessionStorage.setItem(key, JSON.stringify({
        version: 1,
        updatedAt: Date.now(),
        customerId: String(customerId),
        items: [{ menuItemId: String(itemId), quantity: 2, options: [] }],
        idempotencyKey: preservedDraftKey,
        paymentMethod: 'pos',
        isSnappfood: false,
        deferredSettlement: false,
        initialPayment: 0,
        couponCode: '',
        discountMode: 'amount',
        discount: 0,
        discountPercent: 0,
        discountInput: '',
        deliveryType: 'pickup',
        deliveryFee: 0,
        packagingType: 'none',
      }));
    }, { adminUserId, customerId, itemId, preservedDraftKey });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.location.pathname === '/admin/pos', null, { timeout: 30000 });
    const restoredWorkspaceTabId = await page.evaluate((adminUserId) => {
      const key = `otragh:admin:workspace:v1:${encodeURIComponent(adminUserId)}`;
      try {
        const snapshot = JSON.parse(window.sessionStorage.getItem(key) || 'null');
        return snapshot?.activeTabId ?? null;
      } catch {
        return null;
      }
    }, adminUserId);
    if (restoredWorkspaceTabId !== 'pos-2') {
      throw new Error(browserName + ': POS workspace did not restore submitted tab pos-2 as active; got ' + String(restoredWorkspaceTabId));
    }
    await page.getByText('۲. انتخاب مشتری فاکتور', { exact: true }).waitFor({
      state: 'visible',
      timeout: 20000,
    });
    await page.getByText(customerName, { exact: true }).waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('p').filter({ hasText: itemName }).last().waitFor({
      state: 'visible',
      timeout: 20000,
    });
    if (!(await deferredCheckbox.isChecked())) {
      throw new Error(browserName + ': deferred settlement selection was not restored after full page reload.');
    }

    const submitOrderButton = page.getByRole('button', {
      name: 'ثبت نهایی سفارش و صدور فاکتور',
      exact: true,
    });
    await submitOrderButton.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForFunction(() => {
      const button = [...document.querySelectorAll('button')]
        .find((candidate) => (candidate.innerText || '').trim() === 'ثبت نهایی سفارش و صدور فاکتور');
      return Boolean(button && !button.disabled);
    }, null, { timeout: 15000 });

    const orderResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/orders')
        && response.request().method() === 'POST',
      { timeout: 30000 },
    );
    await submitOrderButton.click();
    const orderResponse = await orderResponsePromise;
    if (orderResponse.status() !== 201) {
      throw new Error(browserName + ': POS UI invoice creation returned HTTP ' + orderResponse.status() + ', expected 201.');
    }
    const orderPayload = await orderResponse.json();
    const createdOrder = orderPayload?.data?.order ?? orderPayload?.data;
    orderId = Number(createdOrder?.id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new Error(browserName + ': POS UI invoice response did not contain a valid order ID.');
    }

    // The Playwright response waiter resolves when the HTTP response arrives,
    // before React's submit handler has necessarily completed its post-success
    // state reset and draft cleanup. Wait for the storage invariant rather than
    // racing the event handler (Firefox is especially likely to expose this).
    await page.waitForFunction((adminUserId) => {
      const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
      const submittedKey = `${baseKey}:pos-2`;
      const otherRaw = window.sessionStorage.getItem(baseKey);
      let otherDraft = null;
      try { otherDraft = otherRaw ? JSON.parse(otherRaw) : null; } catch { return false; }
      return window.sessionStorage.getItem(submittedKey) === null
        && otherRaw !== null
        && Array.isArray(otherDraft?.items)
        && otherDraft.items.length === 1
        && Number(otherDraft.items[0]?.quantity) === 2;
    }, adminUserId, { timeout: 10000 });

    const draftKeysAfterSubmit = await page.evaluate((adminUserId) => {
      const baseKey = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
      const activeKey = `${baseKey}:pos-2`;
      const otherRaw = window.sessionStorage.getItem(baseKey);
      let otherDraft = null;
      try { otherDraft = otherRaw ? JSON.parse(otherRaw) : null; } catch { /* assertion below fails closed */ }
      return {
        submittedInstanceDraftPresent: window.sessionStorage.getItem(activeKey) !== null,
        otherInstanceDraftPresent: otherRaw !== null,
        otherInstanceDraftItemCount: Array.isArray(otherDraft?.items) ? otherDraft.items.length : 0,
        otherInstanceDraftQuantity: Number(otherDraft?.items?.[0]?.quantity ?? 0),
      };
    }, adminUserId);
    if (
      draftKeysAfterSubmit.submittedInstanceDraftPresent
      || !draftKeysAfterSubmit.otherInstanceDraftPresent
      || draftKeysAfterSubmit.otherInstanceDraftItemCount !== 1
      || draftKeysAfterSubmit.otherInstanceDraftQuantity !== 2
    ) {
      throw new Error(browserName + ': successful POS submit did not clear only pos-2 draft: ' + JSON.stringify(draftKeysAfterSubmit));
    }

    const orderRequestBody = orderResponse.request().postDataJSON();
    const replayPayload = await adminApi(
      page,
      'POST',
      '/api/v1/admin/orders',
      orderRequestBody,
      idempotencyKey,
    );
    const replayOrder = replayPayload?.order ?? replayPayload;
    if (Number(replayOrder?.id) !== orderId) {
      throw new Error(browserName + ': replaying the POS UI idempotency key did not return the original order.');
    }

    const persistedOrderPayload = await adminApi(page, 'GET', '/api/v1/admin/orders/' + orderId);
    const persistedOrder = persistedOrderPayload?.order ?? persistedOrderPayload;
    const persistedItem = (persistedOrder?.items ?? []).find((item) => Number(item.menu_item_id) === itemId);
    if (
      Number(persistedOrder?.customer_id) !== customerId
      || persistedOrder?.settlement_terms !== 'deferred'
      || persistedOrder?.payment_status !== 'pending'
      || persistedOrder?.payment_reconciliation_required !== false
      || ['online', 'card_to_card'].includes(persistedOrder?.payment_method)
      || Number(persistedOrder?.paid_amount) !== 0
      || Number(persistedOrder?.remaining_amount) !== Number(persistedOrder?.total_amount)
      || !persistedItem
      || Number(persistedItem.quantity) !== 1
    ) {
      throw new Error(browserName + ': persisted POS UI invoice did not match the synthetic deferred/unpaid order contract.');
    }

    const receiptPayload = await adminApi(
      page,
      'GET',
      '/api/v1/admin/customers/' + customerId + '/receipts?per_page=100&page=1',
    );
    const receiptRows = Array.isArray(receiptPayload?.receipts)
      ? receiptPayload.receipts
      : Array.isArray(receiptPayload)
        ? receiptPayload
        : Array.isArray(receiptPayload?.data)
          ? receiptPayload.data
          : Array.isArray(receiptPayload?.items)
            ? receiptPayload.items
            : [];
    if (receiptRows.length !== 0 || Number(receiptPayload?.allocated_total ?? 0) !== 0) {
      throw new Error(browserName + ': deferred zero-initial-payment POS invoice unexpectedly created a Customer Receipt or Allocation.');
    }
    const paymentLinksPayload = await adminApi(page, 'GET', '/api/v1/admin/orders/' + orderId + '/payment-links');
    const paymentLinkRows = Array.isArray(paymentLinksPayload?.links)
      ? paymentLinksPayload.links
      : Array.isArray(paymentLinksPayload)
        ? paymentLinksPayload
        : Array.isArray(paymentLinksPayload?.data)
          ? paymentLinksPayload.data
          : Array.isArray(paymentLinksPayload?.items)
            ? paymentLinksPayload.items
            : [];
    if (paymentLinkRows.length !== 0 || paymentLinksPayload?.can_create_link !== false) {
      throw new Error(browserName + ': deferred zero-initial-payment POS invoice unexpectedly exposed a Payment Link.');
    }

    // Close the invoice preview, then prove the surviving pos-1 draft still
    // restores through the real workspace UI rather than merely remaining in storage.
    // Wait for the preview explicitly: resolving the POST response can race
    // ahead of React mounting the modal in slower engines (observed in Firefox),
    // which previously let a count()==0 check skip the close and left the overlay
    // blocking the POS tab click and every later scenario.
    await closeThermalInvoicePreview(page, { waitForOpen: true });
    await page.locator(POS_WORKSPACE_TAB_SELECTOR).filter({ hasText: '(۱)' }).locator('button').first().click();
    await page.getByText(customerName, { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('p').filter({ hasText: itemName }).last().waitFor({ state: 'visible', timeout: 15000 });
    const restoredOtherDraft = await page.evaluate((adminUserId) => {
      const key = `otragh:admin:pos-draft:v1:${encodeURIComponent(adminUserId)}`;
      const raw = window.sessionStorage.getItem(key);
      let draft = null;
      try { draft = raw ? JSON.parse(raw) : null; } catch { /* assertion below fails closed */ }
      return Boolean(raw && draft?.items?.length === 1 && Number(draft.items[0].quantity) === 2);
    }, adminUserId);
    if (!restoredOtherDraft) {
      throw new Error(browserName + ': the non-submitted POS instance draft did not survive UI restore.');
    }

    // Close the preserved draft through the product UI, accepting its warning.
    const closeFirstTabDialogPromise = page.waitForEvent('dialog', { timeout: 10000 });
    const closeFirstTabClickPromise = page.locator(ACTIVE_POS_TAB_CLOSE_SELECTOR)
      .evaluate((button) => { button.click(); return true; });
    const closeFirstTabDialog = await closeFirstTabDialogPromise;
    if (!closeFirstTabDialog.message().includes('پیش‌نویس')) {
      await closeFirstTabDialog.dismiss();
      throw new Error(browserName + ': preserved POS draft close did not show its deletion warning.');
    }
    await closeFirstTabDialog.accept();
    await closeFirstTabClickPromise;
    const remainingPosTabs = page.locator(POS_WORKSPACE_TAB_SELECTOR);
    await page.waitForFunction(({ selector, expected }) => document.querySelectorAll(selector).length === expected, {
      selector: POS_WORKSPACE_TAB_SELECTOR,
      expected: 1,
    }, { timeout: 10000 }).catch(() => {});
    if (await remainingPosTabs.count() !== 1) {
      throw new Error(browserName + ': closing the preserved POS instance did not leave exactly one POS tab.');
    }
    await remainingPosTabs.last().locator('button').first().click();
    await page.locator(ACTIVE_POS_TAB_CLOSE_SELECTOR).click();
    await page.waitForFunction(({ selector }) => document.querySelectorAll(selector).length === 0, {
      selector: POS_WORKSPACE_TAB_SELECTOR,
    }, { timeout: 10000 }).catch(() => {});
    if (await page.locator(POS_WORKSPACE_TAB_SELECTOR).count() !== 0) {
      throw new Error(browserName + ': POS test cleanup left workspace tabs open.');
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'admin-pos-ui-invoice-creation',
      result: 'passed',
      quickCustomerCreatedInUi: true,
      customerSelectedInPos: true,
      menuItemSelectedInUi: true,
      deferredDraftRestoredAfterReload: true,
      invoiceCreatedFromUi: true,
      sameKeyReplayReturnedOriginalOrder: true,
      orderPersistedAsUnpaidDeferred: true,
      zeroInitialPayment: true,
      noCustomerReceiptOrAllocation: true,
      submittedInstanceDraftCleared: true,
      otherPosDraftPreservedAndRestored: true,
      syntheticDataOnly: true,
    }));
  } catch (error) {
    scenarioError = error instanceof Error ? error : new Error(String(error));
  } finally {
    try {
      // Deterministic cleanup: wait briefly for a late-mounting preview, close
      // it through the product control, and verify the overlay is really gone.
      await closeThermalInvoicePreview(page, { timeout: 10000, viaDom: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      cleanupErrors.push('invoice-modal: ' + message.slice(0, 250));
    }

    // Always clean up workspace tabs through the product UI, including the
    // preserved synthetic draft if an earlier assertion failed.
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const closeButtons = page.locator(POS_TAB_CLOSE_BUTTONS_SELECTOR);
      const beforeCount = await closeButtons.count();
      if (beforeCount === 0) break;
      const dialogPromise = page.waitForEvent('dialog', { timeout: 1500 }).catch(() => null);
      const clickPromise = closeButtons.last().evaluate((button) => { button.click(); return true; });
      const dialog = await Promise.race([dialogPromise, clickPromise.then(() => null)]);
      if (dialog) {
        if (!dialog.message().includes('پیش‌نویس')) {
          await dialog.dismiss();
          cleanupErrors.push('workspace-tabs: close warning did not explain draft deletion');
          break;
        }
        await dialog.accept();
      }
      await clickPromise;
      const reduced = await page.waitForFunction(({ selector, previous }) => (
        document.querySelectorAll(selector).length < previous
      ), { selector: POS_TAB_CLOSE_BUTTONS_SELECTOR, previous: beforeCount }, { timeout: 10000 })
        .then(() => true)
        .catch(() => false);
      if (!reduced) {
        cleanupErrors.push('workspace-tabs: close did not remove the POS tab');
        break;
      }
    }

    if (cleanupErrors.length > 0) {
      const overlays = await describeVisibleAdminOverlays(page).catch(() => []);
      console.error(JSON.stringify({
        browser: browserName,
        scenario: 'admin-pos-ui-invoice-creation',
        cleanup: 'failed',
        errors: cleanupErrors,
        visibleOverlays: overlays,
        urlPath: (() => { try { return new URL(page.url()).pathname; } catch { return '[unknown]'; } })(),
      }));
    }

    if (!customerId) {
      const recoveredCustomer = await readCustomerByPhone();
      if (recoveredCustomer?.id) {
        customerId = Number(recoveredCustomer.id);
        customerVersion = Number(recoveredCustomer.version ?? 1);
      }
    }
    if (!itemId) {
      const recoveredItem = await readItemBySlug();
      if (recoveredItem?.id) itemId = Number(recoveredItem.id);
    }
    if (!orderId && customerId && itemId) {
      const possibleOrders = await readCustomerOrders();
      const recoveredOrder = possibleOrders.find((order) => (
        Array.isArray(order.items)
        && order.items.some((item) => Number(item.menu_item_id) === itemId)
        && ['pending', 'confirmed', 'preparing', 'ready'].includes(order.status)
      ));
      if (recoveredOrder?.id) orderId = Number(recoveredOrder.id);
    }

    if (orderId) {
      try {
        const currentPayload = await adminApi(page, 'GET', '/api/v1/admin/orders/' + orderId);
        const currentOrder = currentPayload?.order ?? currentPayload;
        if (currentOrder.status !== 'cancelled' && currentOrder.status !== 'voided') {
          await adminApi(page, 'POST', '/api/v1/admin/orders/' + orderId + '/transitions', {
            to_status: 'cancelled',
            reason: 'Local CI E2E cleanup — synthetic POS UI invoice only',
          });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cleanupErrors.push('order: ' + message.slice(0, 250));
      }
    }

    if (customerId) {
      try {
        const currentCustomer = await adminApi(page, 'GET', '/api/v1/admin/customers/' + customerId);
        customerVersion = Number(currentCustomer?.version ?? customerVersion);
        await adminApi(page, 'DELETE', '/api/v1/admin/customers/' + customerId, {
          version: customerVersion,
          reason: 'Local CI E2E cleanup — synthetic POS UI customer only',
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cleanupErrors.push('customer: ' + message.slice(0, 250));
      }
    }

    if (itemId) {
      try {
        await adminApi(page, 'DELETE', '/api/v1/admin/menu/items/' + itemId, {
          reason: 'Local CI E2E cleanup — synthetic POS UI menu item only',
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cleanupErrors.push('menu-item: ' + message.slice(0, 250));
      }
    }
  }

  if (cleanupErrors.length > 0) {
    const cleanupMessage = cleanupErrors.join(' | ');
    if (scenarioError) throw new Error(scenarioError.message + '; cleanup: ' + cleanupMessage);
    throw new Error(browserName + ': POS UI cleanup failed: ' + cleanupMessage);
  }
  if (scenarioError) throw scenarioError;
}

async function verifyInvoiceSmsFakeProvider(page, browserName, fixture) {
  const customerName = `Otragh Invoice SMS E2E ${browserName}`;
  const customerPhone = `0997${String(randomInt(0, 10_000_000)).padStart(7, '0')}`;
  const customer = await adminApi(page, 'POST', '/api/v1/admin/customers', {
    name: customerName,
    phone: customerPhone,
    address: {
      label: 'E2E',
      recipient_name: customerName,
      recipient_phone: customerPhone,
      address_line: `Synthetic invoice SMS address — ${browserName}`,
    },
  });
  if (!customer?.id) {
    throw new Error(`${browserName}: could not create the isolated invoice SMS customer.`);
  }

  const orderResponse = await adminApi(page, 'POST', '/api/v1/admin/orders', {
    customer_id: Number(customer.id),
    items: [{
      menu_item_id: fixture.menuItemId,
      quantity: 1,
      options: fixture.optionValueIds.map((value_id) => ({ value_id })),
    }],
    payment_method: 'pos',
    settlement_terms: 'deferred',
    initial_payment: 0,
    delivery_type: 'delivery',
    delivery_fee: 0,
    packaging_type: 'simple',
    delivery_address: {
      label: 'E2E',
      recipient_name: customerName,
      recipient_phone: customerPhone,
      address_line: `Synthetic invoice SMS order — ${browserName}`,
    },
  }, `e2e-invoice-sms-order-${browserName}-${customer.id}`);
  const order = orderResponse.order ?? orderResponse;
  if (!order?.id || !order?.order_number) {
    throw new Error(`${browserName}: could not create the isolated invoice SMS order.`);
  }

  const customersNavigation = page.getByRole('navigation').first().getByRole('button', {
    name: 'مدیریت مشتریان',
    exact: true,
  });
  await customersNavigation.evaluate((button) => button.click());
  await page.waitForFunction(() => window.location.pathname === '/admin/customers', null, { timeout: 15000 });

  const search = page.getByPlaceholder('جستجو نام، تلفن یا کد اشتراک...', { exact: true });
  await search.waitFor({ state: 'visible', timeout: 15000 });
  await search.fill(customerName);
  const customerRow = page.locator('tr').filter({ hasText: customerName }).first();
  await customerRow.waitFor({ state: 'visible', timeout: 20000 });
  await customerRow.getByRole('button', {
    name: 'مشاهده سوابق و فاکتورها',
    exact: true,
  }).click();

  const dossierHeading = page.getByRole('heading', {
    name: 'سوابق خرید و پرونده مشتری',
    exact: true,
  });
  await dossierHeading.waitFor({ state: 'visible', timeout: 15000 });
  const dossier = page.locator('div.fixed.inset-0').filter({ has: dossierHeading }).last();
  await dossier.waitFor({ state: 'visible', timeout: 10000 });
  await page.getByRole('button', { name: 'فاکتورها و سوابق خرید', exact: true }).click();

  const persianOrderNumber = String(order.order_number).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  await page.waitForFunction(({ raw, persian }) => {
    const text = document.body.innerText;
    return text.includes(raw) || text.includes(persian);
  }, { raw: String(order.order_number), persian: persianOrderNumber }, { timeout: 15000 });

  const printInvoiceButton = dossier.getByRole('button', { name: 'چاپ فاکتور', exact: true }).last();
  await printInvoiceButton.waitFor({ state: 'visible', timeout: 10000 });
  await printInvoiceButton.click();

  const invoiceModal = page.locator('div.fixed.inset-0').last();
  const sendSmsButton = invoiceModal.getByRole('button', {
    name: 'ارسال پیامکی فاکتور 📱',
    exact: true,
  });
  await sendSmsButton.waitFor({ state: 'visible', timeout: 10000 });

  const smsResponsePromise = page.waitForResponse((response) =>
    response.url().includes(`/api/v1/admin/orders/${order.id}/invoice-sms`)
      && response.request().method() === 'POST',
  { timeout: 20000 });
  await sendSmsButton.click();
  const smsResponse = await smsResponsePromise;
  const smsPayload = await smsResponse.json().catch(() => ({}));
  const sms = smsPayload?.data ?? {};

  if (smsResponse.status() !== 200
    || sms.status !== 'sent'
    || sms.invoice_sms_status !== 'sent'
    || Number(sms.invoice_sms_count) !== 1
    || Number(sms.cost) !== 0
    || typeof sms.provider_message_id !== 'string'
    || !sms.provider_message_id.startsWith('fake-')
    || Number(sms.order_id) !== Number(order.id)
    || sms.sms_campaign_id !== null
    || typeof sms.body !== 'string'
    || !sms.body.includes(String(order.order_number))
    || !sms.body.includes('مبلغ:')
    || !sms.body.includes('کد اشتراک')
    || sms.body.includes('Otragh Reorder E2E Item')) {
    throw new Error(`${browserName}: invoice SMS did not satisfy the local FakeSmsProvider contract (HTTP ${smsResponse.status()}).`);
  }

  await invoiceModal.getByText(/پیامک شد/).waitFor({ state: 'visible', timeout: 10000 });

  console.log(JSON.stringify({
    browser: browserName,
    scenario: 'invoice-sms-fake-provider',
    result: 'passed',
    invoiceUiAction: true,
    fakeProviderAccepted: true,
    zeroCost: true,
    campaignBulkNotUsed: true,
    smsStatusReflectedInUi: true,
    syntheticDataOnly: true,
    noExternalSmsProvider: true,
  }));

  await invoiceModal.getByRole('button', { name: 'بستن پیش‌نمایش', exact: true }).click();
  await dossier.getByRole('button').first().click();

  const voidResponse = await adminApi(page, 'POST', `/api/v1/admin/orders/${order.id}/void`, {
    reason: 'E2E: verify invoice SMS action is unavailable for voided invoices.',
  });
  const voidedOrder = voidResponse.order ?? voidResponse;
  if (voidedOrder.status !== 'voided') {
    throw new Error(`${browserName}: synthetic invoice was not voided before the negative UI check.`);
  }

  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => window.location.pathname === '/admin/customers', null, { timeout: 15000 });
  const refreshedSearch = page.getByPlaceholder('جستجو نام، تلفن یا کد اشتراک...', { exact: true });
  await refreshedSearch.waitFor({ state: 'visible', timeout: 15000 });
  await refreshedSearch.fill(customerName);
  const refreshedCustomerRow = page.locator('tr').filter({ hasText: customerName }).first();
  await refreshedCustomerRow.waitFor({ state: 'visible', timeout: 20000 });
  await refreshedCustomerRow.getByRole('button', {
    name: 'مشاهده سوابق و فاکتورها',
    exact: true,
  }).click();

  const refreshedDossierHeading = page.getByRole('heading', {
    name: 'سوابق خرید و پرونده مشتری',
    exact: true,
  });
  await refreshedDossierHeading.waitFor({ state: 'visible', timeout: 15000 });
  const refreshedDossier = page.locator('div.fixed.inset-0').filter({ has: refreshedDossierHeading }).last();
  await page.getByRole('button', { name: 'فاکتورها و سوابق خرید', exact: true }).click();
  await page.waitForFunction(({ raw, persian }) => {
    const text = document.body.innerText;
    return text.includes(raw) || text.includes(persian);
  }, { raw: String(order.order_number), persian: persianOrderNumber }, { timeout: 15000 });

  await refreshedDossier.getByRole('button', { name: 'چاپ فاکتور', exact: true }).last().click();
  const voidedInvoiceModal = page.locator('div.fixed.inset-0').last();
  const voidedInvoiceSmsButtonCount = await voidedInvoiceModal.getByRole('button', {
    name: 'ارسال پیامکی فاکتور 📱',
    exact: true,
  }).count();
  if (voidedInvoiceSmsButtonCount !== 0) {
    throw new Error(`${browserName}: voided invoice still exposes the invoice SMS action.`);
  }

  console.log(JSON.stringify({
    browser: browserName,
    scenario: 'invoice-sms-fake-provider',
    result: 'passed',
    invoiceUiAction: true,
    fakeProviderAccepted: true,
    zeroCost: true,
    campaignBulkNotUsed: true,
    smsStatusReflectedInUi: true,
    voidedInvoiceSmsActionHidden: true,
    syntheticDataOnly: true,
    noExternalSmsProvider: true,
  }));

  await voidedInvoiceModal.getByRole('button', { name: 'بستن پیش‌نمایش', exact: true }).click().catch(() => {});
  await refreshedDossier.getByRole('button').first().click().catch(() => {});
}

async function verifyCustomerReceiptLostResponseRetry(page, browserName, fixture) {
  const receiptCustomerName = `Otragh Receipt Retry E2E ${browserName}`;
  const receiptCustomerPhone = `0998${String(randomInt(0, 10_000_000)).padStart(7, '0')}`;
  const receiptCustomer = await adminApi(page, 'POST', '/api/v1/admin/customers', {
    name: receiptCustomerName,
    phone: receiptCustomerPhone,
    address: {
      label: 'E2E',
      recipient_name: receiptCustomerName,
      recipient_phone: receiptCustomerPhone,
      address_line: `Synthetic receipt retry customer — ${browserName}`,
    },
  });
  if (!receiptCustomer?.id) {
    throw new Error(`${browserName}: could not create the isolated synthetic receipt customer.`);
  }

  const customerId = Number(receiptCustomer.id);
  const reference = `E2E-receipt-retry-${browserName}-${customerId}`;
  const createKey = `e2e-receipt-order-${browserName}-${customerId}`;
  const receiptEndpoint = `**/api/v1/admin/customers/${customerId}/receipts`;
  const receiptKeys = [];
  let firstResponseLost = false;
  let receiptOrder = null;
  let receiptId = null;

  try {
    const createResult = await adminApi(page, 'POST', '/api/v1/admin/orders', {
      customer_id: customerId,
      items: [{
        menu_item_id: fixture.menuItemId,
        quantity: 1,
        options: fixture.optionValueIds.map((value_id) => ({ value_id })),
      }],
      payment_method: 'pos',
      settlement_terms: 'deferred',
      initial_payment: 0,
      delivery_type: 'delivery',
      delivery_fee: 0,
      packaging_type: 'simple',
      delivery_address: {
        label: 'E2E',
        recipient_name: receiptCustomerName,
        recipient_phone: receiptCustomerPhone,
        address_line: `Synthetic receipt retry invoice — ${browserName}`,
      },
    }, createKey);
    receiptOrder = createResult.order ?? createResult;
    if (!receiptOrder?.id) {
      throw new Error(`${browserName}: could not create the isolated synthetic unpaid invoice for receipt retry.`);
    }

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => /^\/admin(?:\/[a-z]+)?$/.test(window.location.pathname), null, { timeout: 20000 });

    // Open a dedicated synthetic customer, not the Reorder fixture customer.
    // This prevents one browser's receipt invoice from becoming the next
    // browser's latest Reorder source order in the shared ephemeral database.
    const customerNavigation = page.getByRole('navigation').first().getByRole('button', {
      name: 'مدیریت مشتریان',
      exact: true,
    });
    await customerNavigation.evaluate((button) => button.click());
    await page.waitForFunction(() => window.location.pathname === '/admin/customers', null, { timeout: 15000 });

    const search = page.getByPlaceholder('جستجو نام، تلفن یا کد اشتراک...', { exact: true });
    await search.waitFor({ state: 'visible', timeout: 15000 });
    await search.fill(receiptCustomerName);
    const customerRow = page.locator('tr').filter({ hasText: receiptCustomerName }).first();
    await customerRow.waitFor({ state: 'visible', timeout: 20000 });
    await customerRow.getByRole('button', { name: 'مشاهده سوابق و فاکتورها', exact: true }).click();

    await page.getByRole('heading', { name: 'سوابق خرید و پرونده مشتری', exact: true })
      .waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('button', { name: 'دریافت‌ها و تسویه', exact: true }).click();

    const allocationInput = page.locator('input[aria-label^="مبلغ تخصیص برای"]').first();
    await allocationInput.waitFor({ state: 'visible', timeout: 15000 });
    await allocationInput.fill('50000');
    await page.getByPlaceholder('شماره مرجع (اختیاری)', { exact: true }).fill(reference);

    await page.route(receiptEndpoint, async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue();
        return;
      }

      const payload = route.request().postDataJSON();
      receiptKeys.push(String(payload?.idempotency_key ?? ''));
      if (!firstResponseLost) {
        firstResponseLost = true;
        const upstream = await route.fetch();
        if (!upstream.ok()) {
          throw new Error(`${browserName}: synthetic receipt first attempt did not commit; HTTP ${upstream.status()}.`);
        }
        console.log(JSON.stringify({
          browser: browserName,
          scenario: 'customer-receipt-lost-response-retry',
          event: 'first-attempt-committed-response-dropped',
          upstreamStatus: upstream.status(),
        }));
        await route.fulfill({
          status: 504,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Synthetic response lost after server commit.' }),
        });
        return;
      }

      console.log(JSON.stringify({
        browser: browserName,
        scenario: 'customer-receipt-lost-response-retry',
        event: 'retry-forwarded',
        attempt: receiptKeys.length,
      }));
      await route.continue();
    });

    const submitReceipt = page.getByRole('button', { name: 'ثبت دریافت', exact: true });
    await submitReceipt.click();
    await page.getByText('Synthetic response lost after server commit.', { exact: true })
      .waitFor({ state: 'visible', timeout: 15000 });
    const retryResponsePromise = page.waitForResponse(
      (response) => response.url().includes(`/api/v1/admin/customers/${customerId}/receipts`)
        && response.request().method() === 'POST',
      { timeout: 20000 },
    );
    await submitReceipt.click();
    const retryResponse = await retryResponsePromise;
    if (!retryResponse.ok()) {
      throw new Error(`${browserName}: receipt retry returned HTTP ${retryResponse.status()}.`);
    }

    if (!firstResponseLost || receiptKeys.length !== 2 || !receiptKeys[0] || receiptKeys[0] !== receiptKeys[1]) {
      throw new Error(`${browserName}: receipt retry did not reuse the exact same idempotency key: ${JSON.stringify(receiptKeys)}.`);
    }

    const list = await adminApi(page, 'GET', `/api/v1/admin/customers/${customerId}/receipts`);
    const matchingReceipts = (Array.isArray(list.receipts) ? list.receipts : [])
      .filter((receipt) => receipt.reference === reference);
    if (matchingReceipts.length !== 1) {
      throw new Error(`${browserName}: expected exactly one committed receipt after lost-response retry, found ${matchingReceipts.length}.`);
    }

    receiptId = Number(matchingReceipts[0].id);
    const persistedReceipt = matchingReceipts[0];
    const activeAllocations = (Array.isArray(persistedReceipt.allocations) ? persistedReceipt.allocations : [])
      .filter((allocation) => allocation.reversed_at === null);
    if (!receiptId || Number(persistedReceipt.amount) !== 50000 || persistedReceipt.reversed !== false) {
      throw new Error(`${browserName}: retried receipt did not preserve the original amount/identity or active state.`);
    }
    if (
      activeAllocations.length !== 1
      || Number(activeAllocations[0].order_id) !== Number(receiptOrder.id)
      || Number(activeAllocations[0].amount) !== 50000
      || !activeAllocations[0].payment_id
    ) {
      throw new Error(`${browserName}: expected exactly one active 50,000 allocation with a Payment link to the synthetic invoice, found ${JSON.stringify(activeAllocations)}.`);
    }

    try {
      await page.getByText(reference, { exact: false }).waitFor({ state: 'visible', timeout: 20000 });
    } catch {
      throw new Error(`${browserName}: backend persisted exactly one receipt, but CustomerReceiptsPanel did not render its reference after retry.`);
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'customer-receipt-lost-response-retry',
      result: 'passed',
      firstResponseLostAfterCommit: true,
      sameIdempotencyKeyReused: true,
      singleReceiptPersisted: true,
      singleActiveAllocationWithPayment: true,
      receiptId,
    }));
  } finally {
    await page.unroute(receiptEndpoint).catch(() => {});
    const cleanupList = await adminApi(page, 'GET', `/api/v1/admin/customers/${customerId}/receipts`).catch(() => null);
    const cleanupReceipt = (Array.isArray(cleanupList?.receipts) ? cleanupList.receipts : [])
      .find((receipt) => receipt.reference === reference);
    receiptId = receiptId ?? (cleanupReceipt ? Number(cleanupReceipt.id) : null);
    if (receiptId && cleanupReceipt?.reversed !== true) {
      await adminApi(page, 'POST', `/api/v1/admin/customers/${customerId}/receipts/${receiptId}/reverse`, {
        reason: `Automated ${apiTargetLabel} E2E cleanup — synthetic receipt retry`,
      }).catch(() => {});
    }
    if (receiptOrder?.id) {
      await adminApi(page, 'POST', `/api/v1/admin/orders/${receiptOrder.id}/transitions`, {
        to_status: 'cancelled',
        reason: `Automated ${apiTargetLabel} E2E cleanup — synthetic unpaid receipt retry order`,
      }).catch(() => {});
    }
    const dossier = page.locator('div.fixed.inset-0').filter({
      has: page.getByRole('heading', { name: 'سوابق خرید و پرونده مشتری', exact: true }),
    }).last();
    await dossier.getByRole('button').first().click().catch(() => {});
  }
}


// Never persist opaque public Payment Link tokens in CI traces or failure diagnostics.
// This guard is exercised by the payment-link callback Browser E2E on every PR head.
function redactPaymentLinkPath(pathname) {
  return pathname
    .replace(/(\/api\/v1\/payment-links\/)[^/]+/g, '$1[redacted]')
    .replace(/(\/pay\/)[^/]+/g, '$1[redacted]');
}

async function verifyPaymentLinkAmountChanged(page, browserName, fixture) {
  let orderId = null;
  let publicContext = null;
  try {
    const created = await adminApi(page, 'POST', '/api/v1/admin/orders', {
      customer_id: fixture.customerId,
      items: [{
        menu_item_id: fixture.menuItemId,
        quantity: 1,
        options: fixture.optionValueIds.map((value_id) => ({ value_id })),
      }],
      payment_method: 'online',
      settlement_terms: 'deferred',
      initial_payment: 0,
      delivery_type: 'pickup',
      delivery_fee: 0,
      packaging_type: 'none',
    }, `payment-link-amount-change-e2e-${browserName}-${randomInt(100000, 999999)}`);
    const order = created.order ?? created;
    orderId = Number(order.id);
    if (!Number.isInteger(orderId) || orderId <= 0 || Number(order.total_amount) <= 0) {
      throw new Error(`${browserName}: synthetic online invoice was not created with a payable amount.`);
    }

    const createdLink = await adminApi(
      page,
      'POST',
      `/api/v1/admin/orders/${orderId}/payment-links`,
      { expires_in_hours: 24, send_sms: false },
      `payment-link-create-e2e-${browserName}-${randomInt(100000, 999999)}`,
    );
    const linkUrl = createdLink.link?.url;
    if (typeof linkUrl !== 'string' || !linkUrl) {
      throw new Error(`${browserName}: payment-link creation did not return a public URL.`);
    }
    const token = new URL(linkUrl, baseUrl).pathname.split('/').filter(Boolean).at(-1);
    if (!token || !/^[A-Za-z0-9]{24}$/.test(token)) {
      throw new Error(`${browserName}: payment-link URL did not contain a valid opaque token.`);
    }

    await adminApi(page, 'PATCH', `/api/v1/admin/orders/${orderId}`, {
      version: Number(order.version),
      reason: 'Automated E2E — change invoice amount after payment-link creation',
      delivery_fee: 10000,
    });

    // Keep the authenticated Admin page in its original browser context. The
    // public payment page is intentionally anonymous and must not share or
    // rotate the Admin session while this scenario verifies the no-attempt state.
    const browser = page.context().browser();
    if (!browser) {
      throw new Error(`${browserName}: browser instance is unavailable for isolated public payment-page coverage.`);
    }
    publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    await publicPage.goto(`${baseUrl}/pay/${encodeURIComponent(token)}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await publicPage.getByText('مبلغ فاکتور پس از صدور این لینک تغییر کرده است', { exact: false })
      .waitFor({ state: 'visible', timeout: 20000 });

    const publicState = await publicPage.evaluate(async (publicToken) => {
      const response = await fetch(`/api/v1/payment-links/${encodeURIComponent(publicToken)}`, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      });
      const payload = response.ok ? await response.json() : null;
      return {
        status: response.status,
        amountChanged: payload?.data?.amount_changed === true,
        linkStatus: payload?.data?.link_status ?? null,
        currentAmount: Number(payload?.data?.total_amount),
        linkSnapshotAmount: Number(payload?.data?.payable_amount),
      };
    }, token);
    if (
      publicState.status !== 200
      || !publicState.amountChanged
      || publicState.linkStatus !== 'amount_changed'
      || publicState.currentAmount <= publicState.linkSnapshotAmount
    ) {
      throw new Error(`${browserName}: public payment page did not expose the changed invoice amount safely: ${JSON.stringify(publicState)}.`);
    }

    const paymentCtaCount = await publicPage.getByRole('button', { name: /پرداخت آنلاین/ }).count();
    if (paymentCtaCount !== 0) {
      throw new Error(`${browserName}: changed-amount payment link still exposes an online payment action.`);
    }

    const paymentStart = await publicPage.evaluate(async (publicToken) => {
      const response = await fetch(`/api/v1/payment-links/${encodeURIComponent(publicToken)}/payments`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const payload = await response.json().catch(() => ({}));
      return { status: response.status, code: payload?.code ?? null };
    }, token);
    if (paymentStart.status !== 409) {
      throw new Error(`${browserName}: changed-amount payment start was not rejected with HTTP 409 (status=${paymentStart.status}, code=${paymentStart.code ?? 'unknown'}).`);
    }

    // The Admin context remains authenticated and independent of the anonymous
    // public page. Verify the persisted link has no payment attempts or Payment.
    const paymentLinksState = await adminApi(page, 'GET', `/api/v1/admin/orders/${orderId}/payment-links`);
    const matchingLink = (Array.isArray(paymentLinksState.links) ? paymentLinksState.links : [])
      .find((link) => link.status === 'amount_changed');
    if (!matchingLink || Number(matchingLink.attempts_count) !== 0
      || (Array.isArray(paymentLinksState.attempts) && paymentLinksState.attempts.length !== 0)) {
      throw new Error(`${browserName}: blocked changed-amount payment unexpectedly created or retained a payment attempt.`);
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'payment-link-amount-changed',
      result: 'passed',
      publicAmountChangedState: true,
      paymentActionHidden: true,
      paymentStartRejected: true,
      noPaymentCreated: true,
      syntheticDataOnly: true,
      noProviderRedirectOrRealPayment: true,
    }));
  } finally {
    if (publicContext) {
      await publicContext.close().catch(() => {});
    }
    if (orderId !== null) {
      await adminApi(page, 'POST', `/api/v1/admin/orders/${orderId}/transitions`, {
        to_status: 'cancelled',
        reason: 'Automated E2E cleanup — unpaid synthetic payment-link invoice',
      }).catch(() => {});
    }
    await page.goto(`${baseUrl}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 }).catch(() => {});
  }
}


async function verifyPaymentLinkFakeCallback(page, browserName, fixture) {
  let orderId = null;
  let publicContext = null;
  try {
    const created = await adminApi(page, 'POST', '/api/v1/admin/orders', {
      customer_id: fixture.customerId,
      items: [{
        menu_item_id: fixture.menuItemId,
        quantity: 1,
        options: fixture.optionValueIds.map((value_id) => ({ value_id })),
      }],
      payment_method: 'online',
      settlement_terms: 'deferred',
      initial_payment: 0,
      delivery_type: 'pickup',
      delivery_fee: 0,
      packaging_type: 'none',
    }, `payment-link-fake-callback-e2e-${browserName}-${randomInt(100000, 999999)}`);
    const order = created.order ?? created;
    orderId = Number(order.id);
    if (!Number.isInteger(orderId) || orderId <= 0 || Number(order.total_amount) <= 0) {
      throw new Error(`${browserName}: synthetic online invoice was not created with a payable amount.`);
    }

    const createdLink = await adminApi(
      page,
      'POST',
      `/api/v1/admin/orders/${orderId}/payment-links`,
      { expires_in_hours: 24, send_sms: false },
      `payment-link-fake-create-e2e-${browserName}-${randomInt(100000, 999999)}`,
    );
    const linkUrl = createdLink.link?.url;
    if (typeof linkUrl !== 'string' || !linkUrl) {
      throw new Error(`${browserName}: Fake Payment E2E link creation did not return a public URL.`);
    }
    const token = new URL(linkUrl, baseUrl).pathname.split('/').filter(Boolean).at(-1);
    if (!token || !/^[A-Za-z0-9]{24}$/.test(token)) {
      throw new Error(`${browserName}: Fake Payment E2E link URL did not contain a valid opaque token.`);
    }

    const browser = page.context().browser();
    if (!browser) {
      throw new Error(`${browserName}: browser instance is unavailable for isolated public payment-page coverage.`);
    }
    publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    await publicPage.goto(`${baseUrl}/pay/${encodeURIComponent(token)}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    const paymentButton = publicPage.getByRole('button', { name: /پرداخت آنلاین/ });
    await paymentButton.waitFor({ state: 'visible', timeout: 20000 });

    const paymentTrace = [];
    publicPage.on('response', (response) => {
      const url = new URL(response.url());
      if (url.pathname.includes('/payment-links/') || url.pathname.includes('/payments/fake/callback')) {
        paymentTrace.push(`${response.status()} ${response.request().method()} ${redactPaymentLinkPath(url.pathname)}`);
      }
    });
    const startResponsePromise = publicPage.waitForResponse(
      (response) => response.url().includes('/api/v1/payment-links/')
        && response.request().method() === 'POST'
        && response.url().includes('/payments'),
      { timeout: 20000 },
    );
    const callbackResponsePromise = publicPage.waitForResponse(
      (response) => response.url().includes('/api/v1/payments/fake/callback'),
      { timeout: 10000 },
    );
    await paymentButton.click();
    const startResponse = await startResponsePromise;
    const startPayload = await startResponse.json().catch(() => ({}));
    if (![200, 201].includes(startResponse.status())) {
      throw new Error(`${browserName}: public Fake Payment start failed (status=${startResponse.status()}, code=${startPayload?.code ?? 'unknown'}, trace=${JSON.stringify(paymentTrace)}).`);
    }

    let callbackResponse;
    try {
      callbackResponse = await callbackResponsePromise;
    } catch (error) {
      const currentPath = redactPaymentLinkPath(new URL(publicPage.url()).pathname);
      const actionError = await publicPage.getByRole('alert').innerText().catch(() => '');
      throw new Error(
        `${browserName}: local Fake callback navigation was not observed (currentPath=${currentPath}, actionError=${actionError.slice(0, 120)}, trace=${JSON.stringify(paymentTrace)}).`,
        { cause: error },
      );
    }
    const callbackRequestUrl = new URL(callbackResponse.url());
    if (
      callbackResponse.status() !== 302
      || callbackRequestUrl.pathname !== '/api/v1/payments/fake/callback'
      || callbackResponse.request().method() !== 'GET'
    ) {
      throw new Error(`${browserName}: browser did not follow the local Fake callback as an HTTP GET/302 (status=${callbackResponse.status()}, path=${callbackRequestUrl.pathname}, method=${callbackResponse.request().method()}, trace=${JSON.stringify(paymentTrace)}).`);
    }

    const location = callbackResponse.headers().location;
    if (typeof location !== 'string' || !location) {
      throw new Error(`${browserName}: local Fake callback did not provide a safe return location.`);
    }
    const callbackTarget = new URL(location, callbackResponse.url());
    const trackId = callbackTarget.searchParams.get('trackId');
    if (!trackId || !/^[0-9]{11,64}$/.test(trackId) || callbackTarget.searchParams.get('payment') !== 'paid') {
      throw new Error(`${browserName}: local Fake callback did not return the authoritative paid result.`);
    }

    // Local CI serves the SPA on Vite and the API on a separate origin. The
    // callback response is observed first, then its public return path/query
    // is opened on the SPA origin so the real page re-fetches authoritative state.
    await publicPage.goto(`${baseUrl}/pay/${encodeURIComponent(token)}${callbackTarget.search}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await publicPage.getByText('این فاکتور با موفقیت پرداخت و تسویه شده است', { exact: true })
      .waitFor({ state: 'visible', timeout: 20000 });

    const publicState = await publicPage.evaluate(async ({ publicToken, publicTrackId }) => {
      const response = await fetch(
        `/api/v1/payment-links/${encodeURIComponent(publicToken)}/status?trackId=${encodeURIComponent(publicTrackId)}`,
        { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } },
      );
      const payload = response.ok ? await response.json() : null;
      return {
        status: response.status,
        linkStatus: payload?.data?.link_status ?? null,
        paymentStatus: payload?.data?.payment_status ?? null,
        latestPaymentStatus: payload?.data?.latest_payment?.status ?? null,
        latestGateway: payload?.data?.latest_payment?.gateway ?? null,
      };
    }, { publicToken: token, publicTrackId: trackId });
    if (
      publicState.status !== 200
      || publicState.linkStatus !== 'paid'
      || publicState.paymentStatus !== 'paid'
      || publicState.latestPaymentStatus !== 'paid'
      || publicState.latestGateway !== 'fake'
    ) {
      throw new Error(`${browserName}: public page did not expose authoritative Fake Payment settlement: ${JSON.stringify(publicState)}.`);
    }

    const adminState = await adminApi(page, 'GET', `/api/v1/admin/orders/${orderId}/payment-links`);
    const matchingLink = (Array.isArray(adminState.links) ? adminState.links : [])
      .find((link) => link.status === 'paid' && Number(link.order_id) === orderId);
    if (!matchingLink || Number(matchingLink.attempts_count) !== 1) {
      throw new Error(`${browserName}: Admin payment-link list did not show exactly one settled payment.`);
    }

    const replay = await publicPage.request.get(callbackResponse.url(), { maxRedirects: 0 });
    if (replay.status() !== 302) {
      throw new Error(`${browserName}: duplicate Fake callback replay did not return a safe redirect.`);
    }
    const afterReplay = await adminApi(page, 'GET', `/api/v1/admin/orders/${orderId}/payment-links`);
    const replayedLink = (Array.isArray(afterReplay.links) ? afterReplay.links : [])
      .find((link) => Number(link.order_id) === orderId && link.status === 'paid');
    if (!replayedLink || Number(replayedLink.attempts_count) !== 1) {
      throw new Error(`${browserName}: duplicate Fake callback replay created an additional payment.`);
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'payment-link-fake-callback',
      result: 'passed',
      callbackVerified: true,
      paymentLinkSettled: true,
      publicAndAdminStateMatched: true,
      replayDidNotDuplicatePayment: true,
      syntheticDataOnly: true,
      noSmsOrExternalProvider: true,
    }));
  } finally {
    if (publicContext) {
      await publicContext.close().catch(() => {});
    }
    if (orderId !== null) {
      const state = await adminApi(page, 'GET', `/api/v1/admin/orders/${orderId}/payment-links`).catch(() => null);
      const isPaid = state?.payment_status === 'paid'
        || (Array.isArray(state?.links) && state.links.some((link) => link.status === 'paid'));
      if (!isPaid) {
        await adminApi(page, 'POST', `/api/v1/admin/orders/${orderId}/transitions`, {
          to_status: 'cancelled',
          reason: 'Automated E2E cleanup — unpaid synthetic Fake Payment Link invoice',
        }).catch(() => {});
      }
    }
    await page.goto(`${baseUrl}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 }).catch(() => {});
  }
}

async function verifyCustomerOtpLogin(browserName, browserType) {
  const phone = browserName === 'chromium' ? '09110000001' : '09110000002';
  const debugToken = process.env.E2E_DEBUG_TOKEN;
  if (!debugToken) throw new Error('Customer OTP E2E debug token is not configured.');

  const browser = await browserType.launch({ headless: true });
  const context = await browser.newContext({ timezoneId: 'Asia/Tehran' });
  const page = await context.newPage();
  const pageErrors = [];
  const accountApiResponses = [];
  page.on('pageerror', (error) => pageErrors.push(error.message.slice(0, 240)));
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (
      path === '/api/v1/me'
      || path === '/api/v1/customer/profile'
      || path === '/api/v1/customer/addresses'
      || path.startsWith('/api/v1/auth/customer/otp/')
    ) {
      accountApiResponses.push({
        path,
        method: response.request().method(),
        status: response.status(),
      });
    }
  });
  page.on('requestfailed', (request) => {
    const path = new URL(request.url()).pathname;
    if (
      path === '/api/v1/me'
      || path === '/api/v1/customer/profile'
      || path === '/api/v1/customer/addresses'
      || path.startsWith('/api/v1/auth/customer/otp/')
    ) {
      accountApiResponses.push({
        path,
        method: request.method(),
        failure: request.failure()?.errorText || 'request-failed',
      });
    }
  });

  try {
    await page.goto(`${baseUrl}/login`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const phoneInput = page.locator('input[name="username"]');
    await phoneInput.waitFor({ state: 'visible', timeout: 20000 });
    await phoneInput.fill(phone);

    const requestPromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/auth/customer/otp/request')
        && response.request().method() === 'POST',
      { timeout: 20000 },
    );
    await page.getByRole('button', { name: 'دریافت کد تأیید و ادامه', exact: true }).click();
    const requestResponse = await requestPromise;
    if (requestResponse.status() !== 200) {
      throw new Error(`${browserName}: customer OTP request returned HTTP ${requestResponse.status()}.`);
    }

    const requestPayload = await requestResponse.json();
    const challengeId = requestPayload?.data?.challenge_id;
    if (typeof challengeId !== 'string' || challengeId.length < 20) {
      throw new Error(`${browserName}: customer OTP response did not contain a valid challenge identifier.`);
    }

    await page.getByRole('heading', { name: 'ورود با کد تأیید یکبارمصرف', exact: true })
      .waitFor({ state: 'visible', timeout: 10000 });

    const otpFixture = await page.evaluate(async ({ id, token }) => {
      const response = await fetch(`/api/v1/_debug/otp-test/${encodeURIComponent(id)}`, {
        headers: { Accept: 'application/json', 'X-Debug-Token': token },
        credentials: 'same-origin',
      });
      if (!response.ok) return { status: response.status };
      const body = await response.json();
      return { status: response.status, challengeId: body.challenge_id, code: body.code };
    }, { id: challengeId, token: debugToken });

    if (
      otpFixture.status !== 200
      || otpFixture.challengeId !== challengeId
      || typeof otpFixture.code !== 'string'
      || !/^\d{6}$/.test(otpFixture.code)
    ) {
      throw new Error(`${browserName}: isolated OTP fixture endpoint failed its local-only contract (HTTP ${otpFixture.status}).`);
    }

    const verifyPromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/auth/customer/otp/verify')
        && response.request().method() === 'POST',
      { timeout: 20000 },
    );
    await page.locator('#customer-otp').fill(otpFixture.code);
    const verifyResponse = await verifyPromise;
    if (verifyResponse.status() !== 200) {
      throw new Error(`${browserName}: customer OTP verification returned HTTP ${verifyResponse.status()}.`);
    }

    const meResponse = await page.waitForResponse(
      (response) => response.url().includes('/api/v1/me') && response.status() === 200,
      { timeout: 20000 },
    );
    const mePayload = await meResponse.json();
    if (mePayload?.data?.role !== 'customer' || !mePayload?.data?.user?.id) {
      throw new Error(`${browserName}: confirmed session did not resolve to the expected customer role.`);
    }

    await page.locator('.fixed.inset-0.z-50').waitFor({ state: 'detached', timeout: 15000 });

    let profileSaveDialogMessage = null;
    page.on('dialog', async (dialog) => {
      profileSaveDialogMessage = dialog.message();
      await dialog.accept();
    });

    const readFreshCustomerAccountSnapshot = async () => page.evaluate(async () => {
      const read = async (path) => {
        const response = await fetch(path, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
            'Cache-Control': 'no-cache',
          },
        });
        const body = response.ok ? await response.json() : null;
        return { status: response.status, body };
      };
      const [me, profile, addresses] = await Promise.all([
        read('/api/v1/me'),
        read('/api/v1/customer/profile'),
        read('/api/v1/customer/addresses'),
      ]);
      return {
        meStatus: me.status,
        customerRole: me.body?.data?.role === 'customer' && Boolean(me.body?.data?.user?.id),
        profileStatus: profile.status,
        profileName: profile.body?.data?.name ?? null,
        profilePhone: profile.body?.data?.phone ?? null,
        addressesStatus: addresses.status,
        addresses: Array.isArray(addresses.body?.data)
          ? addresses.body.data.map((address) => ({
            addressLine: address.address_line,
            isDefault: address.is_default === true,
          }))
          : null,
      };
    });

    const initialProfileLoadPromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/customer/profile')
        && response.request().method() === 'GET',
      { timeout: 20000 },
    );
    const initialAddressesLoadPromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/customer/addresses')
        && response.request().method() === 'GET',
      { timeout: 20000 },
    );
    await page.goto(`${baseUrl}/account`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const profileNameInput = page.locator('input[placeholder="مثال: سینا الطافی"]');
    const profilePhoneInput = page.locator('input[placeholder="مثال: 09117400281"]');
    const profileAddressInput = page.locator('textarea[placeholder="خیابان مهدیه، کوچه..."]');
    await profileNameInput.waitFor({ state: 'visible', timeout: 20000 });
    await Promise.all([initialProfileLoadPromise, initialAddressesLoadPromise]);
    const initialAccountSnapshot = await readFreshCustomerAccountSnapshot();
    if (
      initialAccountSnapshot.meStatus !== 200
      || !initialAccountSnapshot.customerRole
      || initialAccountSnapshot.profileStatus !== 200
      || initialAccountSnapshot.addressesStatus !== 200
      || initialAccountSnapshot.profileName !== 'Local E2E Customer'
      || initialAccountSnapshot.profilePhone !== phone
    ) {
      throw new Error(`${browserName}: fresh customer account snapshot failed (me=${initialAccountSnapshot.meStatus}, customerRole=${initialAccountSnapshot.customerRole}, profile=${initialAccountSnapshot.profileStatus}, addresses=${initialAccountSnapshot.addressesStatus}, profileFixtureMatches=${initialAccountSnapshot.profileName === 'Local E2E Customer'}, phoneFixtureMatches=${initialAccountSnapshot.profilePhone === phone}).`);
    }
    await page.waitForFunction(({ expectedPhone }) => {
      const name = document.querySelector('input[placeholder="مثال: سینا الطافی"]');
      const phoneInput = document.querySelector('input[placeholder="مثال: 09117400281"]');
      return name instanceof HTMLInputElement
        && name.value === 'Local E2E Customer'
        && phoneInput instanceof HTMLInputElement
        && phoneInput.value === expectedPhone;
    }, { expectedPhone: phone }, { timeout: 15000 });

    const updatedProfileName = 'Local E2E Customer Verified';
    const syntheticAddress = `Local E2E synthetic address - ${browserName}`;
    await profileNameInput.fill(updatedProfileName);
    await profileAddressInput.fill(syntheticAddress);
    const submittedNameMatches = (await profileNameInput.inputValue()) === updatedProfileName;
    const submittedAddressMatches = (await profileAddressInput.inputValue()) === syntheticAddress;
    if (!submittedNameMatches || !submittedAddressMatches) {
      throw new Error(`${browserName}: controlled customer profile inputs did not retain the synthetic values before submit (name=${submittedNameMatches}, address=${submittedAddressMatches}).`);
    }

    const profileUpdatePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/customer/profile')
        && response.request().method() === 'PATCH',
      { timeout: 20000 },
    );
    const addressSavePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/customer/addresses')
        && ['POST', 'PATCH'].includes(response.request().method()),
      { timeout: 20000 },
    );
    await page.getByRole('button', { name: 'ذخیره تغییرات', exact: true }).click();
    const [profileUpdateResponse, addressSaveResponse] = await Promise.all([
      profileUpdatePromise,
      addressSavePromise,
    ]);
    const addressSaveExpectedStatus = addressSaveResponse.request().method() === 'POST' ? 201 : 200;
    if (profileUpdateResponse.status() !== 200 || addressSaveResponse.status() !== addressSaveExpectedStatus) {
      throw new Error(`${browserName}: customer profile/address save did not return the expected success statuses (address method: ${addressSaveResponse.request().method()}).`);
    }

    const profileUpdatePayload = await profileUpdateResponse.json();
    const updateResponseNameMatches = profileUpdatePayload?.data?.name === updatedProfileName;

    await page.waitForFunction(() => window.location.pathname === '/', { timeout: 15000 });
    if (profileSaveDialogMessage !== 'تغییرات مشخصات و آدرس‌های شما با موفقیت ثبت شد!') {
      throw new Error(`${browserName}: customer profile save did not show the expected success confirmation.`);
    }

    const profileLoadPromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/customer/profile')
        && response.request().method() === 'GET',
      { timeout: 20000 },
    );
    const addressesLoadPromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/customer/addresses')
        && response.request().method() === 'GET',
      { timeout: 20000 },
    );
    await page.goto(`${baseUrl}/account`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await profileNameInput.waitFor({ state: 'visible', timeout: 20000 });
    await Promise.all([profileLoadPromise, addressesLoadPromise]);
    const reloadedAccountSnapshot = await readFreshCustomerAccountSnapshot();
    const backendProfileNameMatches = reloadedAccountSnapshot.profileName === updatedProfileName;
    const backendProfilePhoneMatches = reloadedAccountSnapshot.profilePhone === phone;
    const backendDefaultAddressMatches = Array.isArray(reloadedAccountSnapshot.addresses)
      && reloadedAccountSnapshot.addresses.some((address) => address.addressLine === syntheticAddress && address.isDefault);
    if (
      reloadedAccountSnapshot.meStatus !== 200
      || !reloadedAccountSnapshot.customerRole
      || reloadedAccountSnapshot.profileStatus !== 200
      || reloadedAccountSnapshot.addressesStatus !== 200
    ) {
      throw new Error(`${browserName}: fresh customer account reload failed (me=${reloadedAccountSnapshot.meStatus}, customerRole=${reloadedAccountSnapshot.customerRole}, profile=${reloadedAccountSnapshot.profileStatus}, addresses=${reloadedAccountSnapshot.addressesStatus}).`);
    }

    await page.waitForFunction(({ expectedName, expectedPhone, expectedAddress }) => {
      const name = document.querySelector('input[placeholder="مثال: سینا الطافی"]');
      const phoneInput = document.querySelector('input[placeholder="مثال: 09117400281"]');
      const address = document.querySelector('textarea[placeholder="خیابان مهدیه، کوچه..."]');
      return name instanceof HTMLInputElement
        && name.value === expectedName
        && phoneInput instanceof HTMLInputElement
        && phoneInput.value === expectedPhone
        && address instanceof HTMLTextAreaElement
        && address.value === expectedAddress;
    }, {
      expectedName: updatedProfileName,
      expectedPhone: phone,
      expectedAddress: syntheticAddress,
    }, { timeout: 5000 }).catch(async () => {
      const uiState = await page.evaluate(() => {
        const name = document.querySelector('input[placeholder="مثال: سینا الطافی"]');
        const phoneInput = document.querySelector('input[placeholder="مثال: 09117400281"]');
        const address = document.querySelector('textarea[placeholder="خیابان مهدیه، کوچه..."]');
        return {
          nameInputPresent: name instanceof HTMLInputElement,
          phoneInputPresent: phoneInput instanceof HTMLInputElement,
          addressInputPresent: address instanceof HTMLTextAreaElement,
          nameHasValue: name instanceof HTMLInputElement && name.value.length > 0,
          phoneHasValue: phoneInput instanceof HTMLInputElement && phoneInput.value.length > 0,
          addressHasValue: address instanceof HTMLTextAreaElement && address.value.length > 0,
        };
      });
      throw new Error(`${browserName}: account reload mismatch; backendName=${backendProfileNameMatches}, backendPhone=${backendProfilePhoneMatches}, backendDefaultAddress=${backendDefaultAddressMatches}, ui=${JSON.stringify(uiState)}.`);
    });

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'customer-account-profile-persistence-diagnostics',
      submittedNameMatches,
      submittedAddressMatches,
      updateResponseNameMatches,
      reloadResponseNameMatches: backendProfileNameMatches,
      reloadResponsePhoneMatches: backendProfilePhoneMatches,
      reloadDefaultAddressMatches: backendDefaultAddressMatches,
    }));
    if (!backendProfileNameMatches || !backendProfilePhoneMatches || !backendDefaultAddressMatches) {
      throw new Error(`${browserName}: account UI loaded but backend profile/address persistence did not match the saved synthetic values (updateResponseName=${updateResponseNameMatches}).`);
    }

    // Exercise the real storefront checkout with synthetic data and a no-payment method.
    await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const addToCartButton = page.getByRole('button', { name: 'افزودن به سبد', exact: true }).first();
    await addToCartButton.waitFor({ state: 'visible', timeout: 20000 });
    await addToCartButton.click();
    await page.locator('button[title="سبد خرید"]').click();
    await page.getByRole('button', { name: 'ادامه — تحویل و پرداخت', exact: true }).click();
    await page.getByRole('button', { name: 'پیش‌سفارش (روزهای آینده)', exact: true }).click();
    const dateAndSlotButtons = page.locator('.grid.grid-cols-3 button');
    if (await dateAndSlotButtons.count() < 2) {
      throw new Error(browserName + ': checkout preorder date/slot choices were not available.');
    }
    await dateAndSlotButtons.first().click();
    await dateAndSlotButtons.last().click();
    const checkoutAddress = page.locator('textarea[placeholder="خیابان، کوچه، پلاک، واحد..."]');
    await checkoutAddress.fill('Synthetic checkout address - ' + browserName);
    await page.getByRole('button', { name: 'نقدی / پیک', exact: true }).click();
    await page.getByRole('checkbox').last().check();

    const orderCreateRequests = [];
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/v1/orders') {
        orderCreateRequests.push(request);
      }
    });
    const orderCreateResponsePromise = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/v1/orders'
        && response.request().method() === 'POST',
      { timeout: 30000 },
    );
    await page.getByRole('button', { name: 'ثبت سفارش', exact: true }).click();
    const orderCreateResponse = await orderCreateResponsePromise;
    if (orderCreateResponse.status() !== 201) {
      throw new Error(browserName + ': customer checkout order creation returned HTTP ' + orderCreateResponse.status() + '.');
    }
    const createdOrderPayload = await orderCreateResponse.json();
    const createdOrderId = Number(createdOrderPayload?.data?.order?.id);
    if (!Number.isInteger(createdOrderId) || createdOrderId <= 0) {
      throw new Error(browserName + ': customer checkout response did not contain a valid order id.');
    }
    const originalOrderRequest = orderCreateRequests[0];
    const originalIdempotencyKey = originalOrderRequest?.headers()['idempotency-key'];
    const originalOrderBody = originalOrderRequest?.postDataJSON();
    if (!originalIdempotencyKey || !originalOrderBody) {
      throw new Error(browserName + ': customer checkout request did not expose the expected idempotency contract to the test.');
    }

    // Replay the exact same request/key after the first response; it must return the same order.
    const replayResponse = await page.evaluate(async ({ body, idempotencyKey }) => {
      const response = await fetch('/api/v1/orders', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(body),
      });
      const payload = response.ok ? await response.json() : null;
      return { status: response.status, orderId: Number(payload?.data?.order?.id) };
    }, { body: originalOrderBody, idempotencyKey: originalIdempotencyKey });
    if (replayResponse.status < 200 || replayResponse.status >= 300 || replayResponse.orderId !== createdOrderId) {
      throw new Error(browserName + ': duplicate checkout replay did not return the original order (status=' + replayResponse.status + ', sameOrder=' + (replayResponse.orderId === createdOrderId) + ').');
    }
    const persistedOrders = await page.evaluate(async (expectedOrderId) => {
      const response = await fetch('/api/v1/orders', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      });
      const payload = response.ok ? await response.json() : null;
      return {
        status: response.status,
        matchingOrderCount: Array.isArray(payload?.data)
          ? payload.data.filter((order) => Number(order.id) === expectedOrderId).length
          : null,
      };
    }, createdOrderId);
    if (orderCreateRequests.length !== 2 || persistedOrders.status !== 200 || persistedOrders.matchingOrderCount !== 1) {
      throw new Error(browserName + ': checkout idempotency invariant failed (same-key requests=' + orderCreateRequests.length + ', history=' + persistedOrders.status + ', matchingOrders=' + persistedOrders.matchingOrderCount + ').');
    }
    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'customer-checkout-idempotency',
      result: 'passed',
      sameKeyReplayReturnedOriginalOrder: true,
      exactlyOnePersistedOrder: true,
      noPaymentProviderUsed: true,
      syntheticDataOnly: true,
    }));

    if (pageErrors.length > 0) {
      throw new Error(`${browserName}: customer OTP/account flow emitted an uncaught page error.`);
    }

    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'customer-otp-login-and-account-profile',
      result: 'passed',
      requestAccepted: true,
      otpRetrievedFromLocalDebugFixture: true,
      verificationAccepted: true,
      serverConfirmedCustomerSession: true,
      profileLoadedAfterFullNavigation: true,
      profileUpdatePersisted: true,
      defaultAddressPersisted: true,
      noOtpOrSessionSecretsOrCustomerDataLogged: true,
    }));
  } catch (error) {
    console.log(JSON.stringify({
      browser: browserName,
      scenario: 'customer-account-flow-network-diagnostics',
      apiResponses: accountApiResponses.slice(-30),
    }));
    throw error;
  } finally {
    await context.close();
    await browser.close();
  }
}

function sanitizePageErrorForLog(message) {
  return String(message || 'unknown-page-error')
    .replace(/https?:\/\/[^\s)]+/gi, '[url]')
    .replace(/\bBearer\s+[^\s]+/gi, 'Bearer [redacted]')
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, '[opaque-value]')
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[email]')
    .replace(/\b09\d{9}\b/g, '[phone]')
    .replace(/[?&](?:token|key|code|otp|session|signature)=[^&\s]+/gi, '[redacted-query]')
    .replace(/\s+/g, ' ')
    .slice(0, 160);
}

async function captureFailureScreenshot(page, browserName) {
  if (!captureFailureScreenshots) return;
  await mkdir('artifacts/e2e', { recursive: true });
  const path = `artifacts/e2e/admin-spa-${browserName}-failure.png`;
  await page.screenshot({ path, fullPage: true }).catch(() => {});
  console.error(JSON.stringify({ browser: browserName, artifact: path, artifactType: 'sanitized-local-synthetic-screenshot' }));
}

async function runBrowser(name, browserType) {
  const browser = await browserType.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  const pageErrorDetails = [];
  const independentScenarioErrors = [];
  const runTableScrollerCheck = async (viewport, region, options) => {
    try {
      await verifyAdminTableScroller(page, name, viewport, options);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      independentScenarioErrors.push(`${name}/${viewport}/${region}: ${message}`);
      console.log(JSON.stringify({ browser: name, scenario: 'table-scroller', viewport, region, result: 'failed', message }));
    }
  };

  page.on('requestfailed', (request) => {
    let pathname = '';
    try { pathname = new URL(request.url()).pathname; } catch { return; }
    if (pathname === '/api/v1/admin/customers') {
      console.log(JSON.stringify({
        browser: name,
        scenario: 'admin-customers-request-failed',
        method: request.method(),
        failure: request.failure()?.errorText || 'request-failed',
      }));
    }
  });
  page.on('pageerror', (error) => {
    pageErrors.push(error.message.slice(0, 240));
    pageErrorDetails.push({
      name: error.name,
      message: error.message,
      stack: error.stack || '',
      path: (() => { try { return new URL(page.url()).pathname; } catch { return '[unknown-path]'; } })(),
    });
  });

  try {
    // Open the protected route directly; the SPA must preserve the requested
    // Admin destination while presenting the real sign-in flow.
    await page.goto(`${baseUrl}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 });

    const usernameField = page.locator('input[name="username"]');
    await usernameField.waitFor({ state: 'visible', timeout: 20000 });
    await usernameField.fill(username);

    const signInForm = page.locator('form').filter({ has: usernameField });
    const passwordField = page.locator('input[name="password"]');
    // The production sign-in UI supports both progressive username-trigger
    // detection and a submit-to-enter-admin-mode fallback. Exercise the
    // fallback if the React state transition has not exposed the password
    // field yet; handleSignIn resolves the live DOM value and opens admin mode.
    if (!(await passwordField.isVisible().catch(() => false))) {
      await signInForm.locator('button[type="submit"]').click();
    }
    await passwordField.waitFor({ state: 'visible', timeout: 10000 });
    await passwordField.fill(password);
    const loginResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/auth/admin/login'),
      { timeout: 30000 },
    );
    await signInForm.locator('button[type="submit"]').click();
    const loginResponse = await loginResponsePromise;
    if (loginResponse.status() !== 200) {
      const errorPayload = await loginResponse.json().catch(() => ({}));
      const errorCode = typeof errorPayload?.code === 'string' ? errorPayload.code : 'unknown';
      const errorMessage = typeof errorPayload?.message === 'string' ? errorPayload.message.slice(0, 300) : 'No API error message.';
      throw new Error(
        `${name}: Admin login endpoint returned HTTP ${loginResponse.status()} (${errorCode}): ${errorMessage}`,
      );
    }

    await page.waitForResponse(
      (response) => response.url().includes('/api/v1/admin/dashboard') && response.status() === 200,
      { timeout: 30000 },
    );
    await page.waitForFunction(() => window.location.pathname === '/admin', null, { timeout: 15000 });
    await usernameField.waitFor({ state: 'detached', timeout: 15000 });

    const verifyLogoutCleanup = await verifyWorkspaceTabNavigation(page, name);

    if (scenarioProfile === 'full') {
      let reorderFixture = null;
      try {
        reorderFixture = await verifyPosReorder(page, name);
        console.log(JSON.stringify({ browser: name, scenario: 'pos-reorder', result: 'passed' }));
      } catch (error) {
        // Reorder has its own acceptance issue (#378) and runtime-version gate.
        // Keep running the independent Admin workspace and session checks in
        // both browsers so one scenario cannot mask another's result.
        const message = error instanceof Error ? error.message : String(error);
        independentScenarioErrors.push(`${name}/pos-reorder: ${message}`);
        console.log(JSON.stringify({ browser: name, scenario: 'pos-reorder', result: 'failed', message }));
      }
  
      // Exercise both affected tables with deterministic DOM-only rows. The
      // These table-scroller assertions use DOM-only rows and do not write business data.
      await page.setViewportSize({ width: 1024, height: 768 });
      await runTableScrollerCheck('desktop', 'فهرست مشتریان', {
        mobile: false,
        buttonName: 'مدیریت مشتریان',
        regionLabel: 'فهرست مشتریان',
      });
      await runTableScrollerCheck('desktop', 'سوابق فروش و فاکتورها', {
        mobile: false,
        buttonName: 'سوابق و فیلتر فروش',
        regionLabel: 'سوابق فروش و فاکتورها',
      });
  
      if (name === 'chromium') {
        await page.setViewportSize({ width: 390, height: 844 });
        await runTableScrollerCheck('mobile-viewport', 'فهرست مشتریان', {
          mobile: true,
          buttonName: 'مدیریت مشتریان',
          regionLabel: 'فهرست مشتریان',
        });
        await runTableScrollerCheck('mobile-viewport', 'سوابق فروش و فاکتورها', {
          mobile: true,
          buttonName: 'سوابق و فیلتر فروش',
          regionLabel: 'سوابق فروش و فاکتورها',
        });
      }
  
      try {
        await verifyAdminCatalogCrudAvailability(page, name);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        independentScenarioErrors.push(name + '/admin-catalog-crud-availability: ' + message);
        console.log(JSON.stringify({
          browser: name,
          scenario: 'admin-catalog-crud-availability',
          result: 'failed',
          message,
        }));
      }

      try {
        await verifyDuplicateNonPosWorkspaceState(page, name);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        independentScenarioErrors.push(name + '/admin-duplicate-non-pos-view-state: ' + message);
        console.log(JSON.stringify({
          browser: name,
          scenario: 'admin-duplicate-non-pos-view-state',
          result: 'failed',
          message,
        }));
      }

      try {
        await verifyAdminPosUiInvoiceCreation(page, name);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        independentScenarioErrors.push(name + '/admin-pos-ui-invoice-creation: ' + message);
        console.log(JSON.stringify({
          browser: name,
          scenario: 'admin-pos-ui-invoice-creation',
          result: 'failed',
          message,
        }));
      }

      // Customer 360 is read-only here: reuse the synthetic customer/order
      // created by Reorder and verify search, dossier, financial summary and tabs.
      if (reorderFixture !== null) {
        try {
          await verifyCustomerDossier(page, name, reorderFixture);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          independentScenarioErrors.push(`${name}/customer-dossier: ${message}`);
          console.log(JSON.stringify({ browser: name, scenario: 'customer-dossier-read-only', result: 'failed', message }));
        }
      }
  
      if (reorderFixture !== null) {
        try {
          await verifyInvoiceSmsFakeProvider(page, name, reorderFixture);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          independentScenarioErrors.push(`${name}/invoice-sms-fake-provider: ${message}`);
          console.log(JSON.stringify({ browser: name, scenario: 'invoice-sms-fake-provider', result: 'failed', message }));
        }
      }

      if (reorderFixture !== null) {
        try {
          await verifyCustomerReceiptLostResponseRetry(page, name, reorderFixture);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          independentScenarioErrors.push(`${name}/customer-receipt-lost-response-retry: ${message}`);
          console.log(JSON.stringify({ browser: name, scenario: 'customer-receipt-lost-response-retry', result: 'failed', message }));
        }
      }

      if (reorderFixture !== null) {
        try {
          await verifyPaymentLinkAmountChanged(page, name, reorderFixture);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          independentScenarioErrors.push(`${name}/payment-link-amount-changed: ${message}`);
          console.log(JSON.stringify({ browser: name, scenario: 'payment-link-amount-changed', result: 'failed', message }));
        }
      }

      if (reorderFixture !== null) {
        try {
          await verifyPaymentLinkFakeCallback(page, name, reorderFixture);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          independentScenarioErrors.push(`${name}/payment-link-fake-callback: ${message}`);
          console.log(JSON.stringify({ browser: name, scenario: 'payment-link-fake-callback', result: 'failed', message }));
        }
      }
    } else {
      console.log(JSON.stringify({ browser: name, scenarioProfile, businessScenarios: 'not-run', reason: 'isolated-local-profile-only' }));
    }

    // Simulate exactly one transient /me 401 after a valid Admin session has
    // been established. The next request reaches the real ${apiTargetLabel} API.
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
    // the listener starts (seen with Firefox on the protected runtime).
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

    // Logout is deliberately the final authenticated action so it cannot
    // invalidate the session needed by independent Reorder and recovery tests.
    // Restore the desktop layout because the mobile viewport hides the sidebar action.
    await page.setViewportSize({ width: 1024, height: 768 });
    try {
      await verifyLogoutCleanup();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      independentScenarioErrors.push(`${name}/workspace-logout-cleanup: ${message}`);
      console.log(JSON.stringify({ browser: name, scenario: 'workspace-logout-cleanup', result: 'failed', message }));
    }

    if (!injected401 || meRequestCount < 2) {
      throw new Error(`${name}: transient /me 401 was not followed by a confirmation request.`);
    }
    if (pageErrors.length > 0) {
      const categories = pageErrors.map((message) => {
        if (/failed to fetch|networkerror|net::err/i.test(message)) return 'network';
        if (/chunkloaderror|loading chunk|dynamically imported module/i.test(message)) return 'chunk-load';
        if (/resizeobserver/i.test(message)) return 'resize-observer';
        if (/referenceerror/i.test(message)) return 'reference-error';
        if (/typeerror|cannot read properties/i.test(message)) return 'type-error';
        return 'other-runtime-error';
      });
      console.log(JSON.stringify({
        browser: name,
        scenario: 'uncaught-page-error',
        count: pageErrors.length,
        categories,
        sanitizedMessages: pageErrors.map(sanitizePageErrorForLog),
        details: pageErrorDetails.map((detail) => ({
          name: sanitizePageErrorForLog(detail.name),
          message: sanitizePageErrorForLog(detail.message),
          stack: sanitizePageErrorForLog(detail.stack.split('\\n').slice(0, 5).join(' | ')),
          path: detail.path,
        })),
      }));
      throw new Error(`${name}: SPA emitted uncaught page errors.`);
    }

    if (independentScenarioErrors.length > 0) {
      await captureFailureScreenshot(page, name);
    }
    console.log(JSON.stringify({
      browser: name,
      scenarioProfile,
      result: independentScenarioErrors.length === 0 ? 'passed' : 'partial',
      directAdminEntry: true,
      realAdminLogin: true,
      workspaceSessionCleanup: true,
      dashboardLoaded: true,
      reloadWithTransientMe401Recovered: true,
      meConfirmationRequests: meRequestCount,
      independentScenarioFailures: independentScenarioErrors.length,
    }));
    return independentScenarioErrors;
  } catch (error) {
    await captureFailureScreenshot(page, name);
    throw error;
  } finally {
    await context.close();
    await browser.close();
  }
}

const independentScenarioErrors = [];
for (const [name, browserType] of browserTypes) {
  const scenarioErrors = await runBrowser(name, browserType);
  if (Array.isArray(scenarioErrors)) independentScenarioErrors.push(...scenarioErrors);
}
if (scenarioProfile === 'full') {
  for (const [name, browserType] of browserTypes) {
    await verifyCustomerOtpLogin(name, browserType);
  }
}

if (independentScenarioErrors.length > 0) {
  throw new Error(`Independent ${apiTargetLabel} E2E scenario failures: ${JSON.stringify(independentScenarioErrors)}`);
}

console.log(`${apiTargetLabel}-backed Admin SPA E2E (${scenarioProfile}) passed in Chromium and Firefox.`);
