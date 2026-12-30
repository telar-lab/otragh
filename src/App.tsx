/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MenuItem, Customer, Order, StoreSettings, User, Category, CATEGORY_COLOR_SWATCHES } from './types';
import { INITIAL_MENU_ITEMS, INITIAL_SETTINGS, INITIAL_CATEGORIES, INITIAL_CUSTOMERS, INITIAL_ORDERS } from './data/initialData';
import { DEMO_MODE_ENABLED, PAYMENT_LINKS_ENABLED } from './config/features';
import { fetchStorefrontSnapshot } from './api/storefront';
import { fetchAdminMenuItems } from './api/admin';
import { fetchMe, logout, purgeLegacyLocalStorage } from './api/session';
import { bootstrapSession } from './api/sessionBootstrap';
import { PublicView } from './components/PublicView';
import { AuthModal } from './components/AuthModal';
import { ClubLandingPage } from './components/club/ClubLandingPage';
import { ClubReviewPage } from './components/club/ClubReviewPage';
import { useAppRoute, navigate, getCurrentPath, invoiceReturnPath, isCustomerProtectedRoute, loginPathForDestination, resolveAdminAuthSuccessDestination, resolvePostLoginDestination, shouldRedirectAdminRouteToLogin } from './router';
import { installFormErrorLogging } from './utils';
import { clearAdminWorkspaceSession } from './api/adminWorkspaceSession';

const LazyPublicPaymentPage = PAYMENT_LINKS_ENABLED
  ? React.lazy(async () => {
      const mod = await import('./components/PublicPaymentPage');
      return { default: mod.PublicPaymentPage };
    })
  : null;

const ADMIN_CHUNK_RELOAD_KEY = 'otragh_admin_chunk_reloaded';
const ADMIN_CHUNK_RELOAD_COOLDOWN_MS = 10_000;

async function loadAdminDashboardWithRetry() {
  try {
    return await import('./components/AdminDashboard');
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return await import('./components/AdminDashboard');
  }
}

const AdminDashboard = React.lazy(async () => {
  try {
    const mod = await loadAdminDashboardWithRetry();
    try {
      sessionStorage.removeItem(ADMIN_CHUNK_RELOAD_KEY);
    } catch {
      // ignore storage errors
    }
    return { default: mod.AdminDashboard };
  } catch (error) {
    let recentlyReloaded = false;
    try {
      const raw = sessionStorage.getItem(ADMIN_CHUNK_RELOAD_KEY);
      const lastTs = raw === '1' ? Date.now() : Number(raw || 0);
      recentlyReloaded = Number.isFinite(lastTs) && lastTs > 0 && Date.now() - lastTs < ADMIN_CHUNK_RELOAD_COOLDOWN_MS;
      if (!recentlyReloaded) {
        sessionStorage.setItem(ADMIN_CHUNK_RELOAD_KEY, String(Date.now()));
      }
    } catch {
      // ignore storage errors
    }
    if (!recentlyReloaded && typeof window !== 'undefined') {
      window.location.reload();
      return new Promise<never>(() => {});
    }
    throw error;
  }
});

class AdminChunkErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorDetail: string | null }
> {
  declare props: { children: React.ReactNode };
  declare state: { hasError: boolean; errorDetail: string | null };

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorDetail: null };
  }

  static getDerivedStateFromError(error: Error): { hasError: boolean; errorDetail: string | null } {
    const message = error instanceof Error && error.message ? error.message.slice(0, 240) : null;
    return { hasError: true, errorDetail: message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[otragh] AdminDashboard load/render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen bg-slate-100 flex items-center justify-center p-4"
          style={{ direction: 'rtl' }}
        >
          <div className="text-center space-y-3 max-w-md">
            <p className="text-slate-700 text-sm font-bold">
              بارگذاری پنل انجام نشد. صفحه را دوباره بارگذاری کن.
            </p>
            {this.state.errorDetail && (
              <p
                className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 break-words"
                dir="ltr"
              >
                {this.state.errorDetail}
              </p>
            )}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.removeItem(ADMIN_CHUNK_RELOAD_KEY);
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                بارگذاری مجدد
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.removeItem(ADMIN_CHUNK_RELOAD_KEY);
                  } catch {
                    // ignore
                  }
                  navigate('/');
                }}
                className="border border-slate-200 bg-slate-200/70 hover:bg-slate-200 text-slate-700 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                بازگشت به سایت
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  useEffect(() => {
    purgeLegacyLocalStorage();
    if (!DEMO_MODE_ENABLED && typeof window !== 'undefined') {
      try {
        localStorage.removeItem('otragh_customers');
        localStorage.removeItem('otragh_orders');
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => installFormErrorLogging(), []);

  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem('otragh_categories', JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [adminMenuItems, setAdminMenuItems] = useState<MenuItem[]>([]);
  const [adminCatalogReady, setAdminCatalogReady] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>(() => {
    if (!DEMO_MODE_ENABLED) return [];
    try {
      const saved = localStorage.getItem('otragh_customers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_CUSTOMERS;
  });

  useEffect(() => {
    if (!DEMO_MODE_ENABLED) return;
    try {
      localStorage.setItem('otragh_customers', JSON.stringify(customers));
    } catch {
      // ignore
    }
  }, [customers]);

  const [orders, setOrders] = useState<Order[]>(() => {
    if (!DEMO_MODE_ENABLED) return [];
    try {
      const saved = localStorage.getItem('otragh_orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_ORDERS;
  });

  useEffect(() => {
    if (!DEMO_MODE_ENABLED) return;
    try {
      localStorage.setItem('otragh_orders', JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionUnavailable, setSessionUnavailable] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const previousAdminUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const nextAdminUserId = currentUser?.role === 'admin' ? currentUser.id : null;
    const previousAdminUserId = previousAdminUserIdRef.current;

    if (previousAdminUserId && previousAdminUserId !== nextAdminUserId) {
      clearAdminWorkspaceSession(previousAdminUserId);
    }

    previousAdminUserIdRef.current = nextAdminUserId;
  }, [currentUser]);

  const [route] = useAppRoute();
  const [currentView, setCurrentView] = useState<'public' | 'admin' | 'pay' | 'club' | 'review'>(() =>
    route.view === 'pay' && route.paymentLinkToken
      ? 'pay'
      : route.view === 'club' && route.clubToken
        ? 'club'
        : route.view === 'review' && route.reviewToken
          ? 'review'
          : 'public',
  );
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [apiOnline, setApiOnline] = useState(false);
  const [apiLoadError, setApiLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionReady) return;

    if (currentUser?.role !== 'admin') {
      setAdminMenuItems([]);
      setAdminCatalogReady(false);
      return;
    }

    // Do not expose a previous session's catalogue as "ready" while the
    // current Admin catalogue is still loading.
    setAdminMenuItems([]);
    setAdminCatalogReady(false);
    let cancelled = false;
    fetchAdminMenuItems()
      .then((items) => {
        if (cancelled) return;
        setAdminMenuItems(items);
        setAdminCatalogReady(true);
        // A successful Admin API resource proves the server is reachable even
        // when the independent public storefront snapshot failed.
        setApiOnline(true);
      })
      .catch((error) => {
        if (cancelled) return;
        // Preserve the last known catalog and do not mark the entire API
        // offline because one independent Admin resource failed.
        setApiLoadError(error instanceof Error ? error.message : 'دریافت فهرست کامل منوی مدیریت ناموفق بود.');
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.role, sessionReady]);

  const hasBootstrappedRef = useRef(false);
  const isDisabledPayRoute =
    !PAYMENT_LINKS_ENABLED && route.view === 'pay' && Boolean(route.paymentLinkToken);
  const isAccessDenied =
    !route.notFound && (
      (route.view === 'admin' && currentUser?.role === 'customer') ||
      (isCustomerProtectedRoute(route.path) && currentUser?.role === 'admin')
    );

  const mergeCategoryColors = useCallback((serverCats: Category[]) => {
    try {
      const saved = localStorage.getItem('otragh_categories');
      const savedList: Category[] = saved ? JSON.parse(saved) : [];
      const colorMap = new Map<string, string>();
      INITIAL_CATEGORIES.forEach(c => { if (c.backgroundColor) colorMap.set(c.id, c.backgroundColor); });
      savedList.forEach(c => { if (c.backgroundColor) colorMap.set(c.id, c.backgroundColor); });

      return serverCats.map((c, i) => {
        if (c.backgroundColor) return c;
        const color = colorMap.get(c.id) || colorMap.get(c.name) || CATEGORY_COLOR_SWATCHES[i % CATEGORY_COLOR_SWATCHES.length].hex;
        return { ...c, backgroundColor: color };
      });
    } catch {
      return serverCats;
    }
  }, []);

  const refreshCatalogFromApi = useCallback(async () => {
    const [snapshotResult, adminCatalogResult] = await Promise.all([
      fetchStorefrontSnapshot().then(
        (value) => ({ status: 'fulfilled' as const, value }),
        (reason: unknown) => ({ status: 'rejected' as const, reason }),
      ),
      currentUser?.role === 'admin'
        ? fetchAdminMenuItems().then(
            (value) => ({ status: 'fulfilled' as const, value }),
            (reason: unknown) => ({ status: 'rejected' as const, reason }),
          )
        : Promise.resolve({ status: 'skipped' as const }),
    ]);

    // Apply each successful resource independently. A failed Admin catalog
    // request must not discard a valid storefront snapshot, and vice versa.
    const errors: string[] = [];
    if (snapshotResult.status === 'fulfilled') {
      const snapshot = snapshotResult.value;
      setCategories(mergeCategoryColors(snapshot.categories));
      setMenuItems(snapshot.menuItems);
      setSettings(snapshot.settings);
    } else {
      errors.push(
        snapshotResult.reason instanceof Error
          ? snapshotResult.reason.message
          : 'دریافت اطلاعات فروشگاه از سرور ناموفق بود.',
      );
    }

    if (adminCatalogResult.status === 'fulfilled') {
      setAdminMenuItems(adminCatalogResult.value);
      setAdminCatalogReady(true);
    } else if (adminCatalogResult.status === 'rejected') {
      errors.push(
        adminCatalogResult.reason instanceof Error
          ? adminCatalogResult.reason.message
          : 'دریافت کاتالوگ مدیریت از سرور ناموفق بود.',
      );
    }

    setApiOnline(
      snapshotResult.status === 'fulfilled' || adminCatalogResult.status === 'fulfilled',
    );
    setApiLoadError(errors.length > 0 ? errors.join('؛ ') : null);
  }, [mergeCategoryColors, currentUser?.role]);

  useEffect(() => {
    if (route.view === 'club' && route.clubToken) {
      setCurrentView('club');
      setShowAuthModal(false);
      return;
    }
    if (route.view === 'review' && route.reviewToken) {
      setCurrentView('review');
      setShowAuthModal(false);
      return;
    }
    if (route.view === 'pay' && route.paymentLinkToken) {
      setCurrentView('pay');
      setShowAuthModal(false);
      return;
    }
    if (route.view === 'admin') {
      if (currentUser?.role === 'admin') {
        setCurrentView('admin');
        setShowAuthModal(false);
      } else if (sessionReady && currentUser?.role === 'customer') {
        setCurrentView('public');
        setShowAuthModal(false);
      } else if (
        shouldRedirectAdminRouteToLogin({
          routeView: route.view,
          currentUserRole: currentUser?.role ?? null,
          sessionReady,
          sessionUnavailable,
          isLoggingOut,
        })
      ) {
        const requestedPath = getCurrentPath();
        const destination = requestedPath.includes('?') ? requestedPath : requestedPath + window.location.search;
        setCurrentView('public');
        navigate(loginPathForDestination(destination), { replace: true });
        setShowAuthModal(true);
      }
    } else {
      setCurrentView('public');
      const waitingOnCustomerLogin =
        !route.notFound &&
        sessionReady &&
        !currentUser &&
        isCustomerProtectedRoute(route.path);
      if (waitingOnCustomerLogin) {
        const requestedPath = getCurrentPath();
        const destination = requestedPath.includes('?') ? requestedPath : requestedPath + window.location.search;
        navigate(loginPathForDestination(destination), { replace: true });
        setShowAuthModal(true);
        return;
      }
      if (!route.notFound && sessionReady && isCustomerProtectedRoute(route.path) && currentUser?.role !== 'customer') {
        setShowAuthModal(false);
        return;
      }
      setShowAuthModal(route.showAuthModal || Boolean(route.invoiceNumber && !currentUser));
    }
  }, [route, currentUser, sessionReady, sessionUnavailable, isLoggingOut]);

  useEffect(() => {
    if (typeof document === 'undefined' || currentView !== 'pay') return;

    const managedMeta = [
      { name: 'robots', content: 'noindex,nofollow' },
      { name: 'referrer', content: 'no-referrer' },
    ];

    const restores = managedMeta.map(({ name, content }) => {
      const existing = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (existing) {
        const previousContent = existing.getAttribute('content');
        existing.setAttribute('content', content);
        return () => {
          if (previousContent === null) {
            existing.removeAttribute('content');
          } else {
            existing.setAttribute('content', previousContent);
          }
        };
      }
      const meta = document.createElement('meta');
      meta.setAttribute('name', name);
      meta.setAttribute('content', content);
      document.head.appendChild(meta);
      return () => {
        meta.remove();
      };
    });

    const previousTitle = document.title;
    document.title = PAYMENT_LINKS_ENABLED
      ? 'پرداخت آنلاین فاکتور — بریونی اتراق ساری'
      : 'این لینک در دسترس نیست — بریونی اتراق ساری';

    return () => {
      document.title = previousTitle;
      for (const restore of restores) {
        restore();
      }
    };
  }, [currentView]);

  useEffect(() => {
    if (isDisabledPayRoute || hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;
    let cancelled = false;

    (async () => {
      const [snapshotResult, sessionResult] = await Promise.all([
        fetchStorefrontSnapshot().then(
          (value) => ({ status: 'fulfilled' as const, value }),
          (reason: unknown) => ({ status: 'rejected' as const, reason }),
        ),
        bootstrapSession(fetchMe),
      ]);
      if (cancelled) return;

      if (snapshotResult.status === 'fulfilled') {
        const snapshot = snapshotResult.value;
        setCategories(mergeCategoryColors(snapshot.categories));
        setMenuItems(snapshot.menuItems);
        setSettings(snapshot.settings);
        setApiOnline(true);
        setApiLoadError(null);
      } else {
        // A confirmed authenticated session is enough to allow independent
        // Admin data requests to proceed. Storefront failure must not disable
        // the entire Admin API surface.
        setApiOnline(sessionResult.status === 'authenticated');
        setApiLoadError(
          snapshotResult.reason instanceof Error
            ? snapshotResult.reason.message
            : 'دریافت اطلاعات فروشگاه از سرور ناموفق بود.',
        );
        if (DEMO_MODE_ENABLED) {
          setCategories(INITIAL_CATEGORIES);
          setMenuItems(INITIAL_MENU_ITEMS);
        } else {
          setCategories([]);
          setMenuItems([]);
        }
      }

      if (sessionResult.status === 'authenticated') {
        setCurrentUser(sessionResult.user);
        setSessionUnavailable(false);
      } else if (sessionResult.status === 'unauthenticated') {
        setCurrentUser(null);
        setSessionUnavailable(false);
      } else {
        // Keep the requested admin route intact. A temporary /me failure is
        // not evidence that the user is logged out.
        setSessionUnavailable(true);
        setApiLoadError(
          sessionResult.error instanceof Error
            ? sessionResult.error.message
            : 'بررسی نشست مدیریت موقتاً ممکن نیست.',
        );
      }
      setSessionReady(true);
    })();

    return () => {
      cancelled = true;
      if (!sessionReady) {
        hasBootstrappedRef.current = false;
      }
    };
  }, [isDisabledPayRoute, mergeCategoryColors]);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    // The login flow has already confirmed the server session; a failed
    // storefront snapshot must not keep the Admin API in an offline state.
    setApiOnline(true);
    setShowAuthModal(false);
    const roleSafeDestination = user.role === 'admin'
      ? resolveAdminAuthSuccessDestination(getCurrentPath(), route.returnTo)
      : resolvePostLoginDestination(route.returnTo, user.role);
    const invoicePath = invoiceReturnPath(route.invoiceNumber);

    let pendingClubToken: string | null = null;
    try {
      pendingClubToken = sessionStorage.getItem('club_pending_token');
      if (pendingClubToken) sessionStorage.removeItem('club_pending_token');
    } catch {
      pendingClubToken = null;
    }

    if (roleSafeDestination) {
      navigate(roleSafeDestination, { replace: true });
    } else if (user.role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (invoicePath) {
      navigate(invoicePath, { replace: true });
    } else if (pendingClubToken) {
      navigate(`/c/${encodeURIComponent(pendingClubToken)}`);
    } else if (route.path === '/login' || route.path === '/auth') {
      navigate('/', { replace: true });
    }
  };

  const handleLogout = async () => {
    // Start the request barrier synchronously, then unmount the Admin UI so
    // its polling/effects cannot enqueue more protected requests during logout.
    setIsLoggingOut(true);
    const logoutRequest = logout();
    setCurrentUser(null);
    setCurrentView('public');
    setShowAuthModal(false);
    setCustomers([]);
    setOrders([]);

    try {
      await logoutRequest;
    } catch {
      // Session may already be gone.
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleEnterAdminClick = () => {
    if (currentUser && currentUser.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/login');
    }
  };

  if (sessionReady && sessionUnavailable && route.view === 'admin' && !isDisabledPayRoute) {
    return (
      <div className="font-sans min-h-screen flex items-center justify-center bg-slate-50 p-6" style={{ direction: 'rtl' }}>
        <div className="max-w-md w-full rounded-2xl border border-amber-200 bg-white p-6 text-center space-y-4 shadow-sm">
          <h1 className="text-base font-black text-slate-900">بررسی نشست مدیریت موقتاً ناموفق بود</h1>
          <p className="text-sm leading-7 text-slate-600">
            ارتباط با سرویس نشست برقرار نشد یا سرور پاسخ قابل تأییدی نداد. نشست شما نامعتبر فرض نشده و از حساب خارج نشده‌اید.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white"
          >
            تلاش مجدد برای اتصال
          </button>
        </div>
      </div>
    );
  }

  if (!sessionReady && !isDisabledPayRoute) {
    return (
      <div className="font-sans min-h-screen flex items-center justify-center text-slate-500 text-sm">
        در حال بارگذاری…
      </div>
    );
  }

  return (
    <div className="font-sans min-h-screen text-slate-800 selection:bg-orange-500 selection:text-white">
      {apiLoadError && currentView !== 'admin' && !isDisabledPayRoute && (
        <div className="bg-amber-50 text-amber-900 text-xs text-center py-1.5 px-3 border-b border-amber-200" role="status">
          ارتباط با سرور برقرار نشد. منو ممکن است ناقص باشد.
        </div>
      )}
      {apiOnline && currentView === 'admin' && (
        <div className="bg-emerald-50 text-emerald-900 text-xs text-center py-1.5 px-3 border-b border-emerald-200" role="status">
          داده‌ها از سرور خوانده و ذخیره می‌شوند.
        </div>
      )}

      {isAccessDenied ? (
        <div className="min-h-[70vh] flex items-center justify-center p-6" style={{ direction: 'rtl' }}>
          <div className="max-w-md w-full text-center space-y-4">
            <p className="text-5xl font-black text-amber-300">403</p>
            <h1 className="text-lg font-black text-slate-900">اجازه دسترسی به این صفحه را ندارید</h1>
            <p className="text-sm text-slate-500">این بخش برای نقش کاربری دیگری در نظر گرفته شده است.</p>
            <button type="button" onClick={() => navigate('/')} className="px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer">
              بازگشت به صفحه اصلی
            </button>
          </div>
        </div>
      ) : route.notFound ? (
        <div className="min-h-[70vh] flex items-center justify-center p-6" style={{ direction: 'rtl' }}>
          <div className="max-w-md w-full text-center space-y-4">
            <p className="text-5xl font-black text-slate-300">404</p>
            <h1 className="text-lg font-black text-slate-900">صفحه موردنظر پیدا نشد</h1>
            <p className="text-sm text-slate-500">نشانی واردشده معتبر نیست یا این صفحه وجود ندارد.</p>
            <button type="button" onClick={() => navigate('/')} className="px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer">
              بازگشت به صفحه اصلی
            </button>
          </div>
        </div>
      ) : currentView === 'pay' && route.paymentLinkToken ? (
        PAYMENT_LINKS_ENABLED && LazyPublicPaymentPage ? (
          <React.Suspense
            fallback={
              <div className="font-sans min-h-screen flex items-center justify-center text-slate-500 text-sm" style={{ direction: 'rtl' }}>
                در حال بارگذاری…
              </div>
            }
          >
            <LazyPublicPaymentPage
              token={route.paymentLinkToken}
              settings={settings}
              callbackParams={route.paymentCallback}
              onNavigateHome={() => navigate('/')}
            />
          </React.Suspense>
        ) : (
          <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" style={{ direction: 'rtl' }}>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 max-w-md w-full text-center space-y-4">
              <p className="text-base font-black text-slate-900">این لینک در دسترس نیست</p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                بازگشت به صفحه اصلی
              </button>
            </div>
          </div>
        )
      ) : currentView === 'club' && route.clubToken ? (
        <ClubLandingPage
          token={route.clubToken}
          currentUser={currentUser}
          onLogin={() => {
            try {
              sessionStorage.setItem('club_pending_token', route.clubToken ?? '');
            } catch {
              // ignore storage errors
            }
            navigate('/login');
            setShowAuthModal(true);
          }}
          onGoMenu={() => navigate('/')}
        />
      ) : currentView === 'review' && route.reviewToken ? (
        <ClubReviewPage token={route.reviewToken} onGoMenu={() => navigate('/')} />
      ) : currentView === 'public' ? (
        <PublicView
          menuItems={menuItems}
          setMenuItems={setMenuItems}
          categories={categories}
          setCategories={setCategories}
          settings={settings}
          onEnterAdmin={handleEnterAdminClick}
          currentUser={currentUser}
          setCurrentUser={setCurrentUser}
          onLogout={handleLogout}
          orders={orders}
          setOrders={setOrders}
          customers={customers}
          setCustomers={setCustomers}
          apiOnline={apiOnline}
        />
      ) : (
        <AdminChunkErrorBoundary>
          <React.Suspense
            fallback={
              <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-500 text-sm" style={{ direction: 'rtl' }}>
                در حال بارگذاری پنل مدیریت…
              </div>
            }
          >
            <AdminDashboard
              key={currentUser?.id ?? 'anonymous'}
              adminUserId={currentUser?.role === 'admin' ? currentUser.id : ''}
              menuItems={adminMenuItems}
              setMenuItems={setAdminMenuItems}
              categories={categories}
              setCategories={setCategories}
              customers={customers}
              setCustomers={setCustomers}
              orders={orders}
              setOrders={setOrders}
              settings={settings}
              setSettings={setSettings}
              onExit={() => navigate('/')}
              onLogout={handleLogout}
              apiOnline={apiOnline}
              catalogFromApi={apiOnline}
              catalogReady={adminCatalogReady}
              onCatalogRefresh={refreshCatalogFromApi}
            />
          </React.Suspense>
        </AdminChunkErrorBoundary>
      )}

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => {
          setShowAuthModal(false);
          if (route.path === '/login' || route.path === '/auth' || route.path.startsWith('/admin')) {
            navigate('/');
          }
        }}
        onSuccess={handleAuthSuccess}
        settings={settings}
      />
    </div>
  );
}
