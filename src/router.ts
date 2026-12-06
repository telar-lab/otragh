/**
 * SPA Lightweight Client Router for Otragh
 * Synchronizes browser URL path/hash with App view states.
 */

import { useState, useEffect } from 'react';

export interface PaymentCallbackParams {
  trackId: string | null;
  status: string | null;
  success: string | null;
  orderId: string | null;
}

export interface AppRoute {
  path: string;
  view: 'public' | 'admin' | 'pay' | 'club' | 'review';
  adminTab: 'reports' | 'pos' | 'customers' | 'history' | 'menu' | 'sms' | 'club' | 'logs' | 'settings';
  showAuthModal: boolean;
  showAccountModal: boolean;
  accountTab: 'orders' | 'loyalty' | 'addresses' | 'profile';
  invoiceNumber: string | null;
  paymentLinkToken: string | null;
  paymentCallback: PaymentCallbackParams | null;
  clubToken?: string | null;
  reviewToken?: string | null;
}

export function getCurrentPath(): string {
  if (typeof window === 'undefined') return '/';

  // Check hash route e.g. #/admin/pos
  if (window.location.hash) {
    const hashPath = window.location.hash.replace(/^#/, '');
    if (hashPath) {
      return hashPath.startsWith('/') ? hashPath : '/' + hashPath;
    }
  }

  const pathname = window.location.pathname || '/';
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

  const clean = rawPath.toLowerCase();
  const invoiceNumber = parseInvoiceNumber(split.search);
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
      };
    }
  }

  // Admin routes
  if (clean.startsWith('/admin')) {
    const parts = clean.split('/');
    const tabArg = parts[2] || 'reports';
    const validTabs = ['reports', 'pos', 'customers', 'history', 'menu', 'sms', 'club', 'logs', 'settings'];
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
    };
  }

  // Default '/'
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
  };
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

  useEffect(() => {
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
