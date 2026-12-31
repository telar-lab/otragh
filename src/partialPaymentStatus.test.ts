import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { normalizePaymentStatus } from './utils/paymentStatus';
import { paymentStatusLabel } from './utils/paymentHistory';
import { getCustomerPaymentActions } from './utils/orderPaymentActions';

test('partially paid invoices keep a distinct payment status instead of collapsing into paid or unpaid', () => {
  assert.equal(normalizePaymentStatus('partially_paid'), 'partially_paid');
  assert.equal(paymentStatusLabel('partially_paid'), 'پرداخت جزئی (مانده باقی است)');
  assert.notEqual(normalizePaymentStatus('partially_paid'), 'paid');
  assert.notEqual(normalizePaymentStatus('partially_paid'), 'unpaid');
});

test('a partially paid online invoice never offers retry, continue or status-check by itself', () => {
  assert.deepEqual(
    getCustomerPaymentActions(
      {
        paymentMethod: 'online',
        status: 'confirmed',
        paymentStatus: 'partially_paid',
        canRetryPayment: false,
        canContinuePayment: false,
      },
      true,
    ),
    { canCheckStatus: false, canRetry: false, canContinue: false },
  );
});

test('the payment badge renders a dedicated label for partially paid invoices', () => {
  const badgeSource = readFileSync(new URL('./components/PaymentStatusBadge.tsx', import.meta.url), 'utf8');
  assert.match(badgeSource, /case 'partially_paid':/);
  assert.match(badgeSource, /پرداخت جزئی/);
});
