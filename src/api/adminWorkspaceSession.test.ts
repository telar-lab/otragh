import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearAdminWorkspaceSession } from './adminWorkspaceSession';
import { readAdminWorkspace, saveAdminWorkspace } from './adminWorkspaceStorage';
import { readAdminPosDraft, saveAdminPosDraft, type PosDraftStorage } from '../utils/posDraftStorage';

class MemorySessionStorage implements PosDraftStorage {
  private values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  key(index: number): string | null {
    return Array.from(this.values.keys())[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  clear(): void {
    this.values.clear();
  }
}

const draft = (customerId: string) => ({
  customerId,
  items: [{ menuItemId: 'item-1', quantity: 1 }],
  idempotencyKey: `pos-${customerId}-12345678`,
  paymentMethod: 'pos' as const,
  isSnappfood: false,
  discountMode: 'amount' as const,
  discount: 0,
  discountPercent: 0,
  discountInput: '',
  deliveryType: 'pickup' as const,
  deliveryFee: 0,
  packagingType: 'none' as const,
});

describe('admin workspace session cleanup', () => {
  it('clears the previous admin registry and every POS draft without touching another admin', () => {
    const storage = new MemorySessionStorage();
    const workspace = {
      tabs: [{ id: 'pos-1', section: 'pos' as const }, { id: 'pos-2', section: 'pos' as const }],
      activeTabId: 'pos-2',
      isNewTabScreen: false,
    };

    saveAdminWorkspace('admin-7', workspace, 1000, storage);
    saveAdminWorkspace('admin-9', {
      tabs: [{ id: 'reports-1', section: 'reports' }],
      activeTabId: 'reports-1',
      isNewTabScreen: false,
    }, 1000, storage);
    saveAdminPosDraft('admin-7', draft('customer-1'), 1000, storage);
    saveAdminPosDraft('admin-7', draft('customer-2'), 1000, storage, 'pos-2');
    saveAdminPosDraft('admin-9', draft('customer-9'), 1000, storage, 'pos-2');

    clearAdminWorkspaceSession('admin-7', storage);

    assert.deepEqual(readAdminWorkspace('admin-7', 'reports', 1001, storage).tabs, [
      { id: 'reports-1', section: 'reports' },
    ]);
    assert.equal(readAdminPosDraft('admin-7', 1001, storage), null);
    assert.equal(readAdminPosDraft('admin-7', 1001, storage, 'pos-2'), null);
    assert.equal(readAdminWorkspace('admin-9', 'reports', 1001, storage).activeTabId, 'reports-1');
    assert.equal(readAdminPosDraft('admin-9', 1001, storage, 'pos-2')?.customerId, 'customer-9');
  });

  it('does not clear storage when the admin identity is empty', () => {
    const storage = new MemorySessionStorage();
    saveAdminWorkspace('admin-7', {
      tabs: [{ id: 'pos-1', section: 'pos' }],
      activeTabId: 'pos-1',
      isNewTabScreen: false,
    }, 1000, storage);
    saveAdminPosDraft('admin-7', draft('customer-1'), 1000, storage);

    clearAdminWorkspaceSession('', storage);

    assert.equal(readAdminWorkspace('admin-7', 'reports', 1001, storage).activeTabId, 'pos-1');
    assert.equal(readAdminPosDraft('admin-7', 1001, storage)?.customerId, 'customer-1');
  });
});
