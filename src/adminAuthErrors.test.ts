import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifyAdminApiFailure } from './adminAuthErrors';

describe('Admin API authentication error classification', () => {
  it('treats 401 as an unauthenticated session that requires logout', () => {
    assert.deepEqual(classifyAdminApiFailure(401), {
      kind: 'unauthenticated',
      message: 'نشست مدیریت معتبر نیست. دوباره وارد شوید.',
    });
  });

  it('treats 403 as forbidden without classifying the session as expired', () => {
    assert.deepEqual(classifyAdminApiFailure(403), {
      kind: 'forbidden',
      message: 'دسترسی به این بخش برای حساب مدیریت مجاز نیست.',
    });
  });

  it('keeps CSRF, rate-limit, server and network failures out of the logout path', () => {
    for (const status of [419, 429, 500, 502, 503, null]) {
      assert.deepEqual(classifyAdminApiFailure(status), {
        kind: 'retry',
        message: null,
      }, `status: ${status}`);
    }
  });
});
