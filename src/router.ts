/**
 * SPA Lightweight Client Router for Otragh
 * Synchronizes browser URL path/hash with App view states.
 */

import { useState, useEffect } from 'react';

export interface AppRoute {
  path: string;
  view: 'public' | 'admin';
  adminTab: 'reports' | 'pos' | 'customers' | 'history' | 'menu' | 'sms' | 'logs' | 'settings';
  showAuthModal: boolean;
  showAccountModal: boolean;
  accountTab: 'orders' | 'loyalty' | 'addresses' | 'profile';
  invoiceNumber: string | null;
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
  // Normalize path
  let clean = split.pathname.toLowerCase().trim();
  if (!clean.startsWith('/')) {
    clean = '/' + clean;
  }
  // Remove trailing slash if not root
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  const invoiceNumber = parseInvoiceNumber(split.search);

  // Admin routes
  if (clean.startsWith('/admin')) {
    const parts = clean.split('/');
    const tabArg = parts[2] || 'reports';
    const validTabs = ['reports', 'pos', 'customers', 'history', 'menu', 'sms', 'logs', 'settings'];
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
    };
  }

  if (clean === '/orders' || clean === '/my-orders') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: false,
      showAccountModal: true,
      accountTab: 'orders',
      invoiceNumber,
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
