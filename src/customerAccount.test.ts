import assert from 'node:assert/strict';
import test from 'node:test';

import { mapApiCustomer } from './api/customer';
import type { ApiCustomer } from './api/types';

function customerFixture(overrides: Partial<ApiCustomer> = {}): ApiCustomer {
  return {
    id: 17,
    name: 'Customer',
    phone: '09120000000',
    membership_code: 'M-17',
    customer_code: 'C-17',
    total_orders: 3,
    total_spent: 250000,
    version: 1,
    ...overrides,
  };
}

test('mapApiCustomer maps ledger-derived financial summary without using legacy total_spent', () => {
  const customer = mapApiCustomer(customerFixture({
    financial_summary: {
      currency: 'IRT',
      order_count: 3,
      order_value: 250000,
      paid_amount: 150000,
      outstanding_amount: 100000,
      legacy_pos_unreconciled_amount: 25000,
    },
  }));

  assert.deepEqual(customer.financialSummary, {
    currency: 'IRT',
    orderCount: 3,
    orderValue: 250000,
    paidAmount: 150000,
    outstandingAmount: 100000,
    legacyPosUnreconciledAmount: 25000,
    legacyOnlineUnreconciledAmount: 0,
    legacyUnreconciledAmount: 0,
  });
  assert.equal(customer.totalSpent, 250000);
});

test('mapApiCustomer defaults absent legacy reconciliation field to zero', () => {
  const customer = mapApiCustomer(customerFixture({
    financial_summary: {
      currency: 'IRT',
      order_count: 0,
      order_value: 0,
      paid_amount: 0,
      outstanding_amount: 0,
    },
  }));

  assert.equal(customer.financialSummary?.legacyPosUnreconciledAmount, 0);
});

test('mapApiCustomer leaves financial summary absent for older profile payloads', () => {
  const customer = mapApiCustomer(customerFixture());

  assert.equal(customer.financialSummary, undefined);
});
