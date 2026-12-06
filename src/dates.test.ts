import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { extractOrderSolarDate, filterOrdersByDashboardRange, getDashboardOrdersForDisplay } from './utils';

describe('extractOrderSolarDate (Asia/Tehran boundary)', () => {
  it('converts UTC ISO timestamps around Tehran midnight accurately', () => {
    // 2026-11-06T20:15:00Z = 2026-11-06 23:45:00 Asia/Tehran (+03:30) => 1405/08/15
    assert.equal(extractOrderSolarDate('2026-11-06T20:15:00Z'), '1405/08/15');

    // 2026-11-06T20:45:00Z = 2026-11-07 00:15:00 Asia/Tehran (+03:30) => 1405/08/16
    assert.equal(extractOrderSolarDate('2026-11-06T20:45:00Z'), '1405/08/16');
  });

  it('extracts and normalizes existing Persian solar datetime strings', () => {
    assert.equal(extractOrderSolarDate('1405/08/15 23:45'), '1405/08/15');
    assert.equal(extractOrderSolarDate('۱۴۰۵/۰۸/۱۵ ۲۳:۴۵'), '1405/08/15');
  });
});


describe('dashboard date filter boundaries', () => {
  const orders = [
    { id: 'before', createdAt: '1405/08/14 23:59', status: 'pending' },
    { id: 'same-day-pending', createdAt: '1405/08/15 09:00', status: 'pending' },
    { id: 'same-day-completed', createdAt: '1405/08/15 18:00', status: 'completed' },
    { id: 'after', createdAt: '1405/08/16 00:01', status: 'confirmed' },
  ];

  it('matches only the exact selected Solar date, not the selected date through today', () => {
    const filtered = filterOrdersByDashboardRange(orders, 'single_day', {
      singleDate: '۱۴۰۵/۰۸/۱۵',
    });

    assert.deepEqual(filtered.map((order) => order.id), ['same-day-pending', 'same-day-completed']);
  });

  it('keeps active orders inside the selected range without leaking active orders from other dates', () => {
    const visible = getDashboardOrdersForDisplay(
      orders,
      'single_day',
      { singleDate: '1405/08/15' },
      (order) => order.status === 'completed',
    );

    assert.deepEqual(visible.map((order) => order.id), ['same-day-pending', 'same-day-completed']);
  });

  it('uses inclusive custom-range boundaries for all dashboard order states', () => {
    const visible = getDashboardOrdersForDisplay(
      orders,
      'custom',
      { startDate: '1405/08/15', endDate: '1405/08/15' },
      (order) => order.status === 'completed',
    );

    assert.deepEqual(visible.map((order) => order.id), ['same-day-pending', 'same-day-completed']);
  });
});
