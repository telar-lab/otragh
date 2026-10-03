import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cartLineVariantKey,
  catalogMenuItemId,
  formatKgInputValue,
  formatStockQty,
  isSameCartLine,
  parseSalesQtyInput,
  resolveStorefrontCategories,
} from './types';

describe('kg quantity typing', () => {
  it('accepts exact weights that are not 0.250 steps and rejects invalid values', () => {
    const accepted: Array<[string, string]> = [
      ['0.001', '0.001'],
      ['0.075', '0.075'],
      ['0.250', '0.250'],
      ['1.125', '1.125'],
      ['2.400', '2.400'],
      ['3.800', '3.800'],
      ['۳٫۸۰۰', '3.800'],
    ];
    for (const [raw, formatted] of accepted) {
      const parsed = parseSalesQtyInput(raw, 'kg');
      assert.equal(parsed.ok, true, raw);
      if (parsed.ok) {
        assert.equal(formatKgInputValue(parsed.qty), formatted);
      }
    }

    assert.equal(parseSalesQtyInput('0.0004', 'kg').ok, false);
    assert.equal(parseSalesQtyInput('0', 'kg').ok, false);
    assert.equal(parseSalesQtyInput('-1', 'kg').ok, false);
    assert.equal(parseSalesQtyInput('0.25', 'portion').ok, false);
  });

  it('formats kg stock with three decimals and no count wording', () => {
    assert.match(formatStockQty(10, 'kg'), /۱۰٫۰۰۰/);
    assert.match(formatStockQty(2.4, 'kg'), /۲٫۴۰۰/);
    assert.match(formatStockQty(7.6, 'kg'), /۷٫۶۰۰/);
    assert.match(formatStockQty(10, 'kg'), /کیلوگرم/);
    assert.equal(formatStockQty(3, 'portion'), '۳ عدد');
  });
});

describe('cart line identity', () => {
  it('treats a plain catalog item and a default-customization suffix as the same line', () => {
    assert.equal(catalogMenuItemId('19-معمولی--'), '19');
    assert.equal(cartLineVariantKey({ id: '19' }), '');
    assert.equal(cartLineVariantKey({ id: '19-معمولی--' }), '');
    assert.equal(isSameCartLine({ id: '19' }, { id: '19-معمولی--' }), true);
  });

  it('keeps genuinely different options as separate lines', () => {
    assert.equal(isSameCartLine({ id: '19' }, { id: '19-بسیار برشته و ترد--' }), false);
    assert.equal(isSameCartLine({ id: '19-نان اضافه داغ-' }, { id: '19' }), false);
    assert.equal(isSameCartLine({ id: '19' }, { id: '20' }), false);
  });
});

describe('storefront categories', () => {
  it('does not inject demo categories when the live catalog is empty', () => {
    const pills = resolveStorefrontCategories([], [], { apiOnline: true });
    assert.deepEqual(pills.map((c) => c.id), ['all']);
    assert.equal(pills.some((c) => c.id === 'roasted'), false);
  });

  it('shows live catalog categories and keeps the all-items filter', () => {
    const pills = resolveStorefrontCategories(
      [{ id: '12', name: 'تست کیلو' }],
      [{ category: '12' }],
      { apiOnline: true },
    );
    assert.deepEqual(pills.map((c) => c.id), ['all', '12']);
    assert.equal(pills[1]?.name, 'تست کیلو');
  });

  it('keeps offline demo categories only when the API is unavailable', () => {
    const pills = resolveStorefrontCategories([], [], { apiOnline: false });
    assert.equal(pills.some((c) => c.id === 'roasted'), true);
  });
});
