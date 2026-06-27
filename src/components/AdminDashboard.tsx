/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { MenuItem, Customer, Order, SMSCampaign, StoreSettings, OrderItem } from '../types';
import { 
  Users, ShoppingBag, TrendingUp, Send, Settings, ArrowRight, Plus, Search, 
  Trash2, CreditCard, ChevronRight, Check, AlertCircle, ShoppingCart, 
  Printer, Phone, MapPin, User, FileText, Smartphone, Calendar, Award
} from 'lucide-react';
import { ThermalInvoice } from './ThermalInvoice';
import { getPersianDate, getPersianDateTime } from '../data/initialData';

import logo from '../assets/images/otragh.jpg';

interface AdminDashboardProps {
  menuItems: MenuItem[];
  setMenuItems: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  settings: StoreSettings;
  setSettings: React.Dispatch<React.SetStateAction<StoreSettings>>;
  onExit: () => void;
}

type AdminTab = 'reports' | 'pos' | 'customers' | 'menu' | 'sms' | 'settings';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  menuItems, setMenuItems,
  customers, setCustomers,
  orders, setOrders,
  settings, setSettings,
  onExit
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('reports');
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);

  // --- PERSISTENT MOCK STATE FOR SMS CAMPAIGNS ---
  const [smsCampaigns, setSmsCampaigns] = useState<SMSCampaign[]>([
    {
      id: 'sms-1',
      title: 'تخفیف آخر هفته پاچینی اتراق',
      message: 'سلام جناب {نام}، آخر هفته را با پاچینی اتراق بگذرانید! ۲۰ درصد تخفیف ویژه برای خرید بالای ۲۰۰ هزار تومان با کد: PACHINI_WEEK',
      recipientCount: 5,
      targetGroup: 'all',
      sentAt: getPersianDateTime(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)),
      status: 'sent',
    },
    {
      id: 'sms-2',
      title: 'تبریک عید نوروز',
      message: 'سال نو مبارک {نام} عزیز! پاچینی اتراق سالی سرشار از برکت و سلامتی را برای شما آرزومند است. تخفیف ویژه نوروزی در شعب ما منتظر شماست.',
      recipientCount: 3,
      targetGroup: 'loyal',
      sentAt: getPersianDateTime(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)),
      status: 'sent',
    }
  ]);

  // --- SUBTAB & SELECTION STATES ---
  // POS (New Order) state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [posCart, setPosCart] = useState<OrderItem[]>([]);
  const [posDiscount, setPosDiscount] = useState<number>(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState<'cash' | 'pos' | 'online'>('pos');
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [quickCustName, setQuickCustName] = useState('');
  const [quickCustPhone, setQuickCustPhone] = useState('');
  const [quickCustAddress, setQuickCustAddress] = useState('');

  // Customer Manager State
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');

  // Menu Manager State
  const [menuSearch, setMenuSearch] = useState('');
  const [isEditingMenuItem, setIsEditingMenuItem] = useState<MenuItem | null>(null);
  const [isAddingMenuItem, setIsAddingMenuItem] = useState(false);
  const [menuFormName, setMenuFormName] = useState('');
  const [menuFormPrice, setMenuFormPrice] = useState<number>(0);
  const [menuFormCategory, setMenuFormCategory] = useState<MenuItem['category']>('roasted');
  const [menuFormDesc, setMenuFormDesc] = useState('');
  const [menuFormAvailable, setMenuFormAvailable] = useState(true);

  // SMS Panel State
  const [smsTitle, setSmsTitle] = useState('');
  const [smsMessage, setSmsMessage] = useState('');
  const [smsTargetGroup, setSmsTargetGroup] = useState<'all' | 'loyal' | 'inactive'>('all');
  const [isSendingSMS, setIsSendingSMS] = useState(false);
  const [smsSuccessMessage, setSmsSuccessMessage] = useState('');

  // Store Settings Form State
  const [settingsName, setSettingsName] = useState(settings.name);
  const [settingsPhone, setSettingsPhone] = useState(settings.phone);
  const [settingsAddress, setSettingsAddress] = useState(settings.address);
  const [settingsHours, setSettingsHours] = useState(settings.workingHours);
  const [settingsDelivery, setSettingsDelivery] = useState(settings.deliveryFee);
  const [settingsTax, setSettingsTax] = useState(settings.taxPercent);
  const [settingsSaveSuccess, setSettingsSaveSuccess] = useState(false);

  // --- COMPUTED STATS ---
  const stats = useMemo(() => {
    const totalSales = orders
      .filter(o => o.status === 'completed')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    
    const salesCash = orders
      .filter(o => o.status === 'completed' && o.paymentMethod === 'cash')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const salesPOS = orders
      .filter(o => o.status === 'completed' && o.paymentMethod === 'pos')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const salesOnline = orders
      .filter(o => o.status === 'completed' && o.paymentMethod === 'online')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const totalOrdersCount = orders.length;
    const completedOrdersCount = orders.filter(o => o.status === 'completed').length;
    const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;
    const totalCustomersCount = customers.length;

    // Daily distribution calculation helper (last 7 days simulation)
    // In a real app we parse order timestamps; here we aggregate by days
    const categoryPopularity = menuItems.map(item => {
      const quantitySold = orders
        .filter(o => o.status === 'completed')
        .flatMap(o => o.items)
        .filter(i => i.menuItemId === item.id)
        .reduce((sum, i) => sum + i.quantity, 0);
      return { name: item.name, quantity: quantitySold, revenue: quantitySold * item.price };
    }).sort((a, b) => b.quantity - a.quantity);

    return {
      totalSales,
      salesCash,
      salesPOS,
      salesOnline,
      totalOrdersCount,
      completedOrdersCount,
      pendingOrdersCount,
      totalCustomersCount,
      topItems: categoryPopularity.slice(0, 4)
    };
  }, [orders, customers, menuItems]);


  // --- HANDLERS & OPERATIONS ---

  // 1. ADD / EDIT CUSTOMERS
  const handleCreateCustomer = (name: string, phone: string, address: string, isQuick = false) => {
    if (!name || !phone) return null;
    const newCust: Customer = {
      id: 'c_' + Date.now(),
      name,
      phone,
      address,
      joinDate: getPersianDate(),
      totalOrders: 0,
      totalSpent: 0
    };
    setCustomers(prev => [newCust, ...prev]);
    if (isQuick) {
      setSelectedCustomerId(newCust.id);
      setQuickCustName('');
      setQuickCustPhone('');
      setQuickCustAddress('');
      setShowQuickCustomerModal(false);
    } else {
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
      setIsAddingCustomer(false);
    }
    return newCust;
  };

  // 2. POS ORDER PLACEMENT
  const addToCart = (item: MenuItem) => {
    if (!item.isAvailable) return;
    const existing = posCart.find(i => i.menuItemId === item.id);
    if (existing) {
      setPosCart(posCart.map(i => i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setPosCart([...posCart, { menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }]);
    }
  };

  const removeFromCart = (id: string) => {
    setPosCart(posCart.filter(i => i.menuItemId !== id));
  };

  const updateCartQty = (id: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(id);
      return;
    }
    setPosCart(posCart.map(i => i.menuItemId === id ? { ...i, quantity: qty } : i));
  };

  const cartSubtotal = posCart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
  const cartTax = Math.round((cartSubtotal - posDiscount) * (settings.taxPercent / 100));
  const cartTotal = Math.max(0, cartSubtotal - posDiscount + cartTax + (posCart.length > 0 ? settings.deliveryFee : 0));

  const handlePlaceOrder = () => {
    if (!selectedCustomerId) {
      alert('لطفاً ابتدا مشتری مورد نظر را انتخاب یا ثبت نمایید.');
      return;
    }
    if (posCart.length === 0) {
      alert('سبد خرید خالی است!');
      return;
    }

    const customer = customers.find(c => c.id === selectedCustomerId);
    if (!customer) return;

    const orderNum = 'PA-' + (1000 + orders.length + 1);
    const newOrder: Order = {
      id: 'o_' + Date.now(),
      orderNumber: orderNum,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: customer.address || 'تحویل حضوری در فروشگاه',
      items: [...posCart],
      subtotal: cartSubtotal,
      discount: posDiscount,
      tax: cartTax,
      deliveryFee: settings.deliveryFee,
      totalAmount: cartTotal,
      paymentMethod: posPaymentMethod,
      status: 'completed',
      createdAt: getPersianDateTime(),
    };

    // Update customer stats
    setCustomers(prev => prev.map(c => {
      if (c.id === customer.id) {
        return {
          ...c,
          totalOrders: c.totalOrders + 1,
          totalSpent: c.totalSpent + cartTotal
        };
      }
      return c;
    }));

    // Save order
    setOrders(prev => [newOrder, ...prev]);
    
    // Open thermal print modal immediately
    setSelectedInvoiceOrder(newOrder);

    // Reset Cart
    setPosCart([]);
    setPosDiscount(0);
    setSelectedCustomerId('');
  };

  // 3. MENU MANAGEMENT
  const handleSaveMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuFormName || menuFormPrice <= 0) return;

    if (isEditingMenuItem) {
      // Edit mode
      setMenuItems(prev => prev.map(item => {
        if (item.id === isEditingMenuItem.id) {
          return {
            ...item,
            name: menuFormName,
            price: menuFormPrice,
            category: menuFormCategory,
            description: menuFormDesc,
            isAvailable: menuFormAvailable
          };
        }
        return item;
      }));
      setIsEditingMenuItem(null);
    } else {
      // Add mode
      const newItem: MenuItem = {
        id: 'm_' + Date.now(),
        name: menuFormName,
        price: menuFormPrice,
        category: menuFormCategory,
        description: menuFormDesc,
        isAvailable: menuFormAvailable
      };
      setMenuItems(prev => [...prev, newItem]);
      setIsAddingMenuItem(false);
    }

    // Reset Form
    setMenuFormName('');
    setMenuFormPrice(0);
    setMenuFormDesc('');
    setMenuFormAvailable(true);
  };

  const handleEditMenuClick = (item: MenuItem) => {
    setIsEditingMenuItem(item);
    setMenuFormName(item.name);
    setMenuFormPrice(item.price);
    setMenuFormCategory(item.category);
    setMenuFormDesc(item.description);
    setMenuFormAvailable(item.isAvailable);
  };

  const handleDeleteMenuItem = (id: string) => {
    if (confirm('آیا از حذف این غذا مطمئن هستید؟ این مورد از منوی مشتریان حذف خواهد شد.')) {
      setMenuItems(prev => prev.filter(item => item.id !== id));
    }
  };

  // 4. MOCK SMS BROADCAST
  const handleSendSMS = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsTitle || !smsMessage) return;

    setIsSendingSMS(true);

    // Filter recipients based on selection
    let filteredRecipients = customers;
    if (smsTargetGroup === 'loyal') {
      filteredRecipients = customers.filter(c => c.totalOrders >= 5);
    } else if (smsTargetGroup === 'inactive') {
      filteredRecipients = customers.filter(c => c.totalOrders <= 1);
    }

    setTimeout(() => {
      const newCampaign: SMSCampaign = {
        id: 'sms_' + Date.now(),
        title: smsTitle,
        message: smsMessage,
        recipientCount: filteredRecipients.length,
        targetGroup: smsTargetGroup,
        sentAt: getPersianDateTime(),
        status: 'sent',
      };

      setSmsCampaigns(prev => [newCampaign, ...prev]);
      setIsSendingSMS(false);
      setSmsSuccessMessage(`پیامک تبلیغاتی با موفقیت به ${filteredRecipients.length} مشتری در صف مخابرات ارسال شد.`);
      
      // Clear message inputs
      setSmsTitle('');
      setSmsMessage('');

      setTimeout(() => setSmsSuccessMessage(''), 6000);
    }, 1500);
  };

  // 5. UPDATE STORE SETTINGS
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSettings({
      name: settingsName,
      phone: settingsPhone,
      address: settingsAddress,
      workingHours: settingsHours,
      deliveryFee: Number(settingsDelivery),
      taxPercent: Number(settingsTax),
    });
    setSettingsSaveSuccess(true);
    setTimeout(() => setSettingsSaveSuccess(false), 4000);
  };

  // --- UTILITY FILTERS ---
  const filteredCustomers = customers.filter(c => 
    c.name.includes(customerSearch) || c.phone.includes(customerSearch)
  );

  const filteredMenuItems = menuItems.filter(m =>
    m.name.includes(menuSearch) || m.description.includes(menuSearch)
  );

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans" style={{ direction: 'rtl' }}>
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-950 text-white shrink-0 flex flex-col justify-between no-print shadow-xl">
        <div className="p-6 space-y-6">
          {/* Logo Brand / Heading */}
          <div className="flex items-center gap-3 border-b border-white/10 pb-5">
            <img
              src={logo}
              alt="لوگوی اتراق"
              className="w-10 h-10 rounded-xl object-cover border border-orange-500/30"
              referrerPolicy="no-referrer"
            />
            <div>
              <h2 className="font-extrabold text-sm text-white">پنل مدیریت اتراق</h2>
              <p className="text-[10px] text-slate-400">کسب و کار یکپارچه اتراق</p>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1">
            <button
              onClick={() => { setActiveTab('reports'); setSelectedCustomerDetail(null); }}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                activeTab === 'reports' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              داشبورد و گزارشات
            </button>

            <button
              onClick={() => { setActiveTab('pos'); setSelectedCustomerDetail(null); }}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                activeTab === 'pos' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              ثبت سفارش جدید (POS)
            </button>

            <button
              onClick={() => { setActiveTab('customers'); setSelectedCustomerDetail(null); }}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                activeTab === 'customers' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              مدیریت مشتریان
            </button>

            <button
              onClick={() => { setActiveTab('menu'); setSelectedCustomerDetail(null); }}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                activeTab === 'menu' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              مدیریت منوی غذاها
            </button>

            <button
              onClick={() => { setActiveTab('sms'); setSelectedCustomerDetail(null); }}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                activeTab === 'sms' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              پنل پیامک تبلیغاتی
            </button>

            <button
              onClick={() => { setActiveTab('settings'); setSelectedCustomerDetail(null); }}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer ${
                activeTab === 'settings' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
              تنظیمات فروشگاه
            </button>
          </nav>
        </div>

        {/* Exit back to public site */}
        <div className="p-6 border-t border-white/5 space-y-3">
          <div className="bg-white/5 rounded-xl p-3 text-[10px] text-slate-400">
            <span>آدرس پنل:</span>
            <span className="block font-mono text-white/80 select-all truncate mt-0.5">https://otragh/admin</span>
          </div>
          <button
            onClick={onExit}
            className="w-full py-2.5 px-4 bg-white/10 hover:bg-red-900/40 hover:text-red-300 text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            مشاهده نمای عموم سایت
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 max-h-screen">
        
        {/* Workspace Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 no-print">
          <div>
            <span className="text-slate-400 text-xs">مدیریت پاچینی اتراق</span>
            <h1 className="text-xl md:text-2xl font-black text-slate-800">
              {activeTab === 'reports' && 'داشبورد، گزارش مالی و آمار فروش'}
              {activeTab === 'pos' && 'میز فروشگاهی (صندوق ثبت سفارشات)'}
              {activeTab === 'customers' && 'دفترچه الکترونیکی مشتریان'}
              {activeTab === 'menu' && 'اصلاح و بارگذاری آیتم‌های منو'}
              {activeTab === 'sms' && 'ارسال پیامک انبوه و کمپین‌ها'}
              {activeTab === 'settings' && 'تنظیمات پایه و متادیتای چاپی'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-xs font-mono bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs">
              امروز: ۱۴۰۵/۰۴/۲۴
            </span>
          </div>
        </div>

        {/* Tab 1: Reports & Analytics */}
        {activeTab === 'reports' && (
          <div className="space-y-6 no-print">
            
            {/* Overview Bento cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-slate-400 text-xs font-bold">کل درآمد ناخالص (موفق)</span>
                  <p className="text-lg md:text-xl font-black text-slate-900">{stats.totalSales.toLocaleString('fa-IR')} تومان</p>
                </div>
                <div className="p-3 bg-emerald-150 text-emerald-700 rounded-xl">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-slate-400 text-xs font-bold">تعداد کل سفارشات ثبت شده</span>
                  <p className="text-lg md:text-xl font-black text-slate-900">{stats.totalOrdersCount.toLocaleString('fa-IR')} فاکتور</p>
                </div>
                <div className="p-3 bg-blue-150 text-blue-700 rounded-xl">
                  <FileText className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-slate-400 text-xs font-bold">مشتریان ثبت‌شده در دیتابیس</span>
                  <p className="text-lg md:text-xl font-black text-slate-900">{stats.totalCustomersCount.toLocaleString('fa-IR')} نفر</p>
                </div>
                <div className="p-3 bg-orange-150 text-orange-700 rounded-xl">
                  <Users className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-slate-400 text-xs font-bold">سفارشات معلق در آشپزخانه</span>
                  <p className="text-lg md:text-xl font-black text-slate-900">{stats.pendingOrdersCount.toLocaleString('fa-IR')} مورد</p>
                </div>
                <div className="p-3 bg-amber-150 text-amber-700 rounded-xl">
                  <AlertCircle className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Split Sales and Hot items charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Sales Distribution Chart by Payment Method */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs lg:col-span-1 space-y-6">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">تفکیک درگاه‌های پرداختی</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5">درآمدهای ثبت شده بر اساس روش تسویه فاکتور</p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>کارتخوان فروشگاهی (POS)</span>
                      <span>{stats.salesPOS.toLocaleString('fa-IR')} تومان ({Math.round(stats.totalSales ? (stats.salesPOS / stats.totalSales) * 100 : 0)}٪)</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500" style={{ width: `${stats.totalSales ? (stats.salesPOS / stats.totalSales) * 100 : 0}%` }}></div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>نقدی و پرداخت در محل</span>
                      <span>{stats.salesCash.toLocaleString('fa-IR')} تومان ({Math.round(stats.totalSales ? (stats.salesCash / stats.totalSales) * 100 : 0)}٪)</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-500" style={{ width: `${stats.totalSales ? (stats.salesCash / stats.totalSales) * 100 : 0}%` }}></div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>پرداخت‌های آنلاین</span>
                      <span>{stats.salesOnline.toLocaleString('fa-IR')} تومان ({Math.round(stats.totalSales ? (stats.salesOnline / stats.totalSales) * 100 : 0)}٪)</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500" style={{ width: `${stats.totalSales ? (stats.salesOnline / stats.totalSales) * 100 : 0}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 text-center">
                  <span className="text-[10px] text-slate-400">جمع کل دریافتی‌ها: {stats.totalSales.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>

              {/* Top Selling Foods List */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs lg:col-span-2 space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">غذاهای پرطرفدار (محبوب‌ترین‌ها)</h3>
                    <p className="text-slate-400 text-[11px] mt-0.5">آیتم‌های غذایی با بیشترین حجم سفارشات ثبت شده</p>
                  </div>
                  <span className="bg-orange-50 text-orange-700 text-[10px] font-bold px-2 py-1 rounded-lg">به‌روزرسانی خودکار</span>
                </div>

                <div className="divide-y divide-slate-100">
                  {stats.topItems.map((item, index) => (
                    <div key={index} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-[10px]">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-800">{item.name}</p>
                          <p className="text-[10px] text-slate-400">تعداد کل فروخته شده: {item.quantity} عدد</p>
                        </div>
                      </div>

                      <div className="text-left font-bold text-slate-900">
                        <span>{item.revenue.toLocaleString('fa-IR')} تومان</span>
                        <span className="text-[10px] text-slate-400 block font-normal">کل درآمد</span>
                      </div>
                    </div>
                  ))}
                  {stats.topItems.length === 0 && (
                    <div className="py-6 text-center text-slate-400">هیچ خریدی انجام نشده است.</div>
                  )}
                </div>
              </div>

            </div>

            {/* Recent Orders log */}
            <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">آخرین سفارشات ثبت‌شده</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5">لیست فاکتورهای اخیر صادر شده از صندوق فروشگاه</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="p-4 font-bold">شماره فاکتور</th>
                      <th className="p-4 font-bold">مشتری</th>
                      <th className="p-4 font-bold">زمان ثبت</th>
                      <th className="p-4 font-bold">مبلغ نهایی</th>
                      <th className="p-4 font-bold">روش تسویه</th>
                      <th className="p-4 font-bold">وضعیت سفارش</th>
                      <th className="p-4 font-bold text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">{order.orderNumber}</td>
                        <td className="p-4">
                          <div className="font-bold">{order.customerName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{order.customerPhone}</div>
                        </td>
                        <td className="p-4 text-slate-500 font-mono">{order.createdAt}</td>
                        <td className="p-4 font-bold text-slate-900">{order.totalAmount.toLocaleString('fa-IR')} تومان</td>
                        <td className="p-4">
                          {order.paymentMethod === 'pos' && <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded-md text-[10px]">کارتخوان</span>}
                          {order.paymentMethod === 'cash' && <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-md text-[10px]">نقدی/محل</span>}
                          {order.paymentMethod === 'online' && <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-md text-[10px]">آنلاین</span>}
                        </td>
                        <td className="p-4">
                          {order.status === 'completed' ? (
                            <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-green-200">
                              <span className="w-1 h-1 rounded-full bg-green-500"></span>
                              تکمیل شده
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full text-[10px] font-bold border border-amber-200">
                              <span className="w-1 h-1 rounded-full bg-amber-500"></span>
                              در حال پخت
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => setSelectedInvoiceOrder(order)}
                            className="p-1.5 hover:bg-orange-50 text-orange-600 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 text-[10px] font-bold"
                            title="چاپ مجدد فاکتور"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            چاپ فاکتور
                          </button>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">تاکنون فاکتوری ثبت نشده است.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: POS Order Placement */}
        {activeTab === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
            
            {/* Right: Food Grid Catalog */}
            <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col space-y-6">
              
              {/* Header and search */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h3 className="font-extrabold text-sm text-slate-900">۱. افزودن غذا به سفارش</h3>
                
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="جستجو در منو..."
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2 pr-9 pl-3 text-xs font-medium outline-none transition-all"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
                </div>
              </div>

              {/* Food Catalog selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto max-h-[550px] pr-1">
                {filteredMenuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    disabled={!item.isAvailable}
                    className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between h-28 cursor-pointer ${
                      item.isAvailable 
                        ? 'border-slate-150 bg-slate-50/50 hover:bg-white hover:border-orange-500/50 hover:shadow-xs active:scale-[0.98]' 
                        : 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-slate-900 text-xs line-clamp-1">{item.name}</span>
                        {item.category === 'roasted' && <span className="text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-md font-bold">زغالی</span>}
                        {item.category === 'crispy' && <span className="text-[9px] bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded-md font-bold">سوخاری</span>}
                      </div>
                      <p className="text-[10px] text-slate-400 line-clamp-1 mt-1">{item.description}</p>
                    </div>

                    <div className="w-full flex justify-between items-center mt-2">
                      <span className="text-orange-600 font-extrabold text-[11px]">{item.price.toLocaleString('fa-IR')} تومان</span>
                      {item.isAvailable ? (
                        <span className="text-[9px] bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-md font-bold">آماده افزودن +</span>
                      ) : (
                        <span className="text-[9px] bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded-md font-bold">ناموجود</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>

            </div>

            {/* Left: Cart and Customer Selector */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Select Customer box */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-orange-600" />
                    ۲. انتخاب مشتری فاکتور
                  </h3>
                  <button
                    onClick={() => setShowQuickCustomerModal(true)}
                    className="text-xs text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    مشتری جدید
                  </button>
                </div>

                <div className="space-y-3">
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-semibold focus:border-orange-500 outline-none cursor-pointer"
                  >
                    <option value="">-- انتخاب از لیست مشتریان --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>

                  {selectedCustomerId ? (
                    <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-3 text-xs space-y-1">
                      {(() => {
                        const cust = customers.find(c => c.id === selectedCustomerId);
                        return cust ? (
                          <>
                            <div className="font-bold text-slate-800 flex justify-between">
                              <span>خریدارهای قبلی: {cust.totalOrders.toLocaleString('fa-IR')} بار</span>
                              <span>جمع کل خرید: {cust.totalSpent.toLocaleString('fa-IR')} تومان</span>
                            </div>
                            <p className="text-slate-500 font-mono text-[10px] mt-1">{cust.phone}</p>
                            <p className="text-slate-600 text-[10px] mt-1 line-clamp-1">📍 {cust.address || 'تحویل حضوری در فروشگاه'}</p>
                          </>
                        ) : null;
                      })()}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-400 bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
                      مشتری برای صدور فاکتور انتخاب نشده است. برای ثبت سفارش حتماً یک مشتری را از دراپ‌داون بالا انتخاب کنید.
                    </div>
                  )}
                </div>
              </div>

              {/* POS Cart items summaries */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs flex-1 flex flex-col justify-between space-y-6">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5 mb-4">
                    <ShoppingCart className="w-4 h-4 text-orange-600" />
                    ۳. خلاصه اقلام سفارش
                  </h3>

                  {/* Cart items list */}
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {posCart.map((item) => (
                      <div key={item.menuItemId} className="flex items-center justify-between py-2 text-xs border-b border-slate-100">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">{item.name}</p>
                          <p className="text-[10px] text-slate-400">فی: {item.price.toLocaleString('fa-IR')} تومان</p>
                        </div>

                        <div className="flex items-center gap-3">
                          {/* Qty edit buttons */}
                          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                            <button
                              onClick={() => updateCartQty(item.menuItemId, item.quantity - 1)}
                              className="px-2 py-1 bg-slate-50 hover:bg-slate-100 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-3 font-bold text-slate-700">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQty(item.menuItemId, item.quantity + 1)}
                              className="px-2 py-1 bg-slate-50 hover:bg-slate-100 font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            onClick={() => removeFromCart(item.menuItemId)}
                            className="p-1 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {posCart.length === 0 && (
                      <div className="text-center py-8 text-slate-400 text-xs">
                        سبد اقلام سفارش خالی است. از لیست غذاهای سمت راست، غذاها را کلیک کنید تا به سفارش افزوده شوند.
                      </div>
                    )}
                  </div>
                </div>

                {/* Subtotals inputs and payment types */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] mb-1">کاهش قیمت (تخفیف دستی):</span>
                      <input
                        type="number"
                        placeholder="مبلغ تخفیف به تومان"
                        value={posDiscount || ''}
                        onChange={(e) => setPosDiscount(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-2.5 font-bold outline-none text-slate-800"
                      />
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] mb-1">روش پرداخت:</span>
                      <select
                        value={posPaymentMethod}
                        onChange={(e) => setPosPaymentMethod(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-2 text-xs font-bold outline-none cursor-pointer"
                      >
                        <option value="pos">کارتخوان (POS)</option>
                        <option value="cash">پرداخت در محل (نقدی)</option>
                        <option value="online">پرداخت آنلاین (پیش‌فاکتور)</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculations summary */}
                  <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span>جمع اقلام خرید:</span>
                      <span className="font-medium">{cartSubtotal.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    {posDiscount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>تخفیف دستی:</span>
                        <span className="font-bold">-{posDiscount.toLocaleString('fa-IR')} تومان</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>مالیات بر ارزش افزوده ({settings.taxPercent}٪):</span>
                      <span>{cartTax.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between">
                      <span>هزینه ارسال پیک موتوری:</span>
                      <span>{settings.deliveryFee.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="border-t border-slate-200 my-2 pt-1"></div>
                    <div className="flex justify-between font-black text-slate-900">
                      <span>مبلغ نهایی فاکتور:</span>
                      <span className="text-sm text-orange-600">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                    </div>
                  </div>

                  {/* Submit Order action and immediately show Thermal Invoice layout */}
                  <button
                    onClick={handlePlaceOrder}
                    disabled={!selectedCustomerId || posCart.length === 0}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-orange-600/10 active:scale-[0.98]"
                  >
                    <Check className="w-5 h-5" />
                    ثبت نهایی سفارش و صدور فاکتور حرارتی
                  </button>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Tab 3: Customer Manager */}
        {activeTab === 'customers' && (
          <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden no-print">
            
            {/* Header / Search Controls */}
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">لیست مشتریان ثبت شده در سیستم</h3>
                <p className="text-slate-400 text-[11px] mt-0.5">افزودن، ویرایش و مشاهده سوابق خرید تک تک مشتریان</p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="جستجو نام یا تلفن مشتری..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-4 text-xs font-medium outline-none transition-all"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                </div>

                <button
                  onClick={() => setIsAddingCustomer(!isAddingCustomer)}
                  className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  مشتری جدید
                </button>
              </div>
            </div>

            {/* Quick Add Form Collapse */}
            {isAddingCustomer && (
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCreateCustomer(newCustName, newCustPhone, newCustAddress);
                }}
                className="bg-slate-50 border-b border-slate-150 p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
              >
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">نام و نام خانوادگی مشتری: *</label>
                  <input
                    type="text"
                    required
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
                    placeholder="مثال: علی محمدی"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تلفن تماس همراه: *</label>
                  <input
                    type="text"
                    required
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 font-mono text-right"
                    placeholder="مثال: 09121112233"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">آدرس کامل جهت ارسال با پیک:</label>
                  <input
                    type="text"
                    value={newCustAddress}
                    onChange={(e) => setNewCustAddress(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
                    placeholder="خیابان، کوچه، پلاک، واحد"
                  />
                </div>

                <div className="md:col-span-3 flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingCustomer(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-xs font-bold rounded-xl text-slate-600 cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    ثبت مشتری در دیتابیس
                  </button>
                </div>
              </form>
            )}

            {/* Split Screen Detail / List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-100">
              
              {/* Left Column: Client list */}
              <div className={`${selectedCustomerDetail ? 'lg:col-span-7' : 'lg:col-span-12'} overflow-x-auto`}>
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="p-4 font-bold">نام مشتری</th>
                      <th className="p-4 font-bold">شماره تلفن</th>
                      <th className="p-4 font-bold">تعداد کل خرید</th>
                      <th className="p-4 font-bold">جمع کل هزینه</th>
                      <th className="p-4 font-bold">تاریخ عضویت</th>
                      <th className="p-4 font-bold text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredCustomers.map((cust) => (
                      <tr key={cust.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">{cust.name}</td>
                        <td className="p-4 font-mono">{cust.phone}</td>
                        <td className="p-4">{cust.totalOrders.toLocaleString('fa-IR')} بار سفارش</td>
                        <td className="p-4 font-bold text-slate-900">{cust.totalSpent.toLocaleString('fa-IR')} تومان</td>
                        <td className="p-4 text-slate-500 font-mono">{cust.joinDate}</td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setSelectedCustomerDetail(cust)}
                              className="text-xs text-orange-600 hover:text-orange-700 font-bold hover:bg-orange-50 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                            >
                              مشاهده سوابق و فاکتورها
                              <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                            </button>
                            <button
                              onClick={() => setCustomerToDelete(cust)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer flex items-center justify-center"
                              title="حذف مشتری"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">مشتری با این نام یافت نشد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Right Column: Order History Detail Sidebar for specific customer */}
              {selectedCustomerDetail && (
                <div className="lg:col-span-5 p-6 bg-slate-50/50 space-y-6">
                  <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                    <div className="space-y-1">
                      <h4 className="font-black text-sm text-slate-900">{selectedCustomerDetail.name}</h4>
                      <p className="text-[10px] text-slate-400 font-mono">{selectedCustomerDetail.phone}</p>
                    </div>
                    <button
                      onClick={() => setSelectedCustomerDetail(null)}
                      className="text-slate-400 hover:text-slate-600 p-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold"
                    >
                      بستن جزئیات ×
                    </button>
                  </div>

                  {/* Customer Information Cards */}
                  <div className="bg-white p-4 rounded-xl border border-slate-150 text-xs space-y-3">
                    <div className="flex items-start gap-2 text-slate-600">
                      <MapPin className="w-4 h-4 shrink-0 text-orange-500 mt-0.5" />
                      <div>
                        <span className="font-bold text-[10px] text-slate-400 block">نشانی آدرس پیش‌فرض:</span>
                        <span className="text-slate-800">{selectedCustomerDetail.address || 'ثبت نشده (تحویل حضوری در فروشگاه)'}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3 text-[11px]">
                      <div>
                        <span className="text-slate-400 font-medium block">کل سفارشات:</span>
                        <span className="font-bold text-slate-900">{selectedCustomerDetail.totalOrders.toLocaleString('fa-IR')} بار خرید موفق</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block">مجموع وفاداری:</span>
                        <span className="font-bold text-emerald-600">{selectedCustomerDetail.totalSpent.toLocaleString('fa-IR')} تومان</span>
                      </div>
                    </div>
                  </div>

                  {/* Specific Purchase orders history */}
                  <div className="space-y-3">
                    <h5 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-orange-600" />
                      لیست خریدهای قبلی این مشتری
                    </h5>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {orders
                        .filter(o => o.customerId === selectedCustomerDetail.id)
                        .map(order => (
                          <div key={order.id} className="bg-white p-3.5 rounded-xl border border-slate-150 flex items-center justify-between text-xs hover:border-slate-300 transition-all">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900">{order.orderNumber}</span>
                                <span className="text-[10px] text-slate-400 font-mono">{order.createdAt}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 truncate max-w-[200px]">
                                {order.items.map(i => `${i.name} (${i.quantity} عدد)`).join('، ')}
                              </p>
                            </div>

                            <div className="text-left space-y-1.5">
                              <span className="font-bold text-slate-800 block">{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
                              <button
                                onClick={() => setSelectedInvoiceOrder(order)}
                                className="text-[9px] text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1 ml-auto"
                              >
                                <Printer className="w-3 h-3" />
                                فاکتور
                              </button>
                            </div>
                          </div>
                        ))}

                      {orders.filter(o => o.customerId === selectedCustomerDetail.id).length === 0 && (
                        <div className="text-center py-6 text-slate-400 text-xs">سوابقی یافت نشد (خرید آفلاین ثبت شده است).</div>
                      )}
                    </div>
                  </div>

                </div>
              )}

            </div>

          </div>
        )}

        {/* Tab 4: Menu manager */}
        {activeTab === 'menu' && (
          <div className="space-y-6 no-print">
            
            {/* Control panel and edit mode details */}
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  {isEditingMenuItem ? 'ویرایش آیتم غذایی منو' : 'افزودن آیتم جدید به منوی رستوران'}
                </h3>
                <p className="text-slate-400 text-[11px] mt-0.5">قیمت‌ها، موجودی، عکس و توضیحات غذاهای فروشی را اصلاح کنید.</p>
              </div>

              {!isAddingMenuItem && !isEditingMenuItem && (
                <button
                  onClick={() => setIsAddingMenuItem(true)}
                  className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  تعریف غذای جدید منو
                </button>
              )}
            </div>

            {/* Menu Form Add/Edit Collapse */}
            {(isAddingMenuItem || isEditingMenuItem) && (
              <form onSubmit={handleSaveMenuItem} className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">عنوان آیتم غذایی: *</label>
                    <input
                      type="text"
                      required
                      value={menuFormName}
                      onChange={(e) => setMenuFormName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
                      placeholder="مثال: پاچینی طعم لیمویی (۸ تایی)"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">قیمت محصول (به تومان): *</label>
                    <input
                      type="number"
                      required
                      value={menuFormPrice || ''}
                      onChange={(e) => setMenuFormPrice(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono"
                      placeholder="مثال: 195000"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">دسته‌بندی محصول: *</label>
                    <select
                      value={menuFormCategory}
                      onChange={(e) => setMenuFormCategory(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold outline-none focus:border-orange-500 cursor-pointer"
                    >
                      <option value="roasted">برشته و زغالی (پاچینی)</option>
                      <option value="crispy">سوخاری و کرانچی</option>
                      <option value="combos">پکیج‌های اقتصادی و خانواده</option>
                      <option value="sides">پیش‌غذا و دورچین</option>
                      <option value="drinks">نوشیدنی‌ها</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">توضیحات و ترکیبات غذا:</label>
                    <input
                      type="text"
                      value={menuFormDesc}
                      onChange={(e) => setMenuFormDesc(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500"
                      placeholder="مثال: کتف و بال سوخاری تند به همراه سیب زمینی سرخ کرده دورچین و سس فلفل تند"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">وضعیت موجودی در آشپزخانه:</label>
                    <div className="flex items-center gap-3 h-10">
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="radio"
                          checked={menuFormAvailable === true}
                          onChange={() => setMenuFormAvailable(true)}
                          className="accent-orange-600"
                        />
                        موجود در منو
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="radio"
                          checked={menuFormAvailable === false}
                          onChange={() => setMenuFormAvailable(false)}
                          className="accent-orange-600"
                        />
                        ناموجود موقت
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingMenuItem(false);
                      setIsEditingMenuItem(null);
                    }}
                    className="px-4 py-2 border border-slate-200 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-orange-600/10"
                  >
                    {isEditingMenuItem ? 'بروزرسانی تغییرات محصول' : 'ذخیره و ثبت غذا'}
                  </button>
                </div>
              </form>
            )}

            {/* List of active menu items with inline availability switch and action buttons */}
            <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <span className="text-slate-800 text-xs font-bold">نمای کلی کاتالوگ غذاها</span>
                <span className="text-slate-400 text-[10px]">تعداد محصولات ثبت شده: {menuItems.length} غذا</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="p-4 font-bold">نام محصول</th>
                      <th className="p-4 font-bold">دسته‌بندی</th>
                      <th className="p-4 font-bold">قیمت واحد</th>
                      <th className="p-4 font-bold">توضیحات کوتاه</th>
                      <th className="p-4 font-bold">وضعیت موجودی</th>
                      <th className="p-4 font-bold text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {menuItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">{item.name}</td>
                        <td className="p-4 font-semibold text-slate-600">
                          {item.category === 'roasted' && 'برشته و زغالی'}
                          {item.category === 'crispy' && 'سوخاری'}
                          {item.category === 'sides' && 'پیش‌غذا و دورچین'}
                          {item.category === 'drinks' && 'نوشیدنی'}
                          {item.category === 'combos' && 'پکیج خانواده'}
                        </td>
                        <td className="p-4 font-bold text-slate-900">{item.price.toLocaleString('fa-IR')} تومان</td>
                        <td className="p-4 text-slate-500 max-w-xs truncate">{item.description}</td>
                        <td className="p-4">
                          {item.isAvailable ? (
                            <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-green-200">
                              موجود
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-red-200">
                              ناموجود
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => handleEditMenuClick(item)}
                              className="text-orange-600 hover:text-orange-700 font-bold text-[11px] border border-orange-200 hover:bg-orange-50 px-2 py-1 rounded-md cursor-pointer"
                            >
                              ویرایش
                            </button>
                            <button
                              onClick={() => handleDeleteMenuItem(item.id)}
                              className="text-red-500 hover:text-red-700 font-bold text-[11px] border border-red-100 hover:bg-red-50 px-2 py-1 rounded-md cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* Tab 5: SMS Marketing center */}
        {activeTab === 'sms' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
            
            {/* Draft Campaign message form */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-6">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                  <Smartphone className="w-5 h-5 text-orange-600" />
                  ایجاد پیامک تبلیغاتی / اطلاع‌رسانی
                </h3>
                <p className="text-slate-400 text-[11px] mt-0.5">در مناسبت‌های مختلف برای مشتری‌ها تخفیف یا خبرنامه بفرستید</p>
              </div>

              {smsSuccessMessage && (
                <div className="bg-green-50 text-green-700 text-xs p-4 rounded-xl border border-green-200 flex items-start gap-2 animate-bounce">
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{smsSuccessMessage}</span>
                </div>
              )}

              <form onSubmit={handleSendSMS} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">موضوع یا عنوان پیامک: *</label>
                  <input
                    type="text"
                    required
                    value={smsTitle}
                    onChange={(e) => setSmsTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500"
                    placeholder="مثال: آفر داغ عید غدیر خم"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">فیلتر گروه مخاطبان هدف: *</label>
                  <select
                    value={smsTargetGroup}
                    onChange={(e) => setSmsTargetGroup(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 cursor-pointer"
                  >
                    <option value="all">ارسال به همه مشتریان ({customers.length} شماره)</option>
                    <option value="loyal">مشتریان وفادار (بیشتر از ۵ خرید) ({customers.filter(c => c.totalOrders >= 5).length} شماره)</option>
                    <option value="inactive">مشتریان کم‌فعالیت (کمتر از ۲ خرید) ({customers.filter(c => c.totalOrders <= 1).length} شماره)</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-600">متن پیامک ارسالی: *</label>
                    <span className="text-[10px] text-slate-400 font-mono">طول: {smsMessage.length} کاراکتر</span>
                  </div>
                  <textarea
                    required
                    rows={5}
                    value={smsMessage}
                    onChange={(e) => setSmsMessage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 leading-relaxed"
                    placeholder="از تگ {نام} برای جاگذاری پویای اسم مشتری می‌توانید استفاده کنید.&#10;مثال: سلام جناب {نام} عزیز، پاچینی ویژه داغ فقط امروز با ارسال رایگان!"
                  />
                </div>

                {/* Quick Templates shortcuts */}
                <div className="space-y-1.5 pt-2">
                  <span className="text-[10px] text-slate-400 font-bold block">انتخاب از قالب‌های پیشنهادی:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTitle('تخفیف پاچینی زغالی آخر هفته');
                        setSmsMessage('سلام جناب {نام}، پایان هفته‌تان را با پاچینی داغ زغالی اتراق عطرآگین کنید! ۱۵٪ تخفیف روی کل فاکتور برای شما. تلفن: ' + settings.phone);
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg font-bold transition-all"
                    >
                      🔥 آفر آخر هفته
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTitle('جشن تولد مشتری پاچینی');
                        setSmsMessage('{نام} عزیز، تولدت مبارک! هدیه پاچینی اتراق به شما یک سیب زمینی سرخ کرده خانواده و دوغ محلی تگری رایگان در خرید امروز شماست.');
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg font-bold transition-all"
                    >
                      🎂 تبریک تولد
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTitle('فراخوان مشتریان قدیمی');
                        setSmsMessage('سلام {نام} عزیز، دلمان برای حضور پرمهر شما در فروشگاه تنگ شده است! کدتخفیف ۲۰ درصدی مخصوص شما: WE_MISS_YOU');
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg font-bold transition-all"
                    >
                      💔 بازگشت مشتری
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSendingSMS}
                  className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 text-white font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-600/15 cursor-pointer active:scale-[0.98] transition-all"
                >
                  <Send className="w-4 h-4" />
                  {isSendingSMS ? 'در حال ارسال پیامک‌ها...' : 'مخابره و ارسال پیامک تبلیغاتی'}
                </button>
              </form>

            </div>

            {/* Simulated Campaigns Logs history */}
            <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-6">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">سوابق پیامک‌های مخابره شده</h3>
                <p className="text-slate-400 text-[11px] mt-0.5">لیست آخرین کمپین‌های ارسالی با سیمکارت مخابراتی متصل</p>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {smsCampaigns.map((camp) => (
                  <div key={camp.id} className="p-4 rounded-xl border border-slate-150 space-y-3 bg-slate-50/50 hover:bg-white transition-all">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">{camp.title}</span>
                        <span className="text-[10px] text-slate-400 bg-slate-200/50 px-1.5 py-0.5 rounded-md font-bold font-mono">{camp.sentAt}</span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-emerald-200">
                        موفق و تحویل شده
                      </span>
                    </div>

                    <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-wrap">{camp.message}</p>

                    <div className="flex justify-between items-center border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                      <span>مخاطبین: ارسال به {camp.recipientCount} نفر</span>
                      <span>گروه هدف: {
                        camp.targetGroup === 'all' ? 'همه مشتریان' :
                        camp.targetGroup === 'loyal' ? 'مشتریان وفادار' : 'مشتریان کم‌کار'
                      }</span>
                    </div>
                  </div>
                ))}
              </div>

            </div>

          </div>
        )}

        {/* Tab 6: Store Settings */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs max-w-2xl mx-auto no-print">
            
            <div className="border-b border-slate-100 pb-4 mb-6">
              <h3 className="font-extrabold text-sm text-slate-900">پیکربندی هویت فاکتور چاپی و مغازه</h3>
              <p className="text-slate-400 text-[11px] mt-0.5">اطلاعاتی که در فاکتور چاپی حرارتی و هدر وبسایت نمایش داده می‌شوند</p>
            </div>

            {settingsSaveSuccess && (
              <div className="bg-green-50 text-green-700 text-xs p-4 rounded-xl border border-green-200 mb-6 font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-green-600" />
                تغییرات با موفقیت ذخیره شد و در فاکتورها اعمال گردید.
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">نام کامل فروشگاه (پاچینی):</label>
                <input
                  type="text"
                  required
                  value={settingsName}
                  onChange={(e) => setSettingsName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تلفن سفارشات مستقیم فاکتور:</label>
                  <input
                    type="text"
                    required
                    value={settingsPhone}
                    onChange={(e) => setSettingsPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono text-right"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">ساعت کاری فعال (متن دلخواه):</label>
                  <input
                    type="text"
                    required
                    value={settingsHours}
                    onChange={(e) => setSettingsHours(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-semibold outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">آدرس دقیق فیزیکی شعبه:</label>
                <input
                  type="text"
                  required
                  value={settingsAddress}
                  onChange={(e) => setSettingsAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">هزینه ثابت پیک موتوری (تومان):</label>
                  <input
                    type="number"
                    required
                    value={settingsDelivery}
                    onChange={(e) => setSettingsDelivery(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">درصد مالیات بر ارزش افزوده فاکتور (٪):</label>
                  <input
                    type="number"
                    required
                    value={settingsTax}
                    onChange={(e) => setSettingsTax(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-extrabold py-3 rounded-xl shadow-lg shadow-orange-600/10 cursor-pointer active:scale-[0.98] transition-all text-xs"
              >
                بروزرسانی نهایی تنظیمات و هویت فروشگاه
              </button>
            </form>

            {/* DEVELOPER SETTINGS - LOCAL STORAGE RESET */}
            <div className="mt-8 pt-6 border-t border-slate-150 space-y-3">
              <h4 className="font-extrabold text-xs text-red-600">تنظیمات پیشرفته (پاکسازی حافظه کش مرورگر)</h4>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                اگر داده‌های اولیه را در کدهای سورس پروژه (مانند لیست مشتریان یا منو در فایل‌های پروژه) تغییر داده‌اید اما همچنان اطلاعات قدیمی ذخیره‌شده‌ی مرورگر نشان داده می‌شوند، می‌توانید حافظه محلی را بازنشانی نمایید تا اطلاعات جدید شما از سورس‌کد لود شوند.
              </p>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 hover:border-red-300 font-extrabold rounded-xl text-xs cursor-pointer transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Trash2 className="w-4 h-4" />
                ریست کامل پایگاه‌داده محلی و همگام‌سازی با سورس‌کد
              </button>
            </div>

          </div>
        )}

      </main>

      {/* MODAL: POS QUICK ADD NEW CUSTOMER */}
      {showQuickCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 text-xs">
            <h4 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">ثبت سریع مشتری جدید</h4>
            
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">نام و نام خانوادگی: *</label>
                <input
                  type="text"
                  value={quickCustName}
                  onChange={(e) => setQuickCustName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none"
                  placeholder="مثال: سهراب سپهری"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-1">شماره تلفن همراه: *</label>
                <input
                  type="text"
                  value={quickCustPhone}
                  onChange={(e) => setQuickCustPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none font-mono text-right"
                  placeholder="مثال: 09123456789"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 mb-1">آدرس پستی جهت ارسال پیک:</label>
                <input
                  type="text"
                  value={quickCustAddress}
                  onChange={(e) => setQuickCustAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none"
                  placeholder="مثال: میدان ونک، خ ملاصدرا، پ ۵"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowQuickCustomerModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={() => handleCreateCustomer(quickCustName, quickCustPhone, quickCustAddress, true)}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold cursor-pointer"
              >
                ثبت و انتخاب مشتری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POS Thermal Invoice Print Dialog Modal popup */}
      <ThermalInvoice 
        order={selectedInvoiceOrder}
        settings={settings}
        onClose={() => setSelectedInvoiceOrder(null)}
      />

      {/* MODAL: CONFIRM CUSTOMER DELETION */}
      {customerToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print" style={{ direction: 'rtl' }}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3 text-red-600 border-b border-slate-100 pb-3">
              <div className="p-2 bg-red-50 rounded-full">
                <Trash2 className="w-5 h-5 animate-pulse" />
              </div>
              <h4 className="font-extrabold text-sm">حذف دائمی اطلاعات مشتری</h4>
            </div>
            
            <p className="text-slate-600 text-[11px] leading-relaxed">
              آیا از حذف مشتری با مشخصات زیر مطمئن هستید؟
            </p>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 space-y-1 font-sans">
              <p className="font-extrabold text-slate-800 text-[11px]">نام: {customerToDelete.name}</p>
              <p className="font-mono text-slate-500 text-[10px]">تلفن: {customerToDelete.phone}</p>
              {customerToDelete.address && <p className="text-slate-500 text-[10px] leading-relaxed">آدرس: {customerToDelete.address}</p>}
            </div>

            <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-[10px] leading-relaxed border border-amber-200">
              <strong className="block mb-1">توجه:</strong>
              سوابق خرید قبلی این مشتری در پایگاه‌داده آرشیو می‌ماند اما پروفایل مشتری از لیست حذف خواهد شد.
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCustomerToDelete(null)}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={() => {
                  setCustomers(prev => prev.filter(c => c.id !== customerToDelete.id));
                  if (selectedCustomerDetail?.id === customerToDelete.id) {
                    setSelectedCustomerDetail(null);
                  }
                  if (selectedCustomerId === customerToDelete.id) {
                    setSelectedCustomerId('');
                  }
                  setCustomerToDelete(null);
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 transition-all"
              >
                تأیید و حذف مشتری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DATABASE RESET */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print" style={{ direction: 'rtl' }}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3 text-red-600 border-b border-slate-100 pb-3">
              <div className="p-2 bg-red-50 rounded-full">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <h4 className="font-extrabold text-sm">بازنشانی کامل پایگاه‌داده به کدهای سورس جدید</h4>
            </div>
            
            <p className="text-slate-600 text-[11px] leading-relaxed">
              با این کار تمام تغییرات کش‌شده در مرورگر شما (LocalStorage) به طور کامل پاک شده و مقادیر تازه از کدهای سورس جدید بارگذاری خواهند شد:
            </p>

            <ul className="list-disc list-inside space-y-1 text-slate-500 pr-2 leading-relaxed text-[10px]">
              <li>لیست مشتریان جدید شما (محمد گلی، احمد ایلالی، یاسر فرد و...) بارگذاری خواهند شد</li>
              <li>تمامی قیمت‌ها و منو به کدهای سورس نوسازی می‌شوند</li>
              <li>تنظیمات هویت شعبه و تلفن‌ها با مقادیر جدید همگام می‌شوند</li>
            </ul>

            <div className="bg-red-50 text-red-800 p-3.5 rounded-xl text-[10px] leading-relaxed border border-red-150 font-bold">
              هشدار: تمام داده‌های قبلی ثبت‌شده روی مرورگر شما پاک شده و مجدداً لود می‌شوند. این عمل غیرقابل بازگشت است.
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                انصراف و لغو
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('pachini_menu');
                  localStorage.removeItem('pachini_customers');
                  localStorage.removeItem('pachini_orders');
                  localStorage.removeItem('pachini_settings');
                  setShowResetConfirm(false);
                  window.location.reload();
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 transition-all"
              >
                بله، دیتابیس ریست شود
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
