/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { MenuItem, Customer, Order, StoreSettings, User, Category } from './types';
import { 
  INITIAL_MENU_ITEMS, 
  INITIAL_CUSTOMERS, 
  INITIAL_ORDERS, 
  INITIAL_SETTINGS,
  INITIAL_CATEGORIES
} from './data/initialData';
import { fetchStorefrontSnapshot } from './api/storefront';
import { PublicView } from './components/PublicView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { useAppRoute, navigate } from './router';

export default function App() {
  // --- AUTOMATIC DATABASE VERSION SYNC (Forcing update to new Sari initial data) ---
  if (typeof window !== 'undefined') {
    const DB_VERSION = 'v7_otragh_final';
    const currentDbVersion = localStorage.getItem('beryoon_db_version');
    if (currentDbVersion !== DB_VERSION) {
      localStorage.removeItem('beryoon_menu');
      localStorage.removeItem('pachini_customers');
      localStorage.removeItem('beryoon_customers');
      localStorage.removeItem('beryoon_orders');
      localStorage.removeItem('beryoon_settings');
      localStorage.removeItem('pachini_current_user');
      localStorage.removeItem('beryoon_current_user');
      localStorage.setItem('beryoon_db_version', DB_VERSION);
    }

    // Migrate old local storage keys to new pachini_ keys
    const oldUsers = localStorage.getItem('beryoon_users');
    if (oldUsers && !localStorage.getItem('pachini_users')) {
      localStorage.setItem('pachini_users', oldUsers);
    }
    const oldCustomers = localStorage.getItem('beryoon_customers');
    if (oldCustomers && !localStorage.getItem('pachini_customers')) {
      localStorage.setItem('pachini_customers', oldCustomers);
    }
    const oldCurrentUser = localStorage.getItem('beryoon_current_user');
    if (oldCurrentUser && !localStorage.getItem('pachini_current_user')) {
      localStorage.setItem('pachini_current_user', oldCurrentUser);
    }
  }

  // --- ROBUST LOCAL STORAGE INTEGRATION ---
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('beryoon_categories');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return INITIAL_CATEGORIES;
  });

  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => {
    const saved = localStorage.getItem('beryoon_menu');
    return saved ? JSON.parse(saved) : INITIAL_MENU_ITEMS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('pachini_customers') || localStorage.getItem('beryoon_customers');
    const parsed: Customer[] = saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
    
    // Auto-migrate to make sure every customer has a membershipCode and customerCode
    let nextCode = 1001;
    const withCodes = parsed.map(c => {
      if (c.membershipCode) {
        const codeNum = Number(c.membershipCode);
        if (!isNaN(codeNum) && codeNum >= nextCode) {
          nextCode = codeNum + 1;
        }
      }
      return c;
    });

    const migrated = withCodes.map(c => {
      if (!c.membershipCode) {
        const codeStr = String(nextCode++);
        return { ...c, membershipCode: codeStr };
      }
      return c;
    });

    // Ensure every customer also has the sequential customerCode field (just raw number, no OTR prefix)
    let maxNum = 1000;
    const finalCustomers = migrated.map(c => {
      let numericPart = parseInt(c.membershipCode || '1000', 10);
      if (isNaN(numericPart)) {
        numericPart = 1000;
      }
      if (numericPart > maxNum) {
        maxNum = numericPart;
      }
      
      // Clean up any old customerCode containing 'OTR-' prefix
      let cleanedCode = c.customerCode;
      if (cleanedCode && cleanedCode.startsWith('OTR-')) {
        cleanedCode = cleanedCode.replace('OTR-', '');
      }
      
      return {
        ...c,
        customerCode: cleanedCode || String(numericPart)
      };
    });

    // Store next sequential counter in localStorage
    const storedCounter = localStorage.getItem('beryoon_next_customer_code');
    if (!storedCounter || parseInt(storedCounter, 10) <= maxNum) {
      localStorage.setItem('beryoon_next_customer_code', String(maxNum + 1));
    }

    return finalCustomers;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('beryoon_orders');
    const parsed: Order[] = saved ? JSON.parse(saved) : INITIAL_ORDERS;
    
    // Determine the highest order number in parsed to set the next order number counter
    let maxOrderNum = 1044;
    parsed.forEach(o => {
      if (o.orderNumber && o.orderNumber.startsWith('PA-')) {
        const numPart = parseInt(o.orderNumber.replace('PA-', ''), 10);
        if (!isNaN(numPart) && numPart > maxOrderNum) {
          maxOrderNum = numPart;
        }
      }
    });
    const storedOrderNumCounter = localStorage.getItem('beryoon_next_order_number');
    if (!storedOrderNumCounter || parseInt(storedOrderNumCounter, 10) <= maxOrderNum) {
      localStorage.setItem('beryoon_next_order_number', String(maxOrderNum + 1));
    }

    // Auto-migrate old statuses ('preparing', 'sent') to 'confirmed' for new 3-stage flow compatibility
    return parsed.map(o => {
      const statusStr = o.status as string;
      if (statusStr === 'preparing' || statusStr === 'sent') {
        return { ...o, status: 'confirmed' as const };
      }
      return o;
    });
  });

  const [settings, setSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem('beryoon_settings');
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });

  // Current logged in user state
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pachini_current_user') || localStorage.getItem('beryoon_current_user');
    const user: User | null = saved ? JSON.parse(saved) : null;
    if (user && user.role === 'customer') {
      const customersSaved = localStorage.getItem('pachini_customers') || localStorage.getItem('beryoon_customers');
      if (customersSaved) {
        try {
          const custs: Customer[] = JSON.parse(customersSaved);
          const match = custs.find(c => c.id === user.id || c.phone === user.phone);
          if (match) {
            return {
              ...user,
              membershipCode: match.membershipCode || user.membershipCode,
              customerCode: match.customerCode || user.customerCode
            };
          }
        } catch (e) {}
      }
    }
    return user;
  });

  // Router state sync
  const [route] = useAppRoute();

  // Track if user is in 'public' view or 'admin' view
  const [currentView, setCurrentView] = useState<'public' | 'admin'>('public');
  
  // Auth Modal State
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Phase 2: catalog/settings hydrate from API; admin mutations also go to API when connected.
  const [catalogFromApi, setCatalogFromApi] = useState(false);
  const [catalogLoadError, setCatalogLoadError] = useState<string | null>(null);

  const refreshCatalogFromApi = async () => {
    const snapshot = await fetchStorefrontSnapshot();
    setCategories(snapshot.categories);
    setMenuItems(snapshot.menuItems);
    setSettings(snapshot.settings);
    setCatalogFromApi(true);
    setCatalogLoadError(null);
  };

  // Synchronize router path with app views and modals
  useEffect(() => {
    if (route.view === 'admin') {
      if (currentUser?.role === 'admin') {
        setCurrentView('admin');
        setShowAuthModal(false);
      } else {
        setCurrentView('public');
        setShowAuthModal(true);
      }
    } else {
      setCurrentView('public');
      setShowAuthModal(route.showAuthModal);
    }
  }, [route, currentUser]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const snapshot = await fetchStorefrontSnapshot();
        if (cancelled) return;
        setCategories(snapshot.categories);
        setMenuItems(snapshot.menuItems);
        setSettings(snapshot.settings);
        setCatalogFromApi(true);
        setCatalogLoadError(null);
      } catch (error) {
        if (cancelled) return;
        setCatalogFromApi(false);
        setCatalogLoadError(error instanceof Error ? error.message : 'API unavailable');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Cache catalog locally only as offline fallback; server remains authoritative when connected.
  useEffect(() => {
    localStorage.setItem('beryoon_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('beryoon_menu', JSON.stringify(menuItems));
  }, [menuItems]);

  useEffect(() => {
    localStorage.setItem('pachini_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('beryoon_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('beryoon_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pachini_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('pachini_current_user');
    }
  }, [currentUser]);

  const handleAuthSuccess = (user: User) => {
    let userToSet = { ...user };
    if (userToSet.role === 'customer') {
      const code = userToSet.membershipCode || userToSet.customerCode;
      if (code) {
        userToSet.membershipCode = code;
        userToSet.customerCode = code;
      }
    }
    setCurrentUser(userToSet);
    setShowAuthModal(false);
    if (userToSet.role === 'admin') {
      navigate('/admin');
    } else {
      if (route.path === '/login' || route.path === '/auth') {
        navigate('/');
      }
    }
  };

  const handleEnterAdminClick = () => {
    if (currentUser && currentUser.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="font-sans min-h-screen text-slate-800 selection:bg-orange-500 selection:text-white">
      {catalogLoadError && !catalogFromApi && (
        <div className="bg-amber-50 text-amber-900 text-xs text-center py-1.5 px-3 border-b border-amber-200" role="status">
          منو از حافظهٔ محلی نمایش داده می‌شود (ارتباط با سرور برقرار نشد).
        </div>
      )}
      {catalogFromApi && currentView === 'admin' && (
        <div className="bg-emerald-50 text-emerald-900 text-xs text-center py-1.5 px-3 border-b border-emerald-200" role="status">
          کاتالوگ و تنظیمات فروشگاه از سرور مدیریت می‌شود.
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
          orders={orders}
          setOrders={setOrders}
          customers={customers}
          setCustomers={setCustomers}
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
          catalogFromApi={catalogFromApi}
          onCatalogRefresh={refreshCatalogFromApi}
        />
      )}

      {/* Auth Modal (Sign In / Sign Up) */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => {
          setShowAuthModal(false);
          if (route.path === '/login' || route.path === '/auth' || route.path.startsWith('/admin')) {
            navigate('/');
          }
        }}
        customers={customers}
        setCustomers={setCustomers}
        orders={orders}
        setOrders={setOrders}
        onSuccess={handleAuthSuccess}
        settings={settings}
      />

    </div>
  );
}
