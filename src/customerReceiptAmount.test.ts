import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCustomerReceiptAmount } from './customerReceiptAmount';

test('converts displayed Rial to API Toman and normalizes Persian and Arabic numerals', () => {
  assert.deepEqual(parseCustomerReceiptAmount('۱۳٬۰۰۰', 'rial'), {
    ok: true,
    displayAmount: 13000,
    apiAmount: 1300,
  });
  assert.deepEqual(parseCustomerReceiptAmount('١٣٬٠٠٠', 'rial'), {
    ok: true,
    displayAmount: 13000,
    apiAmount: 1300,
  });
});

test('keeps Toman input in API units', () => {
  assert.deepEqual(parseCustomerReceiptAmount('1,300', 'toman'), {
    ok: true,
    displayAmount: 1300,
    apiAmount: 1300,
  });
});

test('rejects empty, zero, invalid and non-representable Rial amounts', () => {
  assert.equal(parseCustomerReceiptAmount('', 'rial').ok, false);
  assert.equal(parseCustomerReceiptAmount('۰', 'toman').ok, false);
  assert.equal(parseCustomerReceiptAmount('abc', 'toman').ok, false);
  assert.equal(parseCustomerReceiptAmount('۱۳٬۰۰۱', 'rial').ok, false);
});
