import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  aggregateSoldMenuItems,
  computePaymentGatewayShares,
  filterOrdersByDashboardRange,
  resolveOrderDiscountAmount,
  validateDiscountPercentInput,
} from './utils';
import { parseSmartDiscountInput } from './utils/currency';
import { parseSalesQtyInput } from './types';

describe('percentage and amount discounts', () => {
  it('validates Persian/English discount percentages within 0..100', () => {
    assert.deepEqual(validateDiscountPercentInput(''), { ok: true, percent: 0 });
    assert.deepEqual(validateDiscountPercentInput('۱۵'), { ok: true, percent: 15 });
    assert.deepEqual(validateDiscountPercentInput('12.5'), { ok: true, percent: 12.5 });
    assert.equal(validateDiscountPercentInput('105').ok, false);
    assert.equal(validateDiscountPercentInput('-5').ok, false);
    assert.equal(validateDiscountPercentInput('abc').ok, false);
  });

  it('auto-detects fixed amounts vs percentages in parseSmartDiscountInput', () => {
    assert.deepEqual(parseSmartDiscountInput('', 'rial'), {
      ok: true,
      mode: 'amount',
      amount: 0,
      percent: 0,
    });
    assert.deepEqual(parseSmartDiscountInput('50,000', 'rial'), {
      ok: true,
      mode: 'amount',
      amount: 5000,
      percent: 0,
    });
    assert.deepEqual(parseSmartDiscountInput('۵۰۰۰۰', 'toman'), {
      ok: true,
      mode: 'amount',
      amount: 50000,
      percent: 0,
    });
    assert.deepEqual(parseSmartDiscountInput('10%', 'rial'), {
      ok: true,
      mode: 'percent',
      amount: 0,
      percent: 10,
    });
    assert.deepEqual(parseSmartDiscountInput('۱۲٫۵٪', 'rial'), {
      ok: true,
      mode: 'percent',
      amount: 0,
      percent: 12.5,
    });
    assert.deepEqual(parseSmartDiscountInput('%15', 'rial'), {
      ok: true,
      mode: 'percent',
      amount: 0,
      percent: 15,
    });
    assert.deepEqual(parseSmartDiscountInput('۲۰ درصد', 'rial'), {
      ok: true,
      mode: 'percent',
      amount: 0,
      percent: 20,
    });
    assert.equal(parseSmartDiscountInput('120%', 'rial').ok, false);
    assert.equal(parseSmartDiscountInput('%', 'rial').ok, false);
    assert.equal(parseSmartDiscountInput('1%5', 'rial').ok, false);
    assert.equal(parseSmartDiscountInput('50005', 'rial').ok, false);
  });

  it('resolves discount amount dynamically from subtotal in percent mode and fixed in amount mode', () => {
    assert.equal(resolveOrderDiscountAmount(1_000_000, 'percent', 0, 10), 100_000);
    assert.equal(resolveOrderDiscountAmount(1_500_000, 'percent', 0, 10), 150_000);
    assert.equal(resolveOrderDiscountAmount(500_000, 'percent', 0, 100), 500_000);
    assert.equal(resolveOrderDiscountAmount(500_000, 'amount', 75_000, 20), 75_000);
  });
});

describe('dashboard single-day and custom date range filters', () => {
  const sampleOrders = [
    { id: '1', createdAt: '۱۴۰۵/۰۴/۱۰ ۱۴:۲۰' },
    { id: '2', createdAt: '1405/04/15 18:00' },
    { id: '3', createdAt: '۱۴۰۵/۰۴/۲۰ ۱۲:۱۰' },
    { id: '4', createdAt: '۱۴۰۵/۰۴/۲۵ ۲۰:۰۰' },
  ];

  it('filters orders accurately for single_day with Persian or Latin digits', () => {
    const res = filterOrdersByDashboardRange(sampleOrders, 'single_day', {
      singleDate: '۱۴۰۵/۰۴/۱۵',
    });
    assert.deepEqual(res.map((o) => o.id), ['2']);
  });

  it('filters orders accurately for custom inclusive start and end solar dates', () => {
    const res = filterOrdersByDashboardRange(sampleOrders, 'custom', {
      startDate: '۱۴۰۵/۰۴/۱۲',
      endDate: '1405/04/21',
    });
    assert.deepEqual(res.map((o) => o.id), ['2', '3']);
  });

  it('returns empty when custom startDate > endDate', () => {
    const res = filterOrdersByDashboardRange(sampleOrders, 'custom', {
      startDate: '1405/04/22',
      endDate: '1405/04/12',
    });
    assert.deepEqual(res, []);
  });
});

describe('all sold menu items aggregation', () => {
  it('aggregates all sold items without top-5 or top-8 truncation and preserves kg/portion units', () => {
    const menu = Array.from({ length: 12 }, (_, idx) => ({
      id: String(idx + 1),
      name: `آیتم ${idx + 1}`,
      price: 100_000,
      unit: idx === 0 ? 'kg' : 'portion',
    }));

    const orders = [
      {
        items: menu.map((m, idx) => ({
          menuItemId: m.id,
          name: m.name,
          price: m.price,
          quantity: idx === 0 ? 2.35 : idx + 1,
          unit: m.unit,
        })),
      },
    ];

    const aggregated = aggregateSoldMenuItems(orders, menu);
    assert.equal(aggregated.length, 12);
    const kgRow = aggregated.find((r) => r.menuItemId === '1');
    assert.equal(kgRow?.unit, 'kg');
    assert.equal(kgRow?.quantity, 2.35);
    assert.equal(kgRow?.revenue, 235_000);
  });
});

describe('payment gateway breakdown percentages', () => {
  it('computes percentages summing closely to 100 and excludes zero methods', () => {
    const shares = computePaymentGatewayShares(
      { pos: 500_000, cash: 250_000, online: 250_000, cardToCard: 0 },
      true,
    );
    assert.deepEqual(
      shares.map((s) => ({ key: s.key, percent: s.percent })),
      [
        { key: 'pos', percent: 50 },
        { key: 'cash', percent: 25 },
        { key: 'online', percent: 25 },
      ],
    );
  });

  it('includes card_to_card when enabled and positive', () => {
    const shares = computePaymentGatewayShares(
      { pos: 600_000, cash: 0, online: 200_000, cardToCard: 200_000 },
      true,
    );
    const c2c = shares.find((s) => s.key === 'card_to_card');
    assert.equal(c2c?.percent, 20);
  });
});

describe('count-based sales unit parsing', () => {
  it('accepts direct integer counts in English/Persian and rejects fractional counts', () => {
    assert.deepEqual(parseSalesQtyInput('12', 'portion'), { ok: true, qty: 12 });
    assert.deepEqual(parseSalesQtyInput('۸', 'portion'), { ok: true, qty: 8 });
    assert.equal(parseSalesQtyInput('1.5', 'portion').ok, false);
  });
});
