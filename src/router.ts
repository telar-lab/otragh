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

export function parseRoute(path: string): AppRoute {
  // Normalize path
  let clean = path.toLowerCase().trim();
  if (!clean.startsWith('/')) {
    clean = '/' + clean;
  }
  // Remove trailing slash if not root
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }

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
    };
  }

  // Login / Auth route
  if (clean === '/login' || clean === '/auth' || clean === '/signin' || clean === '/signup') {
    return {
      path: clean,
      view: 'public',
      adminTab: 'reports',
      showAuthModal: true,
      showAccountModal: false,
      accountTab: 'orders',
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
  };
}

export function navigate(targetPath: string, options?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;

  let target = targetPath.startsWith('/') ? targetPath : '/' + targetPath;
  if (target.length > 1 && target.endsWith('/')) {
    target = target.slice(0, -1);
  }

  const current = getCurrentPath();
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
