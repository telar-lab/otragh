/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { MenuItem, Customer, Order, StoreSettings } from './types';
import { 
  INITIAL_MENU_ITEMS, 
  INITIAL_CUSTOMERS, 
  INITIAL_ORDERS, 
  INITIAL_SETTINGS 
} from './data/initialData';
import { PublicView } from './components/PublicView';
import { AdminDashboard } from './components/AdminDashboard';
import { ShieldAlert, Key, X, Check } from 'lucide-react';

import logo from './assets/images/otragh.jpg';

export default function App() {
  // --- AUTOMATIC DATABASE VERSION SYNC (Forcing update to new Sari initial data) ---
  if (typeof window !== 'undefined') {
    const DB_VERSION = 'v3_otragh_sari_dynamic_dates';
    const currentDbVersion = localStorage.getItem('pachini_db_version');
    if (currentDbVersion !== DB_VERSION) {
      localStorage.removeItem('pachini_menu');
      localStorage.removeItem('pachini_customers');
      localStorage.removeItem('pachini_orders');
      localStorage.removeItem('pachini_settings');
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
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('pachini_orders');
    return saved ? JSON.parse(saved) : INITIAL_ORDERS;
  });

  const [settings, setSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem('pachini_settings');
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });

  // Track if user is in 'public' view or 'admin' view
  const [currentView, setCurrentView] = useState<'public' | 'admin'>('public');
  
  // PIN security protection state
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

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

  // Handle PIN verification
  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Default secret passcode is '1234'
    if (pinInput === '1234') {
      setCurrentView('admin');
      setShowPinModal(false);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('رمز ورود نادرست است! رمز پیش‌فرض جهت تست: ۱۲۳۴');
    }
  };

  return (
    <div className="font-sans min-h-screen text-slate-800 selection:bg-orange-500 selection:text-white">
      
      {currentView === 'public' ? (
        <PublicView 
          menuItems={menuItems} 
          settings={settings} 
          onEnterAdmin={() => setShowPinModal(true)} 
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

      {/* SECURE PASSCODE DIALOG MODAL (Admin Gateway) */}
      {showPinModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-[999]" style={{ direction: 'rtl' }}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-100 flex flex-col p-6 space-y-6">
            
            {/* Header info */}
            <div className="text-center space-y-2">
              <div className="relative mx-auto w-16 h-16 mb-1">
                <img
                  src={logo}
                  alt="لوگوی اتراق"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-orange-500 shadow-md"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute -bottom-1 -left-1 p-1 bg-orange-600 text-white rounded-full border border-white">
                  <ShieldAlert className="w-3.5 h-3.5" />
                </div>
              </div>
              <h3 className="font-black text-base text-slate-900">ورود امن به پنل مدیریت</h3>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                این بخش ویژه مدیریت پاچینی است. لطفاً پین‌کد امنیتی ۴ رقمی را جهت ورود ثبت نمایید.
              </p>
            </div>

            {/* Error notifications */}
            {pinError && (
              <div className="bg-red-50 text-red-700 text-[11px] font-bold p-3 rounded-xl border border-red-150 text-center">
                {pinError}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="space-y-1 text-center">
                <label className="block text-[11px] font-bold text-slate-400">کد عبور مدیر (پیش‌فرض: ۱۲۳۴):</label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-32 bg-slate-100 focus:bg-white border-2 border-slate-200 focus:border-orange-500 rounded-2xl py-3 px-4 text-center text-lg font-bold outline-none font-mono tracking-[0.5em] transition-all mx-auto block"
                  placeholder="••••"
                  autoFocus
                />
              </div>

              <div className="flex gap-2 pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShowPinModal(false);
                    setPinInput('');
                    setPinError('');
                  }}
                  className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl font-bold text-slate-600 transition-colors cursor-pointer"
                >
                  بازگشت به سایت عمومی
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold transition-all shadow-md shadow-orange-600/10 cursor-pointer"
                >
                  تأیید و ورود به پنل
                </button>
              </div>
            </form>

            <div className="border-t border-slate-100 pt-3 text-center">
              <span className="text-[9px] text-slate-400">سیستم مدیریت متمرکز پاچینی اتراق ساری</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
