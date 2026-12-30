import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildReceiptAllocations } from './customerReceiptAllocations';

describe('customer receipt multi-invoice allocations', () => {
  const orders = [
    { id: '101', remaining: 500000 },
    { id: '102', remaining: 250000 },
    { id: '103', remaining: 100000 },
  ];

  it('builds a partial allocation for one invoice', () => {
    assert.deepEqual(buildReceiptAllocations(orders, { '101': '120000' }), {
      allocations: [{ orderId: 101, amount: 120000 }],
      total: 120000,
      invalidOrderIds: [],
    });
  });

  it('allocates one receipt across multiple invoices and totals exactly', () => {
    assert.deepEqual(buildReceiptAllocations(orders, { '101': '300000', '102': '200000' }), {
      allocations: [{ orderId: 101, amount: 300000 }, { orderId: 102, amount: 200000 }],
      total: 500000,
      invalidOrderIds: [],
    });
  });

  it('normalizes Persian and Arabic numerals before validating amounts', () => {
    assert.equal(buildReceiptAllocations(orders, { '101': '۱۲۳٬۰۰۰' }).total, 123000);
    assert.equal(buildReceiptAllocations(orders, { '102': '٢٥٠٠٠' }).total, 25000);
  });

  it('converts displayed Rial amounts to canonical Toman before balance checks', () => {
    assert.equal(buildReceiptAllocations(orders, { '101': '۱۲۳٬۰۰۰' }, 'rial').total, 12300);
    const lowBalance = [{ id: '101', remaining: 12000 }];
    assert.deepEqual(buildReceiptAllocations(lowBalance, { '101': '۱۲۳٬۰۰۰' }, 'rial').invalidOrderIds, ['101']);
    assert.deepEqual(buildReceiptAllocations(orders, { '101': '۱۲۳٬۰۰۱' }, 'rial').invalidOrderIds, ['101']);
  });

  it('rejects allocations above an invoice remaining balance', () => {
    assert.deepEqual(buildReceiptAllocations(orders, { '102': '250001' }), {
      allocations: [],
      total: 0,
      invalidOrderIds: ['102'],
    });
  });

  it('ignores empty rows and rejects malformed order identifiers', () => {
    assert.deepEqual(buildReceiptAllocations([{ id: 'bad', remaining: 100 }], { bad: '50' }), {
      allocations: [],
      total: 0,
      invalidOrderIds: ['bad'],
    });
  });
});
