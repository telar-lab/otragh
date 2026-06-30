/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { MenuItem, StoreSettings, User, Order, Customer } from '../types';
import { 
  Search, Flame, MapPin, Phone, Clock, ShoppingBag, ShieldCheck, 
  ArrowLeft, Star, Heart, ShoppingCart, Trash2, Plus, Minus, 
  User as UserIcon, LogOut, CheckCircle, CreditCard, X, Printer, Check, FileText,
  Edit, UserCheck, Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthModal } from './AuthModal';
import { getPersianDateTime, getPersianDate } from '../data/initialData';

import logo from '../assets/images/otragh.jpg';

interface PublicViewProps {
  menuItems: MenuItem[];
  setMenuItems?: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  settings: StoreSettings;
  onEnterAdmin: () => void;
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
}

export const PublicView: React.FC<PublicViewProps> = ({ 
  menuItems, 
  setMenuItems,
  settings, 
  onEnterAdmin,
  currentUser,
  setCurrentUser,
  orders,
  setOrders,
  customers,
  setCustomers
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [favoriteItems, setFavoriteItems] = useState<string[]>([]);
  
  // Custom interactive UX states
  const [selectedDetailItem, setSelectedDetailItem] = useState<MenuItem | null>(null);
  const [showOrderHistory, setShowOrderHistory] = useState(false);

  // Item customization states
  const [customRoasted, setCustomRoasted] = useState<string>('معمولی'); // معمولی, بسیار برشته, آبدار
  const [customAddons, setCustomAddons] = useState<string[]>([]); // سس سیر, پیاز جعفری, نان اضافه, کنجد اضافه
  const [customNotes, setCustomNotes] = useState<string>('');
  
  // Cart & Checkout states
  const [cart, setCart] = useState<{ menuItem: MenuItem; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showAuthModalInPublic, setShowAuthModalInPublic] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'pos' | 'online'>('online');
  const [orderSuccessDetails, setOrderSuccessDetails] = useState<Order | null>(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderNotes, setOrderNotes] = useState(''); // Overall order delivery/kitchen notes

  // Coupon Engine states
  const [promoInput, setPromoInput] = useState('');
  const [activeCoupon, setActiveCoupon] = useState(''); // applied promo code
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Loyalty Club States
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);

  // Active customer rating states
  const [activeFeedbackComments, setActiveFeedbackComments] = useState<Record<string, string>>({});

  // Profile & Address management states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileAddresses, setProfileAddresses] = useState<string[]>([]);
  const [newAddressInput, setNewAddressInput] = useState('');

  // Reset customization options when selected detail item changes
  useEffect(() => {
    if (selectedDetailItem) {
      setCustomRoasted('معمولی');
      setCustomAddons([]);
      setCustomNotes('');
    }
  }, [selectedDetailItem]);

  // Sync default user delivery address on login
  useEffect(() => {
    if (currentUser) {
      setDeliveryAddress(currentUser.address || '');
    }
  }, [currentUser]);

  // Sync profile modal fields on open
  useEffect(() => {
    if (currentUser && showProfileModal) {
      setProfileName(currentUser.name || '');
      setProfilePhone(currentUser.phone || '');
      setProfileAddress(currentUser.address || '');
      setProfileAddresses(currentUser.addresses || []);
      setNewAddressInput('');
    }
  }, [currentUser, showProfileModal]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!profileName.trim() || !profilePhone.trim()) {
      alert('لطفاً نام و شماره تلفن همراه خود را وارد کنید.');
      return;
    }

    // 1. Update currentUser object
    const updatedUser: User = {
      ...currentUser,
      name: profileName,
      phone: profilePhone,
      address: profileAddress,
      addresses: profileAddresses
    };

    // 2. Save/Update users directory list in localStorage
    const savedUsersStr = localStorage.getItem('pachini_users');
    if (savedUsersStr) {
      try {
        const usersList: User[] = JSON.parse(savedUsersStr);
        const updatedUsersList = usersList.map(u => u.id === currentUser.id ? updatedUser : u);
        localStorage.setItem('pachini_users', JSON.stringify(updatedUsersList));
      } catch (err) {
        console.error('Error parsing/saving users list', err);
      }
    }

    // 3. Update customers directory state & localStorage
    setCustomers(prev => {
      const existsIdx = prev.findIndex(c => c.id === currentUser.id || c.phone === currentUser.phone);
      if (existsIdx > -1) {
        return prev.map((c, idx) => idx === existsIdx ? {
          ...c,
          id: currentUser.id,
          name: profileName,
          phone: profilePhone,
          address: profileAddress,
          addresses: profileAddresses
        } : c);
      } else {
        const newCust: Customer = {
          id: currentUser.id,
          name: profileName,
          phone: profilePhone,
          address: profileAddress,
          addresses: profileAddresses,
          joinDate: getPersianDate(new Date()),
          totalOrders: 0,
          totalSpent: 0
        };
        return [...prev, newCust];
      }
    });

    // 4. Update orders state so past orders match their new info
    setOrders(prev => prev.map(o => {
      if (o.customerId === currentUser.id || o.customerPhone === currentUser.phone) {
        return {
          ...o,
          customerId: currentUser.id,
          customerName: profileName,
          customerPhone: profilePhone,
          customerAddress: o.customerAddress === currentUser.address ? profileAddress : o.customerAddress
        };
      }
      return o;
    }));

    // 5. Update parent state
    setCurrentUser(updatedUser);

    // 6. Set current delivery address to the updated primary address
    setDeliveryAddress(profileAddress);

    alert('تغییرات مشخصات و آدرس‌های شما با موفقیت ثبت شد!');
    setShowProfileModal(false);
  };

  const categories = [
    { id: 'all', name: 'همه آیتم‌ها' },
    { id: 'roasted', name: 'برشته و زغالی (پاچینی)' },
    { id: 'crispy', name: 'سوخاری و کرانچی' },
    { id: 'combos', name: 'پکیج‌های اقتصادی' },
    { id: 'sides', name: 'پیش‌غذا و دورچین' },
    { id: 'drinks', name: 'نوشیدنی‌ها' },
  ];

  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const toggleFavorite = (id: string) => {
    if (favoriteItems.includes(id)) {
      setFavoriteItems(favoriteItems.filter(favId => favId !== id));
    } else {
      setFavoriteItems([...favoriteItems, id]);
    }
  };

  // Cart operations
  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.menuItem.id === item.id);
      if (existing) {
        return prev.map(i => i.menuItem.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateCartQty = (id: string, qty: number) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(i => i.menuItem.id !== id));
      return;
    }
    setCart(prev => prev.map(i => i.menuItem.id === id ? { ...i, quantity: qty } : i));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.menuItem.id !== id));
  };

  const cartSubtotal = cart.reduce((sum, item) => sum + (item.menuItem.price * item.quantity), 0);
  const cartTax = Math.round(cartSubtotal * (settings.taxPercent / 100));
  
  // Calculate promo discount
  let cartPromoDiscount = 0;
  if (activeCoupon === 'PACHINI1405') {
    cartPromoDiscount = Math.round(cartSubtotal * 0.15); // 15% discount
  } else if (activeCoupon === 'SARI_CITY') {
    cartPromoDiscount = Math.round(cartSubtotal * 0.10); // 10% discount
  } else if (activeCoupon === 'WELCOME_OTRAGH') {
    cartPromoDiscount = cartSubtotal >= 100000 ? 25000 : 0; // 25,000 Tomans fixed
  }

  // Calculate loyalty points discount
  const userPoints = currentUser?.loyaltyPoints || 0;
  const maxRedeemablePoints = Math.min(userPoints, Math.floor((cartSubtotal - cartPromoDiscount) / 1000));
  const cartLoyaltyDiscount = useLoyaltyPoints ? maxRedeemablePoints * 1000 : 0;
  
  const cartTotalDiscount = cartPromoDiscount + cartLoyaltyDiscount;

  // Dynamic free delivery for orders above 450,000 Tomans
  const freeDeliveryThreshold = 450000;
  const isFreeDelivery = cartSubtotal >= freeDeliveryThreshold;
  const cartDeliveryFee = cartSubtotal > 0 && isFreeDelivery ? 0 : settings.deliveryFee;
  const cartTotal = cartSubtotal > 0 ? Math.max(0, cartSubtotal + cartTax + cartDeliveryFee - cartTotalDiscount) : 0;

  // Checkout submission
  const handlePlaceOrder = () => {
    if (!currentUser) {
      setShowAuthModalInPublic(true);
      return;
    }

    // Check if store is closed
    if (settings.isStoreOpen === false) {
      alert('مشتری گرامی، در حال حاضر سفارش‌گیری آنلاین مجموعه متوقف شده است. لطفاً ساعات دیگری مراجعه بفرمایید.');
      return;
    }

    if (!deliveryAddress.trim()) {
      alert('لطفاً آدرس تحویل سفارش خود را به طور دقیق وارد کنید.');
      return;
    }

    setIsPlacingOrder(true);

    setTimeout(() => {
      // Calculate final points
      const earnedPoints = Math.floor(cartSubtotal / 10000); // 1 point per 10k Tomans spent
      const redeemedPoints = useLoyaltyPoints ? maxRedeemablePoints : 0;
      const finalUserPoints = Math.max(0, (currentUser.loyaltyPoints || 0) - redeemedPoints + earnedPoints);

      const updatedUser: User = {
        ...currentUser,
        loyaltyPoints: finalUserPoints
      };

      // Sync user back to users list in localStorage
      const savedUsersStr = localStorage.getItem('pachini_users');
      if (savedUsersStr) {
        try {
          const usersList: User[] = JSON.parse(savedUsersStr);
          const updatedUsersList = usersList.map(u => u.id === currentUser.id ? updatedUser : u);
          localStorage.setItem('pachini_users', JSON.stringify(updatedUsersList));
        } catch (e) {
          console.error(e);
        }
      }

      // Sync back to current user session
      setCurrentUser(updatedUser);

      const orderNumber = `PA-${1045 + orders.length}`;
      const newOrder: Order = {
        id: `o-${Date.now()}`,
        orderNumber,
        customerId: currentUser.id,
        customerName: currentUser.name,
        customerPhone: currentUser.phone,
        customerAddress: deliveryAddress,
        items: cart.map(i => ({
          menuItemId: i.menuItem.id,
          name: i.menuItem.name,
          price: i.menuItem.price,
          quantity: i.quantity
        })),
        subtotal: cartSubtotal,
        discount: cartTotalDiscount,
        tax: cartTax,
        deliveryFee: cartDeliveryFee,
        totalAmount: cartTotal,
        paymentMethod: paymentMethod,
        status: 'pending',
        createdAt: getPersianDateTime(new Date()),
        notes: orderNotes.trim() || undefined
      };

      // Update orders in parent state / local storage
      setOrders(prev => [newOrder, ...prev]);

      // Decrease dailyStock of ordered menu items
      if (setMenuItems) {
        setMenuItems(prev => prev.map(item => {
          const orderedItem = cart.find(cartItem => cartItem.menuItem.id === item.id);
          if (orderedItem && item.dailyStock !== undefined) {
            const nextStock = Math.max(0, item.dailyStock - orderedItem.quantity);
            return {
              ...item,
              dailyStock: nextStock,
              isAvailable: nextStock > 0 ? item.isAvailable : false
            };
          }
          return item;
        }));
      }

      // Update customer CRM / loyalty metrics
      setCustomers(prev => {
        const existingCustIdx = prev.findIndex(c => c.phone === currentUser.phone);
        if (existingCustIdx > -1) {
          return prev.map((c, idx) => idx === existingCustIdx ? {
            ...c,
            totalOrders: c.totalOrders + 1,
            totalSpent: c.totalSpent + cartTotal,
            loyaltyPoints: finalUserPoints,
            address: deliveryAddress
          } : c);
        } else {
          const newCust: Customer = {
            id: currentUser.id,
            name: currentUser.name,
            phone: currentUser.phone,
            address: deliveryAddress,
            loyaltyPoints: finalUserPoints,
            joinDate: getPersianDate(new Date()),
            totalOrders: 1,
            totalSpent: cartTotal
          };
          return [...prev, newCust];
        }
      });

      setOrderSuccessDetails(newOrder);
      setCart([]);
      setOrderNotes('');
      setPromoInput('');
      setActiveCoupon('');
      setUseLoyaltyPoints(false);
      setIsCartOpen(false);
      setIsPlacingOrder(false);
    }, 1200);
  };

  const triggerPrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans relative" style={{ direction: 'rtl' }}>
      
      {/* Top sticky banner informing user auth state */}
      <div className="bg-orange-600 text-white text-xs py-2 px-4 text-center flex flex-col sm:flex-row justify-between items-center gap-2 no-print relative z-30">
        <div className="mx-auto flex items-center gap-2">
          <Flame className="w-4 h-4 animate-pulse text-yellow-300" />
          <span>به منوی آنلاین {settings.name} خوش آمدید! هم‌اکنون می‌توانید آنلاین سفارش خود را ثبت کنید.</span>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
          {currentUser ? (
            <div className="flex items-center gap-2 bg-white/10 py-1 px-3 rounded-xl border border-white/10 text-[11px]">
              <span className="font-bold">
                👤 {currentUser.role === 'admin' ? 'مدیر:' : 'کاربر:'} {currentUser.name}
              </span>
              {currentUser.role !== 'admin' && (
                <span className="bg-amber-400 text-slate-900 font-extrabold px-1.5 py-0.5 rounded-lg text-[9px] animate-pulse shrink-0 flex items-center gap-0.5">
                  🎁 {(currentUser.loyaltyPoints || 0).toLocaleString('fa-IR')} امتیاز اتراق
                </span>
              )}
              {currentUser.role !== 'admin' && (
                <>
                  <button
                    onClick={() => setShowOrderHistory(true)}
                    className="bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-black py-0.5 px-2 rounded-lg transition-all cursor-pointer mr-0.5 ml-0.5 text-[10px] flex items-center gap-1 border-none"
                  >
                    <span>📋 سفارش‌ها</span>
                  </button>
                  <button
                    onClick={() => setShowProfileModal(true)}
                    className="bg-sky-500 hover:bg-sky-600 text-white font-black py-0.5 px-2 rounded-lg transition-all cursor-pointer mr-0.5 ml-0.5 text-[10px] flex items-center gap-1 border-none"
                  >
                    <Settings className="w-3 h-3" />
                    <span>آدرس‌ها و پروفایل</span>
                  </button>
                </>
              )}
              {currentUser.role === 'admin' && (
                <button
                  onClick={onEnterAdmin}
                  className="bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-black py-0.5 px-2 rounded-lg transition-all cursor-pointer ml-1"
                >
                  پنل مدیریت
                </button>
              )}
              <button
                onClick={() => setCurrentUser(null)}
                className="text-red-200 hover:text-white font-extrabold flex items-center gap-0.5 cursor-pointer ml-1 mr-1"
                title="خروج از حساب کاربری"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج</span>
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowAuthModalInPublic(true)}
              className="bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold py-1 px-3 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>ورود / عضویت مشتریان</span>
            </button>
          )}
        </div>
      </div>

      {/* Hero Header Section */}
      <div className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white py-16 md:py-24 overflow-hidden px-4 no-print">
        {/* Abstract design blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl -ml-32 -mb-32"></div>

        <div className="max-w-6xl mx-auto text-center relative z-10 space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, type: 'spring' }}
            className="flex justify-center mb-2"
          >
            <div className="relative p-1.5 bg-gradient-to-tr from-orange-600 to-yellow-400 rounded-3xl shadow-2xl shadow-orange-600/30">
              <img
                src={logo}
                alt="لوگوی اتراق"
                className="w-24 h-24 md:w-32 md:h-32 rounded-2xl object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 px-4 py-2 rounded-full text-xs font-semibold"
          >
            <Star className="w-4 h-4 fill-orange-400" />
            <span>بهترین پاچینی زغالی و مرغ سوخاری ساری</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight"
          >
            طعم بی‌نظیر <span className="text-orange-500">پاچینی زغالی</span> و مرغ سوخاری برشته
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-slate-300 max-w-2xl mx-auto text-sm md:text-base leading-relaxed"
          >
            با استفاده از مرغ کشتار روز، ادویه‌های ارگانیک و دست ساز و پخت تخصصی زغالی و کرانچی. به ما بپیوندید تا لذت واقعی یک غذای ترد و لذیذ را تجربه کنید.
          </motion.p>

          {/* Quick info badges */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto pt-6"
          >
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-4 rounded-xl flex items-center gap-3 text-right">
              <div className="p-2.5 bg-orange-500/20 text-orange-400 rounded-lg">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400">تلفن سفارشات مستقیم</p>
                <p className="text-sm font-bold text-white font-mono">{settings.phone}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-4 rounded-xl flex items-center gap-3 text-right">
              <div className="p-2.5 bg-yellow-500/20 text-yellow-400 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400">ساعات کاری مجموعه</p>
                <p className="text-xs font-bold text-white">{settings.workingHours}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-4 rounded-xl flex items-center gap-3 text-right">
              <div className="p-3 bg-indigo-500/20 text-indigo-300 rounded-lg">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400">آدرس فروشگاه</p>
                <p className="text-xs font-bold text-white truncate max-w-[180px]">{settings.address}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Container - Food Menu Catalog */}
      <div className="max-w-6xl mx-auto px-4 py-12 flex-1 w-full space-y-8 no-print">
        
        {/* Store Closed Banner */}
        {settings.isStoreOpen === false && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-3xl p-6 text-right flex flex-col md:flex-row items-center gap-4 shadow-xs"
          >
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-red-600 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-sm text-red-950">مجموعه موقتاً سفارش آنلاین نمی‌پذیرد</h4>
              <p className="text-xs text-red-700 leading-relaxed font-medium">
                مشتری گرامی، در حال حاضر امکان ثبت سفارش آنلاین جدید به دلیل تراکم کاری یا اتمام ساعات پخت وجود ندارد. شما می‌توانید همچنان منو و آدرس‌های خود را مدیریت کنید. پس از بازگشایی مجدد، دکمه ارسال سفارش فعال خواهد شد.
              </p>
            </div>
          </motion.div>
        )}

        {/* Title & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-black flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-orange-600" />
              منوی محصولات پاچینی اتراق
            </h2>
            <p className="text-slate-500 text-xs mt-1">غذاهای برشته، ترد، تازه و داغ آماده سفارش آنلاین</p>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="جستجو در بین غذاها..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 rounded-xl py-2.5 pr-10 pl-4 text-xs font-medium transition-all outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          </div>
        </div>

        {/* Categories Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Items Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/60 p-8">
            <div className="text-slate-400 text-lg font-bold mb-2">غذایی یافت نشد!</div>
            <p className="text-slate-500 text-xs">لطفاً عبارت دیگری را جستجو کنید یا دسته‌بندی دیگری انتخاب نمایید.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                onClick={() => setSelectedDetailItem(item)}
                className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-xs hover:shadow-lg hover:border-slate-300/80 transition-all flex flex-col group relative cursor-pointer"
              >
                {/* Hot item tag */}
                {item.category === 'roasted' && (
                  <span className="absolute top-3 right-3 z-10 bg-orange-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <Flame className="w-3 h-3 text-yellow-300" />
                    زغالی داغ
                  </span>
                )}
                {item.category === 'crispy' && (
                  <span className="absolute top-3 right-3 z-10 bg-yellow-500 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm">
                    کرانچی ترد
                  </span>
                )}

                {/* Heart like button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(item.id);
                  }}
                  className="absolute top-3 left-3 z-10 p-2 bg-white/80 hover:bg-white backdrop-blur-xs rounded-full shadow-xs text-slate-400 hover:text-red-500 transition-all active:scale-90 border-none"
                >
                  <Heart className={`w-4 h-4 ${favoriteItems.includes(item.id) ? 'fill-red-500 text-red-500' : ''}`} />
                </button>

                {/* Simulated appetising abstract container background */}
                <div className="h-44 bg-gradient-to-br from-orange-400/10 via-yellow-400/5 to-slate-100 flex items-center justify-center p-6 border-b border-slate-100 group-hover:from-orange-400/15 transition-all">
                  <div className="text-center space-y-2">
                    <span className="text-3xl">🍗</span>
                    <p className="text-[10px] font-mono tracking-wider text-orange-600/60 uppercase font-black">OTRAGH SARIDARAB</p>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5 text-right">
                    <h3 className="font-bold text-slate-900 group-hover:text-orange-600 transition-colors text-sm md:text-base">
                      {item.name}
                    </h3>
                    <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed h-10">
                      {item.description}
                    </p>
                    {item.dailyStock !== undefined && item.isAvailable && (
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-lg w-fit">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                        <span>باقی‌مانده امروز: {item.dailyStock.toLocaleString('fa-IR')} عدد</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div className="text-right">
                      <span className="text-slate-400 text-[10px] block">قیمت محصول</span>
                      <span className="text-slate-950 font-black text-sm">
                        {item.price.toLocaleString('fa-IR')} <span className="text-[10px] font-medium text-slate-500">تومان</span>
                      </span>
                    </div>

                    <div>
                      {item.isAvailable ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            addToCart(item);
                          }}
                          className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-orange-600/10 hover:shadow-orange-600/20 active:scale-95 border-none"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          افزودن به سبد
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold border border-slate-200 select-none">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                          ناموجود موقت
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Contact Us Bento Layout */}
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-xs overflow-hidden mt-12">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            
            {/* Info details */}
            <div className="p-8 md:p-12 space-y-8 flex flex-col justify-center">
              <div className="space-y-2">
                <span className="text-xs text-orange-600 font-extrabold tracking-widest uppercase">موقعیت و تماس با فروشگاه</span>
                <h3 className="text-2xl font-black text-slate-900">از کجا و چطور سفارش دهیم؟</h3>
                <p className="text-slate-500 text-xs leading-relaxed">
                  ما آماده دریافت سفارشات شما به صورت آنلاین، تلفنی و یا حضوری هستیم. سفارشات محدوده به صورت کاملاً داغ با پیک موتوری ارسال می‌شوند.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-slate-100 rounded-2xl text-slate-700">
                    <MapPin className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">نشانی فیزیکی فروشگاه</h4>
                    <p className="text-slate-600 text-xs mt-1">{settings.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-slate-100 rounded-2xl text-slate-700">
                    <Phone className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">تلفن پشتیبانی و پیک سریع</h4>
                    <p className="text-slate-600 text-xs mt-1 font-mono">{settings.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-slate-100 rounded-2xl text-slate-700">
                    <Clock className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">ساعت کار آشپزخانه</h4>
                    <p className="text-slate-600 text-xs mt-1">{settings.workingHours}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated Map View with Pin */}
            <div className="bg-slate-100 h-80 lg:h-auto min-h-[300px] relative flex items-center justify-center overflow-hidden border-t lg:border-t-0 lg:border-r border-slate-200">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ea580c_1px,transparent_1px)] [background-size:16px_16px]"></div>
              
              <div className="absolute inset-0 flex flex-col justify-between p-6">
                <div className="bg-white/90 backdrop-blur-xs p-3 rounded-xl border border-slate-200 shadow-sm inline-self-start text-xs font-semibold">
                  📌 موقعیت ما در نقشه ساری
                </div>
                
                <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100 space-y-2 max-w-sm ml-auto text-xs">
                  <h5 className="font-bold text-slate-900">پاچینی زغالی اتراق</h5>
                  <p className="text-slate-500 text-[10px]">دسترسی آسان از بلوار داراب و خیابان مهدیه</p>
                  <a 
                    href={`https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-orange-600 hover:text-orange-700 font-bold block text-[10px] mt-1"
                  >
                    مسیریابی با گوگل مپ ↗
                  </a>
                </div>
              </div>

              {/* Pin representation */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="absolute -top-12 bg-orange-600 text-white font-bold px-3 py-1 rounded-lg shadow-md text-[10px] whitespace-nowrap animate-bounce">
                  اینجا هستیم! 🔥
                </div>
                <div className="w-12 h-12 rounded-full bg-orange-600/25 flex items-center justify-center animate-ping absolute"></div>
                <div className="w-10 h-10 rounded-full bg-orange-600 flex items-center justify-center shadow-lg relative border-2 border-white">
                  <Flame className="w-5 h-5 text-yellow-300" />
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Floating Bottom Cart Pill */}
      {cart.length > 0 && !isCartOpen && (
        <div className="fixed bottom-6 left-6 z-40 no-print animate-slide-up">
          <button
            onClick={() => setIsCartOpen(true)}
            className="flex items-center gap-2.5 px-6 py-4 bg-gradient-to-l from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white rounded-full shadow-2xl shadow-orange-600/40 font-black text-xs md:text-sm transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ShoppingCart className="w-5 h-5 animate-bounce text-yellow-300" />
            <span>مشاهده سبد خرید شما</span>
            <span className="bg-white text-orange-600 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black">
              {cart.reduce((sum, i) => sum + i.quantity, 0)}
            </span>
            <span className="border-r border-white/20 h-5 mx-1"></span>
            <span className="font-mono">{cartTotal.toLocaleString('fa-IR')} تومان</span>
          </button>
        </div>
      )}

      {/* Cart Drawer / Sidebar Panel */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 no-print flex justify-end">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
            ></motion.div>

            {/* Sidebar container */}
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 border-r border-slate-100"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-orange-100 text-orange-700 rounded-xl">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-900">سبد خرید آنلاین شما</h3>
                    <p className="text-[10px] text-slate-400">فرایند ثبت آنی فاکتور در آشپزخانه ساری</p>
                  </div>
                </div>
                
                <button 
                  onClick={() => setIsCartOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {cart.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center space-y-3">
                    <span className="text-4xl">🛒</span>
                    <h4 className="font-bold text-slate-800 text-xs">سبد خرید شما در حال حاضر خالی است</h4>
                    <p className="text-[11px] text-slate-400 max-w-xs leading-relaxed">
                      از میان گزینه‌های خوشمزه و داغ منوی پاچینی اتراق، گزینه‌های مورد علاقه خود را انتخاب کرده و به سبد خرید اضافه کنید.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cart.map((item) => (
                      <div key={item.menuItem.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                        <div className="space-y-1.5 flex-1">
                          <h4 className="font-bold text-slate-900 text-xs leading-tight">{item.menuItem.name}</h4>
                          <p className="text-[10px] text-slate-400 font-medium">فی: {item.menuItem.price.toLocaleString('fa-IR')} تومان</p>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Qty control */}
                          <div className="flex items-center border border-slate-200 bg-white rounded-lg overflow-hidden">
                            <button
                              onClick={() => updateCartQty(item.menuItem.id, item.quantity - 1)}
                              className="px-2 py-1 hover:bg-slate-50 text-slate-500 font-bold text-xs cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 text-xs font-bold font-mono text-slate-800">
                              {item.quantity.toLocaleString('fa-IR')}
                            </span>
                            <button
                              onClick={() => updateCartQty(item.menuItem.id, item.quantity + 1)}
                              className="px-2 py-1 hover:bg-slate-50 text-slate-500 font-bold text-xs cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            onClick={() => removeFromCart(item.menuItem.id)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors cursor-pointer"
                            title="حذف از سبد"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {/* Loyalty & Free Delivery Progress Bar */}
                    <div className="bg-orange-50/70 border border-orange-100 rounded-2xl p-4 space-y-2.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-orange-850">🏆 آفر ارسال رایگان پاچینی</span>
                        <span className="font-bold text-orange-600 font-mono text-[11px]">
                          {isFreeDelivery ? 'فعال شد! 🎉' : `${(freeDeliveryThreshold - cartSubtotal).toLocaleString('fa-IR')} تومان دیگر`}
                        </span>
                      </div>
                      
                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden relative">
                        <div 
                          className="h-full bg-gradient-to-l from-orange-500 to-amber-400 rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, (cartSubtotal / freeDeliveryThreshold) * 100)}%` }}
                        ></div>
                      </div>
                      
                      <p className="text-[10px] text-slate-500 leading-normal">
                        {isFreeDelivery 
                          ? 'سفارش شما شامل طرح ارسال کاملاً رایگان اتراق ساری گردید!' 
                          : 'با خرید بالای ۴۵۰ هزار تومان، هزینه پیک موتوری کاملاً رایگان خواهد بود!'}
                      </p>
                    </div>

                    {/* Loyalty Points Redemption Box */}
                    {currentUser && currentUser.role !== 'admin' && (
                      <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 space-y-2 text-right">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm">🎁</span>
                            <span className="font-extrabold text-xs text-slate-900">صندوق وفاداری اتراق ساری</span>
                          </div>
                          <span className="bg-amber-100 text-amber-950 text-[10px] px-2.5 py-0.5 rounded-lg font-black font-mono">
                            {userPoints.toLocaleString('fa-IR')} امتیاز
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          با استفاده از امتیازهای خود تخفیف نقدی بگیرید (هر امتیاز = ۱,۰۰۰ تومان تخفیف روی فاکتور).
                        </p>
                        {userPoints > 0 ? (
                          <label className="flex items-center gap-2 pt-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={useLoyaltyPoints}
                              onChange={(e) => setUseLoyaltyPoints(e.target.checked)}
                              className="w-4 h-4 accent-amber-600 rounded cursor-pointer shrink-0"
                            />
                            <span className="text-[10px] font-black text-amber-950 leading-tight">
                              کسر تخفیف امتیازی (حداکثر {maxRedeemablePoints.toLocaleString('fa-IR')} امتیاز = {(maxRedeemablePoints * 1000).toLocaleString('fa-IR')} تومان)
                            </span>
                          </label>
                        ) : (
                          <div className="text-[9px] text-amber-800 bg-amber-200/10 p-2 rounded-xl border border-dashed border-amber-200 font-bold">
                            با اولین ثبت سفارش، به ازای هر ۱۰ هزار تومان ۱ امتیاز وفاداری هدیه بگیرید!
                          </div>
                        )}
                      </div>
                    )}

                    {/* Coupon Promo Codes Box */}
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-right">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm">🎫</span>
                        <span className="font-extrabold text-xs text-slate-900">کد تخفیف دارید؟</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value.toUpperCase());
                            setCouponError('');
                            setCouponSuccess('');
                          }}
                          className="flex-1 bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-1.5 px-3 text-xs font-mono outline-none uppercase font-bold"
                          placeholder="کد تخفیف (مثال: PACHINI1405)"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const trimmed = promoInput.trim().toUpperCase();
                            if (trimmed === 'PACHINI1405' || trimmed === 'SARI_CITY' || trimmed === 'WELCOME_OTRAGH') {
                              setActiveCoupon(trimmed);
                              setCouponSuccess('کد تخفیف با موفقیت اعمال شد! 🎉');
                              setCouponError('');
                            } else {
                              setCouponError('کد تخفیف نامعتبر است ❌');
                              setCouponSuccess('');
                            }
                          }}
                          className="px-4 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs rounded-xl cursor-pointer transition-colors border-none"
                        >
                          اعمال کد
                        </button>
                      </div>
                      
                      {couponError && <p className="text-[9px] text-red-600 font-bold">{couponError}</p>}
                      {couponSuccess && <p className="text-[9px] text-emerald-600 font-bold">{couponSuccess}</p>}

                      {/* Display available codes to copy/click */}
                      <div className="pt-2 border-t border-slate-200 space-y-1">
                        <p className="text-[9px] text-slate-400 font-extrabold">کدهای فعال امروز (کلیک برای کپی سریع):</p>
                        <div className="flex flex-wrap gap-1">
                          {[
                            { code: 'PACHINI1405', desc: '۱۵٪ تخفیف' },
                            { code: 'SARI_CITY', desc: '۱۰٪ تخفیف' },
                            { code: 'WELCOME_OTRAGH', desc: '۲۵ هزار ت' }
                          ].map(c => (
                            <button
                              type="button"
                              key={c.code}
                              onClick={() => {
                                setPromoInput(c.code);
                                setCouponError('');
                                setCouponSuccess('');
                              }}
                              className="bg-white border border-slate-200 hover:border-orange-300 px-2 py-1 rounded-lg text-[9px] font-mono font-black text-slate-700 transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <span>{c.code}</span>
                              <span className="text-orange-600">({c.desc})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Pre-purchase Receipt Summary */}
                    <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span>جمع اقلام سبد:</span>
                        <span className="font-mono">{cartSubtotal.toLocaleString('fa-IR')} تومان</span>
                      </div>
                      {cartPromoDiscount > 0 && (
                        <div className="flex justify-between text-emerald-600 font-bold">
                          <span>تخفیف کد ({activeCoupon}):</span>
                          <span className="font-mono">-{cartPromoDiscount.toLocaleString('fa-IR')} تومان</span>
                        </div>
                      )}
                      {cartLoyaltyDiscount > 0 && (
                        <div className="flex justify-between text-emerald-600 font-bold">
                          <span>تخفیف صندوق وفاداری:</span>
                          <span className="font-mono">-{cartLoyaltyDiscount.toLocaleString('fa-IR')} تومان</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-500">
                        <span>مالیات و عوارض ({settings.taxPercent}٪):</span>
                        <span className="font-mono">{cartTax.toLocaleString('fa-IR')} تومان</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>هزینه ارسال با پیک موتوری:</span>
                        <span className="font-mono">{cartDeliveryFee.toLocaleString('fa-IR')} تومان</span>
                      </div>
                      <div className="flex justify-between text-slate-950 font-black text-sm pt-2 border-t border-dashed border-slate-200">
                        <span>مبلغ کل قابل پرداخت:</span>
                        <span className="font-mono text-orange-600">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                      </div>
                    </div>

                    {/* Checkout Details Form */}
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                      <h4 className="font-black text-xs text-slate-900 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-orange-600" />
                        اطلاعات و روش دریافت سفارش
                      </h4>

                      {currentUser ? (
                        <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                            <div>
                              <span className="block text-[9px] text-slate-400">تحویل‌گیرنده:</span>
                              <span className="font-bold text-slate-800">{currentUser.name}</span>
                            </div>
                            <div>
                              <span className="block text-[9px] text-slate-400">تلفن همراه:</span>
                              <span className="font-bold font-mono text-slate-800">{currentUser.phone}</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-600">نشانی دقیق جهت ارسال پیک: *</label>
                            <textarea
                              required
                              value={deliveryAddress}
                              onChange={(e) => setDeliveryAddress(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-orange-200 font-medium transition-all"
                              placeholder="مثال: ساری، خیابان مهدیه، کوچه فردوس..."
                              rows={2}
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-600">یادداشت ارسال و پیک (طبقه، زنگ، آیفون خراب است و...):</label>
                            <input
                              type="text"
                              value={orderNotes}
                              onChange={(e) => setOrderNotes(e.target.value)}
                              className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-orange-200 font-medium transition-all"
                              placeholder="مثال: زنگ شماره ۳، ترجیحاً زنگ نزنید و تماس بگیرید"
                            />
                          </div>

                          {/* Saved Addresses Quick Select */}
                          {currentUser && (currentUser.address || (currentUser.addresses && currentUser.addresses.length > 0)) && (
                            <div className="space-y-1.5 pt-1">
                              <span className="block text-[10px] font-bold text-slate-500">انتخاب سریع از آدرس‌های ذخیره‌شده شما:</span>
                              <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                                {currentUser.address && (
                                  <button
                                    type="button"
                                    onClick={() => setDeliveryAddress(currentUser.address)}
                                    className={`w-full text-right p-2 rounded-xl text-[10px] border transition-all flex items-start gap-1.5 cursor-pointer ${
                                      deliveryAddress === currentUser.address
                                        ? 'bg-orange-50 border-orange-300 text-orange-900 font-bold shadow-xs'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    <MapPin className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${deliveryAddress === currentUser.address ? 'text-orange-600' : 'text-slate-400'}`} />
                                    <span className="line-clamp-2">📍 آدرس اصلی: {currentUser.address}</span>
                                  </button>
                                )}
                                {currentUser.addresses && currentUser.addresses.map((addr, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setDeliveryAddress(addr)}
                                    className={`w-full text-right p-2 rounded-xl text-[10px] border transition-all flex items-start gap-1.5 cursor-pointer ${
                                      deliveryAddress === addr
                                        ? 'bg-orange-50 border-orange-300 text-orange-900 font-bold shadow-xs'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    <MapPin className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${deliveryAddress === addr ? 'text-orange-600' : 'text-slate-400'}`} />
                                    <span className="line-clamp-2">📍 آدرس فرعی {idx + 1}: {addr}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Payment selector */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-600">روش پرداخت مورد نظر شما: *</label>
                            <div className="grid grid-cols-3 gap-2">
                              <button
                                type="button"
                                onClick={() => setPaymentMethod('online')}
                                className={`py-2 px-1 text-[10px] font-black rounded-lg border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                  paymentMethod === 'online' 
                                    ? 'bg-orange-50 border-orange-500 text-orange-700' 
                                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                <CreditCard className="w-4 h-4" />
                                <span>آنلاین</span>
                              </button>
                              
                              <button
                                type="button"
                                onClick={() => setPaymentMethod('pos')}
                                className={`py-2 px-1 text-[10px] font-black rounded-lg border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                  paymentMethod === 'pos' 
                                    ? 'bg-orange-50 border-orange-500 text-orange-700' 
                                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                <ShoppingCart className="w-4 h-4" />
                                <span>کارت‌خوان در محل</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPaymentMethod('cash')}
                                className={`py-2 px-1 text-[10px] font-black rounded-lg border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                  paymentMethod === 'cash' 
                                    ? 'bg-orange-50 border-orange-500 text-orange-700' 
                                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                <Phone className="w-4 h-4" />
                                <span>نقدی / پیک</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center space-y-3">
                          <p className="text-[11px] text-amber-800 font-bold leading-relaxed">
                            جهت تکمیل فرآیند آدرس‌دهی و خرید آنلاین، ابتدا باید وارد حساب خود شوید یا ثبت‌نام کنید.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCartOpen(false);
                              setShowAuthModalInPublic(true);
                            }}
                            className="py-2 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1 shadow-md shadow-orange-600/10"
                          >
                            <UserIcon className="w-3.5 h-3.5" />
                            ورود یا عضویت سریع
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Footer Actions */}
              {cart.length > 0 && (
                <div className="p-5 border-t border-slate-100 bg-slate-50">
                  <button
                    onClick={handlePlaceOrder}
                    disabled={isPlacingOrder || (currentUser && !deliveryAddress.trim())}
                    className="w-full py-3.5 bg-gradient-to-l from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 disabled:from-slate-200 disabled:to-slate-300 disabled:text-slate-400 text-white font-black text-xs md:text-sm rounded-2xl shadow-xl shadow-orange-600/10 transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    {isPlacingOrder ? 'در حال ارتباط با درگاه...' : 'ثبت نهایی سفارش و ارسال به آشپزخانه'}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice / Order Receipt Success Modal */}
      <AnimatePresence>
        {orderSuccessDetails && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOrderSuccessDetails(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs"
            ></motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 relative flex flex-col z-10"
            >
              <div className="p-6 overflow-y-auto max-h-[85vh] space-y-6">
                
                {/* Success Header */}
                <div className="text-center space-y-2 no-print">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                    <Check className="w-8 h-8 font-black" />
                  </div>
                  <h3 className="font-black text-base text-slate-900">سفارش شما با موفقیت دریافت شد!</h3>
                  <p className="text-[11px] text-slate-500">
                    شماره فاکتور: <span className="font-mono font-bold text-slate-900">{orderSuccessDetails.orderNumber}</span>
                  </p>
                  <p className="text-[10px] text-emerald-600 font-bold bg-emerald-50 py-1.5 px-3 rounded-lg border border-emerald-100 max-w-xs mx-auto">
                    فاکتور شما در حال آماده‌سازی و ارسال است.
                  </p>
                </div>

                {/* Printable Invoice Block */}
                <div className="border border-slate-200 rounded-2xl p-5 bg-white space-y-4 text-[11px] text-slate-800 font-mono printable-invoice">
                  
                  {/* Shop details */}
                  <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-200">
                    <h4 className="font-black text-xs text-slate-900">{settings.name}</h4>
                    <p className="text-[10px] text-slate-400">فاکتور سفارش آنلاین مشتری</p>
                    <p className="text-[9px] text-slate-500">تاریخ ثبت: {orderSuccessDetails.createdAt}</p>
                  </div>

                  {/* Customer details */}
                  <div className="space-y-1.5 text-slate-600 pb-3 border-b border-dashed border-slate-200">
                    <div className="flex justify-between">
                      <span>نام خریدار:</span>
                      <span className="font-bold text-slate-900">{orderSuccessDetails.customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>شماره همراه:</span>
                      <span className="font-bold text-slate-900">{orderSuccessDetails.customerPhone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>آدرس ارسال:</span>
                      <span className="font-bold text-slate-900 text-left max-w-[240px] truncate">{orderSuccessDetails.customerAddress}</span>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-2 pb-3 border-b border-dashed border-slate-200">
                    <div className="flex justify-between font-bold text-slate-900 border-b border-slate-100 pb-1">
                      <span>آیتم‌های فاکتور</span>
                      <span className="w-16 text-center">تعداد</span>
                      <span>مبلغ</span>
                    </div>
                    {orderSuccessDetails.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span className="max-w-[180px] truncate">{it.name}</span>
                        <span className="w-16 text-center">{it.quantity.toLocaleString('fa-IR')}</span>
                        <span>{(it.price * it.quantity).toLocaleString('fa-IR')}</span>
                      </div>
                    ))}
                  </div>

                  {/* Payment totals */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-slate-500">
                      <span>جمع اقلام:</span>
                      <span>{orderSuccessDetails.subtotal.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>هزینه پیک موتوری:</span>
                      <span>{orderSuccessDetails.deliveryFee.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>مالیات و عوارض:</span>
                      <span>{orderSuccessDetails.tax.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-slate-950 font-black text-xs border-t border-dashed border-slate-200 pt-2">
                      <span>جمع نهایی فاکتور:</span>
                      <span className="text-orange-600">{orderSuccessDetails.totalAmount.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-2">
                      <span>روش پرداخت:</span>
                      <span className="font-bold">
                        {orderSuccessDetails.paymentMethod === 'online' && 'پرداخت آنلاین'}
                        {orderSuccessDetails.paymentMethod === 'pos' && 'کارت‌خوان در محل'}
                        {orderSuccessDetails.paymentMethod === 'cash' && 'نقدی / پیک'}
                      </span>
                    </div>
                  </div>

                  {/* Welcome Footer */}
                  <div className="text-center text-[10px] text-slate-400 pt-3 border-t border-dashed border-slate-200">
                    <span>از سفارش آنلاین شما بسیار سپاسگزاریم!</span>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex gap-2 text-xs no-print pt-2">
                  <button
                    onClick={triggerPrint}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    چاپ و ذخیره فاکتور
                  </button>
                  <button
                    onClick={() => setOrderSuccessDetails(null)}
                    className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold transition-all cursor-pointer shadow-md shadow-orange-600/10 text-center"
                  >
                    تایید و بازگشت به منو
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Auth Modal Trigger */}
      <AuthModal
        isOpen={showAuthModalInPublic}
        onClose={() => setShowAuthModalInPublic(false)}
        customers={customers}
        setCustomers={setCustomers}
        orders={orders}
        setOrders={setOrders}
        onSuccess={(user) => {
          setCurrentUser(user);
          // If customer, auto reopen cart with their details filled
          if (user.role === 'customer' && cart.length > 0) {
            setIsCartOpen(true);
          }
        }}
      />

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedDetailItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDetailItem(null)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
            />

            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 max-w-lg w-full relative z-10"
            >
              {/* Cover representation */}
              <div className="h-56 bg-gradient-to-br from-orange-500 to-amber-400 relative p-6 flex flex-col justify-between">
                <button
                  onClick={() => setSelectedDetailItem(null)}
                  className="self-end p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all cursor-pointer border-none"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="text-center pb-4">
                  <span className="text-6xl filter drop-shadow-md">🍗</span>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto" style={{ direction: 'rtl' }}>
                <div className="space-y-2 text-right">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="text-xl font-black text-slate-950">{selectedDetailItem.name}</h3>
                    <span className="bg-orange-50 text-orange-700 font-extrabold px-3 py-1 rounded-xl text-xs border border-orange-100 font-mono shrink-0">
                      {selectedDetailItem.price.toLocaleString('fa-IR')} تومان
                    </span>
                  </div>
                  <p className="text-slate-500 text-xs leading-relaxed">{selectedDetailItem.description}</p>
                </div>

                {/* Dynamic tags / ingredients */}
                <div className="space-y-2 pt-2 border-t border-slate-100 text-right">
                  <span className="text-[10px] text-slate-400 font-extrabold block">ویژگی‌ها و محتویات استاندارد:</span>
                  <div className="flex flex-wrap gap-1.5 justify-start">
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-1 rounded-lg">🍗 مرغ کشتار روز گرم</span>
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-1 rounded-lg">🌿 ادویه‌جات ارگانیک دست‌ساز</span>
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-1 rounded-lg">🔥 پخت تخصصی زغالی</span>
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-1 rounded-lg">⏱️ آماده‌سازی زیر ۱۵ دقیقه</span>
                  </div>
                </div>

                {/* Customizations Section */}
                {selectedDetailItem.isAvailable && (
                  <div className="space-y-4 pt-3 border-t border-slate-100 text-right">
                    {/* Roasted Options */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-extrabold block">۱. درجه برشتگی پاچینی (انتخابی):</label>
                      <div className="flex gap-2">
                        {['معمولی', 'بسیار برشته و ترد', 'آبدار و مغزپخت'].map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setCustomRoasted(option)}
                            className={`flex-1 py-1.5 px-2 text-[10px] font-bold rounded-lg border transition-all cursor-pointer border-solid ${
                              customRoasted === option
                                ? 'bg-orange-50 border-orange-500 text-orange-700 font-black'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Extra Addons Options */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-extrabold block">۲. چاشنی و مخلفات دلخواه شما:</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'sauce', label: 'سس سیر دست‌ساز اضافه' },
                          { id: 'bread', label: 'نان اضافه داغ' },
                          { id: 'sesame', label: 'کنجد زغالی فراوان روی مرغ' },
                          { id: 'potato', label: 'سیب‌زمینی برشته اضافه' }
                        ].map((addon) => {
                          const isSelected = customAddons.includes(addon.label);
                          return (
                            <button
                              key={addon.id}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setCustomAddons(customAddons.filter(a => a !== addon.label));
                                } else {
                                  setCustomAddons([...customAddons, addon.label]);
                                }
                              }}
                              className={`py-1.5 px-3 text-[10px] font-bold rounded-lg border text-right transition-all cursor-pointer flex items-center justify-between border-solid ${
                                isSelected
                                  ? 'bg-orange-50 border-orange-500 text-orange-700 font-black'
                                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <span>{addon.label}</span>
                              <span className="text-[9px] text-slate-400">{isSelected ? '✓' : '+'}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Chef Notes */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 font-extrabold block">۳. یادداشت ویژه برای سرآشپز اتراق (سس تند نباشد و...):</label>
                      <input
                        type="text"
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-[10px] font-medium outline-none transition-all focus:ring-1 focus:ring-orange-200"
                        placeholder="مثال: سس تند نباشد، پیاز خام نگذارید، بدون جعفری و..."
                      />
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  {selectedDetailItem.isAvailable ? (
                    <>
                      <div className="text-slate-500 text-xs font-bold text-right">
                        آماده ثبت در سبد خرید آنلاین
                      </div>
                      <button
                        onClick={() => {
                          const addonsStr = customAddons.length > 0 ? ` [${customAddons.join('، ')}]` : '';
                          const notesStr = customNotes.trim() ? ` (یادداشت: ${customNotes.trim()})` : '';
                          const roastedStr = customRoasted !== 'معمولی' ? ` (${customRoasted})` : '';
                          const customItemName = `${selectedDetailItem.name}${roastedStr}${addonsStr}${notesStr}`;
                          
                          const customizedItem: MenuItem = {
                            ...selectedDetailItem,
                            id: `${selectedDetailItem.id}-${customRoasted}-${customAddons.join('-')}-${customNotes.trim()}`,
                            name: customItemName
                          };

                          addToCart(customizedItem);
                          setSelectedDetailItem(null);
                        }}
                        className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 shadow-lg shadow-orange-600/10 active:scale-95 border-none"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        <span>افزودن با سفارش سفارشی</span>
                      </button>
                    </>
                  ) : (
                    <div className="w-full text-center py-2 text-slate-400 font-bold bg-slate-50 rounded-xl border border-slate-100 text-xs">
                      این آیتم در حال حاضر به اتمام رسیده است.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Order History Tracker */}
      <AnimatePresence>
        {showOrderHistory && currentUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOrderHistory(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
            />

            {/* History Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 max-w-2xl w-full relative z-10 flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-150 flex items-center justify-between bg-slate-50" style={{ direction: 'rtl' }}>
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-orange-100 text-orange-700 rounded-xl">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="text-right">
                    <h3 className="font-black text-sm text-slate-900">سفارش‌ها و وضعیت پیگیری</h3>
                    <p className="text-[10px] text-slate-400">پیگیری زنده وضعیت فاکتورها در آشپزخانه اتراق</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowOrderHistory(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content List */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1" style={{ direction: 'rtl' }}>
                {orders.filter(o => o.customerId === currentUser.id || o.customerPhone === currentUser.phone).length === 0 ? (
                  <div className="text-center py-16 space-y-3">
                    <span className="text-4xl">🧾</span>
                    <p className="text-slate-500 font-bold text-xs">تاکنون سفارشی از سمت شما ثبت نشده است.</p>
                    <p className="text-slate-400 text-[10px] max-w-xs mx-auto leading-relaxed">
                      به محض اینکه اولین سفارش خود را ثبت کنید (یا فاکتوری با شماره همراه شما ثبت شود)، سابقه و پیگیری زنده آن در این بخش ظاهر خواهد شد.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {orders
                      .filter(o => o.customerId === currentUser.id || o.customerPhone === currentUser.phone)
                      .map((order) => {
                        // Status timeline tracking details
                        const steps = [
                          { id: 'pending', label: '⏳ در انتظار تایید', desc: 'سفارش در صف تایید مدیر' },
                          { id: 'preparing', label: '👨‍🍳 در حال آماده‌سازی', desc: 'پاچینی در حال پخت زغالی' },
                          { id: 'sent', label: '🛵 تحویل به پیک', desc: 'پیک موتوری در راه ساری' },
                          { id: 'completed', label: '✅ تحویل شده', desc: 'سفارش با موفقیت تحویل شد' }
                        ];

                        const currentStepIndex = steps.findIndex(s => s.id === order.status);
                        const isCancelled = order.status === 'cancelled';

                        return (
                          <div key={order.id} className="p-5 rounded-2xl border border-slate-150 bg-slate-50/30 hover:bg-slate-50 transition-colors space-y-4 text-right">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-150 pb-3">
                              <div>
                                <span className="text-[10px] bg-slate-150 text-slate-700 font-black px-2 py-0.5 rounded-md font-mono">{order.orderNumber}</span>
                                <span className="text-[10px] text-slate-400 mr-2 font-mono">{order.createdAt}</span>
                              </div>
                              <div className="font-black text-xs text-slate-950">
                                کل فاکتور: <span className="text-orange-600">{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
                              </div>
                            </div>

                            {/* Items ordered snippet */}
                            <div className="text-[11px] text-slate-600 flex flex-wrap gap-2 items-center">
                              <span className="text-slate-400 font-bold">اقلام سفارش:</span>
                              {order.items.map((it, i) => (
                                <span key={i} className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg font-bold">
                                  {it.name} ({it.quantity.toLocaleString('fa-IR')}x)
                                </span>
                              ))}
                            </div>

                            {/* Status timeline progress visual */}
                            {isCancelled ? (
                              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl border border-red-200 font-semibold flex items-center gap-1.5">
                                <span>❌ این سفارش به دلایل فنی یا اتمام موجودی لغو گردید. لطفاً جهت بازگشت وجه یا پیگیری با شماره تلفن {settings.phone} تماس بگیرید.</span>
                              </div>
                            ) : (
                              <div className="pt-2 space-y-4">
                                <div className="relative flex justify-between items-center w-full">
                                  {/* Connecting lines */}
                                  <div className="absolute top-3 left-6 right-6 h-0.5 bg-slate-200 -z-0">
                                    <div 
                                      className="h-full bg-gradient-to-l from-orange-500 to-amber-400 transition-all duration-500" 
                                      style={{ width: `${currentStepIndex >= 0 ? (currentStepIndex / (steps.length - 1)) * 100 : 0}%` }}
                                    ></div>
                                  </div>

                                  {steps.map((st, sIdx) => {
                                    const isDone = sIdx <= currentStepIndex;
                                    const isActive = sIdx === currentStepIndex;

                                    return (
                                      <div key={st.id} className="relative z-10 flex flex-col items-center">
                                        <div 
                                          className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all font-bold text-[10px] ${
                                            isDone 
                                              ? 'bg-orange-600 border-orange-600 text-white shadow-md shadow-orange-600/20' 
                                              : 'bg-white border-slate-200 text-slate-400'
                                          } ${isActive ? 'ring-4 ring-orange-100 animate-pulse scale-110' : ''}`}
                                        >
                                          {isDone ? '✓' : sIdx + 1}
                                        </div>
                                        <span className={`text-[9px] font-black mt-1 ${isActive ? 'text-orange-600' : isDone ? 'text-slate-800' : 'text-slate-400'}`}>
                                          {st.label.replace(/⏳ |👨‍🍳 |🛵 |✅ /, '')}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>

                                {/* Helper text block based on current status */}
                                <div className="bg-orange-50/50 border border-orange-100/60 p-3 rounded-xl text-[10px] text-orange-800">
                                  <span className="font-extrabold block mb-0.5">💬 آخرین پیام سیستم:</span>
                                  <span>{steps[Math.max(0, currentStepIndex)]?.desc}</span>
                                </div>
                              </div>
                            )}

                            {/* Past order Rating & Feedback system */}
                            {order.status === 'completed' && (
                              <div className="pt-3 border-t border-dashed border-slate-200 mt-3 space-y-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-slate-400 font-extrabold flex items-center gap-1">
                                    ⭐ ثبت امتیاز و کیفیت غذا:
                                  </span>
                                  <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={star}
                                        type="button"
                                        onClick={() => {
                                          setOrders(prev => prev.map(o => o.id === order.id ? { ...o, rating: star } : o));
                                        }}
                                        className="text-amber-400 hover:scale-120 transition-transform cursor-pointer text-base bg-transparent border-none p-0"
                                      >
                                        {star <= (order.rating || 0) ? '★' : '☆'}
                                      </button>
                                    ))}
                                  </div>
                                  {(order.rating || 0) > 0 && (
                                    <span className="text-[9px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-lg border border-amber-100 font-extrabold">
                                      امتیاز شما: {(order.rating || 0).toLocaleString('fa-IR')} از ۵
                                    </span>
                                  )}
                                </div>

                                {order.rating && !order.feedback && (
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={activeFeedbackComments[order.id] || ''}
                                      onChange={(e) => setActiveFeedbackComments({ ...activeFeedbackComments, [order.id]: e.target.value })}
                                      className="flex-1 bg-white border border-slate-250 focus:border-orange-500 rounded-xl py-1.5 px-3 text-[10px] font-medium outline-none"
                                      placeholder="مثال: مرغ‌ها بسیار برشته و خوش‌طعم بودند، پیک هم سریع رسید..."
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const comment = activeFeedbackComments[order.id] || '';
                                        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, feedback: comment } : o));
                                        alert('مشتری گرامی، دیدگاه شما ثبت گردید و در داشبورد مدیریت قرار گرفت. سپاس از شما! ❤️');
                                      }}
                                      className="px-4 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-black text-[10px] rounded-xl cursor-pointer border-none"
                                    >
                                      ثبت دیدگاه
                                    </button>
                                  </div>
                                )}

                                {order.feedback && (
                                  <div className="bg-slate-100/70 p-2.5 rounded-xl border border-slate-200 text-[10px] text-slate-600 leading-relaxed font-medium">
                                    <span className="font-extrabold text-slate-800 block mb-0.5">💬 دیدگاه ثبت شده شما:</span>
                                    <span>{order.feedback}</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-150 text-center text-[10px] text-slate-400">
                <span>وضعیت‌های سفارش به صورت کاملاً زنده همگام‌سازی می‌شوند.</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CUSTOMER PROFILE & ADDRESSES MODAL */}
      <AnimatePresence>
        {showProfileModal && currentUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfileModal(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
            />

            {/* Profile Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 max-w-lg w-full relative z-10 flex flex-col max-h-[90vh]"
              style={{ direction: 'rtl' }}
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-150 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-sky-100 text-sky-700 rounded-xl">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div className="text-right">
                    <h3 className="font-black text-sm text-slate-900">تنظیمات حساب کاربری و مدیریت آدرس‌ها</h3>
                    <p className="text-[10px] text-slate-400">ویرایش مشخصات شخصی و افزودن چند آدرس جهت ارسال با پیک</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveProfile} className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="space-y-4 text-right">
                  {/* Name field */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-600">نام و نام خانوادگی: *</label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-sky-500 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-sky-200 font-bold transition-all"
                      placeholder="مثال: سینا محمدی"
                    />
                  </div>

                  {/* Phone field */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-600">شماره تلفن همراه (تطبیق فاکتورها): *</label>
                    <input
                      type="text"
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-sky-500 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-sky-200 font-mono font-bold text-right transition-all"
                      placeholder="مثال: 09112223344"
                    />
                    <span className="block text-[9px] text-slate-400 leading-relaxed">
                      💡 تلفن همراه شما برای ورود به حساب و تطبیق فاکتورهای تلفنی/حضوری قبلی شما استفاده می‌شود.
                    </span>
                  </div>

                  {/* Primary Address */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-slate-600">نشانی اصلی (آدرس پیش‌فرض جهت ارسال):</label>
                    <textarea
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-sky-500 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-sky-200 font-medium transition-all"
                      placeholder="مثال: ساری، خیابان قارن، کوچه ارم، پلاک ۱۰"
                      rows={2}
                    />
                  </div>

                  {/* Multi-address feature */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="block text-[11px] font-extrabold text-slate-800">نشانی‌های فرعی و دیگر محل‌های تحویل:</label>
                      <span className="bg-sky-50 text-sky-700 font-bold px-2 py-0.5 rounded-lg text-[9px] border border-sky-100 font-mono">
                        {profileAddresses.length.toLocaleString('fa-IR')} آدرس اضافی
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newAddressInput}
                        onChange={(e) => setNewAddressInput(e.target.value)}
                        className="flex-1 bg-slate-50 border border-slate-200 focus:border-sky-500 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-sky-200 font-medium transition-all"
                        placeholder="آدرس جدید (مثال: محل کار، خانه پدری، باغ...)"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newAddressInput.trim()) return;
                          setProfileAddresses(prev => [...prev, newAddressInput.trim()]);
                          setNewAddressInput('');
                        }}
                        className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap active:scale-95 border-none"
                      >
                        + افزودن آدرس
                      </button>
                    </div>

                    {/* Display existing extra addresses */}
                    {profileAddresses.length > 0 ? (
                      <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                        {profileAddresses.map((addr, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-xl border border-slate-150 text-[11px] gap-3"
                          >
                            <span className="text-slate-700 font-medium text-right line-clamp-2">
                              📍 {addr}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileAddresses(prev => prev.filter((_, i) => i !== idx));
                              }}
                              className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-all cursor-pointer shrink-0 border-none bg-transparent"
                              title="حذف این آدرس"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400 text-center py-2 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        آدرس اضافی ثبت نشده است. می‌توانید نشانی‌های پرکاربرد دیگر را اضافه کنید.
                      </p>
                    )}
                  </div>
                </div>

                {/* Submit buttons */}
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-xl text-xs cursor-pointer transition-colors bg-transparent"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs cursor-pointer flex items-center gap-1 shadow-lg shadow-sky-600/10 transition-all active:scale-95 border-none"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>ثبت و ذخیره نهایی مشخصات</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CSS Styling for printer invoice simulation */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .printable-invoice, .printable-invoice * {
            visibility: visible;
          }
          .printable-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-12 px-4 border-t border-slate-900 mt-auto no-print">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-right">
            <h3 className="text-white font-black text-base">{settings.name}</h3>
            <p className="text-xs text-slate-500">طعم اصیل پاچینی بریان و غذاهای مرغ کرانچی در ساری</p>
          </div>
          
          <div className="flex flex-col items-center gap-2">
            {currentUser ? (
              <span className="text-[11px] text-slate-400">
                حساب کاربری فعال: <span className="text-orange-500 font-bold">{currentUser.name}</span>
              </span>
            ) : (
              <button
                onClick={() => setShowAuthModalInPublic(true)}
                className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-orange-600/10 cursor-pointer"
              >
                <UserIcon className="w-4 h-4" />
                ورود یا ثبت‌نام مشتریان آنلاین
              </button>
            )}
            <span className="text-[10px] text-slate-600">پذیرش آنلاین، تلفنی و تحویل با پیک سریع در ساری</span>
          </div>
        </div>
        <div className="border-t border-slate-900 mt-8 pt-8 text-center text-[10px] text-slate-600">
          © {new Date().getFullYear()} {settings.name}. کلیه حقوق محفوظ است. پیاده‌سازی شده با ❤️ برای سینای عزیزم   .
        </div>
      </footer>
    </div>
  );
};
