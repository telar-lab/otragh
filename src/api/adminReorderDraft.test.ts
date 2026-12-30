import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildAdminReorderContext, reconcileReorderOptionSelection, resolveAdminReorderCustomer, validateReorderOptionSelection } from './adminReorderDraft';
import type { Customer, Order } from '../types';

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

describe('admin reorder customer resolution', () => {
  const staleCustomer: Customer = {
    id: 'customer-1',
    name: 'Stale paginated customer',
    phone: '000',
    address: 'Stale address',
    joinDate: '',
    totalOrders: 0,
    totalSpent: 0,
  };

  it('prefers the authoritative customer fetched by ID over a stale same-ID collection entry', async () => {
    const authoritativeCustomer: Customer = {
      ...staleCustomer,
      name: 'Authoritative source-order customer',
      address: 'Authoritative source-order address',
    };
    const fetchedIds: string[] = [];
    const resolved = await resolveAdminReorderCustomer(
      'customer-1',
      [staleCustomer],
      async (id) => {
        fetchedIds.push(id);
        return authoritativeCustomer;
      },
    );

    assert.deepEqual(fetchedIds, ['customer-1']);
    assert.equal(resolved, authoritativeCustomer);
    assert.equal(resolved?.name, 'Authoritative source-order customer');
    assert.equal(resolved?.address, 'Authoritative source-order address');
  });

  it('uses the in-memory collection only when no API resolver is available', async () => {
    const resolved = await resolveAdminReorderCustomer('customer-1', [staleCustomer]);
    assert.equal(resolved, staleCustomer);
  });

  it('does not silently fall back to stale customer data when authoritative lookup fails', async () => {
    await assert.rejects(
      () => resolveAdminReorderCustomer('customer-1', [staleCustomer], async () => {
        throw new Error('authoritative customer lookup failed');
      }),
      /authoritative customer lookup failed/,
    );
  });
});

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
