import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { fetchAdminMenuItems } from './admin';

describe('fetchAdminMenuItems', () => {
  it('loads every admin catalog page and preserves unavailable items', async () => {
    const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { cookie: '' },
    });

    const availableItem = {
      id: 11,
      category_id: 3,
      name: 'Available item',
      price: 120000,
      is_available: true,
      is_sellable_today: true,
      tracks_daily_stock: false,
      version: 1,
    };
    const unavailableItem = {
      id: 12,
      category_id: 3,
      name: 'Unavailable item',
      price: 90000,
      is_available: false,
      is_sellable_today: false,
      tracks_daily_stock: false,
      version: 2,
    };
    const responses = [
      new Response(null, { status: 204 }),
      new Response(JSON.stringify({
        success: true,
        data: [availableItem],
        meta: { page: 1, per_page: 100, total: 2, last_page: 2 },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      new Response(JSON.stringify({
        success: true,
        data: [unavailableItem],
        meta: { page: 2, per_page: 100, total: 2, last_page: 2 },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    ];

    const fetchMock = mock.method(globalThis, 'fetch', async () => {
      const response = responses.shift();
      assert.ok(response, 'unexpected extra fetch request');
      return response;
    });

    try {
      const items = await fetchAdminMenuItems();

      assert.equal(fetchMock.mock.callCount(), 3);
      assert.deepEqual(items.map((item) => item.id), ['11', '12']);
      assert.equal(items[0].isAvailable, true);
      assert.equal(items[1].isAvailable, false);
    } finally {
      fetchMock.mock.restore();
      if (previousDocument) {
        Object.defineProperty(globalThis, 'document', previousDocument);
      } else {
        delete (globalThis as typeof globalThis & { document?: Document }).document;
      }
    }
  });
});
