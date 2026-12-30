import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solarDateToGregorianISO } from './utils';

test('Solar dates convert to Gregorian ISO dates for server-side report filters', () => {
  assert.equal(solarDateToGregorianISO('1405/10/08'), '2026-12-29');
  assert.equal(solarDateToGregorianISO('۱۴۰۵/۱۰/۰۸'), '2026-12-29');
  assert.equal(solarDateToGregorianISO('1405/13/01'), null);
  assert.equal(solarDateToGregorianISO('not-a-date'), null);
});
