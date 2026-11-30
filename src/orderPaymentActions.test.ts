import assert from 'node:assert/strict';
import test from 'node:test';

import { getCustomerPaymentActions } from './utils/orderPaymentActions';

const baseOrder = {
  paymentMethod: 'online' as const,
  status: 'pending' as const,
  paymentStatus: 'pending',
  canRetryPayment: false,
};

test('Card-to-Card invoices never expose the customer Zibal retry or status actions', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentMethod: 'card_to_card', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false },
  );
});

test('an active online payment exposes status check but not a second payment attempt', () => {
  assert.deepEqual(
    getCustomerPaymentActions(baseOrder, true),
    { canCheckStatus: true, canRetry: false },
  );
});

test('a redirected online payment remains status-check-only', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'redirected', canRetryPayment: false }, true),
    { canCheckStatus: true, canRetry: false },
  );
});

test('a terminal online payment exposes retry only when the backend explicitly permits it', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'failed', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: true },
  );
});

test('paid, cancelled, voided and disabled states expose no payment actions', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'paid', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false },
  );
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, status: 'cancelled', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false },
  );
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, status: 'voided', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false },
  );
  assert.deepEqual(
    getCustomerPaymentActions(baseOrder, false),
    { canCheckStatus: false, canRetry: false },
  );
});
