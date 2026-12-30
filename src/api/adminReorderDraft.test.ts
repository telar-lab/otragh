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
  preOrderTargetDate: undefined,
  preOrderTargetSlot: undefined,
  notes: undefined,
} as Pick<Order, 'customerId' | 'paymentMethod' | 'isSnappfood' | 'couponCode' | 'deliveryType' | 'deliveryFee' | 'packagingType' | 'preOrderTargetDate' | 'preOrderTargetSlot' | 'notes'>;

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
      unsupportedContextFields: [],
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


describe('unsupported reorder metadata', () => {
  it('fails closed when the source order has a schedule the POS cannot restore', () => {
    const context = buildAdminReorderContext({ ...base, preOrderTargetDate: '2026-12-31', preOrderTargetSlot: 'slot-2' });
    assert.deepEqual(context.unsupportedContextFields, ['schedule']);
  });

  it('fails closed when the source order has notes the POS cannot restore', () => {
    const context = buildAdminReorderContext({ ...base, notes: 'تحویل با تماس قبلی' });
    assert.deepEqual(context.unsupportedContextFields, ['notes']);
  });
});
