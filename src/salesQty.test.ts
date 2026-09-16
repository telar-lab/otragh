import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatKgInputValue, parseSalesQtyInput } from './types';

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
});
