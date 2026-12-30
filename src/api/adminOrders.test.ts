import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapAdminOrder, type ApiAdminOrder } from './adminOrders';

describe('mapAdminOrder customer identity snapshot', () => {
  it('maps nested admin customer codes onto the order view model', () => {
    const order = mapAdminOrder({
      id: 42,
      order_number: '10042',
      status: 'confirmed',
      payment_method: 'cash',
      subtotal: 10000,
      discount_amount: 0,
      tax_amount: 0,
      delivery_fee: 0,
      total_amount: 10000,
      customer_id: 7,
      customer: {
        id: 7,
        name: 'مشتری آزمایشی',
        phone: '09120000000',
        customer_code: '7001',
        membership_code: '8001',
      },
      version: 1,
      created_at: '2026-12-19T10:00:00Z',
    } as unknown as ApiAdminOrder);

    assert.equal(order.customerCode, '7001');
    assert.equal(order.membershipCode, '8001');
  });
});


describe('mapAdminOrder item option snapshots', () => {
  it('marks orphaned option snapshots as non-replayable instead of silently dropping them', () => {
    const order = mapAdminOrder({
      id: 44,
      order_number: '10044',
      status: 'confirmed',
      payment_method: 'cash',
      subtotal: 100000,
      discount_amount: 0,
      tax_amount: 0,
      delivery_fee: 0,
      total_amount: 100000,
      customer_id: 7,
      items: [{
        id: 10,
        menu_item_id: 23,
        name: 'غذای آزمایشی',
        unit_price: 100000,
        quantity: 1,
        options: [{ option_id: null, value_id: null, option_key: 'old', option_name: 'قدیمی', value_name: 'حذف‌شده', price_delta: 0 }],
      }],
      version: 1,
      created_at: '2026-12-19T10:00:00Z',
    } as unknown as ApiAdminOrder);

    assert.equal(order.items[0].options?.length, 0);
    assert.equal(order.items[0].unrestorableOptionsCount, 1);
  });

  it('preserves option and value IDs with their display snapshots for safe reorder', () => {
    const order = mapAdminOrder({
      id: 43,
      order_number: '10043',
      status: 'confirmed',
      payment_method: 'cash',
      subtotal: 135000,
      discount_amount: 0,
      tax_amount: 0,
      delivery_fee: 0,
      total_amount: 135000,
      customer_id: 7,
      items: [{
        id: 9,
        menu_item_id: 22,
        name: 'غذای آزمایشی',
        unit_price: 135000,
        quantity: 1,
        options: [
          { option_id: 5, value_id: 11, option_key: 'sauce', option_name: 'سس', value_name: 'تند', price_delta: 20000 },
          { option_id: 5, value_id: 12, option_key: 'sauce', option_name: 'سس', value_name: 'دودی', price_delta: 15000 },
        ],
      }],
      version: 1,
      created_at: '2026-12-19T10:00:00Z',
    } as unknown as ApiAdminOrder);

    assert.deepEqual(order.items[0].options, [
      { optionId: 5, valueId: 11, optionKey: 'sauce', optionName: 'سس', valueName: 'تند', priceDelta: 20000 },
      { optionId: 5, valueId: 12, optionKey: 'sauce', optionName: 'سس', valueName: 'دودی', priceDelta: 15000 },
    ]);
  });
});
