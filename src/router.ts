/**
 * SPA Lightweight Client Router for Otragh
 * Synchronizes browser URL path/hash with App view states.
 */

import { useLayoutEffect, useState } from 'react';

export interface PaymentCallbackParams {
  trackId: string | null;
  status: string | null;
  success: string | null;
  orderId: string | null;
}

export interface AppRoute {
  path: string;
  view: 'public' | 'admin' | 'pay' | 'club' | 'review';
  returnTo: string | null;
  notFound: boolean;
  adminTab: 'reports' | 'pos' | 'customers' | 'history' | 'menu' | 'sms' | 'club' | 'coupons' | 'logs' | 'settings';
  showAuthModal: boolean;
  showAccountModal: boolean;
  accountTab: 'orders' | 'loyalty' | 'addresses' | 'profile';
  invoiceNumber: string | null;
  paymentLinkToken: string | null;
  paymentCallback: PaymentCallbackParams | null;
  clubToken?: string | null;
  reviewToken?: string | null;
}


type AuthRole = 'admin' | 'customer';
const ADMIN_DESTINATION = /^\/admin(?:\/(reports|pos|customers|history|menu|sms|club|coupons|snappfood|logs|settings))?$/;
const CUSTOMER_DESTINATION = /^\/(account|profile|orders|my-orders|club|loyalty|addresses|payment\/result|payment\/callback)$/;
const SENSITIVE_RETURN_PARAM = /(token|otp|password|secret|authorization|cookie|session|credential|verification|code)/i;

export function getRequiredAuthRole(path: string): AuthRole | null {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\') || /[\u0000-\u001f\u007f]/.test(path)) {
    return null;
  }
  let pathname: string;
  try {
    pathname = new URL(path, 'https://otragh.invalid').pathname;
  } catch {
    return null;
  }
  if (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
  const normalizedPath = pathname.toLowerCase();

  // Access policy is inherited by path segment, independently from route registration.
  // The route parser still decides whether a concrete page exists (404 for unregistered paths).
  if (normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')) return 'admin';
  if (normalizedPath === '/account' || normalizedPath.startsWith('/account/')) return 'customer';

  // Legacy customer pages remain protected until they are migrated under /account.
  if (CUSTOMER_DESTINATION.test(normalizedPath)) return 'customer';
  return null;
}

export function isCustomerProtectedRoute(path: string): boolean {
  return getRequiredAuthRole(path) === 'customer';
}

function normalizeReturnDestination(destination: string | null | undefined): string | null {
  if (!destination || destination.length > 2048 || !destination.startsWith('/') ||
      destination.startsWith('//') || destination.includes('\\') || /[\u0000-\u001f\u007f]/.test(destination)) return null;
  let url: URL;
  try { url = new URL(destination, 'https://otragh.invalid'); } catch { return null; }
  if (url.origin !== 'https://otragh.invalid' || url.username || url.password || url.hash) return null;
  let pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith('/')) pathname = pathname.slice(0, -1);
  if (!getRequiredAuthRole(pathname) || parseRoute(pathname + '?').notFound) return null;
  const safeParams = new URLSearchParams();
  let count = 0;
  url.searchParams.forEach((value, key) => {
    if (count >= 20 || SENSITIVE_RETURN_PARAM.test(key) || key.length > 64 || value.length > 200 ||
        /[\u0000-\u001f\u007f]/.test(key + value) || key.toLowerCase() === 'returnto') return;
    if (key.toLowerCase() === 'invoice' && !parseInvoiceNumber('invoice=' + encodeURIComponent(value))) return;
    safeParams.append(key, value);
    count += 1;
  });
  const search = safeParams.toString();
  return pathname + (search ? '?' + search : '');
}

export function loginPathForDestination(destination: string): string {
  const safeDestination = normalizeReturnDestination(destination);
  return safeDestination ? '/login?returnTo=' + encodeURIComponent(safeDestination) : '/login';
}

export function resolvePostLoginDestination(destination: string | null | undefined, role: AuthRole): string | null {
  const safeDestination = normalizeReturnDestination(destination);
  if (!safeDestination) return null;
  const pathname = safeDestination.split('?')[0];
  return getRequiredAuthRole(pathname) === role ? safeDestination : null;
}

/**
 * A late Admin login callback must not replace a more specific Admin route
 * that the user has already opened after the session became authenticated.
 */
export function resolveAdminAuthSuccessDestination(
  currentPath: string,
  returnTo: string | null | undefined,
): string {
  const safeCurrentPath = normalizeReturnDestination(currentPath);
  const currentPathname = safeCurrentPath?.split('?')[0] ?? '';

  if (currentPathname.startsWith('/admin/')) {
    return safeCurrentPath!;
  }

  return resolvePostLoginDestination(returnTo, 'admin') ?? '/admin';
}

export function getCurrentPath(): string {
  if (typeof window === 'undefined') return '/';

  const pathname = window.location.pathname || '/';
  // Legacy hash routes only: `#/admin/pos`. Plain fragments such as
  // `#menu-section` are in-page anchors. Parsing them as paths used to land
  // users on the 404 page after navigating back to an anchor URL.
  const hashPath = window.location.hash.replace(/^#/, '');
  if (hashPath.startsWith('/') && (pathname === '/' || pathname === '/index.html')) {
    return hashPath;
  }

  return pathname;
}

export function parseInvoiceNumber(search: string): string | null {
  const query = search.startsWith('?') ? search.slice(1) : search;
  const raw = new URLSearchParams(query).get('invoice');
  if (!raw) return null;

  const normalized = raw
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .trim();

  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

export function parsePaymentCallbackParams(search: string): PaymentCallbackParams | null {
  const query = search.startsWith('?') ? search.slice(1) : search;
  if (!query) return null;
  const params = new URLSearchParams(query);
  const trackId = params.get('trackId') || params.get('track_id') || params.get('Authority');
  const status = params.get('status') || params.get('Status');
  const success = params.get('success');
  const orderId = params.get('orderId') || params.get('order_id');
  if (!trackId && !status && !success && !orderId) {
    return null;
  }
  return {
    trackId: trackId ? trackId.trim() : null,
    status: status ? status.trim() : null,
    success: success ? success.trim() : null,
    orderId: orderId ? orderId.trim() : null,
  };
}

/** Same-origin Account → Orders URL. Rejects anything parseInvoiceNumber would drop (no open redirect). */
export function invoiceReturnPath(invoiceNumber: string | null | undefined): string | null {
  const parsed = parseInvoiceNumber(`invoice=${invoiceNumber ?? ''}`);
  if (!parsed) return null;
  return `/orders?invoice=${encodeURIComponent(parsed)}`;
}

export function loginPathForInvoice(invoiceNumber: string | null | undefined): string {
  const parsed = parseInvoiceNumber(`invoice=${invoiceNumber ?? ''}`);
  if (!parsed) return '/login';
  return `/login?invoice=${encodeURIComponent(parsed)}`;
}

export function paymentLinkPath(token: string): string {
  return `/pay/${encodeURIComponent(token.trim())}`;
}

function splitPathAndSearch(path: string): { pathname: string; search: string } {
  const queryIndex = path.indexOf('?');
  if (queryIndex >= 0) {
    return { pathname: path.slice(0, queryIndex), search: path.slice(queryIndex) };
  }

  return {
    pathname: path,
    search: typeof window !== 'undefined' ? window.location.search : '',
  };
}

export function parseRoute(path: string): AppRoute {
  const split = splitPathAndSearch(path);
  let rawPath = split.pathname.trim();
  if (!rawPath.startsWith('/')) {
    rawPath = '/' + rawPath;
  }
  if (rawPath.length > 1 && rawPath.endsWith('/')) {
    rawPath = rawPath.slice(0, -1);
  }

  let clean = rawPath.toLowerCase();
  if (clean === '/index.html') {
    rawPath = '/';
    clean = '/';
  }
  const invoiceNumber = parseInvoiceNumber(split.search);
  const returnToRaw = new URLSearchParams(split.search.startsWith('?') ? split.search.slice(1) : split.search).get('returnTo');
  const returnTo = resolvePostLoginDestination(returnToRaw, 'admin') ?? resolvePostLoginDestination(returnToRaw, 'customer');
  const paymentCallback = parsePaymentCallbackParams(split.search);

  // Public unauthenticated Payment Link route: /pay/:token
  if (clean.startsWith('/pay/')) {
    const rawToken = rawPath.slice('/pay/'.length).split('/')[0] ?? '';
    let decodedToken = rawToken;
    try {
      decodedToken = decodeURIComponent(rawToken);
    } catch {
      decodedToken = rawToken;
    }
    const token = /^[A-Za-z0-9._-]{4,160}$/.test(decodedToken) ? decodedToken : null;
    if (token) {
      return {
        path: `/pay/${token}`,
        view: 'pay',
        adminTab: 'reports',
        showAuthModal: false,
        showAccountModal: false,
        accountTab: 'orders',
        invoiceNumber: null,
        paymentLinkToken: token,
        paymentCallback,
        returnTo: null,
        notFound: false,
      };
    }
  }

  // Customer club landing: /c/{qr_or_referral_token}
  if (clean.startsWith('/c/')) {
    const rawToken = rawPath.slice('/c/'.length).split('/')[0] ?? '';
    let decodedToken = rawToken;
    try {
      decodedToken = decodeURIComponent(rawToken);
    } catch {
      decodedToken = rawToken;
    }
    if (/^[A-Za-z0-9]{8,40}$/.test(decodedToken)) {
      return {
        path: `/c/${decodedToken}`,
        view: 'club',
        adminTab: 'reports',
        showAuthModal: false,
        showAccountModal: false,
        accountTab: 'orders',
        invoiceNumber: null,
        paymentLinkToken: null,
        paymentCallback: null,
        clubToken: decodedToken,
        reviewToken: null,
        returnTo: null,
        notFound: false,
      };
    }
  }

  // Review request page: /r/{token}
  if (clean.startsWith('/r/')) {
    const rawToken = rawPath.slice('/r/'.length).split('/')[0] ?? '';
    let decodedToken = rawToken;
    try {
      decodedToken = decodeURIComponent(rawToken);
    } catch {
      decodedToken = rawToken;
    }
    if (/^[A-Za-z0-9]{16,40}$/.test(decodedToken)) {
      return {
        path: `/r/${decodedToken}`,
        view: 'review',
        adminTab: 'reports',
        showAuthModal: false,
        showAccountModal: false,
        accountTab: 'orders',
        invoiceNumber: null,
        paymentLinkToken: null,
        paymentCallback: null,
        clubToken: null,
        reviewToken: decodedToken,
        returnTo: null,
        notFound: false,
      };
    }
  }

  // Admin routes (only known paths are valid).
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    if (!ADMIN_DESTINATION.test(clean)) return { path: clean, view: 'public', adminTab: 'reports', showAuthModal: false, showAccountModal: false, accountTab: 'orders', invoiceNumber: null, paymentLinkToken: null, paymentCallback: null, returnTo: null, notFound: true };
    const parts = clean.split('/');
    const rawTabArg = parts[2] || 'reports';
    const tabArg = rawTabArg === 'snappfood' || rawTabArg === 'sms' ? 'coupons' : rawTabArg;
    const validTabs = ['reports', 'pos', 'customers', 'history', 'menu', 'sms', 'club', 'coupons', 'logs', 'settings'];
    const adminTab = validTabs.includes(tabArg)
      ? (tabArg as AppRoute['adminTab'])
      : 'reports';

    return {
      path: clean,
      view: 'admin',
      adminTab,
      showAuthModal: false,
      showAccountModal: false,
      accountTab: 'orders',
      invoiceNumber: null,
      paymentLinkToken: null,
      paymentCallback: null,
      returnTo: null,
      notFound: false,
    };
  }

  // Login / Auth route. Keep a validated invoice id in the query as the post-login return dest.
  if (clean === '/login' || clean === '/auth' || clean === '/signin' || clean === '/signup') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: true,
      showAccountModal: false,
      accountTab: 'orders',
      invoiceNumber,
      paymentLinkToken: null,
      paymentCallback: null,
      returnTo,
      notFound: false,
    };
  }

  // Customer Account routes
  if (clean === '/account' || clean === '/profile') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: false,
      showAccountModal: true,
      accountTab: 'profile',
      invoiceNumber: null,
      paymentLinkToken: null,
      paymentCallback: null,
      returnTo: null,
      notFound: false,
    };
  }

  if (clean === '/orders' || clean === '/my-orders' || clean === '/payment/result' || clean === '/payment/callback') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: false,
      showAccountModal: true,
      accountTab: 'orders',
      invoiceNumber,
      paymentLinkToken: null,
      paymentCallback,
      returnTo: null,
      notFound: false,
    };
  }

  if (clean === '/club' || clean === '/loyalty') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: false,
      showAccountModal: true,
      accountTab: 'loyalty',
      invoiceNumber: null,
      paymentLinkToken: null,
      paymentCallback: null,
      returnTo: null,
      notFound: false,
    };
  }

  if (clean === '/addresses') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: false,
      showAccountModal: true,
      accountTab: 'addresses',
      invoiceNumber: null,
      paymentLinkToken: null,
      paymentCallback: null,
      returnTo: null,
      notFound: false,
    };
  }

  if (clean !== '/') return { path: clean, view: 'public', adminTab: 'reports', showAuthModal: false, showAccountModal: false, accountTab: 'orders', invoiceNumber: null, paymentLinkToken: null, paymentCallback, returnTo: null, notFound: true };

  return {
    path: '/',
    view: 'public',
    adminTab: 'reports',
    showAuthModal: false,
    showAccountModal: false,
    accountTab: 'orders',
    invoiceNumber: null,
    paymentLinkToken: null,
    paymentCallback,
    returnTo: null,
    notFound: false,
  };
}

/**
 * Decides whether an unauthenticated visitor on the /admin route must be sent
 * to the login screen. A logout in flight must never trigger it: /admin stays
 * mounted for one render after currentUser is cleared, and redirecting then
 * pushed /login, so the login screen flashed before the public site replaced it.
 */
export function shouldRedirectAdminRouteToLogin(params: {
  routeView: AppRoute['view'];
  currentUserRole: 'admin' | 'customer' | null;
  sessionReady: boolean;
  sessionUnavailable: boolean;
  isLoggingOut: boolean;
}): boolean {
  if (params.isLoggingOut) return false;
  if (!params.sessionReady || params.sessionUnavailable) return false;
  if (params.routeView !== 'admin') return false;
  return params.currentUserRole !== 'admin' && params.currentUserRole !== 'customer';
}

export function navigate(targetPath: string, options?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;

  const url = new URL(targetPath.startsWith('/') ? targetPath : '/' + targetPath, window.location.origin);
  let pathname = url.pathname || '/';
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  const target = pathname + url.search + url.hash;
  const current = getCurrentPath() + window.location.search + window.location.hash;

  if (current !== target) {
    if (options?.replace) {
      window.history.replaceState({}, '', target);
    } else {
      window.history.pushState({}, '', target);
    }
  }

  // Trigger custom event so React hooks update immediately
  window.dispatchEvent(new CustomEvent('approutechange'));
}

export function useAppRoute(): [AppRoute, typeof navigate] {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(getCurrentPath()));

  // Register before the first paint. Admin workspace controls can dispatch
  // `approutechange` immediately after the dashboard becomes visible; a passive
  // effect leaves a small window where history changes but this route state does
  // not observe the event, allowing the stale route to restore the previous tab.
  useLayoutEffect(() => {
    const handleRouteChange = () => {
      setRoute(parseRoute(getCurrentPath()));
    };

    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('approutechange', handleRouteChange);

    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('approutechange', handleRouteChange);
    };
  }, []);

  return [route, navigate];
}
