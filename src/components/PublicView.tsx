/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Design System: Brand-extracted color palette
// Primary: #fe4e00 | Background: white/brand-light
// Typography: slate-900/slate-500 | Single accent: brand-primary
// No generic orange, no unrelated colors

import React, { useState, useEffect } from 'react';
import { MenuItem, StoreSettings, User, Order, Customer } from '../types';
import { 
  Search, Flame, MapPin, Phone, Clock, ShoppingBag, ShieldCheck, 
  ArrowLeft, Star, Heart, ShoppingCart, Trash2, Plus, Minus, 
  User as UserIcon, LogOut, CheckCircle, CreditCard, X, Printer, Check, FileText,
  Edit, UserCheck, Settings, Copy, Instagram, Send, Share2, Menu, MessageCircle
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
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
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  // Added item button text state
  const [addedItemId, setAddedItemId] = useState<string | null>(null);
  const [copiedOrder, setCopiedOrder] = useState(false);
  // Checkout progress steps
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'delivery'>('cart');

  // Cart toast state
  const [cartToast, setCartToast] = useState<string | null>(null);

  // Auto-dismiss cart toast after 2 seconds
  useEffect(() => {
    if (cartToast) {
      const timer = setTimeout(() => {
        setCartToast(null);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [cartToast]);

  // Reset checkout step to 'cart' when drawer is closed
  useEffect(() => {
    if (!isCartOpen) {
      setCheckoutStep('cart');
    }
  }, [isCartOpen]);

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
      setProfileAddresses(currentUser.addresses || []);
    } else {
      setProfileAddresses([]);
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
    const savedUsersStr = localStorage.getItem('beryoon_users');
    if (savedUsersStr) {
      try {
        const usersList: User[] = JSON.parse(savedUsersStr);
        const updatedUsersList = usersList.map(u => u.id === currentUser.id ? updatedUser : u);
        localStorage.setItem('beryoon_users', JSON.stringify(updatedUsersList));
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
    { id: 'roasted', name: 'برشته و زغالی (بریونی)' },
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
    const baseId = item.id.split('-')[0];
    setAddedItemId(baseId);
    setTimeout(() => {
      setAddedItemId(null);
    }, 1000);

    setCart(prev => {
      const existing = prev.find(i => i.menuItem.id === item.id);
      if (existing) {
        return prev.map(i => i.menuItem.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
    setCartToast(`✓ ${item.name} به سبد اضافه شد`);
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
  if (activeCoupon === 'BERYOON1405') {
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
      const savedUsersStr = localStorage.getItem('beryoon_users');
      if (savedUsersStr) {
        try {
          const usersList: User[] = JSON.parse(savedUsersStr);
          const updatedUsersList = usersList.map(u => u.id === currentUser.id ? updatedUser : u);
          localStorage.setItem('beryoon_users', JSON.stringify(updatedUsersList));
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

  // Check if total items in menu that are available is less than 5, or if any available item has dailyStock < 5
  const availableCount = menuItems.filter(item => item.isAvailable && (item.dailyStock === undefined || item.dailyStock > 0)).length;
  const isLowStock = availableCount < 5 || menuItems.some(item => item.isAvailable && item.dailyStock !== undefined && item.dailyStock > 0 && item.dailyStock < 5);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans relative" style={{ direction: 'rtl' }}>
      
      {/* Real Responsive Sticky Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-brand-primary/10 sticky top-0 z-50 no-print shadow-xs" style={{ direction: 'rtl' }}>
        <div className="w-full px-4 md:px-8 py-3 flex items-center justify-between">
          
          {/* Logo & Links (Desktop) / Hamburger & Logo (Mobile) */}
          <div className="flex items-center gap-3">
            {/* Hamburger Button (Mobile) */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 md:hidden rounded-lg hover:bg-brand-primary/5 text-slate-550 transition-colors border-none bg-transparent cursor-pointer"
              title="منو"
            >
              <div className="w-5 h-4 flex flex-col justify-between">
                <span className={`h-0.5 w-full bg-slate-700 rounded-sm transition-transform duration-200 ${isMobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`}></span>
                <span className={`h-0.5 w-full bg-slate-700 rounded-sm transition-opacity duration-200 ${isMobileMenuOpen ? 'opacity-0' : ''}`}></span>
                <span className={`h-0.5 w-full bg-slate-700 rounded-sm transition-transform duration-200 ${isMobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`}></span>
              </div>
            </button>
 
            {/* Brand Logo and Name */}
            <div 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
              className="flex items-center gap-2 cursor-pointer"
            >
              <div className="p-0.5 bg-gradient-to-tr from-brand-primary to-brand-secondary rounded-full shrink-0">
                <img
                  src={logo}
                  alt={settings.name}
                  className="w-8 h-8 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <span className="font-black text-slate-900 text-sm md:text-base tracking-tight">{settings.name}</span>
            </div>
 
            {/* Navigation Links (Desktop only) */}
            <div className="hidden md:flex items-center gap-6 mr-6 text-xs font-black text-slate-600">
              <button
                onClick={() => {
                  const element = document.getElementById('menu-section');
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-brand-primary transition-colors border-none bg-transparent cursor-pointer"
              >
                منوی غذاها
              </button>
              <button
                onClick={() => {
                  const element = document.getElementById('footer-section');
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-brand-primary transition-colors border-none bg-transparent cursor-pointer"
              >
                تماس با ما
              </button>
            </div>
          </div>
 
          {/* Actions & Profiles */}
          <div className="flex items-center gap-2.5">
            {/* User Profile / Login */}
            {currentUser ? (
              <div className="relative">
                {/* Backdrop Click Catcher when open */}
                {isProfileDropdownOpen && (
                  <div 
                    className="fixed inset-0 z-40 bg-transparent" 
                    onClick={() => setIsProfileDropdownOpen(false)}
                  />
                )}
                
                {/* Profile Circle Icon Button */}
                <button
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="relative z-50 w-9 h-9 rounded-full bg-brand-primary text-white flex items-center justify-center cursor-pointer border-none shadow-md shadow-brand-primary/15 hover:scale-[1.03] active:scale-[0.97] transition-all select-none focus:outline-none"
                  title={currentUser.name || 'حساب کاربری'}
                >
                  <UserIcon className="w-4.5 h-4.5" />
                </button>

                {/* Dropdown Menu Panel */}
                <AnimatePresence>
                  {isProfileDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      className="absolute left-0 mt-2 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden text-right py-1"
                      style={{ direction: 'rtl' }}
                    >
                      {/* Dropdown Header: Name & Phone */}
                      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 shrink-0">
                        <p className="font-black text-slate-900 text-xs">{currentUser.name || 'مشتری عزیز'}</p>
                        <p className="font-mono text-slate-400 text-[10px] mt-0.5 select-all">{currentUser.phone}</p>
                      </div>

                      {/* Loyalty Badge (if not admin) */}
                      {currentUser.role !== 'admin' && (
                        <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-2 bg-amber-50/40 shrink-0">
                          <span className="text-[10px] text-slate-500 font-bold">باشگاه وفاداری:</span>
                          <span className="bg-amber-100 text-amber-800 font-black px-2.5 py-0.5 rounded-lg text-[10px] flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
                            {currentUser.loyaltyPoints ? currentUser.loyaltyPoints.toLocaleString('fa-IR') : '۰'} امتیاز
                          </span>
                        </div>
                      )}

                      {/* Menu Actions */}
                      <div className="py-1">
                        {currentUser.role === 'admin' && (
                          <button
                            onClick={() => {
                              onEnterAdmin();
                              setIsProfileDropdownOpen(false);
                            }}
                            className="w-full text-right px-4 py-2.5 hover:bg-slate-50 text-slate-700 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                          >
                            <Settings className="w-4 h-4 text-brand-primary shrink-0" />
                            <span>پنل مدیریت سیستم</span>
                          </button>
                        )}

                        {currentUser.role !== 'admin' && (
                          <>
                            <button
                              onClick={() => {
                                setShowOrderHistory(true);
                                setIsProfileDropdownOpen(false);
                              }}
                              className="w-full text-right px-4 py-2.5 hover:bg-slate-50 text-slate-700 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                            >
                              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                              <span>سفارشات من</span>
                            </button>

                            <button
                              onClick={() => {
                                setShowProfileModal(true);
                                setIsProfileDropdownOpen(false);
                              }}
                              className="w-full text-right px-4 py-2.5 hover:bg-slate-50 text-slate-700 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                            >
                              <Settings className="w-4 h-4 text-slate-400 shrink-0" />
                              <span>آدرس‌ها و تنظیمات</span>
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => {
                            setCurrentUser(null);
                            setIsProfileDropdownOpen(false);
                          }}
                          className="w-full text-right px-4 py-2.5 hover:bg-red-50 text-red-600 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer border-t border-slate-100"
                        >
                          <LogOut className="w-4 h-4 text-red-500 shrink-0" />
                          <span>خروج از حساب</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModalInPublic(true)}
                className="bg-brand-primary hover:bg-brand-primary/95 text-white text-xs font-black py-2 px-4 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer border-none shadow-md shadow-brand-primary/10"
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden sm:inline">ورود / عضویت مشتریان</span>
              </button>
            )}
 
            {/* Shopping Cart Badge Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 bg-brand-light hover:bg-brand-light/85 text-brand-primary rounded-xl transition-all border-none bg-transparent cursor-pointer flex items-center justify-center gap-1"
              title="سبد خرید"
            >
              <ShoppingCart className="w-4.5 h-4.5" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-red-600 text-white text-[9px] font-mono font-black rounded-full flex items-center justify-center ring-2 ring-white animate-scale-in">
                  {cart.reduce((acc, curr) => acc + curr.quantity, 0).toLocaleString('fa-IR')}
                </span>
              )}
            </button>
          </div>
        </div>
 
        {/* Mobile menu slider/drawer links */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-slate-100 bg-white px-4 py-3 flex flex-col gap-3.5 text-xs font-black text-slate-600"
            >
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  const element = document.getElementById('menu-section');
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-brand-primary text-right py-1 border-none bg-transparent cursor-pointer"
              >
                منوی غذاها
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  const element = document.getElementById('footer-section');
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-brand-primary text-right py-1 border-none bg-transparent cursor-pointer"
              >
                تماس با ما
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Header Section */}
      <div className="relative w-full bg-gradient-to-t from-brand-dark via-brand-dark/95 to-brand-dark/85 text-white py-20 md:py-32 overflow-hidden px-4 no-print flex flex-col items-center justify-center">
        {/* Abstract design blobs/overlays to mimic a high-end photo background feel */}
        <div className="absolute inset-0 bg-radial-gradient from-transparent via-brand-dark/80 to-brand-dark/95 mix-blend-multiply opacity-90"></div>
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-primary/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-brand-secondary/10 rounded-full blur-3xl -ml-48 -mb-48"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-8 flex flex-col items-center">
          
          {/* Logo container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, type: 'spring' }}
            className="flex justify-center"
          >
            <div className="relative p-1 bg-gradient-to-tr from-brand-primary to-brand-secondary rounded-full shadow-2xl shadow-brand-primary/20">
              <img
                src={logo}
                alt="لوگوی اتراق"
                className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-2 border-brand-dark"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>

          {/* Slogan */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-1.5 bg-brand-primary/15 border border-brand-primary/30 text-brand-primary px-3.5 py-1.5 rounded-full text-xs font-black tracking-wide"
          >
            <Star className="w-3.5 h-3.5 fill-brand-primary" />
            <span>بهترین بریونی زغالی و مرغ سوخاری ساری</span>
          </motion.div>
 
          {/* Large Main Title */}
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl md:text-6xl font-black tracking-tight leading-tight max-w-3xl"
          >
            بهترین مرغ بریون ساری
          </motion.h1>
 
          {/* Subtitle */}
          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-slate-300 max-w-2xl mx-auto text-xs md:text-base leading-relaxed font-medium"
          >
            تازه‌ترین مرغ روز، پخته روی زغال طبیعی — آماده تحویل در ساری
          </motion.p>
 
          {/* SINGLE STRONG CTA */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="w-full max-w-sm"
          >
            <button
              onClick={() => {
                const element = document.getElementById('menu-section');
                if (element) {
                  element.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="w-full py-4 px-8 bg-gradient-to-l from-brand-primary to-brand-secondary hover:brightness-110 text-slate-950 font-black text-xs md:text-sm rounded-2xl transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl shadow-brand-primary/30 hover:scale-[1.03] active:scale-97 border-none"
            >
              <ShoppingCart className="w-5 h-5 text-slate-950 shrink-0" />
              <span>سفارش آنلاین و مشاهده منوی غذاها</span>
            </button>
          </motion.div>

          {/* Small Store Status Bar below CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="inline-flex items-center gap-2 bg-slate-900/60 backdrop-blur-xs border border-white/10 px-4 py-2 rounded-full text-[11px] font-bold text-slate-200 shadow-lg"
          >
            {settings.isStoreOpen ? (
              <>
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>امروز باز است (ساعت کاری: {settings.workingHours})</span>
              </>
            ) : (
              <>
                <span className="flex h-2 w-2 rounded-full bg-red-500"></span>
                <span>فعلاً تعطیل است</span>
              </>
            )}
          </motion.div>

          {/* Trust Builders Badges below everything */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="flex flex-row flex-wrap items-center justify-center gap-3 md:gap-6 text-slate-300 font-extrabold text-[10px] md:text-xs pt-4 w-full"
          >
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <span>🐔</span>
              <span>مرغ کشتار روز</span>
            </div>
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <span>🔥</span>
              <span>پخت زغالی تخصصی</span>
            </div>
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              <span>🛵</span>
              <span>تحویل داغ در ساری</span>
            </div>
          </motion.div>

        </div>
      </div>

      {/* Main Container - Food Menu Catalog */}
      <div id="menu-section" className="max-w-6xl mx-auto px-4 py-12 flex-1 w-full space-y-8 no-print">
        
        {/* Intelligent Inventory & Status Notification Banner */}
        {settings.isStoreOpen === false ? (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-3xl p-5 text-right flex flex-col md:flex-row items-center gap-4 shadow-xs"
          >
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center shrink-0">
              <Phone className="w-6 h-6 text-red-600 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-sm text-red-950">سفارشگیری آنلاین فعلاً متوقف است. برای پیشسفارش با ما تماس بگیرید</h4>
              <p className="text-xs text-red-700 leading-relaxed font-black font-mono">
                📞 شماره تماس مستقیم: {settings.phone}
              </p>
            </div>
          </motion.div>
        ) : isLowStock ? (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-amber-50 border border-amber-200 rounded-3xl p-5 text-right flex flex-col md:flex-row items-center gap-4 shadow-xs"
          >
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6 text-amber-600 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-sm text-amber-950">🔥 ظرفیت پذیرش سفارش محدود است!</h4>
              <p className="text-xs text-amber-700 leading-relaxed font-bold">
                همین حالا سفارش خود را ثبت کنید تا طعم پچینی داغ ساری را از دست ندهید!
              </p>
            </div>
          </motion.div>
        ) : null}

        {/* Title & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-black flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-orange-600" />
              منوی محصولات بریونی اتراق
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
            {filteredItems.map((item) => {
              const cartQty = cart.reduce((sum, i) => (i.menuItem.id === item.id || i.menuItem.id.startsWith(item.id + '-')) ? sum + i.quantity : sum, 0);

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={item.isAvailable ? { scale: 1.02, y: -4, transition: { duration: 0.2 } } : {}}
                  onClick={() => item.isAvailable && setSelectedDetailItem(item)}
                  className={`bg-white rounded-3xl border border-slate-200/60 overflow-hidden shadow-xs hover:shadow-xl hover:border-slate-300/80 transition-all flex flex-col group relative ${item.isAvailable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                >
                  {/* Out of stock overlay */}
                  {!item.isAvailable && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center z-20 rounded-3xl select-none">
                      <div className="bg-red-600/95 text-white text-[11px] font-black uppercase py-2 px-8 rounded-full shadow-lg border border-red-500/30 tracking-wider rotate-[-5deg] scale-110 flex items-center gap-1.5 animate-pulse">
                        <span className="text-sm">🚫</span>
                        <span>موجودی تمام شد</span>
                      </div>
                    </div>
                  )}

                  {/* Cart Quantity Badge */}
                  {cartQty > 0 && (
                    <span className="absolute top-3 left-12 z-10 bg-emerald-600 text-white text-[10px] font-black px-2.5 py-1.5 rounded-full flex items-center gap-1 shadow-md border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                      <span>{cartQty.toLocaleString('fa-IR')} عدد در سبد</span>
                    </span>
                  )}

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

                  {/* Simulated appetising abstract container background / Real image rendering */}
                  <div className="h-44 bg-gradient-to-br from-orange-400/10 via-yellow-400/5 to-slate-100 flex items-center justify-center border-b border-slate-100 group-hover:from-orange-400/15 transition-all overflow-hidden relative">
                    {item.imageUrl || item.image ? (
                      <img
                        src={item.imageUrl || item.image}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="text-center space-y-2">
                        <span className="text-3xl">🍗</span>
                        <p className="text-[10px] font-mono tracking-wider text-orange-600/60 uppercase font-black">BERYOON OTRAGH</p>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5 text-right">
                      <h3 className="font-bold text-slate-900 group-hover:text-orange-600 transition-colors text-base">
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

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="text-right flex sm:flex-col justify-between items-center sm:items-start w-full sm:w-auto">
                        <span className="text-slate-400 text-[10px] block font-bold">قیمت محصول</span>
                        <span className="text-slate-950 font-black text-base sm:text-lg">
                          {item.price.toLocaleString('fa-IR')} <span className="text-xs font-bold text-orange-600">تومان</span>
                        </span>
                      </div>

                      <div className="w-full sm:w-auto">
                        {item.isAvailable ? (
                          addedItemId === item.id ? (
                            <span className="w-full sm:w-auto justify-center px-3.5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/10 select-none">
                              <Check className="w-3.5 h-3.5" />
                              اضافه شد
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(item);
                              }}
                              className="w-full sm:w-auto justify-center px-3.5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-orange-600/10 hover:shadow-orange-600/20 active:scale-95 border-none"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              افزودن به سبد
                            </button>
                          )
                        ) : (
                          <span className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold border border-slate-200 select-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                            ناموجود موقت
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}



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

      {/* Full-screen Modal Checkout */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 no-print flex items-center justify-center p-0 md:p-6">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            ></motion.div>

            {/* Modal Box */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-4xl bg-white h-full md:h-[90vh] md:rounded-3xl shadow-2xl flex flex-col z-10 overflow-hidden border border-slate-100"
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white shrink-0" style={{ direction: 'rtl' }}>
                <h3 className="font-black text-xl text-slate-900">سبد خرید</h3>
                
                <button 
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all cursor-pointer border-none bg-transparent"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Progress Bar and Steps */}
              {cart.length > 0 && (
                <div className="px-6 py-4 bg-white border-b border-slate-100 shrink-0">
                  <div className="relative flex items-center justify-between w-full max-w-xs mx-auto py-1 no-print" style={{ direction: 'rtl' }}>
                    
                    {/* Line between 1 and 2 */}
                    <div className="absolute top-[16px] right-[15%] left-[15%] h-[2px] z-0 bg-slate-200">
                      <div className={`h-full transition-all duration-300 bg-brand-primary ${
                        checkoutStep === 'delivery' ? 'w-full' : 'w-0'
                      }`}></div>
                    </div>

                    {/* Step 1 Circle */}
                    <button 
                      type="button"
                      onClick={() => setCheckoutStep('cart')}
                      className="relative z-10 flex flex-col items-center gap-1.5 focus:outline-none border-none bg-transparent cursor-pointer group"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                        checkoutStep === 'cart' || checkoutStep === 'delivery'
                          ? 'bg-brand-primary text-white' 
                          : 'bg-white border-2 border-slate-200 text-slate-400'
                      }`}>
                        ۱
                      </div>
                      <span className="text-[10px] text-slate-400 font-bold">سبد خرید</span>
                    </button>

                    {/* Step 2 Circle */}
                    <button 
                      type="button"
                      onClick={() => cart.length > 0 && setCheckoutStep('delivery')}
                      disabled={cart.length === 0}
                      className="relative z-10 flex flex-col items-center gap-1.5 focus:outline-none border-none bg-transparent cursor-pointer group"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                        checkoutStep === 'delivery' 
                          ? 'bg-brand-primary text-white' 
                          : 'bg-white border-2 border-slate-200 text-slate-400'
                      }`}>
                        ۲
                      </div>
                      <span className="text-[10px] text-slate-400 font-bold">تحویل و پرداخت</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Items / Forms List container */}
              <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
                {cart.length === 0 ? (
                  <div className="flex-1 h-64 flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <span className="text-5xl">🛒</span>
                    <h4 className="font-bold text-slate-800 text-sm">سبد خرید شما در حال حاضر خالی است</h4>
                    <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                      از میان گزینه‌های خوشمزه و داغ منوی بریونی اتراق، گزینه‌های مورد علاقه خود را انتخاب کرده و به سبد خرید اضافه کنید.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Content Section - Left Side on Desktop (2/3 width) */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* STEP 1: CART OVERVIEW */}
                    {checkoutStep === 'cart' && (
                      <div className="space-y-4">
                        <div className="flex flex-col">
                          <h4 className="font-black text-xs text-slate-800 border-r-2 border-orange-500 pr-2 mb-3">اقلام سفارش</h4>
                          <div className="bg-white rounded-2xl overflow-hidden border border-slate-100 divide-y divide-slate-100">
                            {cart.map((item, idx) => (
                              <div 
                                key={item.menuItem.id} 
                                className={`flex items-center justify-between gap-4 p-4 bg-white ${
                                  idx === cart.length - 1 ? 'border-b-0' : 'border-b border-slate-100'
                                }`}
                              >
                                <div className="space-y-1 text-right flex-1 min-w-0">
                                  <h4 className="font-bold text-slate-900 text-sm truncate">{item.menuItem.name}</h4>
                                  <div className="text-xs text-slate-400">
                                    قیمت واحد: {item.menuItem.price.toLocaleString('fa-IR')} تومان
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => updateCartQty(item.menuItem.id, item.quantity - 1)}
                                      className="w-7 h-7 rounded-full bg-white border border-slate-200 hover:border-orange-500 hover:text-orange-600 text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90 p-0"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="w-5 text-center text-xs font-black font-mono text-slate-800">
                                      {item.quantity.toLocaleString('fa-IR')}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => updateCartQty(item.menuItem.id, item.quantity + 1)}
                                      className="w-7 h-7 rounded-full bg-white border border-slate-200 hover:border-orange-500 hover:text-orange-600 text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90 p-0"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeFromCart(item.menuItem.id)}
                                    className="p-1 rounded-md text-slate-300 hover:text-red-500 transition-colors cursor-pointer border-none bg-transparent"
                                    title="حذف از سبد"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Loyalty & Free Delivery Progress Bar */}
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-900">🏆 آفر ارسال رایگان بریونی</span>
                            <span className="font-bold text-orange-600 font-mono text-[11px]">
                              {isFreeDelivery ? 'فعال شد! 🎉' : `${(freeDeliveryThreshold - cartSubtotal).toLocaleString('fa-IR')} تومان دیگر`}
                            </span>
                          </div>
                          
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden relative">
                            <div 
                              className="h-full bg-orange-600 rounded-full transition-all duration-500" 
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
                          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-2 text-right">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm">🎁</span>
                                <span className="font-extrabold text-xs text-slate-900">صندوق وفاداری اتراق ساری</span>
                              </div>
                              <span className="bg-slate-100 text-slate-700 text-[10px] px-2.5 py-0.5 rounded-lg font-black font-mono">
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
                                  className="w-4 h-4 accent-orange-600 rounded cursor-pointer shrink-0"
                                />
                                <span className="text-[10px] font-black text-slate-900 leading-tight">
                                  کسر تخفیف امتیازی (حداکثر {maxRedeemablePoints.toLocaleString('fa-IR')} امتیاز = {(maxRedeemablePoints * 1000).toLocaleString('fa-IR')} تومان)
                                </span>
                              </label>
                            ) : (
                              <div className="text-[9px] text-slate-500 bg-slate-100 p-2 rounded-xl border border-dashed border-slate-200 font-bold">
                                با اولین ثبت سفارش، به ازای هر ۱۰ هزار تومان ۱ امتیاز وفاداری هدیه بگیرید!
                              </div>
                            )}
                          </div>
                        )}

                        {/* Coupon Promo Codes Box (No test codes listed) */}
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
                              placeholder="کد تخفیف را وارد کنید"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = promoInput.trim().toUpperCase();
                                if (trimmed === 'BERYOON1405' || trimmed === 'SARI_CITY' || trimmed === 'WELCOME_OTRAGH') {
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
                        </div>

                        {/* Invoice Summary */}
                        <div className="bg-slate-50 rounded-2xl p-4 space-y-3">
                          <div className="flex justify-between text-sm text-slate-500">
                            <span>جمع اقلام سبد:</span>
                            <span className="font-mono font-bold">{cartSubtotal.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          {cartPromoDiscount > 0 && (
                            <div className="flex justify-between text-sm text-emerald-600 font-bold">
                              <span>تخفیف کد ({activeCoupon}):</span>
                              <span className="font-mono">-{cartPromoDiscount.toLocaleString('fa-IR')} تومان</span>
                            </div>
                          )}
                          {cartLoyaltyDiscount > 0 && (
                            <div className="flex justify-between text-sm text-emerald-600 font-bold">
                              <span>تخفیف صندوق وفاداری:</span>
                              <span className="font-mono">-{cartLoyaltyDiscount.toLocaleString('fa-IR')} تومان</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm text-slate-500">
                            <span>مالیات و عوارض ({settings.taxPercent}٪):</span>
                            <span className="font-mono">{cartTax.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          <div className="flex justify-between text-sm text-slate-500">
                            <span>هزینه ارسال با پیک موتوری:</span>
                            <span className="font-mono">{cartDeliveryFee.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          <div className="flex justify-between items-center text-slate-900 font-black pt-3 border-t border-dashed border-slate-200 mt-2 text-base">
                            <span>مبلغ کل قابل پرداخت:</span>
                            <span className="font-mono text-orange-600 font-black">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STEP 2: DELIVERY & PAYMENT DETAILS */}
                    {checkoutStep === 'delivery' && (
                      <div className="space-y-6 text-right">
                        
                        {/* Section 1: Address & Notes */}
                        <div className="space-y-4">
                          <h4 className="font-black text-xs text-slate-900 flex items-center gap-1.5 border-r-2 border-brand-primary pr-2">
                            <MapPin className="w-4 h-4 text-brand-primary" />
                            آدرس و یادداشت تحویل
                          </h4>

                          {currentUser ? (
                            <div className="space-y-4">
                              {/* Saved Address Cards Selection */}
                              {(currentUser.address || (profileAddresses && profileAddresses.length > 0)) && (
                                <div className="space-y-1.5">
                                  <span className="block text-[10px] font-black text-slate-500">انتخاب از آدرس‌های ذخیره‌شده:</span>
                                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                                    {currentUser.address && (
                                      <button
                                        type="button"
                                        onClick={() => setDeliveryAddress(currentUser.address)}
                                        className={`w-full text-right p-3 rounded-xl text-xs border transition-all flex items-start gap-2 cursor-pointer ${
                                          deliveryAddress === currentUser.address
                                            ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-slate-900 font-black scale-[1.01]'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                                        }`}
                                      >
                                        <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${deliveryAddress === currentUser.address ? 'text-brand-primary' : 'text-slate-400'}`} />
                                        <div className="flex-1">
                                          <p className="font-black text-[9px] text-brand-primary">📍 آدرس اصلی حساب کاربری:</p>
                                          <p className="leading-relaxed mt-0.5">{currentUser.address}</p>
                                        </div>
                                      </button>
                                    )}
                                    {profileAddresses && profileAddresses.map((addr, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setDeliveryAddress(addr)}
                                        className={`w-full text-right p-3 rounded-xl text-xs border transition-all flex items-start gap-2 cursor-pointer ${
                                          deliveryAddress === addr
                                            ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-slate-900 font-black scale-[1.01]'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                                        }`}
                                      >
                                        <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${deliveryAddress === addr ? 'text-brand-primary' : 'text-slate-400'}`} />
                                        <div className="flex-1">
                                          <p className="font-black text-[9px] text-slate-500">📍 آدرس ذخیره شده {idx + 1}:</p>
                                          <p className="leading-relaxed mt-0.5">{addr}</p>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Add Address Inline */}
                              <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <label className="text-[10px] font-bold text-slate-600 block">افزودن و انتخاب آدرس جدید:</label>
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={newAddressInput}
                                    onChange={(e) => setNewAddressInput(e.target.value)}
                                    className="flex-1 bg-white border border-slate-200 focus:border-brand-primary rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:ring-1 focus:ring-brand-primary/20 font-medium"
                                    placeholder="خیابان، کوچه، پلاک، واحد..."
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (newAddressInput.trim()) {
                                        const updatedAddresses = [...profileAddresses, newAddressInput.trim()];
                                        setProfileAddresses(updatedAddresses);
                                        setDeliveryAddress(newAddressInput.trim());
                                        setNewAddressInput('');

                                        const storedUsers = localStorage.getItem('beryoon_users');
                                        if (storedUsers && currentUser) {
                                          try {
                                            const parsed: User[] = JSON.parse(storedUsers);
                                            const index = parsed.findIndex(u => u.id === currentUser.id);
                                            if (index !== -1) {
                                              parsed[index].addresses = updatedAddresses;
                                              localStorage.setItem('beryoon_users', JSON.stringify(parsed));
                                            }
                                          } catch (e) {
                                            console.error(e);
                                          }
                                        }
                                      }
                                    }}
                                    className="px-3.5 py-2 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs font-black transition-all cursor-pointer border-none"
                                  >
                                    ثبت
                                  </button>
                                </div>
                              </div>

                              {/* Delivery notes & explicit input */}
                              <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-700 block">نشانی دقیق نهایی برای ارسال پیک: *</label>
                                <textarea
                                  required
                                  value={deliveryAddress}
                                  onChange={(e) => setDeliveryAddress(e.target.value)}
                                  className="w-full bg-white border border-slate-200 focus:border-brand-primary rounded-2xl py-3 px-4 text-base md:text-sm outline-none font-medium h-20 resize-none transition-all focus:ring-1 focus:ring-brand-primary/20"
                                  placeholder="خیابان، کوچه، پلاک، واحد..."
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-700 block">یادداشت برای پیک یا آشپزخانه:</label>
                                <textarea
                                  value={orderNotes}
                                  onChange={(e) => setOrderNotes(e.target.value)}
                                  className="w-full bg-white border border-slate-200 focus:border-brand-primary rounded-2xl py-3 px-4 text-base md:text-sm outline-none font-medium h-20 resize-none transition-all focus:ring-1 focus:ring-brand-primary/20"
                                  placeholder="مثلاً: زنگ خراب است، قاشق چنگال نگذارید و..."
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 text-center space-y-4">
                              <p className="text-xs text-slate-600 font-bold leading-relaxed">
                                جهت تکمیل فرآیند آدرس‌دهی و خرید آنلاین، ابتدا باید وارد حساب خود شوید یا ثبت‌نام کنید.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsCartOpen(false);
                                  setShowAuthModalInPublic(true);
                                }}
                                className="py-2 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1 shadow-md shadow-brand-primary/10 border-none"
                              >
                                <UserIcon className="w-3.5 h-3.5" />
                                ورود یا عضویت سریع
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Section 2: Payment Method Selection */}
                        {currentUser && (
                          <div className="space-y-4 border-t border-slate-100 pt-5">
                            <h4 className="font-black text-xs text-slate-900 flex items-center gap-1.5 border-r-2 border-brand-primary pr-2">
                              <CreditCard className="w-4 h-4 text-brand-primary" />
                              روش پرداخت سفارش
                            </h4>

                            <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-600 block">انتخاب روش پرداخت سفارش: *</label>
                              <div className="grid grid-cols-3 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPaymentMethod('online')}
                                  className={`py-3 px-1 text-[10px] font-black rounded-xl border transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                    paymentMethod === 'online' 
                                      ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary font-black' 
                                      : 'bg-white border-slate-200 text-slate-550 hover:border-brand-primary hover:text-brand-primary'
                                  }`}
                                >
                                  <CreditCard className="w-4 h-4" />
                                  <span>درگاه آنلاین</span>
                                </button>
                                
                                <button
                                  type="button"
                                  onClick={() => setPaymentMethod('pos')}
                                  className={`py-3 px-1 text-[10px] font-black rounded-xl border transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                    paymentMethod === 'pos' 
                                      ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary font-black' 
                                      : 'bg-white border-slate-200 text-slate-550 hover:border-brand-primary hover:text-brand-primary'
                                  }`}
                                >
                                  <Printer className="w-4 h-4" />
                                  <span>کارت‌خوان پیک</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setPaymentMethod('cash')}
                                  className={`py-3 px-1 text-[10px] font-black rounded-xl border transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                    paymentMethod === 'cash' 
                                      ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary font-black' 
                                      : 'bg-white border-slate-200 text-slate-550 hover:border-brand-primary hover:text-brand-primary'
                                  }`}
                                >
                                  <Phone className="w-4 h-4" />
                                  <span>نقدی / پیک</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                    {/* Billing Panel - Right Side on Desktop (1/3 width, persistent background) */}
                    <div className="w-full lg:w-85 bg-slate-50 border-t lg:border-t-0 lg:border-r border-slate-150 p-6 flex flex-col justify-between shrink-0 overflow-y-auto">
                      
                      {/* Top Billing Details */}
                      <div className="space-y-5 text-right">
                        
                        {/* Title */}
                        <div className="flex items-center gap-1.5 border-b border-slate-200/60 pb-3">
                          <FileText className="w-4 h-4 text-brand-primary" />
                          <h4 className="font-black text-xs text-slate-900">خلاصه فاکتور خرید</h4>
                        </div>

                        {/* Loyalty Points Redemption Box */}
                        {currentUser && currentUser.role !== 'admin' && checkoutStep === 'cart' && (
                          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-extrabold text-[11px] text-slate-900">باشگاه وفاداری اتراق</span>
                              <span className="bg-slate-100 text-slate-700 text-[9px] px-2 py-0.5 rounded-lg font-black font-mono">
                                {userPoints.toLocaleString('fa-IR')} امتیاز
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 leading-relaxed">
                              کاهش هزینه فاکتور با کسر امتیاز (هر امتیاز = ۱,۰۰۰ تومان).
                            </p>
                            {userPoints > 0 ? (
                              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={useLoyaltyPoints}
                                  onChange={(e) => setUseLoyaltyPoints(e.target.checked)}
                                  className="w-3.5 h-3.5 accent-brand-primary rounded cursor-pointer shrink-0"
                                />
                                <span className="text-[10px] font-black text-slate-900">
                                  استفاده از تخفیف ({maxRedeemablePoints.toLocaleString('fa-IR')} امتیاز)
                                </span>
                              </label>
                            ) : (
                              <div className="text-[9px] text-slate-500 font-bold">
                                با ثبت اولین سفارش صاحب امتیاز وفاداری شوید!
                              </div>
                            )}
                          </div>
                        )}

                        {/* Coupon Promo Codes Box */}
                        {checkoutStep === 'cart' && (
                          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                            <span className="font-extrabold text-[11px] text-slate-900 block">🎫 ثبت کد تخفیف:</span>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={promoInput}
                                onChange={(e) => {
                                  setPromoInput(e.target.value.toUpperCase());
                                  setCouponError('');
                                  setCouponSuccess('');
                                }}
                                className="flex-1 bg-slate-50 border border-slate-200 focus:border-brand-primary rounded-xl py-1.5 px-2.5 text-xs font-mono outline-none uppercase font-bold text-center"
                                placeholder="کد تخفیف"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const trimmed = promoInput.trim().toUpperCase();
                                  if (trimmed === 'BERYOON1405' || trimmed === 'SARI_CITY' || trimmed === 'WELCOME_OTRAGH') {
                                    setActiveCoupon(trimmed);
                                    setCouponSuccess('کد ثبت شد! 🎉');
                                    setCouponError('');
                                  } else {
                                    setCouponError('کد نامعتبر ❌');
                                    setCouponSuccess('');
                                  }
                                }}
                                className="px-3 py-1.5 bg-brand-primary hover:bg-brand-primary/90 text-white font-black text-xs rounded-xl cursor-pointer border-none shrink-0"
                              >
                                اعمال
                              </button>
                            </div>
                            {couponError && <p className="text-[9px] text-red-650 font-bold">{couponError}</p>}
                            {couponSuccess && <p className="text-[9px] text-emerald-650 font-bold">{couponSuccess}</p>}
                          </div>
                        )}

                        {/* Invoice Breakdown */}
                        <div className="bg-slate-50 rounded-2xl p-4 space-y-3">
                          <div className="flex justify-between text-sm text-slate-500">
                            <span>جمع کل خرید:</span>
                            <span className="font-mono font-bold">{cartSubtotal.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          {cartPromoDiscount > 0 && (
                            <div className="flex justify-between text-sm text-emerald-600 font-bold">
                              <span>کد تخفیف ({activeCoupon}):</span>
                              <span className="font-mono">-{cartPromoDiscount.toLocaleString('fa-IR')} تومان</span>
                            </div>
                          )}
                          {cartLoyaltyDiscount > 0 && (
                            <div className="flex justify-between text-sm text-emerald-600 font-bold">
                              <span>تخفیف وفاداری:</span>
                              <span className="font-mono">-{cartLoyaltyDiscount.toLocaleString('fa-IR')} تومان</span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm text-slate-500">
                            <span>مالیات ({settings.taxPercent}٪):</span>
                            <span className="font-mono">{cartTax.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          <div className="flex justify-between text-sm text-slate-500">
                            <span>هزینه پیک موتوری:</span>
                            <span className="font-mono">{cartDeliveryFee.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          <div className="flex justify-between items-center text-slate-900 font-black pt-3 border-t border-dashed border-slate-200 mt-2 text-base">
                            <span>مبلغ نهایی پرداخت:</span>
                            <span className="font-mono text-brand-primary font-black">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Dynamic CTA Buttons */}
                      <div className="space-y-3 pt-6 border-t border-slate-200 mt-6 shrink-0">
                        {checkoutStep === 'cart' && (
                          <button
                            type="button"
                            onClick={() => setCheckoutStep('delivery')}
                            className="w-full h-14 bg-brand-primary hover:bg-brand-primary/90 text-white font-black text-sm rounded-2xl transition-all hover:scale-[1.01] active:scale-98 flex items-center justify-center gap-2 cursor-pointer border-none"
                          >
                            <span>ثبت اطلاعات تحویل و پرداخت</span>
                            <ArrowLeft className="w-5 h-5 text-white shrink-0 rotate-180" />
                          </button>
                        )}

                        {checkoutStep === 'delivery' && (
                          <div className="flex flex-col gap-2.5 w-full">
                            <button
                              type="button"
                              disabled={isPlacingOrder || (currentUser && !deliveryAddress.trim())}
                              onClick={handlePlaceOrder}
                              className="w-full h-14 bg-brand-primary hover:bg-brand-primary/90 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-sm rounded-2xl cursor-pointer transition-all hover:scale-[1.01] active:scale-98 border-none flex items-center justify-center gap-2"
                            >
                              <CheckCircle className="w-5 h-5" />
                              <span>
                                {isPlacingOrder ? 'در حال ارسال سفارش...' : `ثبت سفارش و پرداخت`}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setCheckoutStep('cart')}
                              className="w-full py-2 bg-transparent hover:bg-slate-100 text-slate-550 font-bold text-xs rounded-xl cursor-pointer transition-all border-none"
                            >
                              برگشت به سبد خرید
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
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
                <div className="text-center space-y-3 no-print">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                    <Check className="w-8 h-8 font-black" />
                  </div>
                  <h3 className="font-black text-base text-slate-900">سفارش شما با موفقیت دریافت شد!</h3>
                  
                  {/* Copy Order Number Button */}
                  <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                    <span>شماره فاکتور:</span>
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">{orderSuccessDetails.orderNumber}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(orderSuccessDetails.orderNumber);
                        setCopiedOrder(true);
                        setTimeout(() => setCopiedOrder(false), 2000);
                      }}
                      className="text-slate-500 hover:text-orange-600 font-extrabold flex items-center gap-1 transition-all cursor-pointer text-[10px] bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200"
                    >
                      <span>{copiedOrder ? 'کپی شد! ✓' : '📋 کپی شماره'}</span>
                    </button>
                  </div>

                  {/* Elegant Estimated Delivery Time Card */}
                  <div className="bg-orange-50/70 border border-orange-100 rounded-2xl p-3.5 space-y-1 text-right max-w-xs mx-auto">
                    <div className="flex items-center gap-1.5 text-orange-800 font-black text-xs">
                      <Clock className="w-4 h-4 text-orange-600 animate-pulse animate-duration-1000" />
                      <span>زمان تقریبی تحویل سفارش:</span>
                    </div>
                    <p className="text-[11px] text-orange-950 font-extrabold leading-relaxed">
                      بین ۳۵ تا ۵۰ دقیقه دیگر (پیک اتراق در راه است!) 🛵
                    </p>
                  </div>

                  {/* Live Order Tracking Action Button */}
                  <div className="max-w-xs mx-auto">
                    <a
                      href={`tel:${settings.phone}`}
                      className="w-full py-2.5 bg-gradient-to-l from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-black text-xs rounded-xl shadow-md shadow-orange-600/10 transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer no-underline"
                    >
                      <span className="flex items-center gap-1">
                        <span>🛵 پیگیری زنده سفارش</span>
                      </span>
                      <span className="text-[9px] text-orange-100 font-normal">کلیک برای تماس مستقیم با پشتیبانی و پیک</span>
                    </a>
                  </div>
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
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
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
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="bg-white rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl max-w-lg w-full relative z-10 max-h-[90vh] md:max-h-[85vh] flex flex-col"
            >
              {/* Mobile Swipe Handle */}
              <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto my-3 md:hidden shrink-0"></div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedDetailItem(null)}
                className="absolute top-3 left-3 md:top-4 md:left-4 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all cursor-pointer border-none bg-transparent z-20"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Body Content */}
              <div className="p-5 md:p-6 space-y-5 overflow-y-auto flex-1" style={{ direction: 'rtl' }}>
                
                {/* Product Image */}
                <div className="w-full h-48 md:h-56 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-100 via-orange-50 to-slate-200 relative shrink-0">
                  {selectedDetailItem.image ? (
                    <img
                      src={selectedDetailItem.image}
                      alt={selectedDetailItem.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center">
                      <span className="text-5xl">🍗</span>
                    </div>
                  )}
                </div>

                {/* Name, Price & Description */}
                <div className="space-y-2 text-right">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="text-2xl font-black text-slate-900 mb-1">{selectedDetailItem.name}</h3>
                    <span className="text-orange-600 font-black text-3xl font-mono shrink-0">
                      {selectedDetailItem.price.toLocaleString('fa-IR')} <span className="text-xs font-bold text-orange-600">تومان</span>
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 font-normal leading-relaxed">{selectedDetailItem.description}</p>
                </div>

                {/* Customizations Section */}
                {selectedDetailItem.isAvailable && (
                  <div className="space-y-6 text-right">
                    {/* Roasted Options */}
                    <div className="space-y-2">
                      <label className="text-xs text-slate-450 font-medium block">درجه برشتگی (انتخابی):</label>
                      <div className="flex flex-wrap gap-2">
                        {['معمولی', 'بسیار برشته و ترد', 'آبدار و مغزپخت'].map((option) => {
                          const isSelected = customRoasted === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setCustomRoasted(option)}
                              className={`py-1.5 px-4 text-xs font-medium rounded-full border transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-orange-600 text-orange-600 font-bold bg-orange-50/20'
                                  : 'border-slate-200 text-slate-500 bg-white hover:border-slate-300'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Extra Addons Options */}
                    <div className="space-y-2">
                      <label className="text-xs text-slate-450 font-medium block">افزودنی‌ها و چاشنی‌ها:</label>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { id: 'sauce', label: 'سس سیر دست‌ساز اضافه' },
                          { id: 'bread', label: 'نان اضافه داغ' },
                          { id: 'sesame', label: 'کنجد زغالی فراوان روی مرغ' },
                          { id: 'potato', label: 'سیب‌زمینی برشته اضافه' }
                        ].map((addon) => {
                          const isSelected = customAddons.includes(addon.label);
                          return (
                            <label
                              key={addon.id}
                              className="flex items-center gap-2.5 p-1 cursor-pointer select-none group"
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  if (isSelected) {
                                    setCustomAddons(customAddons.filter(a => a !== addon.label));
                                  } else {
                                    setCustomAddons([...customAddons, addon.label]);
                                  }
                                }}
                                className="w-4 h-4 rounded border-slate-200 text-orange-600 focus:ring-orange-500 accent-orange-600 cursor-pointer"
                              />
                              <span className={`text-xs transition-colors ${isSelected ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
                                {addon.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Chef Notes */}
                    <div className="space-y-2">
                      <label className="text-xs text-slate-450 font-medium block">یادداشت برای سرآشپز:</label>
                      <textarea
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        rows={2}
                        className="w-full bg-white border border-slate-200 focus:border-orange-600 rounded-xl py-2 px-3 text-xs outline-none transition-all placeholder-slate-400 focus:ring-1 focus:ring-orange-200 resize-none"
                        placeholder="مثال: سس تند نباشد، بدون جعفری و..."
                      />
                    </div>
                  </div>
                )}

                {/* Add Button: Full-width, h-14, bg-orange-600, text-white font-black text-base, rounded-2xl, with ShoppingCart icon */}
                <div className="pt-2">
                  {selectedDetailItem.isAvailable ? (
                    <button
                      type="button"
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
                      className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white font-black text-base rounded-2xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98 border-none"
                    >
                      <ShoppingCart className="w-5 h-5 text-white" />
                      <span>افزودن به سبد خرید</span>
                    </button>
                  ) : (
                    <div className="w-full text-center py-4 text-slate-400 font-bold bg-slate-50 rounded-2xl border border-slate-200 text-xs">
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
                          { id: 'confirmed', label: '👨‍🍳 تایید شده', desc: 'بریونی در حال آماده‌سازی' },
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
                      placeholder="مثال: محمد گلی"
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
                      placeholder="مثال: 09119561327"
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
                      placeholder="مثال: خیابان، کوچه، پلاک، واحد"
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
      <footer id="footer-section" className="bg-brand-dark text-slate-400 pt-16 pb-8 px-6 border-t border-slate-900 mt-auto no-print">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 text-right">
          {/* Column 1: Branding & Description */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-1 bg-gradient-to-tr from-brand-primary to-brand-secondary rounded-full">
                <img
                  src={logo}
                  alt={settings.name}
                  className="w-10 h-10 rounded-full object-cover border border-brand-dark"
                  referrerPolicy="no-referrer"
                />
              </div>
              <h3 className="text-white font-black text-lg">{settings.name}</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              ارائه دهنده باکیفیت‌ترین و تازه‌ترین بریونی بریان شده روی زغال طبیعی درختان جنگلی، همراه با ادویه‌جات کاملاً طبیعی و سس سیر اختصاصی اتراق در شهر ساری.
            </p>
            <div className="flex gap-3 pt-2 justify-start md:justify-end items-center">
              <a 
                href={`tel:${settings.phone}`} 
                className="p-2 bg-slate-900 hover:bg-brand-primary text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer flex items-center justify-center border-none"
                title="تماس مستقیم"
              >
                <Phone className="w-4 h-4" />
              </a>
              <a 
                href="https://www.instagram.com/beryoon.otragh/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="p-2 bg-slate-900 hover:bg-brand-primary text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer flex items-center justify-center border-none"
                title="اینستاگرام"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a 
                href={`https://wa.me/${settings.phone.replace(/\D/g, '').startsWith('0') ? '98' + settings.phone.replace(/\D/g, '').slice(1) : settings.phone.replace(/\D/g, '')}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="p-2 bg-slate-900 hover:bg-brand-primary text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer flex items-center justify-center border-none"
                title="واتساپ"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.528 5.849L0 24l6.335-1.508A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.371l-.36-.214-3.722.885.916-3.62-.235-.373A9.818 9.818 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Contact Information & Hours */}
          <div className="space-y-4">
            <h4 className="text-white font-black text-xs border-r-2 border-brand-primary pr-2.5">اطلاعات تماس و ساعت کاری</h4>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-primary mt-0.5 shrink-0" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-primary shrink-0" />
                <span className="font-mono">تلفن سفارشات: {settings.phone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-brand-primary shrink-0" />
                <span>ساعت پذیرش سفارش: {settings.workingHours}</span>
              </div>
              <div className="pt-2">
                <a 
                  href={`https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white font-black text-xs rounded-xl transition-all cursor-pointer border-none no-underline shadow-md shadow-brand-primary/10 hover:shadow-brand-primary/20 active:scale-95"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>مسیریابی در گوگل مپ</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 3: Quick Links & Actions */}
          <div className="space-y-4">
            <h4 className="text-white font-black text-xs border-r-2 border-brand-primary pr-2.5">بخش مشتریان و میانبرها</h4>
            <div className="flex flex-col gap-2.5 text-xs">
              {currentUser ? (
                <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-900 flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-slate-500 font-bold">کاربر فعال فاکتور:</p>
                    <p className="font-extrabold text-brand-primary">{currentUser.name}</p>
                  </div>
                  <button
                    onClick={() => setCurrentUser(null)}
                    className="py-1 px-2.5 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white transition-all rounded-lg text-[10px] font-bold cursor-pointer border-none"
                  >
                    خروج از حساب
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuthModalInPublic(true)}
                  className="w-full py-2.5 bg-brand-primary hover:bg-brand-primary/90 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-brand-primary/10 cursor-pointer border-none"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>ورود یا ثبت‌نام مشتریان آنلاین</span>
                </button>
              )}
              <div className="text-[10px] text-slate-500 leading-normal pt-1.5">
                💡 شما می‌توانید با شماره همراه خود وارد شوید تا تخفیف‌های باشگاه مشتریان اتراق به صورت خودکار روی فاکتور شما لحاظ گردد.
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Add to Cart Toast Notification */}
      <AnimatePresence>
        {cartToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-[999] bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl px-4 py-3.5 border border-slate-800 flex items-center gap-2 text-xs font-black"
            style={{ direction: 'rtl' }}
          >
            <span className="text-emerald-500 text-sm font-black">✓</span>
            <span>{cartToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
