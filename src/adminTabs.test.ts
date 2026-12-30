import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ADMIN_BROWSER_TAB_STRIP_CLASSES, computeNextTabsAfterClose } from './utils';

describe('computeNextTabsAfterClose', () => {
  it('focuses the next sibling tab when closing the active first or middle tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-a', 'tab-b', 'tab-c'],
      closedTab: 'tab-b',
      activeTab: 'tab-b',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: ['tab-a', 'tab-c'],
      nextActiveTab: 'tab-c',
      nextIsNewTabScreen: false,
      shouldNavigateToActive: true,
    });
  });

  it('keeps the active tab unchanged when closing an inactive middle tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-a', 'tab-b', 'tab-c'],
      closedTab: 'tab-b',
      activeTab: 'tab-a',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: ['tab-a', 'tab-c'],
      nextActiveTab: 'tab-a',
      nextIsNewTabScreen: false,
      shouldNavigateToActive: false,
    });
  });

  it('falls back to the new last tab when closing the active last tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-a', 'tab-b', 'tab-c'],
      closedTab: 'tab-c',
      activeTab: 'tab-c',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: ['tab-a', 'tab-b'],
      nextActiveTab: 'tab-b',
      nextIsNewTabScreen: false,
      shouldNavigateToActive: true,
    });
  });

  it('switches to new-tab screen without navigating when closing the sole remaining tab', () => {
    const res = computeNextTabsAfterClose({
      openTabs: ['tab-only'],
      closedTab: 'tab-only',
      activeTab: 'tab-only',
      isNewTabScreen: false,
    });
    assert.deepEqual(res, {
      changed: true,
      nextOpenTabs: [],
      nextActiveTab: 'tab-only',
      nextIsNewTabScreen: true,
      shouldNavigateToActive: false,
    });
  });
});

describe('Admin workspace tab strip navigation regression (#269 follow-up)', () => {
  const source = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');

  it('focuses a strip tab by its instance id instead of opening /admin/<section>-<n>', () => {
    assert.match(source, /onClick=\{\(\) => focusWorkspaceTab\(tabKey\)\}/);
    assert.doesNotMatch(source, /onClick=\{\(\) => focusAdminBrowserTab\(tabKey\)\}/);
  });

  it('guards workspace tab opening and focusing against non-section values', () => {
    const guards = source.match(/if \(!isAdminTabSection\(section\)\) return null;/g) ?? [];
    assert.ok(guards.length >= 2, 'openAdminBrowserTab and focusAdminBrowserTab must reject invalid sections');
    assert.match(source, /const openAdminBrowserTab = useCallback\(\(section: AdminTab\): string \| null =>/);
    assert.match(source, /const focusWorkspaceTab = useCallback\(\(tabId: string\): string \| null =>/);
    assert.match(source, /if \(existing\) return focusWorkspaceTab\(existing\.id\);/);
    assert.match(source, /return openAdminBrowserTab\(targetSection\);/);
  });

  it('saves the POS submit draft under the active tab instance key so sibling POS tabs keep their drafts', () => {
    const submitIndex = source.indexOf('const { order: newOrder } = await createAdminOrder({');
    const submitDraft = source.slice(source.lastIndexOf('saveAdminPosDraft(', submitIndex), submitIndex);
    assert.match(submitDraft, /posDraftInstanceId\(activeTabId\)/);
  });
});

describe('Admin workspace tab section aliases', () => {
  it('maps the legacy sms section to the coupons tab so returning to it never swaps tabs', () => {
    const source = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
    assert.match(source, /const normalizeAdminSection = \(section: AdminTab\): AdminTab => \(section === 'sms' \? 'coupons' : section\)/);
    assert.match(source, /const targetSection = normalizeAdminSection\(section\);/);
  });
});

describe('Admin browser tab strip layout contract', () => {
  it('keeps a fixed-height strip with centered tabs while allowing horizontal scrolling', () => {
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.container, /h-14/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.container, /items-start/);
    assert.doesNotMatch(ADMIN_BROWSER_TAB_STRIP_CLASSES.container, /items-end/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.container, /overflow-y-hidden/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /overflow-x-auto/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /overflow-y-hidden/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /items-center/);
    assert.doesNotMatch(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /items-end/);
    assert.doesNotMatch(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /overflow-y-(auto|scroll)/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tab, /h-9/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tab, /items-center/);
  });

  it('reserves a stable scrollbar lane below the tabs and keeps horizontal overflow discoverable', () => {
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.container, /h-14/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.container, /items-start/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /h-full/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /min-h-0/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /overflow-x-auto/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /overflow-y-hidden/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /admin-tab-scrollbar/);
    assert.doesNotMatch(ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist, /scrollbar-none/);
    assert.match(ADMIN_BROWSER_TAB_STRIP_CLASSES.tab, /h-9/);
  });
});
