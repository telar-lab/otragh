/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { MenuItem, Customer, Order, SMSCampaign, SmsDelivery, StoreSettings, OrderItem, Category, CATEGORY_COLOR_SWATCHES, SalesUnit, SALES_UNIT_OPTIONS, getSalesUnitConfig, salesQtyStep, initialSalesQty, roundSalesQty, formatSalesQty, isKgUnit } from '../types';
import { 
  Users, ShoppingBag, TrendingUp, Send, Settings, ArrowRight, ArrowLeft, Plus, Search, 
  Trash2, CreditCard, ChevronRight, Check, AlertCircle, ShoppingCart, 
  Printer, Phone, MapPin, User, FileText, Smartphone, Calendar, Award,
  Edit, Edit2, Minus, X, Save, ArrowUpDown, Menu, Clock, ScrollText, Palette,
  Store, Truck, Package, Sparkles, DollarSign, Receipt, Utensils, RotateCw, Loader2
} from 'lucide-react';
import { ThermalInvoice } from './ThermalInvoice';
import { SalesQtyStepper } from './SalesQtyStepper';
import { KgCardQty } from './KgCardQty';
import { AdminDebugLogs } from './AdminDebugLogs';
import { getPersianDate, getPersianDateTime } from '../data/initialData';
import { OrderStatusBadge } from './OrderStatusBadge';
import { PersianBirthDatePicker } from './PersianBirthDatePicker';
import { formatBirthDateInput, formatNumericIdentifier, formatOrderDateTime, formatIranDateTimeParts, logFormError, normalizeBirthDateForApi, normalizePersianString, normalizeDateDigits, calculateOrderTotals, getCategoryColorStyles } from '../utils';
import { ApiError } from '../api/client';
import {
  archiveCategory,
  archiveMenuItem,
  createCategory,
  createMenuItem,
  updateAdminSettings,
  updateCategory,
  updateMenuItem,
  uploadMedia,
  runPrelaunchReset,
  type PrelaunchResetResult,
} from '../api/admin';
import {
  archiveAdminCustomer,
  createAdminCustomer,
  fetchAdminCustomer,
  fetchAdminCustomers,
  updateAdminCustomer,
} from '../api/adminCustomers';
import {
  createAdminOrder,
  fetchAdminOrder,
  fetchAdminOrders,
  patchAdminOrder,
  sendAdminInvoiceSms,
  transitionAdminOrder,
  voidAdminOrder,
} from '../api/adminOrders';
import {
  cancelSmsCampaign,
  createSmsCampaign,
  fetchAdminDashboard,
  fetchSmsCampaigns,
  fetchSmsMessages,
  type AdminDashboardData,
} from '../api/adminOps';
import { isValidSale } from '../utils';
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useAppRoute, navigate } from '../router';

import logoImage from '../assets/images/otragh.jpg';

function smsDeliveryStatusFa(status: string): string {
  if (status === 'pending') return 'در انتظار';
  if (status === 'queued') return 'در صف SMS.ir';
  if (status === 'sent') return 'ارسال‌شده به SMS.ir';
  if (status === 'delivered') return 'تحویل‌شده';
  if (status === 'failed') return 'خطای SMS.ir';
  if (status === 'cancelled') return 'لغو شده';
  return status;
}

interface AdminDashboardProps {
  menuItems: MenuItem[];
  setMenuItems: React.Dispatch<React.SetStateAction<MenuItem[]>>;
  categories?: Category[];
  setCategories?: React.Dispatch<React.SetStateAction<Category[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  settings: StoreSettings;
  setSettings: React.Dispatch<React.SetStateAction<StoreSettings>>;
  onExit: () => void;
  /** When true, catalog/settings mutations go to Laravel (Phase 2). */
  catalogFromApi?: boolean;
  /** Alias-compatible online flag; treat as connected when true or catalogFromApi. */
  apiOnline?: boolean;
  onLogout?: () => void | Promise<void>;
  onCatalogRefresh?: () => Promise<void>;
}

type AdminTab = 'reports' | 'pos' | 'customers' | 'history' | 'menu' | 'sms' | 'logs' | 'settings';

export const convertPersianDigitsToEnglish = (str: string | number | undefined | null): string => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/[۰٠]/g, '0')
    .replace(/[۱١]/g, '1')
    .replace(/[۲٢]/g, '2')
    .replace(/[۳٣]/g, '3')
    .replace(/[۴٤]/g, '4')
    .replace(/[۵٥]/g, '5')
    .replace(/[۶٦]/g, '6')
    .replace(/[۷٧]/g, '7')
    .replace(/[۸٨]/g, '8')
    .replace(/[۹٩]/g, '9');
};

const sanitizeSubscriptionCodeInput = (raw: string): string =>
  convertPersianDigitsToEnglish(raw).replace(/\D/g, '').slice(0, 10);

const SUBSCRIPTION_CODE_INVALID = 'کد اشتراک باید فقط رقم باشد، بدون صفر ابتدایی، حداکثر ۱۰ رقم.';
const SUBSCRIPTION_CODE_REQUIRED = 'کد اشتراک را نمی‌توان خالی گذاشت.';

const isValidSubscriptionCode = (code: string): boolean => /^[1-9][0-9]{0,9}$/.test(code);

export const parsePersianNumber = (val: string | number | undefined | null): number => {
  if (val === undefined || val === null || val === '') return 0;
  const cleaned = convertPersianDigitsToEnglish(val).replace(/,/g, '').trim();
  const parsed = Number(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Helper to parse "YYYY/MM/DD" Persian dates to approximate standard JS Dates for relative day differences
const parsePersianDateToDate = (persianDateStr: string): Date => {
  const parts = persianDateStr.split(' ')[0].split('/');
  const year = parseInt(parts[0], 10) || 1405;
  const month = (parseInt(parts[1], 10) || 1) - 1;
  const day = parseInt(parts[2], 10) || 1;
  return new Date(year, month, day);
};

// Helper to check if a solar/persian date matches today's month and day (ignoring year)
const isBirthdayToday = (birthDateStr?: string): boolean => {
  if (!birthDateStr) return false;
  
  // 1. Convert Persian digits to English digits
  let clean = birthDateStr.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1776));
  // 2. Replace common separators with /
  clean = clean.replace(/[-.\s]/g, '/');
  
  const birthParts = clean.split('/').map(p => p.trim());
  const todayParts = getPersianDate().split('/').map(p => p.trim());
  
  if (birthParts.length < 2 || todayParts.length < 3) return false;
  
  let bMonth = '';
  let bDay = '';
  
  if (birthParts.length === 2) {
    bMonth = birthParts[0];
    bDay = birthParts[1];
  } else if (birthParts.length >= 3) {
    // birthDate is usually YYYY/MM/DD, so month is at index 1, day at index 2.
    bMonth = birthParts[1];
    bDay = birthParts[2];
  } else {
    return false;
  }
  
  const tMonth = todayParts[1];
  const tDay = todayParts[2];
  
  const pad = (s: string) => s.padStart(2, '0');
  
  return pad(bMonth) === pad(tMonth) && pad(bDay) === pad(tDay);
};

// Helper to format Persian birth date in an unambiguous, natural Persian display (روز ماه سال)
const formatBirthDateDisplay = (birthDateStr?: string): string => {
  if (!birthDateStr) return '';
  const clean = birthDateStr
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1632))
    .replace(/[-.\s]/g, '/')
    .trim();
  const parts = clean.split('/').filter(Boolean).map(p => p.trim());
  if (parts.length === 3) {
    let year = '';
    let month = '';
    let day = '';
    if (parts[0].length === 4) {
      year = parts[0];
      month = parts[1];
      day = parts[2];
    } else if (parts[2].length === 4) {
      year = parts[2];
      month = parts[1];
      day = parts[0];
    }
    if (year) {
      const monthNames = [
        'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
        'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
      ];
      const mNum = parseInt(month, 10);
      const monthLabel = (mNum >= 1 && mNum <= 12) ? monthNames[mNum - 1] : month;
      const dNum = parseInt(day, 10);
      const toFa = (n: number | string) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d, 10)]);
      return `${toFa(dNum)} ${monthLabel} ${toFa(year)}`;
    }
  }
  return birthDateStr;
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  menuItems, setMenuItems,
  categories: categoriesProp, setCategories,
  customers, setCustomers,
  orders, setOrders,
  settings, setSettings,
  onExit,
  catalogFromApi = false,
  apiOnline = false,
  onLogout,
  onCatalogRefresh,
}) => {
  const [route] = useAppRoute();
  const isApiConnected = apiOnline || catalogFromApi;
  const [activeTab, setActiveTab] = useState<AdminTab>(route.adminTab || 'reports');
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [dashboardApi, setDashboardApi] = useState<AdminDashboardData | null>(null);

  useEffect(() => {
    if (route.view === 'admin' && route.adminTab) {
      setActiveTab(route.adminTab);
    }
  }, [route.view, route.adminTab]);

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    setSelectedCustomerDetail(null);
    setMobileMenuOpen(false);
    navigate('/admin/' + tab);
  };

  const [smsCampaigns, setSmsCampaigns] = useState<SMSCampaign[]>([]);

  // --- SUBTAB & SELECTION STATES ---
  // POS (New Order) state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [posCustomerSearch, setPosCustomerSearch] = useState<string>('');
  const [showPosCustomerDropdown, setShowPosCustomerDropdown] = useState<boolean>(false);
  const posCustomerInputRef = useRef<HTMLInputElement>(null);
  const [posCart, setPosCart] = useState<OrderItem[]>([]);
  const [posDiscount, setPosDiscount] = useState<number>(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState<'cash' | 'pos' | 'online'>('pos');
  
  // POS Packaging and Delivery state
  const [posPackagingType, setPosPackagingType] = useState<'none' | 'simple' | 'special'>('none');
  const [packagingPrices, setPackagingPrices] = useState<{ none: number; simple: number; special: number }>(() => {
    try {
      const saved = localStorage.getItem('otragh_packaging_prices');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { none: 0, simple: 50000, special: 150000 };
  });
  const [posDeliveryType, setPosDeliveryType] = useState<'pickup' | 'delivery'>('pickup');
  const [posDeliveryFee, setPosDeliveryFee] = useState<number>(0);
  const [posDeliveryFeeFixed, setPosDeliveryFeeFixed] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('otragh_pos_delivery_fee');
      if (saved) return Number(saved);
    } catch {}
    return 100000;
  });
  const [showPackagingSettings, setShowPackagingSettings] = useState(false);
  
  const [showEODModal, setShowEODModal] = useState(false);
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [quickCustName, setQuickCustName] = useState('');
  const [quickCustPhone, setQuickCustPhone] = useState('');
  const [quickCustAddress, setQuickCustAddress] = useState('');
  const [quickCustBirthDate, setQuickCustBirthDate] = useState('');
  const [quickCustGender, setQuickCustGender] = useState<'male' | 'female'>('male');
  const [quickCustCode, setQuickCustCode] = useState('');

  // Customer Manager State
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<Customer | null>(null);
  const [loadingCustomerOrderIds, setLoadingCustomerOrderIds] = useState<Record<string, boolean>>({});
  const attemptedOrderFetchIds = useRef<Set<string>>(new Set());
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState('');
  const [resetBackupAck, setResetBackupAck] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetIdempotencyKey, setResetIdempotencyKey] = useState('');
  const [resetResult, setResetResult] = useState<PrelaunchResetResult | null>(null);
  const [customerSortField, setCustomerSortField] = useState<'newest' | 'membershipCode' | 'customerCode' | 'name' | 'totalOrders' | 'totalSpent' | 'joinDate'>('customerCode');
  const [customerSortOrder, setCustomerSortOrder] = useState<'asc' | 'desc'>('asc');
  const [customerPage, setCustomerPage] = useState(1);
  const [dashboardOrdersPage, setDashboardOrdersPage] = useState(1);
  const [dashboardDateFilter, setDashboardDateFilter] = useState<'all' | 'today' | 'yesterday' | 'last7' | 'last30'>('all');
  const [customerFilter, setCustomerFilter] = useState<'all' | 'churn'>('all');
  const [feedbackStarFilter, setFeedbackStarFilter] = useState<'all' | 'low' | 'high'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShowCart, setMobileShowCart] = useState(false);
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustBirthDate, setNewCustBirthDate] = useState('');
  const [newCustGender, setNewCustGender] = useState<'male' | 'female'>('male');
  const [newCustCode, setNewCustCode] = useState('');

  // Menu Manager State
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isEditingMenuItem, setIsEditingMenuItem] = useState<MenuItem | null>(null);
  const [isAddingMenuItem, setIsAddingMenuItem] = useState(false);
  const [menuFormName, setMenuFormName] = useState('');
  const [menuFormUnit, setMenuFormUnit] = useState<SalesUnit>('portion');
  const [menuFormPrice, setMenuFormPrice] = useState<number>(0);
  const [menuFormCategory, setMenuFormCategory] = useState<string>('');
  const [menuFormDesc, setMenuFormDesc] = useState('');
  const [menuFormAvailable, setMenuFormAvailable] = useState(true);
  const [menuFormStock, setMenuFormStock] = useState<string>('');
  const [menuFormImageUrl, setMenuFormImageUrl] = useState<string>('');
  const [menuFormImageFile, setMenuFormImageFile] = useState<File | null>(null);
  const [menuFormMediaId, setMenuFormMediaId] = useState<number | null>(null);
  const [imageSourceTab, setImageSourceTab] = useState<'upload' | 'url'>('upload');

  // Category Manager Modal state
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryNameInput, setNewCategoryNameInput] = useState('');
  const [newCategoryColorInput, setNewCategoryColorInput] = useState('#ea580c');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryNameInput, setEditingCategoryNameInput] = useState('');
  const [editingCategoryColorInput, setEditingCategoryColorInput] = useState('#ea580c');
  const [categoryNotice, setCategoryNotice] = useState<string | null>(null);

  const categoriesList = useMemo(() => categoriesProp ?? [], [categoriesProp]);

  const defaultMenuCategoryId = categoriesList[0]?.id ?? '';

  useEffect(() => {
    if (!isAddingMenuItem || isEditingMenuItem) return;
    if (categoriesList.some((c) => c.id === menuFormCategory)) return;
    if (defaultMenuCategoryId) setMenuFormCategory(defaultMenuCategoryId);
  }, [isAddingMenuItem, isEditingMenuItem, categoriesList, menuFormCategory, defaultMenuCategoryId]);

  const allCategoriesFilterList = useMemo(() => {
    return [{ id: 'all', name: 'همه دسته‌ها' }, ...categoriesList];
  }, [categoriesList]);

  const getCategoryName = (catId: string) => {
    if (!catId) return 'سایر';
    const match = categoriesList.find(c => c.id === catId || c.name === catId);
    if (match) return match.name;
    if (catId === 'roasted') return 'برشته و زغالی';
    if (catId === 'crispy') return 'سوخاری و کرانچی';
    if (catId === 'combos') return 'پکیج‌های اقتصادی';
    if (catId === 'sides') return 'پیش‌غذا و دورچین';
    if (catId === 'drinks') return 'نوشیدنی‌ها';
    return catId;
  };

  const catalogErrorMessage = (err: unknown, fallback: string): string => {
    if (err instanceof ApiError) {
      if (err.status === 409) return 'این رکورد توسط کاربر دیگری تغییر کرده است. لطفاً صفحه را تازه کنید.';
      if (err.status === 401 || err.status === 403) return 'نشست مدیریت معتبر نیست. دوباره وارد شوید.';
      if (err.status === 422 && err.errors?.phone?.[0]) return 'این شماره همراه قبلاً در سیستم ثبت شده است.';
      if (err.status === 422 && err.errors?.customer_code?.[0]) return err.errors.customer_code[0];
      return err.message || fallback;
    }
    return fallback;
  };

  const openPrelaunchResetModal = () => {
    setResetConfirmInput('');
    setResetBackupAck(false);
    setResetResult(null);
    setResetBusy(false);
    setResetIdempotencyKey(
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `reset-${Date.now()}`,
    );
    setShowResetConfirm(true);
  };

  const handlePrelaunchReset = async () => {
    if (!isApiConnected) {
      setAdminToast({
        message: 'بازنشانی پیش از افتتاح فقط وقتی سرور وصل است اجرا می‌شود.',
        type: 'error',
      });
      return;
    }
    const confirmation = resetConfirmInput.trim();
    if (!resetBackupAck || (confirmation.toUpperCase() !== 'RESET' && confirmation !== 'ریست')) {
      return;
    }
    setResetBusy(true);
    try {
      const result = await runPrelaunchReset({
        confirmation,
        backupAcknowledged: true,
        idempotencyKey: resetIdempotencyKey,
      });
      setResetResult(result);
      setCustomers([]);
      setOrders([]);
      setSmsCampaigns([]);
      setPosCart([]);
      setMenuItems([]);
      setCategories?.([]);
      await onCatalogRefresh?.();
      setAdminToast({
        message: `بازنشانی انجام شد. فاکتور بعدی ${result.next_invoice_number} و کد اشتراک بعدی ${result.next_customer_code} است.`,
        type: 'success',
      });
    } catch (err) {
      setAdminToast({
        message: catalogErrorMessage(err, 'بازنشانی پیش از افتتاح ناموفق بود.'),
        type: 'error',
      });
    } finally {
      setResetBusy(false);
    }
  };

  useEffect(() => {
    if (!isApiConnected) return;
    let cancelled = false;
    (async () => {
      try {
        const [custRes, orderRes, smsRes] = await Promise.all([
          fetchAdminCustomers({ per_page: 100 }),
          fetchAdminOrders({ per_page: 100 }),
          fetchSmsCampaigns({ per_page: 50 }),
        ]);
        if (cancelled) return;
        setCustomers(custRes.customers);
        setOrders(prev => {
          const prevItemsMap = new Map<string, OrderItem[]>();
          prev.forEach(o => {
            if (o.items && o.items.length > 0) {
              prevItemsMap.set(o.id, o.items);
              if (o.orderNumber) prevItemsMap.set(o.orderNumber, o.items);
            }
          });
          return orderRes.orders.map(o => {
            if (!o.items || o.items.length === 0) {
              const existing = prevItemsMap.get(o.id) || (o.orderNumber ? prevItemsMap.get(o.orderNumber) : undefined);
              if (existing && existing.length > 0) {
                return { ...o, items: existing };
              }
            }
            return o;
          });
        });
        setSmsCampaigns(smsRes.campaigns);
      } catch (err) {
        if (!cancelled) {
          setAdminToast({
            message: catalogErrorMessage(err, 'بارگذاری داده‌های مدیریت از سرور ناموفق بود.'),
            type: 'error',
          });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [isApiConnected]);

  useEffect(() => {
    if (!isApiConnected) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      (async () => {
        try {
          const { customers: next } = await fetchAdminCustomers({
            search: customerSearch.trim() || undefined,
            segment: customerFilter === 'churn' ? 'churn' : 'all',
            per_page: 100,
          });
          if (!cancelled) setCustomers(next);
        } catch (err) {
          if (!cancelled) {
            setAdminToast({
              message: catalogErrorMessage(err, 'جستجوی مشتریان ناموفق بود.'),
              type: 'error',
            });
          }
        }
      })();
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isApiConnected, customerSearch, customerFilter]);

  useEffect(() => {
    if (!isApiConnected || activeTab !== 'reports') return;
    let cancelled = false;
    const rangeMap: Record<typeof dashboardDateFilter, string> = {
      all: 'all',
      today: 'today',
      yesterday: 'yesterday',
      last7: '7d',
      last30: '30d',
    };
    (async () => {
      try {
        const data = await fetchAdminDashboard(rangeMap[dashboardDateFilter]);
        if (!cancelled) setDashboardApi(data);
      } catch {
        if (!cancelled) setDashboardApi(null);
      }
    })();
    return () => { cancelled = true; };
  }, [isApiConnected, activeTab, dashboardDateFilter]);

  const handleAddCategory = async () => {
    const name = newCategoryNameInput.trim();
    if (!name) return;

    const exists = categoriesList.some(c => c.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      setCategoryNotice('این دسته‌بندی قبلاً وجود دارد!');
      setTimeout(() => setCategoryNotice(null), 3000);
      return;
    }

    if (isApiConnected) {
      try {
        const created = await createCategory({ name, is_active: true });
        // Add backgroundColor to the created category locally
        const categoryWithColor: Category = { ...created, backgroundColor: newCategoryColorInput };
        if (setCategories) {
          setCategories((prev) => [...prev, categoryWithColor]);
        }
        setNewCategoryNameInput('');
        setNewCategoryColorInput('#ea580c');
        setCategoryNotice(`دسته‌بندی "${name}" در سرور ایجاد شد`);
        setTimeout(() => setCategoryNotice(null), 3000);
        await onCatalogRefresh?.();
      } catch (err) {
        setCategoryNotice(catalogErrorMessage(err, 'ایجاد دسته‌بندی در سرور ناموفق بود.'));
        setTimeout(() => setCategoryNotice(null), 4000);
      }
      return;
    }

    const newCat: Category = {
      id: 'cat_' + Date.now(),
      name: name,
      backgroundColor: newCategoryColorInput
    };

    if (setCategories) {
      setCategories(prev => [...prev, newCat]);
    }
    setNewCategoryNameInput('');
    setNewCategoryColorInput('#ea580c');
    setCategoryNotice(`دسته‌بندی "${name}" با موفقیت ایجاد شد`);
    setTimeout(() => setCategoryNotice(null), 3000);
  };

  const handleRenameCategory = async (catId: string) => {
    const newName = editingCategoryNameInput.trim();
    if (!newName) return;

    if (isApiConnected) {
      const current = categoriesList.find((c) => c.id === catId);
      try {
        const updated = await updateCategory(catId, {
          version: current?.version ?? 1,
          name: newName,
        });
        // Add backgroundColor to the updated category locally
        const categoryWithColor: Category = { ...updated, backgroundColor: editingCategoryColorInput };
        if (setCategories) {
          setCategories((prev) => prev.map((c) => (c.id === catId ? categoryWithColor : c)));
        }
        setEditingCategoryId(null);
        setEditingCategoryNameInput('');
        setEditingCategoryColorInput('');
        setCategoryNotice('دسته‌بندی در سرور به‌روزرسانی شد');
        setTimeout(() => setCategoryNotice(null), 3000);
        await onCatalogRefresh?.();
      } catch (err) {
        setCategoryNotice(catalogErrorMessage(err, 'ویرایش دسته‌بندی ناموفق بود.'));
        setTimeout(() => setCategoryNotice(null), 4000);
      }
      return;
    }

    if (setCategories) {
      setCategories(prev => prev.map(c => c.id === catId ? { ...c, name: newName, backgroundColor: editingCategoryColorInput } : c));
    }
    setEditingCategoryId(null);
    setEditingCategoryNameInput('');
    setEditingCategoryColorInput('');
    setCategoryNotice('دسته‌بندی با موفقیت تغییر نام یافت');
    setTimeout(() => setCategoryNotice(null), 3000);
  };

  const handleDeleteCategory = async (catId: string, catName: string) => {
    if (!window.confirm(`آیا از حذف دسته‌بندی "${catName}" اطمینان دارید؟`)) {
      return;
    }

    if (isApiConnected) {
      try {
        await archiveCategory(catId, 'Archived from admin UI');
        if (setCategories) {
          setCategories((prev) => prev.filter((c) => c.id !== catId));
        }
        setCategoryNotice(`دسته‌بندی "${catName}" در سرور بایگانی شد`);
        setTimeout(() => setCategoryNotice(null), 3000);
        await onCatalogRefresh?.();
      } catch (err) {
        setCategoryNotice(catalogErrorMessage(err, 'حذف دسته‌بندی ناموفق بود (احتمالاً آیتم فعال دارد).'));
        setTimeout(() => setCategoryNotice(null), 4000);
      }
      return;
    }

    if (setCategories) {
      setCategories(prev => {
        const remaining = prev.filter(c => c.id !== catId && c.name !== catId);
        const fallbackId = remaining.length > 0 ? remaining[0].id : 'roasted';
        
        // Reassign menu items using deleted category to fallback
        setMenuItems(menuPrev => menuPrev.map(item => {
          if (item.category === catId || item.category === catName) {
            return { ...item, category: fallbackId };
          }
          return item;
        }));

        return remaining;
      });
    }

    setCategoryNotice(`دسته‌بندی "${catName}" حذف شد`);
    setTimeout(() => setCategoryNotice(null), 3000);
  };

  // SMS Panel State
  const [smsTitle, setSmsTitle] = useState('');
  const [smsMessage, setSmsMessage] = useState('');
  const [smsTargetGroup, setSmsTargetGroup] = useState<'all' | 'loyal' | 'inactive' | 'churn' | 'birthday_today'>('all');
  const [isSendingSMS, setIsSendingSMS] = useState(false);
  const [smsSuccessMessage, setSmsSuccessMessage] = useState('');
  const [smsPreview, setSmsPreview] = useState<{ estimatedRecipients: number; estimatedCost: number } | null>(null);
  const [expandedSmsCampaignId, setExpandedSmsCampaignId] = useState<string | null>(null);
  const [smsCampaignMessages, setSmsCampaignMessages] = useState<Record<string, SmsDelivery[]>>({});

  // Store Settings Form State
  const [settingsName, setSettingsName] = useState(settings.name);
  const [settingsPhone, setSettingsPhone] = useState(settings.phone);
  const [settingsAddress, setSettingsAddress] = useState(settings.address);
  const [settingsHours, setSettingsHours] = useState(settings.workingHours);
  const [settingsDelivery, setSettingsDelivery] = useState(settings.deliveryFee);
  const [isStoreOpen, setIsStoreOpen] = useState(settings.isStoreOpen ?? true);
  const [dailyCapacity, setDailyCapacity] = useState<number>(settings.dailyCapacity ?? 50);
  const [settingsSaveSuccess, setSettingsSaveSuccess] = useState(false);

  // SMS Notification Simulation Toast state
  const [smsToast, setSmsToast] = useState<{ phone: string; message: string } | null>(null);

  // Auto-dismiss the live simulated SMS modal toast after 5 seconds
  useEffect(() => {
    if (smsToast) {
      const timer = setTimeout(() => {
        setSmsToast(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [smsToast]);

  // --- CUSTOMER EDITING STATE ---
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [editCustName, setEditCustName] = useState('');
  const [editCustPhone, setEditCustPhone] = useState('');
  const [editCustAddress, setEditCustAddress] = useState('');
  const [editCustAddresses, setEditCustAddresses] = useState<string[]>([]);
  const [editCustBirthDate, setEditCustBirthDate] = useState('');
  const [editCustGender, setEditCustGender] = useState<'male' | 'female'>('male');
  const [editCustCode, setEditCustCode] = useState('');
  const [editCustResetToAuto, setEditCustResetToAuto] = useState(false);
  const [adminNewAddressInput, setAdminNewAddressInput] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // --- ORDER EDITING STATE (Modal) ---
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editingOrderLoading, setEditingOrderLoading] = useState<boolean>(false);
  const [editingOrderSaving, setEditingOrderSaving] = useState<boolean>(false);
  const [editingOrderItems, setEditingOrderItems] = useState<OrderItem[]>([]);
  const [editingOrderDiscount, setEditingOrderDiscount] = useState<number>(0);
  const [editingOrderDeliveryFee, setEditingOrderDeliveryFee] = useState<number>(0);
  const [editingOrderTax, setEditingOrderTax] = useState<number>(0);
  const [editingOrderPaymentMethod, setEditingOrderPaymentMethod] = useState<'cash' | 'pos' | 'online'>('pos');
  const [editingOrderStatus, setEditingOrderStatus] = useState<Order['status']>('pending');
  const [editingOrderSearchItem, setEditingOrderSearchItem] = useState('');
  const [editingOrderReason, setEditingOrderReason] = useState('');
  const [editingOrderError, setEditingOrderError] = useState<string | null>(null);
  const [showOrderDeleteConfirm, setShowOrderDeleteConfirm] = useState<boolean>(false);
  const [menuItemToDelete, setMenuItemToDelete] = useState<MenuItem | null>(null);

  // --- ADMIN SYSTEM TOAST ---
  const [adminToast, setAdminToastState] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const setAdminToast = (toast: { message: string; type: 'success' | 'error' } | null) => {
    if (toast?.type === 'error') {
      logFormError(toast.message);
    }
    setAdminToastState(toast);
  };

  useEffect(() => {
    if (adminToast) {
      const timer = setTimeout(() => {
        setAdminToast(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [adminToast]);

  // Helper function to recalculate statistics for all customers
  const handleRecalculateCustomerStats = (currentOrders: Order[], currentCustomers: Customer[]) => {
    if (!Array.isArray(currentCustomers)) return [];
    const safeOrders = Array.isArray(currentOrders) ? currentOrders : [];
    return currentCustomers.map(cust => {
      if (!cust) return cust;
      const customerOrders = safeOrders.filter(o => {
        if (!o) return false;
        const phoneMatch = o.customerPhone && cust.phone && o.customerPhone === cust.phone;
        const idMatch = o.customerId && cust.id && o.customerId === cust.id;
        return (idMatch || phoneMatch) && isValidSale(o);
      });
      const totalOrders = customerOrders.length;
      const totalSpent = customerOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      return {
        ...cust,
        totalOrders,
        totalSpent
      };
    });
  };

  // --- STATE FOR ALL SALES & ORDER HISTORY TAB ---
  const [historyDateFilter, setHistoryDateFilter] = useState<'all' | 'today' | 'yesterday' | 'last7' | 'custom'>('all');
  const [historyStartDate, setHistoryStartDate] = useState(getPersianDate());
  const [historyEndDate, setHistoryEndDate] = useState(getPersianDate());
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>('all');
  const [historyPaymentFilter, setHistoryPaymentFilter] = useState<string>('all');
  const [historyOrderTypeFilter, setHistoryOrderTypeFilter] = useState<'all' | 'normal' | 'preorder'>('all');
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyOrdersPage, setHistoryOrdersPage] = useState(1);

  // Computed filtered history orders
  const filteredHistoryOrders = useMemo(() => {
    const res = orders.filter(order => {
      // 1. Text search
      if (historySearchQuery) {
        const query = normalizePersianString(historySearchQuery);
        const nameMatch = normalizePersianString(order.customerName).includes(query);
        const phoneMatch = normalizePersianString(order.customerPhone).includes(query);
        const orderNumMatch = normalizePersianString(order.orderNumber).includes(query);
        const itemsMatch = order.items.some(i => normalizePersianString(i.name).includes(query));
        
        // Find customer and match membershipCode or customerCode
        const customer = customers.find(c => c.id === order.customerId);
        const membershipCodeMatch = customer?.membershipCode && normalizePersianString(customer.membershipCode).includes(query);
        const customerCodeMatch = customer?.customerCode && normalizePersianString(customer.customerCode).includes(query);

        if (!nameMatch && !phoneMatch && !orderNumMatch && !itemsMatch && !membershipCodeMatch && !customerCodeMatch) {
          return false;
        }
      }

      // 2. Status filter
      if (historyStatusFilter !== 'all' && order.status !== historyStatusFilter) {
        return false;
      }

      // 3. Payment method filter
      if (historyPaymentFilter !== 'all' && order.paymentMethod !== historyPaymentFilter) {
        return false;
      }

      // 3.5. Order Type Filter (Pre-Order vs Instant)
      if (historyOrderTypeFilter === 'preorder' && !order.isPreOrder) {
        return false;
      }
      if (historyOrderTypeFilter === 'normal' && order.isPreOrder) {
        return false;
      }

      // 4. Date filter
      const orderDate = order.createdAt.split(' ')[0]; // e.g. "1405/04/24"
      const todayStr = getPersianDate(); // e.g. "1405/04/24"
      
      if (historyDateFilter === 'today') {
        if (orderDate !== todayStr) return false;
      } else if (historyDateFilter === 'yesterday') {
        const yesterday = new Date(Date.now() - 86400000);
        const yesterdayStr = getPersianDate(yesterday);
        if (orderDate !== yesterdayStr) return false;
      } else if (historyDateFilter === 'last7') {
        const last7Days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
          return getPersianDate(d);
        });
        if (!last7Days.includes(orderDate)) return false;
      } else if (historyDateFilter === 'custom') {
        if (historyStartDate && orderDate < historyStartDate) return false;
        if (historyEndDate && orderDate > historyEndDate) return false;
      }

      return true;
    });
    return [...res].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, customers, historyDateFilter, historyStartDate, historyEndDate, historyStatusFilter, historyPaymentFilter, historyOrderTypeFilter, historySearchQuery]);

  // Totals for filtered history orders
  const filteredHistoryTotals = useMemo(() => {
    let totalSales = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalDelivery = 0;
    
    filteredHistoryOrders.filter(isValidSale).forEach(o => {
      totalSales += o.totalAmount;
      totalDiscount += o.discount;
      totalTax += o.tax;
      totalDelivery += o.deliveryFee;
    });

    return {
      count: filteredHistoryOrders.length,
      totalSales,
      totalDiscount,
      totalTax,
      totalDelivery
    };
  }, [filteredHistoryOrders]);

  // --- ORDER EDITING FUNCTIONS ---
  const handleStartEditOrder = async (order: Order) => {
    // Look for items in the order, in state `orders`, or in localStorage `otragh_orders`
    let initialItems = (order.items && order.items.length > 0) ? [...order.items] : [];

    if (initialItems.length === 0) {
      const stateOrder = orders.find(o => o.id === order.id || o.orderNumber === order.orderNumber);
      if (stateOrder && stateOrder.items && stateOrder.items.length > 0) {
        initialItems = [...stateOrder.items];
      }
    }

    if (initialItems.length === 0) {
      try {
        const rawLocal = localStorage.getItem('otragh_orders');
        if (rawLocal) {
          const parsedLocal: Order[] = JSON.parse(rawLocal);
          const found = parsedLocal.find(o => o.id === order.id || o.orderNumber === order.orderNumber);
          if (found && found.items && found.items.length > 0) {
            initialItems = [...found.items];
          }
        }
      } catch {
        // ignore
      }
    }

    setEditingOrder(order);
    setEditingOrderItems(initialItems);
    setEditingOrderDiscount(order.discount || 0);
    setEditingOrderDeliveryFee(order.deliveryFee || 0);
    setEditingOrderTax(order.tax || 0);
    setEditingOrderPaymentMethod(order.paymentMethod);
    setEditingOrderStatus(order.status);
    setEditingOrderSearchItem('');
    setEditingOrderReason('');
    setEditingOrderError(null);
    setEditingOrderSaving(false);
    setShowOrderDeleteConfirm(false);

    // Fetch full order with items from API if connected
    if (isApiConnected && order.id) {
      if (initialItems.length === 0) {
        setEditingOrderLoading(true);
      }
      try {
        const fullOrder = await fetchAdminOrder(order.id);
        if (fullOrder) {
          setEditingOrder(fullOrder);
          if (fullOrder.items && fullOrder.items.length > 0) {
            setEditingOrderItems([...fullOrder.items]);
          }
          if (fullOrder.discount !== undefined) setEditingOrderDiscount(fullOrder.discount);
          if (fullOrder.deliveryFee !== undefined) setEditingOrderDeliveryFee(fullOrder.deliveryFee);
          if (fullOrder.paymentMethod) setEditingOrderPaymentMethod(fullOrder.paymentMethod);
          if (fullOrder.status) setEditingOrderStatus(fullOrder.status);

          // Update cache in `orders`
          setOrders(prev => prev.map(o => (o.id === order.id ? { ...o, ...fullOrder, items: fullOrder.items.length > 0 ? fullOrder.items : o.items } : o)));
        }
      } catch (err) {
        console.error('Failed to fetch full order details for edit:', err);
      } finally {
        setEditingOrderLoading(false);
      }
    }
  };

  const handleOpenInvoice = async (order: Order) => {
    let targetOrder = order;
    if (!targetOrder.items || targetOrder.items.length === 0) {
      const cached = orders.find(o => o.id === order.id || o.orderNumber === order.orderNumber);
      if (cached && cached.items && cached.items.length > 0) {
        targetOrder = { ...targetOrder, items: cached.items };
      } else {
        try {
          const raw = localStorage.getItem('otragh_orders');
          if (raw) {
            const parsed: Order[] = JSON.parse(raw);
            const found = parsed.find(o => o.id === order.id || o.orderNumber === order.orderNumber);
            if (found && found.items && found.items.length > 0) {
              targetOrder = { ...targetOrder, items: found.items };
            }
          }
        } catch {}
      }
    }
    setSelectedInvoiceOrder(targetOrder);

    if (isApiConnected && order.id && (!targetOrder.items || targetOrder.items.length === 0)) {
      try {
        const fullOrder = await fetchAdminOrder(order.id);
        if (fullOrder && fullOrder.items && fullOrder.items.length > 0) {
          setSelectedInvoiceOrder(fullOrder);
          setOrders(prev => prev.map(o => (o.id === order.id ? { ...o, ...fullOrder, items: fullOrder.items } : o)));
        }
      } catch (err) {
        console.error('Failed to fetch order for invoice preview:', err);
      }
    }
  };

  const fetchOrderItemsForCustomer = async (customer: Customer) => {
    if (!customer) return;
    const custId = customer.id;
    const custPhone = customer.phone;

    // 1. Instant hydration from localStorage `otragh_orders` if available
    try {
      const raw = localStorage.getItem('otragh_orders');
      if (raw) {
        const parsed: Order[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setOrders(prev => {
            let changed = false;
            const updated = prev.map(o => {
              const belongs = (custId && o.customerId === custId) || (custPhone && o.customerPhone === custPhone);
              if (belongs && (!o.items || o.items.length === 0)) {
                const match = parsed.find(p => p.id === o.id || p.orderNumber === o.orderNumber);
                if (match && match.items && match.items.length > 0) {
                  changed = true;
                  return { ...o, items: match.items };
                }
              }
              return o;
            });
            return changed ? updated : prev;
          });
        }
      }
    } catch {
      // ignore
    }

    // 2. Fetch full order for orders lacking items via API
    if (isApiConnected) {
      const custOrders = orders.filter(
        o => (custId && o.customerId === custId) || (custPhone && o.customerPhone === custPhone)
      );
      const needFetch = custOrders.filter(
        o => o.id && (!o.items || o.items.length === 0) && !attemptedOrderFetchIds.current.has(o.id)
      );
      if (needFetch.length === 0) return;

      setLoadingCustomerOrderIds(prev => {
        const next = { ...prev };
        needFetch.forEach(o => {
          next[o.id] = true;
          attemptedOrderFetchIds.current.add(o.id);
        });
        return next;
      });

      await Promise.allSettled(
        needFetch.map(async (o) => {
          try {
            const fullOrder = await fetchAdminOrder(o.id);
            if (fullOrder && fullOrder.items && fullOrder.items.length > 0) {
              setOrders(prev => prev.map(item => item.id === o.id ? { ...item, ...fullOrder, items: fullOrder.items } : item));
            }
          } catch (err) {
            console.error(`Failed to fetch items for order ${o.id}:`, err);
          } finally {
            setLoadingCustomerOrderIds(prev => ({ ...prev, [o.id]: false }));
          }
        })
      );
    }
  };

  const handleFetchSingleOrderItems = async (orderId: string) => {
    if (!isApiConnected || !orderId) return;
    attemptedOrderFetchIds.current.delete(orderId);
    setLoadingCustomerOrderIds(prev => ({ ...prev, [orderId]: true }));
    try {
      const fullOrder = await fetchAdminOrder(orderId);
      if (fullOrder && fullOrder.items && fullOrder.items.length > 0) {
        setOrders(prev => prev.map(item => item.id === orderId ? { ...item, ...fullOrder, items: fullOrder.items } : item));
      }
    } catch (err) {
      console.error(`Failed to fetch items for order ${orderId}:`, err);
    } finally {
      attemptedOrderFetchIds.current.add(orderId);
      setLoadingCustomerOrderIds(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const handleOpenCustomerDetail = (cust: Customer) => {
    setSelectedCustomerDetail(cust);
    setIsEditingCustomer(false);
    void fetchOrderItemsForCustomer(cust);
    if (!isApiConnected) return;
    void fetchAdminCustomer(cust.id)
      .then((full) => {
        setSelectedCustomerDetail(full);
        setCustomers((prev) => prev.map((row) => (row.id === full.id ? { ...row, ...full } : row)));
      })
      .catch(() => {
        // Keep list row if detail refetch fails.
      });
  };

  useEffect(() => {
    if (!selectedCustomerDetail) return;
    void fetchOrderItemsForCustomer(selectedCustomerDetail);
  }, [selectedCustomerDetail?.id, selectedCustomerDetail?.phone, isApiConnected]);

  const handleUpdateEditingItemQty = (menuItemId: string, newQty: number) => {
    if (newQty <= 0) {
      setEditingOrderItems(prev => prev.filter(item => item.menuItemId !== menuItemId));
      return;
    }
    setEditingOrderItems(prev => prev.map(item => 
      item.menuItemId === menuItemId ? { ...item, quantity: newQty } : item
    ));
  };

  const handleAddEditingOrderItem = (menuItem: MenuItem) => {
    const existing = editingOrderItems.find(item => item.menuItemId === menuItem.id);
    const nextQty = existing
      ? roundSalesQty(existing.quantity + salesQtyStep(menuItem.unit), menuItem.unit)
      : initialSalesQty(menuItem.unit);
    setEditingOrderItemQty(menuItem, nextQty);
  };

  const setEditingOrderItemQty = (menuItem: MenuItem, qty: number) => {
    const rounded = roundSalesQty(qty, menuItem.unit);
    if (rounded <= 0) {
      setEditingOrderItems(prev => prev.filter(item => item.menuItemId !== menuItem.id));
      return;
    }
    setEditingOrderItems(prev => {
      const existing = prev.find(item => item.menuItemId === menuItem.id);
      if (existing) {
        return prev.map(item => item.menuItemId === menuItem.id ? { ...item, quantity: rounded, unit: menuItem.unit } : item);
      }
      return [...prev, {
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: rounded,
        unit: menuItem.unit,
      }];
    });
  };

  const handleRemoveEditingOrderItem = (menuItemId: string) => {
    setEditingOrderItems(prev => prev.filter(item => item.menuItemId !== menuItemId));
  };

  const { subtotal: editingOrderSubtotal, tax: editingOrderCalculatedTax, total: editingOrderCalculatedTotal } = useMemo(() => {
    return calculateOrderTotals(
      editingOrderItems,
      editingOrderDiscount,
      settings.taxPercent,
      editingOrderItems.length > 0 ? editingOrderDeliveryFee : 0
    );
  }, [editingOrderItems, editingOrderDiscount, settings.taxPercent, editingOrderDeliveryFee]);

  // Function to dynamically update order statuses & send simulated SMS updates
  const handleUpdateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (targetOrder && newStatus === 'confirmed') {
      // Trigger simulated SMS notification only on confirmation
      const smsContent = `مشتری گرامی ${targetOrder.customerName}، سفارش شما به شماره فاکتور ${targetOrder.orderNumber} تایید شد و در حال آماده‌سازی است. تخمین تحویل: ۴۵ دقیقه.\nباتشکر، مرغ بریان اتراق ساری\nتلفن تماس: ${settings.phone}`;
      
      // Show simulated SMS alert on screen
      setSmsToast({ phone: targetOrder.customerPhone, message: smsContent });
      
      // Clear toast after 4.5 seconds
      setTimeout(() => {
        setSmsToast(null);
      }, 4500);
    }

    if (isApiConnected && (newStatus === 'confirmed' || newStatus === 'completed' || newStatus === 'cancelled')) {
      try {
        const updated = await transitionAdminOrder(orderId, newStatus);
        setOrders(prev => prev.map(o => (o.id === orderId ? updated : o)));
      } catch (err) {
        alert(catalogErrorMessage(err, 'تغییر وضعیت سفارش ناموفق بود.'));
      }
      return;
    }

    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return { ...o, status: newStatus };
      }
      return o;
    }));
  };

  const handleVoidOrder = async (order: Order) => {
    if (order.status === 'voided') return;
    if (!confirm(`فاکتور شماره ${order.orderNumber} باطل شود؟ سوابق آن حذف نخواهد شد.`)) return;

    try {
      if (isApiConnected) {
        const voided = await voidAdminOrder(order.id, 'voided_by_admin');
        setOrders(prev => prev.map(current => (current.id === order.id ? voided : current)));
      } else {
        setOrders(prev => prev.map(current => (current.id === order.id ? { ...current, status: 'voided' } : current)));
      }
      setAdminToast({ message: `فاکتور شماره ${order.orderNumber} باطل شد و در سوابق باقی ماند.`, type: 'success' });
    } catch (err) {
      setAdminToast({ message: `خطا در ابطال فاکتور: ${catalogErrorMessage(err, 'عملیات ناموفق بود.')}`, type: 'error' });
    }
  };

  const handleAdminReorder = async (order: Order) => {
    if (order.status !== 'cancelled' && order.status !== 'voided') return;

    let sourceOrder = order;
    if (isApiConnected) {
      try {
        sourceOrder = await fetchAdminOrder(order.id);
      } catch (err) {
        alert(catalogErrorMessage(err, 'دریافت جزئیات سفارش برای سفارش مجدد ناموفق بود.'));
        return;
      }
    }

    const unavailable: string[] = [];
    const reordered = sourceOrder.items.flatMap((item) => {
      const menuItem = menuItems.find((candidate) => candidate.id === item.menuItemId);
      if (!menuItem || !menuItem.isAvailable || (menuItem.dailyStock !== undefined && menuItem.dailyStock <= 0)) {
        unavailable.push(item.name);
        return [];
      }
      const quantity = menuItem.dailyStock !== undefined
        ? Math.min(item.quantity, menuItem.dailyStock)
        : item.quantity;
      if (quantity < item.quantity) unavailable.push(`${item.name} (موجودی کافی نیست)`);
      return [{ menuItemId: menuItem.id, name: menuItem.name, price: menuItem.price, quantity }];
    });

    if (reordered.length === 0) {
      alert(`هیچ‌یک از اقلام سفارش «${sourceOrder.orderNumber}» در حال حاضر قابل سفارش نیست.`);
      return;
    }
    setSelectedCustomerId(order.customerId);
    setPosCart(reordered);
    setPosDiscount(0);
    setPosPaymentMethod(order.paymentMethod);
    setActiveTab('pos');
    navigate('/admin/pos');
    if (unavailable.length > 0) {
      alert(`برخی اقلام به دلیل تغییر موجودی یا در دسترس نبودن منتقل نشدند: ${unavailable.join('، ')}`);
    }
  };

  // --- COMPUTED EOD DATA ---
  const todayEODData = useMemo(() => {
    const todayStr = getPersianDate(); // YYYY/MM/DD (English numerals)
    const todayOrders = orders.filter(o => o.createdAt.startsWith(todayStr));
    const completedToday = todayOrders.filter(o => o.status === 'completed');
    
    const invoiceCount = completedToday.length;
    
    // Aggregated sales by payment method
    const cashSales = completedToday.filter(o => o.paymentMethod === 'cash').reduce((sum, o) => sum + o.totalAmount, 0);
    const posSales = completedToday.filter(o => o.paymentMethod === 'pos').reduce((sum, o) => sum + o.totalAmount, 0);
    const onlineSales = completedToday.filter(o => o.paymentMethod === 'online').reduce((sum, o) => sum + o.totalAmount, 0);
    const snappFoodSales = 0;
    
    const totalSales = cashSales + posSales + onlineSales + snappFoodSales;
    
    // Total discounts
    const totalDiscounts = completedToday.reduce((sum, o) => sum + o.discount, 0);
    
    // Dish quantities sold today
    const dishCounts: { [key: string]: { name: string; quantity: number; revenue: number } } = {};
    completedToday.forEach(o => {
      o.items.forEach(it => {
        if (!dishCounts[it.menuItemId]) {
          dishCounts[it.menuItemId] = { name: it.name, quantity: 0, revenue: 0 };
        }
        dishCounts[it.menuItemId].quantity += it.quantity;
        dishCounts[it.menuItemId].revenue += it.quantity * it.price;
      });
    });
    
    const popularDishes = Object.values(dishCounts).sort((a, b) => b.quantity - a.quantity);
    
    return {
      date: todayStr,
      invoiceCount,
      cashSales,
      posSales,
      onlineSales,
      snappFoodSales,
      totalSales,
      totalDiscounts,
      popularDishes
    };
  }, [orders]);

  // --- COMPUTED STATS ---
  const localStats = useMemo(() => {
    const cleanToday = normalizeDateDigits(getPersianDate());
    const yesterday = new Date(Date.now() - 86400000);
    const cleanYesterday = normalizeDateDigits(getPersianDate(yesterday));

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      return normalizeDateDigits(getPersianDate(d));
    });

    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      return normalizeDateDigits(getPersianDate(d));
    });

    const filteredOrders = orders.filter(order => {
      if (!order.createdAt) return false;
      let datePart = order.createdAt.split(' ')[0];
      if (order.createdAt.includes('T') && !datePart.includes('/')) {
        datePart = formatOrderDateTime(order.createdAt).split(' ')[0];
      }
      const orderDate = normalizeDateDigits(datePart);
      
      if (dashboardDateFilter === 'today') {
        return orderDate === cleanToday;
      } else if (dashboardDateFilter === 'yesterday') {
        return orderDate === cleanYesterday;
      } else if (dashboardDateFilter === 'last7') {
        return last7Days.includes(orderDate);
      } else if (dashboardDateFilter === 'last30') {
        return last30Days.includes(orderDate);
      }
      return true; // 'all'
    });

    const validSaleOrders = filteredOrders.filter(isValidSale);

    const totalSales = validSaleOrders
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    
    const salesCash = validSaleOrders
      .filter(o => o.paymentMethod === 'cash')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const salesPOS = validSaleOrders
      .filter(o => o.paymentMethod === 'pos')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const salesOnline = validSaleOrders
      .filter(o => o.paymentMethod === 'online')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const totalOrdersCount = dashboardDateFilter === 'all' ? orders.length : filteredOrders.length;
    const completedOrdersCount = validSaleOrders.filter(o => o.status === 'completed').length;
    const pendingOrdersCount = orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length;
    const totalCustomersCount = dashboardDateFilter === 'all' 
      ? customers.length 
      : customers.filter(c => validSaleOrders.some(o => o.customerId === c.id || o.customerPhone === c.phone)).length;

    // Daily distribution calculation helper
    const categoryPopularity = menuItems.map(item => {
      const quantitySold = validSaleOrders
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
      averageTicket: totalOrdersCount > 0 ? Math.round(totalSales / totalOrdersCount) : 0,
      topItems: categoryPopularity.slice(0, 5),
      filteredOrders
    };
  }, [orders, customers, menuItems, dashboardDateFilter]);

  const stats = useMemo(() => {
    if (!dashboardApi) return localStats;

    if (dashboardDateFilter === 'all') {
      const apiSales = dashboardApi.sales?.total_amount || 0;
      const apiOrders = dashboardApi.sales?.orders_count || 0;
      const effectiveSales = Math.max(apiSales, localStats.totalSales);
      const effectiveOrders = Math.max(apiOrders, localStats.totalOrdersCount, orders.length);
      const effectiveAvg = effectiveOrders > 0 
        ? Math.round(effectiveSales / effectiveOrders) 
        : (dashboardApi.sales?.average_ticket || localStats.averageTicket);

      return {
        ...localStats,
        totalSales: effectiveSales,
        totalOrdersCount: effectiveOrders,
        completedOrdersCount: Math.max(localStats.completedOrdersCount, effectiveOrders),
        averageTicket: effectiveAvg,
        totalCustomersCount: Math.max(dashboardApi.customers?.new_count || 0, customers.length, localStats.totalCustomersCount),
        topItems: dashboardApi.top_items && dashboardApi.top_items.length > 0 && dashboardApi.top_items[0].quantity >= (localStats.topItems[0]?.quantity || 0)
          ? dashboardApi.top_items.map((t) => ({ name: t.name, quantity: t.quantity, revenue: t.revenue }))
          : localStats.topItems,
      };
    }

    const apiSales = dashboardApi.sales?.total_amount || 0;
    const apiOrders = dashboardApi.sales?.orders_count || 0;
    const effectiveSales = apiSales > 0 ? apiSales : localStats.totalSales;
    const effectiveOrders = apiOrders > 0 ? apiOrders : localStats.totalOrdersCount;
    const effectiveAvg = effectiveOrders > 0 
      ? Math.round(effectiveSales / effectiveOrders) 
      : (dashboardApi.sales?.average_ticket || localStats.averageTicket);

    return {
      ...localStats,
      totalSales: effectiveSales,
      totalOrdersCount: effectiveOrders,
      completedOrdersCount: effectiveOrders,
      averageTicket: effectiveAvg,
      totalCustomersCount: dashboardApi.customers?.new_count || localStats.totalCustomersCount,
      topItems: dashboardApi.top_items && dashboardApi.top_items.length > 0
        ? dashboardApi.top_items.map((t) => ({ name: t.name, quantity: t.quantity, revenue: t.revenue }))
        : localStats.topItems,
    };
  }, [dashboardApi, localStats, dashboardDateFilter, customers.length, orders.length]);

  // --- DASHBOARD ORDERS TO SHOW (ALL PENDING/CONFIRMED ORDERS + DATE FILTERED ORDERS) ---
  const dashboardOrdersToShow = useMemo(() => {
    // 1. Get all pending and confirmed orders in the entire system (kitchen orders)
    const activeOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed');
    // 2. Get the date-filtered orders
    const dateFilteredOrders = stats.filteredOrders.filter(isValidSale);

    // 3. Combine them using Map to ensure unique records by ID
    const combinedMap = new Map<string, Order>();
    dateFilteredOrders.forEach(o => combinedMap.set(o.id, o));
    activeOrders.forEach(o => combinedMap.set(o.id, o));

    // 4. Return as list sorted descending by createdAt date
    return Array.from(combinedMap.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, stats.filteredOrders]);

  const dashboardOrdersPageSize = 10;
  const totalDashboardOrdersPages = Math.ceil(dashboardOrdersToShow.length / dashboardOrdersPageSize);
  const activeDashboardOrdersPage = Math.max(1, Math.min(dashboardOrdersPage, totalDashboardOrdersPages));

  const paginatedDashboardOrders = useMemo(() => {
    const startIndex = (activeDashboardOrdersPage - 1) * dashboardOrdersPageSize;
    return dashboardOrdersToShow.slice(startIndex, startIndex + dashboardOrdersPageSize);
  }, [dashboardOrdersToShow, activeDashboardOrdersPage]);

  const historyOrdersPageSize = 15;
  const totalHistoryOrdersPages = Math.ceil(filteredHistoryOrders.length / historyOrdersPageSize);
  const activeHistoryOrdersPage = Math.max(1, Math.min(historyOrdersPage, totalHistoryOrdersPages));

  const paginatedHistoryOrders = useMemo(() => {
    const startIndex = (activeHistoryOrdersPage - 1) * historyOrdersPageSize;
    // We keep the list ordered by date descending (newest first)
    return filteredHistoryOrders.slice(startIndex, startIndex + historyOrdersPageSize);
  }, [filteredHistoryOrders, activeHistoryOrdersPage]);

  // Reset page states on filter changes
  useEffect(() => {
    setDashboardOrdersPage(1);
  }, [dashboardDateFilter]);

  useEffect(() => {
    setHistoryOrdersPage(1);
  }, [historyDateFilter, historyStartDate, historyEndDate, historyStatusFilter, historyPaymentFilter, historySearchQuery]);


  // --- HANDLERS & OPERATIONS ---

  // 1. ADD / EDIT CUSTOMERS
  const handleCreateCustomer = async (
    name: string,
    phone: string,
    address: string,
    isQuick = false,
    birthDate = '',
    _gender: 'male' | 'female' = 'male',
    customerCode = '',
  ) => {
    if (!name || !phone) return null;

    const trimmedCode = sanitizeSubscriptionCodeInput(customerCode);
    if (trimmedCode && !isValidSubscriptionCode(trimmedCode)) {
      alert(SUBSCRIPTION_CODE_INVALID);
      return null;
    }

    if (isApiConnected) {
      try {
        const created = await createAdminCustomer({
          name: name.trim(),
          phone: convertPersianDigitsToEnglish(phone).trim(),
          birth_date: birthDate ? normalizeBirthDateForApi(birthDate) : null,
          gender: _gender,
          customer_code: trimmedCode || undefined,
          address: address.trim()
            ? {
                recipient_name: name.trim(),
                recipient_phone: convertPersianDigitsToEnglish(phone).trim(),
                address_line: address.trim(),
              }
            : undefined,
        });
        setCustomers(prev => [...prev, created]);
        if (isQuick) {
          setSelectedCustomerId(created.id);
          setQuickCustName('');
          setQuickCustPhone('');
          setQuickCustAddress('');
          setQuickCustCode('');
          setShowQuickCustomerModal(false);
        } else {
          setNewCustName('');
          setNewCustPhone('');
          setNewCustAddress('');
          setNewCustBirthDate('');
          setNewCustGender('male');
          setNewCustCode('');
          setIsAddingCustomer(false);
        }
        return created;
      } catch (err) {
        alert(catalogErrorMessage(err, 'ثبت مشتری در سرور ناموفق بود.'));
        return null;
      }
    }

    const numericCodes = (customers || [])
      .map(c => parseInt(c.customerCode || c.membershipCode || '0', 10))
      .filter(num => !isNaN(num) && num > 0);
    const maxCode = numericCodes.length > 0 ? Math.max(...numericCodes) : 1000;
    const nextCode = maxCode + 1;

    const assignedCode = trimmedCode || String(nextCode);
    const newCust: Customer = {
      id: 'c_' + Date.now(),
      name,
      phone,
      address,
      joinDate: getPersianDate(),
      totalOrders: 0,
      totalSpent: 0,
      membershipCode: assignedCode,
      customerCode: assignedCode,
      customerCodeIsManual: Boolean(trimmedCode),
      birthDate: birthDate ? formatBirthDateInput(birthDate.trim()) : undefined,
      gender: _gender
    };

    setCustomers(prev => [...prev, newCust]);
    if (isQuick) {
      setSelectedCustomerId(newCust.id);
      setQuickCustName('');
      setQuickCustPhone('');
      setQuickCustAddress('');
      setQuickCustCode('');
      setShowQuickCustomerModal(false);
    } else {
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
      setNewCustBirthDate('');
      setNewCustGender('male');
      setNewCustCode('');
      setIsAddingCustomer(false);
    }
    return newCust;
  };

  // 2. POS ORDER PLACEMENT
  const addToCart = (item: MenuItem) => {
    if (!item.isAvailable) return;
    const existing = posCart.find(i => i.menuItemId === item.id);
    const currentQty = existing ? existing.quantity : 0;
    const step = salesQtyStep(item.unit);
    const nextQty = existing ? roundSalesQty(currentQty + step, item.unit) : initialSalesQty(item.unit);
    setPosItemQty(item, nextQty);
  };

  const removeFromCart = (id: string) => {
    setPosCart(posCart.filter(i => i.menuItemId !== id));
  };

  const setPosItemQty = (item: MenuItem, qty: number) => {
    const rounded = roundSalesQty(qty, item.unit);
    if (rounded <= 0) {
      setPosCart(prev => prev.filter(i => i.menuItemId !== item.id));
      return;
    }
    if (item.dailyStock !== undefined && item.dailyStock >= 0 && rounded > item.dailyStock) {
      alert(`موجودی روزانه برای ${item.name} کافی نیست. (موجودی باقیمانده: ${item.dailyStock.toLocaleString('fa-IR')} ${getSalesUnitConfig(item.unit).shortLabel})`);
      return;
    }
    setPosCart(prev => {
      const existing = prev.find(i => i.menuItemId === item.id);
      if (existing) {
        return prev.map(i => i.menuItemId === item.id ? { ...i, quantity: rounded, unit: item.unit } : i);
      }
      return [...prev, { menuItemId: item.id, name: item.name, price: item.price, quantity: rounded, unit: item.unit }];
    });
  };

  const updateCartQty = (id: string, qty: number) => {
    const menuItem = menuItems.find(m => m.id === id);
    if (menuItem) {
      setPosItemQty(menuItem, qty);
      return;
    }
    if (qty <= 0) {
      removeFromCart(id);
      return;
    }
    setPosCart(prev => prev.map(i => i.menuItemId === id ? { ...i, quantity: qty } : i));
  };

  const { subtotal: cartSubtotal, tax: cartTax, total: cartTotal } = useMemo(() => {
    const deliveryFeeAmount = posDeliveryType === 'pickup' ? 0 : posDeliveryFee;
    const packagingFee = packagingPrices[posPackagingType] || 0;
    return calculateOrderTotals(posCart, posDiscount, settings.taxPercent, deliveryFeeAmount, packagingFee);
  }, [posCart, posDiscount, settings.taxPercent, posDeliveryType, posDeliveryFee, posPackagingType, packagingPrices]);

  const handlePlaceOrder = async () => {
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

    const paymentMethod: 'cash' | 'pos' | 'online' =
      posPaymentMethod === 'cash' || posPaymentMethod === 'online' ? posPaymentMethod : 'pos';

    if (isApiConnected) {
      try {
        const customerIdNum = Number(customer.id);
        if (!Number.isFinite(customerIdNum)) {
          alert('شناسه مشتری برای ثبت سفارش در سرور معتبر نیست.');
          return;
        }
        const deliveryFeeAmount = posDeliveryType === 'pickup' ? 0 : posDeliveryFee;
        const packagingFee = packagingPrices[posPackagingType] || 0;
        const { order: newOrder } = await createAdminOrder({
          customer_id: customerIdNum,
          items: posCart.map((it) => ({
            menu_item_id: Number(it.menuItemId),
            quantity: it.quantity,
          })),
          payment_method: paymentMethod,
          discount: posDiscount || undefined,
          delivery_fee: deliveryFeeAmount,
          idempotencyKey: crypto.randomUUID(),
        });
        if (posDeliveryType === 'pickup') {
          newOrder.deliveryType = 'pickup';
          newOrder.deliveryFee = 0;
          newOrder.customerAddress = 'تحویل حضوری در فروشگاه';
        } else {
          newOrder.deliveryType = 'delivery';
          newOrder.deliveryFee = deliveryFeeAmount;
        }
        newOrder.packagingType = posPackagingType;
        newOrder.packagingFee = packagingFee;

        setOrders(prev => [newOrder, ...prev]);
        setCustomers(prev => prev.map(c => {
          if (c.id === customer.id) {
            return {
              ...c,
              totalOrders: c.totalOrders + 1,
              totalSpent: c.totalSpent + newOrder.totalAmount
            };
          }
          return c;
        }));
        setMenuItems(prev => prev.map(m => {
          const orderedItem = posCart.find(item => item.menuItemId === m.id);
          if (orderedItem && m.dailyStock !== undefined && m.dailyStock >= 0) {
            const remainingStock = Math.max(0, m.dailyStock - orderedItem.quantity);
            return {
              ...m,
              dailyStock: remainingStock,
              isAvailable: remainingStock > 0 ? m.isAvailable : false
            };
          }
          return m;
        }));
        setSelectedInvoiceOrder(newOrder);
        setPosCart([]);
        setPosDiscount(0);
        setSelectedCustomerId('');
        setPosPackagingType('none');
        setPosDeliveryType('pickup');
        setPosDeliveryFee(0);
        setPosPaymentMethod('pos');
      } catch (err) {
        alert(catalogErrorMessage(err, 'ثبت سفارش در سرور ناموفق بود.'));
      }
      return;
    }

    let nextOrderNum = 1;
    const maxNum = orders.reduce((max, o) => {
      if (o.orderNumber) {
        const num = parseInt(formatNumericIdentifier(o.orderNumber), 10);
        return num > max ? num : max;
      }
      return max;
    }, 0);
    nextOrderNum = maxNum + 1;

    const deliveryFeeAmount = posDeliveryType === 'pickup' ? 0 : posDeliveryFee;
    const packagingFee = packagingPrices[posPackagingType] || 0;
    const orderNum = String(nextOrderNum);
    const newOrder: Order = {
      id: 'o_' + Date.now(),
      orderNumber: orderNum,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: posDeliveryType === 'pickup' ? 'تحویل حضوری در فروشگاه' : (customer.address || ''),
      items: [...posCart],
      subtotal: cartSubtotal,
      discount: posDiscount,
      tax: 0,
      deliveryFee: deliveryFeeAmount,
      totalAmount: cartTotal,
      paymentMethod,
      status: 'completed',
      createdAt: getPersianDateTime(),
      deliveryType: posDeliveryType === 'pickup' ? 'pickup' : 'delivery',
      packagingType: posPackagingType,
      packagingFee: packagingFee,
    };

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

    setOrders(prev => [newOrder, ...prev]);

    setMenuItems(prev => prev.map(m => {
      const orderedItem = posCart.find(item => item.menuItemId === m.id);
      if (orderedItem && m.dailyStock !== undefined && m.dailyStock >= 0) {
        const remainingStock = Math.max(0, m.dailyStock - orderedItem.quantity);
        return {
          ...m,
          dailyStock: remainingStock,
          isAvailable: remainingStock > 0 ? m.isAvailable : false
        };
      }
      return m;
    }));
    
    setSelectedInvoiceOrder(newOrder);

    setPosCart([]);
    setPosDiscount(0);
    setSelectedCustomerId('');
    setPosPackagingType('none');
    setPosDeliveryType('pickup');
    setPosDeliveryFee(0);
    setPosPaymentMethod('pos');
  };

  // Toggle Customer List Sorting
  const toggleCustomerSort = (field: typeof customerSortField) => {
    if (customerSortField === field) {
      setCustomerSortOrder(customerSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setCustomerSortField(field);
      setCustomerSortOrder('desc');
    }
    setCustomerPage(1);
  };

  // 2.5 REPORT CSV EXPORT
  const handleExportCSV = () => {
    if (filteredHistoryOrders.length === 0) return;

    // Header row
    const headers = ['شماره فاکتور', 'مشتری', 'شماره تماس', 'تاریخ و زمان ثبت', 'مبلغ کل (تومان)', 'روش پرداخت', 'وضعیت سفارش'];
    
    // Data rows
    const rows = filteredHistoryOrders.map(order => [
      formatNumericIdentifier(order.orderNumber),
      order.customerName || '',
      order.customerPhone || '',
      formatOrderDateTime(order.createdAt),
      order.totalAmount || 0,
      order.paymentMethod === 'pos' ? 'کارتخوان' : order.paymentMethod === 'cash' ? 'نقدی/محل' : 'آنلاین',
      order.status === 'pending' ? 'در انتظار تایید' : order.status === 'confirmed' ? 'تایید شده و در حال پخت' : order.status === 'completed' ? 'تحویل شده' : order.status === 'voided' ? 'باطل شده' : 'لغو شده'
    ]);

    // Build CSV Content (with UTF-8 BOM so Persian characters render correctly in Excel)
    const csvContent = "\uFEFF" + [
      headers.map(h => `"${h}"`).join(','), 
      ...rows.map(e => e.map(val => `"${String(val !== null && val !== undefined ? val : '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `report_sales_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearMenuImageFields = (previewUrl = menuFormImageUrl) => {
    if (previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setMenuFormImageUrl('');
    setMenuFormImageFile(null);
    setMenuFormMediaId(null);
  };

  const resolveMenuMediaId = async (): Promise<number | null> => {
    if (menuFormImageFile) {
      const media = await uploadMedia(menuFormImageFile, menuFormName.trim() || undefined);
      return media.id;
    }

    if (menuFormImageUrl.startsWith('data:')) {
      const blob = await (await fetch(menuFormImageUrl)).blob();
      const file = new File([blob], 'menu-image.jpg', { type: blob.type || 'image/jpeg' });
      const media = await uploadMedia(file, menuFormName.trim() || undefined);
      return media.id;
    }

    if (
      (menuFormImageUrl.startsWith('http://') || menuFormImageUrl.startsWith('https://'))
      && menuFormMediaId == null
    ) {
      const res = await fetch(menuFormImageUrl);
      if (!res.ok) {
        throw new Error('IMAGE_URL_FETCH_FAILED');
      }
      const blob = await res.blob();
      const file = new File([blob], 'menu-image.jpg', { type: blob.type || 'image/jpeg' });
      const media = await uploadMedia(file, menuFormName.trim() || undefined);
      return media.id;
    }

    return menuFormMediaId;
  };

  // 3. MENU MANAGEMENT
  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuFormName.trim() || menuFormPrice <= 0) return;

    const cleanedStock = convertPersianDigitsToEnglish(menuFormStock).trim();
    const parsedStock = cleanedStock === '' ? undefined : parsePersianNumber(cleanedStock);
    let finalIsAvailable = menuFormAvailable;
    if (parsedStock !== undefined && parsedStock <= 0) {
      finalIsAvailable = false;
    }

    const matchedCategory = categoriesList.find((c) => c.id === menuFormCategory);
    const finalCategory = matchedCategory?.id || defaultMenuCategoryId;

    if (isApiConnected) {
      const categoryId = Number(finalCategory);
      if (!finalCategory || !Number.isFinite(categoryId)) {
        setAdminToast({ message: 'دسته‌بندی معتبر انتخاب نشده است.', type: 'error' });
        return;
      }

      try {
        const mediaId = await resolveMenuMediaId();
        if (isEditingMenuItem) {
          const updated = await updateMenuItem(isEditingMenuItem.id, {
            version: isEditingMenuItem.version ?? 1,
            name: menuFormName.trim(),
            category_id: categoryId,
            price: menuFormPrice,
            unit: menuFormUnit,
            sales_unit: menuFormUnit,
            description: menuFormDesc,
            is_available: finalIsAvailable,
            tracks_daily_stock: parsedStock !== undefined,
            media_id: mediaId,
            ...(parsedStock === undefined
              ? { daily_stock: null }
              : { daily_stock: parsedStock }),
          });
          setMenuItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
          setIsEditingMenuItem(null);
        } else {
          const created = await createMenuItem({
            name: menuFormName.trim(),
            category_id: categoryId,
            price: menuFormPrice,
            unit: menuFormUnit,
            sales_unit: menuFormUnit,
            description: menuFormDesc,
            is_available: finalIsAvailable,
            tracks_daily_stock: parsedStock !== undefined,
            media_id: mediaId,
            ...(parsedStock === undefined ? {} : { daily_stock: parsedStock }),
          });
          setMenuItems((prev) => [created, ...prev]);
          setIsAddingMenuItem(false);
        }

        setMenuFormName('');
        setMenuFormUnit('portion');
        setMenuFormPrice(0);
        setMenuFormDesc('');
        setMenuFormAvailable(true);
        setMenuFormStock('');
        clearMenuImageFields();
        setMenuFormCategory(categoriesList[0]?.id || '');
        setAdminToast({ message: 'منو در سرور ذخیره شد.', type: 'success' });
        await onCatalogRefresh?.();
      } catch (err) {
        if (err instanceof Error && err.message === 'IMAGE_URL_FETCH_FAILED') {
          setAdminToast({
            message: 'لینک تصویر قابل دریافت نیست. فایل را از دستگاه آپلود کنید.',
            type: 'error',
          });
        } else {
          setAdminToast({
            message: catalogErrorMessage(err, 'ذخیره آیتم منو در سرور ناموفق بود.'),
            type: 'error',
          });
        }
      }
      return;
    }

    if (isEditingMenuItem) {
      // Edit mode
      setMenuItems(prev => prev.map(item => {
        if (item.id === isEditingMenuItem.id) {
          return {
            ...item,
            name: menuFormName.trim(),
            price: menuFormPrice,
            unit: menuFormUnit,
            category: finalCategory,
            description: menuFormDesc,
            isAvailable: finalIsAvailable,
            dailyStock: parsedStock,
            imageUrl: menuFormImageUrl || undefined,
            image: menuFormImageUrl || undefined
          };
        }
        return item;
      }));
      setIsEditingMenuItem(null);
      setAdminToast({ message: `آیتم "${menuFormName.trim()}" ویرایش شد`, type: 'success' });
    } else {
      // Add mode
      const newItem: MenuItem = {
        id: 'm_' + Date.now(),
        name: menuFormName.trim(),
        price: menuFormPrice,
        unit: menuFormUnit,
        category: finalCategory,
        description: menuFormDesc,
        isAvailable: finalIsAvailable,
        dailyStock: parsedStock,
        imageUrl: menuFormImageUrl || undefined,
        image: menuFormImageUrl || undefined
      };
      setMenuItems(prev => [newItem, ...prev]);
      setIsAddingMenuItem(false);
      setAdminToast({ message: `آیتم جدید "${menuFormName.trim()}" با موفقیت اضافه شد`, type: 'success' });
    }

    // Reset Form
    setMenuFormName('');
    setMenuFormUnit('portion');
    setMenuFormPrice(0);
    setMenuFormDesc('');
    setMenuFormAvailable(true);
    setMenuFormStock('');
    clearMenuImageFields();
    setMenuFormCategory(defaultMenuCategoryId);
  };

  const handleEditMenuClick = (item: MenuItem) => {
    setIsEditingMenuItem(item);
    setMenuFormName(item.name);
    setMenuFormUnit(getSalesUnitConfig(item.unit).id);
    setMenuFormPrice(item.price);
    
    const matchCat = categoriesList.find(c => c.id === item.category || c.name === item.category);
    if (matchCat) {
      setMenuFormCategory(matchCat.id);
    } else {
      setMenuFormCategory(item.category || defaultMenuCategoryId);
    }

    setMenuFormDesc(item.description);
    setMenuFormAvailable(item.isAvailable);
    setMenuFormStock(item.dailyStock !== undefined ? String(item.dailyStock) : '');
    if (menuFormImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(menuFormImageUrl);
    }
    setMenuFormImageFile(null);
    setMenuFormMediaId(item.mediaId ?? null);
    setMenuFormImageUrl(item.imageUrl || item.image || '');
  };

  // 4. SMS CAMPAIGNS (SMS.ir)
  const getGenderTitle = (gender?: string): string => {
    if (gender === 'female') return 'خانم';
    if (gender === 'male') return 'آقا';
    return 'آقا/خانم';
  };

  const formatSmsTextForCustomer = (template: string, customer: Partial<Customer>): string => {
    const genderTitle = getGenderTitle(customer.gender);
    let text = template;

    text = text.replace(/\{عنوان_نام\}/g, `${genderTitle} ${customer.name || ''}`);
    text = text.replace(/\{عنوان\}/g, genderTitle);
    text = text.replace(/\{جنسیت\}/g, genderTitle);
    text = text.replace(/\{نام\}/g, customer.name || '');
    text = text.replace(/\{تلفن\}/g, customer.phone || '');
    text = text.replace(/\{تاریخ_تولد\}/g, customer.birthDate || 'ثبت نشده');

    if (customer.gender === 'female') {
      text = text.replace(/آقا /g, 'خانم ');
    } else if (customer.gender === 'male') {
      text = text.replace(/خانم /g, 'آقا ');
    }

    return text;
  };

  const mapSmsSegment = (): 'all' | 'birthday_today' | 'inactive' | 'churn' | 'loyal' => {
    if (smsTargetGroup === 'inactive') return 'inactive';
    if (smsTargetGroup === 'churn') return 'churn';
    if (smsTargetGroup === 'birthday_today') return 'birthday_today';
    if (smsTargetGroup === 'loyal') return 'loyal';
    return 'all';
  };

  const localSmsRecipients = () => {
    if (smsTargetGroup === 'loyal') return customers.filter(c => c.totalOrders >= 5);
    if (smsTargetGroup === 'inactive') return customers.filter(c => c.totalOrders <= 1);
    if (smsTargetGroup === 'churn') return customers.filter(isCustomerChurnRisk);
    if (smsTargetGroup === 'birthday_today') return customers.filter(c => isBirthdayToday(c.birthDate));
    return customers;
  };

  const refreshSmsCampaigns = async () => {
    const { campaigns } = await fetchSmsCampaigns({ per_page: 50 });
    setSmsCampaigns(campaigns);
  };

  const handlePreviewSMS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsTitle || !smsMessage) return;

    setIsSendingSMS(true);
    setSmsSuccessMessage('');

    if (isApiConnected) {
      try {
        const campaign = await createSmsCampaign({
          title: smsTitle,
          message: smsMessage,
          segment: mapSmsSegment(),
          dry_run: true,
          idempotencyKey: crypto.randomUUID(),
        });
        await refreshSmsCampaigns();
        setSmsPreview({
          estimatedRecipients: campaign.recipientCount,
          estimatedCost: campaign.estimatedCost ?? 0,
        });
      } catch (err) {
        alert(catalogErrorMessage(err, 'بررسی گیرندگان پیامک ناموفق بود.'));
      } finally {
        setIsSendingSMS(false);
      }
      return;
    }

    const filteredRecipients = localSmsRecipients();
    setSmsPreview({
      estimatedRecipients: filteredRecipients.length,
      estimatedCost: filteredRecipients.length * 150,
    });
    setIsSendingSMS(false);
  };

  const handleConfirmSMS = async () => {
    if (!smsTitle || !smsMessage || !smsPreview) return;

    setIsSendingSMS(true);

    if (isApiConnected) {
      try {
        await createSmsCampaign({
          title: smsTitle,
          message: smsMessage,
          segment: mapSmsSegment(),
          dry_run: false,
          idempotencyKey: crypto.randomUUID(),
        });
        await refreshSmsCampaigns();
        setSmsSuccessMessage(
          `ارسال واقعی برای ${smsPreview.estimatedRecipients.toLocaleString('fa-IR')} گیرنده در صف قرار گرفت.`,
        );
        setSmsPreview(null);
        setSmsTitle('');
        setSmsMessage('');
        setTimeout(() => setSmsSuccessMessage(''), 6000);
      } catch (err) {
        alert(catalogErrorMessage(err, 'ارسال کمپین پیامک ناموفق بود.'));
      } finally {
        setIsSendingSMS(false);
      }
      return;
    }

    const filteredRecipients = localSmsRecipients();
    const newCampaign: SMSCampaign = {
      id: 'sms_' + Date.now(),
      title: smsTitle,
      message: smsMessage,
      recipientCount: filteredRecipients.length,
      estimatedCost: smsPreview.estimatedCost,
      sentCount: filteredRecipients.length,
      failedCount: 0,
      targetGroup: smsTargetGroup,
      sentAt: getPersianDateTime(),
      status: 'sent',
      dryRun: false,
    };

    setSmsCampaigns(prev => [newCampaign, ...prev]);
    setIsSendingSMS(false);
    setSmsPreview(null);
    setSmsSuccessMessage(`پیامک تبلیغاتی با موفقیت به ${filteredRecipients.length} مشتری در صف مخابرات ارسال شد.`);
    setSmsTitle('');
    setSmsMessage('');
    setTimeout(() => setSmsSuccessMessage(''), 6000);
  };

  const handleToggleCampaignMessages = async (campaign: SMSCampaign) => {
    if (expandedSmsCampaignId === campaign.id) {
      setExpandedSmsCampaignId(null);
      return;
    }
    setExpandedSmsCampaignId(campaign.id);
    if (!isApiConnected || campaign.dryRun || smsCampaignMessages[campaign.id]) return;
    try {
      const { messages } = await fetchSmsMessages({ campaignId: campaign.id, per_page: 50 });
      setSmsCampaignMessages(prev => ({ ...prev, [campaign.id]: messages }));
    } catch (err) {
      setAdminToast({
        message: catalogErrorMessage(err, 'بارگذاری وضعیت گیرندگان ناموفق بود.'),
        type: 'error',
      });
    }
  };

  const handleCancelCampaign = async (campaign: SMSCampaign) => {
    if (!isApiConnected) return;
    try {
      await cancelSmsCampaign(campaign.id, 'cancelled_from_admin_sms_panel');
      await refreshSmsCampaigns();
    } catch (err) {
      setAdminToast({
        message: catalogErrorMessage(err, 'لغو کمپین ناموفق بود.'),
        type: 'error',
      });
    }
  };

  // 5. UPDATE STORE SETTINGS
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      localStorage.setItem('otragh_packaging_prices', JSON.stringify(packagingPrices));
      localStorage.setItem('otragh_pos_delivery_fee', String(posDeliveryFeeFixed));
    } catch {}

    if (isApiConnected) {
      try {
        const updated = await updateAdminSettings({
          version: settings.version ?? 1,
          store_name: settingsName,
          phone: settingsPhone,
          address: settingsAddress,
          working_hours: settingsHours,
          delivery_fee: Number(settingsDelivery),
          tax_enabled: false,
          tax_percent: 0,
          is_open: isStoreOpen,
          online_ordering_enabled: isStoreOpen,
          daily_capacity: Number(dailyCapacity),
        });
        setSettings(updated);
        setSettingsSaveSuccess(true);
        setTimeout(() => setSettingsSaveSuccess(false), 4000);
        await onCatalogRefresh?.();
      } catch (err) {
        setAdminToast({
          message: catalogErrorMessage(err, 'ذخیره تنظیمات در سرور ناموفق بود.'),
          type: 'error',
        });
      }
      return;
    }

    setSettings({
      name: settingsName,
      phone: settingsPhone,
      address: settingsAddress,
      workingHours: settingsHours,
      deliveryFee: Number(settingsDelivery),
      taxPercent: 0,
      isStoreOpen: isStoreOpen,
      dailyCapacity: Number(dailyCapacity),
    });
    setSettingsSaveSuccess(true);
    setTimeout(() => setSettingsSaveSuccess(false), 4000);
  };

  // --- UTILITY FILTERS ---
  const isCustomerChurnRisk = (c: Customer) => {
    const customerOrders = orders.filter(
      o => o.status === 'completed' && (o.customerId === c.id || o.customerPhone === c.phone)
    );
    if (customerOrders.length <= 3) return false;

    const sortedCompleted = [...customerOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const latestOrder = sortedCompleted[0];
    if (!latestOrder) return false;

    const lastOrderDate = parsePersianDateToDate(latestOrder.createdAt);
    const todayDate = parsePersianDateToDate(getPersianDate());
    const diffTime = todayDate.getTime() - lastOrderDate.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    return diffDays > 14;
  };

  const filteredCustomers = customers.filter(c => {
    // 1. Search term match (server already filters when connected)
    if (!isApiConnected) {
      const term = normalizePersianString(customerSearch);
      const name = normalizePersianString(c.name);
      const phone = normalizePersianString(c.phone);
      const code = normalizePersianString(c.membershipCode || '');
      const custCode = normalizePersianString(c.customerCode || '');
      const matchesText = name.includes(term) || phone.includes(term) || code.includes(term) || custCode.includes(term);
      if (!matchesText) return false;

      if (customerFilter === 'churn') {
        return isCustomerChurnRisk(c);
      }
    }

    return true;
  });

  const sortedCustomers = useMemo(() => {
    const list = [...filteredCustomers];
    list.sort((a, b) => {
      if (customerSortField === 'newest') {
        const isA_New = a.id.startsWith('c_');
        const isB_New = b.id.startsWith('c_');
        if (isA_New && isB_New) {
          const timeA = parseInt(a.id.replace('c_', ''), 10) || 0;
          const timeB = parseInt(b.id.replace('c_', ''), 10) || 0;
          return customerSortOrder === 'asc' ? timeA - timeB : timeB - timeA;
        } else if (isA_New) {
          return customerSortOrder === 'asc' ? 1 : -1;
        } else if (isB_New) {
          return customerSortOrder === 'asc' ? -1 : 1;
        } else {
          const numA = parseInt(a.id.replace('c', ''), 10) || 0;
          const numB = parseInt(b.id.replace('c', ''), 10) || 0;
          return customerSortOrder === 'asc' ? numA - numB : numB - numA;
        }
      }

      if (customerSortField === 'customerCode' || customerSortField === 'membershipCode') {
        const codeA = parseInt(a.customerCode?.replace(/\D/g, '') || a.membershipCode?.replace(/\D/g, '') || '0', 10);
        const codeB = parseInt(b.customerCode?.replace(/\D/g, '') || b.membershipCode?.replace(/\D/g, '') || '0', 10);
        return customerSortOrder === 'asc' ? codeA - codeB : codeB - codeA;
      }

      const key = customerSortField as keyof Customer;
      let valA = (a[key] ?? '') as string | number;
      let valB = (b[key] ?? '') as string | number;

      if (customerSortField === 'name' || customerSortField === 'joinDate') {
        const strA = String(valA || '');
        const strB = String(valB || '');
        return customerSortOrder === 'asc' 
          ? strA.localeCompare(strB, 'fa')
          : strB.localeCompare(strA, 'fa');
      }

      if (valA < valB) return customerSortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return customerSortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredCustomers, customerSortField, customerSortOrder]);

  const customerPageSize = 20;
  const totalPages = Math.ceil(sortedCustomers.length / customerPageSize);
  const activePage = Math.max(1, Math.min(customerPage, totalPages));

  const paginatedCustomers = useMemo(() => {
    const startIndex = (activePage - 1) * customerPageSize;
    return sortedCustomers.slice(startIndex, startIndex + customerPageSize);
  }, [sortedCustomers, activePage]);

  const filteredMenuItems = menuItems.filter(m => {
    const term = normalizePersianString(menuSearch);
    const name = normalizePersianString(m.name);
    const desc = normalizePersianString(m.description || '');
    const cat = normalizePersianString(m.category || '');
    const matchesSearch = name.includes(term) || desc.includes(term) || cat.includes(term);

    const catObj = categoriesList.find(c => c.id === selectedCategoryFilter);
    const catName = getCategoryName(m.category);
    const matchesCategory = selectedCategoryFilter === 'all' || 
                            m.category === selectedCategoryFilter || 
                            catName === selectedCategoryFilter ||
                            (catObj && (m.category === catObj.name || catName === catObj.name));
    return matchesSearch && matchesCategory;
  });

  const isAnyModalOpen = !!(
    selectedCustomerDetail ||
    editingCustomer ||
    isAddingCustomer ||
    editingOrder ||
    isAddingMenuItem ||
    isEditingMenuItem ||
    menuItemToDelete ||
    selectedInvoiceOrder ||
    showResetConfirm ||
    showEODModal ||
    showQuickCustomerModal
  );

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isAnyModalOpen]);

  return (
    <div className={`min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans ${isAnyModalOpen ? 'max-h-screen overflow-hidden' : ''}`} style={{ direction: 'rtl' }}>
      
      {/* Sticky Mobile Header */}
      <div className="md:hidden sticky top-0 left-0 right-0 bg-slate-950 text-white p-4 flex items-center justify-between z-40 shadow-md no-print">
        <div className="flex items-center gap-2.5">
          <img 
            src={logoImage}
            alt="لوگوی اتراق"
            className="w-8 h-8 rounded-lg object-cover border border-brand-primary/30 shrink-0"
            loading="eager"
            referrerPolicy="no-referrer"
          />
          <span className="font-extrabold text-xs">مدیریت اتراق</span>
        </div>
        
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 hover:bg-white/10 rounded-lg text-white transition-all cursor-pointer border-none bg-transparent"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Backdrop Overlay */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="md:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 transition-opacity animate-fade-in no-print"
        ></div>
      )}

      {/* Sidebar Navigation */}
      <aside 
        className={`no-print fixed md:static inset-y-0 z-50 w-60 bg-slate-950 text-white shrink-0 flex flex-col justify-between shadow-xl transition-all duration-300 ${
          mobileMenuOpen ? 'right-0' : '-right-60 md:right-0'
        }`}
      >
        <div className="p-6 space-y-6">
          {/* Logo Brand / Heading */}
          <div className="flex items-center gap-3 border-b border-white/10 pb-5">
            <img 
              src={logoImage}
              alt="لوگوی اتراق"
              className="w-10 h-10 rounded-xl object-cover border border-brand-primary/30 shrink-0"
              loading="eager"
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
              onClick={() => handleTabChange('reports')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'reports' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              داشبورد و گزارشات
            </button>

            <button
              onClick={() => handleTabChange('pos')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'pos' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              ثبت سفارش جدید (POS)
            </button>

            <button
              onClick={() => handleTabChange('customers')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'customers' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              مدیریت مشتریان
            </button>

            <button
              onClick={() => handleTabChange('history')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'history' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4" />
              سوابق و فیلتر فروش
            </button>

            <button
              onClick={() => handleTabChange('menu')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'menu' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              مدیریت منوی غذاها
            </button>

            <button
              onClick={() => handleTabChange('sms')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'sms' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              پنل پیامک تبلیغاتی
            </button>

            <button
              onClick={() => handleTabChange('logs')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
                activeTab === 'logs' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <ScrollText className="w-4 h-4" />
              لاگ‌های دیباگ
            </button>

            <button
              onClick={() => handleTabChange('settings')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-3 cursor-pointer border-none text-right ${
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
          <button
            onClick={() => {
              if (onLogout) {
                void Promise.resolve(onLogout()).finally(() => onExit());
              } else {
                onExit();
              }
            }}
            className="w-full py-2.5 px-4 bg-white/10 hover:bg-red-900/40 hover:text-red-300 text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border-none"
          >
            <ArrowRight className="w-4 h-4" />
            {onLogout ? 'خروج از پنل مدیریت' : 'مشاهده نمای عموم سایت'}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className={`flex-1 p-4 md:p-8 space-y-6 max-h-screen ${isAnyModalOpen ? 'overflow-hidden' : 'overflow-y-auto'}`}>
        
        {smsToast && (
          <div className="fixed top-4 left-4 z-[999] bg-slate-900 text-white rounded-2xl shadow-2xl p-4 border border-slate-800 flex items-start gap-3 max-w-sm" style={{ direction: 'rtl' }}>
            <div className="p-2 bg-orange-500/20 text-orange-400 rounded-xl shrink-0">
              <Smartphone className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-1.5 flex-1 text-right">
              <div className="flex justify-between items-center gap-2">
                <span className="font-extrabold text-[10px] text-orange-400 bg-orange-950/40 px-2 py-0.5 rounded-md">✉️ مخابره پیامک زنده (شبیه‌ساز)</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-mono text-slate-400 shrink-0">{smsToast.phone}</span>
                  <button 
                    onClick={() => setSmsToast(null)} 
                    className="p-0.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors cursor-pointer border-none bg-transparent flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-slate-200 leading-relaxed font-semibold whitespace-pre-wrap">{smsToast.message}</p>
            </div>
          </div>
        )}

        {/* Workspace Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-4 no-print">
          <div className="min-w-0 flex-1">
            <span className="text-slate-400 text-xs">مدیریت مرغ بریان اتراق</span>
            <h1 className="text-xl md:text-2xl font-black text-slate-800">
              {activeTab === 'reports' && 'داشبورد، گزارش مالی و آمار فروش'}
              {activeTab === 'pos' && 'میز فروشگاهی (صندوق ثبت سفارشات)'}
              {activeTab === 'customers' && 'دفترچه الکترونیکی مشتریان'}
              {activeTab === 'history' && 'سوابق کل فروش و فیلتر زمانی'}
              {activeTab === 'menu' && 'اصلاح و بارگذاری آیتم‌های منو'}
              {activeTab === 'sms' && 'ارسال پیامک انبوه و کمپین‌ها'}
              {activeTab === 'logs' && 'لاگ‌های دیباگ سرور (staging)'}
              {activeTab === 'settings' && 'تنظیمات پایه و متادیتای چاپی'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            <span className="text-slate-500 text-xs font-bold font-mono bg-white px-3 h-9 inline-flex items-center rounded-xl border border-slate-200/60 shadow-xs whitespace-nowrap shrink-0">
              امروز: {getPersianDate()}
            </span>
            {activeTab === 'reports' && (
              <button
                type="button"
                onClick={() => setShowEODModal(true)}
                className="px-3.5 h-9 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer border-none shadow-md shadow-orange-600/10 active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>گزارش پایان روز</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Reports & Analytics */}
        {activeTab === 'reports' && (
          <div className="space-y-6 no-print">
            
            {/* Dashboard Date Filter Tab Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="text-right">
                <h3 className="font-extrabold text-xs text-slate-900">فیلتر زمانی آمارهای داشبورد</h3>
                <p className="text-slate-400 text-[10px] mt-0.5">جهت به‌روزرسانی آنی درآمدهای تفکیکی، تراکنش‌ها و اقلام محبوب منو بازه زیر را انتخاب کنید</p>
              </div>
              <div className="flex bg-slate-100 p-1 rounded-xl gap-1 w-full sm:w-auto overflow-x-auto">
                {[
                  { key: 'all', label: 'همه زمان‌ها' },
                  { key: 'today', label: 'امروز' },
                  { key: 'yesterday', label: 'دیروز' },
                  { key: 'last7', label: '۷ روز اخیر' },
                  { key: 'last30', label: '۳۰ روز اخیر (این ماه)' },
                ].map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setDashboardDateFilter(tab.key as any)}
                    className={`px-3.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all border-none cursor-pointer whitespace-nowrap ${
                      dashboardDateFilter === tab.key 
                        ? 'bg-white text-orange-600 shadow-sm font-black' 
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Overview Bento cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white p-3 sm:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-xs font-bold">
                    {dashboardDateFilter === 'all' ? 'کل درآمد ناخالص (موفق)' : 'درآمد ناخالص در بازه'}
                  </span>
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">{stats.totalSales.toLocaleString('fa-IR')} تومان</p>
                </div>
                <div className="p-2 sm:p-3 bg-emerald-150 text-emerald-700 rounded-xl shrink-0 self-start xs:self-auto">
                  <TrendingUp className="w-4 h-4 sm:w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-xs font-bold">
                    {dashboardDateFilter === 'all' ? 'تعداد کل سفارشات ثبت شده' : 'تعداد سفارشات در بازه'}
                  </span>
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">{stats.totalOrdersCount.toLocaleString('fa-IR')} فاکتور</p>
                </div>
                <div className="p-2 sm:p-3 bg-blue-150 text-blue-700 rounded-xl shrink-0 self-start xs:self-auto">
                  <FileText className="w-4 h-4 sm:w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-xs font-bold">
                    {dashboardDateFilter === 'all' ? 'تعداد کل مشتریان ثبت‌شده' : 'مشتریان فعال در بازه'}
                  </span>
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">{stats.totalCustomersCount.toLocaleString('fa-IR')} نفر</p>
                </div>
                <div className="p-2 sm:p-3 bg-orange-150 text-orange-700 rounded-xl shrink-0 self-start xs:self-auto">
                  <Users className="w-4 h-4 sm:w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-xs font-bold">
                    میانگین مبلغ هر فاکتور
                  </span>
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">
                    {stats.averageTicket.toLocaleString('fa-IR')} تومان
                  </p>
                </div>
                <div className="p-2 sm:p-3 bg-amber-150 text-amber-700 rounded-xl shrink-0 self-start xs:self-auto">
                  <DollarSign className="w-4 h-4 sm:w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Future Pre-Orders Section (Grouped by target date) */}
            {(() => {
              const futurePreOrders = orders.filter(o => o.isPreOrder && isValidSale(o));
              if (futurePreOrders.length === 0) return null;

              const preOrdersByDate = futurePreOrders.reduce((acc, order) => {
                const dateKey = order.preOrderTargetDate || 'تاریخ نامشخص';
                if (!acc[dateKey]) acc[dateKey] = [];
                acc[dateKey].push(order);
                return acc;
              }, {} as Record<string, Order[]>);

              return (
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-amber-500 text-white rounded-xl shadow-xs">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900">📅 پیش‌سفارش‌های رزرو شده روزهای آینده</h3>
                        <p className="text-slate-500 text-[11px] font-medium">سفارش‌های برنامه‌ریزی‌شده برای آینده جهت تدارک مواد اولیه و آشپزخانه</p>
                      </div>
                    </div>
                    <span className="text-xs bg-amber-100 text-amber-900 font-extrabold px-3 py-1 rounded-xl border border-amber-200">
                      مجموع: {futurePreOrders.length.toLocaleString('fa-IR')} پیش‌سفارش
                    </span>
                  </div>

                  <div className="space-y-4">
                    {(Object.entries(preOrdersByDate) as [string, Order[]][]).map(([dateStr, dateOrders]) => (
                      <div key={dateStr} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <span className="font-black text-xs text-slate-800 flex items-center gap-1.5">
                            <Calendar className="w-4 h-4 text-amber-600" />
                            <span>تحویل: {dateStr}</span>
                          </span>
                          <span className="text-[11px] font-extrabold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-100 font-mono">
                            {dateOrders.length.toLocaleString('fa-IR')} سفارش
                          </span>
                        </div>

                        <div className="space-y-2">
                          {dateOrders.map(order => (
                            <div key={order.id} className="flex flex-col md:flex-row md:items-center justify-between p-3 bg-slate-50/80 rounded-xl border border-slate-100 gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                <span className="font-black text-slate-900">{order.customerName}</span>
                                <span className="font-mono text-slate-500">({order.customerPhone})</span>
                                <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-bold text-[10px] flex items-center gap-1 border border-amber-200/60">
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  {order.preOrderTargetSlot || 'بازه عمومی'}
                                </span>
                                <span className="text-slate-600 font-medium">
                                  اقلام: {order.items.map(i => `${i.name} (${formatSalesQty(i.quantity, i.unit)})`).join('، ')}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
                                <span className="font-black text-slate-900 font-mono">{order.totalAmount.toLocaleString('fa-IR')} تومان</span>
                                <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black ${
                                  order.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                                  order.status === 'confirmed' ? 'bg-sky-100 text-sky-800' :
                                  order.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {order.status === 'pending' ? 'در انتظار تایید' : order.status === 'confirmed' ? 'تایید شده' : order.status === 'completed' ? 'تکمیل شده' : 'لغو شده'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Split Sales and Hot items charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Sales Distribution Chart by Payment Method */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs lg:col-span-1 space-y-6">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">تفکیک درگاه‌های پرداختی</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5">درآمدهای ثبت شده بر اساس روش تسویه فاکتور</p>
                </div>

                {(() => {
                  const pieData = [
                    { name: 'کارتخوان (POS)', value: stats.salesPOS, color: '#f97316' },
                    { name: 'نقدی / محل', value: stats.salesCash, color: '#eab308' },
                    { name: 'آنلاین', value: stats.salesOnline, color: '#6366f1' },
                  ].filter(d => d.value > 0);

                  return pieData.length > 0 ? (
                    <div className="space-y-4">
                      <div className="h-44 w-full flex items-center justify-center">
                        <PieChart width={180} height={180}>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={45}
                            outerRadius={65}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            formatter={(value: number | string | Array<number | string>) => [`${Number(value || 0).toLocaleString('fa-IR')} تومان`, 'درآمد']} 
                            contentStyle={{ direction: 'rtl', borderRadius: '12px', fontSize: '11px', fontFamily: 'Inter' }}
                          />
                        </PieChart>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-[10px] pt-2">
                        {pieData.map((item, idx) => (
                          <div key={idx} className="flex flex-col items-center">
                            <div className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: item.color }} />
                              <span className="font-bold text-slate-700 truncate max-w-[65px]">{item.name}</span>
                            </div>
                            <span className="text-slate-400 mt-0.5">{item.value.toLocaleString('fa-IR')} ت</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-44 flex items-center justify-center text-slate-400 text-xs font-medium">
                      داده‌ای برای نمایش وجود ندارد.
                    </div>
                  );
                })()}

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
                  {stats.topItems.slice(0, 10).map((item, index) => (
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
                  <p className="text-slate-400 text-[11px] mt-0.5">لیست فاکتورهای اخیر صادر شده از صندوق فروشگاه (نمایش تا ۱۰ مورد اخیر)</p>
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
                    {paginatedDashboardOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">{formatNumericIdentifier(order.orderNumber)}</td>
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
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex flex-wrap items-center justify-center gap-1.5">
                            {order.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')}
                                  className="px-2 py-1 bg-sky-100 hover:bg-sky-200 text-sky-800 rounded-md transition-colors font-extrabold text-[9px] border-none cursor-pointer"
                                >
                                  👨‍🍳 تایید سفارش
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-md transition-colors font-extrabold text-[9px] border-none cursor-pointer"
                                >
                                  لغو
                                </button>
                              </>
                            )}
                            {order.status === 'confirmed' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(order.id, 'completed')}
                                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-md transition-colors font-extrabold text-[9px] border-none cursor-pointer"
                              >
                                ✓ تحویل شد
                              </button>
                            )}
                            
                            <button
                              type="button"
                              onClick={() => handleOpenInvoice(order)}
                              className="text-xs text-orange-600 hover:text-orange-700 font-bold hover:bg-orange-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                              title="چاپ فاکتور"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>فاکتور</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleStartEditOrder(order)}
                              className="text-xs text-sky-600 hover:text-sky-700 font-bold hover:bg-sky-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                              title="ویرایش اقلام سفارش"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>ویرایش</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {dashboardOrdersToShow.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">فاکتوری در این بازه زمانی یافت نشد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalDashboardOrdersPages > 1 && (
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
                  <div className="text-slate-500 text-[11px] font-bold">
                    نمایش {((activeDashboardOrdersPage - 1) * dashboardOrdersPageSize + 1).toLocaleString('fa-IR')} تا {Math.min(activeDashboardOrdersPage * dashboardOrdersPageSize, dashboardOrdersToShow.length).toLocaleString('fa-IR')} از {dashboardOrdersToShow.length.toLocaleString('fa-IR')} سفارش اخیر
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={activeDashboardOrdersPage === 1}
                      onClick={() => setDashboardOrdersPage(prev => Math.max(1, prev - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer inline-flex items-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    
                    {Array.from({ length: totalDashboardOrdersPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      if (totalDashboardOrdersPages > 6 && Math.abs(activeDashboardOrdersPage - pageNum) > 2 && pageNum !== 1 && pageNum !== totalDashboardOrdersPages) {
                        if (pageNum === 2 || pageNum === totalDashboardOrdersPages - 1) {
                          return <span key={idx} className="px-1 py-1 text-slate-400 text-[10px]">...</span>;
                        }
                        return null;
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setDashboardOrdersPage(pageNum)}
                          className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-extrabold transition-all border-none cursor-pointer ${
                            activeDashboardOrdersPage === pageNum
                              ? 'bg-orange-600 text-white shadow-xs font-black'
                              : 'bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {pageNum.toLocaleString('fa-IR')}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={activeDashboardOrdersPage === totalDashboardOrdersPages}
                      onClick={() => setDashboardOrdersPage(prev => Math.min(totalDashboardOrdersPages, prev + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer inline-flex items-center"
                    >
                      <ChevronRight className="w-4 h-4 rotate-180" />
                    </button>
                  </div>
                </div>
              )}

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-center">
                <button
                  type="button"
                  onClick={() => { setActiveTab('history'); setSelectedCustomerDetail(null); window.scrollTo(0, 0); }}
                  className="w-full sm:w-auto h-10 max-h-10 px-4 sm:px-5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all border-none cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/10 active:scale-[0.98] whitespace-nowrap shrink-0 overflow-hidden leading-none"
                >
                  <span className="truncate">مشاهده همه سوابق فاکتورها</span>
                  <ChevronRight className="w-4 h-4 rotate-180 shrink-0" />
                </button>
              </div>
            </div>

            {/* Customer Reviews & Ratings Feedback Feed */}
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                <div className="text-right">
                  <h3 className="font-extrabold text-sm text-slate-900">صندوق نظرات، انتقادات و بازخورد مشتریان</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5">امتیازها و یادداشت‌های ارسالی کاربران سایت پس از تحویل سفارشات</p>
                </div>
                {/* Score aggregate */}
                <div className="bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0">
                  <span className="text-base text-amber-500">⭐</span>
                  <span className="font-mono text-xs font-black text-amber-950">
                    {(orders.filter(o => o.rating).length > 0
                      ? (orders.filter(o => o.rating).reduce((acc, o) => acc + (o.rating || 0), 0) / orders.filter(o => o.rating).length)
                      : 4.9
                    ).toLocaleString('fa-IR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">
                    ({orders.filter(o => o.rating).length.toLocaleString('fa-IR')} نظر ثبت شده)
                  </span>
                </div>
              </div>

              {/* Star Filter buttons */}
              <div className="flex flex-wrap gap-2 justify-start items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 mr-1">فیلتر هوشمند:</span>
                <button
                  type="button"
                  onClick={() => setFeedbackStarFilter('all')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border-none ${
                    feedbackStarFilter === 'all'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  همه بازخوردها ({orders.filter(o => o.rating).length.toLocaleString('fa-IR')})
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackStarFilter('low')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border-none flex items-center gap-1 ${
                    feedbackStarFilter === 'low'
                      ? 'bg-rose-500 text-white shadow-xs font-black animate-pulse'
                      : 'bg-white text-rose-600 hover:text-rose-700'
                  }`}
                >
                  ⚠️ پیگیری فوری (۱ تا ۳ ستاره) ({orders.filter(o => o.rating && o.rating <= 3).length.toLocaleString('fa-IR')})
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackStarFilter('high')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border-none ${
                    feedbackStarFilter === 'high'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-white text-emerald-600 hover:text-emerald-700'
                  }`}
                >
                  ⭐ نظرات عالی (۴ و ۵ ستاره) ({orders.filter(o => o.rating && o.rating >= 4).length.toLocaleString('fa-IR')})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[350px] overflow-y-auto pr-1">
                {(() => {
                  const filteredFeedbacks = orders.filter(o => o.rating).filter(o => {
                    if (feedbackStarFilter === 'low') return (o.rating || 0) <= 3;
                    if (feedbackStarFilter === 'high') return (o.rating || 0) >= 4;
                    return true;
                  });

                  if (filteredFeedbacks.length === 0) {
                    return (
                      <div className="col-span-2 text-center py-10 text-slate-400 font-bold text-xs">
                        {feedbackStarFilter === 'low'
                          ? 'خوشبختانه هیچ نظری با امتیاز پایین ثبت نشده است! 🎉'
                          : 'هیچ نظری در این دسته‌بندی یافت نشد.'}
                      </div>
                    );
                  }

                  return filteredFeedbacks.map((rOrder) => (
                    <div key={rOrder.id} className={`p-4 rounded-xl border space-y-2 text-right transition-all ${
                      (rOrder.rating || 0) <= 3
                        ? 'bg-rose-50/40 border-rose-100/80 shadow-xs shadow-rose-500/5 hover:border-rose-200'
                        : 'bg-slate-50 border-slate-200/60 hover:bg-slate-100/50'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-extrabold text-xs text-slate-900 block flex items-center gap-1">
                            {rOrder.customerName}
                            {(rOrder.rating || 0) <= 3 && (
                              <span className="text-[8px] bg-rose-100 text-rose-700 px-1 py-0.2 rounded font-black">نیاز به پیگیری</span>
                            )}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono">{rOrder.createdAt} (فاکتور: {formatNumericIdentifier(rOrder.orderNumber)})</span>
                        </div>
                        <div className="flex gap-0.5 text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span key={i} className="text-sm">
                              {i < (rOrder.rating || 0) ? '★' : '☆'}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="text-[11px] text-slate-600 leading-relaxed font-semibold bg-white p-2.5 rounded-lg border border-slate-100">
                        {rOrder.feedback || 'فقط امتیاز داده شده است.'}
                      </div>

                      <div className="text-[9px] text-slate-400 flex flex-wrap gap-1 items-center">
                        <span className="font-bold">اقلام سفارش:</span>
                        {rOrder.items.map((it, idx) => (
                          <span key={idx} className="bg-slate-200/70 text-slate-700 px-1.5 py-0.5 rounded text-[8px] font-bold">
                            {it.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: POS Order Placement */}
        {activeTab === 'pos' && (
          <div className="space-y-4 no-print">
            {/* Mobile View Toggle */}
            <div className="lg:hidden flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1 shadow-xs">
              <button
                type="button"
                onClick={() => setMobileShowCart(false)}
                className={`flex-1 py-1.5 min-h-[38px] flex items-center justify-center text-center text-[11px] sm:text-xs font-bold rounded-lg transition-all border-none cursor-pointer ${!mobileShowCart ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
              >
                ۱. کاتالوگ غذاها ({menuItems.filter(item => item.isAvailable).length} قلم)
              </button>
              <button
                type="button"
                onClick={() => setMobileShowCart(true)}
                className={`flex-1 py-1.5 min-h-[38px] flex items-center justify-center text-center text-[11px] sm:text-xs font-bold rounded-lg transition-all border-none cursor-pointer ${mobileShowCart ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'} gap-1`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                                ۲. سبد خرید ({posCart.length.toLocaleString('fa-IR')} ردیف)
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Right: Food Grid Catalog */}
              <div className={`lg:col-span-7 bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col space-y-4 sm:space-y-5 lg:space-y-6 ${mobileShowCart ? 'hidden lg:flex' : 'flex'}`}>
                
                {/* Header and search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  {/* Top row on mobile / Title side on tablet & desktop */}
                  <div className="flex items-center justify-between sm:justify-start gap-2">
                    <h3 className="font-extrabold text-sm text-slate-900 whitespace-nowrap">۱. افزودن غذا</h3>

                    {/* Mobile-only button with full clear text */}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuFormName('');
                        setMenuFormUnit('portion');
                        setMenuFormPrice(0);
                        setMenuFormDesc('');
                        setMenuFormAvailable(true);
                        setMenuFormStock('');
                        setMenuFormImageUrl('');
                        setMenuFormCategory(defaultMenuCategoryId);
                        setIsAddingMenuItem(true);
                      }}
                      className="sm:hidden px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border-none shadow-md shadow-orange-600/10 active:scale-[0.98] shrink-0"
                      title="تعریف غذای جدید"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>تعریف غذای جدید</span>
                    </button>
                  </div>
                  
                  {/* Search and Action button for tablet & desktop */}
                  <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end min-w-0">
                    <div className="relative w-full sm:w-40 md:w-48 lg:w-44 xl:w-56 min-w-0">
                      <input
                        type="text"
                        placeholder="جستجو..."
                        value={menuSearch}
                        onChange={(e) => setMenuSearch(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-lg py-1.5 pr-8 pl-3 text-xs font-medium outline-none transition-all"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2 pointer-events-none" />
                      {menuSearch && (
                        <button
                          type="button"
                          onClick={() => setMenuSearch('')}
                          className="absolute left-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent p-0"
                          title="پاک کردن"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Tablet and Desktop button */}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuFormName('');
                        setMenuFormUnit('portion');
                        setMenuFormPrice(0);
                        setMenuFormDesc('');
                        setMenuFormAvailable(true);
                        setMenuFormStock('');
                        setMenuFormImageUrl('');
                        setMenuFormCategory(defaultMenuCategoryId);
                        setIsAddingMenuItem(true);
                      }}
                      className="hidden sm:inline-flex px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border-none shadow-md shadow-orange-600/10 active:scale-[0.98] shrink-0"
                      title="تعریف غذای جدید"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>تعریف غذای جدید</span>
                    </button>
                  </div>
                </div>

                {/* POS Category filter pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {allCategoriesFilterList.map((cat) => {
                    const isAll = cat.id === 'all';
                    const catStyles = isAll
                      ? getCategoryColorStyles('#ea580c')
                      : getCategoryColorStyles(cat.backgroundColor);
                    const isSelected = selectedCategoryFilter === cat.id;
                    
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategoryFilter(cat.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap border flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'text-white shadow-xs'
                            : 'text-slate-600 border-slate-200 hover:bg-slate-100 bg-slate-50'
                        }`}
                        style={isSelected ? {
                          backgroundColor: catStyles.hex,
                          borderColor: catStyles.hex
                        } : undefined}
                      >
                        {!isAll && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: isSelected ? '#ffffff' : catStyles.hex }}
                          />
                        )}
                        {cat.name}
                      </button>
                    );
                  })}
                </div>

                {/* Food Catalog selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto max-h-[550px] pr-1">
                  {filteredMenuItems.map((item) => {
                    const itemCategory = categoriesList.find(c => c.id === item.category || c.name === item.category);
                    const catStyles = getCategoryColorStyles(itemCategory?.backgroundColor);
                    const isKg = isKgUnit(item.unit);
                    const itemInPosCart = posCart.find(i => i.menuItemId === item.id);
                    const qtyInPosCart = itemInPosCart ? itemInPosCart.quantity : 0;

                    return (
                      <div
                        key={item.id}
                        role={!isKg && item.isAvailable ? 'button' : undefined}
                        tabIndex={!isKg && item.isAvailable ? 0 : undefined}
                        onClick={() => {
                          if (!isKg && item.isAvailable) addToCart(item);
                        }}
                        onKeyDown={(event) => {
                          if (!isKg && item.isAvailable && (event.key === 'Enter' || event.key === ' ')) {
                            event.preventDefault();
                            addToCart(item);
                          }
                        }}
                        className={`p-3 rounded-xl border text-right transition-all flex flex-col relative group ${
                          isKg
                            ? 'min-h-0 overflow-visible gap-2'
                            : 'justify-between min-h-[116px] overflow-hidden'
                        } ${
                          item.isAvailable 
                            ? (isKg ? 'cursor-default' : 'cursor-pointer hover:shadow-md active:scale-[0.98]')
                            : 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-200'
                        }`}
                        style={item.isAvailable ? {
                          backgroundColor: catStyles.bgTint,
                          borderColor: catStyles.border,
                          borderRightWidth: '6px',
                          borderRightColor: catStyles.accentBorder,
                        } : {
                          borderRightWidth: '6px',
                          borderRightColor: '#cbd5e1'
                        }}
                      >
                        <div className="w-full">
                          <div className="flex justify-between items-start gap-1.5">
                            <span className="font-extrabold text-xs text-slate-900 line-clamp-1 group-hover:text-slate-950">
                              {item.name}
                            </span>
                            <span 
                              className="text-[9px] px-2 py-0.5 rounded-md font-extrabold shrink-0 border transition-all" 
                              style={{
                                backgroundColor: catStyles.badgeBg,
                                color: catStyles.badgeText,
                                borderColor: catStyles.badgeBg
                              }}
                            >
                              {getCategoryName(item.category)}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-600 line-clamp-1 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        <div className={`w-full mt-2 pt-2 border-t border-slate-900/5 ${isKg && item.isAvailable ? 'space-y-2' : 'flex justify-between items-center'}`}>
                          <span className="font-black text-xs text-slate-900 bg-white/70 px-2 py-0.5 rounded-lg border border-slate-200/60 shadow-2xs inline-block">
                            {item.price.toLocaleString('fa-IR')} <span className="text-[9px] font-normal text-slate-600">تومان</span>
                          </span>
                          {item.isAvailable ? (
                            isKg ? (
                              <KgCardQty
                                compact
                                size="pos"
                                unit={item.unit}
                                stock={item.dailyStock}
                                selected={qtyInPosCart}
                                onChange={(qty) => setPosItemQty(item, qty)}
                              />
                            ) : (
                            <div className="flex flex-col items-end gap-0.5">
                              {item.dailyStock !== undefined && (
                                <span className={`text-[8px] font-black px-1.5 py-0.2 rounded-md ${Math.max(0, item.dailyStock - qtyInPosCart) > 0 ? 'text-orange-600 bg-orange-50' : 'text-red-700 bg-red-50 border border-red-100'}`}>
                                  موجودی: {Math.max(0, item.dailyStock - qtyInPosCart).toLocaleString('fa-IR')}
                                  {qtyInPosCart > 0 && ` (${qtyInPosCart.toLocaleString('fa-IR')} در سبد)`}
                                </span>
                              )}
                              <span 
                                className="text-[9px] font-extrabold px-2 py-0.5 rounded-md border shadow-2xs transition-colors"
                                style={{
                                  backgroundColor: '#ffffff',
                                  color: catStyles.hex,
                                  borderColor: catStyles.border
                                }}
                              >
                                + افزودن
                              </span>
                            </div>
                            )
                          ) : (
                            <span className="text-[9px] bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded-md font-bold">ناموجود</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* Left: Cart and Customer Selector */}
              <div className={`lg:col-span-5 flex flex-col gap-6 ${mobileShowCart ? 'flex' : 'hidden lg:flex'}`}>
              
              {/* Select Customer box */}
              <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-4">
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

                <div className="space-y-3 relative">
                  {!selectedCustomerId ? (
                    <div className="relative">
                      <input
                        ref={posCustomerInputRef}
                        type="text"
                        placeholder="جستجو مشتری بر اساس نام، تلفن یا کد اشتراک..."
                        value={posCustomerSearch}
                        onFocus={() => setShowPosCustomerDropdown(true)}
                        onChange={(e) => {
                          setPosCustomerSearch(e.target.value);
                          setShowPosCustomerDropdown(true);
                        }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-4 text-base md:text-xs font-semibold focus:border-orange-500 outline-none transition-all"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                      
                      {showPosCustomerDropdown && (
                        <>
                          <div 
                            className="fixed inset-0 z-10" 
                            onClick={() => setShowPosCustomerDropdown(false)}
                          />
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-150 rounded-xl shadow-lg max-h-[220px] overflow-y-auto z-20 divide-y divide-slate-50">
                            {(() => {
                              const term = normalizePersianString(posCustomerSearch);
                              const filtered = customers.filter(c => {
                                const name = normalizePersianString(c.name);
                                const phone = normalizePersianString(c.phone);
                                const code = normalizePersianString(c.membershipCode || '');
                                const custCode = normalizePersianString(c.customerCode || '');
                                return name.includes(term) || phone.includes(term) || code.includes(term) || custCode.includes(term);
                              });
                              
                              const sortedFiltered = [...filtered].sort((a, b) => {
                                const codeA = parseInt(a.customerCode || a.membershipCode || '', 10) || 999999;
                                const codeB = parseInt(b.customerCode || b.membershipCode || '', 10) || 999999;
                                if (codeA !== codeB) {
                                  return codeA - codeB;
                                }
                                return a.name.localeCompare(b.name, 'fa');
                              });
                              
                              if (sortedFiltered.length === 0) {
                                return (
                                  <div className="p-3.5 text-center text-slate-400 text-[11px]">
                                    مشتری با این نام، تلفن یا کد اشتراک یافت نشد.
                                  </div>
                                );
                              }
                              
                              return sortedFiltered.map((c) => (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedCustomerId(c.id);
                                    setShowPosCustomerDropdown(false);
                                    setPosCustomerSearch('');
                                  }}
                                  className="w-full text-right p-2.5 hover:bg-slate-50 transition-colors flex items-center justify-between text-xs cursor-pointer border-none"
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-orange-600 font-mono font-bold bg-orange-50 px-1.5 py-0.5 rounded text-[10px]">
                                      {formatNumericIdentifier(c.customerCode || c.membershipCode) || '—'}
                                    </span>
                                    <span className="font-extrabold text-slate-800">{c.name}</span>
                                  </div>
                                  <span className="text-slate-400 font-mono text-[10px]">{c.phone}</span>
                                </button>
                              ));
                            })()}
                          </div>
                        </>
                      )}
                    </div>
                  ) : null}

                  {selectedCustomerId ? (
                    <div className="bg-orange-50/40 border border-orange-100 rounded-xl p-3 text-xs space-y-2 relative">
                      {(() => {
                        const cust = customers.find(c => c.id === selectedCustomerId);
                        return cust ? (
                          <>
                            {/* Top row: Subscription code + Change customer button */}
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-orange-150/60">
                              <span className="bg-orange-100 text-orange-800 font-mono font-bold px-2 py-0.5 rounded-md text-[10px] shrink-0 whitespace-nowrap">
                                کد اشتراک: {formatNumericIdentifier(cust.customerCode || cust.membershipCode) || '—'}
                              </span>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCustomerId('');
                                  setPosCustomerSearch('');
                                  setShowPosCustomerDropdown(true);
                                  setTimeout(() => {
                                    posCustomerInputRef.current?.focus();
                                  }, 50);
                                }}
                                className="h-6 px-2 rounded-md text-[10px] font-medium text-red-600 hover:text-red-700 bg-white hover:bg-red-50 border border-red-200 transition-all cursor-pointer flex items-center justify-center gap-1 shrink-0 whitespace-nowrap active:scale-[0.98]"
                                title="تغییر مشتری"
                              >
                                <X className="w-3 h-3 shrink-0" />
                                <span>تغییر مشتری</span>
                              </button>
                            </div>

                            {/* Customer full name - full width, never truncated with ellipsis */}
                            <div className="text-slate-900 font-bold text-xs sm:text-sm leading-snug">
                              {cust.name}
                            </div>
                            
                            <div className="flex flex-wrap justify-between items-center gap-2 pt-0.5">
                              <span className="text-slate-600 font-mono text-[11px] font-bold tracking-wide" dir="ltr">{cust.phone}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomer(cust);
                                  setEditCustName(cust.name);
                                  setEditCustPhone(cust.phone);
                                  setEditCustAddress(cust.address);
                                  setEditCustAddresses(cust.addresses || []);
                                  setEditCustBirthDate(cust.birthDate || '');
                                  setEditCustCode(formatNumericIdentifier(cust.customerCode || cust.membershipCode) || '');
                                  setEditCustResetToAuto(false);
                                  setAdminNewAddressInput('');
                                }}
                                className="text-[11px] text-sky-700 hover:text-sky-800 hover:underline font-bold flex items-center gap-1 border-none cursor-pointer p-0 bg-transparent shrink-0 whitespace-nowrap"
                              >
                                <Edit className="w-3 h-3 shrink-0" />
                                <span className="whitespace-nowrap">ویرایش مشخصات</span>
                              </button>
                            </div>
                            <p className="text-slate-600 text-[11px] mt-0.5 line-clamp-2 font-medium leading-relaxed">📍 {cust.address || 'تحویل حضوری در فروشگاه'}</p>
                          </>
                        ) : null;
                      })()}
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-400 bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
                      مشتری برای صدور فاکتور انتخاب نشده است. برای ثبت سفارش حتماً یک مشتری را با کادر بالا جستجو و انتخاب کنید.
                    </div>
                  )}
                </div>
              </div>

              {/* POS Cart items summaries */}
              <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex-1 flex flex-col justify-between space-y-4 sm:space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                      <ShoppingCart className="w-4 h-4 text-orange-600" />
                      ۳. خلاصه اقلام سفارش
                    </h3>
                    {posCart.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('آیا از انصراف و خالی کردن سبد سفارش مطمئن هستید؟ (موجودی اقلام مجدداً آزاد خواهد شد)')) {
                            setPosCart([]);
                          }
                        }}
                        className="text-[10px] text-red-600 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 px-2 py-1 rounded-lg transition-all border-none cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>خالی کردن سبد</span>
                      </button>
                    )}
                  </div>

                  {/* Cart items list */}
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {posCart.map((item) => (
                      <div key={item.menuItemId} className="flex items-center justify-between py-2 text-xs border-b border-slate-100">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">{item.name}</p>
                          <p className="text-[10px] text-slate-500">مقدار: {formatSalesQty(item.quantity, item.unit ?? menuItems.find(m => m.id === item.menuItemId)?.unit)}</p>
                          <p className="text-[10px] text-slate-400">فی: {item.price.toLocaleString('fa-IR')} تومان</p>
                        </div>

                        <div className="flex items-center gap-3">
                          {/* Qty edit buttons */}
                          <SalesQtyStepper
                            size="pos"
                            unit={item.unit ?? menuItems.find(m => m.id === item.menuItemId)?.unit}
                            quantity={item.quantity}
                            onChange={(qty) => updateCartQty(item.menuItemId, qty)}
                          />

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
                        سبد اقلام سفارش خالی است. غذاهای عددی را از کاتالوگ کلیک کنید؛ برای اقلام کیلوگرمی مقدار را روی کارت وارد کنید.
                      </div>
                    )}
                  </div>
                </div>

                {/* Subtotals inputs and payment types */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  
                  {/* Delivery Type Selection */}
                  <div className="space-y-2">
                    <label className="text-slate-800 text-xs font-bold flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      <span>شیوه تحویل سفارش:</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPosDeliveryType('pickup');
                          setPosDeliveryFee(0);
                        }}
                        className={`h-11 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] ${
                          posDeliveryType === 'pickup'
                            ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/20 border border-orange-700'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs'
                        }`}
                      >
                        <Store className={`w-4 h-4 shrink-0 ${posDeliveryType === 'pickup' ? 'text-white' : 'text-slate-500'}`} />
                        <span className="whitespace-nowrap">تحویل حضوری</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPosDeliveryType('delivery')}
                        className={`h-11 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] ${
                          posDeliveryType === 'delivery'
                            ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/20 border border-orange-700'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs'
                        }`}
                      >
                        <Truck className={`w-4 h-4 shrink-0 ${posDeliveryType === 'delivery' ? 'text-white' : 'text-slate-500'}`} />
                        <span className="whitespace-nowrap">ارسال با پیک</span>
                      </button>
                    </div>
                  </div>

                  {/* Delivery Fee Input (only if delivery selected) */}
                  {posDeliveryType === 'delivery' && (
                    <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <label className="text-slate-700 text-[11px] font-bold block">هزینه ارسال پیک (تومان):</label>
                        <button
                          type="button"
                          onClick={() => setPosDeliveryFee(posDeliveryFeeFixed)}
                          className="text-[10px] text-orange-600 hover:text-orange-700 font-bold bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-md transition-colors cursor-pointer border border-orange-200"
                          title="اعمال هزینه پایه ارسال تعریف شده در سیستم"
                        >
                          اعمال پیش‌فرض: {posDeliveryFeeFixed.toLocaleString('fa-IR')} تومان
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          inputMode="numeric"
                          value={posDeliveryFee}
                          onChange={(e) => setPosDeliveryFee(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2 pr-3 pl-12 font-bold outline-none text-slate-800 text-xs transition-all"
                          placeholder="مبلغ هزینه ارسال"
                        />
                        <span className="absolute left-3 top-2.5 text-[11px] text-slate-400 font-medium pointer-events-none">
                          تومان
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Packaging Type Selection */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-slate-800 text-xs font-bold flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        <span>نوع بسته‌بندی غذا:</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPackagingSettings(true)}
                        className="text-[11px] text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 px-2.5 py-1 rounded-lg transition-all cursor-pointer border border-slate-200 shadow-2xs flex items-center gap-1.5 font-medium shrink-0 whitespace-nowrap active:scale-[0.98]"
                        title="تنظیم نرخ پیش‌فرض بسته‌بندی و کرایه پیک"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-500" />
                        <span>تنظیم قیمت  بسته‌بندی و ارسال پیک</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { id: 'none', title: 'بدون بسته', icon: X },
                        { id: 'simple', title: 'بسته ساده', icon: Package },
                        { id: 'special', title: 'بسته ویژه', icon: Sparkles },
                      ] as const).map((item) => {
                        const isSelected = posPackagingType === item.id;
                        const price = packagingPrices[item.id];
                        const Icon = item.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setPosPackagingType(item.id)}
                            className={`py-2 px-1 sm:px-2 rounded-xl text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 active:scale-[0.98] ${
                              isSelected
                                ? 'bg-orange-600 text-white shadow-xs border border-orange-700'
                                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs'
                            }`}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">
                                {item.title}
                              </span>
                            </div>
                            <span className={`text-[10px] font-mono leading-none ${isSelected ? 'text-orange-100 font-medium' : 'text-slate-500 font-normal'}`}>
                              {price > 0 ? `+${price.toLocaleString('fa-IR')} تومان` : 'رایگان'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Discount and Payment Method */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-600 block text-[11px] font-bold mb-1.5">کاهش قیمت (تخفیف دستی):</span>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="مبلغ به تومان"
                          value={posDiscount || ''}
                          onChange={(e) => setPosDiscount(Number(e.target.value))}
                          className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 pr-3 pl-10 font-bold outline-none text-slate-800 text-xs transition-all"
                        />
                        <span className="absolute left-2.5 top-2.5 text-[10px] text-slate-400 font-medium pointer-events-none">
                          تومان
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-600 block text-[11px] font-bold mb-1.5">روش پرداخت فاکتور:</span>
                      <select
                        value={posPaymentMethod}
                        onChange={(e) => setPosPaymentMethod(e.target.value as any)}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs font-bold outline-none cursor-pointer transition-all text-slate-800"
                      >
                        <option value="pos">کارتخوان (POS)</option>
                        <option value="cash">پرداخت در محل (نقدی)</option>
                        <option value="online">پرداخت آنلاین (پیش‌فاکتور)</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculations summary */}
                  <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs border border-slate-100">
                    <div className="flex justify-between text-slate-700">
                      <span>جمع اقلام خرید:</span>
                      <span className="font-medium">{cartSubtotal.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    {posDiscount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>تخفیف دستی:</span>
                        <span className="font-bold">-{posDiscount.toLocaleString('fa-IR')} تومان</span>
                      </div>
                    )}
                    {packagingPrices[posPackagingType] > 0 && (
                      <div className="flex justify-between text-orange-700">
                        <span>هزینه بسته‌بندی ({posPackagingType === 'simple' ? 'ساده' : 'ویژه'}):</span>
                        <span className="font-bold">+{packagingPrices[posPackagingType].toLocaleString('fa-IR')} تومان</span>
                      </div>
                    )}
                    {posDeliveryType === 'delivery' && posDeliveryFee > 0 && (
                      <div className="flex justify-between text-slate-700">
                        <span>هزینه ارسال پیک:</span>
                        <span className="font-bold">+{posDeliveryFee.toLocaleString('fa-IR')} تومان</span>
                      </div>
                    )}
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
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-orange-600/10 active:scale-[0.98] text-xs border-none"
                  >
                    <Check className="w-4 h-4" />
                    ثبت نهایی سفارش و صدور فاکتور
                  </button>
                </div>
              </div>

            </div>

            {/* Mobile Sticky Floating Cart Bar */}
            {!mobileShowCart && posCart.length > 0 && (
              <div className="lg:hidden fixed bottom-4 left-4 right-4 bg-slate-900 text-white p-4 rounded-2xl shadow-xl flex justify-between items-center z-30 border border-slate-800 animate-fade-in no-print">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold">مجموع فاکتور ({posCart.length.toLocaleString('fa-IR')} ردیف):</span>
                  <span className="text-xs font-black text-orange-500 mt-0.5">{cartTotal.toLocaleString('fa-IR')} تومان</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileShowCart(true)}
                  className="bg-orange-600 hover:bg-orange-700 text-white font-black text-[10px] px-3.5 py-2 rounded-xl border-none cursor-pointer flex items-center gap-1 transition-all shadow-md active:scale-95"
                >
                  مشاهده سبد و تسویه
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

          </div>
        </div>
        )}

        {/* Tab 3: Customer Manager */}
        {activeTab === 'customers' && (
          <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden no-print">
            
            {/* Header / Search Controls */}
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div className="flex flex-col">
                <h3 className="font-extrabold text-sm text-slate-900">لیست مشتریان ثبت شده در سیستم</h3>
                <p className="text-slate-400 text-[11px] mt-0.5">افزودن، ویرایش و مشاهده سوابق خرید تک تک مشتریان</p>
              </div>

              <button
                onClick={() => setIsAddingCustomer(!isAddingCustomer)}
                className="w-full sm:w-auto justify-center px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 border-none shadow-md shadow-orange-600/10 active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                مشتری جدید
              </button>
            </div>

            {/* Filter segments & Search Bar */}
            <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-start gap-4">
              <div className="flex bg-slate-100 p-1 rounded-xl gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => { setCustomerFilter('all'); setCustomerPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border-none cursor-pointer whitespace-nowrap ${
                    customerFilter === 'all' 
                      ? 'bg-white text-slate-800 shadow-xs' 
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                  }`}
                >
                  👥 همه مشتریان ({customers.length.toLocaleString('fa-IR')} نفر)
                </button>
                <button
                  type="button"
                  onClick={() => { setCustomerFilter('churn'); setCustomerPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border-none cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    customerFilter === 'churn' 
                      ? 'bg-rose-500 text-white shadow-xs' 
                      : 'text-rose-600 hover:text-rose-800 hover:bg-rose-50'
                  }`}
                >
                  ⚠️ در خطر ریزش
                </button>
              </div>

              {/* Elegant, slim search bar */}
              <div className="relative w-full md:w-64 shrink-0">
                <input
                  type="text"
                  placeholder="جستجو نام یا تلفن مشتری..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full bg-white border border-slate-200/80 rounded-xl py-1.5 pr-9 pl-4 text-xs font-medium outline-none transition-all focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20 shadow-xs"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-2.5" />
              </div>

              {customerFilter === 'churn' && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-lg font-bold">
                    {filteredCustomers.length.toLocaleString('fa-IR')} نفر
                  </span>
                  {filteredCustomers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTargetGroup('churn');
                        setSmsTitle('فراخوان مشتریان در خطر ریزش اتراق');
                        setSmsMessage('سلام {نام} عزیز، دلمان برای حضور گرمتان در اتراق بسیار تنگ شده است! به پاس روزهای خوش وفاداری، آفر ویژه ۲۰٪ تخفیف روی سفارش بعدی برای شما فعال شد. کدتخفیف: WINBACK. تلفن تماس: ' + settings.phone);
                        setActiveTab('sms');
                        setSelectedCustomerDetail(null);
                        setMobileMenuOpen(false);
                      }}
                      className="bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold px-2 py-1 rounded-lg transition-all border-none cursor-pointer flex items-center gap-1.5 shadow-xs active:scale-[0.98] whitespace-nowrap"
                    >
                      📢 انتقال به پنل SMS
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Full-width Client list table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                  <tr>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('customerCode')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>کد اشتراک</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'membershipCode' || customerSortField === 'customerCode' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('name')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>نام مشتری</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'name' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold">شماره تلفن</th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('totalOrders')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>تعداد کل خرید</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'totalOrders' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('totalSpent')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>جمع کل هزینه</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'totalSpent' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold text-slate-500 text-xs">جنسیت / تاریخ تولد</th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('joinDate')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>تاریخ عضویت</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'joinDate' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {paginatedCustomers.map((cust) => {
                    const isCustomerChurnRisk = (() => {
                      const customerOrders = orders.filter(
                        o => o.status === 'completed' && (o.customerId === cust.id || o.customerPhone === cust.phone)
                      );
                      if (customerOrders.length <= 3) return false;

                      const sortedCompleted = [...customerOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                      const latestOrder = sortedCompleted[0];
                      if (!latestOrder) return false;

                      const lastOrderDate = parsePersianDateToDate(latestOrder.createdAt);
                      const todayDate = parsePersianDateToDate(getPersianDate());
                      const diffTime = todayDate.getTime() - lastOrderDate.getTime();
                      const diffDays = diffTime / (1000 * 60 * 60 * 24);

                      return diffDays > 14;
                    })();

                    return (
                      <tr key={cust.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-orange-600 font-mono">
                          <div className="flex items-center gap-1.5">
                            <span>{formatNumericIdentifier(cust.customerCode || cust.membershipCode) || '—'}</span>
                            {cust.customerCodeIsManual && (
                              <span className="inline-flex items-center text-[8px] text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-md font-black">
                                اختصاصی
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex flex-col gap-1 items-start">
                            <span>{cust.name}</span>
                            {isCustomerChurnRisk && (
                              <span className="inline-flex items-center gap-1 text-[8px] text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-md font-black animate-pulse">
                                ⚠️ مشتری غیرفعال (خطر ریزش)
                              </span>
                            )}
                          </div>
                        </td>
                      <td className="p-4 font-mono">{cust.phone}</td>
                      <td className="p-4">{cust.totalOrders.toLocaleString('fa-IR')} بار سفارش</td>
                      <td className="p-4 font-bold text-slate-900">{cust.totalSpent.toLocaleString('fa-IR')} تومان</td>
                      <td className="p-4 text-xs">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                            cust.gender === 'female' ? 'bg-pink-50 text-pink-700 border border-pink-200' : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}>
                            {cust.gender === 'female' ? '👩 خانم' : '👨 آقا'}
                          </span>
                          {cust.birthDate && (
                            <span className="text-[10px] text-slate-500 font-mono font-bold flex items-center gap-1">
                              🎂 {cust.birthDate}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-slate-500 font-mono text-xs">{formatIranDateTimeParts(cust.joinDate).full}</td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenCustomerDetail(cust)}
                            className="text-xs text-orange-600 hover:text-orange-700 font-bold hover:bg-orange-50 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                          >
                            مشاهده سوابق و فاکتورها
                            <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingCustomer(cust);
                              setEditCustName(cust.name);
                              setEditCustPhone(cust.phone);
                              setEditCustAddress(cust.address);
                              setEditCustAddresses(cust.addresses || []);
                              setEditCustBirthDate(cust.birthDate || '');
                              setEditCustGender((cust.gender as any) || 'male');
                              setEditCustCode(formatNumericIdentifier(cust.customerCode || cust.membershipCode) || '');
                              setEditCustResetToAuto(false);
                              setAdminNewAddressInput('');
                            }}
                            className="text-xs text-sky-600 hover:text-sky-700 font-bold hover:bg-sky-50 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                            title="ویرایش اطلاعات مشتری"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>ویرایش مشخصات</span>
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
                    );
                  })}
                  {sortedCustomers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">مشتری با این مشخصات یافت نشد.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-slate-500 text-[11px] font-bold">
                  نمایش {((activePage - 1) * customerPageSize + 1).toLocaleString('fa-IR')} تا {Math.min(activePage * customerPageSize, sortedCustomers.length).toLocaleString('fa-IR')} از {sortedCustomers.length.toLocaleString('fa-IR')} مشتری
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={activePage === 1}
                    onClick={() => setCustomerPage(prev => Math.max(1, prev - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer inline-flex items-center"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    if (totalPages > 6 && Math.abs(activePage - pageNum) > 2 && pageNum !== 1 && pageNum !== totalPages) {
                      if (pageNum === 2 || pageNum === totalPages - 1) {
                        return <span key={idx} className="px-1 py-1 text-slate-400 text-[10px]">...</span>;
                      }
                      return null;
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCustomerPage(pageNum)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-extrabold transition-all border-none cursor-pointer ${
                          activePage === pageNum
                            ? 'bg-orange-600 text-white shadow-xs font-black'
                            : 'bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum.toLocaleString('fa-IR')}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={activePage === totalPages}
                    onClick={() => setCustomerPage(prev => Math.min(totalPages, prev + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer inline-flex items-center"
                  >
                    <ChevronRight className="w-4 h-4 rotate-180" />
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Tab: Sales & Order History with detailed filtering */}
        {activeTab === 'history' && (
          <div className="space-y-6 no-print">
            
            {/* Summary Statistics of Filtered Data */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">تعداد کل فاکتورها (فیلتر شده)</span>
                  <p className="text-xs sm:text-lg font-black text-slate-900">{filteredHistoryTotals.count.toLocaleString('fa-IR')} عدد سفارش</p>
                </div>
                <div className="p-2 sm:p-3 bg-orange-50/60 text-orange-600 rounded-xl shrink-0 self-start xs:self-auto">
                  <FileText className="w-4 h-4 sm:w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">مجموع فروش ناخالص</span>
                  <p className="text-xs sm:text-lg font-black text-emerald-600">{filteredHistoryTotals.totalSales.toLocaleString('fa-IR')} تومان</p>
                </div>
                <div className="p-2 sm:p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0 self-start xs:self-auto">
                  <TrendingUp className="w-4 h-4 sm:w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">کل تخفیفات اعمال شده</span>
                  <p className="text-xs sm:text-lg font-black text-rose-600">{filteredHistoryTotals.totalDiscount.toLocaleString('fa-IR')} تومان</p>
                </div>
                <div className="p-2 sm:p-3 bg-rose-50 text-rose-600 rounded-xl shrink-0 self-start xs:self-auto">
                  <Award className="w-4 h-4 sm:w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">مجموع هزینه ارسال (پیک)</span>
                  <p className="text-xs sm:text-lg font-black text-blue-600">{filteredHistoryTotals.totalDelivery.toLocaleString('fa-IR')} تومان</p>
                </div>
                <div className="p-2 sm:p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0 self-start xs:self-auto">
                  <MapPin className="w-4 h-4 sm:w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Filter Control Box */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-orange-500" />
                  <h3 className="font-extrabold text-sm text-slate-900">جستجو و فیلتر پیشرفته گزارشات فروش</h3>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                {/* Search query input */}
                <div className="w-full">
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">جستجو بر اساس نام، تلفن یا شماره سفارش:</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="مثال: سینا الطافی، PA-1042..."
                      value={historySearchQuery}
                      onChange={(e) => setHistorySearchQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-9 pl-3 text-xs outline-none focus:border-orange-500 transition-all font-semibold"
                    />
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                  </div>
                </div>

                {/* Quick Date Range Select */}
                <div className="w-full">
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">فیلتر زمانی سفارشات:</label>
                  <select
                    value={historyDateFilter}
                    onChange={(e) => setHistoryDateFilter(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                  >
                    <option value="all">همه تاریخ‌ها (بدون محدودیت)</option>
                    <option value="today">امروز فقط (یک‌روزه)</option>
                    <option value="yesterday">دیروز فقط</option>
                    <option value="last7">۷ روز گذشته</option>
                    <option value="custom">بازه زمانی دلخواه (شمسی)</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div className="w-full">
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">وضعیت سفارش:</label>
                  <select
                    value={historyStatusFilter}
                    onChange={(e) => setHistoryStatusFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                  >
                    <option value="all">همه وضعیت‌ها</option>
                    <option value="pending">در انتظار تایید</option>
                    <option value="confirmed">تایید شده</option>
                    <option value="completed">تحویل شده (تکمیل شده)</option>
                    <option value="cancelled">لغو شده</option>
                  </select>
                </div>

                {/* Order Type Filter */}
                <div className="w-full">
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">نوع سفارش:</label>
                  <select
                    value={historyOrderTypeFilter}
                    onChange={(e) => setHistoryOrderTypeFilter(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                  >
                    <option value="all">همه انواع سفارشات</option>
                    <option value="normal">سفارشات عادی امروز</option>
                    <option value="preorder">پیش‌سفارش‌های رزرو شده</option>
                  </select>
                </div>

                {/* Payment Filter */}
                <div className="w-full">
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">روش پرداخت:</label>
                  <select
                    value={historyPaymentFilter}
                    onChange={(e) => setHistoryPaymentFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                  >
                    <option value="all">همه روش‌ها</option>
                    <option value="pos">کارتخوان مغازه</option>
                    <option value="cash">نقدی / حضوری</option>
                    <option value="online">آنلاین پرداخت شده</option>
                  </select>
                </div>
              </div>

              {/* Custom Date Range Collapsible Inputs */}
              {historyDateFilter === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-orange-50/50 p-4 rounded-xl border border-orange-100 mt-2">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-600 mb-1.5">از تاریخ (مثال: ۱۴۰۵/۰۴/۰۱):</label>
                    <input
                      type="text"
                      placeholder="۱۴۰۵/۰۴/۰۱"
                      value={historyStartDate}
                      onChange={(e) => setHistoryStartDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none font-mono font-bold focus:border-orange-500 text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-600 mb-1.5">تا تاریخ (مثال: ۱۴۰۵/۰۴/۲۴):</label>
                    <input
                      type="text"
                      placeholder="۱۴۰۵/۰۴/۲۴"
                      value={historyEndDate}
                      onChange={(e) => setHistoryEndDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none font-mono font-bold focus:border-orange-500 text-center"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Invoices List / Table */}
            <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="p-4 font-extrabold">شماره فاکتور</th>
                      <th className="p-4 font-extrabold">مشتری</th>
                      <th className="p-4 font-extrabold">شماره تماس</th>
                      <th className="p-4 font-extrabold">تاریخ و زمان ثبت</th>
                      <th className="p-4 font-extrabold">مبلغ کل فاکتور</th>
                      <th className="p-4 font-extrabold">روش پرداخت</th>
                      <th className="p-4 font-extrabold">وضعیت سفارش</th>
                      <th className="p-4 font-extrabold text-center">عملیات مدیریت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {paginatedHistoryOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4 font-black text-slate-900">
                          <div className="flex flex-col gap-1">
                            <span>{formatNumericIdentifier(order.orderNumber)}</span>
                            {order.isPreOrder && (
                              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-200 text-[9px] font-black px-1.5 py-0.5 rounded-md w-fit">
                                📅 پیش‌سفارش
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-800">
                          <div className="flex flex-col">
                            <span>{order.customerName}</span>
                            {(() => {
                              const cust = customers.find(c => 
                                (order.customerId && c.id === order.customerId) || 
                                (order.customerPhone && c.phone === order.customerPhone)
                              );
                              const code = cust?.customerCode || cust?.membershipCode;
                              return code ? (
                                <span className="text-[10px] text-orange-600 font-bold mt-0.5">کد: {code}</span>
                              ) : null;
                            })()}
                          </div>
                        </td>
                        <td className="p-4 font-mono">{order.customerPhone}</td>
                        <td className="p-4 font-mono text-slate-500">
                          <div className="flex flex-col gap-0.5">
                            <span>{order.createdAt}</span>
                            {order.isPreOrder && (
                              <span className="text-[10px] text-amber-800 font-bold">
                                تحویل: {order.preOrderTargetDate || '-'} ({order.preOrderTargetSlot || '-'})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-black text-slate-900">{order.totalAmount.toLocaleString('fa-IR')} تومان</td>
                        <td className="p-4 font-semibold text-slate-600">
                          {order.paymentMethod === 'pos' && <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md text-[10px] font-bold">💳 کارتخوان</span>}
                          {order.paymentMethod === 'cash' && <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md text-[10px] font-bold">💵 نقدی</span>}
                          {order.paymentMethod === 'online' && <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md text-[10px] font-bold">🌐 آنلاین</span>}
                        </td>
                        <td className="p-4">
                          {order.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-amber-200">
                              <span className="w-1 h-1 rounded-full bg-amber-500"></span>
                              در انتظار تایید
                            </span>
                          )}
                          {order.status === 'confirmed' && (
                            <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-sky-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse"></span>
                              تایید شده و در حال پخت
                            </span>
                          )}
                          {order.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              تحویل شده
                            </span>
                          )}
                          {order.status === 'cancelled' && (
                            <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-red-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                              لغو شده
                            </span>
                          )}
                          {order.status === 'voided' && (
                            <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-slate-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                              باطل شده
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                            {/* Fast status state update action triggers */}
                            {order.status === 'pending' && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')}
                                  className="px-2 py-1 bg-sky-100 hover:bg-sky-200 text-sky-800 rounded-lg transition-all font-bold text-[9px] cursor-pointer border-none"
                                >
                                  👨‍🍳 تایید
                                </button>
                                <button
                                  onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-all font-bold text-[9px] cursor-pointer border-none"
                                >
                                  لغو
                                </button>
                              </div>
                            )}
                            {order.status === 'confirmed' && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, 'completed')}
                                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg transition-all font-bold text-[9px] cursor-pointer border-none"
                              >
                                ✓ تحویل
                              </button>
                            )}

                            {(order.status === 'cancelled' || order.status === 'voided') && (
                              <button
                                type="button"
                                onClick={() => handleAdminReorder(order)}
                                className="text-xs text-brand-primary hover:text-orange-700 font-bold hover:bg-orange-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                                title="انتقال اقلام با قیمت و موجودی فعلی به فاکتور جدید"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>سفارش مجدد</span>
                              </button>
                            )}

                            {/* View / Print thermal invoice popup */}
                            <button
                              onClick={() => handleOpenInvoice(order)}
                              className="text-xs text-orange-600 hover:text-orange-700 font-bold hover:bg-orange-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                              title="پیش‌نمایش و چاپ فاکتور"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>فاکتور</span>
                            </button>

                            {order.status !== 'voided' && (
                              <button
                                onClick={() => handleStartEditOrder(order)}
                                className="text-xs text-sky-600 hover:text-sky-700 font-bold hover:bg-sky-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                                title="ویرایش اقلام سفارش"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>ویرایش</span>
                              </button>
                            )}

                            {order.status !== 'voided' && (
                              <button
                                type="button"
                                onClick={() => void handleVoidOrder(order)}
                                className="text-xs text-red-600 hover:text-red-700 font-bold hover:bg-red-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                                title="ابطال فاکتور و حفظ در سوابق"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>ابطال فاکتور</span>
                              </button>
                            )}

                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredHistoryOrders.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400 font-bold text-xs">سفارشی با معیارهای فیلتر انتخاب شده یافت نشد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalHistoryOrdersPages > 1 && (
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
                  <div className="text-slate-500 text-[11px] font-bold">
                    نمایش {((activeHistoryOrdersPage - 1) * historyOrdersPageSize + 1).toLocaleString('fa-IR')} تا {Math.min(activeHistoryOrdersPage * historyOrdersPageSize, filteredHistoryOrders.length).toLocaleString('fa-IR')} از {filteredHistoryOrders.length.toLocaleString('fa-IR')} فاکتور فیلتر شده
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={activeHistoryOrdersPage === 1}
                      onClick={() => setHistoryOrdersPage(prev => Math.max(1, prev - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer inline-flex items-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    
                    {Array.from({ length: totalHistoryOrdersPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      if (totalHistoryOrdersPages > 6 && Math.abs(activeHistoryOrdersPage - pageNum) > 2 && pageNum !== 1 && pageNum !== totalHistoryOrdersPages) {
                        if (pageNum === 2 || pageNum === totalHistoryOrdersPages - 1) {
                          return <span key={idx} className="px-1 py-1 text-slate-400 text-[10px]">...</span>;
                        }
                        return null;
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setHistoryOrdersPage(pageNum)}
                          className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-extrabold transition-all border-none cursor-pointer ${
                            activeHistoryOrdersPage === pageNum
                              ? 'bg-orange-600 text-white shadow-xs font-black'
                              : 'bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {pageNum.toLocaleString('fa-IR')}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={activeHistoryOrdersPage === totalHistoryOrdersPages}
                      onClick={() => setHistoryOrdersPage(prev => Math.min(totalHistoryOrdersPages, prev + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer inline-flex items-center"
                    >
                      <ChevronRight className="w-4 h-4 rotate-180" />
                    </button>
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
            <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-extrabold text-sm text-slate-900">
                  اصلاح و بارگذاری آیتم‌های منو
                </h3>
                <p className="text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                  قیمت‌ها، موجودی، عکس و توضیحات غذاهای فروشی را اصلاح کنید.
                </p>
              </div>

              <div className="flex flex-col lg:flex-row items-center gap-2 lg:gap-2.5 w-full sm:w-52 lg:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="w-full lg:w-48 h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap border-none shadow-xs active:scale-[0.98]"
                >
                  <Menu className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>مدیریت دسته‌بندی‌ها</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuFormName('');
                    setMenuFormUnit('portion');
                    setMenuFormPrice(0);
                    setMenuFormDesc('');
                    setMenuFormAvailable(true);
                    setMenuFormStock('');
                    clearMenuImageFields();
                    setMenuFormCategory(defaultMenuCategoryId);
                    setIsAddingMenuItem(true);
                  }}
                  className="w-full lg:w-48 h-10 px-4 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap border-none shadow-md shadow-orange-600/10 active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>تعریف غذای جدید منو</span>
                </button>
              </div>
            </div>

            {/* List of active menu items with inline availability switch and action buttons */}
            <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <span className="text-slate-800 text-xs font-bold">نمای کلی کاتالوگ غذاها</span>
                  <span className="text-slate-400 text-[10px] mr-2">({filteredMenuItems.length} از {menuItems.length} غذا)</span>
                </div>

                {/* Filter and search bar */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="جستجو در نام و دسته‌بندی..."
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      className="bg-slate-50 border border-slate-200 focus:border-orange-500 rounded-xl py-1.5 pr-8 pl-3 text-xs outline-none w-48 sm:w-56 text-slate-800 font-medium"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
                  </div>

                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 focus:border-orange-500 rounded-xl py-1.5 px-3 text-xs font-bold outline-none cursor-pointer text-slate-700"
                  >
                    {allCategoriesFilterList.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Horizontal Category Pill Bar */}
              <div className="flex items-center gap-1.5 p-3 bg-slate-50/70 border-b border-slate-100 overflow-x-auto scrollbar-none">
                {allCategoriesFilterList.map(cat => {
                  const categoryBgColor = cat.id === 'all' ? '#FF6B6B' : (cat.backgroundColor || '#FF6B6B');
                  const isSelected = selectedCategoryFilter === cat.id;
                  
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat.id)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer border ${
                        isSelected
                          ? 'text-white shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                      style={isSelected ? {
                        backgroundColor: categoryBgColor,
                        borderColor: categoryBgColor
                      } : undefined}
                    >
                      {cat.name}
                    </button>
                  );
                })}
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
                    {filteredMenuItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2.5 text-right">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                              {item.imageUrl || item.image ? (
                                <img
                                  src={item.imageUrl || item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <span className="text-sm">🍗</span>
                              )}
                            </div>
                            <span>{item.name}</span>
                          </div>
                        </td>
                        <td className="p-4 font-semibold text-slate-600">
                          <span className="bg-orange-50 text-orange-700 px-2 py-0.5 rounded-md font-bold text-[11px] border border-orange-200 inline-block">
                            {getCategoryName(item.category)}
                          </span>
                        </td>
                        <td className="p-4 font-bold text-slate-900">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{item.price.toLocaleString('fa-IR')} تومان</span>
                            {item.unit && item.unit !== 'portion' && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                                / {getSalesUnitConfig(item.unit).shortLabel}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-slate-500 max-w-xs truncate">{item.description}</td>
                        <td className="p-4">
                          {item.isAvailable ? (
                            <div className="flex flex-col gap-1 items-start">
                              <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-green-200">
                                موجود
                              </span>
                              {item.dailyStock !== undefined ? (
                                <span className="text-[10px] text-orange-600 font-bold bg-orange-50 px-1.5 py-0.5 rounded-md">
                                  موجودی روز: {item.dailyStock.toLocaleString('fa-IR')} {getSalesUnitConfig(item.unit).shortLabel}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400">بدون محدودیت تعداد</span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-red-200">
                              ناموجود
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                            <button
                              onClick={() => handleEditMenuClick(item)}
                              className="text-xs text-sky-600 hover:text-sky-700 font-bold hover:bg-sky-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                              title="ویرایش آیتم غذایی"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>ویرایش</span>
                            </button>
                            <button
                              onClick={() => setMenuItemToDelete(item)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer flex items-center justify-center border-none bg-transparent"
                              title="حذف آیتم غذایی"
                            >
                              <Trash2 className="w-4 h-4" />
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

              {/* Today's Birthday alert */}
              {(() => {
                const bdayCustomers = (customers || []).filter(c => isBirthdayToday(c.birthDate));
                if (bdayCustomers.length > 0) {
                  return (
                    <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-2 text-green-900 font-extrabold text-xs">
                        <span>🎂 امروز تولد {bdayCustomers.length.toLocaleString('fa-IR')} مشتری است!</span>
                      </div>
                      <p className="text-[10px] text-green-700 font-bold leading-relaxed">
                        {bdayCustomers.map(c => c.name).join(' | ')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSmsTargetGroup('birthday_today');
                          setSmsTitle('تبریک تولد مشتریان اتراق');
                          setSmsMessage(
                            `{نام} عزیز، تولدت مبارک! 🎂\nاز طرف تیم مرغ بریان اتراق ساری برایت آرزوی سلامتی و شادی داریم.\nبه مناسبت تولدت یک تخفیف ویژه منتظرته، همین الان سفارش بده!\nتلفن: ${settings.phone}`
                          );
                          setSmsPreview(null);
                        }}
                        className="w-full bg-green-600 hover:bg-green-700 text-white text-[11px] font-black py-2 px-3 rounded-lg border-none cursor-pointer transition-colors shadow-xs"
                      >
                        ارسال تبریک تولد
                      </button>
                    </div>
                  );
                }
                return null;
              })()}

              {smsSuccessMessage && (
                <div className="bg-green-50 text-green-700 text-xs p-4 rounded-xl border border-green-200 flex items-start gap-2 animate-bounce">
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{smsSuccessMessage}</span>
                </div>
              )}

              <form onSubmit={handlePreviewSMS} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">موضوع یا عنوان پیامک: </label>
                  <input
                    type="text"
                    required
                    value={smsTitle}
                    onChange={(e) => {
                      setSmsTitle(e.target.value);
                      setSmsPreview(null);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500"
                    placeholder="مثال: آفر داغ عید غدیر خم"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">فیلتر گروه مخاطبان هدف: </label>
                  <select
                    value={smsTargetGroup}
                    onChange={(e) => {
                      setSmsTargetGroup(e.target.value as 'all' | 'loyal' | 'inactive' | 'churn' | 'birthday_today');
                      setSmsPreview(null);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 cursor-pointer"
                  >
                    <option value="all">ارسال به همه مشتریان ({customers.length} شماره)</option>
                    <option value="loyal">مشتریان وفادار (بیشتر از ۵ خرید) ({customers.filter(c => c.totalOrders >= 5).length} شماره)</option>
                    <option value="inactive">مشتریان کم‌فعالیت (کمتر از ۲ خرید) ({customers.filter(c => c.totalOrders <= 1).length} شماره)</option>
                    <option value="churn">⚠️ مشتریان در خطر ریزش (بیشتر از ۳ خرید و بدون خرید در ۱۴ روز اخیر) ({customers.filter(isCustomerChurnRisk).length} شماره)</option>
                    <option value="birthday_today">🎂 مشتریان تولدی امروز ({customers.filter(c => isBirthdayToday(c.birthDate)).length} شماره)</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-600">متن پیامک ارسالی: </label>
                    <span className="text-[10px] text-slate-400 font-mono">طول: {smsMessage.length} کاراکتر</span>
                  </div>
                  
                  {/* Dynamic Tags Helper Buttons */}
                  <div className="flex flex-wrap gap-1 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSmsMessage(prev => prev + ' {عنوان_نام}');
                        setSmsPreview(null);
                      }}
                      className="text-[9px] bg-sky-50 hover:bg-sky-100 text-sky-700 px-2 py-0.5 rounded-md font-extrabold border border-sky-100 cursor-pointer transition-colors"
                      title="مثال: آقا علی محمدی / خانم مریم حسینی"
                    >
                      + {"{عنوان_نام}"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsMessage(prev => prev + ' {عنوان}');
                        setSmsPreview(null);
                      }}
                      className="text-[9px] bg-sky-50 hover:bg-sky-100 text-sky-700 px-2 py-0.5 rounded-md font-extrabold border border-sky-100 cursor-pointer transition-colors"
                      title="مثال: آقا / خانم"
                    >
                      + {"{عنوان}"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsMessage(prev => prev + ' {نام}');
                        setSmsPreview(null);
                      }}
                      className="text-[9px] bg-sky-50 hover:bg-sky-100 text-sky-700 px-2 py-0.5 rounded-md font-extrabold border border-sky-100 cursor-pointer transition-colors"
                      title="نام مشتری"
                    >
                      + {"{نام}"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsMessage(prev => prev + ' {تاریخ_تولد}');
                        setSmsPreview(null);
                      }}
                      className="text-[9px] bg-sky-50 hover:bg-sky-100 text-sky-700 px-2 py-0.5 rounded-md font-extrabold border border-sky-100 cursor-pointer transition-colors"
                      title="تاریخ تولد مشتری"
                    >
                      + {"{تاریخ_تولد}"}
                    </button>
                  </div>

                  <textarea
                    required
                    rows={5}
                    value={smsMessage}
                    onChange={(e) => {
                      setSmsMessage(e.target.value);
                      setSmsPreview(null);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 leading-relaxed font-medium"
                    placeholder="از تگ {عنوان_نام} یا {نام} استفاده کنید. بر اساس جنسیت (آقا/خانم) نام و عنوان هوشمند اصلاح می‌شوند."
                  />
                </div>

                {/* Live Gender-based Preview */}
                {smsMessage.trim() && (
                  <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-right">
                    <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-800">
                      <Smartphone className="w-4 h-4 text-orange-600" />
                      <span>پیش‌نمایش زنده هوشمند بر اساس جنسیت:</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-medium pt-1">
                      {/* Male Preview */}
                      <div className="bg-white p-2.5 rounded-lg border border-sky-200 text-slate-800 space-y-1 shadow-2xs">
                        <span className="text-[9px] font-black text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100 inline-block">
                          👨 آقایان (آقا):
                        </span>
                        <p className="whitespace-pre-wrap leading-relaxed text-[10px]">
                          {formatSmsTextForCustomer(smsMessage, { id: 'm1', name: 'علی محمدی', phone: '09111111111', gender: 'male', birthDate: '۱۳۶۸/۰۴/۱۰' })}
                        </p>
                      </div>

                      {/* Female Preview */}
                      <div className="bg-white p-2.5 rounded-lg border border-pink-200 text-slate-800 space-y-1 shadow-2xs">
                        <span className="text-[9px] font-black text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded border border-pink-100 inline-block">
                          👩 خانم‌ها (خانم):
                        </span>
                        <p className="whitespace-pre-wrap leading-relaxed text-[10px]">
                          {formatSmsTextForCustomer(smsMessage, { id: 'f1', name: 'مریم حسینی', phone: '09222222222', gender: 'female', birthDate: '۱۳۷۲/۰۹/۲۰' })}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick Templates shortcuts */}
                <div className="space-y-1.5 pt-2">
                  <span className="text-[10px] text-slate-400 font-bold block">انتخاب از قالب‌های پیشنهادی:</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTitle('تخفیف مرغ بریان آخر هفته');
                        setSmsMessage('سلام {عنوان_نام} عزیز، پایان هفته‌تان را با مرغ بریان اتراق عطرآگین کنید! ۱۵٪ تخفیف اختصاصی برای شما. تلفن: ' + settings.phone);
                        setSmsPreview(null);
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg font-bold transition-all cursor-pointer"
                    >
                      🔥 آفر آخر هفته
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTitle('جشن تولد مشتری مرغ بریان اتراق');
                        setSmsMessage('{عنوان_نام} گرامی، سالروز تولدتان مبارک! 🎂🎁\nبه پاس همراهی شما، هدیه تخفیف ویژه اتراق برای شما فعال گردید. تلفن ثبت سفارش: ' + settings.phone);
                        setSmsPreview(null);
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg font-bold transition-all cursor-pointer"
                    >
                      🎂 تبریک تولد
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSmsTitle('فراخوان مشتریان قدیمی (ریزش)');
                        setSmsTargetGroup('churn');
                        setSmsMessage('سلام {عنوان_نام} عزیز، دلمان برای حضور پرمهر شما در اتراق تنگ شده است! به پاس وفاداری قبلی، کدتخفیف ۲۰٪ اختصاصی برای شما صادر شد: WINBACK. تلفن: ' + settings.phone);
                        setSmsPreview(null);
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1.5 rounded-lg font-bold transition-all cursor-pointer"
                    >
                      💔 بازگشت مشتری (ریزش)
                    </button>
                  </div>
                </div>

                 {smsPreview && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2">
                    <p className="text-[11px] font-black text-amber-900">پیش‌نمایش dry-run — هنوز پیامکی ارسال نشده</p>
                    <p className="text-[11px] text-amber-800">
                      گیرندگان: {smsPreview.estimatedRecipients.toLocaleString('fa-IR')} نفر
                      {' · '}
                      هزینه تقریبی: {smsPreview.estimatedCost.toLocaleString('fa-IR')} تومان
                    </p>
                    <p className="text-[10px] text-amber-700">برای ارسال واقعی دکمه تأیید را بزنید. تغییر عنوان، متن یا گروه مخاطب این پیش‌نمایش را باطل می‌کند.</p>
                  </div>
                )}

                 <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={isSendingSMS}
                    className="w-full bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all text-xs border-none"
                  >
                    <Search className="w-3.5 h-3.5" />
                    {isSendingSMS && !smsPreview ? 'در حال شمارش گیرندگان...' : 'بررسی گیرندگان و هزینه (dry-run)'}
                  </button>
                  <button
                    type="button"
                    disabled={isSendingSMS || !smsPreview}
                    onClick={handleConfirmSMS}
                    className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 shadow-md shadow-orange-600/10 cursor-pointer active:scale-[0.98] transition-all text-xs border-none"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSendingSMS && smsPreview ? 'در حال ارسال...' : 'تأیید و ارسال واقعی'}
                  </button>
                </div>
              </form>

            </div>

            {/* Campaign history */}
            <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-6">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">سوابق کمپین‌های پیامکی</h3>
                <p className="text-slate-400 text-[11px] mt-0.5">پیش‌نمایش‌ها به SMS.ir نمی‌روند. برای کمپین واقعی، وضعیت هر گیرنده و خطای SMS.ir را ببینید.</p>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {smsCampaigns.length === 0 && (
                  <p className="text-[11px] text-slate-400 text-center py-8">هنوز کمپینی ثبت نشده است.</p>
                )}
                {smsCampaigns.map((camp) => {
                  const statusLabel =
                    camp.status === 'preview' ? 'پیش‌نمایش — ارسال نشده' :
                    camp.status === 'pending' ? 'در صف ارسال' :
                    camp.status === 'failed' ? 'ناموفق' :
                    camp.status === 'cancelled' ? 'لغو شده' :
                    'ارسال شده';
                  const statusClass =
                    camp.status === 'preview' ? 'text-slate-700 bg-slate-100 border-slate-200' :
                    camp.status === 'pending' ? 'text-amber-800 bg-amber-50 border-amber-200' :
                    camp.status === 'failed' ? 'text-red-700 bg-red-50 border-red-200' :
                    camp.status === 'cancelled' ? 'text-slate-600 bg-slate-100 border-slate-200' :
                    'text-emerald-700 bg-emerald-50 border-emerald-200';
                  const groupLabel =
                    camp.targetGroup === 'all' ? 'همه مشتریان' :
                    camp.targetGroup === 'loyal' ? 'مشتریان وفادار' :
                    camp.targetGroup === 'birthday_today' ? 'مشتریان تولدی امروز' :
                    camp.targetGroup === 'churn' ? 'مشتریان در خطر ریزش' :
                    'مشتریان کم‌فعالیت';
                  const deliveries = smsCampaignMessages[camp.id] ?? [];
                  const expanded = expandedSmsCampaignId === camp.id;

                  return (
                    <div key={camp.id} className="p-4 rounded-xl border border-slate-150 space-y-3 bg-slate-50/50 hover:bg-white transition-all">
                      <div className="flex justify-between items-center text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-extrabold text-slate-900 truncate">{camp.title}</span>
                          <span className="text-[10px] text-slate-400 bg-slate-200/50 px-1.5 py-0.5 rounded-md font-bold font-mono shrink-0">{camp.sentAt}</span>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </div>

                      <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-wrap">{camp.message}</p>

                      <div className="flex flex-wrap justify-between items-center gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                        <span>
                          گیرندگان برآوردی: {camp.recipientCount.toLocaleString('fa-IR')}
                          {camp.estimatedCost != null ? ` · هزینه تقریبی ${camp.estimatedCost.toLocaleString('fa-IR')} تومان` : ''}
                          {camp.sentCount != null ? ` · ارسال‌شده ${camp.sentCount.toLocaleString('fa-IR')}` : ''}
                          {camp.failedCount ? ` · ناموفق ${camp.failedCount.toLocaleString('fa-IR')}` : ''}
                        </span>
                        <span>گروه هدف: {groupLabel}</span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {!camp.dryRun && (
                          <button
                            type="button"
                            onClick={() => handleToggleCampaignMessages(camp)}
                            className="text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-100 rounded-lg px-2 py-1 cursor-pointer"
                          >
                            {expanded ? 'بستن وضعیت گیرندگان' : 'وضعیت هر گیرنده'}
                          </button>
                        )}
                        {camp.status === 'pending' && isApiConnected && (
                          <button
                            type="button"
                            onClick={() => handleCancelCampaign(camp)}
                            className="text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-100 rounded-lg px-2 py-1 cursor-pointer"
                          >
                            لغو کمپین
                          </button>
                        )}
                      </div>

                      {expanded && (
                        <div className="bg-white border border-slate-100 rounded-lg divide-y divide-slate-50 max-h-48 overflow-y-auto">
                          {deliveries.length === 0 && (
                            <p className="text-[10px] text-slate-400 p-2">رکورد گیرنده‌ای برای این کمپین نیست.</p>
                          )}
                          {deliveries.map((msg) => (
                            <div key={msg.id} className="px-2.5 py-1.5 text-[10px] flex justify-between gap-2">
                              <span className="font-mono text-slate-700">{msg.phone}</span>
                              <span className={msg.status === 'failed' ? 'text-red-600 font-bold text-left' : 'text-slate-500 text-left'}>
                                {smsDeliveryStatusFa(msg.status)}
                                {msg.providerMessageId ? ` · SMS.ir ${msg.providerMessageId}` : ''}
                                {msg.failureReason ? ` — ${msg.failureReason}` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>

            <div className="lg:col-span-12 bg-slate-900 text-slate-100 p-6 rounded-3xl border border-slate-800 space-y-3 no-print shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3" style={{ direction: 'rtl' }}>
                <div className="p-2 bg-orange-500/10 text-orange-400 rounded-xl shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="text-right">
                  <h4 className="font-extrabold text-sm text-white">ارسال واقعی از SMS.ir</h4>
                  <p className="text-slate-400 text-[10px]">کمپین تبلیغاتی، تخفیف، تولد و مناسبت همگی از همین فرم با متن آزاد ساخته می‌شوند.</p>
                </div>
              </div>
              <ul className="list-disc list-inside space-y-1.5 text-slate-300 text-[11px] text-right pr-1">
                <li>اول dry-run بزنید تا تعداد گیرنده و هزینه تقریبی مشخص شود؛ تا قبل از «تأیید و ارسال واقعی» درخواستی به SMS.ir نمی‌رود.</li>
                <li>OTP با الگوی Verify جداست. کمپین متن را از درایور سرور می‌فرستد (<span className="text-white font-mono">fake</span> یا <span className="text-white font-mono">smsir</span>). شماره خط و کلید API فقط در محیط سرور است.</li>
                <li>بعد از ارسال، وضعیت هر شماره، شناسه پیام SMS.ir و متن خطا در سوابق کمپین قابل پیگیری است.</li>
              </ul>
            </div>

          </div>
        )}

        {activeTab === 'logs' && <AdminDebugLogs />}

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
              {/* Store Status Toggle */}
              <div className="bg-slate-50 border border-slate-200/85 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1 text-right">
                  <span className="block text-xs font-black text-slate-800">وضعیت سفارش‌گیری آنلاین فروشگاه:</span>
                  <p className="text-[10px] text-slate-400">در زمان‌های تعطیلی یا تراکم بالای آشپزخانه می‌توانید سفارش‌گیری را موقتاً متوقف کنید.</p>
                </div>
                
                <button
                  type="button"
                  onClick={() => setIsStoreOpen(!isStoreOpen)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border border-solid whitespace-nowrap shrink-0 ${
                    isStoreOpen
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600/70 shadow-xs'
                      : 'bg-red-500 hover:bg-red-600 text-white border-red-600/70 shadow-xs'
                  }`}
                >
                  {isStoreOpen ? '🟢 باز (دریافت فعال)' : '🔴 بسته (غیرفعال)'}
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">نام کامل فروشگاه (مرغ بریان اتراق):</label>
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

              {/* Packaging and Delivery Rates Section */}
              <div className="pt-5 border-t border-slate-200/80 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-900">نرخ‌های پیش‌فرض بسته‌بندی و ارسال پیک</h4>
                    <p className="text-slate-400 text-[10px] mt-0.5">هزینه‌های اعمالی در سفارشات تلفنی، حضوری و آنلاین</p>
                  </div>
                </div>

                <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3 sm:p-4 space-y-2.5">
                  {/* Simple Packaging */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                        <Package className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-800 block">بسته‌بندی ساده</span>
                        <span className="text-[10px] text-slate-400 font-normal">ظروف استاندارد آلومینیومی یا فومی</span>
                      </div>
                    </div>
                    <div className="relative w-full sm:w-44 shrink-0">
                      <input
                        type="number"
                        value={packagingPrices.simple}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setPackagingPrices(prev => ({ ...prev, simple: val }));
                        }}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-lg py-1.5 pr-3 pl-12 text-xs font-bold text-slate-800 outline-none font-mono text-left"
                        placeholder="0"
                      />
                      <span className="absolute left-3 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">تومان</span>
                    </div>
                  </div>

                  {/* Special Packaging */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <Sparkles className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-800 block">بسته‌بندی ویژه</span>
                        <span className="text-[10px] text-slate-400 font-normal">ظروف ماکروویوی لوکس همراه با قاشق و چنگال</span>
                      </div>
                    </div>
                    <div className="relative w-full sm:w-44 shrink-0">
                      <input
                        type="number"
                        value={packagingPrices.special}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setPackagingPrices(prev => ({ ...prev, special: val }));
                        }}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-lg py-1.5 pr-3 pl-12 text-xs font-bold text-slate-800 outline-none font-mono text-left"
                        placeholder="0"
                      />
                      <span className="absolute left-3 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">تومان</span>
                    </div>
                  </div>

                  {/* Delivery Fee */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Truck className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-800 block">کرایه پیش‌فرض پیک</span>
                        <span className="text-[10px] text-slate-400 font-normal">پایه هزینه ارسال سفارشات موتوری</span>
                      </div>
                    </div>
                    <div className="relative w-full sm:w-44 shrink-0">
                      <input
                        type="number"
                        value={posDeliveryFeeFixed}
                        onChange={(e) => {
                          const fee = Math.max(0, Number(e.target.value) || 0);
                          setPosDeliveryFeeFixed(fee);
                          setSettingsDelivery(fee);
                        }}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-lg py-1.5 pr-3 pl-12 text-xs font-bold text-slate-800 outline-none font-mono text-left"
                        placeholder="0"
                      />
                      <span className="absolute left-3 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">تومان</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-10 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md shadow-orange-600/15 cursor-pointer active:scale-[0.98] transition-all text-xs border-none flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>بروزرسانی نهایی تنظیمات و هویت فروشگاه</span>
              </button>
            </form>

            {/* PRE-LAUNCH SERVER RESET */}
            <div className="mt-8 pt-6 border-t border-slate-150 space-y-3">
              <h4 className="font-extrabold text-xs text-red-600">بازنشانی پیش از افتتاح (داده سرور)</h4>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                مشتریان، سفارش‌ها، فاکتورها، منو، تصاویر غذا، کوپن‌ها و پیامک‌های عملیاتی از سرور حذف می‌شوند. حساب مدیر، تنظیمات فروشگاه و لاگ‌های امنیتی/حسابرسی باقی می‌مانند. فاکتور بعدی ۱۰۱ و کد اشتراک بعدی ۱۰۰۱ خواهد بود. قبل از اجرا از cPanel نسخه پشتیبان بگیرید.
              </p>
              <button
                type="button"
                onClick={openPrelaunchResetModal}
                disabled={!isApiConnected}
                className="w-full py-2 bg-red-50 hover:bg-red-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-red-700 border border-red-200 hover:border-red-300 font-bold rounded-lg text-xs cursor-pointer transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Trash2 className="w-4 h-4" />
                بازنشانی داده عملیاتی روی سرور
              </button>
            </div>

          </div>
        )}

      </main>

      {/* MODAL: ADD NEW CUSTOMER FROM CUSTOMERS TAB */}
      {isAddingCustomer && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-orange-500 animate-pulse-slow" />
                <span className="font-extrabold text-sm text-white">ثبت مشتری جدید</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddingCustomer(false);
                  setNewCustName('');
                  setNewCustPhone('');
                  setNewCustAddress('');
                  setNewCustBirthDate('');
                  setNewCustCode('');
                }}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateCustomer(newCustName, newCustPhone, newCustAddress, false, newCustBirthDate, newCustGender, newCustCode);
              }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              {/* Modal Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">نام و نام خانوادگی مشتری: </label>
                  <input
                    type="text"
                    required
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-bold"
                    placeholder="مثال: سینا الطافی"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تلفن تماس همراه: </label>
                  <input
                    type="text"
                    required
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-mono text-right font-bold"
                  placeholder="مثال: 09117400281"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">کد اشتراک (اختیاری)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={newCustCode}
                  onChange={(e) => setNewCustCode(sanitizeSubscriptionCodeInput(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-mono text-right font-bold"
                  placeholder="خالی = خودکار"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">جنسیت: </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setNewCustGender('male')}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                          newCustGender === 'male'
                            ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        👨 آقا
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewCustGender('female')}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                          newCustGender === 'female'
                            ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        👩 خانم
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تاریخ تولد (شمسی):</label>
                    <PersianBirthDatePicker
                      value={newCustBirthDate}
                      onChange={(val) => setNewCustBirthDate(val)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">آدرس کامل جهت ارسال با پیک:</label>
                  <textarea
                    rows={3}
                    value={newCustAddress}
                    onChange={(e) => setNewCustAddress(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-medium resize-none"
                    placeholder="خیابان، کوچه، پلاک، واحد"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCustomer(false);
                    setNewCustName('');
                    setNewCustPhone('');
                    setNewCustAddress('');
                    setNewCustBirthDate('');
                    setNewCustCode('');
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-50 transition-colors text-xs bg-transparent"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold cursor-pointer shadow-md shadow-orange-600/10 transition-colors text-xs border-none"
                >
                  ثبت مشتری در دیتابیس
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CUSTOMER HISTORY & PROFILE */}
      {selectedCustomerDetail && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full flex flex-col max-h-[90vh] overflow-hidden">
            
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-orange-500 animate-pulse-slow" />
                <div className="text-right">
                  <h4 className="font-extrabold text-sm text-white">سوابق خرید و پرونده مشتری</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">مشاهده جزئیات خرید، فاکتورها و مشخصات کامل مشتری</p>
                </div>
              </div>
              <button
                onClick={() => { setSelectedCustomerDetail(null); setIsEditingCustomer(false); }}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs bg-slate-50">
              
              {/* Customer Profile Card */}
              <div className="bg-slate-50 p-3.5 sm:p-5 rounded-2xl border border-slate-150/80 shadow-xs">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-200/60">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-orange-700 font-mono font-black shrink-0 bg-orange-100/70 border border-orange-200 px-2.5 py-0.5 rounded-lg text-xs">
                        اشتراک {formatNumericIdentifier(selectedCustomerDetail.customerCode || selectedCustomerDetail.membershipCode) || '—'}
                      </span>
                      <h5 className="font-black text-sm text-slate-900">
                        {selectedCustomerDetail.name}
                      </h5>
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                        selectedCustomerDetail.gender === 'female' ? 'bg-pink-50 text-pink-700 border border-pink-200' : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}>
                        {selectedCustomerDetail.gender === 'female' ? '👩 خانم' : '👨 آقا'}
                      </span>
                      {selectedCustomerDetail.loyaltyPoints !== undefined && (
                        <span className="bg-amber-100 text-amber-950 text-[9px] px-2 py-0.5 rounded-lg font-black shrink-0">
                          🎁 {selectedCustomerDetail.loyaltyPoints.toLocaleString('fa-IR')} امتیاز
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-slate-500 flex-wrap">
                      <span className="font-mono">📱 {selectedCustomerDetail.phone}</span>
                      {selectedCustomerDetail.birthDate && (
                        <span className="font-bold text-orange-600 flex items-center gap-1" dir="rtl">
                          <span>🎂 تولد:</span>
                          <span className="font-black text-slate-800">{formatBirthDateDisplay(selectedCustomerDetail.birthDate)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCustomer(selectedCustomerDetail);
                        setEditCustName(selectedCustomerDetail.name);
                        setEditCustPhone(selectedCustomerDetail.phone);
                        setEditCustAddress(selectedCustomerDetail.address);
                        setEditCustAddresses(selectedCustomerDetail.addresses || []);
                        setEditCustBirthDate(selectedCustomerDetail.birthDate || '');
                        setEditCustGender((selectedCustomerDetail.gender as any) || 'male');
                        setEditCustCode(formatNumericIdentifier(selectedCustomerDetail.customerCode || selectedCustomerDetail.membershipCode) || '');
                        setEditCustResetToAuto(false);
                        setAdminNewAddressInput('');
                      }}
                      className="text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-150 px-3 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>ویرایش کامل مشخصات</span>
                    </button>
                  </div>
                </div>

                {/* Profile Stats & Addresses */}
                <div className="pt-3.5 space-y-3.5">
                  <div className="flex items-start gap-2 text-slate-600">
                    <MapPin className="w-4 h-4 shrink-0 text-orange-500 mt-0.5" />
                    <div>
                      <span className="font-bold text-[10px] text-slate-400 block">نشانی آدرس پیش‌فرض:</span>
                      <span className="text-slate-800 font-semibold">{selectedCustomerDetail.address || 'ثبت نشده (تحویل حضوری در فروشگاه)'}</span>
                    </div>
                  </div>

                  {selectedCustomerDetail.addresses && selectedCustomerDetail.addresses.length > 0 && (
                    <div className="border-t border-slate-200/40 pt-2.5">
                      <span className="font-bold text-[10px] text-slate-400 block mb-1">سایر آدرس‌های ثبت شده:</span>
                      <div className="grid grid-cols-1 gap-1.5">
                        {selectedCustomerDetail.addresses.map((addr, idx) => (
                          <div key={idx} className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-100 text-[10px] font-medium text-slate-600 flex items-center gap-1.5">
                            <span className="text-slate-400">•</span>
                            <span>{addr}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 sm:gap-3 border-t border-slate-200/60 pt-3.5 text-center">
                    <div className="bg-white p-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1">تعداد کل خرید</span>
                      <span className="font-black text-slate-900 text-xs">{selectedCustomerDetail.totalOrders.toLocaleString('fa-IR')} بار</span>
                    </div>
                    <div className="bg-white p-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1">مجموع خریدهای موفق</span>
                      <span className="font-black text-emerald-600 text-xs">{selectedCustomerDetail.totalSpent.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="bg-white px-1 py-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center min-w-0">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1 whitespace-nowrap">تاریخ پیوستن</span>
                      {(() => {
                        const parts = formatIranDateTimeParts(selectedCustomerDetail.joinDate);
                        return (
                          <div className="flex flex-col items-center justify-center leading-tight">
                            <span className="font-bold text-slate-700 font-mono text-[10px] sm:text-xs tracking-tight whitespace-nowrap" dir="ltr">
                              {parts.date}
                            </span>
                            {parts.time && (
                              <span className="text-[9.5px] sm:text-[10px] text-slate-500 font-mono tracking-tight whitespace-nowrap mt-0.5" dir="ltr">
                                {parts.time}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Specific Purchase orders history */}
              {(() => {
                const custId = selectedCustomerDetail.id;
                const custPhone = selectedCustomerDetail.phone;
                const customerOrders = orders.filter(
                  o => (custId && o.customerId === custId) || (custPhone && o.customerPhone === custPhone)
                );

                return (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h5 className="font-black text-xs sm:text-sm text-slate-900 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-orange-600" />
                        لیست کامل تراکنش‌ها و اقلام فاکتورها
                      </h5>
                      <span className="bg-orange-50 text-orange-700 border border-orange-200/70 text-[11px] px-2.5 py-0.5 rounded-lg font-black font-mono">
                        {customerOrders.length.toLocaleString('fa-IR')} فاکتور
                      </span>
                    </div>

                    <div className="space-y-3">
                      {customerOrders.map(order => {
                        const isLoadingItems = Boolean(loadingCustomerOrderIds[order.id]);
                        const items = Array.isArray(order.items) ? order.items : [];
                        const totalLineCount = items.length;

                        return (
                          <div
                            key={order.id}
                            className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all hover:border-slate-300"
                          >
                            {/* Invoice Header */}
                            <div className="p-3 sm:p-3.5 bg-slate-50/90 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="flex items-center gap-1.5 bg-slate-900 text-white px-2.5 py-1 rounded-lg text-xs font-black font-mono shadow-xs shrink-0">
                                  <Receipt className="w-3.5 h-3.5 text-orange-400" />
                                  <span>فاکتور {formatNumericIdentifier(order.orderNumber)}</span>
                                </div>

                                <span className="text-[11px] text-slate-500 font-mono font-medium flex items-center gap-1 shrink-0">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  {order.createdAt}
                                </span>

                                <OrderStatusBadge status={order.status} />

                                {order.paymentMethod && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 shrink-0">
                                    {order.paymentMethod === 'pos' ? '💳 کارتخوان' : order.paymentMethod === 'cash' ? '💵 نقدی' : '🌐 آنلاین'}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/60">
                                <div className="text-right sm:text-left">
                                  <span className="text-[9px] text-slate-400 block">مبلغ کل</span>
                                  <span className="font-black text-slate-900 text-xs sm:text-sm font-mono">
                                    {order.totalAmount.toLocaleString('fa-IR')}{' '}
                                    <span className="text-[10px] font-normal text-slate-500">تومان</span>
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 border-r border-slate-200 pr-2.5">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditOrder(order)}
                                    className="text-[11px] text-sky-700 hover:text-sky-800 font-bold bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 rounded-xl border border-sky-200/70 cursor-pointer flex items-center gap-1 transition-all whitespace-nowrap"
                                    title="ویرایش سفارش"
                                  >
                                    <Edit2 className="w-3 h-3 text-sky-600 shrink-0" />
                                    <span>ویرایش</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenInvoice(order)}
                                    className="text-[11px] text-orange-700 hover:text-orange-800 font-bold bg-orange-50 hover:bg-orange-100 px-2.5 py-1.5 rounded-xl border border-orange-200/70 cursor-pointer flex items-center gap-1 transition-all whitespace-nowrap"
                                    title="فاکتور چاپی حرارتی"
                                  >
                                    <Printer className="w-3 h-3 text-orange-600 shrink-0" />
                                    <span>چاپ فاکتور</span>
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Invoice Items Section */}
                            <div className="p-3 sm:p-3.5 space-y-2.5 bg-white">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                                    <Utensils className="w-3.5 h-3.5 text-orange-500" />
                                    اقلام سفارش
                                  </span>
                                  {items.length > 0 && (
                                    <span className="bg-orange-50 text-orange-700 border border-orange-200/70 text-[10px] px-2 py-0.5 rounded-md font-mono font-black">
                                      {totalLineCount.toLocaleString('fa-IR')} ردیف
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                  {Boolean(order.discount) && (
                                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 font-semibold">
                                      تخفیف: {(order.discount || 0).toLocaleString('fa-IR')} تومان
                                    </span>
                                  )}
                                  {Boolean(order.deliveryFee && order.deliveryFee > 0 && order.deliveryType !== 'pickup') && (
                                    <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                                      هزینه ارسال: {(order.deliveryFee || 0).toLocaleString('fa-IR')} تومان
                                    </span>
                                  )}
                                  {Boolean((order.packagingFee ?? 0) > 0 && order.packagingType !== 'none') && (
                                    <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md font-semibold border border-amber-100">
                                      هزینه بسته‌بندی ({order.packagingType === 'special' ? 'ویژه' : 'ساده'}): {(order.packagingFee || 0).toLocaleString('fa-IR')} تومان
                                    </span>
                                  )}
                                </div>
                              </div>

                              {isLoadingItems ? (
                                <div className="flex items-center justify-center gap-2 py-3.5 px-3 bg-slate-50/70 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs">
                                  <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />
                                  <span>در حال فراخوانی اقلام فاکتور...</span>
                                </div>
                              ) : items.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {items.map((item, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between p-2.5 bg-slate-50/80 hover:bg-orange-50/40 rounded-xl border border-slate-150 hover:border-orange-200 transition-all text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0 pr-0.5">
                                        <span className="min-w-6 px-1.5 h-6 rounded-lg bg-orange-100 text-orange-800 text-[11px] font-black font-mono flex items-center justify-center shrink-0 border border-orange-200/70">
                                          {formatSalesQty(item.quantity, item.unit)}
                                        </span>
                                        <span className="font-bold text-slate-800 truncate" title={item.name}>
                                          {item.name}
                                        </span>
                                      </div>
                                      <div className="text-left shrink-0 pl-1">
                                        {item.price > 0 ? (
                                          <span className="font-mono font-black text-slate-800 text-xs">
                                            {((item.price || 0) * (item.quantity || 1)).toLocaleString('fa-IR')}
                                            <span className="text-[9px] font-normal text-slate-400 mr-1">تومان</span>
                                          </span>
                                        ) : (
                                          <span className="text-[10px] text-slate-400 font-mono">—</span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="flex items-center justify-between py-2.5 px-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                                  <span>اقلام این سفارش در دسترس نیست یا بارگذاری نشده است.</span>
                                  {isApiConnected && order.id && (
                                    <button
                                      type="button"
                                      onClick={() => handleFetchSingleOrderItems(order.id)}
                                      className="text-orange-600 hover:text-orange-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-slate-200 hover:border-orange-300 transition-all"
                                    >
                                      <RotateCw className="w-3 h-3" />
                                      دریافت اقلام
                                    </button>
                                  )}
                                </div>
                              )}

                              {(order.notes || order.rating || order.feedback) && (
                                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                                  {order.notes && (
                                    <p className="text-[10px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/70 inline-flex items-center gap-1.5">
                                      <span>📝 یادداشت:</span>
                                      <span className="font-semibold">{order.notes}</span>
                                    </p>
                                  )}
                                  {order.rating && (
                                    <div className="flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50/60 px-2.5 py-1 rounded-lg border border-amber-100 font-bold">
                                      <span>⭐ امتیاز: {order.rating.toLocaleString('fa-IR')} از ۵</span>
                                      {order.feedback && <span className="text-slate-500 font-normal">({order.feedback})</span>}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {customerOrders.length === 0 && (
                        <div className="text-center py-10 bg-slate-50 rounded-xl text-slate-400 text-xs font-bold border border-dashed border-slate-200">
                          سوابقی یافت نشد (خرید آفلاین ثبت شده است).
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-150 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => { setSelectedCustomerDetail(null); setIsEditingCustomer(false); }}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-950 text-white rounded-xl text-xs font-extrabold cursor-pointer transition-all border-none"
              >
                بستن پرونده
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL: POS QUICK ADD NEW CUSTOMER */}
      {showQuickCustomerModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in"
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-orange-500" />
                <span className="font-extrabold text-sm text-white">ثبت مشتری جدید</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowQuickCustomerModal(false);
                  setQuickCustName('');
                  setQuickCustPhone('');
                  setQuickCustAddress('');
                  setQuickCustBirthDate('');
                  setQuickCustGender('male');
                  setQuickCustCode('');
                }}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCreateCustomer(quickCustName, quickCustPhone, quickCustAddress, true, quickCustBirthDate, quickCustGender, quickCustCode);
              }}
              className="flex-1 flex flex-col overflow-hidden"
            >
            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">نام و نام خانوادگی مشتری: </label>
                <input
                  type="text"
                  required
                  value={quickCustName}
                  onChange={(e) => setQuickCustName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-bold"
                  placeholder="مثال: سینا الطافی"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تلفن تماس همراه: </label>
                <input
                  type="text"
                  required
                  value={quickCustPhone}
                  onChange={(e) => setQuickCustPhone(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-mono text-right font-bold"
                  placeholder="مثال: 09117400281"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">کد اشتراک (اختیاری)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={quickCustCode}
                  onChange={(e) => setQuickCustCode(sanitizeSubscriptionCodeInput(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-mono text-right font-bold"
                  placeholder="خالی = خودکار"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">جنسیت: </label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setQuickCustGender('male')} className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${quickCustGender === 'male' ? 'bg-orange-600 text-white border-orange-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                      👨 آقا
                    </button>
                    <button type="button" onClick={() => setQuickCustGender('female')} className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${quickCustGender === 'female' ? 'bg-orange-600 text-white border-orange-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                      👩 خانم
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تاریخ تولد (شمسی):</label>
                  <PersianBirthDatePicker
                    value={quickCustBirthDate}
                    onChange={(val) => setQuickCustBirthDate(val)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">آدرس کامل جهت ارسال با پیک:</label>
                <textarea
                  rows={3}
                  value={quickCustAddress}
                  onChange={(e) => setQuickCustAddress(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-medium resize-none"
                  placeholder="خیابان، کوچه، پلاک، واحد"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowQuickCustomerModal(false);
                  setQuickCustName('');
                  setQuickCustPhone('');
                  setQuickCustAddress('');
                  setQuickCustBirthDate('');
                  setQuickCustGender('male');
                  setQuickCustCode('');
                }}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-50 transition-colors text-xs bg-transparent"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold cursor-pointer shadow-md shadow-orange-600/10 transition-colors text-xs border-none"
              >
                ثبت مشتری در دیتابیس
              </button>
            </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: END OF DAY REPORT */}
      {showEODModal && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-500" />
                <span className="font-bold text-sm">گزارش انتهای روز صندوق‌دار</span>
              </div>
              <button 
                onClick={() => setShowEODModal(false)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 bg-slate-50 flex-1">
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 flex justify-between items-center shadow-xs">
                <div>
                  <p className="text-slate-400 text-[10px] font-bold">تاریخ گزارش انتهای روز:</p>
                  <p className="font-extrabold text-slate-800 text-sm mt-1">{todayEODData.date}</p>
                </div>
                <div className="text-left">
                  <p className="text-slate-400 text-[10px] font-bold">فاکتورهای تسویه شده:</p>
                  <p className="font-extrabold text-orange-600 text-sm mt-1">{todayEODData.invoiceCount.toLocaleString('fa-IR')} فاکتور</p>
                </div>
              </div>

              {/* Total sales grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100 flex flex-col justify-between">
                  <span className="text-[10px] text-orange-800 font-bold">جمع کل فروش خالص</span>
                  <span className="text-base font-black text-orange-600 mt-2">{todayEODData.totalSales.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="bg-slate-100/50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="text-[10px] text-slate-500 font-bold">کل تخفیف‌های ثبت شده</span>
                  <span className="text-base font-black text-slate-800 mt-2">{todayEODData.totalDiscounts.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>

              {/* Payment Method Breakdown */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3.5 shadow-xs">
                <h5 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 text-[11px]">تفکیک صندوق و درگاه‌های مالی</h5>
                
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-slate-500 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      صندوق نقدی (Cash)
                    </span>
                    <span className="font-extrabold text-slate-800">{todayEODData.cashSales.toLocaleString('fa-IR')} تومان</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-slate-500 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                      کارتخوان فروشگاه (POS)
                    </span>
                    <span className="font-extrabold text-slate-800">{todayEODData.posSales.toLocaleString('fa-IR')} تومان</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-slate-500 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                      سفارشات اسنپ‌فود (SnappFood)
                    </span>
                    <span className="font-extrabold text-slate-800">{todayEODData.snappFoodSales.toLocaleString('fa-IR')} تومان</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-2 text-slate-500 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                      درگاه پرداخت آنلاین (Online)
                    </span>
                    <span className="font-extrabold text-slate-800">{todayEODData.onlineSales.toLocaleString('fa-IR')} تومان</span>
                  </div>
                </div>
              </div>

              {/* Dish sales */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3 shadow-xs">
                <h5 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 text-[11px]">فروش غذاها به ترتیب تعداد</h5>
                
                {todayEODData.popularDishes.length > 0 ? (
                  <div className="space-y-2.5 pr-1 pl-1">
                    {todayEODData.popularDishes.map((dish, index) => (
                      <div key={index} className="flex justify-between items-center text-[11px] border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-slate-500 text-[10px]">
                            {(index + 1).toLocaleString('fa-IR')}
                          </span>
                          <span className="font-bold text-slate-800">{dish.name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-slate-500"><strong className="text-slate-800 font-black">{dish.quantity.toLocaleString('fa-IR')}</strong> عدد</span>
                          <span className="font-extrabold text-slate-700 font-mono text-[10px]">{dish.revenue.toLocaleString('fa-IR')} تومان</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-4 text-slate-400 font-medium">هیچ فروشی برای امروز ثبت نشده است.</p>
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-4 bg-white border-t border-slate-150 flex gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowEODModal(false)}
                className="flex-1 border border-slate-300 hover:bg-slate-50 text-slate-700 py-3 px-4 rounded-xl font-bold transition-all cursor-pointer text-center text-xs"
              >
                بستن
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-[2] bg-slate-900 hover:bg-slate-950 text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg active:scale-[0.99] text-xs border-none"
              >
                <Printer className="w-4.5 h-4.5 text-orange-500" />
                چاپ گزارش
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Z-REPORT PRINT ONLY CONTAINER */}
      {showEODModal && (
        <div className="print-only-container">
          <div className="w-[80mm] bg-white text-black p-4 font-sans text-xs" style={{ direction: 'rtl' }}>
            <div className="text-center mb-4 flex flex-col items-center">
              <h1 className="text-sm font-extrabold mb-1">{settings.name}</h1>
              <p className="text-[10px] text-slate-500 font-bold">گزارش انتهای روز صندوق‌دار (Z-Report)</p>
              <p className="text-[9px] mt-0.5">تاریخ گزارش: {todayEODData.date}</p>
            </div>
            
            <div className="border-t border-dashed border-slate-400 my-3"></div>
            
            <div className="space-y-1.5 text-[10px]">
              <div className="flex justify-between">
                <span>تعداد فاکتورهای تسویه شده:</span>
                <span className="font-bold">{todayEODData.invoiceCount.toLocaleString('fa-IR')} عدد</span>
              </div>
              <div className="flex justify-between">
                <span>کل تخفیف‌های اعطا شده:</span>
                <span className="font-bold">{todayEODData.totalDiscounts.toLocaleString('fa-IR')} تومان</span>
              </div>
              <div className="border-t border-dotted border-slate-300 my-1"></div>
              <div className="flex justify-between font-black text-xs">
                <span>جمع کل فروش خالص:</span>
                <span>{todayEODData.totalSales.toLocaleString('fa-IR')} تومان</span>
              </div>
            </div>
            
            <div className="border-t border-dashed border-slate-400 my-3"></div>
            
            <p className="text-[9px] font-black mb-1.5 text-right">تفکیک صندوق و درگاه‌های پرداخت:</p>
            <div className="space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span>صندوق نقدی (Cash):</span>
                <span>{todayEODData.cashSales.toLocaleString('fa-IR')} تومان</span>
              </div>
              <div className="flex justify-between">
                <span>کارتخوان فروشگاه (POS):</span>
                <span>{todayEODData.posSales.toLocaleString('fa-IR')} تومان</span>
              </div>
              <div className="flex justify-between">
                <span>سفارشات اسنپ‌فود (SnappFood):</span>
                <span>{todayEODData.snappFoodSales.toLocaleString('fa-IR')} تومان</span>
              </div>
              <div className="flex justify-between">
                <span>درگاه پرداخت آنلاین (Online):</span>
                <span>{todayEODData.onlineSales.toLocaleString('fa-IR')} تومان</span>
              </div>
            </div>
            
            <div className="border-t border-dashed border-slate-400 my-3"></div>
            
            <p className="text-[9px] font-black mb-1.5 text-right">آمار فروش غذاها به ترتیب تعداد:</p>
            <table className="w-full text-right text-[9px]">
              <thead>
                <tr className="border-b border-dashed border-slate-300 font-bold">
                  <th className="pb-1 text-right">نام غذا</th>
                  <th className="pb-1 text-center">تعداد</th>
                  <th className="pb-1 text-left">مجموع فروش</th>
                </tr>
              </thead>
              <tbody>
                {todayEODData.popularDishes.map((dish, index) => (
                  <tr key={index} className="border-b border-dotted border-slate-200">
                    <td className="py-1 text-right">{dish.name}</td>
                    <td className="py-1 text-center font-bold">{dish.quantity.toLocaleString('fa-IR')}</td>
                    <td className="py-1 text-left">{dish.revenue.toLocaleString('fa-IR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="border-t border-dashed border-slate-400 my-4"></div>
            
            <div className="text-center space-y-1 text-[8px] text-slate-500">
              <p>سیستم یکپارچه مدیریت فروش اتراق</p>
              <p>امضا صندوقدار: .........................</p>
            </div>
          </div>
        </div>
      )}

      {/* POS Thermal Invoice Print Dialog Modal popup */}
      <ThermalInvoice 
        order={selectedInvoiceOrder}
        settings={settings}
        onClose={() => setSelectedInvoiceOrder(null)}
        onSendSMS={selectedInvoiceOrder ? async () => {
          await sendAdminInvoiceSms(selectedInvoiceOrder.id);
        } : undefined}
      />

      {/* MODAL: EDIT EXISTING ORDER */}
      {editingOrder && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[60] no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header: Fixed */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-sky-500 animate-pulse-slow" />
                <div className="text-right">
                  <h4 className="font-extrabold text-sm text-white">ویرایش جزئیات سفارش {formatNumericIdentifier(editingOrder.orderNumber)}</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">مشتری: {editingOrder.customerName} | تلفن: {editingOrder.customerPhone}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Main Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Right panel: Current items in order */}
                <div className="space-y-3 border-l border-slate-100 pl-4">
                  <h5 className="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                    <ShoppingCart className="w-4 h-4 text-sky-600" />
                    لیست اقلام سفارش
                  </h5>

                  <div className="space-y-2 pr-1">
                    {editingOrderLoading && editingOrderItems.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 flex flex-col items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-bold text-slate-500">در حال دریافت اقلام سفارش از سرور...</span>
                      </div>
                    ) : (
                      <>
                        {editingOrderItems.map((item) => (
                          <div key={item.menuItemId} className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 flex items-center justify-between">
                            <div className="space-y-0.5 max-w-[50%]">
                              <span className="font-bold text-slate-900 truncate block">{item.name}</span>
                              <span className="text-[10px] text-slate-400 block font-mono">{item.price.toLocaleString('fa-IR')} تومان</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <SalesQtyStepper
                                size="edit"
                                unit={item.unit ?? menuItems.find(m => m.id === item.menuItemId)?.unit}
                                quantity={item.quantity}
                                onChange={(qty) => handleUpdateEditingItemQty(item.menuItemId, qty)}
                              />

                              {/* Delete Button */}
                              <button
                                type="button"
                                onClick={() => handleRemoveEditingOrderItem(item.menuItemId)}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer mr-2"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}

                        {editingOrderItems.length === 0 && (
                          <div className="text-center py-8 text-slate-400">
                            اقلامی در فاکتور وجود ندارد. لطفاً از پنل چپ آیتم اضافه کنید.
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Additional parameters: discount, deliveryFee, paymentMethod, status */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">مبلغ تخفیف (تومان):</label>
                        <input
                          type="number"
                          value={editingOrderDiscount}
                          onChange={(e) => setEditingOrderDiscount(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-3 font-mono text-xs text-left outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">هزینه ارسال پیک (تومان):</label>
                        <input
                          type="number"
                          value={editingOrderDeliveryFee}
                          onChange={(e) => setEditingOrderDeliveryFee(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-3 font-mono text-xs text-left outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">روش پرداخت:</label>
                        <select
                          value={editingOrderPaymentMethod}
                          onChange={(e) => setEditingOrderPaymentMethod(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold outline-none focus:border-sky-500"
                        >
                          <option value="pos">کارتخوان</option>
                          <option value="cash">نقدی / حضوری</option>
                          <option value="online">آنلاین</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">وضعیت سفارش:</label>
                        <select
                          value={editingOrderStatus}
                          onChange={(e) => setEditingOrderStatus(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold outline-none focus:border-sky-500"
                        >
                          <option value="pending">در انتظار تایید</option>
                          <option value="confirmed">تایید شده</option>
                          <option value="completed">تحویل شده</option>
                          <option value="cancelled">لغو شده</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">دلیل ویرایش اقلام/مبالغ (الزامی):</label>
                      <textarea
                        value={editingOrderReason}
                        onChange={(e) => setEditingOrderReason(e.target.value)}
                        rows={2}
                        placeholder="مثال: اصلاح تعداد یا حذف قلم اشتباه"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-sky-500 resize-none"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">
                        وضعیت پرداخت: {editingOrder.paymentStatus || 'نامشخص'}
                        {editingOrder.invoiceEditable === false ? ' — این فاکتور قابل ویرایش محتوا نیست.' : ''}
                      </p>
                    </div>

                    {editingOrderError && (
                      <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold rounded-xl px-3 py-2">
                        {editingOrderError}
                      </div>
                    )}

                    {Array.isArray(editingOrder.statusHistory) && editingOrder.statusHistory.some((row) => row.meta && (row.meta as any).edit) && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                        <h6 className="font-extrabold text-[11px] text-slate-800">تاریخچه ویرایش فاکتور</h6>
                        {editingOrder.statusHistory
                          .filter((row) => row.meta && (row.meta as any).edit)
                          .slice()
                          .reverse()
                          .map((row, idx) => (
                            <div key={`${row.created_at}-${idx}`} className="text-[10px] text-slate-600 border-t border-slate-200/80 pt-1.5">
                              <div className="font-bold text-slate-800">{row.reason || 'بدون دلیل'}</div>
                              <div className="font-mono text-slate-400">{row.created_at || ''}</div>
                              {row.meta && (row.meta as any).before_totals && (row.meta as any).after_totals && (
                                <div>
                                  جمع قبل {(row.meta as any).before_totals.total_amount?.toLocaleString?.('fa-IR') ?? (row.meta as any).before_totals.total_amount}
                                  {' → '}
                                  جمع بعد {(row.meta as any).after_totals.total_amount?.toLocaleString?.('fa-IR') ?? (row.meta as any).after_totals.total_amount}
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Left panel: Add new items to order */}
                <div className="space-y-3">
                  <h5 className="font-extrabold text-xs text-slate-800 flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    افزودن آیتم جدید به سفارش
                  </h5>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder="جستجو در بین اقلام منو..."
                      value={editingOrderSearchItem}
                      onChange={(e) => setEditingOrderSearchItem(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-9 pl-3 text-xs outline-none focus:border-emerald-500 font-semibold"
                    />
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                  </div>

                  <div className="space-y-1.5 pr-1">
                    {menuItems
                      .filter(item => item.isAvailable && item.name.toLowerCase().includes(editingOrderSearchItem.toLowerCase()))
                      .map(item => {
                        const selectedQty = editingOrderItems.find(row => row.menuItemId === item.id)?.quantity ?? 0;
                        if (isKgUnit(item.unit)) {
                          return (
                            <div
                              key={item.id}
                              className="w-full text-right bg-white p-2.5 rounded-xl border border-slate-150 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <div className="space-y-0.5">
                                  <span className="font-bold text-slate-800">{item.name}</span>
                                  <span className="text-[10px] text-slate-400 block font-mono font-bold">{item.price.toLocaleString('fa-IR')} تومان</span>
                                </div>
                              </div>
                              <KgCardQty
                                compact
                                size="edit"
                                unit={item.unit}
                                stock={item.dailyStock}
                                selected={selectedQty}
                                onChange={(qty) => setEditingOrderItemQty(item, qty)}
                              />
                            </div>
                          );
                        }
                        return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleAddEditingOrderItem(item)}
                          className="w-full text-right bg-white hover:bg-slate-50 p-2.5 rounded-xl border border-slate-150 flex items-center justify-between text-xs transition-colors cursor-pointer"
                        >
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800">{item.name}</span>
                            <span className="text-[10px] text-slate-400 block font-mono font-bold">{item.price.toLocaleString('fa-IR')} تومان</span>
                          </div>
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-extrabold rounded-lg text-[10px] transition-colors flex items-center gap-0.5">
                            <Plus className="w-3 h-3" />
                            افزودن
                          </span>
                        </button>
                        );
                      })}
                  </div>
                </div>

              </div>

              {/* Calculation summary section */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-600">
                  <span>جمع اقلام سفارش:</span>
                  <span className="font-bold font-mono">{editingOrderSubtotal.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>تخفیف:</span>
                  <span className="font-bold font-mono text-red-600">{editingOrderDiscount.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>هزینه پیک:</span>
                  <span className="font-bold font-mono">{editingOrderDeliveryFee.toLocaleString('fa-IR')} تومان</span>
                </div>
                <div className="flex justify-between items-center text-slate-900 border-t border-slate-200 pt-2 font-extrabold text-[13px]">
                  <span>مبلغ کل فاکتور نهایی:</span>
                  <span className="text-orange-600 font-mono font-black">{editingOrderCalculatedTotal.toLocaleString('fa-IR')} تومان</span>
                </div>
              </div>
            </div>

            {/* Footer: Fixed */}
            <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer hover:bg-slate-50 text-xs transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={editingOrderSaving}
                onClick={async () => {
                  const reason = editingOrderReason.trim();
                  const contentChanged =
                    JSON.stringify(editingOrderItems.map((i) => ({ id: i.menuItemId, q: i.quantity, p: i.price })))
                      !== JSON.stringify((editingOrder.items || []).map((i) => ({ id: i.menuItemId, q: i.quantity, p: i.price })))
                    || editingOrderDiscount !== (editingOrder.discount || 0)
                    || editingOrderDeliveryFee !== (editingOrder.deliveryFee || 0)
                    || editingOrderPaymentMethod !== editingOrder.paymentMethod;
                  const statusChanged = editingOrderStatus !== editingOrder.status
                    && (editingOrderStatus === 'confirmed' || editingOrderStatus === 'completed' || editingOrderStatus === 'cancelled');

                  if (isApiConnected) {
                    const lockedPaid = editingOrder.status === 'completed' && editingOrder.paymentStatus === 'paid';
                    const explicitlyBlocked = editingOrder.invoiceEditable === false;
                    if ((lockedPaid || explicitlyBlocked) && contentChanged) {
                      setEditingOrderError(
                        lockedPaid
                          ? 'فاکتور پرداخت‌شده قابل ویرایش نیست. خرید جدید را به‌صورت سفارش جدا ثبت کنید.'
                          : 'این فاکتور در وضعیت فعلی قابل ویرایش نیست.',
                      );
                      return;
                    }
                    if (contentChanged && reason.length < 3) {
                      setEditingOrderError('برای ذخیره تغییرات مالی، دلیل ویرایش را به فارسی وارد کنید.');
                      return;
                    }
                    if (editingOrderItems.length === 0 && contentChanged) {
                      setEditingOrderError('فاکتور باید حداقل یک قلم کالا داشته باشد.');
                      return;
                    }

                    setEditingOrderSaving(true);
                    setEditingOrderError(null);
                    try {
                      let persisted = editingOrder;
                      if (contentChanged) {
                        persisted = await patchAdminOrder(editingOrder.id, {
                          version: editingOrder.version ?? 1,
                          reason,
                          manual_discount: editingOrderDiscount,
                          delivery_fee: editingOrderDeliveryFee,
                          payment_method: editingOrderPaymentMethod,
                          items: editingOrderItems.map((item) => ({
                            menu_item_id: Number(item.menuItemId),
                            quantity: item.quantity,
                            unit_price: item.price,
                          })),
                        });
                      }

                      if (statusChanged) {
                        // Keep content edits and status transitions as separate API calls.
                        persisted = await transitionAdminOrder(editingOrder.id, editingOrderStatus, reason || undefined);
                      }

                      setOrders((prev) => prev.map((o) => (o.id === editingOrder.id ? persisted : o)));
                      const updatedCustomers = handleRecalculateCustomerStats(
                        orders.map((o) => (o.id === editingOrder.id ? persisted : o)),
                        customers,
                      );
                      setCustomers(updatedCustomers);
                      if (selectedCustomerDetail) {
                        setSelectedCustomerDetail(updatedCustomers.find((c) => c.id === selectedCustomerDetail.id) || null);
                      }
                      setEditingOrder(null);
                      setAdminToast({ message: 'تغییرات فاکتور روی سرور ذخیره شد.', type: 'success' });
                    } catch (err) {
                      setEditingOrderError(catalogErrorMessage(err, 'ذخیره تغییرات سفارش ناموفق بود.'));
                    } finally {
                      setEditingOrderSaving(false);
                    }
                    return;
                  }

                  const updatedOrders = orders.map(o => {
                    if (o.id === editingOrder.id) {
                      return {
                        ...o,
                        items: editingOrderItems,
                        subtotal: editingOrderSubtotal,
                        discount: editingOrderDiscount,
                        tax: editingOrderCalculatedTax,
                        deliveryFee: editingOrderDeliveryFee,
                        totalAmount: editingOrderCalculatedTotal,
                        paymentMethod: editingOrderPaymentMethod,
                        status: editingOrderStatus
                      };
                    }
                    return o;
                  });
                  const updatedCustomers = handleRecalculateCustomerStats(updatedOrders, customers);
                  setCustomers(updatedCustomers);
                  setOrders(updatedOrders);
                  if (selectedCustomerDetail) {
                    setSelectedCustomerDetail(updatedCustomers.find(c => c.id === selectedCustomerDetail.id) || null);
                  }
                  setEditingOrder(null);
                }}
                className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer shadow-lg shadow-sky-600/10 text-xs border-none transition-colors flex items-center gap-1"
              >
                {editingOrderSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>ثبت تغییرات سفارش</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL: CONFIRM CUSTOMER DELETION */}
      {customerToDelete && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-500 animate-pulse-slow" />
                <span className="font-extrabold text-sm text-white">حذف دائمی اطلاعات مشتری</span>
              </div>
              <button
                type="button"
                onClick={() => setCustomerToDelete(null)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 text-xs">
              <p className="text-slate-600 text-[11px] leading-relaxed">
                آیا از حذف مشتری با مشخصات زیر مطمئن هستید؟
              </p>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200/60 space-y-1 font-sans">
                <p className="font-extrabold text-slate-800 text-[11px]">نام: {customerToDelete.name}</p>
                <p className="font-mono text-slate-500 text-[10px]">تلفن: {customerToDelete.phone}</p>
                {customerToDelete.address && <p className="text-slate-500 text-[10px] leading-relaxed">آدرس: {customerToDelete.address}</p>}
              </div>

              <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-[10px] leading-relaxed border border-amber-200">
                <strong className="block mb-1">توجه:</strong>
                سوابق خرید قبلی این مشتری در پایگاه‌داده آرشیو می‌ماند اما پروفایل مشتری از لیست حذف خواهد شد.
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCustomerToDelete(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-50 text-xs transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (isApiConnected) {
                    try {
                      await archiveAdminCustomer(
                        customerToDelete.id,
                        customerToDelete.version ?? 1,
                        'archived_by_admin',
                      );
                      setCustomers(prev => prev.filter(c => c.id !== customerToDelete.id));
                      if (selectedCustomerDetail?.id === customerToDelete.id) {
                        setSelectedCustomerDetail(null);
                      }
                      if (selectedCustomerId === customerToDelete.id) {
                        setSelectedCustomerId('');
                      }
                      setCustomerToDelete(null);
                    } catch (err) {
                      alert(catalogErrorMessage(err, 'آرشیو مشتری در سرور ناموفق بود.'));
                    }
                    return;
                  }
                  setCustomers(prev => prev.filter(c => c.id !== customerToDelete.id));
                  if (selectedCustomerDetail?.id === customerToDelete.id) {
                    setSelectedCustomerDetail(null);
                  }
                  if (selectedCustomerId === customerToDelete.id) {
                    setSelectedCustomerId('');
                  }
                  setCustomerToDelete(null);
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 text-xs border-none transition-colors"
              >
                تأیید و حذف مشتری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT CUSTOMER DETAILS */}
      {editingCustomer && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-sky-500 animate-pulse-slow" />
                <div className="text-right">
                  <h4 className="font-extrabold text-sm text-white">ویرایش مشخصات مشتری</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">در حال ویرایش پرونده: {editingCustomer.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const trimmedCode = sanitizeSubscriptionCodeInput(editCustCode);
                if (!editCustResetToAuto) {
                  if (!trimmedCode) {
                    alert(SUBSCRIPTION_CODE_REQUIRED);
                    return;
                  }
                  if (!isValidSubscriptionCode(trimmedCode)) {
                    alert(SUBSCRIPTION_CODE_INVALID);
                    return;
                  }
                }
                if (isApiConnected) {
                  try {
                    const updated = await updateAdminCustomer(editingCustomer.id, {
                      version: editingCustomer.version ?? 1,
                      name: editCustName,
                      phone: editCustPhone,
                      birth_date: editCustBirthDate ? normalizeBirthDateForApi(editCustBirthDate) : null,
                      gender: editCustGender,
                      customer_code: editCustResetToAuto ? null : trimmedCode,
                      ...(editCustAddress.trim()
                        ? {
                            address: {
                              label: 'منزل',
                              recipient_name: editCustName,
                              recipient_phone: editCustPhone,
                              address_line: editCustAddress.trim(),
                            },
                          }
                        : {}),
                    });
                    setCustomers(prev => prev.map(c => (c.id === editingCustomer.id ? updated : c)));
                    if (selectedCustomerDetail?.id === editingCustomer.id) {
                      setSelectedCustomerDetail(updated);
                    }
                    setEditingCustomer(null);
                  } catch (err) {
                    alert(catalogErrorMessage(err, 'ویرایش مشتری در سرور ناموفق بود.'));
                  }
                  return;
                }

                const usedAutoCodes = new Set(
                  customers
                    .filter((other) => other.id !== editingCustomer.id)
                    .map((other) => parseInt(other.customerCode || other.membershipCode || '0', 10))
                    .filter((n) => n >= 1001),
                );
                let nextAuto = 1001;
                while (usedAutoCodes.has(nextAuto)) nextAuto += 1;
                const assignedCode = editCustResetToAuto ? String(nextAuto) : trimmedCode;
                const assignedManual = editCustResetToAuto
                  ? false
                  : (assignedCode !== (editingCustomer.customerCode || editingCustomer.membershipCode) ? true : Boolean(editingCustomer.customerCodeIsManual));

                const updatedCustomers = customers.map(c => 
                  c.id === editingCustomer.id 
                    ? { ...c, name: editCustName, phone: editCustPhone, address: editCustAddress, addresses: editCustAddresses, birthDate: editCustBirthDate ? formatBirthDateInput(editCustBirthDate.trim()) : undefined, gender: editCustGender, customerCode: assignedCode, membershipCode: assignedCode, customerCodeIsManual: assignedManual }
                    : c
                );
                
                const updatedOrders = orders.map(o => 
                  (o.customerId === editingCustomer.id || o.customerPhone === editingCustomer.phone)
                    ? { ...o, customerName: editCustName, customerPhone: editCustPhone, customerAddress: editCustAddress }
                    : o
                );
                
                const finalCustomers = handleRecalculateCustomerStats(updatedOrders, updatedCustomers);
                setCustomers(finalCustomers);
                setOrders(updatedOrders);
                
                if (selectedCustomerDetail?.id === editingCustomer.id) {
                  setSelectedCustomerDetail(finalCustomers.find(c => c.id === editingCustomer.id) || null);
                }
                
                setEditingCustomer(null);
              }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              {/* Modal Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-slate-50 text-xs">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-600">نام و نام خانوادگی مشتری: </label>
                  <input
                    type="text"
                    required
                    value={editCustName}
                    onChange={(e) => setEditCustName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-sky-500 font-bold"
                    placeholder="مثال: سینا الطافی"
                  />
                </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-600">شماره تلفن همراه تماس: </label>
                <input
                  type="text"
                  required
                  value={editCustPhone}
                  onChange={(e) => setEditCustPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-sky-500 font-mono font-bold text-right"
                  placeholder="مثال: 09117400281"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-600">کد اشتراک (اختیاری)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required={!editCustResetToAuto}
                    inputMode="numeric"
                    value={editCustCode}
                    onChange={(e) => {
                      const next = sanitizeSubscriptionCodeInput(e.target.value);
                      setEditCustCode(next);
                      if (next) setEditCustResetToAuto(false);
                    }}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-sky-500 font-mono font-bold text-right"
                    placeholder="خالی = خودکار"
                  />
                  {editingCustomer.customerCodeIsManual && !editCustResetToAuto && (
                    <span className="inline-flex items-center text-[8px] text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-md font-black shrink-0">
                      اختصاصی
                    </span>
                  )}
                </div>
                {editingCustomer.customerCodeIsManual && !editCustResetToAuto && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditCustResetToAuto(true);
                      setEditCustCode('');
                    }}
                    className="text-[11px] text-sky-700 hover:text-sky-800 hover:underline font-bold border-none cursor-pointer p-0 bg-transparent"
                  >
                    بازگشت به کد خودکار
                  </button>
                )}
                {editCustResetToAuto && (
                  <p className="text-[10px] text-slate-500 font-medium">
                    با ذخیره، اولین کد خودکار آزاد از 1001 به بعد اختصاص داده می‌شود.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-slate-600">جنسیت: </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditCustGender('male')}
                      className={`flex-1 py-2 px-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        editCustGender === 'male'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      👨 آقا
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditCustGender('female')}
                      className={`flex-1 py-2 px-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        editCustGender === 'female'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      👩 خانم
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-right">
                  <label className="block text-[11px] font-bold text-slate-600">تاریخ تولد (شمسی):</label>
                  <PersianBirthDatePicker
                    value={editCustBirthDate}
                    onChange={(val) => setEditCustBirthDate(val)}
                    theme="blue"
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-right">
                <label className="block text-[11px] font-bold text-slate-600">نشانی آدرس اصلی (جهت ارسال پیش‌فرض):</label>
                <textarea
                  rows={2}
                  value={editCustAddress}
                  onChange={(e) => setEditCustAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-base md:text-xs outline-none focus:border-sky-500 font-bold resize-none"
                  placeholder="مثال: خیابان، کوچه، پلاک، واحد"
                />
              </div>

              {/* Multi-address feature for Admin */}
              <div className="pt-3 border-t border-slate-100 space-y-2 text-right">
                <div className="flex justify-between items-center">
                  <label className="block text-[11px] font-extrabold text-slate-700">نشانی‌های فرعی و ثبت آدرس‌های دیگر:</label>
                  <span className="bg-sky-50 text-sky-700 font-bold px-1.5 py-0.5 rounded-lg text-[9px] border border-sky-100 font-mono">
                    {editCustAddresses.length.toLocaleString('fa-IR')} آدرس اضافی
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={adminNewAddressInput}
                    onChange={(e) => setAdminNewAddressInput(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 focus:border-sky-500 rounded-xl py-1.5 px-3 text-base md:text-xs outline-none focus:ring-1 focus:ring-sky-200 font-medium transition-all"
                    placeholder="آدرس جدید (مثال: محل کار، منزل دوم...)"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!adminNewAddressInput.trim()) return;
                      setEditCustAddresses(prev => [...prev, adminNewAddressInput.trim()]);
                      setAdminNewAddressInput('');
                    }}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap active:scale-95 border-none"
                  >
                    + افزودن
                  </button>
                </div>

                {/* Display existing extra addresses */}
                {editCustAddresses.length > 0 ? (
                  <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                    {editCustAddresses.map((addr, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-150 text-[10px] gap-2"
                      >
                        <span className="text-slate-600 font-medium text-right line-clamp-2">
                          📍 {addr}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditCustAddresses(prev => prev.filter((_, i) => i !== idx));
                          }}
                          className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-md transition-all cursor-pointer shrink-0 border-none bg-transparent"
                          title="حذف این آدرس"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[9px] text-slate-400 text-center py-1.5 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                    آدرس اضافی دیگری ثبت نشده است.
                  </p>
                )}
              </div>

              <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-[10px] leading-relaxed border border-amber-150 text-right">
                <strong className="block mb-0.5">تطبیق فاکتورها:</strong>
                با ویرایش نام یا تلفن، فاکتورهای قبلی و جدید متصل به این شماره به طور خودکار همگام خواهند شد.
              </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-xl cursor-pointer text-xs transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl cursor-pointer flex items-center gap-1 shadow-lg shadow-sky-600/10 transition-colors text-xs border-none"
                >
                  <Save className="w-4 h-4" />
                  <span>ثبت تغییرات اطلاعات</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM PRE-LAUNCH SERVER RESET */}
      {showResetConfirm && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full flex flex-col max-h-[90vh] overflow-hidden">
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500 animate-pulse-slow" />
                <span className="font-extrabold text-sm text-white">بازنشانی پیش از افتتاح</span>
              </div>
              <button
                type="button"
                onClick={() => !resetBusy && setShowResetConfirm(false)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 text-xs">
              {resetResult ? (
                <div className="space-y-3">
                  <p className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                    بازنشانی انجام شد. فاکتور بعدی {resetResult.next_invoice_number} و کد اشتراک بعدی {resetResult.next_customer_code} است.
                  </p>
                  <div className="text-[11px] text-slate-600 space-y-1">
                    <p className="font-extrabold text-slate-800">حذف شد:</p>
                    <p>مشتریان {resetResult.deleted.customers ?? 0}، سفارش‌ها {resetResult.deleted.orders ?? 0}، اقلام منو {resetResult.deleted.menu_items ?? 0}، دسته‌ها {resetResult.deleted.menu_categories ?? 0}، کوپن‌ها {resetResult.deleted.coupons ?? 0}، تصاویر {resetResult.deleted.media ?? 0}</p>
                    <p className="font-extrabold text-slate-800 pt-2">باقی ماند:</p>
                    <p>مدیران {resetResult.retained.admin_users ?? 0}، تنظیمات فروشگاه {resetResult.retained.store_settings ?? 0}، لاگ حسابرسی {resetResult.retained.audit_logs ?? 0}، کانال فروش {resetResult.retained.sales_channels ?? 0}</p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    این کار داده‌های عملیاتی را از <strong>سرور</strong> حذف می‌کند (مشتریان، سفارش‌ها، فاکتورها، منو، کوپن‌ها، موجودی روز، پیامک‌های کمپین). حساب مدیر و تنظیمات فروشگاه پاک نمی‌شوند.
                  </p>
                  <div className="bg-red-50 text-red-800 p-3.5 rounded-xl text-[10px] leading-relaxed border border-red-150 font-bold font-sans">
                    هشدار: قابل بازگشت فقط از روی نسخه پشتیبان cPanel است. لاگ‌های ورود و تغییرات مدیریتی باقی می‌مانند؛ پیامک‌ها و سوابق مشتری/سفارش حذف می‌شوند.
                  </div>
                  <label className="flex items-start gap-2 text-[11px] text-slate-700 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resetBackupAck}
                      onChange={(e) => setResetBackupAck(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>پشتیبان پایگاه‌داده گرفته شد</span>
                  </label>
                  <div className="space-y-1.5 text-right">
                    <label className="block text-[10px] font-bold text-slate-700">
                      جهت تایید، لطفاً کلمه <span className="text-red-600 font-extrabold font-mono select-all">RESET</span> یا <span className="text-red-600 font-extrabold select-all">ریست</span> را در کادر زیر تایپ کنید:
                    </label>
                    <input
                      type="text"
                      value={resetConfirmInput}
                      onChange={(e) => setResetConfirmInput(e.target.value)}
                      placeholder="تایپ کلمه تایید..."
                      className="w-full bg-white border border-slate-200 focus:border-red-500 rounded-xl py-2 px-3 text-center text-xs font-bold outline-none transition-all"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                disabled={resetBusy}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer text-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                {resetResult ? 'بستن' : 'انصراف و لغو'}
              </button>
              {!resetResult && (
                <button
                  type="button"
                  disabled={
                    resetBusy
                    || !resetBackupAck
                    || (resetConfirmInput.trim().toUpperCase() !== 'RESET' && resetConfirmInput.trim() !== 'ریست')
                  }
                  onClick={() => void handlePrelaunchReset()}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 text-xs border-none transition-colors flex items-center gap-2"
                >
                  {resetBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  بله، داده سرور پاک شود
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD/EDIT MENU ITEM */}
      {(isAddingMenuItem || isEditingMenuItem) && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full flex flex-col max-h-[90vh] overflow-hidden">
            
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-orange-500 animate-pulse-slow" />
                <div className="text-right">
                  <h4 className="font-extrabold text-sm text-white">
                    {isEditingMenuItem ? 'ویرایش آیتم غذایی منو' : 'افزودن آیتم جدید به منو'}
                  </h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">مشخصات، دسته‌بندی، موجودی و قیمت آیتم را تعیین کنید</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddingMenuItem(false);
                  setIsEditingMenuItem(null);
                  setMenuFormName('');
                  setMenuFormUnit('portion');
                  setMenuFormPrice(0);
                  setMenuFormDesc('');
                  setMenuFormAvailable(true);
                  setMenuFormStock('');
                  clearMenuImageFields();
                  setMenuFormCategory(defaultMenuCategoryId);
                }}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSaveMenuItem} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">عنوان آیتم غذایی: </label>
                    <input
                      type="text"
                      required
                      value={menuFormName}
                      onChange={(e) => setMenuFormName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-bold text-slate-800"
                      placeholder="مثال: بریونی طعم لیمویی (۸ تایی)"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1.5">واحد فروش / اندازه‌گیری:</label>
                      <select
                        value={menuFormUnit}
                        onChange={(e) => setMenuFormUnit(e.target.value as SalesUnit)}
                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 cursor-pointer text-slate-800"
                      >
                        {SALES_UNIT_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                        {getSalesUnitConfig(menuFormUnit).priceLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={menuFormPrice ? convertPersianDigitsToEnglish(menuFormPrice) : ''}
                        onChange={(e) => {
                          const val = parsePersianNumber(e.target.value);
                          setMenuFormPrice(val);
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono text-slate-800"
                        placeholder={
                          menuFormUnit === 'kg'
                            ? 'مثال: 320000'
                            : 'مثال: 195000'
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-bold text-slate-600">دسته‌بندی محصول: </label>
                      <button
                        type="button"
                        onClick={() => setIsCategoryModalOpen(true)}
                        className="text-[10px] text-orange-600 hover:text-orange-700 font-bold flex items-center gap-1 border-none bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>مدیریت دسته‌ها</span>
                      </button>
                    </div>

                    <select
                      value={menuFormCategory}
                      onChange={(e) => setMenuFormCategory(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 cursor-pointer text-slate-800"
                    >
                      {categoriesList.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">توضیحات و ترکیبات غذا:</label>
                    <textarea
                      rows={2}
                      value={menuFormDesc}
                      onChange={(e) => setMenuFormDesc(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-slate-700"
                      placeholder="مثال: کتف و بال سوخاری تند به همراه سیب زمینی سرخ کرده دورچین و سس فلفل تند"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1.5">تصویر غذا:</label>
                    <div className="flex bg-slate-100 p-0.5 rounded-xl mb-3 w-fit">
                      <button
                        type="button"
                        onClick={() => setImageSourceTab('upload')}
                        className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          imageSourceTab === 'upload'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        آپلود از دستگاه
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageSourceTab('url')}
                        className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          imageSourceTab === 'url'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        لینک اینترنتی
                      </button>
                    </div>

                    <div className="flex gap-3 items-center">
                      {imageSourceTab === 'upload' ? (
                        <div className="flex-1 bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs relative flex items-center justify-between min-h-[40px]">
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                            capture="environment"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              const allowedType = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp'
                                || /\.(jpe?g|png|webp)$/i.test(file.name);
                              if (!allowedType) {
                                setAdminToast({ message: 'فقط تصویر JPG، PNG یا WebP مجاز است.', type: 'error' });
                                return;
                              }
                              if (file.size > 2 * 1024 * 1024) {
                                setAdminToast({ message: 'حجم تصویر باید حداکثر ۲ مگابایت باشد.', type: 'error' });
                                return;
                              }
                              if (menuFormImageUrl.startsWith('blob:')) {
                                URL.revokeObjectURL(menuFormImageUrl);
                              }
                              setMenuFormImageFile(file);
                              setMenuFormMediaId(null);
                              setMenuFormImageUrl(URL.createObjectURL(file));
                            }}
                            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                          />
                          <span className="text-slate-500 truncate">
                            {menuFormImageFile
                              ? menuFormImageFile.name
                              : 'انتخاب تصویر یا گرفتن عکس با دوربین...'}
                          </span>
                          <span className="bg-slate-100 px-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-600">انتخاب فایل</span>
                        </div>
                      ) : (
                        <input
                          type="url"
                          value={menuFormImageUrl.startsWith('data:') || menuFormImageUrl.startsWith('blob:') ? '' : menuFormImageUrl}
                          onChange={(e) => {
                            if (menuFormImageUrl.startsWith('blob:')) {
                              URL.revokeObjectURL(menuFormImageUrl);
                            }
                            setMenuFormImageFile(null);
                            setMenuFormMediaId(null);
                            setMenuFormImageUrl(e.target.value);
                          }}
                          className="flex-1 bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 font-mono text-slate-700"
                          placeholder="https://example.com/food-image.jpg"
                        />
                      )}

                      {menuFormImageUrl && (
                        <div className="w-12 h-12 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-white relative group">
                          <img
                            src={menuFormImageUrl}
                            alt="پیش‌نمایش"
                            className="w-full h-full object-cover"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=Error';
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => clearMenuImageFields()}
                            className="absolute inset-0 bg-black/60 text-white text-[9px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                          >
                            حذف
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-[9px] text-slate-400 mt-1">
                      {imageSourceTab === 'upload' 
                        ? 'JPG، PNG یا WebP تا ۲ مگابایت. تصویر روی سرور ذخیره می‌شود و بعد از تازه‌سازی صفحه باقی می‌ماند.' 
                        : 'لینک باید قابل دریافت باشد؛ در غیر این صورت فایل را از دستگاه آپلود کنید. تصویر نهایی به صورت فایل روی سرور ذخیره می‌شود.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-slate-150">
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

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                        {getSalesUnitConfig(menuFormUnit).stockLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={menuFormStock}
                        onChange={(e) => {
                          const val = convertPersianDigitsToEnglish(e.target.value);
                          setMenuFormStock(val);
                          if (val.trim() !== '') {
                            const num = parsePersianNumber(val);
                            if (num > 0) {
                              setMenuFormAvailable(true);
                            } else if (num === 0) {
                              setMenuFormAvailable(false);
                            }
                          }
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 font-mono text-slate-800"
                        placeholder={getSalesUnitConfig(menuFormUnit).stockPlaceholder}
                      />
                      <div className="flex items-center justify-between text-[9px] text-slate-400 mt-1">
                        <span>پس از ثبت سفارشات کم می‌شود.</span>
                        {menuFormUnit === 'kg' && (
                          <span className="text-orange-600 font-medium">گام پیشنهادی: ۰.۲۵ یا ۰.۵ کیلوگرم</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-2 border-t border-slate-100 p-4 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingMenuItem(false);
                    setIsEditingMenuItem(null);
                    setMenuFormName('');
                    setMenuFormUnit('portion');
                    setMenuFormPrice(0);
                    setMenuFormDesc('');
                    setMenuFormAvailable(true);
                    setMenuFormStock('');
                    clearMenuImageFields();
                  }}
                  className="px-4 py-2.5 border border-slate-200 text-xs font-bold rounded-xl text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-orange-600/10 border-none animate-pulse-slow"
                >
                  {isEditingMenuItem ? 'ثبت و بروزرسانی تغییرات' : 'ذخیره و افزودن به منو'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL: CONFIRM MENU ITEM DELETION */}
      {menuItemToDelete && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-950 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-500 animate-pulse-slow" />
                <span className="font-extrabold text-sm text-white">حذف غذا از منو</span>
              </div>
              <button
                type="button"
                onClick={() => setMenuItemToDelete(null)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 text-xs">
              <p className="text-slate-600 text-[11px] leading-relaxed">
                آیا از حذف کامل غذای <strong className="text-slate-900">{menuItemToDelete.name}</strong> از منوی رستوران مطمئن هستید؟ این عمل غیرقابل بازگشت است.
              </p>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMenuItemToDelete(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-50 text-xs transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (isApiConnected) {
                    try {
                      await archiveMenuItem(menuItemToDelete.id, 'Archived from admin UI');
                      setMenuItems((prev) => prev.filter((m) => m.id !== menuItemToDelete.id));
                      setAdminToast({
                        message: `غذای "${menuItemToDelete.name}" در سرور بایگانی شد.`,
                        type: 'success',
                      });
                      setMenuItemToDelete(null);
                      await onCatalogRefresh?.();
                    } catch (err) {
                      setAdminToast({
                        message: catalogErrorMessage(err, 'حذف غذا از سرور ناموفق بود.'),
                        type: 'error',
                      });
                    }
                    return;
                  }

                  setMenuItems(prev => prev.filter(m => m.id !== menuItemToDelete.id));
                  setAdminToast({
                    message: `غذای "${menuItemToDelete.name}" با موفقیت از منوی رستوران حذف شد.`,
                    type: 'success'
                  });
                  setMenuItemToDelete(null);
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 text-xs border-none transition-colors"
              >
                بله، حذف شود
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CATEGORY MANAGER */}
      {isCategoryModalOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 no-print overflow-x-hidden" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] overflow-hidden border border-slate-200 overflow-x-hidden">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
                  <Menu className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-white">مدیریت دسته‌بندی‌های منو</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">افزودن، تغییر نام و حذف دسته‌بندی‌ها</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategoryId(null);
                  setNewCategoryNameInput('');
                  setNewCategoryColorInput('#FF6B6B');
                  setEditingCategoryColorInput('');
                }}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notice Banner */}
            {categoryNotice && (
              <div className="bg-orange-50 border-b border-orange-200 text-orange-800 text-xs font-bold px-4 py-2.5 flex items-center gap-2">
                <Check className="w-4 h-4 text-orange-600 shrink-0" />
                <span>{categoryNotice}</span>
              </div>
            )}

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto overflow-x-hidden space-y-4 sm:space-y-5 bg-slate-50 flex-1">
              
              {/* Section 1: Add New Category */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs space-y-3 w-full">
                <div className="flex items-center justify-between gap-1">
                  <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
                    <Plus className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    <span>افزودن دسته‌بندی جدید</span>
                  </label>
                  <span className="text-[10px] text-slate-400 hidden sm:inline whitespace-nowrap">تنظیم رنگ زمینه اختصاصی در صندوق POS</span>
                </div>

                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddCategory();
                  }}
                  className="space-y-3 w-full"
                >
                  <div className="flex flex-col sm:flex-row gap-2 w-full">
                    <input
                      type="text"
                      value={newCategoryNameInput}
                      onChange={(e) => setNewCategoryNameInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCategory();
                        }
                      }}
                      placeholder="نام دسته (مثلاً: پیتزا، دسر، سوخاری...)"
                      className="w-full sm:flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-orange-500 focus:bg-white transition-all"
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="w-full sm:w-auto h-10 px-4 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs active:scale-[0.98] cursor-pointer shrink-0 flex items-center justify-center gap-1.5 border-none whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>افزودن دسته‌بندی</span>
                    </button>
                  </div>

                  {/* Quick Color Swatches Palette */}
                  <div className="space-y-2 pt-1 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        رنگ تم در POS:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 font-mono dir-ltr">{newCategoryColorInput}</span>
                        <label className="relative cursor-pointer flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-lg border border-slate-200 transition-colors">
                          <span className="text-[10px] font-bold text-slate-700">رنگ دلخواه</span>
                          <input
                            type="color"
                            value={newCategoryColorInput}
                            onChange={(e) => setNewCategoryColorInput(e.target.value)}
                            className="w-4 h-4 rounded-full border-none cursor-pointer opacity-0 absolute inset-0"
                            title="انتخاب رنگ سفارشی"
                          />
                          <span 
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0" 
                            style={{ backgroundColor: newCategoryColorInput }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                      {CATEGORY_COLOR_SWATCHES.map((swatch) => {
                        const isChosen = newCategoryColorInput.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            onClick={() => setNewCategoryColorInput(swatch.hex)}
                            title={`${swatch.name} (${swatch.hex})`}
                            className={`group h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer relative border ${
                              isChosen
                                ? 'scale-105 ring-2 ring-orange-500 ring-offset-1 border-white shadow-xs'
                                : 'hover:scale-102 border-black/10'
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          >
                            {isChosen && (
                              <Check className="w-4 h-4 text-white drop-shadow-md stroke-[3]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live POS Food Card Preview */}
                  {(() => {
                    const previewStyles = getCategoryColorStyles(newCategoryColorInput);
                    const categoryDisplayName = newCategoryNameInput.trim() || 'دسته‌بندی جدید';
                    return (
                      <div className="mt-3 p-3 bg-slate-100/70 rounded-xl border border-slate-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-extrabold text-slate-500">پیش‌نمایش زنده کارت غذا در صندوق (POS):</span>
                          <span className="text-[9px] text-slate-400">نحوه نمایش به صندوق‌دار</span>
                        </div>
                        <div 
                          className="p-3 rounded-xl border text-right transition-all flex flex-col justify-between min-h-[96px] max-w-sm mx-auto shadow-xs"
                          style={{
                            backgroundColor: previewStyles.bgTint,
                            borderColor: previewStyles.border,
                            borderRightWidth: '6px',
                            borderRightColor: previewStyles.accentBorder,
                          }}
                        >
                          <div className="flex justify-between items-start gap-1">
                            <span className="font-extrabold text-xs text-slate-900">غذای نمونه (بریان / سوخاری)</span>
                            <span 
                              className="text-[9px] px-2 py-0.5 rounded-md font-extrabold text-white border"
                              style={{
                                backgroundColor: previewStyles.badgeBg,
                                color: previewStyles.badgeText,
                                borderColor: previewStyles.badgeBg
                              }}
                            >
                              {categoryDisplayName}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-600 mt-1">توضیحات پیش‌فرض آیتم منو برای این دسته‌بندی</p>
                          <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-900/5">
                            <span className="font-black text-xs text-slate-900 bg-white/80 px-2 py-0.5 rounded-lg border border-slate-200">
                              ۱۹۵,۰۰۰ تومان
                            </span>
                            <span 
                              className="text-[9px] font-extrabold px-2 py-0.5 rounded-md border shadow-2xs"
                              style={{
                                backgroundColor: '#ffffff',
                                color: previewStyles.hex,
                                borderColor: previewStyles.border
                              }}
                            >
                              + افزودن
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </form>
              </div>

              {/* Section 2: Active Categories List */}
              <div>
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-extrabold text-slate-700">دسته‌بندی‌های فعال ({categoriesList.length})</span>
                  <span className="text-[10px] text-slate-400 font-bold">برای ویرایش نام یا رنگ کلیک کنید</span>
                </div>

                <div className="space-y-2">
                  {categoriesList.map((cat) => {
                    const count = menuItems.filter(m => m.category === cat.id || m.category === cat.name).length;
                    const isEditing = editingCategoryId === cat.id;
                    const catStyles = getCategoryColorStyles(cat.backgroundColor);

                    return (
                      <div 
                        key={cat.id} 
                        className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition-all"
                      >
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                              <input
                                type="text"
                                value={editingCategoryNameInput}
                                onChange={(e) => setEditingCategoryNameInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleRenameCategory(cat.id);
                                  }
                                }}
                                className="w-full sm:flex-1 bg-orange-50/60 border border-orange-400 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 outline-none"
                                autoFocus
                              />
                              <div className="flex items-center gap-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleRenameCategory(cat.id)}
                                  className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border-none flex items-center justify-center gap-1 shadow-xs"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>ذخیره</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCategoryId(null);
                                    setEditingCategoryNameInput('');
                                    setEditingCategoryColorInput('#ea580c');
                                  }}
                                  className="flex-1 sm:flex-initial bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border-none flex items-center justify-center gap-1"
                                >
                                  <X className="w-4 h-4" />
                                  <span>انصراف</span>
                                </button>
                              </div>
                            </div>

                            {/* Editing Color Palette */}
                            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-extrabold text-slate-700">تغییر رنگ این دسته‌بندی:</span>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono text-slate-400 dir-ltr">{editingCategoryColorInput}</span>
                                  <label className="relative cursor-pointer flex items-center gap-1 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                                    <span className="text-[10px] font-bold text-slate-600">انتخاب سفارشی</span>
                                    <input
                                      type="color"
                                      value={editingCategoryColorInput}
                                      onChange={(e) => setEditingCategoryColorInput(e.target.value)}
                                      className="w-4 h-4 rounded-full border-none cursor-pointer opacity-0 absolute inset-0"
                                      title="انتخاب رنگ"
                                    />
                                    <span 
                                      className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" 
                                      style={{ backgroundColor: editingCategoryColorInput }}
                                    />
                                  </label>
                                </div>
                              </div>
                              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                                {CATEGORY_COLOR_SWATCHES.map((swatch) => {
                                  const isSelected = editingCategoryColorInput.toLowerCase() === swatch.hex.toLowerCase();
                                  return (
                                    <button
                                      key={swatch.id}
                                      type="button"
                                      onClick={() => setEditingCategoryColorInput(swatch.hex)}
                                      title={swatch.name}
                                      className={`h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer border ${
                                        isSelected
                                          ? 'ring-2 ring-orange-500 ring-offset-1 scale-105 border-white shadow-xs'
                                          : 'hover:scale-102 border-black/10'
                                      }`}
                                      style={{ backgroundColor: swatch.hex }}
                                    >
                                      {isSelected && <Check className="w-3.5 h-3.5 text-white drop-shadow-md stroke-[3]" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span 
                                className="w-4 h-4 rounded-md shrink-0 border border-slate-300 shadow-2xs" 
                                style={{ backgroundColor: catStyles.hex }}
                              ></span>
                              <span className="text-xs font-bold text-slate-800 truncate">{cat.name}</span>
                              <span className="bg-slate-100 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                                {count.toLocaleString('fa-IR')} غذا
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategoryId(cat.id);
                                  setEditingCategoryNameInput(cat.name);
                                  setEditingCategoryColorInput(cat.backgroundColor || '#ea580c');
                                }}
                                title="تغییر نام و رنگ دسته‌بندی"
                                className="h-7 px-2 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer border-none flex items-center gap-1 text-[10px] font-bold whitespace-nowrap"
                              >
                                <Edit className="w-3.5 h-3.5 shrink-0" />
                                <span>ویرایش</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                title="حذف دسته‌بندی"
                                className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer border-none flex items-center justify-center shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-slate-100 p-3 flex justify-end border-t border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategoryId(null);
                  setNewCategoryNameInput('');
                  setNewCategoryColorInput('#FF6B6B');
                  setEditingCategoryColorInput('');
                }}
                className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs px-5 py-2 rounded-xl transition-all cursor-pointer border-none"
              >
                بستن
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL: PACKAGING SETTINGS */}
      {showPackagingSettings && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 no-print animate-fade-in" 
          style={{ direction: 'rtl' }}
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-white">تنظیمات هزینه بسته‌بندی و ارسال</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">مدیریت نرخ‌های پیش‌فرض بسته‌بندی و کرایه پیک</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPackagingSettings(false)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 bg-slate-50 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  { type: 'none', label: 'بدون بسته‌بندی', icon: X, desc: 'بدون هزینه' },
                  { type: 'simple', label: 'بسته‌بندی ساده', icon: Package, desc: 'ظروف استاندارد' },
                  { type: 'special', label: 'بسته‌بندی ویژه', icon: Sparkles, desc: 'ظروف ماکروویوی لوکس' },
                ] as const).map(({ type, label, icon: ItemIcon, desc }) => (
                  <div key={type} className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <ItemIcon className="w-3.5 h-3.5 text-orange-600" />
                        <label className="text-xs font-extrabold text-slate-800">
                          {label}
                        </label>
                      </div>
                      <span className="text-[10px] text-slate-400 font-normal">{desc}</span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        value={packagingPrices[type]}
                        onChange={(e) => {
                          const price = Math.max(0, Number(e.target.value) || 0);
                          setPackagingPrices(prev => ({ ...prev, [type]: price }));
                        }}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-lg py-1.5 pr-2.5 pl-11 text-xs font-bold text-slate-800 outline-none transition-all font-mono"
                        placeholder="۰"
                      />
                      <span className="absolute left-2.5 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">
                        تومان
                      </span>
                    </div>
                  </div>
                ))}

                {/* Fixed Delivery Fee */}
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-blue-600" />
                      <label className="text-xs font-extrabold text-slate-800">
                        کرایه پیش‌فرض پیک:
                      </label>
                    </div>
                    <span className="text-[10px] text-slate-400 font-normal">پایه ارسال</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      value={posDeliveryFeeFixed}
                      onChange={(e) => {
                        const fee = Math.max(0, Number(e.target.value) || 0);
                        setPosDeliveryFeeFixed(fee);
                        setSettingsDelivery(fee);
                      }}
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-lg py-1.5 pr-2.5 pl-11 text-xs font-bold text-slate-800 outline-none transition-all font-mono"
                      placeholder="۰"
                    />
                    <span className="absolute left-2.5 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">
                      تومان
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-white p-3 flex justify-end border-t border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => setShowPackagingSettings(false)}
                className="bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer border-none shadow-md shadow-orange-600/15 active:scale-[0.98]"
              >
                تایید و بستن
              </button>
            </div>

          </div>
        </div>
      )}

      {/* FLOATING SYSTEM TOAST */}
      {adminToast && (
        <div
          role="alert"
          aria-live={adminToast.type === 'error' ? 'assertive' : 'polite'}
          data-otragh-toast={adminToast.type}
          className={`fixed bottom-6 left-6 max-w-sm w-full p-4 rounded-2xl shadow-2xl z-50 flex items-center gap-3 animate-slide-up no-print border ${
            adminToast.type === 'success' 
              ? 'bg-emerald-950 border-emerald-800 text-white' 
              : 'bg-red-950 border-red-800 text-white'
          }`} 
          style={{ direction: 'rtl' }}
        >
          {adminToast.type === 'success' ? (
            <div className="p-1.5 bg-emerald-900/50 rounded-lg text-emerald-400">
              <Check className="w-4 h-4 shrink-0" />
            </div>
          ) : (
            <div className="p-1.5 bg-red-900/50 rounded-lg text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
            </div>
          )}
          <span className="text-xs font-bold leading-relaxed">{adminToast.message}</span>
        </div>
      )}

    </div>
  );
};
