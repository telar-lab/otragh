import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { getCurrentPath, getRequiredAuthRole, invoiceReturnPath, isCustomerProtectedRoute, loginPathForDestination, loginPathForInvoice, parseInvoiceNumber, parseRoute, resolveAdminAuthSuccessDestination, resolvePostLoginDestination, shouldRedirectAdminRouteToLogin } from './router';

describe('hash fragments never become routes', () => {
  it('ignores plain in-page anchors and keeps the pathname', () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    try {
      (globalThis as { window?: unknown }).window = {
        location: { pathname: '/admin/pos', hash: '#menu-section', search: '' },
      };
      assert.equal(getCurrentPath(), '/admin/pos');

      (globalThis as { window?: unknown }).window = {
        location: { pathname: '/orders', hash: '#order-42', search: '' },
      };
      assert.equal(getCurrentPath(), '/orders');

      (globalThis as { window?: unknown }).window = {
        location: { pathname: '/', hash: '#faq', search: '' },
      };
      assert.equal(getCurrentPath(), '/');
    } finally {
      if (originalWindow === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('still accepts legacy hash routes on the root path', () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    try {
      (globalThis as { window?: unknown }).window = {
        location: { pathname: '/', hash: '#/admin/pos', search: '' },
      };
      assert.equal(getCurrentPath(), '/admin/pos');
      assert.equal(parseRoute(getCurrentPath()).adminTab, 'pos');
    } finally {
      if (originalWindow === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('treats /index.html as the storefront root instead of 404', () => {
    const route = parseRoute('/index.html');
    assert.equal(route.notFound, false);
    assert.equal(route.path, '/');
    assert.equal(route.view, 'public');
  });
});

describe('invoice deep link', () => {
  it('accepts a numeric invoice id and rejects open-redirect shaped values', () => {
    assert.equal(parseInvoiceNumber('?invoice=110'), '110');
    assert.equal(invoiceReturnPath('110'), '/orders?invoice=110');
    assert.equal(loginPathForInvoice('110'), '/login?invoice=110');
    assert.equal(invoiceReturnPath('https://evil.example/phish'), null);
    assert.equal(invoiceReturnPath('//evil.example'), null);
    assert.equal(invoiceReturnPath('../admin'), null);
    assert.equal(loginPathForInvoice('https://evil.example'), '/login');
  });

  it('keeps a validated invoice id on the login route as the return dest', () => {
    const route = parseRoute('/login?invoice=110');
    assert.equal(route.path, '/login');
    assert.equal(route.showAuthModal, true);
    assert.equal(route.invoiceNumber, '110');
    assert.equal(route.showAccountModal, false);
  });
});


describe('protected deep-link authentication return paths', () => {
  it('sends an Admin deep link to login while preserving the requested tab and safe query', () => {
    assert.equal(
      loginPathForDestination('/admin/pos?filter=open'),
      '/login?returnTo=%2Fadmin%2Fpos%3Ffilter%3Dopen',
    );
  });

  it('sends the customer orders route to login even without an invoice query', () => {
    assert.equal(loginPathForDestination('/orders'), '/login?returnTo=%2Forders');
  });

  it('restores a valid Admin destination only for an Admin identity', () => {
    assert.equal(resolvePostLoginDestination('/admin/pos?filter=open', 'admin'), '/admin/pos?filter=open');
    assert.equal(resolvePostLoginDestination('/admin/pos', 'customer'), null);
  });

  it('preserves a more specific Admin subroute when a late login callback completes', () => {
    assert.equal(resolveAdminAuthSuccessDestination('/admin/pos', null), '/admin/pos');
    assert.equal(resolveAdminAuthSuccessDestination('/admin/pos', '/admin'), '/admin/pos');
    assert.equal(resolveAdminAuthSuccessDestination('/admin', '/admin/pos'), '/admin/pos');
    assert.equal(resolveAdminAuthSuccessDestination('/login', '/admin/pos'), '/admin/pos');
    assert.equal(resolveAdminAuthSuccessDestination('/admin', null), '/admin');
    assert.equal(resolveAdminAuthSuccessDestination('/admin/not-real', '/admin/pos'), '/admin/pos');
  });

  it('restores customer order history and preserves a validated invoice identifier', () => {
    assert.equal(
      resolvePostLoginDestination('/orders?invoice=INV-123', 'customer'),
      '/orders?invoice=INV-123',
    );
    assert.equal(resolvePostLoginDestination('/orders', 'admin'), null);
  });

  it('rejects external, protocol-relative, login-loop, and unknown destinations', () => {
    assert.equal(resolvePostLoginDestination('https://evil.example/phish', 'admin'), null);
    assert.equal(resolvePostLoginDestination('//evil.example/phish', 'admin'), null);
    assert.equal(resolvePostLoginDestination('/login?returnTo=%2Fadmin', 'admin'), null);
    assert.equal(resolvePostLoginDestination('/not-a-real-route', 'customer'), null);
    assert.equal(parseRoute('/not-a-real-route').notFound, true);
    assert.equal(parseRoute('/admin/not-a-tab').notFound, true);
    assert.equal(parseRoute('/orders').notFound, false);
  });

  it('does not preserve sensitive authentication material in return URLs', () => {
    assert.equal(
      resolvePostLoginDestination('/orders?invoice=INV-123&access_token=secret&otp=123456', 'customer'),
      '/orders?invoice=INV-123',
    );
  });

  it('parses a validated return destination from the login route', () => {
    const route = parseRoute('/login?returnTo=%2Fadmin%2Fpos');
    assert.equal(route.showAuthModal, true);
    assert.equal(route.returnTo, '/admin/pos');
  });
});


describe('complete customer protected-route coverage', () => {
  const protectedCustomerRoutes = [
    '/account',
    '/profile',
    '/orders',
    '/my-orders',
    '/club',
    '/loyalty',
    '/addresses',
    '/payment/result',
    '/payment/callback',
  ];

  it('resolves customer deep links to their intended account tab', () => {
    assert.equal(parseRoute('/account').accountTab, 'profile');
    assert.equal(parseRoute('/profile').accountTab, 'profile');
    assert.equal(parseRoute('/club').accountTab, 'loyalty');
    assert.equal(parseRoute('/loyalty').accountTab, 'loyalty');
    assert.equal(parseRoute('/addresses').accountTab, 'addresses');
    assert.equal(parseRoute('/orders').accountTab, 'orders');
  });

  it('classifies every existing customer account route as protected', () => {
    for (const path of protectedCustomerRoutes) {
      assert.equal(isCustomerProtectedRoute(path), true, path);
      assert.equal(loginPathForDestination(path), '/login?returnTo=' + encodeURIComponent(path), path);
      assert.equal(resolvePostLoginDestination(path, 'customer'), path, path);
      assert.equal(resolvePostLoginDestination(path, 'admin'), null, path);
    }
  });

  it('preserves payment callback query data without preserving authentication secrets', () => {
    assert.equal(
      resolvePostLoginDestination('/payment/callback?trackId=TX-123&status=OK&access_token=secret&otp=123456', 'customer'),
      '/payment/callback?trackId=TX-123&status=OK',
    );
  });

  it('keeps public entry points and external destinations outside the customer-authentication allowlist', () => {
    for (const path of ['/', '/login', '/auth', '/signin', '/signup', '/pay/abcd1234', '//evil.example/orders', 'https://evil.example/orders']) {
      assert.equal(isCustomerProtectedRoute(path), false, path);
      assert.equal(loginPathForDestination(path), '/login', path);
    }
    assert.equal(isCustomerProtectedRoute('/ORDERS/'), true);
  });

  it('preserves every recognized Admin tab and rejects customer role restoration', () => {
    for (const tab of ['reports', 'pos', 'customers', 'history', 'menu', 'sms', 'club', 'logs', 'settings']) {
      const destination = '/admin/' + tab;
      assert.equal(loginPathForDestination(destination), '/login?returnTo=' + encodeURIComponent(destination));
      assert.equal(resolvePostLoginDestination(destination, 'admin'), destination);
      assert.equal(resolvePostLoginDestination(destination, 'customer'), null);
    }
  });

  it('resolves the registered customer-club Admin tab instead of a not-found route', () => {
    const route = parseRoute('/admin/club');
    assert.equal(route.view, 'admin');
    assert.equal(route.adminTab, 'club');
    assert.equal(route.notFound, false);
  });

  it('resolves the discount codes Admin tab and keeps the legacy snappfood path working', () => {
    const route = parseRoute('/admin/coupons');
    assert.equal(route.view, 'admin');
    assert.equal(route.adminTab, 'coupons');
    assert.equal(route.notFound, false);

    const legacy = parseRoute('/admin/snappfood');
    assert.equal(legacy.view, 'admin');
    assert.equal(legacy.adminTab, 'coupons');
    assert.equal(legacy.notFound, false);

    const legacySms = parseRoute('/admin/sms');
    assert.equal(legacySms.view, 'admin');
    assert.equal(legacySms.adminTab, 'coupons');
    assert.equal(legacySms.notFound, false);
  });
});


describe('hierarchical route access policy', () => {
  it('inherits Admin access policy for nested paths on segment boundaries without registering unknown pages', () => {
    assert.equal(getRequiredAuthRole('/admin'), 'admin');
    assert.equal(getRequiredAuthRole('/admin/new-module'), 'admin');
    assert.equal(getRequiredAuthRole('/admin/new-module/reports'), 'admin');
    assert.equal(parseRoute('/admin/new-module').notFound, true);
    assert.equal(resolvePostLoginDestination('/admin/new-module', 'admin'), null);
    assert.equal(getRequiredAuthRole('/administer'), null);
    assert.equal(getRequiredAuthRole('/admin-tools'), null);
  });

  it('inherits customer access for nested account paths without capturing similarly named public paths', () => {
    assert.equal(getRequiredAuthRole('/account'), 'customer');
    assert.equal(getRequiredAuthRole('/account/settings'), 'customer');
    assert.equal(getRequiredAuthRole('/account/security/sessions'), 'customer');
    assert.equal(isCustomerProtectedRoute('/account/settings'), true);
    assert.equal(parseRoute('/account/settings').notFound, true);
    assert.equal(loginPathForDestination('/account/settings'), '/login');
    assert.equal(getRequiredAuthRole('/accounting'), null);
    assert.equal(getRequiredAuthRole('/accounts'), null);
  });

  it('keeps legacy customer routes protected and leaves unknown paths as 404 until registered', () => {
    for (const path of ['/profile', '/orders', '/my-orders', '/club', '/loyalty', '/addresses', '/payment/result', '/payment/callback']) {
      assert.equal(getRequiredAuthRole(path), 'customer', path);
    }
    assert.equal(parseRoute('/account/new-unregistered-page').notFound, true);
    assert.equal(parseRoute('/admin/new-unregistered-page').notFound, true);
    assert.equal(parseRoute('/account').notFound, false);
    assert.equal(parseRoute('/admin').notFound, false);
  });

  it('preserves role-safe return destinations for nested route paths', () => {
    assert.equal(getRequiredAuthRole('/account/settings'), 'customer');
    assert.equal(getRequiredAuthRole('/admin/new-module'), 'admin');
    assert.equal(resolvePostLoginDestination('/account/settings?tab=security', 'customer'), null);
    assert.equal(resolvePostLoginDestination('/admin/new-module?view=summary', 'admin'), null);
    assert.equal(loginPathForDestination('/account/settings'), '/login');
    assert.equal(resolvePostLoginDestination('/account/settings', 'admin'), null);
    assert.equal(resolvePostLoginDestination('/admin/new-module', 'customer'), null);
  });
});

describe('admin route guard during logout', () => {
  const base = {
    routeView: 'admin' as const,
    currentUserRole: null,
    sessionReady: true,
    sessionUnavailable: false,
  };

  it('redirects an unauthenticated visitor on /admin to the login screen', () => {
    assert.equal(shouldRedirectAdminRouteToLogin({ ...base, isLoggingOut: false }), true);
  });

  it('never redirects to login while an Admin logout is still in flight', () => {
    // Regression: after clearing currentUser the /admin route stayed mounted for
    // one render and the guard pushed /login, so the login screen flashed before
    // the logout finished and the public site replaced it.
    assert.equal(shouldRedirectAdminRouteToLogin({ ...base, isLoggingOut: true }), false);
  });

  it('does not redirect when the session is not ready, is unavailable, or the route is not /admin', () => {
    assert.equal(shouldRedirectAdminRouteToLogin({ ...base, sessionReady: false, isLoggingOut: false }), false);
    assert.equal(shouldRedirectAdminRouteToLogin({ ...base, sessionUnavailable: true, isLoggingOut: false }), false);
    assert.equal(
      shouldRedirectAdminRouteToLogin({ ...base, routeView: 'public', isLoggingOut: false }),
      false,
    );
    assert.equal(
      shouldRedirectAdminRouteToLogin({ ...base, currentUserRole: 'admin', isLoggingOut: false }),
      false,
    );
    assert.equal(
      shouldRedirectAdminRouteToLogin({ ...base, currentUserRole: 'customer', isLoggingOut: false }),
      false,
    );
  });
});

describe('SPA route subscription readiness', () => {
  const routerSource = readFileSync(new URL('./router.ts', import.meta.url), 'utf8');

  it('registers route listeners before the first paint so early workspace navigation is not lost', () => {
    assert.match(routerSource, /import \{ useLayoutEffect, useState \} from 'react'/);
    assert.match(routerSource, /useLayoutEffect\(\(\) => \{/);
    assert.match(routerSource, /window\.addEventListener\('approutechange', handleRouteChange\)/);
    assert.match(routerSource, /window\.removeEventListener\('approutechange', handleRouteChange\)/);
    assert.doesNotMatch(routerSource, /useEffect\(\(\) => \{\s*const handleRouteChange/s);
  });
});

