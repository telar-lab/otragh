import assert from 'node:assert/strict';
import test from 'node:test';

import { ApiError } from './api/client';
import {
  getInvoiceEditChangeSet,
  getInvoiceEditErrorMessage,
  validateInvoiceEditReason,
} from './utils/adminOrderEdit';

test('accepts Persian, English, and mixed invoice edit reasons', () => {
  for (const reason of [
    'اصلاح تعداد اقلام سفارش',
    'Corrected item quantity after customer confirmation',
    'اصلاح quantity after بررسی سفارش',
  ]) {
    assert.deepEqual(validateInvoiceEditReason(reason), {
      ok: true,
      value: reason,
    });
  }
});

test('trims outer whitespace and counts Unicode code points consistently', () => {
  assert.deepEqual(validateInvoiceEditReason('  اصلاح سفارش  '), {
    ok: true,
    value: 'اصلاح سفارش',
  });
  assert.deepEqual(validateInvoiceEditReason('😀😀😀'), {
    ok: true,
    value: '😀😀😀',
  });
});

test('rejects blank, fewer than three, and more than 500 Unicode characters', () => {
  assert.equal(validateInvoiceEditReason('   ').ok, false);
  assert.equal(validateInvoiceEditReason('ab').ok, false);
  assert.equal(validateInvoiceEditReason('x'.repeat(501)).ok, false);
  assert.equal(validateInvoiceEditReason('x'.repeat(500)).ok, true);
});

test('maps reason validation, non-editable invoice, and stale version separately', () => {
  assert.match(
    getInvoiceEditErrorMessage(new ApiError('Invalid data', 422, 'VALIDATION_ERROR', {
      reason: ['The reason field is required.'],
    })) ?? '',
    /دلیل ویرایش/,
  );
  assert.match(
    getInvoiceEditErrorMessage(new ApiError('Invalid data', 422, 'VALIDATION_ERROR', {
      order: ['This invoice cannot be edited in its current state.'],
    })) ?? '',
    /وضعیت|پرداخت/,
  );
  assert.match(
    getInvoiceEditErrorMessage(new ApiError('Resource version conflict', 409, 'CONFLICT')) ?? '',
    /هم‌زمان|تازه/,
  );
});

test('treats a paid invoice Snappfood source correction as metadata, not a payment change', () => {
  const changeSet = getInvoiceEditChangeSet({
    currentItems: [{ menuItemId: 'item-1', quantity: 2, price: 50000 }],
    nextItems: [{ menuItemId: 'item-1', quantity: 2, price: 50000 }],
    currentDiscount: 0,
    nextDiscount: 0,
    currentDeliveryFee: 0,
    nextDeliveryFee: 0,
    currentPaymentMethod: 'pos',
    nextPaymentMethod: 'pos',
    currentIsSnappfood: false,
    nextIsSnappfood: true,
    includeSnappfood: true,
    paymentReconciliationRequired: false,
    isLegacySnappfoodPayment: false,
  });

  assert.equal(changeSet.isSnappChanged, true);
  assert.equal(changeSet.contentChanged, true);
  assert.equal(changeSet.financialChanged, false);
  assert.equal(changeSet.shouldSendPaymentMethod, false);
  assert.equal(changeSet.itemsChanged, false);
  assert.equal(changeSet.discountChanged, false);
  assert.equal(changeSet.deliveryFeeChanged, false);
});

test('does not trigger legacy POS reconciliation when only the invoice source changes', () => {
  const changeSet = getInvoiceEditChangeSet({
    currentItems: [],
    nextItems: [],
    currentDiscount: 0,
    nextDiscount: 0,
    currentDeliveryFee: 0,
    nextDeliveryFee: 0,
    currentPaymentMethod: 'card_to_card',
    nextPaymentMethod: 'card_to_card',
    currentIsSnappfood: true,
    nextIsSnappfood: false,
    includeSnappfood: true,
    paymentReconciliationRequired: true,
    isLegacySnappfoodPayment: true,
  });

  assert.equal(changeSet.isSnappChanged, true);
  assert.equal(changeSet.shouldSendPaymentMethod, false);
  assert.equal(changeSet.financialChanged, false);
});

test('keeps invoice amount changes classified as financial changes', () => {
  const changeSet = getInvoiceEditChangeSet({
    currentItems: [{ menuItemId: 'item-1', quantity: 2, price: 50000 }],
    nextItems: [{ menuItemId: 'item-1', quantity: 2, price: 50000 }],
    currentDiscount: 0,
    nextDiscount: 10000,
    currentDeliveryFee: 0,
    nextDeliveryFee: 0,
    currentPaymentMethod: 'pos',
    nextPaymentMethod: 'pos',
    currentIsSnappfood: false,
    nextIsSnappfood: false,
    includeSnappfood: true,
    paymentReconciliationRequired: false,
    isLegacySnappfoodPayment: false,
  });

  assert.equal(changeSet.financialChanged, true);
  assert.equal(changeSet.contentChanged, true);
  assert.equal(changeSet.discountChanged, true);
});
