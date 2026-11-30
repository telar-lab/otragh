import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatPaymentHistoryAmount,
  formatPaymentHistoryDate,
  paymentAttemptStatusLabel,
  paymentStatusLabel,
} from './utils/paymentHistory';

test('payment attempt labels distinguish a gateway request from verified settlement', () => {
  assert.equal(paymentAttemptStatusLabel('redirected'), 'درگاه پرداخت ایجاد شد');
  assert.equal(paymentAttemptStatusLabel('verified'), 'پرداخت تأیید شد');
});

test('payment attempt labels preserve ambiguous and review-required states', () => {
  assert.equal(paymentAttemptStatusLabel('unknown'), 'وضعیت نامشخص');
  assert.equal(paymentAttemptStatusLabel('review_required'), 'نیازمند بررسی');
});

test('payment history amount is formatted as non-negative whole Tomans', () => {
  assert.equal(formatPaymentHistoryAmount(125000), '۱۲۵٬۰۰۰ تومان');
  assert.equal(formatPaymentHistoryAmount(-5), '۰ تومان');
});

test('payment history date handles missing and invalid values safely', () => {
  assert.equal(formatPaymentHistoryDate(null), '—');
  assert.equal(formatPaymentHistoryDate('not-a-date'), '—');
  assert.notEqual(formatPaymentHistoryDate('2026-11-30T12:00:00Z'), '—');
});

test('invoice payment state labels distinguish paid, pending and operator review', () => {
  assert.equal(paymentStatusLabel('paid'), 'پرداخت تأیید شده');
  assert.equal(paymentStatusLabel('pending'), 'در انتظار نتیجه');
  assert.equal(paymentStatusLabel('review_required'), 'نیازمند بررسی اپراتور');
});
