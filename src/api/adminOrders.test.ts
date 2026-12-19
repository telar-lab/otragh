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
        customer_code: 'CUS-7001',
        membership_code: 'MEM-7001',
      },
      version: 1,
      created_at: '2026-12-19T10:00:00Z',
    } as ApiAdminOrder);

    assert.equal(order.customerCode, 'CUS-7001');
    assert.equal(order.membershipCode, 'MEM-7001');
  });
});
