import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  API_MONEY_UNIT,
  DEFAULT_DISPLAY_MONEY_UNIT,
  convertMoney,
  currencyLabel,
  formatInputMoneyValue,
  formatMoney,
  formatMoneyValue,
  fromApiMoney,
  parseMoneyInput,
  parseMoneyInputToApi,
  resolveDisplayMoneyUnit,
  rialToToman,
  toApiMoney,
  tomanToRial,
  validateMoneyInput,
} from './utils/currency';

describe('currency conversion and resolution', () => {
  it('uses toman as API wire unit and defaults UI display unit to rial', () => {
    assert.equal(API_MONEY_UNIT, 'toman');
    assert.equal(DEFAULT_DISPLAY_MONEY_UNIT, 'rial');
    assert.equal(resolveDisplayMoneyUnit(undefined), 'rial');
    assert.equal(resolveDisplayMoneyUnit({ displayMoneyUnit: 'rial' }), 'rial');
    assert.equal(resolveDisplayMoneyUnit({ displayMoneyUnit: 'toman' }), 'toman');
  });

  it('converts toman <-> rial accurately without floating drift', () => {
    assert.equal(tomanToRial(185000), 1850000);
    assert.equal(tomanToRial(0), 0);
    assert.equal(rialToToman(1850000), 185000);
    assert.equal(rialToToman(185005, 'exact'), 18500.5);
    assert.equal(convertMoney(35000, 'toman', 'rial'), 350000);
    assert.equal(convertMoney(350000, 'rial', 'toman'), 35000);
    assert.equal(convertMoney(35000, 'toman', 'toman'), 35000);
    assert.equal(fromApiMoney(505000, 'rial'), 5050000);
    assert.equal(fromApiMoney(505000, 'toman'), 505000);
    assert.equal(toApiMoney(5050000, 'rial'), 505000);
    assert.equal(toApiMoney(505000, 'toman'), 505000);
  });
});

describe('currency formatting', () => {
  it('formats API Toman amounts cleanly in Rial and Toman with Persian numerals', () => {
    assert.equal(currencyLabel('rial'), 'ریال');
    assert.equal(currencyLabel('toman'), 'تومان');
    assert.equal(formatMoneyValue(185000, 'rial'), '۱٬۸۵۰٬۰۰۰');
    assert.equal(formatMoney(185000, 'rial'), '۱٬۸۵۰٬۰۰۰ ریال');
    assert.equal(formatMoneyValue(185000, 'toman'), '۱۸۵٬۰۰۰');
    assert.equal(formatMoney(185000, 'toman'), '۱۸۵٬۰۰۰ تومان');
    assert.equal(formatInputMoneyValue(185000, 'rial'), '1850000');
    assert.equal(formatInputMoneyValue(185000, 'toman'), '185000');
    assert.equal(formatInputMoneyValue(undefined, 'rial'), '');
  });
});

describe('currency input parsing and validation', () => {
  it('normalizes Persian/Arabic numerals and thousand separators', () => {
    assert.deepEqual(parseMoneyInput('۱٬۸۵۰٬۰۰۰'), { ok: true, value: 1850000 });
    assert.deepEqual(parseMoneyInput(' ٢٥٠٠٠ '), { ok: true, value: 25000 });
    assert.equal(parseMoneyInputToApi('1,850,000', 'rial'), 185000);
    assert.equal(parseMoneyInputToApi('185,000', 'toman'), 185000);
    assert.equal(parseMoneyInputToApi('', 'rial', { allowEmptyAsZero: true }), 0);
  });

  it('rejects negative, decimal, non-numeric, zero-when-disallowed, and non-multiple-of-10 Rials', () => {
    assert.equal(parseMoneyInput('').ok, false);
    assert.equal(parseMoneyInput('-5000').ok, false);
    assert.equal(parseMoneyInput('12.5').ok, false);
    assert.equal(parseMoneyInput('abc').ok, false);

    const nonMultiple = validateMoneyInput('185005', 'rial');
    assert.equal(nonMultiple.ok, false);
    if (!nonMultiple.ok) {
      assert.equal(nonMultiple.code, 'not_multiple_of_10');
    }

    const zeroRejected = validateMoneyInput('0', 'rial', { allowZero: false });
    assert.equal(zeroRejected.ok, false);
    if (!zeroRejected.ok) {
      assert.equal(zeroRejected.code, 'zero');
    }

    const validRial = validateMoneyInput('350,000', 'rial', { allowZero: false });
    assert.deepEqual(validRial, { ok: true, displayAmount: 350000, apiAmount: 35000 });
  });
});
