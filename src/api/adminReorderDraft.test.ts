import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildAdminReorderContext } from './adminReorderDraft';
import type { Order } from '../types';

const base = {
  customerId: 'customer-1',
  paymentMethod: 'cash',
  isSnappfood: false,
  couponCode: null,
  deliveryType: 'pickup',
  deliveryFee: 0,
  packagingType: 'none',
} as Pick<Order, 'customerId' | 'paymentMethod' | 'isSnappfood' | 'couponCode' | 'deliveryType' | 'deliveryFee' | 'packagingType'>;

describe('admin reorder context', () => {
  it('preserves delivery, coupon, source, payment intent and packaging without carrying paid status', () => {
    const order = {
      ...base,
      paymentMethod: 'online',
      isSnappfood: true,
      couponCode: 'SAVE15',
      deliveryType: 'delivery',
      fulfillmentRestorable: true,
      deliveryFee: 45000,
      packagingType: 'special',
    } as typeof base;
    assert.deepEqual(buildAdminReorderContext(order), {
      customerId: 'customer-1',
      paymentMethod: 'online',
      isSnappfood: true,
      couponCode: 'SAVE15',
      deliveryType: 'delivery',
      fulfillmentRestorable: true,
      deliveryFee: 45000,
      packagingType: 'special',
    });
  });

  it('fails closed for unsupported fulfillment channels instead of silently converting them to pickup', () => {
    const dineIn = buildAdminReorderContext({ ...base, deliveryType: 'dine_in', deliveryFee: 50000 });
    const takeaway = buildAdminReorderContext({ ...base, deliveryType: 'takeaway', deliveryFee: 50000 });
    assert.equal(dineIn.deliveryType, 'unknown');
    assert.equal(dineIn.fulfillmentRestorable, false);
    assert.equal(takeaway.deliveryType, 'unknown');
    assert.equal(takeaway.fulfillmentRestorable, false);
    assert.equal(takeaway.deliveryFee, 0);
  });

  it('blocks reorder when packaging snapshot is missing', () => {
    const missingPackaging = buildAdminReorderContext({ ...base, packagingType: undefined });
    assert.equal(missingPackaging.fulfillmentRestorable, false);
    assert.equal(missingPackaging.packagingType, 'unknown');
  });

  it('does not carry invalid or negative delivery fees', () => {
    assert.equal(buildAdminReorderContext({ ...base, deliveryType: 'delivery', deliveryFee: -1 }).deliveryFee, 0);
    assert.equal(buildAdminReorderContext({ ...base, deliveryType: 'delivery', deliveryFee: Number.NaN }).deliveryFee, 0);
  });
});
