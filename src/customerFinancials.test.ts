import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyLocalOrderToCustomerFinancials,
  getCustomerOrderValue,
  getCustomerOutstandingAmount,
  getCustomerPaidAmount,
} from './utils/customerFinancials';
import type { Customer } from './types';

function baseCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: '1',
    name: 'مشتری آزمایشی',
    phone: '09120000000',
    address: '',
    joinDate: '',
    totalOrders: 2,
    totalSpent: 5000,
    financialSummary: {
      currency: 'IRT',
      orderCount: 2,
      orderValue: 9000,
      paidAmount: 4000,
      outstandingAmount: 5000,
      legacyPosUnreconciledAmount: 0,
      legacyOnlineUnreconciledAmount: 0,
      legacyUnreconciledAmount: 0,
    },
    ...overrides,
  };
}

test('customer paid/order/outstanding readers use the ledger-backed summary', () => {
  const customer = baseCustomer();
  assert.equal(getCustomerPaidAmount(customer), 4000);
  assert.equal(getCustomerOrderValue(customer), 9000);
  assert.equal(getCustomerOutstandingAmount(customer), 5000);
});

test('customer paid reader falls back to the legacy counter only without a summary', () => {
  const customer = baseCustomer({ financialSummary: undefined, totalSpent: 2500 });
  assert.equal(getCustomerPaidAmount(customer), 2500);
  assert.equal(getCustomerOrderValue(customer), 0);
  assert.equal(getCustomerOutstandingAmount(customer), 0);
});

test('local unpaid invoice increases order value and outstanding but not paid amount', () => {
  const next = applyLocalOrderToCustomerFinancials(baseCustomer(), {
    totalAmount: 10000,
    paidAmount: 0,
    paymentStatus: 'unpaid',
  });
  assert.equal(next.totalSpent, 4000);
  assert.equal(next.financialSummary?.paidAmount, 4000);
  assert.equal(next.financialSummary?.orderValue, 19000);
  assert.equal(next.financialSummary?.orderCount, 3);
  assert.equal(next.financialSummary?.outstandingAmount, 15000);
});

test('local partially paid invoice adds only the paid amount to paid revenue', () => {
  const next = applyLocalOrderToCustomerFinancials(baseCustomer(), {
    totalAmount: 10000,
    paidAmount: 3000,
    paymentStatus: 'partially_paid',
  });
  assert.equal(next.totalSpent, 7000);
  assert.equal(next.financialSummary?.paidAmount, 7000);
  assert.equal(next.financialSummary?.orderValue, 19000);
  assert.equal(next.financialSummary?.outstandingAmount, 12000);
});

test('local fully paid invoice adds the invoice value to paid revenue', () => {
  const next = applyLocalOrderToCustomerFinancials(baseCustomer(), {
    totalAmount: 10000,
    paymentStatus: 'paid',
  });
  assert.equal(next.financialSummary?.paidAmount, 14000);
  assert.equal(next.financialSummary?.outstandingAmount, 5000);
});

test('local order without a financial summary never counts invoice value as paid', () => {
  const customer = baseCustomer({ financialSummary: undefined, totalSpent: 2500 });
  const next = applyLocalOrderToCustomerFinancials(customer, {
    totalAmount: 10000,
    paymentStatus: 'unpaid',
  });
  assert.equal(next.totalSpent, 2500);
});
