import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildAdminReorderContext, reconcileReorderOptionSelection, validateReorderOptionSelection } from './adminReorderDraft';
import type { Order } from '../types';

const base = {
  customerId: 'customer-1',
  isSnappfood: false,
  deliveryType: 'pickup',
  packagingType: 'none',
  preOrderTargetDate: undefined,
  preOrderTargetSlot: undefined,
  notes: undefined,
} as Pick<Order, 'customerId' | 'isSnappfood' | 'deliveryType' | 'packagingType' | 'preOrderTargetDate' | 'preOrderTargetSlot' | 'notes'>;

describe('admin reorder context', () => {
  it('preserves customer, source channel and supported fulfillment without carrying historical financial fields', () => {
    const order = {
      ...base,
      isSnappfood: true,
      deliveryType: 'delivery',
      packagingType: 'special',
    } as typeof base;
    const context = buildAdminReorderContext(order);
    assert.deepEqual(context, {
      customerId: 'customer-1',
      isSnappfood: true,
      deliveryType: 'delivery',
      fulfillmentRestorable: true,
      packagingType: 'special',
      unsupportedContextFields: [],
    });
    assert.equal('paymentMethod' in context, false);
    assert.equal('couponCode' in context, false);
    assert.equal('deliveryFee' in context, false);
  });

  it('fails closed for unsupported fulfillment channels instead of silently converting them to pickup', () => {
    const dineIn = buildAdminReorderContext({ ...base, deliveryType: 'dine_in' });
    const takeaway = buildAdminReorderContext({ ...base, deliveryType: 'takeaway' });
    assert.equal(dineIn.deliveryType, 'unknown');
    assert.equal(dineIn.fulfillmentRestorable, false);
    assert.equal(takeaway.deliveryType, 'unknown');
    assert.equal(takeaway.fulfillmentRestorable, false);
  });

  it('blocks reorder when packaging snapshot is missing', () => {
    const missingPackaging = buildAdminReorderContext({ ...base, packagingType: undefined });
    assert.equal(missingPackaging.fulfillmentRestorable, false);
    assert.equal(missingPackaging.packagingType, 'unknown');
  });

  it('does not copy a historical delivery fee into a new reorder context', () => {
    const context = buildAdminReorderContext({ ...base, deliveryType: 'delivery' });
    assert.equal('deliveryFee' in context, false);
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

describe('reorder option snapshot validation', () => {
  const groups = [
    {
      id: 10,
      name: 'Size',
      key: 'size',
      is_required: true,
      min_selections: 1,
      max_selections: 1,
      values: [{ id: 101, name: 'Large', price_delta: 100, is_available: true }, { id: 102, name: 'Unavailable', price_delta: 200, is_available: false }],
    },
    {
      id: 20,
      name: 'Sauce',
      key: 'sauce',
      is_required: false,
      min_selections: 0,
      max_selections: 2,
      values: [{ id: 201, name: 'Hot', price_delta: 300, is_available: true }, { id: 202, name: 'Mild', price_delta: 400, is_available: true }],
    },
  ];

  it('accepts a still-available historical selection and a valid current optional selection', () => {
    assert.deepEqual(validateReorderOptionSelection([
      { optionId: 10, valueId: 101 },
      { optionId: 20, valueId: 201 },
    ], groups), []);
  });

  it('rejects a value that was removed or disabled after the source order', () => {
    assert.deepEqual(
      validateReorderOptionSelection([{ optionId: 10, valueId: 102 }], groups),
      ['option-value-102-unavailable', 'option-group-10-below-minimum'],
    );
  });

  it('rejects missing groups and values moved to a different option group', () => {
    const errors = validateReorderOptionSelection([
      { optionId: 999, valueId: 101 },
      { optionId: 10, valueId: 201 },
    ], groups);
    assert.deepEqual(errors, ['option-group-999-missing', 'option-value-201-unavailable', 'option-group-10-below-minimum']);
  });

  it('enforces current required/minimum and maximum selection counts', () => {
    const overflowGroups = [{
      ...groups[1],
      max_selections: 1,
      values: [...groups[1].values, { id: 203, name: 'Extra', price_delta: 0, is_available: true }],
    }];
    const errors = validateReorderOptionSelection([
      { optionId: 10, valueId: 101 },
      { optionId: 20, valueId: 201 },
      { optionId: 20, valueId: 202 },
    ], [groups[0], overflowGroups[0]]);
    assert.ok(errors.includes('option-group-20-above-maximum'));
    assert.ok(validateReorderOptionSelection([], groups).includes('option-group-10-below-minimum'));
  });

  it('uses current server labels and price deltas rather than stale source snapshots', () => {
    const result = reconcileReorderOptionSelection([{ optionId: 10, valueId: 101 }], groups);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.options, [{
      optionId: 10,
      valueId: 101,
      optionKey: 'size',
      optionName: 'Size',
      valueName: 'Large',
      priceDelta: 100,
    }]);
  });
});
