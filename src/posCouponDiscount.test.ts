import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolvePosCouponDiscount } from './utils';

describe('resolvePosCouponDiscount', () => {
  it('uses the full coupon amount when it fits in the subtotal', () => {
    assert.equal(
      resolvePosCouponDiscount({ subtotal: 200000, manualDiscount: 0, couponDiscount: 30000, active: true }),
      30000,
    );
  });

  it('does not subtract more than the subtotal left after the manual discount', () => {
    assert.equal(
      resolvePosCouponDiscount({ subtotal: 200000, manualDiscount: 180000, couponDiscount: 30000, active: true }),
      20000,
    );
  });

  it('returns zero for invalid, inactive or negative coupon values', () => {
    assert.equal(
      resolvePosCouponDiscount({ subtotal: 200000, manualDiscount: 0, couponDiscount: 30000, active: false }),
      0,
    );
    assert.equal(
      resolvePosCouponDiscount({ subtotal: 200000, manualDiscount: 0, couponDiscount: -5000, active: true }),
      0,
    );
    assert.equal(
      resolvePosCouponDiscount({ subtotal: 0, manualDiscount: 0, couponDiscount: 30000, active: true }),
      0,
    );
  });
});
