import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

const panelSource = readFileSync(new URL('./components/CustomerReceiptsPanel.tsx', import.meta.url), 'utf8');

test('receipt panel validates each display-unit allocation and submits canonical API amounts', () => {
  assert.match(panelSource, /buildReceiptAllocations\(unpaidOrders, allocationAmounts, displayUnit\)/);
  assert.match(panelSource, /amount: numericAmount/);
  assert.match(panelSource, /disabled=\{!canSubmit\}/);
});

test('receipt history uses the surrounding page scroll instead of nested vertical lists', () => {
  assert.doesNotMatch(panelSource, /max-h-40 overflow-auto/);
  assert.doesNotMatch(panelSource, /max-h-24 overflow-auto/);
});
