import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { applyOrderPaymentStatus, getCustomerPaymentActions } from './utils/orderPaymentActions';

const baseOrder = {
  paymentMethod: 'online' as const,
  status: 'pending' as const,
  paymentStatus: 'pending',
  canRetryPayment: false,
  canContinuePayment: false,
};

test('Card-to-Card invoices never expose the customer Zibal retry or status actions', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentMethod: 'card_to_card', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false, canContinue: false },
  );
});

test('an active online payment exposes status check but not a second payment attempt', () => {
  assert.deepEqual(
    getCustomerPaymentActions(baseOrder, true),
    { canCheckStatus: true, canRetry: false, canContinue: false },
  );
});

test('a redirected online payment remains status-check-only', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'redirected', canRetryPayment: false }, true),
    { canCheckStatus: true, canRetry: false, canContinue: false },
  );
});

test('a terminal online payment exposes retry only when the backend explicitly permits it', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'failed', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: true, canContinue: false },
  );
});

test('a fresh active payment exposes continue only when the server permits reuse', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'redirected', canContinuePayment: true }, true),
    { canCheckStatus: false, canRetry: false, canContinue: true },
  );
});

test('continue takes precedence over retry so a second charge is never offered', () => {
  assert.deepEqual(
    getCustomerPaymentActions(
      { ...baseOrder, paymentStatus: 'redirected', canRetryPayment: true, canContinuePayment: true },
      true,
    ),
    { canCheckStatus: false, canRetry: false, canContinue: true },
  );
});

test('paid, cancelled, voided and disabled states expose no payment actions', () => {
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, paymentStatus: 'paid', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false, canContinue: false },
  );
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, status: 'cancelled', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false, canContinue: false },
  );
  assert.deepEqual(
    getCustomerPaymentActions({ ...baseOrder, status: 'voided', canRetryPayment: true }, true),
    { canCheckStatus: false, canRetry: false, canContinue: false },
  );
  assert.deepEqual(
    getCustomerPaymentActions(baseOrder, false),
    { canCheckStatus: false, canRetry: false, canContinue: false },
  );
});


test('fresh payment history updates the invoice action snapshot immediately', () => {
  const refreshed = applyOrderPaymentStatus(
    { ...baseOrder, paidAmount: 0, remainingAmount: 25000, canRetryPayment: true },
    {
      payment_status: 'paid',
      paid_amount: 25000,
      remaining_amount: 0,
      can_retry_payment: false,
      can_continue_payment: false,
    },
  );

  assert.equal(refreshed.paymentStatus, 'paid');
  assert.equal(refreshed.paidAmount, 25000);
  assert.equal(refreshed.remainingAmount, 0);
  assert.equal(refreshed.canRetryPayment, false);
  assert.equal(refreshed.canContinuePayment, false);
  assert.deepEqual(getCustomerPaymentActions(refreshed, true), {
    canCheckStatus: false,
    canRetry: false,
    canContinue: false,
  });
});

test('fresh payment history can turn on continue for a reused active session', () => {
  const refreshed = applyOrderPaymentStatus(
    { ...baseOrder, paidAmount: 0, remainingAmount: 25000 },
    {
      payment_status: 'redirected',
      paid_amount: 0,
      remaining_amount: 25000,
      can_retry_payment: false,
      can_continue_payment: true,
    },
  );

  assert.equal(refreshed.canContinuePayment, true);
  assert.deepEqual(getCustomerPaymentActions(refreshed, true), {
    canCheckStatus: false,
    canRetry: false,
    canContinue: true,
  });
});

test('customer account renders a continue-payment action wired to the authenticated payment route', () => {
  const publicViewSource = readFileSync(new URL('./components/PublicView.tsx', import.meta.url), 'utf8');
  assert.match(publicViewSource, /canContinuePayment: Boolean\(o\.can_continue_payment\)/);
  assert.match(publicViewSource, /paymentActions\.canContinue/);
  assert.match(publicViewSource, /data-testid="customer-continue-payment"/);
  assert.match(publicViewSource, /ادامه پرداخت/);
  assert.match(publicViewSource, /handleRetryOrderPayment\(order\)/);
});
