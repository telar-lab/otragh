/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Design System: Brand-extracted color palette
// Primary: #fe4e00 | Background: white/brand-light
// Typography: slate-900/slate-500 | Single accent: brand-primary
// No generic orange, no unrelated colors

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MenuItem, StoreSettings, User, Order, Customer, Category } from '../types';
import { 
  Search, Flame, MapPin, Phone, Clock, ShoppingBag, ShieldCheck, 
  ArrowLeft, Star, Heart, ShoppingCart, Trash2, Plus, Minus, 
  User as UserIcon, LogOut, CheckCircle, CreditCard, X, Printer, Check, FileText,
  Edit, UserCheck, Settings, Copy, Instagram, Send, Share2, Menu, MessageCircle,
  Banknote, Calendar, Gift, Cake
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthModal } from './AuthModal';
import { getPersianDateTime, getPersianDate } from '../data/initialData';
import { useAppRoute, navigate } from '../router';
import { ApiError } from '../api/client';
import {
  createCheckoutQuote,
  createOrder,
  fetchOrder,
  fetchOrders,
  submitOrderFeedback,
  type ApiOrderSummary,
  type CreatedOrderPayload,
} from '../api/orders';
import {
  fetchCustomerProfile,
  updateCustomerProfile,
  fetchCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  deleteCustomerAddress,
} from '../api/customer';
import { fetchCurrentLegalDocument, startOrderPayment, type LegalDocument } from '../api/legal';
import type { ApiCustomerAddress } from '../api/types';

import heroImage from '../assets/images/hero.png';
import logoImage from '../assets/images/otragh.jpg';
import { formatBirthDateInput, formatNumericIdentifier, isValidSale, normalizeBirthDateForApi } from '../utils';

interface PublicViewProps {
  menuItems: MenuItem[];
  setMenuItems?: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  categories?: Category[];
  setCategories?: React.Dispatch<React.SetStateAction<Category[]>>;
  settings: StoreSettings;
  onEnterAdmin: () => void;
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  onLogout?: () => void | Promise<void>;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  apiOnline?: boolean;
}

function mapOrderStatus(status: string): Order['status'] {
  if (status === 'pending' || status === 'confirmed' || status === 'completed' || status === 'cancelled' || status === 'voided') {
    return status;
  }
  return 'pending';
}

function mapPaymentMethod(method: string): Order['paymentMethod'] {
  if (method === 'cash' || method === 'online' || method === 'pos') return method;
  return 'online';
}

function mapApiOrderSummary(o: ApiOrderSummary, currentUser?: User | null): Order {
  return {
    id: String(o.id),
    orderNumber: formatNumericIdentifier(o.order_number),
    customerId: currentUser?.id ?? '',
    customerName: currentUser?.name ?? '',
    customerPhone: currentUser?.phone ?? '',
    customerAddress: '',
    items: [],
    subtotal: o.subtotal,
    discount: o.discount_amount,
    tax: o.tax_amount,
    deliveryFee: o.delivery_fee,
    totalAmount: o.total_amount,
    paymentMethod: mapPaymentMethod(o.payment_method),
    status: mapOrderStatus(o.status),
    createdAt: o.created_at ?? '',
    isPreOrder: o.order_type === 'preorder',
    version: o.version,
  };
}

function mapCreatedOrder(
  o: CreatedOrderPayload,
  fallback: {
    currentUser: User;
    deliveryAddress: string;
    cartItems: Order['items'];
    notes?: string;
    isPreOrder: boolean;
    preOrderDate?: string;
    preOrderSlot?: string;
  },
): Order {
  const items = (o.items ?? []).map((it) => ({
    menuItemId: String(it.menu_item_id),
    name: it.name,
    price: it.unit_price,
    quantity: it.quantity,
  }));
  return {
    id: String(o.id),
    orderNumber: formatNumericIdentifier(o.order_number),
    customerId: String(o.customer_id ?? fallback.currentUser.id),
    customerName: fallback.currentUser.name,
    customerPhone: fallback.currentUser.phone,
    customerAddress: fallback.deliveryAddress,
    items: items.length > 0 ? items : fallback.cartItems,
    subtotal: o.subtotal,
    discount: o.discount_amount,
    tax: o.tax_amount,
    deliveryFee: o.delivery_fee,
    totalAmount: o.total_amount,
    paymentMethod: mapPaymentMethod(o.payment_method),
    status: mapOrderStatus(o.status),
    createdAt: o.created_at ?? getPersianDateTime(new Date()),
    notes: o.notes ?? fallback.notes,
    isPreOrder: o.order_type === 'preorder' || fallback.isPreOrder,
    preOrderTargetDate: fallback.preOrderDate,
    preOrderTargetSlot: fallback.preOrderSlot,
    rating: o.feedback_rating ?? undefined,
    feedback: o.feedback_comment ?? undefined,
    version: o.version,
  };
}

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const PublicView: React.FC<PublicViewProps> = ({ 
  menuItems, 
  setMenuItems,
  categories: categoriesProp,
  setCategories,
  settings, 
  onEnterAdmin,
  currentUser,
  setCurrentUser,
  onLogout,
  orders,
  setOrders,
  customers,
  setCustomers,
  apiOnline = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [favoriteItems, setFavoriteItems] = useState<string[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Custom interactive UX states
  const [route] = useAppRoute();
  const [selectedDetailItem, setSelectedDetailItem] = useState<MenuItem | null>(null);
  const [showMyAccountModal, setShowMyAccountModal] = useState(false);
  const [myAccountActiveTab, setMyAccountActiveTab] = useState<'orders' | 'loyalty' | 'addresses' | 'profile'>('orders');
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [accountOrders, setAccountOrders] = useState<Order[]>([]);
  const [accountAddresses, setAccountAddresses] = useState<ApiCustomerAddress[]>([]);
  const [orderTerms, setOrderTerms] = useState<LegalDocument | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [checkoutIdempotencyKey, setCheckoutIdempotencyKey] = useState(() => newIdempotencyKey());
  const [profileVersion, setProfileVersion] = useState<number | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [reorderingOrderId, setReorderingOrderId] = useState<string | null>(null);

  // Centralized Account Modal Close Handler
  const handleCloseAccountModal = useCallback(() => {
    setShowMyAccountModal(false);
    if (route.showAccountModal || window.location.pathname.match(/^\/(account|orders|club|addresses|profile|my-orders|loyalty)/i)) {
      navigate('/', { replace: true });
    }
  }, [route.showAccountModal]);

  // Sync route path with modals
  useEffect(() => {
    if (route.showAccountModal) {
      setShowMyAccountModal(true);
      if (route.accountTab === 'loyalty') {
        setMyAccountActiveTab('orders');
      } else if (route.accountTab) {
        setMyAccountActiveTab(route.accountTab);
      }
    } else {
      setShowMyAccountModal(false);
    }

    if (route.showAuthModal) {
      setShowAuthModalInPublic(true);
    } else {
      setShowAuthModalInPublic(false);
    }
  }, [route, route.showAccountModal, route.accountTab, route.showAuthModal]);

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

  // Pre-Order States (horizon/slots prefer server settings when present)
  const [isPreOrder, setIsPreOrder] = useState<boolean>(false);
  const preorderHorizonDays = settings.preorderHorizonDays && settings.preorderHorizonDays > 0
    ? settings.preorderHorizonDays
    : 3;
  const preOrderSlots = settings.preorderSlots && settings.preorderSlots.length > 0
    ? settings.preorderSlots
    : ['۱۷:۰۰ الی ۱۸:۳۰', '۱۸:۳۰ الی ۲۰:۰۰', '۲۰:۰۰ الی ۲۱:۳۰'];
  const preOrderDates = useMemo(() => {
    const labels = ['فردا', 'پس‌فردا', '۳ روز دیگر', '۴ روز دیگر', '۵ روز دیگر', '۶ روز دیگر', '۷ روز دیگر'];
    return Array.from({ length: preorderHorizonDays }, (_, index) => {
      const date = new Date(Date.now() + 86400000 * (index + 1));
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return {
        label: labels[index] ?? `${index + 1} روز دیگر`,
        dateStr: getPersianDate(date),
        isoDate: `${y}-${m}-${d}`,
      };
    });
  }, [preorderHorizonDays]);
  const [preOrderDate, setPreOrderDate] = useState<string>(preOrderDates[0]?.dateStr ?? '');
  const [preOrderSlot, setPreOrderSlot] = useState<string>(preOrderSlots[0]);

  useEffect(() => {
    if (preOrderDates.length > 0 && !preOrderDates.some((d) => d.dateStr === preOrderDate)) {
      setPreOrderDate(preOrderDates[0].dateStr);
    }
  }, [preOrderDates, preOrderDate]);

  useEffect(() => {
    if (!preOrderSlots.includes(preOrderSlot)) {
      setPreOrderSlot(preOrderSlots[0]);
    }
  }, [preOrderSlots, preOrderSlot]);

  // Compute today's capacity status
  const todayStr = getPersianDate();
  const todayOrdersCount = useMemo(() => {
    return orders.filter(o => !o.isPreOrder && o.createdAt.startsWith(todayStr) && isValidSale(o)).length;
  }, [orders, todayStr]);

  const isTodayCapacityFull = settings.dailyCapacity !== undefined && (settings.dailyCapacity === 0 || todayOrdersCount >= settings.dailyCapacity);

  // Check if cart contains any items that are out of stock today OR exceed daily stock for today
  const hasOutOfStockItemsInCart = useMemo(() => {
    return cart.some(i => {
      const baseId = i.menuItem.id.split('-')[0];
      const originalItem = menuItems.find(m => m.id === baseId || m.id === i.menuItem.id);
      if (!originalItem) return !i.menuItem.isAvailable;
      
      if (!originalItem.isAvailable || (originalItem.dailyStock !== undefined && originalItem.dailyStock <= 0)) {
        return true;
      }
      
      if (originalItem.dailyStock !== undefined) {
        const totalQty = cart
          .filter(c => c.menuItem.id === baseId || c.menuItem.id.startsWith(baseId + '-'))
          .reduce((sum, c) => sum + c.quantity, 0);
        if (totalQty > originalItem.dailyStock) {
          return true;
        }
      }
      return false;
    });
  }, [cart, menuItems]);

  // Auto switch to pre-order if today's capacity is full, store is closed, or cart contains out-of-stock items
  useEffect(() => {
    if (isCartOpen && (isTodayCapacityFull || !settings.isStoreOpen || hasOutOfStockItemsInCart)) {
      setIsPreOrder(true);
    }
  }, [isCartOpen, isTodayCapacityFull, settings.isStoreOpen, hasOutOfStockItemsInCart]);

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
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileAddresses, setProfileAddresses] = useState<string[]>([]);
  const [profileGender, setProfileGender] = useState<'male' | 'female'>('male');
  const [profileBirthDate, setProfileBirthDate] = useState('');
  const [newAddressInput, setNewAddressInput] = useState('');
  const [confirmDeleteAddress, setConfirmDeleteAddress] = useState(false);
  const [confirmDeleteSubAddressIdx, setConfirmDeleteSubAddressIdx] = useState<number | null>(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // First Order / Checkout BirthDate & Gender state
  const [checkoutGender, setCheckoutGender] = useState<'male' | 'female'>('male');
  const [checkoutBirthDate, setCheckoutBirthDate] = useState('');

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    };
    if (isProfileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileDropdownOpen]);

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
      if (currentUser.gender) setCheckoutGender((currentUser.gender as any) || 'male');
      if (currentUser.birthDate) setCheckoutBirthDate(currentUser.birthDate || '');
    } else {
      setProfileAddresses([]);
      setAccountAddresses([]);
      setAccountOrders([]);
      setProfileVersion(null);
    }
  }, [currentUser]);

  // Sync profile modal fields + load account orders/addresses from API
  useEffect(() => {
    if (!currentUser || !showMyAccountModal) return;

    setProfileName(currentUser.name || '');
    setProfilePhone(currentUser.phone || '');
    setProfileAddress(currentUser.address || '');
    setProfileAddresses(currentUser.addresses || []);
    setProfileGender((currentUser.gender as any) || 'male');
    setProfileBirthDate(currentUser.birthDate || '');
    setNewAddressInput('');
    setShowDeleteAccountConfirm(false);

    if (myAccountActiveTab === 'loyalty') {
      setMyAccountActiveTab('orders');
    }

    if (!apiOnline || currentUser.role !== 'customer') return;

    let cancelled = false;
    (async () => {
      try {
        const [profile, addresses, apiOrders] = await Promise.all([
          fetchCustomerProfile(),
          fetchCustomerAddresses(),
          fetchOrders({ per_page: 50 }),
        ]);
        if (cancelled) return;
        setProfileVersion(profile.version ?? null);
        setProfileName(profile.name || currentUser.name || '');
        setProfilePhone(profile.phone || currentUser.phone || '');
        setProfileBirthDate(profile.birthDate || '');
        setAccountAddresses(addresses);
        const defaultAddr = addresses.find((a) => a.is_default) ?? addresses[0];
        setProfileAddress(defaultAddr?.address_line || '');
        setProfileAddresses(addresses.filter((a) => a.id !== defaultAddr?.id).map((a) => a.address_line));
        if (defaultAddr?.address_line && !deliveryAddress.trim()) {
          setDeliveryAddress(defaultAddr.address_line);
        }
        setAccountOrders(apiOrders.map((o) => mapApiOrderSummary(o, currentUser)));
        setCurrentUser({
          ...currentUser,
          name: profile.name || currentUser.name,
          phone: profile.phone || currentUser.phone,
          birthDate: profile.birthDate || currentUser.birthDate,
          membershipCode: profile.membershipCode || currentUser.membershipCode,
          customerCode: profile.customerCode || currentUser.customerCode,
          address: defaultAddr?.address_line || currentUser.address,
          addresses: addresses.map((a) => a.address_line),
        });
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof ApiError ? err.message : 'بارگذاری اطلاعات حساب ممکن نشد.';
          console.warn(msg);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, showMyAccountModal, apiOnline]);

  // Load online order terms before checkout delivery step
  useEffect(() => {
    if (checkoutStep !== 'delivery' || !apiOnline) return;
    let cancelled = false;
    (async () => {
      try {
        const doc = await fetchCurrentLegalDocument('online_order_terms');
        if (!cancelled) {
          setOrderTerms(doc);
          setTermsAccepted(false);
        }
      } catch {
        if (!cancelled) setOrderTerms(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [checkoutStep, apiOnline]);

  // Prefetch customer addresses when opening cart for checkout
  useEffect(() => {
    if (!isCartOpen || !apiOnline || !currentUser || currentUser.role !== 'customer') return;
    if (accountAddresses.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        const addresses = await fetchCustomerAddresses();
        if (cancelled) return;
        setAccountAddresses(addresses);
        const defaultAddr = addresses.find((a) => a.is_default) ?? addresses[0];
        if (defaultAddr?.address_line && !deliveryAddress.trim()) {
          setDeliveryAddress(defaultAddr.address_line);
        }
      } catch {
        // ignore — checkout can still use typed address
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isCartOpen, apiOnline, currentUser?.id]);

  const refreshAccountAddresses = useCallback(async () => {
    if (!apiOnline || !currentUser || currentUser.role !== 'customer') return;
    const addresses = await fetchCustomerAddresses();
    setAccountAddresses(addresses);
    const defaultAddr = addresses.find((a) => a.is_default) ?? addresses[0];
    setProfileAddress(defaultAddr?.address_line || '');
    setProfileAddresses(addresses.filter((a) => a.id !== defaultAddr?.id).map((a) => a.address_line));
    return addresses;
  }, [apiOnline, currentUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!profileName.trim() || !profilePhone.trim()) {
      alert('لطفاً نام و شماره تلفن همراه خود را وارد کنید.');
      return;
    }

    if (!apiOnline) {
      alert('اتصال به سرور برقرار نیست. لطفاً بعداً دوباره تلاش کنید.');
      return;
    }

    setIsSavingProfile(true);
    try {
      let version = profileVersion;
      if (version == null) {
        const profile = await fetchCustomerProfile();
        version = profile.version ?? 0;
      }
      const updated = await updateCustomerProfile({
        version,
        name: profileName.trim(),
        birth_date: normalizeBirthDateForApi(profileBirthDate) || null,
      });
      setProfileVersion(updated.version ?? version);

      if (profileAddress.trim()) {
        const existingDefault = accountAddresses.find((a) => a.is_default) ?? accountAddresses[0];
        if (existingDefault) {
          if (existingDefault.address_line !== profileAddress.trim()) {
            await updateCustomerAddress(existingDefault.id, {
              version: existingDefault.version,
              address_line: profileAddress.trim(),
              recipient_name: profileName.trim() || currentUser.name,
              recipient_phone: profilePhone.trim() || currentUser.phone,
            });
          }
        } else {
          await createCustomerAddress({
            label: 'اصلی',
            recipient_name: profileName.trim() || currentUser.name,
            recipient_phone: profilePhone.trim() || currentUser.phone,
            address_line: profileAddress.trim(),
            is_default: true,
          });
        }
        await refreshAccountAddresses();
      }

      setCurrentUser({
        ...currentUser,
        name: updated.name || profileName.trim(),
        phone: updated.phone || profilePhone.trim(),
        birthDate: updated.birthDate || profileBirthDate,
        gender: profileGender,
        address: profileAddress.trim(),
        addresses: profileAddresses,
        membershipCode: updated.membershipCode || currentUser.membershipCode,
        customerCode: updated.customerCode || currentUser.customerCode,
      });
      setDeliveryAddress(profileAddress.trim() || deliveryAddress);
      alert('تغییرات مشخصات و آدرس‌های شما با موفقیت ثبت شد!');
      handleCloseAccountModal();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'ذخیره مشخصات ممکن نشد.';
      alert(msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAddAccountAddress = async (line: string) => {
    if (!line.trim() || !currentUser) return;
    if (!apiOnline) {
      alert('اتصال به سرور برقرار نیست.');
      return;
    }
    try {
      await createCustomerAddress({
        label: 'آدرس',
        recipient_name: currentUser.name || profileName || 'مشتری',
        recipient_phone: currentUser.phone || profilePhone,
        address_line: line.trim(),
        is_default: accountAddresses.length === 0,
      });
      await refreshAccountAddresses();
      setNewAddressInput('');
      setDeliveryAddress(line.trim());
      alert('نشانی جدید با موفقیت ثبت شد!');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'ثبت آدرس ممکن نشد.');
    }
  };

  const handleDeleteAccountAddress = async (address: ApiCustomerAddress) => {
    if (!apiOnline) {
      alert('اتصال به سرور برقرار نیست.');
      return;
    }
    try {
      await deleteCustomerAddress(address.id);
      await refreshAccountAddresses();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'حذف آدرس ممکن نشد.');
    }
  };

  const categories = useMemo(() => {
    const list: { id: string; name: string }[] = [{ id: 'all', name: 'همه آیتم‌ها' }];
    const addedIds = new Set<string>();

    if (categoriesProp && categoriesProp.length > 0) {
      categoriesProp.forEach(c => {
        list.push({ id: c.id, name: c.name });
        addedIds.add(c.id);
        addedIds.add(c.name);
      });
    } else {
      const defaults = [
        { id: 'roasted', name: 'برشته و زغالی' },
        { id: 'crispy', name: 'سوخاری و کرانچی' },
        { id: 'combos', name: 'پکیج‌های اقتصادی' },
        { id: 'sides', name: 'پیش‌غذا و دورچین' },
        { id: 'drinks', name: 'نوشیدنی‌ها' },
      ];
      defaults.forEach(c => {
        list.push(c);
        addedIds.add(c.id);
        addedIds.add(c.name);
      });
    }

    // Append any extra item categories
    menuItems.forEach(item => {
      if (item.category && !addedIds.has(item.category)) {
        list.push({ id: item.category, name: item.category });
        addedIds.add(item.category);
      }
    });

    return list;
  }, [categoriesProp, menuItems]);

  const getCategoryName = (catId: string) => {
    if (!catId) return 'سایر';
    const match = categories.find(c => c.id === catId || c.name === catId);
    if (match && match.id !== 'all') return match.name;
    if (catId === 'roasted') return 'برشته و زغالی';
    if (catId === 'crispy') return 'سوخاری و کرانچی';
    if (catId === 'combos') return 'پکیج‌های اقتصادی';
    if (catId === 'sides') return 'پیش‌غذا و دورچین';
    if (catId === 'drinks') return 'نوشیدنی‌ها';
    return catId;
  };

  const filteredItems = menuItems.filter(item => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = item.name.toLowerCase().includes(term) || 
                          item.description.toLowerCase().includes(term);
    const catName = getCategoryName(item.category);
    const selectedObj = categories.find(c => c.id === selectedCategory);
    const matchesCategory = selectedCategory === 'all' || 
                            item.category === selectedCategory || 
                            catName === selectedCategory ||
                            (selectedObj && (item.category === selectedObj.name || catName === selectedObj.name));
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
    const originalItem = menuItems.find(m => m.id === baseId || m.id === item.id) || item;

    // 1. If item is completely unavailable today (out of stock today)
    if (!originalItem.isAvailable || (originalItem.dailyStock !== undefined && originalItem.dailyStock <= 0)) {
      setIsPreOrder(true);
      setCartToast(`📅 ${item.name} به عنوان «پیش‌سفارش روزهای آینده» به سبد اضافه شد`);
    } else if (!isPreOrder && originalItem.dailyStock !== undefined) {
      // 2. If item is available today, but user is ordering for TODAY (!isPreOrder) and item has dailyStock limit
      const currentCartQty = cart
        .filter(i => i.menuItem.id === baseId || i.menuItem.id.startsWith(baseId + '-'))
        .reduce((sum, i) => sum + i.quantity, 0);

      if (currentCartQty + 1 > originalItem.dailyStock) {
        if (confirm(`موجودی آماده تحویل امروز برای «${originalItem.name}» فقط ${originalItem.dailyStock} عدد است (که هم‌اکنون ${currentCartQty} عدد آن در سبد خرید شماست).\n\nامکان سفارش بیش از موجودی امروز وجود ندارد.\n\nآیا مایلید نوع سفارش به «پیش‌سفارش روزهای آینده» تغییر یابد تا بتوانید تعداد بیشتری سفارش دهید؟`)) {
          setIsPreOrder(true);
          setCartToast(`📅 نوع سفارش به پیش‌سفارش تغییر یافت و ${item.name} به سبد اضافه شد`);
        } else {
          return; // Cancel adding
        }
      } else {
        setCartToast(`✓ ${item.name} به سبد اضافه شد`);
      }
    } else {
      setCartToast(isPreOrder ? `📅 ${item.name} به پیش‌سفارش اضافه شد` : `✓ ${item.name} به سبد اضافه شد`);
    }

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
  };

  const updateCartQty = (id: string, qty: number) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(i => i.menuItem.id !== id));
      return;
    }

    const targetCartItem = cart.find(i => i.menuItem.id === id);
    if (targetCartItem) {
      const baseId = targetCartItem.menuItem.id.split('-')[0];
      const originalMenuItem = menuItems.find(m => m.id === baseId || m.id === targetCartItem.menuItem.id);

      if (!isPreOrder && originalMenuItem && originalMenuItem.dailyStock !== undefined) {
        const otherQtyInCart = cart
          .filter(i => i.menuItem.id !== id && (i.menuItem.id === baseId || i.menuItem.id.startsWith(baseId + '-')))
          .reduce((sum, i) => sum + i.quantity, 0);

        const newTotal = otherQtyInCart + qty;

        if (newTotal > originalMenuItem.dailyStock) {
          const maxAllowedForThisItem = Math.max(0, originalMenuItem.dailyStock - otherQtyInCart);
          alert(`موجودی آماده تحویل امروز برای «${originalMenuItem.name}» حداکثر ${originalMenuItem.dailyStock} عدد است.\n\nبرای سفارش تعداد بیشتر (${newTotal} عدد)، لطفاً نوع سفارش را به «پیش‌سفارش روزهای آینده» تغییر دهید.`);
          
          if (maxAllowedForThisItem > 0) {
            setCart(prev => prev.map(i => i.menuItem.id === id ? { ...i, quantity: maxAllowedForThisItem } : i));
          }
          return;
        }
      }
    }

    setCart(prev => prev.map(i => i.menuItem.id === id ? { ...i, quantity: qty } : i));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.menuItem.id !== id));
  };

  const handleReorder = async (order: Order) => {
    if (order.status !== 'cancelled' && order.status !== 'voided') return;
    if (!apiOnline || !currentUser) {
      setShowAuthModalInPublic(true);
      return;
    }

    setReorderingOrderId(order.id);
    try {
      const detail = await fetchOrder(order.id);
      const unavailable: string[] = [];
      const reordered = detail.items.flatMap((item) => {
        if (item.menu_item_id === null) {
          unavailable.push(item.name);
          return [];
        }
        const menuItem = menuItems.find((candidate) => candidate.id === String(item.menu_item_id));
        if (!menuItem || !menuItem.isAvailable || (menuItem.dailyStock !== undefined && menuItem.dailyStock <= 0)) {
          unavailable.push(item.name);
          return [];
        }
        const quantity = menuItem.dailyStock !== undefined
          ? Math.min(item.quantity, menuItem.dailyStock)
          : item.quantity;
        if (quantity < item.quantity) unavailable.push(`${item.name} (موجودی کافی نیست)`);
        return [{ menuItem, quantity }];
      });

      if (reordered.length === 0) {
        alert(`هیچ‌یک از اقلام سفارش «${order.orderNumber}» در حال حاضر قابل سفارش نیست.`);
        return;
      }
      setCart(reordered);
      setActiveCoupon('');
      setCheckoutIdempotencyKey(newIdempotencyKey());
      setIsCartOpen(true);
      if (unavailable.length > 0) {
        alert(`برخی اقلام به دلیل تغییر موجودی یا در دسترس نبودن منتقل نشدند: ${unavailable.join('، ')}`);
      }
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'دریافت جزئیات سفارش برای سفارش مجدد ناموفق بود.');
    } finally {
      setReorderingOrderId(null);
    }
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

  // Server-owned free delivery (falls back to the current UI defaults when unset)
  const freeDeliveryEnabled = settings.freeDeliveryEnabled !== false;
  const freeDeliveryThreshold = settings.freeDeliveryMinimumSubtotal ?? 450000;
  const isFreeDelivery = freeDeliveryEnabled && cartSubtotal >= freeDeliveryThreshold;
  const cartDeliveryFee = cartSubtotal > 0 && isFreeDelivery ? 0 : settings.deliveryFee;
  const cartTotal = cartSubtotal > 0 ? Math.max(0, cartSubtotal + cartTax + cartDeliveryFee - cartTotalDiscount) : 0;

  // Checkout submission via API (no localStorage orders)
  const handlePlaceOrder = async () => {
    if (!currentUser || currentUser.role !== 'customer' || !apiOnline) {
      setShowAuthModalInPublic(true);
      return;
    }

    if (!isPreOrder && settings.isStoreOpen === false) {
      alert('مشتری گرامی، در حال حاضر سفارش‌گیری برای امروز متوقف است. لطفاً حالت پیش‌سفارش را برای روزهای آینده انتخاب بفرمایید.');
      return;
    }

    if (!isPreOrder && isTodayCapacityFull) {
      alert('مشتری گرامی، ظرفیت سفارش‌گیری امروز تکمیل شده است. لطفاً گزینه «پیش‌سفارش» را برای روزهای آینده انتخاب بفرمایید.');
      return;
    }

    if (isPreOrder && !preOrderDate) {
      alert('لطفاً تاریخ تحویل پیش‌سفارش را انتخاب نمایید.');
      return;
    }

    if (!deliveryAddress.trim()) {
      alert('لطفاً آدرس تحویل سفارش خود را به طور دقیق وارد کنید.');
      return;
    }

    if (!orderTerms || !termsAccepted) {
      alert('لطفاً شرایط ثبت سفارش آنلاین را مطالعه و تأیید کنید.');
      return;
    }

    const quoteItems = cart.map((item) => {
      const rawId = item.menuItem.id.split('-')[0];
      return {
        menu_item_id: Number(rawId),
        quantity: item.quantity,
      };
    }).filter((item) => Number.isFinite(item.menu_item_id) && item.menu_item_id > 0);

    if (quoteItems.length === 0) {
      alert('اقلام سبد خرید معتبر نیست. لطفاً منو را تازه‌سازی کنید.');
      return;
    }

    setIsPlacingOrder(true);
    const idemKey = checkoutIdempotencyKey;

    try {
      let termsDoc = orderTerms;
      if (!termsDoc) {
        termsDoc = await fetchCurrentLegalDocument('online_order_terms');
        setOrderTerms(termsDoc);
      }

      const matchedAddress = accountAddresses.find((a) => a.address_line === deliveryAddress.trim());
      const preIso = preOrderDates.find((d) => d.dateStr === preOrderDate)?.isoDate;

      const quote = await createCheckoutQuote({
        items: quoteItems,
        order_type: isPreOrder ? 'preorder' : 'immediate',
        ...(isPreOrder
          ? {
              delivery_date: preIso,
              delivery_slot_id: preOrderSlot,
            }
          : {}),
        ...(matchedAddress
          ? { address_id: matchedAddress.id }
          : {
              delivery_address: {
                label: 'تحویل',
                recipient_name: currentUser.name,
                recipient_phone: currentUser.phone,
                address_line: deliveryAddress.trim(),
              },
            }),
        ...(activeCoupon ? { coupon_code: activeCoupon } : {}),
        payment_method: paymentMethod,
      });

      const created = await createOrder({
        quote_token: quote.quote_token,
        ...(matchedAddress
          ? { address_id: matchedAddress.id }
          : {
              delivery_address: {
                label: 'تحویل',
                recipient_name: currentUser.name,
                recipient_phone: currentUser.phone,
                address_line: deliveryAddress.trim(),
              },
            }),
        payment_method: paymentMethod,
        accepted_terms_version: termsDoc.version,
        notes: orderNotes.trim() || undefined,
        idempotencyKey: idemKey,
      });

      const mappedOrder = mapCreatedOrder(created.order, {
        currentUser,
        deliveryAddress: deliveryAddress.trim(),
        cartItems: cart.map((i) => ({
          menuItemId: i.menuItem.id,
          name: i.menuItem.name,
          price: i.menuItem.price,
          quantity: i.quantity,
        })),
        notes: orderNotes.trim() || undefined,
        isPreOrder,
        preOrderDate: isPreOrder ? preOrderDate : undefined,
        preOrderSlot: isPreOrder ? preOrderSlot : undefined,
      });

      if (paymentMethod === 'online') {
        const payment = await startOrderPayment(created.order.id, {
          return_url: `${window.location.origin}/orders`,
          idempotencyKey: newIdempotencyKey(),
        });
        if (payment.next_action?.type === 'redirect' && 'redirect_url' in payment.next_action) {
          const redirectUrl = String(payment.next_action.redirect_url || '');
          if (redirectUrl) {
            window.location.assign(redirectUrl);
            return;
          }
        }
      }

      if (checkoutGender || checkoutBirthDate) {
        setCurrentUser({
          ...currentUser,
          gender: checkoutGender || currentUser.gender,
          birthDate: checkoutBirthDate || currentUser.birthDate,
          address: deliveryAddress.trim(),
        });
      }

      setAccountOrders((prev) => [mappedOrder, ...prev.filter((o) => o.id !== mappedOrder.id)]);
      setOrderSuccessDetails(mappedOrder);
      setCart([]);
      setOrderNotes('');
      setPromoInput('');
      setActiveCoupon('');
      setUseLoyaltyPoints(false);
      setTermsAccepted(false);
      setIsCartOpen(false);
      setCheckoutIdempotencyKey(newIdempotencyKey());
    } catch (err) {
      const msg = err instanceof ApiError
        ? err.message
        : 'ثبت سفارش ممکن نشد. لطفاً دوباره تلاش کنید.';
      alert(msg);
    } finally {
      setIsPlacingOrder(false);
    }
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
      <nav className="bg-white/80 backdrop-blur-md border-b border-brand-primary/10 sticky top-0 z-50 no-print shadow-xs h-14 md:h-18 flex items-center" style={{ direction: 'rtl' }}>
        <div className="w-full px-4 md:px-8 flex items-center justify-between">
          
          {/* Logo & Links (Desktop) / Logo (Mobile) - Right Side */}
          <div className="flex items-center gap-3">
            {/* Brand Logo and Name */}
            <div 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} 
              className="flex items-center gap-2 cursor-pointer"
            >
              <img 
                src={logoImage}
                alt="مرغ بریان اتراق ساری"
                className="w-10 h-10 rounded-xl object-cover border border-brand-primary/30"
                loading="eager"
                referrerPolicy="no-referrer"
              />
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
          <div className="flex items-center gap-2 md:gap-2.5">
            {/* User Profile / Login */}
            {currentUser ? (
              <div className="relative" ref={profileDropdownRef}>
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
                      {/* Dropdown Header: Name & Membership Code (non-clickable) */}
                      <div className="px-4 py-3 bg-slate-50/50 flex flex-col gap-1 shrink-0 select-none border-b border-slate-100">
                        <p className="font-black text-slate-900 text-xs">{currentUser.name || (currentUser.role === 'admin' ? 'مدیر سیستم' : 'مشتری عزیز')}</p>
                        {(currentUser.membershipCode || currentUser.customerCode) && (
                          <p className="text-brand-primary font-bold text-[9px] bg-brand-primary/5 px-1.5 py-0.5 rounded-sm inline-block w-fit">
                            کد اشتراک: {formatNumericIdentifier(currentUser.membershipCode || currentUser.customerCode)}
                          </p>
                        )}
                        {!(currentUser.membershipCode || currentUser.customerCode) && currentUser.role === 'admin' && (
                          <p className="text-slate-400 font-bold text-[9px]">
                            نقش: مدیر سیستم
                          </p>
                        )}
                      </div>

                      {/* Menu Actions */}
                      <div className="py-1">
                        {currentUser.role === 'admin' ? (
                          <>
                            <button
                              onClick={() => {
                                onEnterAdmin();
                                setIsProfileDropdownOpen(false);
                              }}
                              className="w-full text-right px-4 py-2.5 hover:bg-slate-50 text-slate-700 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                            >
                              <Settings className="w-4 h-4 text-brand-primary shrink-0" />
                              <span>پنل مدیریت</span>
                            </button>

                            <div className="border-t border-slate-100 my-1" />

                            <button
                              onClick={async () => {
                                setIsProfileDropdownOpen(false);
                                await onLogout?.();
                                navigate('/');
                              }}
                              className="w-full text-right px-4 py-2.5 hover:bg-red-50 text-red-600 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                            >
                              <LogOut className="w-4 h-4 text-red-500 shrink-0" />
                              <span>خروج</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setIsProfileDropdownOpen(false);
                                setShowMyAccountModal(true);
                                navigate('/account');
                              }}
                              className="w-full text-right px-4 py-2.5 hover:bg-slate-50 text-slate-700 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                            >
                              <UserIcon className="w-4 h-4 text-slate-400 shrink-0" />
                              <span>حساب کاربری من</span>
                            </button>

                            <div className="border-t border-slate-100 my-1" />

                            <button
                              onClick={async () => {
                                setIsProfileDropdownOpen(false);
                                await onLogout?.();
                                navigate('/');
                              }}
                              className="w-full text-right px-4 py-2.5 hover:bg-red-50 text-red-600 font-black text-xs transition-colors flex items-center gap-2 border-none bg-transparent cursor-pointer"
                            >
                              <LogOut className="w-4 h-4 text-red-500 shrink-0" />
                              <span>خروج</span>
                            </button>
                          </>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button 
                onClick={() => navigate('/login')}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-650 flex items-center justify-center cursor-pointer border-none shadow-sm transition-all focus:outline-none"
                title="ورود / عضویت"
              >
                <UserIcon className="w-4.5 h-4.5" />
              </button>
            )}
 
            {/* Shopping Cart Badge Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 bg-brand-light hover:bg-brand-light/85 text-brand-primary rounded-xl transition-all border-none bg-transparent cursor-pointer flex items-center justify-center gap-1 min-w-[44px] min-h-[44px]"
              title="سبد خرید"
            >
              <ShoppingCart className="w-4.5 h-4.5" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-red-600 text-white text-[9px] font-mono font-black rounded-full flex items-center justify-center ring-2 ring-white animate-scale-in">
                  {cart.reduce((acc, curr) => acc + curr.quantity, 0).toLocaleString('fa-IR')}
                </span>
              )}
            </button>

            {/* Hamburger Button (Mobile - Left end) */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2.5 md:hidden rounded-xl hover:bg-brand-primary/5 text-slate-550 transition-colors border-none bg-transparent cursor-pointer flex items-center justify-center min-w-[44px] min-h-[44px]"
              title="منو"
            >
              <div className="w-5 h-4 flex flex-col justify-between">
                <span className={`h-0.5 w-full bg-slate-700 rounded-sm transition-transform duration-200 ${isMobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`}></span>
                <span className={`h-0.5 w-full bg-slate-700 rounded-sm transition-opacity duration-200 ${isMobileMenuOpen ? 'opacity-0' : ''}`}></span>
                <span className={`h-0.5 w-full bg-slate-700 rounded-sm transition-transform duration-200 ${isMobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`}></span>
              </div>
            </button>
          </div>
        </div>
 
        {/* Mobile menu overlay & links */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              {/* Dark backdrop overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 top-14 bg-black z-40 md:hidden"
              />

              {/* Dropdown Menu Panel (top to bottom) */}
              <motion.div
                initial={{ y: -100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -100, opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="absolute left-0 right-0 top-14 bg-white border-b border-slate-150 shadow-xl z-50 md:hidden flex flex-col w-full text-right"
              >
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    const element = document.getElementById('menu-section');
                    if (element) element.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="h-12 px-6 flex items-center justify-start border-b border-slate-100 hover:text-brand-primary text-slate-800 font-extrabold text-sm bg-transparent cursor-pointer border-none text-right w-full"
                >
                  منوی غذاها
                </button>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    const element = document.getElementById('footer-section');
                    if (element) element.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="h-12 px-6 flex items-center justify-start border-b border-slate-100 hover:text-brand-primary text-slate-800 font-extrabold text-sm bg-transparent cursor-pointer border-none text-right w-full"
                >
                  تماس با ما
                </button>

              </motion.div>
            </>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Header Section */}
      <div 
        className="relative w-full min-h-[55vh] md:min-h-[70vh] lg:min-h-[85vh] flex items-center justify-center overflow-hidden no-print"
        style={{
          backgroundImage: `url(${heroImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 20%',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* overlay برای خوانایی متن روی تصویر */}
        <div className="absolute inset-0 bg-black/50" />
        
        {/* محتوای hero */}
        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto space-y-6 flex flex-col items-center">
          
          <h1 className="text-2xl md:text-4xl lg:text-6xl font-black text-white leading-tight">
            بهترین مرغ بریان ساری
          </h1>
          <p className="text-sm md:text-base lg:text-lg text-white/80 mt-3 font-medium">
            طعم بینظیر و کیفیت عالی
          </p>
          
          {/* SINGLE STRONG CTA */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-full sm:w-auto max-w-sm"
          >
            <button
              onClick={() => {
                const element = document.getElementById('menu-section');
                if (element) {
                  element.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="w-full sm:w-auto py-4 px-8 bg-gradient-to-l from-brand-primary to-brand-secondary hover:brightness-110 text-white font-black text-xs md:text-sm rounded-2xl transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xl shadow-brand-primary/30 hover:scale-[1.03] active:scale-97 border-none whitespace-nowrap"
            >
              <ShoppingCart className="w-5 h-5 text-white shrink-0" />
              <span>سفارش آنلاین و مشاهده منوی غذاها</span>
            </button>
          </motion.div>

          {/* Small Store Status Bar below CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="inline-flex items-center gap-2 bg-slate-950/70 backdrop-blur-xs border border-white/10 px-4 py-2 rounded-full text-[11px] font-bold text-slate-200 shadow-lg"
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
            )
            }
          </motion.div>
          
        </div>
      </div>

      {/* Main Container - Food Menu Catalog */}
      <div id="menu-section" className="max-w-6xl mx-auto px-4 py-12 flex-1 w-full space-y-8 no-print">
        
        {/* Intelligent Inventory & Status Notification Banner */}
        {(!settings.isStoreOpen || isTodayCapacityFull) ? (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-amber-50 border border-amber-200/80 rounded-3xl p-5 text-right flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center shrink-0">
                <Calendar className="w-6 h-6 text-amber-600 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h4 className="font-black text-sm text-amber-950">
                  ⚠️ موجودی و ظرفیت ثبت سفارش امروز تکمیـل است
                </h4>
                <p className="text-xs text-amber-800 leading-relaxed font-bold">
                  ظرفیت پخت امروز به پایان رسیده است؛ اما شما می‌توانید همین الان برای روزهای آینده پیش‌سفارش ثبت کنید!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsPreOrder(true);
                setIsCartOpen(true);
              }}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-md shadow-amber-600/10 cursor-pointer transition-all shrink-0 border-none flex items-center gap-1.5"
            >
              <Calendar className="w-4 h-4" />
              <span>📅 ثبت پیش‌سفارش جدید</span>
            </button>
          </motion.div>
        ) : isLowStock ? (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-brand-light border border-brand-primary/20 rounded-3xl p-5 text-right flex flex-col md:flex-row items-center gap-4 shadow-xs"
          >
            <div className="w-12 h-12 bg-brand-primary/10 rounded-2xl flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6 text-brand-primary animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-sm text-brand-primary">🔥 ظرفیت پذیرش سفارش محدود است!</h4>
              <p className="text-xs text-brand-primary leading-relaxed font-bold">
                همین حالا سفارش خود را ثبت کنید تا طعم مرغ بریان اتراق را از دست ندهید!
              </p>
            </div>
          </motion.div>
        ) : null}

        {/* Title & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-black flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-brand-primary" />
              منوی محصولات مرغ بریان اتراق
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
              className="w-full bg-white border border-slate-200 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 rounded-xl py-2.5 pr-10 pl-4 text-xs font-medium transition-all outline-none"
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
                  ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/10'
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const cartQty = cart.reduce((sum, i) => (i.menuItem.id === item.id || i.menuItem.id.startsWith(item.id + '-')) ? sum + i.quantity : sum, 0);

              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ scale: 1.02, y: -4, transition: { duration: 0.2 } }}
                  onClick={() => setSelectedDetailItem(item)}
                  className="bg-white rounded-3xl border border-slate-200/60 overflow-hidden shadow-xs hover:shadow-xl hover:border-slate-300/80 transition-all flex flex-col group relative cursor-pointer"
                >
                  {/* Out of stock today notice banner on top of card */}
                  {!item.isAvailable && (
                    <div className="absolute top-2 right-2 left-2 z-10 bg-slate-900/90 text-white p-2 rounded-2xl backdrop-blur-xs flex items-center justify-between px-3 shadow-lg border border-amber-500/30">
                      <span className="text-[10px] font-black text-rose-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                        اتمام موجودی امروز
                      </span>
                      <span className="text-[10px] font-black text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-lg border border-amber-500/30 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-amber-400" />
                        امکان پیش‌سفارش
                      </span>
                    </div>
                  )}

                  {/* Cart Quantity Badge */}
                  {cartQty > 0 && (
                    <span className="absolute top-3 left-12 z-10 bg-emerald-600 text-white text-[10px] font-black px-2.5 py-1.5 rounded-full flex items-center gap-1 shadow-md border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                      <span>{cartQty.toLocaleString('fa-IR')} عدد در سبد</span>
                    </span>
                  )}

                  {/* Category tag */}
                  <span className="absolute top-3 right-3 z-10 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm border border-white/10">
                    {item.category === 'roasted' && <Flame className="w-3 h-3 text-orange-400" />}
                    {getCategoryName(item.category)}
                  </span>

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
                  <div className="h-44 bg-gradient-to-br from-brand-light/30 via-slate-50 to-slate-100 flex items-center justify-center border-b border-slate-100 group-hover:from-brand-light/50 transition-all overflow-hidden relative">
                    {item.imageUrl || item.image ? (
                      <img
                        src={item.imageUrl || item.image}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="text-center space-y-2">
                        <span className="text-3xl">🍗</span>
                        <p className="text-[10px] font-mono tracking-wider text-brand-primary/60 uppercase font-black">BERYOON OTRAGH</p>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5 text-right">
                      <h3 className="font-bold text-slate-900 group-hover:text-brand-primary transition-colors text-base">
                        {item.name}
                      </h3>
                      <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed h-10">
                        {item.description}
                      </p>
                      {(() => {
                        const baseId = item.id.split('-')[0];
                        const qtyInCart = cart
                          .filter(c => c.menuItem.id === baseId || c.menuItem.id.startsWith(baseId + '-'))
                          .reduce((sum, c) => sum + c.quantity, 0);

                        if (item.dailyStock !== undefined && item.isAvailable) {
                          const effectiveStock = Math.max(0, item.dailyStock - qtyInCart);
                          if (effectiveStock > 0) {
                            return (
                              <div className="flex items-center gap-1.5 mt-1 text-[10px] font-bold text-brand-primary bg-brand-light px-2 py-0.5 rounded-lg w-fit">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse"></span>
                                <span>
                                  باقی‌مانده امروز: {effectiveStock.toLocaleString('fa-IR')} عدد
                                  {qtyInCart > 0 && ` (${qtyInCart.toLocaleString('fa-IR')} در سبد)`}
                                </span>
                              </div>
                            );
                          } else {
                            return (
                              <div className="flex items-center gap-1.5 mt-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg w-fit border border-amber-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                <span>
                                  {qtyInCart > 0
                                    ? `تکمیل موجودی امروز (${qtyInCart.toLocaleString('fa-IR')} عدد در سبد)`
                                    : 'موجودی امروز به پایان رسید'}
                                </span>
                              </div>
                            );
                          }
                        } else if (!item.isAvailable) {
                          return (
                            <div className="flex items-center gap-1.5 mt-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg w-fit border border-amber-200/60">
                              <Calendar className="w-3 h-3 text-amber-600" />
                              <span>موجود برای پیش‌سفارش روزهای آینده</span>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="text-right flex sm:flex-col justify-between items-center sm:items-start w-full sm:w-auto">
                        <span className="text-slate-400 text-[10px] block font-bold">قیمت محصول</span>
                        <span className="text-slate-950 font-black text-base sm:text-lg">
                          {item.price.toLocaleString('fa-IR')} <span className="text-xs font-bold text-brand-primary">تومان</span>
                        </span>
                      </div>

                      <div className="w-full sm:w-auto">
                        {item.isAvailable ? (
                          addedItemId === item.id ? (
                            <span className="w-full sm:w-auto h-11 sm:h-10 justify-center px-3.5 py-2.5 sm:py-2 bg-emerald-600 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-md shadow-emerald-600/10 select-none">
                              <Check className="w-3.5 h-3.5" />
                              اضافه شد
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(item);
                              }}
                              className="w-full sm:w-auto h-11 sm:h-10 justify-center px-3.5 py-2.5 sm:py-2 bg-brand-primary hover:bg-brand-primary-hover text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-brand-primary/10 hover:shadow-brand-primary/20 active:scale-95 border-none"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              افزودن به سبد
                            </button>
                          )
                        ) : (
                          addedItemId === item.id ? (
                            <span className="w-full sm:w-auto h-11 sm:h-10 justify-center px-3.5 py-2.5 sm:py-2 bg-amber-600 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-md shadow-amber-600/10 select-none">
                              <Check className="w-3.5 h-3.5" />
                              پیش‌سفارش شد
                            </span>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(item);
                              }}
                              className="w-full sm:w-auto h-11 sm:h-10 justify-center px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-600/10 active:scale-95 border-none"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              <span>پیش‌سفارش روزهای آینده</span>
                            </button>
                          )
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
            className="flex items-center gap-2.5 px-6 py-4 bg-brand-primary hover:bg-brand-primary-hover text-white rounded-full shadow-2xl shadow-brand-primary/40 font-black text-xs md:text-sm transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer border-none"
          >
            <ShoppingCart className="w-5 h-5 animate-bounce text-white" />
            <span>مشاهده سبد خرید شما</span>
            <span className="bg-white text-brand-primary w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black">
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
          <div className="fixed inset-0 z-50 no-print flex items-center justify-center p-0 sm:p-6">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            ></motion.div>

            {/* Modal Box */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full sm:max-w-md bg-white h-full sm:h-[90vh] sm:rounded-2xl shadow-2xl flex flex-col z-10 overflow-hidden border border-slate-100"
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
              <div className="flex-1 overflow-hidden flex flex-col">
                {cart.length === 0 ? (
                  <div className="flex-1 h-64 flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <span className="text-5xl">🛒</span>
                    <h4 className="font-bold text-slate-800 text-sm">سبد خرید شما در حال حاضر خالی است</h4>
                    <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                      از میان گزینه‌های خوشمزه و داغ منوی مرغ بریان اتراق، گزینه‌های مورد علاقه خود را انتخاب کرده و به سبد خرید اضافه کنید.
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
                          <h4 className="font-black text-xs text-slate-800 border-r-2 border-brand-primary pr-2 mb-3">اقلام سفارش</h4>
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
                                      className="w-11 h-11 sm:w-7 sm:h-7 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 rounded-full bg-white border border-slate-200 hover:border-brand-primary hover:text-brand-primary text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90 p-0"
                                    >
                                      <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                                    </button>
                                    <span className="w-6 text-center text-sm sm:text-xs font-black font-mono text-slate-800">
                                      {item.quantity.toLocaleString('fa-IR')}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => updateCartQty(item.menuItem.id, item.quantity + 1)}
                                      className="w-11 h-11 sm:w-7 sm:h-7 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 rounded-full bg-white border border-slate-200 hover:border-brand-primary hover:text-brand-primary text-slate-600 flex items-center justify-center cursor-pointer transition-all active:scale-90 p-0"
                                    >
                                      <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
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

                        {/* Free Delivery Progress Bar (server-configured threshold) */}
                        {freeDeliveryEnabled && (
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-900">🏆 آفر ارسال رایگان مرغ بریان اتراق</span>
                            <span className="font-bold text-brand-primary font-mono text-[11px]">
                              {isFreeDelivery ? 'فعال شد! 🎉' : `${(freeDeliveryThreshold - cartSubtotal).toLocaleString('fa-IR')} تومان دیگر`}
                            </span>
                          </div>
                          
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden relative">
                            <div 
                              className="h-full bg-brand-primary rounded-full transition-all duration-500" 
                              style={{ width: `${Math.min(100, (cartSubtotal / freeDeliveryThreshold) * 100)}%` }}
                            ></div>
                          </div>
                          
                          <p className="text-[10px] text-slate-500 leading-normal">
                            {isFreeDelivery 
                              ? 'سفارش شما شامل طرح ارسال کاملاً رایگان اتراق ساری گردید!' 
                              : `با خرید بالای ${freeDeliveryThreshold.toLocaleString('fa-IR')} تومان، هزینه پیک موتوری کاملاً رایگان خواهد بود!`}
                          </p>
                        </div>
                        )}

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
                                  className="w-4 h-4 accent-brand-primary rounded cursor-pointer shrink-0"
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
                              className="flex-1 bg-white border border-slate-200 focus:border-brand-primary rounded-xl py-1.5 px-3 text-xs font-mono outline-none uppercase font-bold"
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
                              className="px-4 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-xs rounded-xl cursor-pointer transition-colors border-none"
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
                            <span className="font-mono text-brand-primary font-black">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STEP 2: DELIVERY & PAYMENT DETAILS */}
                    {checkoutStep === 'delivery' && (
                      <div className="space-y-6 text-right">
                        
                        {/* Pre-Order & Timing Selector */}
                        <div className="space-y-3 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/60">
                          <label className="text-xs font-black text-slate-800 flex items-center gap-1.5 border-r-2 border-brand-primary pr-2">
                            <Calendar className="w-4 h-4 text-brand-primary" />
                            <span>نوع و زمان‌بندی تحویل سفارش: </span>
                          </label>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (hasOutOfStockItemsInCart) {
                                  alert('سبد خرید شما شامل محصولاتی است که موجودی امروز آن‌ها تمام شده و فقط به صورت پیش‌سفارش ثبت می‌شوند.');
                                  return;
                                }
                                if (!settings.isStoreOpen || isTodayCapacityFull) {
                                  alert('ظرفیت سفارش‌گیری امروز تکمیل است. لطفاً پیش‌سفارش ثبت بفرمایید.');
                                  return;
                                }
                                setIsPreOrder(false);
                              }}
                              className={`py-3 px-3 rounded-xl text-xs font-black border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                !isPreOrder
                                  ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary shadow-xs'
                                  : 'bg-white/60 border-slate-200 text-slate-500 hover:bg-white'
                              } ${(!settings.isStoreOpen || isTodayCapacityFull || hasOutOfStockItemsInCart) ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>سفارش همین الان (امروز)</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setIsPreOrder(true)}
                              className={`py-3 px-3 rounded-xl text-xs font-black border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                isPreOrder
                                  ? 'bg-amber-500 border-amber-500 text-white shadow-xs'
                                  : 'bg-white/60 border-slate-200 text-slate-500 hover:bg-white'
                              }`}
                            >
                              <Calendar className="w-3.5 h-3.5 shrink-0" />
                              <span>پیش‌سفارش (روزهای آینده)</span>
                            </button>
                          </div>

                          {hasOutOfStockItemsInCart ? (
                            <p className="text-[10px] text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200/60 font-bold leading-relaxed">
                              📅 سبد خرید شما شامل آیتم‌های اتمام موجودی امروز است؛ این سفارش به‌صورت «پیش‌سفارش روزهای آینده» ثبت می‌گردد.
                            </p>
                          ) : (!settings.isStoreOpen || isTodayCapacityFull) && (
                            <p className="text-[10px] text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200/60 font-bold leading-relaxed">
                              ⚠️ ظرفیت پذیرش سفارش امروز تکمیـل است؛ سفارشات جدید به عنوان پیش‌سفارش ثبت می‌شوند.
                            </p>
                          )}

                          {isPreOrder && (
                            <div className="space-y-3 pt-3 border-t border-slate-200/60">
                              {/* Date picker */}
                              <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-600 block">انتخاب روز تحویل سفارش:</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {preOrderDates.map((d) => (
                                    <button
                                      key={d.dateStr}
                                      type="button"
                                      onClick={() => setPreOrderDate(d.dateStr)}
                                      className={`py-2 px-1 text-[11px] font-black rounded-xl border transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                                        preOrderDate === d.dateStr
                                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                                          : 'bg-white border-slate-200 text-slate-700 hover:border-amber-300'
                                      }`}
                                    >
                                      <span>{d.label}</span>
                                      <span className="text-[9px] opacity-80 font-mono">{d.dateStr}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Time slot picker */}
                              <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-600 block">انتخاب بازه زمانی تحویل:</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {preOrderSlots.map((slot) => (
                                    <button
                                      key={slot}
                                      type="button"
                                      onClick={() => setPreOrderSlot(slot)}
                                      className={`py-2 px-1 text-[10px] font-extrabold rounded-xl border transition-all text-center cursor-pointer ${
                                        preOrderSlot === slot
                                          ? 'bg-amber-100 border-amber-400 text-amber-950 font-black ring-1 ring-amber-400/30'
                                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                      }`}
                                    >
                                      {slot}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Section 1: Address & Notes */}
                        <div className="space-y-4">
                          <h4 className="font-black text-xs text-slate-900 flex items-center gap-1.5 border-r-2 border-brand-primary pr-2">
                            <MapPin className="w-4 h-4 text-brand-primary" />
                            آدرس و یادداشت تحویل
                          </h4>

                          {currentUser ? (
                            <div className="space-y-4">
                              {/* Saved Address Cards Selection */}
                              {(accountAddresses.length > 0 || currentUser.address || (profileAddresses && profileAddresses.length > 0)) && (
                                <div className="space-y-1.5">
                                  <span className="block text-[10px] font-black text-slate-500">انتخاب از آدرس‌های ذخیره‌شده:</span>
                                  <div className="space-y-2 max-h-[160px] overflow-y-auto overflow-x-hidden pr-1 w-full">
                                    {accountAddresses.length > 0 ? (
                                      accountAddresses.map((addr) => (
                                        <button
                                          key={addr.id}
                                          type="button"
                                          onClick={() => setDeliveryAddress(addr.address_line)}
                                          className={`w-full text-right p-3 rounded-xl text-xs border transition-all flex items-start gap-2 cursor-pointer ${
                                            deliveryAddress === addr.address_line
                                              ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-slate-900 font-black'
                                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                                          }`}
                                        >
                                          <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${deliveryAddress === addr.address_line ? 'text-brand-primary' : 'text-slate-400'}`} />
                                          <div className="flex-1">
                                            <p className="font-black text-[9px] text-brand-primary">
                                              {addr.is_default ? '📍 آدرس پیش‌فرض:' : `📍 ${addr.label || 'آدرس ذخیره شده'}:`}
                                            </p>
                                            <p className="leading-relaxed mt-0.5">{addr.address_line}</p>
                                          </div>
                                        </button>
                                      ))
                                    ) : (
                                      <>
                                        {currentUser.address && (
                                          <button
                                            type="button"
                                            onClick={() => setDeliveryAddress(currentUser.address)}
                                            className={`w-full text-right p-3 rounded-xl text-xs border transition-all flex items-start gap-2 cursor-pointer ${
                                              deliveryAddress === currentUser.address
                                                ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-slate-900 font-black'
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
                                        {profileAddresses.map((addr, idx) => (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setDeliveryAddress(addr)}
                                            className={`w-full text-right p-3 rounded-xl text-xs border transition-all flex items-start gap-2 cursor-pointer ${
                                              deliveryAddress === addr
                                                ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-slate-900 font-black'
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
                                      </>
                                    )}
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
                                        void handleAddAccountAddress(newAddressInput.trim());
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
                                <label className="text-xs font-bold text-slate-700 block">نشانی دقیق نهایی برای ارسال پیک: </label>
                                <textarea
                                  required
                                  value={deliveryAddress}
                                  onChange={(e) => setDeliveryAddress(e.target.value)}
                                  className="w-full bg-white border border-slate-200 focus:border-brand-primary rounded-2xl py-3 px-4 text-base md:text-sm outline-none font-medium h-20 resize-none transition-all focus:ring-1 focus:ring-brand-primary/20"
                                  placeholder="خیابان، کوچه، پلاک، واحد..."
                                />
                              </div>

                              {/* First Order Birth Date & Gender prompt (Shown ONLY once on first order if not set yet) */}
                              {(() => {
                                const hasPriorOrders = accountOrders.length > 0;
                                const hasProfileInfo = Boolean(currentUser.gender || currentUser.birthDate || currentUser.birthDate);

                                if (hasPriorOrders || hasProfileInfo) {
                                  return null;
                                }

                                return (
                                  <div className="bg-gradient-to-br from-amber-50 to-orange-50/70 border border-orange-200/80 rounded-2xl p-4 text-right space-y-3 shadow-2xs my-3">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-xl bg-orange-500/15 text-orange-600 flex items-center justify-center shrink-0">
                                        <Cake className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <h5 className="font-extrabold text-xs text-slate-900">🎁 ثبت تاریخ تولد جهت هدیه و تبریک پیامکی اتراق</h5>
                                        <p className="text-[10px] text-slate-500 mt-0.5">لطفاً جنسیت و تاریخ تولد خود را یک‌بار مشخص فرمایید (در سفارش‌های بعدی این بخش نمایش داده نمی‌شود):</p>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-extrabold text-slate-700">جنسیت: </label>
                                        <div className="flex gap-2">
                                          <button
                                            type="button"
                                            onClick={() => setCheckoutGender('male')}
                                            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                                              checkoutGender === 'male'
                                                ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                            }`}
                                          >
                                            👨 آقا
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setCheckoutGender('female')}
                                            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                                              checkoutGender === 'female'
                                                ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                            }`}
                                          >
                                            👩 خانم
                                          </button>
                                        </div>
                                      </div>

                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-extrabold text-slate-700">تاریخ تولد (شمسی):</label>
                                        <input
                                          type="text"
                                          value={formatBirthDateInput(checkoutBirthDate)}
                                          onChange={(e) => setCheckoutBirthDate(formatBirthDateInput(e.target.value))}
                                          placeholder="مثال: ۱۳۷۰/۰۶/۱۵"
                                          className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono font-bold text-slate-800 outline-none focus:border-orange-500 text-right"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          ) : (
                            <div className="bg-amber-50/50 border border-amber-200/60 rounded-2xl p-5 text-center space-y-3">
                              <p className="text-amber-800 text-xs font-black">
                                برای تکمیل سفارش و ثبت نشانی، لطفاً ابتدا وارد حساب کاربری خود شوید.
                              </p>
                              <button
                                type="button"
                                onClick={() => setShowAuthModalInPublic(true)}
                                className="mx-auto h-10 px-5 bg-brand-primary hover:bg-brand-primary/90 text-white font-black text-xs rounded-xl cursor-pointer transition-all border-none shadow-md shadow-brand-primary/10 flex items-center justify-center gap-1.5 animate-pulse"
                              >
                                <UserIcon className="w-4 h-4" />
                                <span>ورود / عضویت مشتریان</span>
                              </button>
                            </div>
                          )}

                          {/* Section 2: Payment Method Selection */}
                          {currentUser && (
                          <div className="space-y-4 border-t border-slate-100 pt-5">
                            <h4 className="font-black text-xs text-slate-900 flex items-center gap-1.5 border-r-2 border-brand-primary pr-2">
                              <CreditCard className="w-4 h-4 text-brand-primary" />
                              روش پرداخت سفارش
                            </h4>

                            <div className="space-y-2">
                              <label className="text-[11px] font-bold text-slate-600 block">انتخاب روش پرداخت سفارش: </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPaymentMethod('online')}
                                  className={`py-3.5 sm:py-4 px-4 text-xs font-black rounded-xl border transition-all flex flex-row sm:flex-col items-center justify-center gap-2 cursor-pointer w-full sm:flex-1 ${
                                    paymentMethod === 'online' 
                                      ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary font-black' 
                                      : 'bg-white border-slate-200 text-slate-550 hover:border-brand-primary hover:text-brand-primary'
                                  }`}
                                >
                                  <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                                  <span>درگاه آنلاین</span>
                                </button>
                                
                                <button
                                  type="button"
                                  onClick={() => setPaymentMethod('pos')}
                                  className={`py-3.5 sm:py-4 px-4 text-xs font-black rounded-xl border transition-all flex flex-row sm:flex-col items-center justify-center gap-2 cursor-pointer w-full sm:flex-1 ${
                                    paymentMethod === 'pos' 
                                      ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary font-black' 
                                      : 'bg-white border-slate-200 text-slate-550 hover:border-brand-primary hover:text-brand-primary'
                                  }`}
                                >
                                  <Printer className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                                  <span>کارت‌خوان پیک</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setPaymentMethod('cash')}
                                  className={`py-3.5 sm:py-4 px-4 text-xs font-black rounded-xl border transition-all flex flex-row sm:flex-col items-center justify-center gap-2 cursor-pointer w-full sm:flex-1 ${
                                    paymentMethod === 'cash' 
                                      ? 'bg-white border-brand-primary ring-1 ring-brand-primary/20 text-brand-primary font-black' 
                                      : 'bg-white border-slate-200 text-slate-550 hover:border-brand-primary hover:text-brand-primary'
                                  }`}
                                >
                                  <Banknote className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                                  <span>نقدی / پیک</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Invoice Summary */}
                        <div className="bg-slate-50 rounded-2xl p-4 space-y-3 mt-4 border border-slate-100">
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
                            <span className="font-mono text-brand-primary font-black">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                          </div>
                        </div>

                        {/* Online order terms acceptance */}
                        <div className="mt-4 p-3 rounded-2xl border border-slate-200 bg-white space-y-2 text-right">
                          {orderTerms ? (
                            <>
                              <p className="text-[11px] font-black text-slate-800">{orderTerms.title} (نسخه {orderTerms.version.toLocaleString('fa-IR')})</p>
                              <div className="max-h-24 overflow-y-auto text-[10px] text-slate-500 leading-relaxed whitespace-pre-wrap border border-slate-100 rounded-xl p-2 bg-slate-50">
                                {orderTerms.body}
                              </div>
                              <label className="flex items-start gap-2 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={termsAccepted}
                                  onChange={(e) => setTermsAccepted(e.target.checked)}
                                  className="mt-0.5 accent-brand-primary"
                                />
                                <span className="text-[11px] font-bold text-slate-700 leading-relaxed">
                                  شرایط ثبت سفارش آنلاین را مطالعه کردم و می‌پذیرم.
                                </span>
                              </label>
                            </>
                          ) : (
                            <p className="text-[11px] text-amber-700 font-bold">
                              {apiOnline ? 'در حال بارگذاری شرایط سفارش...' : 'برای ثبت سفارش، اتصال به سرور لازم است.'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  </div>
                </>
              )}
            </div>






              {/* Footer — ثابت */}
              {cart.length > 0 && (
                <div className="p-4 border-t border-slate-150 bg-slate-50 shrink-0 flex gap-3 z-20" style={{ direction: 'rtl' }}>
                  {checkoutStep === 'cart' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsCartOpen(false)}
                        className="flex-1 h-12 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-bold rounded-xl text-xs cursor-pointer transition-all"
                      >
                        انصراف و بستن
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('delivery')}
                        className="flex-1 h-12 bg-brand-primary hover:bg-brand-primary/95 text-white font-black text-xs rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5 border-none shadow-md shadow-brand-primary/10"
                      >
                        <span>ادامه — تحویل و پرداخت</span>
                        <ArrowLeft className="w-4 h-4 text-white shrink-0 rotate-180" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('cart')}
                        className="flex-1 h-12 border border-slate-200 bg-white hover:bg-slate-100 text-slate-650 font-bold rounded-xl text-xs cursor-pointer transition-all"
                      >
                        بازگشت به سبد
                      </button>
                      <button
                        type="button"
                        disabled={
                          isPlacingOrder
                          || (Boolean(currentUser) && !deliveryAddress.trim())
                          || (apiOnline && (!orderTerms || !termsAccepted))
                        }
                        onClick={() => { void handlePlaceOrder(); }}
                        className="flex-1 h-12 bg-brand-primary hover:bg-brand-primary/95 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black text-xs rounded-xl cursor-pointer transition-all border-none flex items-center justify-center gap-1.5 shadow-md shadow-brand-primary/10"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>
                          {isPlacingOrder ? 'در حال ارسال سفارش...' : `ثبت سفارش`}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice / Order Receipt Success Modal */}
      <AnimatePresence>
        {orderSuccessDetails && (() => {
          const currentActiveOrder = orderSuccessDetails;
          return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs no-print"
              ></motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 relative flex flex-col z-10 max-h-[85vh]"
              >
                {/* Header — ثابت */}
                <div className="shrink-0 p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 no-print" style={{ direction: 'rtl' }}>
                  <div className="text-right">
                    <h3 className="font-black text-emerald-600 text-sm flex items-center gap-1">
                      <span>✓ سفارش شما ثبت شد</span>
                    </h3>
                    <p className="text-[10px] text-slate-500 font-bold font-mono mt-0.5">
                      شماره فاکتور: {formatNumericIdentifier(currentActiveOrder.orderNumber)}
                    </p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setOrderSuccessDetails(null)}
                    className="p-1.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-all cursor-pointer border-none bg-transparent"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Main — اسکرول */}
                <div className="flex-1 overflow-y-auto p-4 space-y-5 no-print" style={{ direction: 'rtl' }}>
                  
                  {/* Pre-Order Details Callout */}
                  {currentActiveOrder.isPreOrder && (
                    <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 text-right space-y-1">
                      <div className="flex items-center gap-1.5 text-amber-950 font-black text-xs">
                        <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>📅 پیش‌سفارش ثبت گردید</span>
                      </div>
                      <p className="text-xs text-amber-900 font-bold leading-relaxed">
                        پیش‌سفارش برای <span className="font-mono underline">{currentActiveOrder.preOrderTargetDate}</span> — بازه <span className="font-mono underline">{currentActiveOrder.preOrderTargetSlot}</span>
                      </p>
                    </div>
                  )}

                  {/* بخش اول — وضعیت زنده */}
                  <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 text-right space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <span className="text-[11px] text-slate-800 font-extrabold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-brand-primary animate-pulse" />
                        <span>پیگیری زنده وضعیت سفارش</span>
                      </span>
                      <span className="text-[10px] bg-brand-light text-brand-primary px-2 py-0.5 rounded-lg border border-brand-primary/10 font-bold font-mono">
                        {currentActiveOrder.status === 'pending' ? 'در انتظار تایید' : currentActiveOrder.status === 'confirmed' ? 'تایید شده' : currentActiveOrder.status === 'completed' ? 'تحویل شده' : 'لغو شده'}
                      </span>
                    </div>

                    {/* Stepper Steps Row */}
                    <div className="relative flex justify-between items-center pt-2 px-2">
                      {/* Grey Connector Track */}
                      <div className="absolute top-[18px] left-6 right-6 h-0.5 bg-slate-200 z-0" />
                      
                      {/* Active Color Connector Track */}
                      <div 
                        className="absolute top-[18px] right-6 h-0.5 bg-brand-primary z-0 transition-all duration-700" 
                        style={{ 
                          left: currentActiveOrder.status === 'pending' ? '75%' : currentActiveOrder.status === 'confirmed' ? '25%' : '24px',
                          direction: 'rtl'
                        }} 
                      />

                      {/* Step 1: Pending */}
                      <div className="flex flex-col items-center gap-1.5 z-10">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          currentActiveOrder.status === 'pending'
                            ? 'bg-brand-primary text-white ring-4 ring-brand-primary/20 animate-pulse shadow-md'
                            : (currentActiveOrder.status === 'confirmed' || currentActiveOrder.status === 'completed' ? 'bg-emerald-500 text-white shadow-xs' : 'bg-slate-100 text-slate-400 border border-slate-200')
                        }`}>
                          {currentActiveOrder.status === 'pending' ? '⏳' : '✓'}
                        </div>
                        <span className={`text-[9px] font-bold ${currentActiveOrder.status === 'pending' ? 'text-brand-primary font-black' : 'text-slate-500'}`}>در انتظار تایید</span>
                      </div>

                      {/* Step 2: Confirmed / Preparing */}
                      <div className="flex flex-col items-center gap-1.5 z-10">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          currentActiveOrder.status === 'confirmed'
                            ? 'bg-brand-primary text-white ring-4 ring-brand-primary/20 animate-pulse shadow-md'
                            : (currentActiveOrder.status === 'completed' ? 'bg-emerald-500 text-white shadow-xs' : 'bg-slate-100 text-slate-400 border border-slate-200')
                        }`}>
                          {currentActiveOrder.status === 'completed' ? '✓' : '👨‍🍳'}
                        </div>
                        <span className={`text-[9px] font-bold ${currentActiveOrder.status === 'confirmed' ? 'text-brand-primary font-black' : 'text-slate-500'}`}>در حال آماده‌سازی</span>
                      </div>

                      {/* Step 3: Completed */}
                      <div className="flex flex-col items-center gap-1.5 z-10">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                          currentActiveOrder.status === 'completed'
                            ? 'bg-brand-primary text-white ring-4 ring-brand-primary/20 animate-pulse shadow-md'
                            : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}>
                          ✅
                        </div>
                        <span className={`text-[9px] font-bold ${currentActiveOrder.status === 'completed' ? 'text-brand-primary font-black' : 'text-slate-500'}`}>تحویل شد</span>
                      </div>
                    </div>

                    {/* Dynamic Status Text */}
                    <p className="text-[11px] text-slate-700 leading-relaxed text-center font-extrabold pt-2 border-t border-slate-150/50">
                      {currentActiveOrder.status === 'pending' && "سفارش شما دریافت شد و در انتظار تایید آشپزخانه است"}
                      {currentActiveOrder.status === 'confirmed' && "سفارش شما تایید شد و در حال آماده‌سازی است — تخمین تحویل: ۴۵ دقیقه"}
                      {currentActiveOrder.status === 'completed' && "سفارش شما تحویل داده شد"}
                      {currentActiveOrder.status === 'cancelled' && "این سفارش توسط مدیریت یا سیستم لغو شده است."}
                    </p>
                  </div>

                  {/* بخش دوم — خلاصه فاکتور */}
                  <div className="border border-slate-150 rounded-2xl p-4 bg-slate-50/40 space-y-3">
                    <h4 className="font-black text-xs text-slate-800 border-b border-slate-100 pb-2">📋 خلاصه سفارش</h4>
                    <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                      {currentActiveOrder.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-slate-700">
                          <span className="font-semibold text-slate-800">{it.name}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-slate-400 font-bold">{it.quantity.toLocaleString('fa-IR')} عدد</span>
                            <span className="font-mono font-bold">{(it.price * it.quantity).toLocaleString('fa-IR')} تومان</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-dashed border-slate-200 pt-3 flex justify-between items-center text-xs font-black">
                      <span className="text-slate-800">مبلغ نهایی پرداخت شده:</span>
                      <span className="text-brand-primary text-sm font-extrabold">{currentActiveOrder.totalAmount.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1">
                      <span>روش پرداخت:</span>
                      <span className="font-extrabold text-slate-700 bg-slate-150/60 px-2 py-0.5 rounded-md">
                        {currentActiveOrder.paymentMethod === 'online' && 'پرداخت آنلاین'}
                        {currentActiveOrder.paymentMethod === 'pos' && 'کارت‌خوان در محل'}
                        {currentActiveOrder.paymentMethod === 'cash' && 'نقدی / پیک'}
                      </span>
                    </div>
                  </div>

                  {/* بخش سوم — اطلاعات تحویل */}
                  <div className="border border-slate-150 rounded-2xl p-4 bg-slate-50/40 space-y-3">
                    <h4 className="font-black text-xs text-slate-800 border-b border-slate-100 pb-2">🛵 اطلاعات تحویل و پیگیری</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-start gap-2 text-slate-600">
                        <span className="font-bold shrink-0 text-slate-700">آدرس تحویل:</span>
                        <span className="font-semibold text-slate-800 text-right leading-relaxed">{currentActiveOrder.customerAddress || 'دریافت حضوری از رستوران'}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600 border-t border-slate-100/70 pt-2">
                        <span className="font-bold text-slate-700">تلفن پشتیبانی فروشگاه:</span>
                        <a 
                          href={`tel:${settings.phone}`}
                          className="font-black text-brand-primary font-mono bg-brand-light hover:bg-brand-primary/10 px-2.5 py-1 rounded-lg border border-brand-primary/10 transition-all text-xs no-underline flex items-center gap-1"
                        >
                          <span>📞</span>
                          <span>{settings.phone}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Printable Invoice Block — Hidden on screen, visible on print */}
                <div className="hidden print:block border border-slate-200 rounded-2xl p-5 bg-white space-y-4 text-[11px] text-slate-800 font-mono printable-invoice">
                  {/* Shop details */}
                  <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-200">
                    <h4 className="font-black text-xs text-slate-900">{settings.name}</h4>
                    <p className="text-[10px] text-slate-400">فاکتور سفارش آنلاین مشتری</p>
                    <p className="text-[9px] text-slate-500 font-mono">تاریخ ثبت: {currentActiveOrder.createdAt}</p>
                  </div>

                  {/* Customer details */}
                  <div className="space-y-1.5 text-slate-600 pb-3 border-b border-dashed border-slate-200">
                    <div className="flex justify-between">
                      <span>نام خریدار:</span>
                      <span className="font-bold text-slate-900">{currentActiveOrder.customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>شماره همراه:</span>
                      <span className="font-bold text-slate-900">{currentActiveOrder.customerPhone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>آدرس ارسال:</span>
                      <span className="font-bold text-slate-900 text-left max-w-[240px] truncate">{currentActiveOrder.customerAddress}</span>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-2 pb-3 border-b border-dashed border-slate-200">
                    <div className="flex justify-between font-bold text-slate-900 border-b border-slate-100 pb-1">
                      <span>آیتم‌های فاکتور</span>
                      <span className="w-16 text-center">تعداد</span>
                      <span>مبلغ</span>
                    </div>
                    {currentActiveOrder.items.map((it, idx) => (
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
                      <span>{currentActiveOrder.subtotal.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>هزینه پیک موتوری:</span>
                      <span>{currentActiveOrder.deliveryFee.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>مالیات و عوارض:</span>
                      <span>{currentActiveOrder.tax.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-slate-950 font-black text-xs border-t border-dashed border-slate-200 pt-2">
                      <span>جمع نهایی فاکتور:</span>
                      <span className="text-brand-primary">{currentActiveOrder.totalAmount.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-2">
                      <span>روش پرداخت:</span>
                      <span className="font-bold">
                        {currentActiveOrder.paymentMethod === 'online' && 'پرداخت آنلاین'}
                        {currentActiveOrder.paymentMethod === 'pos' && 'کارت‌خوان در محل'}
                        {currentActiveOrder.paymentMethod === 'cash' && 'نقدی / پیک'}
                      </span>
                    </div>
                  </div>

                  {/* Welcome Footer */}
                  <div className="text-center text-[10px] text-slate-400 pt-3 border-t border-dashed border-slate-200">
                    <span>از سفارش آنلاین شما بسیار سپاسگزاریم!</span>
                  </div>
                </div>

                {/* Footer — ثابت */}
                <div className="shrink-0 p-4 border-t border-slate-100 flex gap-3 bg-slate-50 no-print" style={{ direction: 'rtl' }}>
                  <button 
                    onClick={triggerPrint} 
                    className="flex-1 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer bg-white"
                  >
                    <Printer className="w-4 h-4" />
                    چاپ فاکتور 🖨️
                  </button>
                  <button 
                    onClick={() => setOrderSuccessDetails(null)} 
                    className="flex-1 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white font-black rounded-lg text-xs border-none cursor-pointer transition-all shadow-md shadow-brand-primary/10 active:scale-[0.98]"
                  >
                    بازگشت به منو
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Auth Modal Trigger */}
      <AuthModal
        isOpen={showAuthModalInPublic}
        onClose={() => {
          setShowAuthModalInPublic(false);
          if (route.path === '/login' || route.path === '/auth') {
            navigate('/');
          }
        }}
        settings={settings}
        onSuccess={(user) => {
          setCurrentUser(user);
          setShowAuthModalInPublic(false);
          if (user.role === 'admin') {
            navigate('/admin');
          } else {
            navigate('/');
            if (cart.length > 0) {
              setIsCartOpen(true);
            }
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
              <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto my-3 md:hidden shrink-0"></div>

              {/* Header — ثابت */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white shrink-0" style={{ direction: 'rtl' }}>
                <h3 className="font-black text-sm text-slate-900">جزئیات و سفارشی‌سازی محصول</h3>
                <button
                  type="button"
                  onClick={() => setSelectedDetailItem(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all cursor-pointer border-none bg-transparent"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Main — اسکرول میکنه */}
              <div className="p-5 md:p-6 space-y-5 overflow-y-auto flex-1 text-right" style={{ direction: 'rtl' }}>
                
                {/* Product Image */}
                <div className="w-full h-48 md:h-56 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-100 via-brand-light/30 to-slate-200 relative shrink-0">
                  {selectedDetailItem.image ? (
                    <img
                      src={selectedDetailItem.image}
                      alt={selectedDetailItem.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center">
                      <span className="text-5xl">🍗</span>
                    </div>
                  )}
                </div>

                {/* Name, Price & Description */}
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="text-xl font-black text-slate-900 mb-1">{selectedDetailItem.name}</h3>
                    <span className="text-brand-primary font-black text-2xl font-mono shrink-0">
                      {selectedDetailItem.price.toLocaleString('fa-IR')} <span className="text-xs font-bold text-brand-primary">تومان</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-normal leading-relaxed">{selectedDetailItem.description}</p>
                  
                  {/* Real-time remaining stock indicator */}
                  {selectedDetailItem.dailyStock !== undefined && selectedDetailItem.isAvailable && (
                    (() => {
                      const baseId = selectedDetailItem.id.split('-')[0];
                      const qtyInCart = cart
                        .filter(c => c.menuItem.id === baseId || c.menuItem.id.startsWith(baseId + '-'))
                        .reduce((sum, c) => sum + c.quantity, 0);
                      const effectiveStock = Math.max(0, selectedDetailItem.dailyStock - qtyInCart);
                      return (
                        <div className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl w-fit mt-2 ${effectiveStock > 0 ? 'text-brand-primary bg-brand-light' : 'text-amber-800 bg-amber-50 border border-amber-200'}`}>
                          <span className={`w-2 h-2 rounded-full ${effectiveStock > 0 ? 'bg-brand-primary animate-pulse' : 'bg-amber-500'}`}></span>
                          <span>
                            {effectiveStock > 0
                              ? `موجودی باقی‌مانده امروز: ${effectiveStock.toLocaleString('fa-IR')} عدد`
                              : `تمام موجودی امروز (${selectedDetailItem.dailyStock.toLocaleString('fa-IR')} عدد) در سبد خرید شماست`}
                            {qtyInCart > 0 && effectiveStock > 0 && ` (${qtyInCart.toLocaleString('fa-IR')} عدد هم‌اکنون در سبد شماست)`}
                          </span>
                        </div>
                      );
                    })()
                  )}
                </div>

                {/* Pre-Order Notice when item is out of stock today */}
                {!selectedDetailItem.isAvailable && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-right space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-950 font-black text-xs">
                      <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>موجودی امروز این محصول به پایان رسیده است</span>
                    </div>
                    <p className="text-xs text-amber-900 font-medium leading-relaxed">
                      با افزودن این محصول به سبد خرید، سفارش شما به‌صورت خودکار به حالت <strong>«پیش‌سفارش روزهای آینده»</strong> تغییر خواهد کرد تا بتوانید تاریخ و ساعت تحویل دلخواه را انتخاب نمایید.
                    </p>
                  </div>
                )}

                {/* Customizations Section */}
                <div className="space-y-6">
                  {/* Roasted Options */}
                  <div className="space-y-2">
                    <label className="text-xs text-slate-450 font-bold block">درجه برشتگی (انتخابی):</label>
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
                                ? 'border-brand-primary text-brand-primary font-bold bg-brand-light'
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
                    <label className="text-xs text-slate-450 font-bold block">افزودنی‌ها و چاشنی‌ها:</label>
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
                              className="w-4 h-4 rounded border-slate-200 text-brand-primary focus:ring-brand-primary focus:ring-offset-0 cursor-pointer accent-brand-primary"
                            />
                            <span className={`text-xs transition-colors ${isSelected ? 'text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-700'}`}>
                              {addon.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Chef Notes */}
                  <div className="space-y-2">
                    <label className="text-xs text-slate-450 font-bold block">یادداشت برای سرآشپز:</label>
                    <textarea
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      rows={2}
                      className="w-full bg-white border border-slate-200 focus:border-brand-primary rounded-xl py-2 px-3 text-base md:text-xs outline-none transition-all placeholder-slate-400 focus:ring-1 focus:ring-brand-primary/20 resize-none"
                      placeholder="مثال: سس تند نباشد، بدون جعفری و..."
                    />
                  </div>
                </div>
              </div>

              {/* Footer — ثابت */}
              <div className="sticky bottom-0 bg-white md:bg-slate-50 p-4 pt-3 pb-4 md:py-4 border-t border-slate-100 md:border-none shrink-0 flex gap-3 z-20 shadow-[0_-4px_10px_rgba(0,0,0,0.03)] md:shadow-none md:relative" style={{ direction: 'rtl' }}>
                <button
                  type="button"
                  onClick={() => setSelectedDetailItem(null)}
                  className="flex-1 h-12 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold rounded-xl text-xs cursor-pointer transition-colors"
                >
                  انصراف
                </button>
                <div className="flex-1">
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
                    className={`w-full h-12 text-white font-black text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 border-none ${
                      selectedDetailItem.isAvailable
                        ? 'bg-brand-primary hover:bg-brand-primary-hover shadow-md shadow-brand-primary/10'
                        : 'bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/10'
                    }`}
                  >
                    {selectedDetailItem.isAvailable ? (
                      <>
                        <ShoppingCart className="w-4 h-4 text-white" />
                        <span>افزودن به سبد</span>
                      </>
                    ) : (
                      <>
                        <Calendar className="w-4 h-4 text-white" />
                        <span>ثبت به عنوان پیش‌سفارش</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4-Tab Unified Customer Account & Loyalty Modal */}
      <AnimatePresence>
        {showMyAccountModal && currentUser && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseAccountModal}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs cursor-pointer"
            />

            {/* Unified Account Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 50 }}
              className="bg-white rounded-t-3xl sm:rounded-3xl rounded-b-none sm:rounded-b-3xl overflow-hidden shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[92vh] sm:max-h-[85vh] h-full sm:h-[650px] relative z-10 flex flex-col"
              style={{ direction: 'rtl' }}
            >
              {/* Header */}
              <div className="p-5 border-b border-slate-150 flex items-center justify-between bg-slate-50 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-brand-primary/10 text-brand-primary rounded-xl">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-black text-sm text-slate-900">{currentUser.name}</h3>
                      {(currentUser.membershipCode || currentUser.customerCode) ? (
                        <span className="bg-brand-primary/10 text-brand-primary text-[10px] font-bold px-2 py-0.5 rounded-lg">
                          کد اشتراک: {formatNumericIdentifier(currentUser.membershipCode || currentUser.customerCode)}
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                          کاربر عمومی
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">مدیریت سفارش‌ها، آدرس‌ها و مشخصات حساب کاربری</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseAccountModal}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs Navigation */}
              <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50 shrink-0 h-16 w-full">
                {[
                  { id: 'orders', label: 'سفارشات', emoji: '📋' },
                  { id: 'addresses', label: 'آدرس‌ها', emoji: '📍' },
                  { id: 'profile', label: 'پروفایل', emoji: '👤' }
                ].map(t => {
                  const isActive = myAccountActiveTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        const tabId = t.id as 'orders' | 'addresses' | 'profile';
                        setMyAccountActiveTab(tabId);
                        if (tabId === 'orders') navigate('/orders');
                        else if (tabId === 'addresses') navigate('/addresses');
                        else if (tabId === 'profile') navigate('/account');
                      }}
                      className={`h-full w-full flex flex-col items-center justify-center transition-all border-b-2 cursor-pointer ${
                        isActive 
                          ? 'border-red-700 text-red-750 bg-white font-black' 
                          : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50 font-bold'
                      }`}
                    >
                      <span className="text-xl mb-1 select-none">{t.emoji}</span>
                      <span className="text-[10px] md:text-xs tracking-tight text-center whitespace-nowrap">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Content Area */}
              <div className="p-5 overflow-y-auto flex-1 flex flex-col">
                {myAccountActiveTab === 'orders' && (() => {
                  const userOrders = accountOrders;
                  const totalSpent = userOrders.filter(isValidSale).reduce((sum, o) => sum + o.totalAmount, 0);

                  return (
                    <div className="space-y-4 text-right flex flex-col flex-1">
                      {/* Stats Row */}
                      <div className="grid grid-cols-2 gap-3 mb-4 shrink-0">
                        <div className="bg-slate-50 border border-slate-150 p-3 rounded-2xl text-right">
                          <p className="text-[10px] text-slate-400 font-bold">تعداد کل سفارشات</p>
                          <p className="text-sm font-black text-slate-800 mt-1">{userOrders.length.toLocaleString('fa-IR')} سفارش</p>
                        </div>
                        <div className="bg-slate-50 border border-slate-150 p-3 rounded-2xl text-right">
                          <p className="text-[10px] text-slate-400 font-bold">مجموع خریدها</p>
                          <p className="text-sm font-black text-brand-primary mt-1">{totalSpent.toLocaleString('fa-IR')} تومان</p>
                        </div>
                      </div>

                      {/* Orders list */}
                      {userOrders.length === 0 ? (
                        <div className="text-center py-16 space-y-3 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                          <span className="text-4xl block">🧾</span>
                          <p className="text-slate-500 font-bold text-xs">تاکنون سفارشی از سمت شما ثبت نشده است.</p>
                          <p className="text-slate-400 text-[10px] max-w-xs mx-auto leading-relaxed">
                            به محض اینکه اولین سفارش خود را ثبت کنید، سابقه و پیگیری زنده آن در این بخش ظاهر خواهد شد.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3 pr-0.5">
                          {userOrders.map((order) => {
                            const isExpanded = expandedOrderId === order.id;
                            
                            // Status badge mapping
                            let statusBadgeColor = 'bg-slate-100 text-slate-700 border-slate-200';
                            let statusText = 'در انتظار تایید';
                            if (order.status === 'confirmed') {
                              statusBadgeColor = 'bg-sky-50 text-sky-700 border-sky-200';
                              statusText = 'در حال آماده‌سازی ⏱️';
                            } else if (order.status === 'completed') {
                              statusBadgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                              statusText = 'تحویل شده ✓';
                            } else if (order.status === 'cancelled') {
                              statusBadgeColor = 'bg-red-50 text-red-700 border-red-200';
                              statusText = 'لغو شده';
                            } else if (order.status === 'voided') {
                              statusBadgeColor = 'bg-slate-100 text-slate-700 border-slate-300';
                              statusText = 'باطل شده';
                            }

                            return (
                              <div key={order.id} className="p-3 sm:p-4 rounded-2xl border border-slate-150 bg-white shadow-xs hover:border-slate-300 transition-colors space-y-3">
                                <div className="flex justify-between items-center">
                                  {/* Right: Order number & Date */}
                                  <div className="space-y-0.5 text-right">
                                    <span className="text-[10px] bg-slate-100 text-slate-700 font-black px-2 py-0.5 rounded-md font-mono">{formatNumericIdentifier(order.orderNumber)}</span>
                                    <span className="text-[10px] text-slate-400 block font-mono">{order.createdAt}</span>
                                  </div>
                                  {/* Left: Status badge */}
                                  <span className={`text-[10px] font-black border px-2 py-1 rounded-lg ${statusBadgeColor}`}>
                                    {statusText}
                                  </span>
                                </div>

                                {/* Items summary */}
                                <p className="text-[11px] sm:text-xs text-slate-500 text-right line-clamp-1 leading-relaxed">
                                  <span className="font-bold text-slate-600">اقلام سفارش: </span>
                                  {order.items.length > 0
                                    ? order.items.map(it => `${it.name} (${it.quantity.toLocaleString('fa-IR')}x)`).join('، ')
                                    : 'جزئیات اقلام پس از باز کردن سفارش نمایش داده می‌شود'}
                                </p>

                                <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                                  {/* Bold and Brand color amount */}
                                  <span className="text-[11px] sm:text-xs font-black text-slate-900">
                                    مبلغ نهایی: <span className="text-brand-primary font-extrabold">{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
                                  </span>
                                  
                                  {/* View details accordion toggle button */}
                                  <button
                                    type="button"
                                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                                    className="text-slate-500 hover:text-brand-primary font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors border-none bg-transparent"
                                  >
                                    <span>{isExpanded ? 'بستن جزئیات ▲' : 'مشاهده جزئیات ▼'}</span>
                                  </button>
                                </div>

                                {/* If status is confirmed, show simple progress bar */}
                                {(order.status === 'pending' || order.status === 'confirmed') && (
                                  <div className="space-y-3 pt-3 border-t border-slate-100">
                                    <div className="relative flex justify-between items-center pt-2 px-2">
                                      {/* Connector Line */}
                                      <div className="absolute top-[14px] left-5 right-5 h-0.5 bg-slate-100 z-0" />
                                      <div 
                                        className="absolute top-[14px] right-5 h-0.5 bg-brand-primary z-0 transition-all duration-750" 
                                        style={{ 
                                          left: order.status === 'pending' ? '75%' : '25%',
                                          direction: 'rtl'
                                        }} 
                                      />

                                      {/* Step 1: Placed */}
                                      <div className="flex flex-col items-center gap-1 z-10">
                                        <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-[10px] transition-all ${
                                          order.status === 'pending'
                                            ? 'bg-brand-primary text-white ring-4 ring-brand-primary/10 animate-pulse'
                                            : 'bg-emerald-500 text-white'
                                        }`}>
                                          {order.status === 'pending' ? '⏱️' : '✓'}
                                        </div>
                                        <span className="text-[9px] font-black text-slate-800">ثبت</span>
                                      </div>

                                      {/* Step 2: Preparing */}
                                      <div className="flex flex-col items-center gap-1 z-10">
                                        <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-[10px] transition-all ${
                                          order.status === 'pending'
                                            ? 'bg-slate-50 text-slate-400 border border-slate-200'
                                            : 'bg-brand-primary text-white ring-4 ring-brand-primary/10 animate-pulse'
                                        }`}>
                                          {order.status === 'pending' ? '🍳' : '🔥'}
                                        </div>
                                        <span className={`text-[9px] font-black ${order.status === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>آماده‌سازی</span>
                                      </div>

                                      {/* Step 3: Sent */}
                                      <div className="flex flex-col items-center gap-1 z-10">
                                        <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-[10px] transition-all ${
                                          order.status === 'confirmed'
                                            ? 'bg-brand-light text-brand-primary border border-brand-primary/20 animate-pulse'
                                            : 'bg-slate-50 text-slate-400 border border-slate-200'
                                        }`}>
                                          🛵
                                        </div>
                                        <span className={`text-[9px] font-black ${order.status === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>ارسال پیک</span>
                                      </div>

                                      {/* Step 4: Complete */}
                                      <div className="flex flex-col items-center gap-1 z-10">
                                        <div className="w-7 h-7 rounded-full bg-slate-50 text-slate-400 border border-slate-200 flex items-center justify-center font-black text-[10px]">
                                          ✓
                                        </div>
                                        <span className="text-[9px] font-black text-slate-400">تحویل</span>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Accordion content */}
                                {isExpanded && (
                                  <div className="mt-2 pt-3 border-t border-slate-150 space-y-2 text-right">
                                    <p className="font-bold text-[11px] text-slate-700 mb-1">ریز فاکتور اقلام:</p>
                                    <div className="space-y-1.5">
                                      {order.items.map((it, idx) => (
                                        <div key={idx} className="flex justify-between items-center p-2 bg-slate-50 rounded-xl border border-slate-100 text-[11px]">
                                          <span className="text-slate-800 font-semibold">{it.name} <span className="text-slate-400 font-bold">({it.quantity.toLocaleString('fa-IR')}x)</span></span>
                                          <span className="font-bold text-slate-700 font-mono">{(it.price * it.quantity).toLocaleString('fa-IR')} تومان</span>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Extra order info */}
                                    <div className="mt-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-[10px] text-slate-500">
                                      <div className="flex justify-between">
                                        <span>روش پرداخت:</span>
                                        <span className="font-bold text-slate-700">
                                          {order.paymentMethod === 'online' ? '💳 آنلاین بانکی' : order.paymentMethod === 'pos' ? '📟 کارتخوان پیک' : '💵 نقدی در محل'}
                                        </span>
                                      </div>
                                      {order.customerAddress && (
                                        <div className="flex justify-between gap-4">
                                          <span className="shrink-0">نشانی تحویل:</span>
                                          <span className="font-medium text-slate-700 text-left line-clamp-1">{order.customerAddress}</span>
                                        </div>
                                      )}
                                    </div>

                                    {(order.status === 'cancelled' || order.status === 'voided') && (
                                      <button
                                        type="button"
                                        disabled={reorderingOrderId === order.id}
                                        onClick={() => void handleReorder(order)}
                                        className="w-full mt-3 py-2.5 bg-brand-primary hover:bg-brand-primary/95 disabled:opacity-60 text-white rounded-xl font-black text-xs cursor-pointer disabled:cursor-wait border-none transition-colors"
                                      >
                                        {reorderingOrderId === order.id ? 'در حال آماده‌سازی سبد...' : 'سفارش مجدد'}
                                      </button>
                                    )}

                                    {/* Past order Rating & Feedback system inside the accordion */}
                                    {order.status === 'completed' && (
                                      <div className="pt-3 border-t border-dashed border-slate-200 mt-3 space-y-3">
                                        <div className="flex items-center gap-2">
                                          <span className="text-[10px] text-slate-500 font-extrabold flex items-center gap-1">
                                            ⭐ امتیازدهی کیفیت غذا:
                                          </span>
                                          <div className="flex gap-1">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                              <button
                                                key={star}
                                                type="button"
                                                onClick={async () => {
                                                  try {
                                                    if (apiOnline) {
                                                      await submitOrderFeedback(order.id, { rating: star });
                                                    }
                                                    setAccountOrders(prev => prev.map(o => o.id === order.id ? { ...o, rating: star } : o));
                                                  } catch (err) {
                                                    alert(err instanceof ApiError ? err.message : 'ثبت امتیاز ممکن نشد.');
                                                  }
                                                }}
                                                className="text-amber-400 hover:scale-120 transition-transform cursor-pointer text-base bg-transparent border-none p-0"
                                              >
                                                {star <= (order.rating || 0) ? '★' : '☆'}
                                              </button>
                                            ))}
                                          </div>
                                          {(order.rating || 0) > 0 && (
                                            <span className="text-[9px] bg-brand-light text-brand-primary px-2 py-0.5 rounded-lg border border-brand-primary/10 font-extrabold">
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
                                              className="flex-1 bg-white border border-slate-200 focus:border-brand-primary rounded-xl py-1.5 px-3 text-[10px] font-medium outline-none"
                                              placeholder="دیدگاه خود را بنویسید..."
                                            />
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                const comment = activeFeedbackComments[order.id] || '';
                                                try {
                                                  if (apiOnline) {
                                                    await submitOrderFeedback(order.id, {
                                                      rating: order.rating || 5,
                                                      comment,
                                                    });
                                                  }
                                                  setAccountOrders(prev => prev.map(o => o.id === order.id ? { ...o, feedback: comment } : o));
                                                  alert('دیدگاه ارزشمند شما ثبت شد. ممنون از بازخورد شما! ❤️');
                                                } catch (err) {
                                                  alert(err instanceof ApiError ? err.message : 'ثبت دیدگاه ممکن نشد.');
                                                }
                                              }}
                                              className="px-3 py-1.5 bg-brand-primary hover:bg-brand-primary/95 text-white font-black text-[10px] rounded-xl cursor-pointer border-none"
                                            >
                                              ثبت دیدگاه
                                            </button>
                                          </div>
                                        )}

                                        {order.feedback && (
                                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 text-[10px] text-slate-600 leading-relaxed font-medium">
                                            <span className="font-extrabold text-slate-800 block mb-0.5">💬 دیدگاه ثبت شده شما:</span>
                                            <span>{order.feedback}</span>
                                          </div>
                                        )}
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
                  );
                })()}

                {false && myAccountActiveTab === 'loyalty' && (() => {
                  const userOrders = accountOrders;
                  const currentPoints = currentUser.loyaltyPoints || 0;
                  const milestones = [50, 100, 200, 500, 1000];
                  const nextMilestone = milestones.find(m => m > currentPoints) || 1000;
                  const prevMilestone = milestones[milestones.indexOf(nextMilestone) - 1] || 0;
                  const pointsForThisLevel = nextMilestone - prevMilestone;
                  const pointsEarnedInThisLevel = currentPoints - prevMilestone;
                  const progressPercent = Math.min(100, Math.max(0, Math.round((pointsEarnedInThisLevel / pointsForThisLevel) * 100)));

                  return (
                    <div className="space-y-5 text-right flex flex-col flex-1">
                      {/* Large card with current points */}
                      <div className="bg-gradient-to-br from-brand-light/30 to-slate-50 border border-brand-primary/10 p-5 rounded-3xl text-center space-y-4">
                        <div className="inline-block p-3 bg-brand-light text-brand-primary rounded-full">
                          <Star className="w-6 h-6 fill-brand-primary text-brand-primary" />
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400 font-extrabold">امتیاز باشگاه وفاداری شما</p>
                          <p className="text-5xl font-black text-brand-primary mt-1 font-mono">{(currentPoints).toLocaleString('fa-IR')}</p>
                          <p className="text-xs text-slate-500 font-bold mt-2">
                            معادل <span className="text-emerald-600 font-black">{(currentPoints * 1000).toLocaleString('fa-IR')} تومان</span> تخفیف نقدی
                          </p>
                        </div>

                        {/* Progress bar to next prize/milestone */}
                        <div className="space-y-1.5 pt-2 max-w-sm mx-auto">
                          <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold">
                            <span>سطح بعدی: {nextMilestone.toLocaleString('fa-IR')} امتیاز</span>
                            <span>{progressPercent.toLocaleString('fa-IR')}% به سمت جایزه جدید</span>
                          </div>
                          <div className="w-full bg-slate-200/70 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-brand-primary h-full rounded-full transition-all duration-500" 
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                          <p className="text-[9px] text-slate-400 leading-relaxed">
                            💡 با کسب {(nextMilestone - currentPoints).toLocaleString('fa-IR')} امتیاز دیگر، هدیه ویژه سطح {nextMilestone.toLocaleString('fa-IR')} اتراق برای شما فعال می‌شود!
                          </p>
                        </div>
                      </div>

                      {/* Earning History */}
                      <div className="space-y-3">
                        <h4 className="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                          <span>🕒 تاریخچه امتیازات شما</span>
                          <span className="text-[9px] bg-slate-100 text-slate-550 px-2 py-0.5 rounded-lg border border-slate-200 font-normal">
                            با هر ۱۰,۰۰۰ تومان خرید، ۱ امتیاز
                          </span>
                        </h4>
                        
                        {userOrders.length === 0 ? (
                          <p className="text-[10px] text-slate-400 text-center py-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            تاریخچه‌ای ثبت نشده است. پس از اولین خرید، امتیازات در اینجا لیست می‌شوند.
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                            {userOrders.map((order) => {
                              const earned = Math.floor(order.totalAmount / 10000);
                              return (
                                <div key={order.id} className="flex justify-between items-center p-3 bg-white border border-slate-150 rounded-2xl text-[11px]">
                                  <div className="space-y-0.5">
                                    <p className="font-bold text-slate-800">کسب امتیاز بابت سفارش {formatNumericIdentifier(order.orderNumber)}</p>
                                    <p className="text-[9px] text-slate-400 font-mono">{order.createdAt}</p>
                                  </div>
                                  <span className="bg-emerald-50 text-emerald-700 font-extrabold px-2 py-1 rounded-lg border border-emerald-100 text-[10px] font-mono">
                                    +{earned.toLocaleString('fa-IR')} امتیاز
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Guide Section */}
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-2 leading-relaxed">
                        <p className="font-black text-slate-800 text-[11px] border-b pb-1.5">💡 راهنمای کامل استفاده از باشگاه وفاداری اتراق ساری</p>
                        <div className="space-y-1.5 text-[10px] text-slate-500">
                          <p>
                            <span className="font-bold text-slate-800">چطور امتیاز بگیرم؟</span> با هر بار خرید آنلاین یا ثبت سفارش با شماره همراه شما، به ازای هر ۱۰,۰۰۰ تومان مبلغ نهایی فاکتور، ۱ امتیاز مستقیماً به حساب کاربری شما اضافه می‌گردد.
                          </p>
                          <p>
                            <span className="font-bold text-slate-800">چطور امتیاز خرج کنم؟</span> در مرحله تسویه حساب (سبد خرید دو مرحله‌ای)، تیک کسر امتیاز را فعال کنید. هر ۱ امتیاز شما معادل ۱,۰۰۰ تومان تخفیف بدون سقف روی مبلغ سفارش جاری شما خواهد بود!
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {myAccountActiveTab === 'addresses' && (
                  <div className="space-y-4 text-right flex flex-col flex-1">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 space-y-3">
                      <label className="block text-[11px] font-extrabold text-slate-700">➕ افزودن نشانی جدید جهت ارسال با پیک:</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newAddressInput}
                          onChange={(e) => setNewAddressInput(e.target.value)}
                          className="flex-1 bg-white border border-slate-200 focus:border-brand-primary rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-brand-primary/20 font-bold transition-all"
                          placeholder="آدرس جدید (مثال: محل کار، خانه پدری، باغ...)"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newAddressInput.trim()) return;
                            void handleAddAccountAddress(newAddressInput.trim());
                          }}
                          className="px-4 py-2 bg-brand-primary hover:bg-brand-primary/95 text-white rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border-none"
                        >
                          + افزودن آدرس
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h4 className="font-extrabold text-xs text-slate-800">📍 نشانی‌های ذخیره شده شما:</h4>

                      {accountAddresses.length === 0 ? (
                        <div className="p-4 text-center rounded-2xl bg-brand-light border border-brand-primary/10 text-[11px] text-brand-primary leading-relaxed font-semibold">
                          ⚠️ هنوز نشانی ثبت نشده است. لطفاً یک آدرس اضافه کنید.
                        </div>
                      ) : (
                        accountAddresses.map((addr) => {
                          const isDefault = addr.is_default;
                          return (
                            <div
                              key={addr.id}
                              className={`p-3.5 rounded-2xl space-y-3 relative overflow-hidden ${
                                isDefault
                                  ? 'border-2 border-brand-primary/20 bg-brand-primary/5'
                                  : 'border border-slate-150 bg-white hover:border-slate-300 transition-all'
                              }`}
                            >
                              <div className="flex justify-between items-start gap-4">
                                <p className={`text-xs leading-relaxed ${isDefault ? 'text-slate-800 font-extrabold' : 'text-slate-700 font-medium'}`}>
                                  {isDefault ? '🏠' : '📍'} {addr.address_line}
                                </p>
                                <div className="flex items-center gap-3 shrink-0">
                                  {isDefault && (
                                    <span className="bg-brand-primary text-white text-[9px] font-black px-2 py-0.5 rounded-md shrink-0">پیش‌فرض</span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSubAddressIdx(addr.id)}
                                    className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                                    title="حذف"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {confirmDeleteSubAddressIdx === addr.id && (
                                <div className="mt-2 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-right">
                                  <p className="text-red-700 font-bold mb-2">آیا از حذف این آدرس مطمئن هستید؟</p>
                                  <div className="flex gap-2 justify-end">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await handleDeleteAccountAddress(addr);
                                        setConfirmDeleteSubAddressIdx(null);
                                      }}
                                      className="px-3 py-1.5 bg-red-700 text-white rounded-lg font-bold text-xs cursor-pointer border-none"
                                    >
                                      بله، حذف شود
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteSubAddressIdx(null)}
                                      className="px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-xs cursor-pointer text-slate-650 font-medium"
                                    >
                                      انصراف
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
                                {!isDefault && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await updateCustomerAddress(addr.id, {
                                          version: addr.version,
                                          is_default: true,
                                        });
                                        await refreshAccountAddresses();
                                        alert('نشانی اصلی شما با موفقیت به این آدرس تغییر کرد!');
                                      } catch (err) {
                                        alert(err instanceof ApiError ? err.message : 'به‌روزرسانی آدرس ممکن نشد.');
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold border-none transition-colors"
                                  >
                                    ⭐ قرار دادن به عنوان پیش‌فرض
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeliveryAddress(addr.address_line);
                                    alert('این نشانی برای سفارش فعلی شما انتخاب گردید.');
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold transition-all border-none ${
                                    deliveryAddress === addr.address_line
                                      ? 'bg-brand-primary text-white'
                                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {deliveryAddress === addr.address_line ? '✓ انتخاب شده برای سفارش فعلی' : 'انتخاب برای سفارش فعلی'}
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {myAccountActiveTab === 'profile' && (
                  <form id="profileForm" onSubmit={handleSaveProfile} className="space-y-4 text-right flex flex-col flex-1">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-600">نام و نام خانوادگی: </label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-brand-primary/20 font-bold transition-all text-right"
                        placeholder="مثال: سینا الطافی"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-600">شماره تلفن همراه (تطبیق فاکتورها): </label>
                      <input
                        type="text"
                        required
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-brand-primary/20 font-mono font-bold text-right transition-all"
                        placeholder="مثال: 09117400281"
                      />
                      <span className="block text-[9px] text-slate-400 leading-relaxed">
                        💡 تلفن همراه شما برای ورود به حساب و تطبیق فاکتورهای قبلی شما استفاده می‌شود. تغییر آن باعث تغییر شماره کاربری شما خواهد شد.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-600">جنسیت: </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setProfileGender('male')}
                            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                              profileGender === 'male'
                                ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            👨 آقا
                          </button>
                          <button
                            type="button"
                            onClick={() => setProfileGender('female')}
                            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                              profileGender === 'female'
                                ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            👩 خانم
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-slate-600">تاریخ تولد (شمسی):</label>
                        <input
                          type="text"
                          value={formatBirthDateInput(profileBirthDate)}
                          onChange={(e) => setProfileBirthDate(formatBirthDateInput(e.target.value))}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-brand-primary/20 font-mono font-bold text-right transition-all"
                          placeholder="مثال: ۱۳۷۰/۰۶/۱۵"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-slate-600">نشانی اصلی (پیش‌فرض):</label>
                      <textarea
                        value={profileAddress}
                        onChange={(e) => setProfileAddress(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-brand-primary/20 font-bold transition-all text-right"
                        placeholder="خیابان مهدیه، کوچه..."
                        rows={2}
                      />
                    </div>

                    {/* داخل Main، آخر فرم پروفایل */}
                    <div className="mt-6 pt-4 border-t border-slate-100 text-right">
                      {showDeleteAccountConfirm ? (
                        <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-right space-y-3">
                          <p className="text-[11px] font-black text-red-800 leading-relaxed">
                            ⚠️ آیا از حذف حساب کاربری خود مطمئن هستید؟ این عمل غیرقابل بازگشت است و تمامی سوابق خرید و امتیازهای شما حذف خواهد شد.
                          </p>
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => setShowDeleteAccountConfirm(false)}
                              className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              انصراف
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await onLogout?.();
                                handleCloseAccountModal();
                                alert('از حساب خارج شدید. برای حذف دائم داده‌ها با پشتیبانی اتراق تماس بگیرید.');
                              }}
                              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-[10px] font-black hover:bg-red-700 transition-colors cursor-pointer border-none"
                            >
                              بله، خروج و حذف درخواست
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button 
                          type="button"
                          onClick={() => setShowDeleteAccountConfirm(true)}
                          className="text-xs text-red-400 hover:text-red-600 font-medium cursor-pointer border-none bg-transparent"
                        >
                          حذف حساب کاربری
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>

              {/* Footer — ثابت */}
              <div className="shrink-0 p-4 border-t border-slate-100 bg-slate-50 z-20" style={{ direction: 'rtl' }}>
                {myAccountActiveTab === 'profile' ? (
                  <div className="flex gap-3">
                    <button 
                      type="button"
                      onClick={handleCloseAccountModal}
                      className="flex-1 h-12 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold rounded-xl text-sm cursor-pointer transition-colors"
                    >
                      انصراف
                    </button>
                    <button 
                      form="profileForm" 
                      type="submit"
                      disabled={isSavingProfile}
                      className="flex-1 h-12 bg-red-700 hover:bg-red-800 disabled:bg-slate-300 text-white rounded-xl font-black text-sm border-none cursor-pointer transition-all"
                    >
                      {isSavingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                    </button>
                  </div>
                ) : (
                  <button 
                    type="button"
                    onClick={handleCloseAccountModal}
                    className="w-full h-12 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-bold rounded-xl text-sm cursor-pointer transition-colors"
                  >
                    بستن
                  </button>
                )}
              </div>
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
      <footer id="footer-section" className="bg-gray-900 text-slate-400 pt-16 pb-8 px-6 border-t border-slate-800 mt-auto no-print">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 text-center md:text-right">
          {/* Column 1: Branding & Description */}
          <div className="space-y-4 flex flex-col items-center md:items-start">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <img 
                src={logoImage}
                alt="مرغ بریان اتراق ساری"
                className="w-10 h-10 rounded-xl object-cover"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              <h3 className="text-white font-black text-lg">{settings.name}</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-md">
              ارائه دهنده باکیفیت‌ترین و تازه‌ترین مرغ بریان همراه با ادویه‌جات و سس اختصاصی اتراق در شهر ساری.
            </p>
            <div className="flex gap-4 pt-2 justify-center md:justify-start items-center">
              <a href="https://www.instagram.com/beryoon.otragh/" target="_blank" rel="noopener noreferrer" 
                 className="text-gray-400 hover:text-white transition-colors">
                <Instagram className="w-6 h-6 md:w-5 md:h-5" />
              </a>
              <a href={`https://wa.me/${settings.phone.replace(/\D/g, '').startsWith('0') ? '98' + settings.phone.replace(/\D/g, '').slice(1) : settings.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                 className="text-gray-400 hover:text-white transition-colors">
                <svg viewBox="0 0 24 24" className="w-6 h-6 md:w-5 md:h-5" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.528 5.849L0 24l6.335-1.508A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.371l-.36-.214-3.722.885.916-3.62-.235-.373A9.818 9.818 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/>
                </svg>
              </a>
              <a href={`tel:${settings.phone}`}
                 className="text-gray-400 hover:text-white transition-colors">
                <Phone className="w-6 h-6 md:w-5 md:h-5" />
              </a>
            </div>
          </div>

          {/* Column 2: Contact Information & Hours */}
          <div className="space-y-4 flex flex-col items-center md:items-start">
            <h4 className="text-white font-black text-xs border-r-2 border-brand-primary pr-2.5">اطلاعات تماس و ساعت کاری</h4>
            <div className="space-y-3.5 mt-1 flex flex-col items-center md:items-start text-center md:text-right">
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-gray-400">{settings.address}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-gray-400">{settings.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-gray-400">{settings.workingHours}</span>
              </div>

              <a 
                href={`https://maps.google.com/?q=${encodeURIComponent(settings.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 mt-3 text-xs border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 px-3 py-2 rounded-lg transition-colors bg-transparent w-full sm:w-auto"
              >
                <MapPin className="w-3.5 h-3.5 text-red-400" />
                مسیریابی در گوگل مپ
              </a>
            </div>
          </div>

          {/* Column 3: Links & Customer Account */}
          <div className="space-y-4">
            <h4 className="text-white font-black text-xs border-r-2 border-brand-primary pr-2.5 font-bold">بخش مشتریان</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              با شماره همراه خود وارد شوید تا سوابق سفارشات و تخفیف‌های باشگاه مشتریان اتراق به صورت خودکار برای شما فعال شود.
            </p>
            <div className="flex gap-4 text-xs font-bold text-white pt-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onLogout?.();
                    navigate('/');
                  }}
                  className="text-red-500 hover:text-red-400 transition-colors bg-transparent border-none p-0 text-xs font-bold cursor-pointer"
                >
                  خروج از حساب کاربری
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAuthModalInPublic(true)}
                  className="text-brand-primary hover:text-brand-primary-hover transition-colors bg-transparent border-none p-0 text-xs font-bold cursor-pointer"
                >
                  ورود مشتریان به باشگاه اتراق
                </button>
              )}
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
