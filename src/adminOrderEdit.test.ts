import assert from 'node:assert/strict';
import test from 'node:test';

import { ApiError } from './api/client';
import {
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
