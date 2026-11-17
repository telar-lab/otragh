import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { extractOrderSolarDate } from './utils';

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
