/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
  ADMIN_LOGIN_USERNAME,
  isAdminLoginTrigger,
  normalizeLoginIdentifierInput,
  preferLiveFieldValue,
  resolveAdminLoginUsername,
  resolveLoginSubmission,
} from './auth/adminLoginInput';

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

  it('keeps letters typable in the sign-in identifier field and only converts digits', () => {
    // Regression: the field used a numeric keyboard/input, so "admin" or "ادمین" could not be typed.
    assert.equal(normalizeLoginIdentifierInput('admin'), 'admin');
    assert.equal(normalizeLoginIdentifierInput('Admin'), 'Admin');
    assert.equal(normalizeLoginIdentifierInput('ادمین'), 'ادمین');
    assert.equal(normalizeLoginIdentifierInput('۰۹۱۱۷۴۰۰۲۸۱'), '09117400281');
    assert.equal(normalizeLoginIdentifierInput('admin ۱۲۳'), 'admin 123');
    assert.equal(normalizeLoginIdentifierInput(''), '');
  });

  it('falls back to the admin username when the input is empty', () => {
    assert.equal(resolveAdminLoginUsername(''), ADMIN_LOGIN_USERNAME);
    assert.equal(resolveAdminLoginUsername('   '), ADMIN_LOGIN_USERNAME);
  });
});

describe('Login submission with browser auto-fill (Firefox main profile)', () => {
  it('uses the visible field value when React state never received the fill', () => {
    // Firefox fills saved logins in the main profile without firing input events
    // (private windows are never auto-filled), so state is still empty.
    const submission = resolveLoginSubmission({
      stateIdentifier: '',
      statePassword: '',
      stateAdminMode: false,
      domIdentifier: '09117400281',
      domPassword: '',
    });

    assert.equal(submission.identifier, '09117400281');
    assert.equal(submission.isAdmin, true);
    assert.equal(resolveAdminLoginUsername(submission.identifier), ADMIN_LOGIN_USERNAME);
  });

  it('submits the auto-filled password instead of an empty state value', () => {
    const submission = resolveLoginSubmission({
      stateIdentifier: 'admin',
      statePassword: '',
      stateAdminMode: true,
      domIdentifier: 'admin',
      domPassword: '  typed-secret  ',
    });

    assert.equal(submission.password.trim(), 'typed-secret');
    assert.equal(submission.isAdmin, true);
  });

  it('keeps state values when the DOM value is unavailable (no auto-fill)', () => {
    const submission = resolveLoginSubmission({
      stateIdentifier: 'admin ',
      statePassword: 'secret',
      stateAdminMode: true,
      domIdentifier: null,
      domPassword: undefined,
    });

    assert.equal(submission.identifier, 'admin ');
    assert.equal(submission.password, 'secret');
    assert.equal(submission.isAdmin, true);
  });

  it('does not treat a customer phone in the DOM as an admin login', () => {
    const submission = resolveLoginSubmission({
      stateIdentifier: '',
      statePassword: '',
      stateAdminMode: false,
      domIdentifier: '09121234567',
      domPassword: null,
    });

    assert.equal(submission.isAdmin, false);
  });

  it('prefers the live field value only when it is not blank', () => {
    assert.equal(preferLiveFieldValue('admin', '09117400281'), '09117400281');
    assert.equal(preferLiveFieldValue('admin', ''), 'admin');
    assert.equal(preferLiveFieldValue('admin', '   '), 'admin');
    assert.equal(preferLiveFieldValue('admin', null), 'admin');
  });
});

describe('Admin login success hand-off', () => {
  const authModalSource = readFileSync(new URL('./components/AuthModal.tsx', import.meta.url), 'utf8');

  it('prevents duplicate auto/manual submissions until the successful callback resets the form', () => {
    assert.match(authModalSource, /if \(adminLoginSuccessPendingRef\.current\) return;/);
    assert.match(
      authModalSource,
      /adminLastAttemptedKeyRef\.current = currentAttemptKey;\s*adminLoginSuccessPendingRef\.current = true;/,
    );
    assert.match(
      authModalSource,
      /setTimeout\(\(\) => \{\s*onSuccess\(adminUser\);\s*resetForm\(\);\s*\}, 400\);/,
    );
    assert.match(
      authModalSource,
      /adminLastAttemptedKeyRef\.current = '';\s*adminLoginSuccessPendingRef\.current = false;/,
    );
  });
});

