import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ADMIN_POS_DRAFT_TTL_MS,
  DEFAULT_POS_INSTANCE_ID,
  adminPosDraftStorageKey,
  clearAdminPosDraft,
  clearAllAdminPosDrafts,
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
  it('stores exact retry fields without customer PII', () => {
    const storage = new MemoryStorage();
    const now = 1_800_000_000_000;

    saveAdminPosDraft('admin-7', {
      ...validDraft,
      customerId: 'customer-38',
      items: [{ menuItemId: '22', quantity: 2.5, options: [{ optionId: 7, valueId: 11, optionKey: 'sauce', optionName: 'سس', valueName: 'تند', priceDelta: 15000 }] }],
      paymentMethod: 'online',
      isSnappfood: true,
      deferredSettlement: true,
      initialPayment: 125000,
      couponCode: 'SAVE15',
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
    assert.equal(raw.includes('customerName'), false);
    assert.deepEqual(readAdminPosDraft('admin-7', now, storage), {
      version: 1,
      updatedAt: now,
      customerId: 'customer-38',
      items: [{ menuItemId: '22', quantity: 2.5, options: [{ optionId: 7, valueId: 11, optionKey: 'sauce', optionName: 'سس', valueName: 'تند', priceDelta: 15000 }] }],
      idempotencyKey: 'pos-123e4567-e89b-12d3-a456-426614174000',
      paymentMethod: 'online',
      isSnappfood: true,
      deferredSettlement: true,
      initialPayment: 125000,
      couponCode: 'SAVE15',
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

  it('rejects malformed option snapshots instead of restoring partial item data', () => {
    const storage = new MemoryStorage();
    saveAdminPosDraft('admin-7', {
      ...validDraft,
      customerId: 'customer-38',
      items: [{ menuItemId: '22', quantity: 1, options: [{ optionId: -1, valueId: 11, optionKey: 'sauce', optionName: 'سس', valueName: 'تند', priceDelta: 0 }] }],
    }, 1000, storage);
    assert.equal(readAdminPosDraft('admin-7', 1001, storage), null);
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

  it('keeps independent POS instances of the same admin apart', () => {
    const storage = new MemoryStorage();

    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-1' }, 1000, storage, 'instance-a');
    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-2' }, 1001, storage, 'instance-b');

    assert.equal(readAdminPosDraft('admin-7', 1001, storage, 'instance-a')?.customerId, 'customer-1');
    assert.equal(readAdminPosDraft('admin-7', 1001, storage, 'instance-b')?.customerId, 'customer-2');
    assert.notEqual(
      adminPosDraftStorageKey('admin-7', 'instance-a'),
      adminPosDraftStorageKey('admin-7', 'instance-b'),
    );
  });

  it('clears one POS instance without touching the other instances of the same admin', () => {
    const storage = new MemoryStorage();

    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-1' }, 1000, storage, 'instance-a');
    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-2' }, 1001, storage, 'instance-b');
    clearAdminPosDraft('admin-7', storage, 'instance-b');

    assert.equal(readAdminPosDraft('admin-7', 1001, storage, 'instance-b'), null);
    assert.equal(readAdminPosDraft('admin-7', 1001, storage, 'instance-a')?.customerId, 'customer-1');
  });

  it('keeps the legacy default key and rejects unsafe instance identifiers', () => {
    const storage = new MemoryStorage();
    const legacyKey = `otragh:admin:pos-draft:v1:${encodeURIComponent('admin-7')}`;

    assert.equal(adminPosDraftStorageKey('admin-7'), legacyKey);
    assert.equal(adminPosDraftStorageKey('admin-7', DEFAULT_POS_INSTANCE_ID), legacyKey);
    assert.equal(adminPosDraftStorageKey('admin-7', 'bad id:with spaces'), legacyKey);
    assert.equal(adminPosDraftStorageKey('admin-7', 'x'.repeat(33)), legacyKey);

    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-legacy' }, 1000, storage, 'bad id:with spaces');

    assert.equal(storage.getItem(legacyKey) !== null, true);
    assert.equal(readAdminPosDraft('admin-7', 1000, storage)?.customerId, 'customer-legacy');
  });

  it('removes an empty draft instead of retaining a stale idempotency key', () => {
    const storage = new MemoryStorage();
    const key = adminPosDraftStorageKey('admin-7');

    saveAdminPosDraft('admin-7', { ...validDraft, customerId: '', items: [] }, 1000, storage);

    assert.equal(storage.getItem(key), null);
  });

  it('clears every workspace instance draft of one admin on logout', () => {
    const values = new Map<string, string>();
    const storage = {
      get length() { return values.size; },
      key: (index: number) => Array.from(values.keys())[index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
      clear: () => { values.clear(); },
    };

    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-1' }, 1000, storage);
    saveAdminPosDraft('admin-7', { ...validDraft, customerId: 'customer-2' }, 1000, storage, 'pos-2');
    saveAdminPosDraft('admin-9', { ...validDraft, customerId: 'customer-3' }, 1000, storage);

    clearAllAdminPosDrafts('admin-7', storage);

    assert.equal(readAdminPosDraft('admin-7', 1000, storage), null);
    assert.equal(readAdminPosDraft('admin-7', 1000, storage, 'pos-2'), null);
    assert.equal(readAdminPosDraft('admin-9', 1000, storage)?.customerId, 'customer-3');
  });
});
