/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { MenuItem, Customer, Order, StoreSettings, User, Category, CATEGORY_COLOR_SWATCHES } from './types';
import { INITIAL_MENU_ITEMS, INITIAL_SETTINGS, INITIAL_CATEGORIES, INITIAL_CUSTOMERS, INITIAL_ORDERS } from './data/initialData';
import { fetchStorefrontSnapshot } from './api/storefront';
import { fetchMe, logout, purgeLegacyLocalStorage } from './api/session';
import { PublicView } from './components/PublicView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { useAppRoute, navigate, invoiceReturnPath, loginPathForInvoice } from './router';
import { installFormErrorLogging } from './utils';

export default function App() {
  useEffect(() => {
    purgeLegacyLocalStorage();
  }, []);

  useEffect(() => installFormErrorLogging(), []);

  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const saved = localStorage.getItem('otragh_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_CATEGORIES;
  });

  useEffect(() => {
    try {
      localStorage.setItem('otragh_categories', JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [customers, setCustomers] = useState<Customer[]>(() => {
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
    try {
      localStorage.setItem('otragh_customers', JSON.stringify(customers));
    } catch {
      // ignore
    }
  }, [customers]);

  const [orders, setOrders] = useState<Order[]>(() => {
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
    try {
      localStorage.setItem('otragh_orders', JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  const [route] = useAppRoute();
  const [currentView, setCurrentView] = useState<'public' | 'admin'>('public');
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [apiOnline, setApiOnline] = useState(false);
  const [apiLoadError, setApiLoadError] = useState<string | null>(null);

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
    const snapshot = await fetchStorefrontSnapshot();
    setCategories(mergeCategoryColors(snapshot.categories));
    setMenuItems(snapshot.menuItems);
    setSettings(snapshot.settings);
    setApiOnline(true);
    setApiLoadError(null);
  }, [mergeCategoryColors]);

  useEffect(() => {
    if (route.view === 'admin') {
      if (currentUser?.role === 'admin') {
        setCurrentView('admin');
        setShowAuthModal(false);
      } else if (sessionReady) {
        setCurrentView('public');
        setShowAuthModal(true);
      }
    } else {
      setCurrentView('public');
      const waitingOnInvoiceLogin =
        sessionReady &&
        !currentUser &&
        Boolean(invoiceReturnPath(route.invoiceNumber)) &&
        (route.path === '/orders' || route.path === '/my-orders');
      if (waitingOnInvoiceLogin) {
        navigate(loginPathForInvoice(route.invoiceNumber), { replace: true });
        setShowAuthModal(true);
        return;
      }
      setShowAuthModal(route.showAuthModal || Boolean(route.invoiceNumber && !currentUser));
    }
  }, [route, currentUser, sessionReady]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [snapshot, me] = await Promise.all([
          fetchStorefrontSnapshot(),
          fetchMe().catch(() => null),
        ]);
        if (cancelled) return;
        setCategories(mergeCategoryColors(snapshot.categories));
        setMenuItems(snapshot.menuItems);
        setSettings(snapshot.settings);
        setCurrentUser(me);
        setApiOnline(true);
        setApiLoadError(null);
      } catch (error) {
        if (cancelled) return;
        setApiOnline(false);
        setApiLoadError(error instanceof Error ? error.message : 'API unavailable');
        try {
          const me = await fetchMe();
          if (!cancelled) setCurrentUser(me);
        } catch {
          if (!cancelled) setCurrentUser(null);
        }
      } finally {
        if (!cancelled) setSessionReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setShowAuthModal(false);
    const invoicePath = invoiceReturnPath(route.invoiceNumber);
    if (user.role === 'admin') {
      navigate('/admin');
    } else if (invoicePath) {
      navigate(invoicePath);
    } else if (route.path === '/login' || route.path === '/auth') {
      navigate('/');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Session may already be gone.
    }
    setCurrentUser(null);
    setCustomers([]);
    setOrders([]);
  };

  const handleEnterAdminClick = () => {
    if (currentUser && currentUser.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/login');
    }
  };

  if (!sessionReady) {
    return (
      <div className="font-sans min-h-screen flex items-center justify-center text-slate-500 text-sm">
        در حال بارگذاری…
      </div>
    );
  }

  return (
    <div className="font-sans min-h-screen text-slate-800 selection:bg-orange-500 selection:text-white">
      {apiLoadError && !apiOnline && (
        <div className="bg-amber-50 text-amber-900 text-xs text-center py-1.5 px-3 border-b border-amber-200" role="status">
          ارتباط با سرور برقرار نشد. منو ممکن است ناقص باشد.
        </div>
      )}
      {apiOnline && currentView === 'admin' && (
        <div className="bg-emerald-50 text-emerald-900 text-xs text-center py-1.5 px-3 border-b border-emerald-200" role="status">
          داده‌ها از سرور خوانده و ذخیره می‌شوند.
        </div>
      )}

      {currentView === 'public' ? (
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
        <AdminDashboard
          menuItems={menuItems}
          setMenuItems={setMenuItems}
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
          onCatalogRefresh={refreshCatalogFromApi}
        />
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
