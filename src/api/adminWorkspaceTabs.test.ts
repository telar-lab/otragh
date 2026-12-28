import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_WORKSPACE_TABS,
  canOpenMoreTabs,
  closeTab,
  countSectionTabs,
  focusSectionTab,
  isAdminTabSection,
  isAdminWorkspaceTabId,
  openSectionTab,
  reorderTabs,
  sectionOfTab,
  tabLabel,
  type AdminWorkspaceTab,
} from './adminWorkspaceTabs';

const titles = {
  reports: 'داشبورد و گزارشات',
  pos: 'ثبت سفارش جدید (POS)',
  customers: 'مدیریت مشتریان',
  history: 'سوابق و فیلتر فروش',
  menu: 'مدیریت منوی غذاها',
  sms: 'پنل پیامک تبلیغاتی',
  club: 'باشگاه مشتریان',
  coupons: 'کدهای تخفیف',
  logs: 'لاگ‌های دیباگ',
  settings: 'تنظیمات فروشگاه',
} as const;

describe('admin workspace tabs', () => {
  it('opens two independent POS instances side by side', () => {
    const first = openSectionTab([], 'pos');
    const second = openSectionTab(first.tabs, 'pos');

    assert.equal(first.tabId, 'pos-1');
    assert.equal(second.tabId, 'pos-2');
    assert.deepEqual(second.tabs, [
      { id: 'pos-1', section: 'pos' },
      { id: 'pos-2', section: 'pos' },
    ]);
    assert.equal(countSectionTabs(second.tabs, 'pos'), 2);
    assert.equal(sectionOfTab(second.tabs, 'pos-2'), 'pos');
  });

  it('does not duplicate a section when the same route is opened again', () => {
    const opened = openSectionTab([], 'reports');
    const focused = focusSectionTab(opened.tabs, 'reports');

    assert.equal(focused.tabs.length, 1);
    assert.equal(focused.tabId, 'reports-1');
  });

  it('keeps instance ids unique after closing the middle tab of two', () => {
    const one = openSectionTab([], 'pos');
    const two = openSectionTab(one.tabs, 'pos');
    const closed = closeTab(two.tabs, 'pos-1');
    const reopened = openSectionTab(closed.tabs, 'pos');

    assert.deepEqual(closed.tabs, [{ id: 'pos-2', section: 'pos' }]);
    assert.equal(reopened.tabId, 'pos-3');
    assert.equal(new Set(reopened.tabs.map((tab) => tab.id)).size, reopened.tabs.length);
  });

  it('focuses the next tab after closing the active one and reports the last tab', () => {
    const tabs: AdminWorkspaceTab[] = [
      { id: 'reports-1', section: 'reports' },
      { id: 'pos-1', section: 'pos' },
      { id: 'history-1', section: 'history' },
    ];

    assert.deepEqual(closeTab(tabs, 'pos-1'), {
      tabs: [
        { id: 'reports-1', section: 'reports' },
        { id: 'history-1', section: 'history' },
      ],
      nextTabId: 'history-1',
    });
    assert.deepEqual(closeTab(tabs, 'history-1').nextTabId, 'pos-1');
    assert.deepEqual(closeTab([tabs[0]], 'reports-1'), { tabs: [], nextTabId: null });
  });

  it('reorders tabs and ignores unknown ids', () => {
    const tabs: AdminWorkspaceTab[] = [
      { id: 'pos-1', section: 'pos' },
      { id: 'pos-2', section: 'pos' },
      { id: 'reports-1', section: 'reports' },
    ];

    assert.deepEqual(reorderTabs(tabs, 'reports-1', 'pos-1').map((tab) => tab.id), [
      'reports-1',
      'pos-1',
      'pos-2',
    ]);
    assert.equal(reorderTabs(tabs, 'missing-1', 'pos-1'), tabs);
    assert.equal(reorderTabs(tabs, 'pos-1', 'pos-1'), tabs);
  });

  it('labels repeated sections with a Persian ordinal and keeps single sections plain', () => {
    const tabs: AdminWorkspaceTab[] = [
      { id: 'pos-1', section: 'pos' },
      { id: 'pos-2', section: 'pos' },
      { id: 'reports-1', section: 'reports' },
    ];

    assert.equal(tabLabel(tabs, tabs[0], titles), `${titles.pos} (۱)`);
    assert.equal(tabLabel(tabs, tabs[1], titles), `${titles.pos} (۲)`);
    assert.equal(tabLabel(tabs, tabs[2], titles), titles.reports);
  });

  it('accepts only registered section keys and rejects tab instance ids', () => {
    for (const section of ['reports', 'pos', 'customers', 'history', 'menu', 'sms', 'club', 'logs', 'coupons', 'settings']) {
      assert.equal(isAdminTabSection(section), true, section);
    }
    for (const invalid of ['pos-1', 'customers-1', 'pos-2', 'snappfood', '', 'settings-12']) {
      assert.equal(isAdminTabSection(invalid), false, invalid);
    }
  });

  it('caps the workspace and rejects malformed instance ids', () => {
    const tabs: AdminWorkspaceTab[] = Array.from({ length: MAX_WORKSPACE_TABS }, (_, index) => ({
      id: `pos-${index + 1}`,
      section: 'pos' as const,
    }));

    assert.equal(canOpenMoreTabs(tabs), false);
    assert.equal(canOpenMoreTabs(tabs.slice(1)), true);
    assert.equal(isAdminWorkspaceTabId('pos-12'), true);
    assert.equal(isAdminWorkspaceTabId('pos-0'), false);
    assert.equal(isAdminWorkspaceTabId('POS-1'), false);
    assert.equal(isAdminWorkspaceTabId('pos'), false);
    assert.equal(isAdminWorkspaceTabId(`pos-${'1'.repeat(40)}`), false);
  });
});
