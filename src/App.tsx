/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { MenuItem, Customer, Order, StoreSettings, User } from './types';
import { 
  INITIAL_MENU_ITEMS, 
  INITIAL_CUSTOMERS, 
  INITIAL_ORDERS, 
  INITIAL_SETTINGS 
} from './data/initialData';
import { PublicView } from './components/PublicView';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';

import logo from './assets/images/otragh.jpg';

export default function App() {
  // --- AUTOMATIC DATABASE VERSION SYNC (Forcing update to new Sari initial data) ---
  if (typeof window !== 'undefined') {
    const DB_VERSION = 'v5_otragh_sari_history_dates';
    const currentDbVersion = localStorage.getItem('pachini_db_version');
    if (currentDbVersion !== DB_VERSION) {
      localStorage.removeItem('pachini_menu');
      localStorage.removeItem('pachini_customers');
      localStorage.removeItem('pachini_orders');
      localStorage.removeItem('pachini_settings');
      localStorage.removeItem('pachini_current_user');
      localStorage.setItem('pachini_db_version', DB_VERSION);
    }
  }

  // --- ROBUST LOCAL STORAGE INTEGRATION ---
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => {
    const saved = localStorage.getItem('pachini_menu');
    return saved ? JSON.parse(saved) : INITIAL_MENU_ITEMS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('pachini_customers');
    const parsed: Customer[] = saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
    
    // Auto-migrate to make sure every customer has a membershipCode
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

    return withCodes.map(c => {
      if (!c.membershipCode) {
        const codeStr = String(nextCode++);
        return { ...c, membershipCode: codeStr };
      }
      return c;
    });
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('pachini_orders');
    return saved ? JSON.parse(saved) : INITIAL_ORDERS;
  });

  const [settings, setSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem('pachini_settings');
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });

  // Current logged in user state
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pachini_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Track if user is in 'public' view or 'admin' view
  const [currentView, setCurrentView] = useState<'public' | 'admin'>('public');
  
  // Auth Modal State
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Save state to localStorage whenever changed
  useEffect(() => {
    localStorage.setItem('pachini_menu', JSON.stringify(menuItems));
  }, [menuItems]);

  useEffect(() => {
    localStorage.setItem('pachini_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('pachini_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('pachini_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pachini_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('pachini_current_user');
    }
  }, [currentUser]);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      setCurrentView('admin');
    }
  };

  const handleEnterAdminClick = () => {
    if (currentUser && currentUser.role === 'admin') {
      setCurrentView('admin');
    } else {
      setShowAuthModal(true);
    }
  };

  return (
    <div className="font-sans min-h-screen text-slate-800 selection:bg-orange-500 selection:text-white">
      
      {currentView === 'public' ? (
        <PublicView 
          menuItems={menuItems} 
          setMenuItems={setMenuItems}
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
          customers={customers}
          setCustomers={setCustomers}
          orders={orders}
          setOrders={setOrders}
          settings={settings}
          setSettings={setSettings}
          onExit={() => setCurrentView('public')}
        />
      )}

      {/* Auth Modal (Sign In / Sign Up) */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        customers={customers}
        setCustomers={setCustomers}
        orders={orders}
        setOrders={setOrders}
        onSuccess={handleAuthSuccess}
      />

    </div>
  );
}
