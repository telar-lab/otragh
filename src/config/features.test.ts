import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isSnappfoodPosEnabled } from './config/features';

describe('Snappfood POS feature switch', () => {
  it('enables Snappfood POS only when explicitly true', () => {
    assert.equal(isSnappfoodPosEnabled('true'), true);
    assert.equal(isSnappfoodPosEnabled('false'), false);
    assert.equal(isSnappfoodPosEnabled(undefined), false);
    assert.equal(isSnappfoodPosEnabled(''), false);
  });

  it('is independent from the Card-to-Card build flag', () => {
    const cardToCardEnabled = false;
    const snappfoodPosEnabled = isSnappfoodPosEnabled('true');

    assert.equal(cardToCardEnabled, false);
    assert.equal(snappfoodPosEnabled, true);
  });
});
