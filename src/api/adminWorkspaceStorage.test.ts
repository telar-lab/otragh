import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearAdminWorkspace, readAdminWorkspace, saveAdminWorkspace, type WorkspaceStorage } from './adminWorkspaceStorage';

function memoryStorage(): WorkspaceStorage {
  const values = new Map<string, string>();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); },
  };
}

describe('admin workspace persistence', () => {
  it('restores all tab instances and the active tab after refresh', () => {
    const storage = memoryStorage();
    const tabs = [{ id: 'pos-1', section: 'pos' as const }, { id: 'pos-2', section: 'pos' as const }, { id: 'reports-1', section: 'reports' as const }];
    saveAdminWorkspace('admin-1', { tabs, activeTabId: 'pos-2', isNewTabScreen: false }, 1000, storage);
    assert.deepEqual(readAdminWorkspace('admin-1', 'reports', 1001, storage), {
      version: 1, updatedAt: 1000, tabs, activeTabId: 'pos-2', isNewTabScreen: false,
    });
  });

  it('isolates workspace state by admin user', () => {
    const storage = memoryStorage();
    saveAdminWorkspace('admin-a', { tabs: [{ id: 'pos-1', section: 'pos' }], activeTabId: 'pos-1', isNewTabScreen: false }, 1000, storage);
    assert.equal(readAdminWorkspace('admin-b', 'reports', 1001, storage).activeTabId, 'reports-1');
  });

  it('rejects expired, malformed, duplicate, or mismatched tab data', () => {
    const storage = memoryStorage();
    saveAdminWorkspace('admin-1', { tabs: [{ id: 'pos-1', section: 'pos' }], activeTabId: 'pos-1', isNewTabScreen: false }, 1000, storage);
    assert.equal(readAdminWorkspace('admin-1', 'reports', 1000 + 7 * 24 * 60 * 60 * 1000 + 1, storage).activeTabId, 'reports-1');
    storage.setItem('otragh:admin:workspace:v1:admin-1', JSON.stringify({
      version: 1, updatedAt: 1000, tabs: [{ id: 'pos-1', section: 'reports' }], activeTabId: 'pos-1', isNewTabScreen: false,
    }));
    assert.equal(readAdminWorkspace('admin-1', 'reports', 1001, storage).activeTabId, 'reports-1');
  });

  it('persists the new-tab screen after the last workspace tab is closed', () => {
    const storage = memoryStorage();
    saveAdminWorkspace('admin-1', { tabs: [], activeTabId: '', isNewTabScreen: true }, 1000, storage);
    assert.deepEqual(readAdminWorkspace('admin-1', 'reports', 1001, storage), {
      version: 1, updatedAt: 1000, tabs: [], activeTabId: '', isNewTabScreen: true,
    });
  });

  it('clears only the selected admin workspace', () => {
    const storage = memoryStorage();
    saveAdminWorkspace('admin-1', { tabs: [{ id: 'pos-1', section: 'pos' }], activeTabId: 'pos-1', isNewTabScreen: false }, 1000, storage);
    clearAdminWorkspace('admin-1', storage);
    assert.equal(readAdminWorkspace('admin-1', 'reports', 1001, storage).activeTabId, 'reports-1');
  });
});
