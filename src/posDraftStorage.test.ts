import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ADMIN_POS_DRAFT_TTL_MS,
  adminPosDraftStorageKey,
  clearAdminPosDraft,
  readAdminPosDraft,
  saveAdminPosDraft,
  type PosDraftStorage,
} from './utils/posDraftStorage';

const validDraft = {
  customerId: '',
  items: [],
  idempotencyKey: 'pos-123e4567-e89b-12d3-a456-426614174000',
  paymentMethod: 'pos' as const,
  isSnappfood: false,
  discountMode: 'amount' as const,
  discount: 0,
  discountPercent: 0,
  discountInput: '',
  deliveryType: 'pickup' as const,
  deliveryFee: 0,
  packagingType: 'none' as const,
};

class MemoryStorage implements PosDraftStorage {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe('admin POS draft session storage', () => {
  it('stores only customer ID, item IDs/quantities and the current idempotency key', () => {
    const storage = new MemoryStorage();
    const now = 1_800_000_000_000;

    saveAdminPosDraft('admin-7', {
      ...validDraft,
      customerId: 'customer-38',
      items: [{ menuItemId: '22', quantity: 2.5 }],
      paymentMethod: 'online',
      isSnappfood: true,
      discountMode: 'percent',
      discount: 12500,
      discountPercent: 5,
      discountInput: '5',
      deliveryType: 'delivery',
      deliveryFee: 35000,
      packagingType: 'simple',
    }, now, storage);

    const raw = storage.getItem(adminPosDraftStorageKey('admin-7'));
    assert.ok(raw);
    assert.equal(raw.includes('phone'), false);
    assert.equal(raw.includes('name'), false);
    assert.deepEqual(readAdminPosDraft('admin-7', now, storage), {
      version: 1,
      updatedAt: now,
      customerId: 'customer-38',
      items: [{ menuItemId: '22', quantity: 2.5 }],
      idempotencyKey: 'pos-123e4567-e89b-12d3-a456-426614174000',
      paymentMethod: 'online',
      isSnappfood: true,
      discountMode: 'percent',
      discount: 12500,
      discountPercent: 5,
      discountInput: '5',
      deliveryType: 'delivery',
      deliveryFee: 35000,
      packagingType: 'simple',
    });
  });

  it('isolates drafts by authenticated admin ID', () => {
    const storage = new MemoryStorage();

    saveAdminPosDraft('admin-a', { ...validDraft, customerId: 'customer-a' }, 1000, storage);

    assert.ok(readAdminPosDraft('admin-a', 1000, storage));
    assert.equal(readAdminPosDraft('admin-b', 1000, storage), null);
  });

  it('expires stale drafts and removes them from session storage', () => {
    const storage = new MemoryStorage();
    const now = 1_800_000_000_000;

    saveAdminPosDraft('admin-7', {
      ...validDraft,
      items: [{ menuItemId: '22', quantity: 1 }],
    }, now, storage);

    assert.equal(readAdminPosDraft('admin-7', now + ADMIN_POS_DRAFT_TTL_MS + 1, storage), null);
    assert.equal(storage.getItem(adminPosDraftStorageKey('admin-7')), null);
  });

  it('does not restore malformed keys, invalid quantities or future timestamps', () => {
    const storage = new MemoryStorage();
    const key = adminPosDraftStorageKey('admin-7');

    storage.setItem(key, JSON.stringify({
      version: 1,
      updatedAt: 2000,
      customerId: '',
      items: [{ menuItemId: '22', quantity: -1 }],
      idempotencyKey: 'not-an-idempotency-key',
    }));

    assert.equal(readAdminPosDraft('admin-7', 1000, storage), null);
    assert.equal(storage.getItem(key), null);
  });

  it('rejects a mixed draft rather than silently dropping an invalid cart item', () => {
    const storage = new MemoryStorage();
    const key = adminPosDraftStorageKey('admin-7');

    storage.setItem(key, JSON.stringify({
      version: 1,
      updatedAt: 1000,
      customerId: 'customer-7',
      items: [
        { menuItemId: '22', quantity: 1 },
        { menuItemId: '23', quantity: -1 },
      ],
      idempotencyKey: 'pos-123e4567-e89b-12d3-a456-426614174000',
    }));

    assert.equal(readAdminPosDraft('admin-7', 1000, storage), null);
    assert.equal(storage.getItem(key), null);
  });

  it('clears only the requested admin draft', () => {
    const storage = new MemoryStorage();
    const draft = { customerId: 'customer-1', items: [] };

    saveAdminPosDraft('admin-a', { ...validDraft, ...draft }, 1000, storage);
    saveAdminPosDraft('admin-b', { ...validDraft, ...draft }, 1000, storage);
    clearAdminPosDraft('admin-a', storage);

    assert.equal(readAdminPosDraft('admin-a', 1000, storage), null);
    assert.ok(readAdminPosDraft('admin-b', 1000, storage));
  });

  it('removes an empty draft instead of retaining a stale idempotency key', () => {
    const storage = new MemoryStorage();
    const key = adminPosDraftStorageKey('admin-7');

    saveAdminPosDraft('admin-7', { ...validDraft, customerId: '', items: [] }, 1000, storage);

    assert.equal(storage.getItem(key), null);
  });
});
