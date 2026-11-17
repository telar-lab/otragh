import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeDailyReportData } from './utils';
import type { Order } from './types';

function makeOrder(overrides: Partial<Order>): Order {
  return {
    id: '1',
    orderNumber: '101',
    customerId: 'c1',
    customerName: 'مشتری تست',
    customerPhone: '09120000000',
    customerAddress: '',
    items: [],
    subtotal: 0,
    discount: 0,
    tax: 0,
    deliveryFee: 0,
    totalAmount: 0,
    paymentMethod: 'cash',
    status: 'completed',
    createdAt: '1405/08/15 12:00',
    ...overrides,
  };
}

describe('computeDailyReportData', () => {
  it('aggregates eligible orders by payment method, tracks Snappfood subset separately, and excludes cancelled/unpaid pending orders', () => {
    const targetDate = '1405/08/15';
    const orders: Order[] = [
      // 1. Eligible cash non-snappfood: 100,000
      makeOrder({
        id: 'o1',
        orderNumber: '101',
        paymentMethod: 'cash',
        isSnappfood: false,
        totalAmount: 100_000,
        status: 'completed',
        paymentStatus: 'paid',
        createdAt: '1405/08/15 13:00',
      }),
      // 2. Eligible card_to_card snappfood: 200,000
      makeOrder({
        id: 'o2',
        orderNumber: '102',
        paymentMethod: 'card_to_card',
        isSnappfood: true,
        totalAmount: 200_000,
        status: 'completed',
        paymentStatus: 'paid',
        createdAt: '1405/08/15 15:30',
      }),
      // 3. Eligible pos snappfood: 300,000
      makeOrder({
        id: 'o3',
        orderNumber: '103',
        paymentMethod: 'pos',
        isSnappfood: true,
        totalAmount: 300_000,
        status: 'completed',
        paymentStatus: 'paid',
        createdAt: '2026-11-06T20:15:00Z', // 1405/08/15 23:45 Asia/Tehran
      }),
      // 4. Cancelled order (excluded even if paid & snappfood)
      makeOrder({
        id: 'o4',
        orderNumber: '104',
        paymentMethod: 'online',
        isSnappfood: true,
        totalAmount: 450_000,
        discount: 50_000,
        status: 'cancelled',
        paymentStatus: 'paid',
        createdAt: '1405/08/15 18:00',
      }),
      // 5. Unpaid pending order (excluded)
      makeOrder({
        id: 'o5',
        orderNumber: '105',
        paymentMethod: 'cash',
        isSnappfood: false,
        totalAmount: 250_000,
        discount: 10_000,
        status: 'pending',
        paymentStatus: 'unpaid',
        createdAt: '1405/08/15 19:00',
      }),
    ];

    const report = computeDailyReportData(targetDate, orders);

    assert.equal(report.invoiceCount, 3);
    assert.equal(report.totalSales, 600_000);
    assert.equal(report.cashSales, 100_000);
    assert.equal(report.cardToCardSales, 200_000);
    assert.equal(report.posSales, 300_000);
    assert.equal(report.onlineSales, 0);

    const paymentRowsSum =
      report.cashSales + report.posSales + report.onlineSales + report.cardToCardSales;
    assert.equal(paymentRowsSum, report.totalSales);

    assert.equal(report.snappFoodCount, 2);
    assert.equal(report.snappFoodAmount, 500_000);
    assert.equal(report.totalDiscounts, 0);
  });
});
