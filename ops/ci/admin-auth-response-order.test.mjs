import assert from 'node:assert/strict';
import test from 'node:test';
import { getLateAdminSuccessResponses } from './admin-auth-response-order.mjs';

test('detects an Admin success response after logout even without Set-Cookie', () => {
  const events = [
    { path: '/api/v1/admin/dashboard', method: 'GET', status: 200 },
    { path: '/api/v1/auth/logout', method: 'POST', status: 200 },
    { path: '/api/v1/admin/orders', method: 'GET', status: 200 },
  ];

  const result = getLateAdminSuccessResponses(events);

  assert.equal(result.logoutObserved, true);
  assert.deepEqual(result.lateAdminSuccessResponses, [events[2]]);
});

test('does not classify Admin responses completed before logout as late', () => {
  const events = [
    { path: '/api/v1/admin/orders', method: 'GET', status: 200 },
    { path: '/api/v1/auth/logout', method: 'POST', status: 200 },
    { path: '/api/v1/me', method: 'GET', status: 401 },
  ];

  const result = getLateAdminSuccessResponses(events);

  assert.equal(result.logoutObserved, true);
  assert.deepEqual(result.lateAdminSuccessResponses, []);
});

test('ignores non-success and non-Admin responses after logout', () => {
  const events = [
    { path: '/api/v1/auth/logout', method: 'POST', status: 200 },
    { path: '/api/v1/admin/orders', method: 'GET', status: 401 },
    { path: '/api/v1/me', method: 'GET', status: 200 },
    { path: '/api/v1/storefront', method: 'GET', status: 200 },
  ];

  const result = getLateAdminSuccessResponses(events);

  assert.equal(result.logoutObserved, true);
  assert.deepEqual(result.lateAdminSuccessResponses, []);
});

test('reports when the logout response was not observed', () => {
  const result = getLateAdminSuccessResponses([
    { path: '/api/v1/admin/orders', method: 'GET', status: 200 },
  ]);

  assert.equal(result.logoutObserved, false);
  assert.deepEqual(result.lateAdminSuccessResponses, []);
});


test('flags only pre-logout Admin requests whose responses arrive after logout', () => {
  const events = [
    { path: '/api/v1/auth/logout', method: 'POST', status: 200, startedAt: 20, receivedAt: 25 },
    { path: '/api/v1/admin/orders', method: 'GET', status: 200, startedAt: 10, receivedAt: 30 },
    { path: '/api/v1/admin/dashboard', method: 'GET', status: 200, startedAt: 26, receivedAt: 40 },
  ];

  const result = getLateAdminSuccessResponses(events);

  assert.equal(result.logoutObserved, true);
  assert.deepEqual(result.lateAdminSuccessResponses, [events[1]]);
});

test('detects late Admin Set-Cookie responses even when the response is not successful', () => {
  const responseEvents = [
    { path: '/api/v1/auth/logout', method: 'POST', status: 200, startedAt: 20, receivedAt: 25 },
  ];
  const cookieEvents = [
    { path: '/api/v1/admin/orders', status: 401, startedAt: 10, receivedAt: 30, cookies: [{ name: 'otragh-session' }] },
    { path: '/api/v1/admin/dashboard', status: 200, startedAt: 26, receivedAt: 40, cookies: [{ name: 'otragh-session' }] },
  ];

  const result = getLateAdminSuccessResponses(responseEvents, cookieEvents);

  assert.deepEqual(result.lateAdminCookieResponses, [cookieEvents[0]]);
});
