/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ADMIN_LOGIN_USERNAME, isAdminLoginTrigger, resolveAdminLoginUsername } from './auth/adminLoginInput';

describe('Admin login input (production parity)', () => {
  it('authenticates the admin phone number as the admin username, not the phone itself', () => {
    // Regression: staging sent username="09117400281", which does not exist in users.username.
    assert.equal(resolveAdminLoginUsername('09117400281'), ADMIN_LOGIN_USERNAME);
    assert.equal(resolveAdminLoginUsername('+989117400281'), ADMIN_LOGIN_USERNAME);
    assert.equal(resolveAdminLoginUsername('989117400281'), ADMIN_LOGIN_USERNAME);
  });

  it('accepts the admin phone number written with Persian or spaced digits', () => {
    assert.equal(resolveAdminLoginUsername('۰۹۱۱۷۴۰۰۲۸۱'), ADMIN_LOGIN_USERNAME);
    assert.equal(resolveAdminLoginUsername(' 0911 740 0281 '), ADMIN_LOGIN_USERNAME);
    assert.equal(isAdminLoginTrigger('۰۹۱۱۷۴۰۰۲۸۱'), true);
    assert.equal(isAdminLoginTrigger('+98 911 740 0281'), true);
  });

  it('accepts "admin" and "ادمین" triggers case-insensitively', () => {
    assert.equal(resolveAdminLoginUsername('admin'), 'admin');
    assert.equal(resolveAdminLoginUsername(' ADMIN '), 'admin');
    assert.equal(resolveAdminLoginUsername('ادمین'), 'admin');
    assert.equal(isAdminLoginTrigger('ADMIN'), true);
  });

  it('does not treat ordinary customer phone numbers as admin logins', () => {
    assert.equal(isAdminLoginTrigger('09121234567'), false);
    assert.equal(isAdminLoginTrigger(''), false);
  });

  it('falls back to the admin username when the input is empty', () => {
    assert.equal(resolveAdminLoginUsername(''), ADMIN_LOGIN_USERNAME);
    assert.equal(resolveAdminLoginUsername('   '), ADMIN_LOGIN_USERNAME);
  });
});
