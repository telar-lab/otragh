/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { MenuItem, Customer, Order, SMSCampaign, SmsDelivery, StoreSettings, OrderItem, Category, CATEGORY_COLOR_SWATCHES, SalesUnit, SALES_UNIT_OPTIONS, getSalesUnitConfig, salesQtyStep, initialSalesQty, roundSalesQty, formatSalesQty, isKgUnit, type SnappFoodDiscount } from '../types';
import { 
  Users, ShoppingBag, TrendingUp, Send, Settings, ArrowRight, ArrowLeft, Plus, Search, 
  Trash2, CreditCard, ChevronRight, Check, AlertCircle, ShoppingCart, 
  Printer, Phone, MapPin, User, FileText, Smartphone, Calendar, Award,
  Edit, Edit2, Minus, X, Save, ArrowUpDown, Menu, Clock, ScrollText, Palette,
  Store, Package, Sparkles, DollarSign, Receipt, Utensils, RotateCw, Loader2, Link2
} from 'lucide-react';
import { ThermalInvoice } from './ThermalInvoice';
import { SalesQtyStepper } from './SalesQtyStepper';
import { MotorcycleIcon } from './MotorcycleIcon';
import { AdminTableScroller } from './AdminTableScroller';
import { paginateReportItems } from '../utils/paginateReportItems';
import { KgCardQty } from './KgCardQty';
import { AdminDebugLogs } from './AdminDebugLogs';
import { AdminDiscountCodes } from './AdminDiscountCodes';
import { AdminClubPanel } from './AdminClubPanel';
import { getPersianDate, getPersianDateTime } from '../data/initialData';
import { OrderStatusBadge } from './OrderStatusBadge';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { PersianBirthDatePicker } from './PersianBirthDatePicker';
import { ADMIN_BROWSER_TAB_STRIP_CLASSES, formatBirthDateInput, formatNumericIdentifier, formatPersianOrderDateTime, formatIranDateTimeParts, logFormError, normalizeBirthDateForApi, normalizePersianString, normalizePhoneForSearch, customerMatchesSearchQuery, filterCustomersForCrm, mergeCustomerSearchResults, orderBelongsToCustomer, mergeCustomerOrdersAndHydrateCache, normalizeDateDigits, calculateOrderTotals, getCategoryColorStyles, resolveOrderDiscountAmount, resolvePosCouponDiscount, filterOrdersByDashboardRange, getDashboardOrdersForDisplay, aggregateSoldMenuItems,   computePaymentGatewayShares, type DashboardDateFilter, type DiscountMode } from '../utils';
import {
  canOpenMoreTabs,
  closeTab,
  isAdminTabSection,
  openSectionTab,
  reorderTabs,
  sectionOfTab,
  tabLabel,
  type AdminWorkspaceTab,
} from '../api/adminWorkspaceTabs';
import { readAdminWorkspace, saveAdminWorkspace } from '../api/adminWorkspaceStorage';
import {
  createDefaultAdminSectionViewState,
  deleteAdminSectionViewState,
  getAdminSectionViewState,
  setAdminSectionViewState,
  type AdminSectionViewSnapshot,
  type AdminSectionViewStateMap,
} from '../api/adminSectionViewState';
import {
  createEmptyPosInstance,
  deletePosInstance,
  getPosInstance,
  hasUnsavedPosInstance,
  posDraftInstanceId,
  setPosInstance,
  type PosInstanceState,
  type PosInstanceStateMap,
} from '../api/adminPosInstances';
import { normalizePaymentStatus } from '../utils/paymentStatus';
import {
  applyLocalOrderToCustomerFinancials,
  getCustomerPaidAmount,
} from '../utils/customerFinancials';
import {
  currencyLabel,
  shortCurrencyLabel,
  formatMoney,
  formatMoneyValue,
  formatInputMoneyValue,
  resolveDisplayMoneyUnit,
  validateMoneyInput,
  parseSmartDiscountInput,
  type MoneyUnit,
} from '../utils/currency';
import { ApiError } from '../api/client';
import { createOrderHistoryScanController } from '../api/orderRefreshPolicy';
import { fetchMe } from '../api/session';
import { checkAdminSession } from '../api/sessionBootstrap';
import { classifyAdminApiFailure } from '../adminAuthErrors';
import { getInvoiceEditChangeSet, getInvoiceEditErrorMessage, validateInvoiceEditReason } from '../utils/adminOrderEdit';
import {
  archiveCategory,
  archiveMenuItem,
  createCategory,
  createMenuItem,
  updateAdminSettings,
  fetchAdminMenuItemDetails,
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
  type CustomerSegment,
} from '../api/adminCustomers';
import { buildAdminReorderContext, reconcileReorderOptionSelection } from '../api/adminReorderDraft';
import { mapApiMenuItem } from '../api/mappers';
import { CustomerReceiptsPanel } from './CustomerReceiptsPanel';
import { CustomerStatementPanel } from './CustomerStatementPanel';
import { OrderRefundPanel } from './OrderRefundPanel';
import {
  createAdminOrder,
  fetchAdminOrder,
  fetchAdminOrders,
  fetchAllAdminOrders,
  patchAdminOrder,
  sendAdminInvoiceSms,
  sendAdminSnappFoodDiscountSms,
  transitionAdminOrder,
  voidAdminOrder,
  type PageMeta,
} from '../api/adminOrders';
import {
  cancelSmsCampaign,
  createSmsCampaign,
  fetchAdminDashboard,
  fetchSmsCampaigns,
  fetchSmsMessages,
  type AdminDashboardData,
} from '../api/adminOps';
import { fetchCustomerActiveSnappFoodDiscount } from '../api/snappfoodDiscounts';
import { validateAdminCoupon } from '../api/discountCodes';
import {
  isValidSale,
  normalizeSolarDate,
  solarDateToGregorianISO,
  extractOrderSolarDate,
  computeDailyReportData,
  getTehranTodayDate,
} from '../utils';
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useAppRoute, navigate } from '../router';
import { useAsyncAction, useRowAsyncAction, createIdempotencyKey } from './AsyncAction';
import { clearAdminPosDraft, clearAllAdminPosDrafts, readAdminPosDraft, saveAdminPosDraft } from '../utils/posDraftStorage';
import {
  SNAPFOOD_CUSTOMER_FIELDS_ENABLED,
  CARD_TO_CARD_ENABLED,
  SNAPFOOD_POS_ENABLED,
  PAYMENT_LINKS_ENABLED,
  ONLINE_PAYMENT_ENABLED,
  ORDERS_POLLING_ENABLED,
  DEMO_MODE_ENABLED,
  ORDERS_POLL_INTERVAL_MS,
  ORDERS_POLL_MAX_BACKOFF_MS,
  ORDERS_POLL_PAGE_SIZE,
} from '../config/features';

import logoImage from '../assets/images/otragh.jpg';

const PAYMENT_UI_ENABLED = PAYMENT_LINKS_ENABLED || ONLINE_PAYMENT_ENABLED;

const LazyAdminPaymentLinkModal = PAYMENT_LINKS_ENABLED
  ? React.lazy(async () => {
      const mod = await import('./AdminPaymentLinkModal');
      return { default: mod.AdminPaymentLinkModal };
    })
  : null;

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
  adminUserId: string;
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
  /** True only after the complete Admin catalog has finished loading for this session. */
  catalogReady?: boolean;
  /** Alias-compatible online flag; treat as connected when true or catalogFromApi. */
  apiOnline?: boolean;
  onLogout?: () => void | Promise<void>;
  onCatalogRefresh?: () => Promise<void>;
}

type AdminTab = 'reports' | 'pos' | 'customers' | 'history' | 'menu' | 'sms' | 'club' | 'coupons' | 'logs' | 'settings';

// The SMS panel is rendered inside the coupons tab; `/admin/sms` is an alias
// for `/admin/coupons`. Without this mapping, opening the SMS menu created an
// `sms` tab that the route effect immediately replaced with a `coupons` tab.
const normalizeAdminSection = (section: AdminTab): AdminTab => (section === 'sms' ? 'coupons' : section);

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
  const todayParts = getTehranTodayDate().split('/').map(p => p.trim());
  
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
  adminUserId,
  menuItems, setMenuItems,
  categories: categoriesProp, setCategories,
  customers, setCustomers,
  orders, setOrders,
  settings, setSettings,
  onExit,
  catalogFromApi = false,
  catalogReady = false,
  apiOnline = false,
  onLogout,
  onCatalogRefresh,
}) => {
  const [route] = useAppRoute();
  const isApiConnected = apiOnline || catalogFromApi;
  const onLogoutRef = useRef(onLogout);
  useEffect(() => {
    onLogoutRef.current = onLogout;
  }, [onLogout]);
  const [initialPosDraft] = useState(() => readAdminPosDraft(adminUserId));
  const [posDraftRestorePending, setPosDraftRestorePending] = useState(
    () => Boolean(initialPosDraft?.items.length),
  );
  const displayUnit = resolveDisplayMoneyUnit(settings);
  const initialAdminSection: AdminTab = route.adminTab || 'reports';
  const [initialWorkspaceSnapshot] = useState(() => readAdminWorkspace(adminUserId, initialAdminSection));
  const initialWorkspaceSection = sectionOfTab(initialWorkspaceSnapshot.tabs, initialWorkspaceSnapshot.activeTabId) ?? initialAdminSection;
  const [activeTab, setActiveTab] = useState<AdminTab>(initialWorkspaceSection);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [dashboardApi, setDashboardApi] = useState<AdminDashboardData | null>(null);
  const [dashboardApiFailed, setDashboardApiFailed] = useState(false);

  // Browser-style Multi-Tab Workspace state. A tab is a unique instance, not a
  // section, so several POS workspaces can stay open side by side (#269).
  const [workspaceTabs, setWorkspaceTabs] = useState<AdminWorkspaceTab[]>(() => initialWorkspaceSnapshot.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(() => initialWorkspaceSnapshot.activeTabId);
  const [isNewTabScreen, setIsNewTabScreen] = useState<boolean>(() => initialWorkspaceSnapshot.isNewTabScreen);
  const [showNewTabPicker, setShowNewTabPicker] = useState<boolean>(false);
  useEffect(() => {
    saveAdminWorkspace(adminUserId, { tabs: workspaceTabs, activeTabId: workspaceTabs.length === 0 && isNewTabScreen ? '' : activeTabId, isNewTabScreen });
  }, [adminUserId, workspaceTabs, activeTabId, isNewTabScreen]);

  const [draggedTab, setDraggedTab] = useState<string | null>(null);
  const [dragOverTab, setDragOverTab] = useState<string | null>(null);
  const newTabPickerRef = useRef<HTMLDivElement | null>(null);

  // The POS editor is a single live form. These refs connect tab switching to
  // the per-instance snapshots kept next to the POS state below.
  const capturePosStateRef = useRef<() => void>(() => {});
  const restorePosStateRef = useRef<(tabId: string) => void>(() => {});
  const clearPosInstanceStateRef = useRef<(tabId: string) => void>(() => {});
  // Per-tab view state for non-POS sections (#269): two Customers tabs or two
  // History tabs keep independent filters, search, sort and page.
  const sectionViewInstancesRef = useRef<AdminSectionViewStateMap>({});
  const captureSectionViewStateRef = useRef<() => void>(() => {});
  const restoreSectionViewStateRef = useRef<(tabId: string, section: AdminTab) => void>(() => {});

  const ADMIN_SECTION_TITLES: Record<AdminTab, string> = {
    reports: 'داشبورد و گزارشات',
    pos: 'ثبت سفارش جدید (POS)',
    customers: 'مدیریت مشتریان',
    history: 'سوابق و فیلتر فروش',
    menu: 'مدیریت منوی غذاها',
    sms: 'پنل پیامک تبلیغاتی',
    club: 'باشگاه مشتریان',
    coupons: 'بازاریابی و کمپین‌ها',
    logs: 'لاگ‌های دیباگ',
    settings: 'تنظیمات فروشگاه',
  };

  const getAdminTabIcon = (tab: AdminTab, className = 'w-4 h-4') => {
    switch (tab) {
      case 'reports': return <TrendingUp className={className} />;
      case 'pos': return <ShoppingCart className={className} />;
      case 'customers': return <Users className={className} />;
      case 'history': return <Calendar className={className} />;
      case 'menu': return <ShoppingBag className={className} />;
      case 'sms': return <Smartphone className={className} />;
      case 'club': return <Award className={className} />;
      case 'coupons': return <Sparkles className={className} />;
      case 'logs': return <ScrollText className={className} />;
      case 'settings': return <Settings className={className} />;
    }
  };

  useEffect(() => {
    if (!showNewTabPicker) return;
    const handleOutside = (event: MouseEvent) => {
      if (newTabPickerRef.current && !newTabPickerRef.current.contains(event.target as Node)) {
        setShowNewTabPicker(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowNewTabPicker(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showNewTabPicker]);

  const openAdminBrowserTab = useCallback((section: AdminTab) => {
    if (!isAdminTabSection(section)) return;
    const targetSection = normalizeAdminSection(section);
    if (!canOpenMoreTabs(workspaceTabs)) {
      setAdminToast({ message: 'حداکثر ۱۲ تب باز است؛ برای باز کردن تب جدید یکی را ببندید.', type: 'error' });
      return;
    }
    capturePosStateRef.current();
    captureSectionViewStateRef.current();
    const opened = openSectionTab(workspaceTabs, targetSection);
    setWorkspaceTabs(opened.tabs);
    setActiveTabId(opened.tabId);
    setActiveTab(targetSection);
    setIsNewTabScreen(false);
    setShowNewTabPicker(false);
    setSelectedCustomerDetail(null);
    setMobileMenuOpen(false);
    restorePosStateRef.current(opened.tabId);
    restoreSectionViewStateRef.current(opened.tabId, targetSection);
    navigate('/admin/' + targetSection);
  }, [workspaceTabs]);

  const focusWorkspaceTab = useCallback((tabId: string) => {
    if (tabId === activeTabId && !isNewTabScreen) return;
    const section = sectionOfTab(workspaceTabs, tabId);
    if (!section) return;
    capturePosStateRef.current();
    captureSectionViewStateRef.current();
    setActiveTabId(tabId);
    setActiveTab(section);
    setIsNewTabScreen(false);
    setShowNewTabPicker(false);
    setSelectedCustomerDetail(null);
    setMobileMenuOpen(false);
    restorePosStateRef.current(tabId);
    restoreSectionViewStateRef.current(tabId, section);
    navigate('/admin/' + section);
  }, [activeTabId, isNewTabScreen, workspaceTabs]);

  const focusAdminBrowserTab = useCallback((section: AdminTab) => {
    if (!isAdminTabSection(section)) return;
    const targetSection = normalizeAdminSection(section);
    const existing = workspaceTabs.find(tab => tab.section === targetSection);
    if (existing) {
      focusWorkspaceTab(existing.id);
      return;
    }
    openAdminBrowserTab(targetSection);
  }, [workspaceTabs, focusWorkspaceTab, openAdminBrowserTab]);


  const reorderAdminTabs = useCallback((sourceTabId: string, targetTabId: string) => {
    setWorkspaceTabs(prev => reorderTabs(prev, sourceTabId, targetTabId));
  }, []);

  useEffect(() => {
    if (route.view !== 'admin' || !route.adminTab) return;
    const routeSection = route.adminTab;
    if (sectionOfTab(workspaceTabs, activeTabId) === routeSection) {
      setActiveTab(routeSection);
      setIsNewTabScreen(false);
      return;
    }
    const existing = workspaceTabs.find(tab => tab.section === routeSection);
    if (existing) {
      capturePosStateRef.current();
      captureSectionViewStateRef.current();
      setActiveTabId(existing.id);
      setActiveTab(routeSection);
      setIsNewTabScreen(false);
      restorePosStateRef.current(existing.id);
      restoreSectionViewStateRef.current(existing.id, routeSection);
      return;
    }
    if (!canOpenMoreTabs(workspaceTabs)) return;
    captureSectionViewStateRef.current();
    const opened = openSectionTab(workspaceTabs, routeSection);
    setWorkspaceTabs(opened.tabs);
    setActiveTabId(opened.tabId);
    setActiveTab(routeSection);
    setIsNewTabScreen(false);
    restorePosStateRef.current(opened.tabId);
    restoreSectionViewStateRef.current(opened.tabId, routeSection);
  }, [route.view, route.adminTab, workspaceTabs, activeTabId]);

  const handleTabChange = (tab: AdminTab) => {
    focusAdminBrowserTab(tab);
    setSelectedCustomerDetail(null);
    setMobileMenuOpen(false);
  };

  const [smsCampaigns, setSmsCampaigns] = useState<SMSCampaign[]>([]);

  const rowAction = useRowAsyncAction();
  const [posIdempotencyKey, setPosIdempotencyKey] = useState<string>(
    () => initialPosDraft?.idempotencyKey ?? createIdempotencyKey('pos'),
  );
  const [orderEditIdempotencyKey, setOrderEditIdempotencyKey] = useState<string>(() => createIdempotencyKey('edit-ord'));

  // Mutation clock shared by polling and the full-history scan. The timestamp
  // guards page-1 responses; the monotonic version guards the cursor scan.
  const lastLocalMutationTimeRef = useRef<number>(0);
  const localOrderMutationVersionRef = useRef<number>(0);
  const lastPollFullRefreshTimeRef = useRef<number>(0);
  const POLL_FULL_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;
  const recordLocalMutation = useCallback(() => {
    lastLocalMutationTimeRef.current = Date.now();
    localOrderMutationVersionRef.current += 1;
  }, []);

  // Track known order IDs so we only alert for newly arrived pending orders
  const knownOrderIdsRef = useRef<Set<string>>(new Set());

  // Count of pending orders for badges and tab title
  const pendingOrdersCount = useMemo(() => {
    return orders.filter(o => o.status === 'pending').length;
  }, [orders]);

  // Synchronize browser tab title with pending orders badge: prefix '(N) ' when pending > 0
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const baseTitle = document.title.replace(/^\(\d+\)\s*/, '');
    if (pendingOrdersCount > 0) {
      document.title = `(${pendingOrdersCount}) ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }
  }, [pendingOrdersCount]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.title = document.title.replace(/^\(\d+\)\s*/, '');
      }
    };
  }, []);

  // --- SUBTAB & SELECTION STATES ---
  // POS (New Order) state - with isolated customer search & autocomplete
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    () => initialPosDraft?.customerId ?? '',
  );
  const [selectedPosCustomer, setSelectedPosCustomer] = useState<Customer | null>(null);
  const [posCustomerSearch, setPosCustomerSearch] = useState<string>('');
  const [showPosCustomerDropdown, setShowPosCustomerDropdown] = useState<boolean>(false);
  const [isPosCustomerSearching, setIsPosCustomerSearching] = useState<boolean>(false);
  const [posServerResults, setPosServerResults] = useState<Customer[]>([]);
  const [posSearchError, setPosSearchError] = useState<string | null>(null);
  const posSearchAbortControllerRef = useRef<AbortController | null>(null);
  const posSearchRequestIdRef = useRef<number>(0);
  const posCustomerInputRef = useRef<HTMLInputElement>(null);
  const [posCart, setPosCart] = useState<OrderItem[]>([]);
  const [posDiscountMode, setPosDiscountMode] = useState<DiscountMode>(() => initialPosDraft?.discountMode ?? 'amount');
  const [posDiscount, setPosDiscount] = useState<number>(() => initialPosDraft?.discount ?? 0);
  const [posDiscountInput, setPosDiscountInput] = useState<string>(() => initialPosDraft?.discountInput ?? '');
  const [posDiscountError, setPosDiscountError] = useState<string | null>(null);
  const [posDiscountPercent, setPosDiscountPercent] = useState<number>(() => initialPosDraft?.discountPercent ?? 0);
  const [posPaymentMethod, setPosPaymentMethod] = useState<'cash' | 'pos' | 'online' | 'card_to_card'>(() => initialPosDraft?.paymentMethod ?? 'pos');
  const [posDeferredSettlement, setPosDeferredSettlement] = useState(false);
  const [posInitialPayment, setPosInitialPayment] = useState(0);
  const [posInitialPaymentInput, setPosInitialPaymentInput] = useState<string>('');
  const [posInitialPaymentError, setPosInitialPaymentError] = useState<string | null>(null);
  const [posIsSnappfood, setPosIsSnappfood] = useState<boolean>(() => initialPosDraft?.isSnappfood ?? false);
  const [posCouponCode, setPosCouponCode] = useState<string>('');
  const [posCouponCheck, setPosCouponCheck] = useState<{
    code: string;
    status: 'idle' | 'loading' | 'valid' | 'invalid';
    discountAmount: number;
    reason: string;
  }>({ code: '', status: 'idle', discountAmount: 0, reason: '' });
  const [posCustomerActiveDiscount, setPosCustomerActiveDiscount] = useState<SnappFoodDiscount | null>(null);
  const [posDraftRestoreBlocked, setPosDraftRestoreBlocked] = useState(false);
  
  // POS Packaging and Delivery state
  const [posPackagingType, setPosPackagingType] = useState<'none' | 'simple' | 'special'>(() => initialPosDraft?.packagingType ?? 'none');
  const [packagingPrices, setPackagingPrices] = useState<{ none: number; simple: number; special: number }>(() => {
    if (settings.packagingPrices) return settings.packagingPrices;
    try {
      const saved = localStorage.getItem('otragh_packaging_prices');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { none: 0, simple: 50000, special: 150000 };
  });
  const [packagingPriceInputs, setPackagingPriceInputs] = useState<{ none: string; simple: string; special: string }>(() => ({
    none: formatInputMoneyValue(0, displayUnit),
    simple: formatInputMoneyValue(settings.packagingPrices?.simple ?? 50000, displayUnit),
    special: formatInputMoneyValue(settings.packagingPrices?.special ?? 150000, displayUnit),
  }));
  const [packagingPriceErrors, setPackagingPriceErrors] = useState<Partial<Record<'none' | 'simple' | 'special', string>>>({});
  const [posDeliveryType, setPosDeliveryType] = useState<'pickup' | 'delivery'>(() => initialPosDraft?.deliveryType ?? 'pickup');
  const [posDeliveryFee, setPosDeliveryFee] = useState<number>(() => initialPosDraft?.deliveryFee ?? 0);
  const [posDeliveryFeeInput, setPosDeliveryFeeInput] = useState<string>(() => initialPosDraft?.deliveryFee.toString() ?? '0');
  const [posDeliveryFeeError, setPosDeliveryFeeError] = useState<string | null>(null);

  const [posDeliveryFeeFixed, setPosDeliveryFeeFixed] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('otragh_pos_delivery_fee');
      if (saved) return Number(saved);
    } catch {}
    return 100000;
  });
  const [posDeliveryFeeFixedInput, setPosDeliveryFeeFixedInput] = useState<string>(() =>
    formatInputMoneyValue(100000, displayUnit),
  );
  const [posDeliveryFeeFixedError, setPosDeliveryFeeFixedError] = useState<string | null>(null);
  const [showPackagingSettings, setShowPackagingSettings] = useState(false);

  useEffect(() => {
    if (!settings.packagingPrices) return;
    const next = settings.packagingPrices;
    setPackagingPrices(next);
    setPackagingPriceInputs({
      none: formatInputMoneyValue(next.none, displayUnit),
      simple: formatInputMoneyValue(next.simple, displayUnit),
      special: formatInputMoneyValue(next.special, displayUnit),
    });
  }, [
    settings.packagingPrices?.none,
    settings.packagingPrices?.simple,
    settings.packagingPrices?.special,
    displayUnit,
  ]);

  // Per-tab POS snapshots (#269). The visible form belongs to activeTabId; a
  // tab switch captures the current values and restores the target tab.
  const posInstancesRef = useRef<PosInstanceStateMap>({});
  const initialPosWorkspaceHydratedRef = useRef(false);
  const [posWorkspaceHydrated, setPosWorkspaceHydrated] = useState(false);
  const posStateTabIdRef = useRef<string>(activeTabId);
  const applyingPosSnapshotRef = useRef(false);

  const capturePosState = useCallback(() => {
    if (activeTab !== 'pos') return;
    posStateTabIdRef.current = activeTabId;
    posInstancesRef.current = setPosInstance(posInstancesRef.current, activeTabId, {
      customerId: selectedCustomerId,
      customer: selectedPosCustomer,
      cart: posCart,
      discountMode: posDiscountMode,
      discount: posDiscount,
      discountInput: posDiscountInput,
      discountPercent: posDiscountPercent,
      paymentMethod: posPaymentMethod,
      deferredSettlement: posDeferredSettlement,
      initialPayment: posDeferredSettlement ? posInitialPayment : 0,
      isSnappfood: posIsSnappfood,
      couponCode: posCouponCode,
      deliveryType: posDeliveryType,
      deliveryFee: posDeliveryFee,
      packagingType: posPackagingType,
      idempotencyKey: posIdempotencyKey,
    });
  }, [
    activeTab, activeTabId, selectedCustomerId, selectedPosCustomer, posCart,
    posDiscountMode, posDiscount, posDiscountInput, posDiscountPercent,
          posPaymentMethod, posDeferredSettlement, posInitialPayment, posIsSnappfood, posCouponCode,
      posDeliveryType, posDeliveryFee, posPackagingType, posIdempotencyKey,
  ]);

  const applyPosInstanceState = useCallback((tabId: string, state: PosInstanceState) => {
    applyingPosSnapshotRef.current = true;
    posStateTabIdRef.current = tabId;
    setSelectedCustomerId(state.customerId);
    setSelectedPosCustomer(state.customer);
    setPosCart(state.cart);
    setPosDiscountMode(state.discountMode);
    setPosDiscount(state.discount);
    setPosDiscountInput(state.discountInput);
    setPosDiscountPercent(state.discountPercent);
    setPosDiscountError(null);
    setPosPaymentMethod(state.paymentMethod);
    setPosDeferredSettlement(state.deferredSettlement);
    setPosInitialPayment(state.initialPayment ?? 0);
    setPosInitialPaymentInput(state.initialPayment ? formatInputMoneyValue(state.initialPayment, displayUnit) : '');
    setPosInitialPaymentError(null);
    setPosIsSnappfood(state.isSnappfood);
    setPosCouponCode(state.couponCode);
    setPosCouponCheck({ code: '', status: 'idle', discountAmount: 0, reason: '' });
    setPosDeliveryType(state.deliveryType);
    setPosDeliveryFee(state.deliveryFee);
    setPosDeliveryFeeInput(String(state.deliveryFee));
    setPosDeliveryFeeError(null);
    setPosPackagingType(state.packagingType);
    setPosIdempotencyKey(state.idempotencyKey);
    setPosDraftRestoreBlocked(false);
    setPosDraftRestorePending(false);
    setPosCustomerSearch('');
    setShowPosCustomerDropdown(false);
    setIsPosCustomerSearching(false);
    setTimeout(() => {
      applyingPosSnapshotRef.current = false;
    }, 0);
  }, [displayUnit]);

  const clearPosInstanceState = useCallback((tabId: string) => {
    if (!tabId.startsWith('pos-')) return;
    posInstancesRef.current = deletePosInstance(posInstancesRef.current, tabId);
    clearAdminPosDraft(adminUserId, undefined, posDraftInstanceId(tabId));

    // The form is shared React state for the currently visible POS instance.
    // If its owning tab is removed while another section is active, reset it
    // now so a later POS tab cannot inherit the closed tab's cart/customer.
    if (posStateTabIdRef.current === tabId) {
      applyPosInstanceState(tabId, createEmptyPosInstance(createIdempotencyKey('pos')));
    }
  }, [adminUserId, applyPosInstanceState]);

  const restorePosState = useCallback((tabId: string) => {
    if (!tabId.startsWith('pos-')) return;
    const snapshot = getPosInstance(posInstancesRef.current, tabId);
    if (snapshot) {
      applyPosInstanceState(tabId, snapshot);
      return;
    }
    const draft = readAdminPosDraft(adminUserId, Date.now(), undefined, posDraftInstanceId(tabId));
    if (!draft) {
      applyPosInstanceState(tabId, createEmptyPosInstance(createIdempotencyKey('pos')));
      return;
    }
    const menuById = new Map<string, MenuItem>(menuItems.map((item): [string, MenuItem] => [item.id, item]));
    const restoredItems: OrderItem[] = [];
    const missingItems: string[] = [];
    for (const draftItem of draft.items) {
      const menuItem = menuById.get(draftItem.menuItemId);
      if (!menuItem) {
        missingItems.push(draftItem.menuItemId);
        continue;
      }
      const options = draftItem.options ?? [];
      const optionDelta = options.reduce((sum, option) => sum + option.priceDelta, 0);
      restoredItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price + optionDelta,
        quantity: draftItem.quantity,
        unit: menuItem.unit,
        options,
      });
    }
    applyPosInstanceState(tabId, {
      ...createEmptyPosInstance(draft.idempotencyKey),
      customerId: draft.customerId,
      cart: restoredItems,
      discountMode: draft.discountMode,
      discount: draft.discount,
      discountPercent: draft.discountPercent,
      discountInput: draft.discountInput,
      paymentMethod: draft.paymentMethod,
      isSnappfood: draft.isSnappfood,
      deferredSettlement: draft.deferredSettlement ?? false,
      initialPayment: draft.initialPayment ?? 0,
      couponCode: draft.couponCode ?? '',
      deliveryType: draft.deliveryType,
      deliveryFee: draft.deliveryFee,
      packagingType: draft.packagingType,
    });
    if (missingItems.length > 0) {
      setPosDraftRestoreBlocked(true);
      setAdminToast({
        message: 'برخی اقلام پیش‌نویس این تب در منوی فعلی وجود ندارند؛ سبد را بررسی کنید.',
        type: 'error',
      });
    }
  }, [adminUserId, applyPosInstanceState, menuItems]);

  useEffect(() => {
    capturePosStateRef.current = capturePosState;
  }, [capturePosState]);

  useEffect(() => {
    restorePosStateRef.current = restorePosState;
  }, [restorePosState]);

  useEffect(() => {
    clearPosInstanceStateRef.current = clearPosInstanceState;
  }, [clearPosInstanceState]);

  const hasUnsavedPosDraft = useCallback((tabId: string) => {
    if (!tabId.startsWith('pos-')) return false;
    const liveSnapshot = getPosInstance(posInstancesRef.current, tabId);
    if (hasUnsavedPosInstance(liveSnapshot)) return true;
    const persistedDraft = readAdminPosDraft(adminUserId, Date.now(), undefined, posDraftInstanceId(tabId));
    return Boolean(persistedDraft && (
      persistedDraft.items.length > 0
      || persistedDraft.customerId.trim() !== ''
      || persistedDraft.discount > 0
      || persistedDraft.discountInput.trim() !== ''
      || persistedDraft.discountPercent > 0
      || persistedDraft.paymentMethod !== 'pos'
      || persistedDraft.deferredSettlement
      || persistedDraft.initialPayment > 0
      || persistedDraft.isSnappfood
      || persistedDraft.couponCode.trim() !== ''
      || persistedDraft.deliveryFee > 0
      || persistedDraft.deliveryType !== 'pickup'
      || persistedDraft.packagingType !== 'none'
    ));
  }, [adminUserId]);

  const closeAdminBrowserTab = useCallback((tabId: string) => {
    const tabToClose = workspaceTabs.find(tab => tab.id === tabId);
    if (!tabToClose) return;
    const closingActive = tabId === activeTabId && !isNewTabScreen;
    if (closingActive) {
      capturePosStateRef.current();
      captureSectionViewStateRef.current();
    }
    sectionViewInstancesRef.current = deleteAdminSectionViewState(sectionViewInstancesRef.current, tabId);
    if (tabToClose.section === 'pos' && hasUnsavedPosDraft(tabId)) {
      const confirmed = window.confirm('این تب دارای پیش‌نویس ثبت سفارش است. با بستن تب، پیش‌نویس حذف می‌شود. آیا ادامه می‌دهید؟');
      if (!confirmed) return;
    }
    clearPosInstanceStateRef.current(tabId);
    const result = closeTab(workspaceTabs, tabId);
    if (tabToClose.section === 'pos' && !result.tabs.some(tab => tab.section === 'pos')) {
      // The final POS tab is gone: remove any orphaned per-user draft keys and
      // clear the shared live form so a future POS instance starts empty.
      clearAllAdminPosDrafts(adminUserId);
      posInstancesRef.current = {};
      applyPosInstanceState(tabId, createEmptyPosInstance(createIdempotencyKey('pos')));
      posStateTabIdRef.current = '';
    }
    setWorkspaceTabs(result.tabs);
    if (result.nextTabId === null) {
      setIsNewTabScreen(true);
      return;
    }
    if (!closingActive && !isNewTabScreen) return;
    const nextSection = sectionOfTab(result.tabs, result.nextTabId);
    if (!nextSection) return;
    setActiveTabId(result.nextTabId);
    setActiveTab(nextSection);
    setIsNewTabScreen(false);
    restorePosStateRef.current(result.nextTabId);
    restoreSectionViewStateRef.current(result.nextTabId, nextSection);
    navigate('/admin/' + nextSection);
  }, [activeTabId, adminUserId, applyPosInstanceState, hasUnsavedPosDraft, isNewTabScreen, workspaceTabs]);

  const closeOtherAdminBrowserTabs = useCallback(() => {
    if (isNewTabScreen) return;
    if (activeTab === 'pos') capturePosStateRef.current();
    else captureSectionViewStateRef.current();
    const tabsToClose = workspaceTabs.filter(tab => tab.id !== activeTabId);
    for (const tab of tabsToClose) {
      sectionViewInstancesRef.current = deleteAdminSectionViewState(sectionViewInstancesRef.current, tab.id);
    }
    const unsavedPosDrafts = tabsToClose.filter(tab => tab.section === 'pos' && hasUnsavedPosDraft(tab.id)).length;
    if (unsavedPosDrafts > 0) {
      const confirmed = window.confirm(`در ${unsavedPosDrafts} تب POS پیش‌نویس ذخیره‌نشده وجود دارد. با بستن سایر تب‌ها، این پیش‌نویس‌ها حذف می‌شوند. آیا ادامه می‌دهید؟`);
      if (!confirmed) return;
    }
    for (const tab of tabsToClose) clearPosInstanceStateRef.current(tab.id);
    setWorkspaceTabs(prev => prev.filter(tab => tab.id === activeTabId));
  }, [activeTab, activeTabId, hasUnsavedPosDraft, isNewTabScreen, workspaceTabs]);

  useEffect(() => {
    if (initialPosWorkspaceHydratedRef.current || isNewTabScreen || activeTab !== 'pos') return;
    // Wait for the complete Admin catalogue, not merely a non-empty array.
    // The App shell can become API-connected before fetchAdminMenuItems has
    // finished; saving the still-empty POS form during that gap overwrites the
    // persisted draft before restorePosState can read it.
    if (isApiConnected && !catalogReady) return;

    initialPosWorkspaceHydratedRef.current = true;
    restorePosStateRef.current(activeTabId);
    setPosWorkspaceHydrated(true);
  }, [activeTab, activeTabId, isNewTabScreen, isApiConnected, catalogReady]);


  useEffect(() => {
    setPackagingPriceInputs({
      none: formatInputMoneyValue(packagingPrices.none, displayUnit),
      simple: formatInputMoneyValue(packagingPrices.simple, displayUnit),
      special: formatInputMoneyValue(packagingPrices.special, displayUnit),
    });
    setPackagingPriceErrors({});
    setPosDeliveryFeeFixedInput(formatInputMoneyValue(posDeliveryFeeFixed, displayUnit));
    setPosDeliveryFeeFixedError(null);
    setPosDeliveryFeeInput(formatInputMoneyValue(posDeliveryFee, displayUnit));
    setPosDeliveryFeeError(null);
    if (posDiscountMode === 'amount') {
      setPosDiscountInput(posDiscount > 0 ? formatInputMoneyValue(posDiscount, displayUnit) : '');
    }
    setPosDiscountError(null);
  }, [displayUnit]);
  
  const [showEODModal, setShowEODModal] = useState(false);
  const showEODModalRef = useRef(showEODModal);
  useEffect(() => {
    showEODModalRef.current = showEODModal;
  }, [showEODModal]);

  const ordersRef = useRef(orders);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  // Seed knownOrderIdsRef on initial render if orders are already populated
  useEffect(() => {
    if (orders.length > 0 && knownOrderIdsRef.current.size === 0) {
      orders.forEach(o => knownOrderIdsRef.current.add(o.id));
    }
  }, [orders]);
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [quickCustName, setQuickCustName] = useState('');
  const [quickCustPhone, setQuickCustPhone] = useState('');
  const [quickCustAddress, setQuickCustAddress] = useState('');
  const [quickCustBirthDate, setQuickCustBirthDate] = useState('');
  const [quickCustGender, setQuickCustGender] = useState<'male' | 'female' | ''>('');
  const [quickCustCode, setQuickCustCode] = useState('');

  // Customer Manager State (with isolated search & autocomplete)
  const [customerSearch, setCustomerSearch] = useState('');
  const [isCrmSearching, setIsCrmSearching] = useState(false);
  const [crmSearchResults, setCrmSearchResults] = useState<Customer[] | null>(null);
  const [crmSearchError, setCrmSearchError] = useState<string | null>(null);
  const customerSearchAbortControllerRef = useRef<AbortController | null>(null);
  const crmSearchRequestIdRef = useRef<number>(0);
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<Customer | null>(null);
  const [customerDossierTab, setCustomerDossierTab] = useState<'invoices' | 'settlement' | 'statement'>('invoices');
  const [customerInvoiceFilter, setCustomerInvoiceFilter] = useState<'all' | 'open' | 'deferred' | 'cancelled'>('all');
  const [customerInvoiceLimit, setCustomerInvoiceLimit] = useState(5);
  const [expandedDossierOrderIds, setExpandedDossierOrderIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setCustomerDossierTab('invoices');
    setCustomerInvoiceFilter('all');
    setCustomerInvoiceLimit(5);
    setExpandedDossierOrderIds({});
  }, [selectedCustomerDetail?.id]);

  const selectedPosCustomerResolved = useMemo(() => {
    if (!selectedCustomerId) return null;
    return (
      (selectedPosCustomer?.id === selectedCustomerId ? selectedPosCustomer : null) ??
      customers.find(c => c.id === selectedCustomerId) ??
      null
    );
  }, [customers, selectedCustomerId, selectedPosCustomer]);

  useEffect(() => {
    if (!isApiConnected || !selectedCustomerId) {
      setPosCustomerActiveDiscount(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const active = await fetchCustomerActiveSnappFoodDiscount(selectedCustomerId);
        if (!cancelled) setPosCustomerActiveDiscount(active);
      } catch {
        if (!cancelled) setPosCustomerActiveDiscount(null);
      }
    })();
    return () => { cancelled = true; };
  }, [isApiConnected, selectedCustomerId]);

  useEffect(() => {
    const code = posCouponCode.trim().toUpperCase();
    if (!isApiConnected || !code || !selectedCustomerId || posCart.length === 0) {
      setPosCouponCheck({ code, status: 'idle', discountAmount: 0, reason: '' });
      return;
    }
    let cancelled = false;
    setPosCouponCheck({ code, status: 'loading', discountAmount: 0, reason: '' });
    const timer = window.setTimeout(async () => {
      try {
        const customerIdNum = Number(selectedCustomerId);
        if (!Number.isFinite(customerIdNum)) {
          throw new Error('شناسه مشتری برای بررسی کد تخفیف معتبر نیست.');
        }
        const result = await validateAdminCoupon({
          code,
          customer_id: customerIdNum,
          items: posCart.map((it) => ({ menu_item_id: Number(it.menuItemId), quantity: it.quantity })),
        });
        if (cancelled) return;
        if (result.valid) {
          setPosCouponCheck({
            code,
            status: 'valid',
            discountAmount: Number(result.discount_amount ?? 0),
            reason: '',
          });
        } else {
          setPosCouponCheck({
            code,
            status: 'invalid',
            discountAmount: 0,
            reason: result.rejection_reason || 'کد تخفیف معتبر نیست.',
          });
        }
      } catch (err) {
        if (!cancelled) {
          setPosCouponCheck({
            code,
            status: 'invalid',
            discountAmount: 0,
            reason: catalogErrorMessage(err, 'بررسی کد تخفیف ناموفق بود.'),
          });
        }
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isApiConnected, posCouponCode, selectedCustomerId, posCart]);

  const [loadingCustomerOrderIds, setLoadingCustomerOrderIds] = useState<Record<string, boolean>>({});
  const attemptedOrderFetchIds = useRef<Set<string>>(new Set());
  // In-memory cache for order items to prevent redundant network requests across refetches/dossier re-opens
  const orderItemsCacheRef = useRef<Map<string, OrderItem[]>>(new Map());
  const inFlightOrderFetchesRef = useRef<Map<string, Promise<OrderItem[] | null>>>(new Map());
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState('');
  const [resetBackupAck, setResetBackupAck] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetIdempotencyKey, setResetIdempotencyKey] = useState('');
  const [resetResult, setResetResult] = useState<PrelaunchResetResult | null>(null);
  const [customerSortField, setCustomerSortField] = useState<'newest' | 'membershipCode' | 'customerCode' | 'name' | 'totalOrders' | 'totalSpent' | 'joinDate' | 'lastPurchaseAt' | 'outstanding'>('customerCode');
  const [customerSortOrder, setCustomerSortOrder] = useState<'asc' | 'desc'>('asc');
  const [customerPage, setCustomerPage] = useState(1);
  const [dashboardOrdersPage, setDashboardOrdersPage] = useState(1);
  const [dashboardDateFilter, setDashboardDateFilter] = useState<DashboardDateFilter>('all');
  const [dashboardSingleDate, setDashboardSingleDate] = useState<string>(() => getTehranTodayDate());
  const [dashboardStartDate, setDashboardStartDate] = useState<string>(() => getTehranTodayDate());
  const [dashboardEndDate, setDashboardEndDate] = useState<string>(() => getTehranTodayDate());
  const [appliedDashboardSingleDate, setAppliedDashboardSingleDate] = useState<string>(() => getTehranTodayDate());
  const [appliedDashboardStartDate, setAppliedDashboardStartDate] = useState<string>(() => getTehranTodayDate());
  const [appliedDashboardEndDate, setAppliedDashboardEndDate] = useState<string>(() => getTehranTodayDate());
  const [soldItemsViewMode, setSoldItemsViewMode] = useState<'all' | 'top5'>('all');
  const [soldItemsSortBy, setSoldItemsSortBy] = useState<'quantity' | 'revenue'>('quantity');
  const [soldItemsPage, setSoldItemsPage] = useState(1);
  const [customerFilter, setCustomerFilter] = useState<'all' | 'churn'>('all');
  const [feedbackStarFilter, setFeedbackStarFilter] = useState<'all' | 'low' | 'high'>('all');
  const [feedbackPage, setFeedbackPage] = useState(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShowCart, setMobileShowCart] = useState(false);
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustBirthDate, setNewCustBirthDate] = useState('');
  const [newCustGender, setNewCustGender] = useState<'male' | 'female' | ''>('');
  const [newCustCode, setNewCustCode] = useState('');
  const [newCustIsSnappfood, setNewCustIsSnappfood] = useState(false);
  const [newCustNotes, setNewCustNotes] = useState('');
  const [addCustError, setAddCustError] = useState<string | null>(null);

  // Menu Manager State
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isEditingMenuItem, setIsEditingMenuItem] = useState<MenuItem | null>(null);
  const [isAddingMenuItem, setIsAddingMenuItem] = useState(false);
  const [menuFormName, setMenuFormName] = useState('');
  const [menuFormUnit, setMenuFormUnit] = useState<SalesUnit>('portion');
  const [menuFormPrice, setMenuFormPrice] = useState<number>(0);
  const [menuFormPriceInput, setMenuFormPriceInput] = useState<string>('');
  const [menuFormPriceError, setMenuFormPriceError] = useState<string | null>(null);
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
  const [editingCategorySortOrderInput, setEditingCategorySortOrderInput] = useState('0');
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
      const authFailure = classifyAdminApiFailure(err.status);
      if (authFailure.message) return authFailure.message;
      if (err.status === 422 && err.errors?.phone?.[0]) return 'این شماره همراه قبلاً در سیستم ثبت شده است.';
      if (err.status === 422 && err.errors?.customer_code?.[0]) return err.errors.customer_code[0];
      if (err.status === 422 && err.errors?.coupon_code?.[0]) return err.errors.coupon_code[0];
      if (err.status === 422 && err.errors?.sms?.[0]) return err.errors.sms[0];
      if (err.message && err.message !== 'Request failed.') return err.message;
      return fallback;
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
      recordLocalMutation();
      setCustomers([]);
      setOrders([]);
      setSmsCampaigns([]);
      setPosCart([]);
      setSelectedCustomerId('');
      setSelectedPosCustomer(null);
      setPosIdempotencyKey(createIdempotencyKey('pos'));
      setPosDraftRestoreBlocked(false);
      posInstancesRef.current = {};
      sectionViewInstancesRef.current = {};
      clearAllAdminPosDrafts(adminUserId);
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

  const [serverOrdersMeta, setServerOrdersMeta] = useState<PageMeta | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersFetchFailed, setOrdersFetchFailed] = useState(false);
  // All entry points (initial load, manual refresh and polling) share one
  // serialized complete-history scan. A snapshot that a local order mutation
  // made stale is dropped, and exactly one follow-up scan re-reads the truth.
  const orderHistoryScanController = useMemo(() => createOrderHistoryScanController<
    Awaited<ReturnType<typeof fetchAllAdminOrders>>
  >({
    scan: async () => {
      try {
        return await fetchAllAdminOrders(100);
      } catch (error) {
        // A single endpoint 401 is not enough to discard an otherwise valid
        // Admin session. Confirm /me first, then retry the history scan once.
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        const sessionCheck = await checkAdminSession(fetchMe);
        if (sessionCheck.status === 'unauthenticated') {
          setAdminToast({
            message: 'نشست مدیریت معتبر نیست. دوباره وارد شوید.',
            type: 'error',
          });
          onLogoutRef.current?.();
          throw error;
        }
        if (sessionCheck.status === 'unavailable') throw sessionCheck.error;
        return fetchAllAdminOrders(100);
      }
    },
    apply: (history) => {
      const allFetchedMap = new Map<string, Order>();
      history.orders.forEach(order => allFetchedMap.set(order.id, order));

      setServerOrdersMeta(history.meta);
      setOrders(prev => {
        const prevItemsMap = new Map<string, OrderItem[]>();
        prev.forEach(order => {
          if (order.items && order.items.length > 0) {
            prevItemsMap.set(order.id, order.items);
            if (order.orderNumber) prevItemsMap.set(order.orderNumber, order.items);
            orderItemsCacheRef.current.set(order.id, order.items);
          }
        });
        return Array.from(allFetchedMap.values()).map(order => {
          if (!order.items || order.items.length === 0) {
            const cached = orderItemsCacheRef.current.get(order.id)
              || prevItemsMap.get(order.id)
              || (order.orderNumber ? prevItemsMap.get(order.orderNumber) : undefined);
            if (cached && cached.length > 0) return { ...order, items: cached };
          } else {
            orderItemsCacheRef.current.set(order.id, order.items);
          }
          return order;
        });
      });

      allFetchedMap.forEach((_, id) => knownOrderIdsRef.current.add(id));
      setOrdersFetchFailed(false);
    },
    onError: () => {
      // Keep the last known complete list. Never replace it with a partial scan.
      setOrdersFetchFailed(true);
    },
    getMutationVersion: () => localOrderMutationVersionRef.current,
    onLoadingChange: (loading) => {
      if (loading) setOrdersFetchFailed(false);
      setOrdersLoading(loading);
    },
  }), [setOrders]);

  const refreshAllOrders = useCallback(async (options?: { silent?: boolean }) => {
    if (!isApiConnected) return;
    await orderHistoryScanController.refresh(options);
  }, [isApiConnected, orderHistoryScanController]);

  // Automatic background polling for new incoming orders (Task C)
  useEffect(() => {
    if (!isApiConnected || !ORDERS_POLLING_ENABLED) return;

    let timerId: number | null = null;
    let isCancelled = false;
    let currentInterval = ORDERS_POLL_INTERVAL_MS;
    let isPollingInProgress = false;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const schedulePoll = (delayMs: number) => {
      clearTimer();
      if (isCancelled) return;
      timerId = window.setTimeout(runPoll, delayMs);
    };

    const runPoll = async () => {
      if (isCancelled) return;
      if (isPollingInProgress) return;

      // 1. Check tab visibility: do not send any requests when tab is hidden
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }

      // 2. Check device online status
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        schedulePoll(currentInterval);
        return;
      }

      // 3. Check if EOD modal is open: do not modify orders while EOD modal is open
      if (showEODModalRef.current) {
        schedulePoll(currentInterval);
        return;
      }

      isPollingInProgress = true;
      const requestStartTime = Date.now();

      try {
        const res = await fetchAdminOrders({ page: 1, per_page: ORDERS_POLL_PAGE_SIZE });
        if (isCancelled) return;

        // 4. Concurrency check: discard stale response if a local mutation occurred while in-flight
        if (requestStartTime < lastLocalMutationTimeRef.current) {
          schedulePoll(ORDERS_POLL_INTERVAL_MS);
          return;
        }

        // Reset backoff on successful request
        currentInterval = ORDERS_POLL_INTERVAL_MS;

        const freshOrders = res.orders;
        const serverMeta = res.meta;

        const currentList = ordersRef.current;
        const currentMap = new Map<string, Order>();
        currentList.forEach(o => currentMap.set(o.id, o));

        let hasAnyChanges = false;
        const newlyAppearedPending: Order[] = [];

        freshOrders.forEach(fresh => {
          const existing = currentMap.get(fresh.id);
          if (!existing) {
            hasAnyChanges = true;
            if (!knownOrderIdsRef.current.has(fresh.id)) {
              if (fresh.status === 'pending') {
                newlyAppearedPending.push(fresh);
              }
            }
          } else {
            const isDifferent =
              existing.status !== fresh.status ||
              existing.totalAmount !== fresh.totalAmount ||
              existing.paymentMethod !== fresh.paymentMethod ||
              existing.paymentStatus !== fresh.paymentStatus ||
              existing.invoiceSmsStatus !== fresh.invoiceSmsStatus ||
              existing.version !== fresh.version;
            if (isDifferent) {
              hasAnyChanges = true;
            }
          }
        });

        // Mark all fresh orders as known
        freshOrders.forEach(o => knownOrderIdsRef.current.add(o.id));

        // Toast notification: exactly one toast per poll turn if new pending orders arrived
        if (newlyAppearedPending.length === 1) {
          setAdminToast({ message: 'سفارش جدید ثبت شد', type: 'success' });
        } else if (newlyAppearedPending.length > 1) {
          setAdminToast({
            message: `${newlyAppearedPending.length.toLocaleString('fa-IR')} سفارش جدید ثبت شد`,
            type: 'success',
          });
        }

        // Coordination with Task 5 & 6 & F:
        // Polling full refresh should ONLY execute if:
        // 1. The difference between meta.total and loaded count actually stems from a newly arrived order (newlyAppearedPending.length > 0)
        // 2. At most once per 5 minutes (POLL_FULL_REFRESH_COOLDOWN_MS = 300,000 ms)
        // 3. If after a full refresh, total > loaded still remains, do NOT repeat full refresh and show stable incomplete message
        const hasNewOrderArrived = newlyAppearedPending.length > 0;
        const totalExceedsLoaded = serverMeta.total > Math.max(currentList.length, freshOrders.length);
        const cooldownPassed = (Date.now() - lastPollFullRefreshTimeRef.current) >= POLL_FULL_REFRESH_COOLDOWN_MS;

        if (totalExceedsLoaded && hasNewOrderArrived && cooldownPassed) {
          lastPollFullRefreshTimeRef.current = Date.now();
          await refreshAllOrders({ silent: true });
          if (serverMeta.total > ordersRef.current.length) {
            setOrdersFetchFailed(true);
          }
        } else if (hasAnyChanges) {
          // Merge page 1 orders with existing older orders
          setOrders(prev => {
            const prevItemsMap = new Map<string, OrderItem[]>();
            prev.forEach(o => {
              if (o.items && o.items.length > 0) {
                prevItemsMap.set(o.id, o.items);
                if (o.orderNumber) prevItemsMap.set(o.orderNumber, o.items);
              }
            });

            const seenIds = new Set<string>();
            const mergedList: Order[] = [];

            // 1. Fresh page 1 orders (newest first)
            freshOrders.forEach(fresh => {
              const existingItems = prevItemsMap.get(fresh.id) || (fresh.orderNumber ? prevItemsMap.get(fresh.orderNumber) : undefined);
              const items = (fresh.items && fresh.items.length > 0) ? fresh.items : (existingItems || []);
              mergedList.push({ ...fresh, items });
              seenIds.add(fresh.id);
            });

            // 2. Existing older orders not on page 1
            prev.forEach(old => {
              if (!seenIds.has(old.id)) {
                mergedList.push(old);
                seenIds.add(old.id);
              }
            });

            return mergedList;
          });
          setServerOrdersMeta(serverMeta);
        }
      } catch (err: any) {
        if (isCancelled) return;
        if (err instanceof ApiError) {
          const authFailure = classifyAdminApiFailure(err.status);
          if (authFailure.kind === 'unauthenticated') {
            // Confirm the shared Sanctum session independently before logging
            // out. A transient endpoint-level 401 must not destroy a valid UI
            // session; only /me returning 401 is authoritative for logout.
            const sessionCheck = await checkAdminSession(fetchMe);
            if (sessionCheck.status === 'authenticated') {
              currentInterval = Math.min(ORDERS_POLL_MAX_BACKOFF_MS, currentInterval * 2);
              setAdminToast({
                message: 'دریافت سفارش‌ها موقتاً ناموفق بود؛ نشست مدیر همچنان معتبر است و دوباره تلاش می‌کنیم.',
                type: 'error',
              });
              return;
            }
            if (sessionCheck.status === 'unavailable') {
              currentInterval = Math.min(ORDERS_POLL_MAX_BACKOFF_MS, currentInterval * 2);
              return;
            }

            setAdminToast({
              message: authFailure.message ?? 'نشست مدیریت معتبر نیست. دوباره وارد شوید.',
              type: 'error',
            });
            onLogoutRef.current?.();
            return;
          }

          if (authFailure.kind === 'forbidden') {
            setAdminToast({
              message: authFailure.message ?? 'دسترسی به این بخش مجاز نیست.',
              type: 'error',
            });
            currentInterval = ORDERS_POLL_MAX_BACKOFF_MS;
            return; // A 403 is an authorization failure, not proof of an expired session.
          }
        }
        // Exponential backoff for 419-after-refresh, 429, 5xx and network errors.
        currentInterval = Math.min(ORDERS_POLL_MAX_BACKOFF_MS, currentInterval * 2);
      } finally {
        isPollingInProgress = false;
        if (!isCancelled) {
          schedulePoll(currentInterval);
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        currentInterval = ORDERS_POLL_INTERVAL_MS;
        schedulePoll(0);
      } else {
        clearTimer();
      }
    };

    const onOnline = () => {
      if (document.visibilityState === 'visible') {
        schedulePoll(0);
      }
    };
    const onOffline = () => {
      clearTimer();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Initial schedule after mounting
    schedulePoll(ORDERS_POLL_INTERVAL_MS);

    return () => {
      isCancelled = true;
      clearTimer();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [isApiConnected, refreshAllOrders]);

  const refreshAllCustomers = useCallback(async (params?: { signal?: AbortSignal }) => {
    if (!isApiConnected) return;
    try {
      const firstRes = await fetchAdminCustomers({
        segment: 'all',
        per_page: 100,
        signal: params?.signal,
      });

      const allCustMap = new Map<string, Customer>();
      firstRes.customers.forEach(c => allCustMap.set(c.id, c));

      const reportedLastPage = firstRes.meta.last_page || 1;

      // Only fetch subsequent pages if the result actually spans more than 1 page
      if (reportedLastPage > 1) {
        let p = 2;
        while (p <= reportedLastPage && p <= 100) {
          try {
            const nextRes = await fetchAdminCustomers({
              segment: 'all',
              page: p,
              per_page: 100,
              signal: params?.signal,
            });
            if (!nextRes.customers || nextRes.customers.length === 0) break;
            let newAdded = 0;
            nextRes.customers.forEach(c => {
              if (!allCustMap.has(c.id)) {
                allCustMap.set(c.id, c);
                newAdded++;
              }
            });
            if (nextRes.customers.length < 100 || newAdded === 0) break;
            p++;
          } catch (err: any) {
            if (err?.name === 'AbortError') return;
            break;
          }
        }
      }

      setCustomers(Array.from(allCustMap.values()));
      setSelectedPosCustomer(prev => (prev && allCustMap.has(prev.id) ? allCustMap.get(prev.id)! : prev));
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setAdminToast({
        message: catalogErrorMessage(err, 'بارگذاری لیست مشتریان از سرور ناموفق بود.'),
        type: 'error',
      });
    }
  }, [isApiConnected, setCustomers]);

  useEffect(() => {
    if (!isApiConnected) return;
    let cancelled = false;
    (async () => {
      try {
        const [, smsRes] = await Promise.all([
          refreshAllCustomers(),
          fetchSmsCampaigns({ per_page: 50 }).catch(() => null),
        ]);
        if (cancelled) return;
        if (smsRes) setSmsCampaigns(smsRes.campaigns);
      } catch (err) {
        if (!cancelled) {
          setAdminToast({
            message: catalogErrorMessage(err, 'بارگذاری داده‌های مدیریت از سرور ناموفق بود.'),
            type: 'error',
          });
        }
      }
      if (!cancelled) {
        await refreshAllOrders();
      }
    })();
    return () => { cancelled = true; };
  }, [isApiConnected, refreshAllCustomers, refreshAllOrders]);

  // --- CRM CUSTOMER SEARCH CONTROLLER (Isolated State, Debounce, RequestSeq & AbortController Race Guard) ---
  useEffect(() => {
    const trimmed = customerSearch.trim();
    const requestId = ++crmSearchRequestIdRef.current;

    // 1. Cancel any in-flight CRM search request
    if (customerSearchAbortControllerRef.current) {
      customerSearchAbortControllerRef.current.abort();
      customerSearchAbortControllerRef.current = null;
    }

    // 2. If search input is cleared, immediately reset search state
    if (!trimmed) {
      setIsCrmSearching(false);
      setCrmSearchResults(null);
      setCrmSearchError(null);
      setCustomerPage(1);
      return;
    }

    // 3. Immediate local search over in-memory customer catalog (zero latency, non-mutating)
    const localMatches = customers.filter(c => customerMatchesSearchQuery(c, trimmed));
    setCrmSearchResults(localMatches);
    setCrmSearchError(null);
    setCustomerPage(1);

    // If API is offline or disconnected, local matches are sufficient
    if (!isApiConnected) {
      setIsCrmSearching(false);
      return;
    }

    // 4. Remote search with AbortController, request sequence ID, and 300ms debounce
    setIsCrmSearching(true);
    const abortController = new AbortController();
    customerSearchAbortControllerRef.current = abortController;

    const timer = window.setTimeout(async () => {
      if (abortController.signal.aborted || requestId !== crmSearchRequestIdRef.current) {
        return;
      }
      try {
        const res = await fetchAdminCustomers({
          search: trimmed,
          segment: customerFilter === 'churn' ? 'churn' : 'all',
          per_page: 100,
          signal: abortController.signal,
        });

        // Guard against stale or aborted responses even if AbortError was not thrown
        if (abortController.signal.aborted || requestId !== crmSearchRequestIdRef.current) {
          return;
        }

        const finalResults = mergeCustomerSearchResults(res.customers, localMatches);
        setCrmSearchResults(finalResults);
        setCrmSearchError(null);
      } catch (err: any) {
        if (
          abortController.signal.aborted ||
          requestId !== crmSearchRequestIdRef.current ||
          err?.name === 'AbortError'
        ) {
          return;
        }
        setCrmSearchError(catalogErrorMessage(err, 'خطا در واکشی نتایج جستجو از سرور.'));
      } finally {
        if (!abortController.signal.aborted && requestId === crmSearchRequestIdRef.current) {
          setIsCrmSearching(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      abortController.abort();
    };
  }, [isApiConnected, customerSearch, customerFilter, customers]);

  // --- POS CUSTOMER SEARCH CONTROLLER (Isolated State, Debounce, RequestSeq & AbortController Race Guard) ---
  useEffect(() => {
    const trimmed = posCustomerSearch.trim();
    const requestId = ++posSearchRequestIdRef.current;

    // 1. Cancel previous in-flight POS search
    if (posSearchAbortControllerRef.current) {
      posSearchAbortControllerRef.current.abort();
      posSearchAbortControllerRef.current = null;
    }

    if (!trimmed) {
      setIsPosCustomerSearching(false);
      setPosServerResults([]);
      setPosSearchError(null);
      return;
    }

    if (!isApiConnected) {
      setIsPosCustomerSearching(false);
      return;
    }

    setIsPosCustomerSearching(true);
    const abortController = new AbortController();
    posSearchAbortControllerRef.current = abortController;

    const timer = window.setTimeout(async () => {
      if (abortController.signal.aborted || requestId !== posSearchRequestIdRef.current) {
        return;
      }
      try {
        const res = await fetchAdminCustomers({
          search: trimmed,
          per_page: 50,
          signal: abortController.signal,
        });

        // Guard against stale or aborted responses even if AbortError was not thrown
        if (abortController.signal.aborted || requestId !== posSearchRequestIdRef.current) {
          return;
        }

        setPosServerResults(res.customers);
        setPosSearchError(null);
      } catch (err: any) {
        if (
          abortController.signal.aborted ||
          requestId !== posSearchRequestIdRef.current ||
          err?.name === 'AbortError'
        ) {
          return;
        }
        setPosSearchError(catalogErrorMessage(err, 'خطا در جستجوی مشتری از سرور.'));
      } finally {
        if (!abortController.signal.aborted && requestId === posSearchRequestIdRef.current) {
          setIsPosCustomerSearching(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      abortController.abort();
    };
  }, [isApiConnected, posCustomerSearch]);

  const isReportsViewActive = activeTab === 'reports' && !isNewTabScreen;

  useEffect(() => {
    if (!isApiConnected || !isReportsViewActive) return;
    let cancelled = false;
    setDashboardApi(null);
    setDashboardApiFailed(false);
    const rangeMap: Record<'all' | 'today' | 'yesterday' | 'last7' | 'last30', string> = {
      all: 'all',
      today: 'today',
      yesterday: 'yesterday',
      last7: '7d',
      last30: '30d',
    };
    const usesSolarDateRange = dashboardDateFilter === 'single_day' || dashboardDateFilter === 'custom';
    const rangeParam = dashboardDateFilter === 'single_day' || dashboardDateFilter === 'custom'
      ? 'custom'
      : rangeMap[dashboardDateFilter];
    const fromParam = dashboardDateFilter === 'single_day'
      ? solarDateToGregorianISO(appliedDashboardSingleDate)
      : dashboardDateFilter === 'custom'
        ? solarDateToGregorianISO(appliedDashboardStartDate)
        : undefined;
    const toParam = dashboardDateFilter === 'single_day'
      ? fromParam
      : dashboardDateFilter === 'custom'
        ? solarDateToGregorianISO(appliedDashboardEndDate)
        : undefined;

    if (usesSolarDateRange && (!fromParam || !toParam)) {
      setDashboardApiFailed(true);
      return;
    }

    (async () => {
      try {
        const data = await fetchAdminDashboard(rangeParam, fromParam ?? undefined, toParam ?? undefined);
        if (!cancelled) setDashboardApi(data);
      } catch {
        if (!cancelled) {
          setDashboardApi(null);
          setDashboardApiFailed(true);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [
    isApiConnected,
    isReportsViewActive,
    dashboardDateFilter,
    appliedDashboardSingleDate,
    appliedDashboardStartDate,
    appliedDashboardEndDate,
  ]);

  const { isLoading: isAddingCategory, execute: handleAddCategory } = useAsyncAction(async () => {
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
  });

  const { isLoading: isRenamingCategory, execute: handleRenameCategory } = useAsyncAction(async (catId: string) => {
    const newName = editingCategoryNameInput.trim();
    const newSortOrder = Number(editingCategorySortOrderInput);
    if (!newName || !Number.isInteger(newSortOrder) || newSortOrder < 0) return;

    if (isApiConnected) {
      const current = categoriesList.find((c) => c.id === catId);
      try {
        const updated = await updateCategory(catId, {
          version: current?.version ?? 1,
          name: newName,
          sort_order: newSortOrder,
        });
        // Add backgroundColor to the updated category locally
        const categoryWithColor: Category = { ...updated, backgroundColor: editingCategoryColorInput };
        if (setCategories) {
          setCategories((prev) => prev.map((c) => (c.id === catId ? categoryWithColor : c)));
        }
        setEditingCategoryId(null);
        setEditingCategoryNameInput('');
        setEditingCategorySortOrderInput('0');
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
      setCategories(prev => prev.map(c => c.id === catId ? { ...c, name: newName, sortOrder: newSortOrder, backgroundColor: editingCategoryColorInput } : c));
    }
    setEditingCategoryId(null);
    setEditingCategoryNameInput('');
    setEditingCategorySortOrderInput('0');
    setEditingCategoryColorInput('');
    setCategoryNotice('دسته‌بندی با موفقیت به‌روزرسانی شد');
    setTimeout(() => setCategoryNotice(null), 3000);
  });

  const { isLoading: isDeletingCategory, execute: handleDeleteCategory } = useAsyncAction(async (catId: string, catName: string) => {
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
      const remaining = categoriesList.filter(c => c.id !== catId && c.name !== catId);
      const fallbackId = remaining.length > 0 ? remaining[0].id : 'roasted';
      setCategories(remaining);

      // Reassign menu items using deleted category to fallback
      setMenuItems(menuPrev => menuPrev.map(item => {
        if (item.category === catId || item.category === catName) {
          return { ...item, category: fallbackId };
        }
        return item;
      }));
    }

    setCategoryNotice(`دسته‌بندی "${catName}" حذف شد`);
    setTimeout(() => setCategoryNotice(null), 3000);
  });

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
  const [customerChurnDays, setCustomerChurnDays] = useState<number>(settings.customerChurnDays ?? 90);
  const [customerChurnMinOrders, setCustomerChurnMinOrders] = useState<number>(settings.customerChurnMinOrders ?? 3);
  const [settingsDisplayMoneyUnit, setSettingsDisplayMoneyUnit] = useState<MoneyUnit>(resolveDisplayMoneyUnit(settings));
  const [settingsSaveSuccess, setSettingsSaveSuccess] = useState(false);

  useEffect(() => {
    setSettingsName(settings.name);
    setSettingsPhone(settings.phone);
    setSettingsAddress(settings.address);
    setSettingsHours(settings.workingHours);
    setSettingsDelivery(settings.deliveryFee);
    setIsStoreOpen(settings.isStoreOpen ?? true);
    setDailyCapacity(settings.dailyCapacity ?? 50);
    setCustomerChurnDays(settings.customerChurnDays ?? 90);
    setCustomerChurnMinOrders(settings.customerChurnMinOrders ?? 3);
    setSettingsDisplayMoneyUnit(resolveDisplayMoneyUnit(settings));
  }, [settings]);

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
  const [editCustGender, setEditCustGender] = useState<'male' | 'female' | ''>('');
  const [editCustCode, setEditCustCode] = useState('');
  const [editCustResetToAuto, setEditCustResetToAuto] = useState(false);
  const [adminNewAddressInput, setAdminNewAddressInput] = useState('');
  const [editCustIsSnappfood, setEditCustIsSnappfood] = useState(false);
  const [editCustNotes, setEditCustNotes] = useState('');
  const [editCustError, setEditCustError] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // --- ORDER EDITING STATE (Modal) ---
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editingOrderLoading, setEditingOrderLoading] = useState<boolean>(false);
  const [editingOrderItems, setEditingOrderItems] = useState<OrderItem[]>([]);
  const [editingOrderDiscountMode, setEditingOrderDiscountMode] = useState<DiscountMode>('amount');
  const [editingOrderDiscount, setEditingOrderDiscount] = useState<number>(0);
  const [editingOrderDiscountInput, setEditingOrderDiscountInput] = useState<string>('0');
  const [editingOrderDiscountPercent, setEditingOrderDiscountPercent] = useState<number>(0);
  const [editingOrderDeliveryFee, setEditingOrderDeliveryFee] = useState<number>(0);
  const [editingOrderDeliveryFeeInput, setEditingOrderDeliveryFeeInput] = useState<string>('0');
  const [editingOrderTax, setEditingOrderTax] = useState<number>(0);
  const [editingOrderPaymentMethod, setEditingOrderPaymentMethod] = useState<'cash' | 'pos' | 'online' | 'card_to_card'>('pos');
  const [editingOrderIsSnappfood, setEditingOrderIsSnappfood] = useState<boolean>(false);
  const [editingOrderStatus, setEditingOrderStatus] = useState<Order['status']>('pending');
  const [editingOrderSearchItem, setEditingOrderSearchItem] = useState('');
  const [editingOrderReason, setEditingOrderReason] = useState('');
  const [editingOrderError, setEditingOrderError] = useState<string | null>(null);
  const [showOrderDeleteConfirm, setShowOrderDeleteConfirm] = useState<boolean>(false);
  const [menuItemToDelete, setMenuItemToDelete] = useState<MenuItem | null>(null);
  const [paymentLinkOrder, setPaymentLinkOrder] = useState<Order | null>(null);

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

  useEffect(() => {
    if (activeTabId !== 'pos-1') {
      setPosDraftRestorePending(false);
      return;
    }
    if (!posDraftRestorePending || !initialPosDraft) return;
    if (activeTabId !== 'pos-1') return;
    // Wait for the server catalog before hydrating IDs into current product names/prices.
    if (menuItems.length === 0 && isApiConnected) return;
    posStateTabIdRef.current = 'pos-1';

    const menuById = new Map<string, MenuItem>(menuItems.map((item): [string, MenuItem] => [item.id, item]));
    const restoredItems: OrderItem[] = [];
    const missingItems: string[] = [];

    for (const draftItem of initialPosDraft.items) {
      const menuItem = menuById.get(draftItem.menuItemId);
      if (!menuItem) {
        missingItems.push(draftItem.menuItemId);
        continue;
      }

      restoredItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: draftItem.quantity,
        unit: menuItem.unit,
      });
    }

    setPosCart(restoredItems);
    if (missingItems.length > 0) {
      setPosDraftRestoreBlocked(true);
      setAdminToast({
        message: 'برخی اقلام پیش‌نویس قبلی در منوی فعلی وجود ندارند؛ سبد را بررسی کنید.',
        type: 'error',
      });
    } else {
      setPosDraftRestoreBlocked(false);
    }
    setPosDraftRestorePending(false);
  }, [initialPosDraft, isApiConnected, menuItems, posDraftRestorePending, activeTabId]);

  useEffect(() => {
    if (!posWorkspaceHydrated || posDraftRestorePending || posDraftRestoreBlocked) return;
    if (activeTab !== 'pos' || isNewTabScreen) return;
    if (applyingPosSnapshotRef.current) return;
    if (posStateTabIdRef.current !== activeTabId) return;

    saveAdminPosDraft(adminUserId, {
      customerId: selectedCustomerId,
      items: posCart.map(({ menuItemId, quantity, options }) => ({ menuItemId, quantity, options })),
      idempotencyKey: posIdempotencyKey,
      paymentMethod: posPaymentMethod,
      isSnappfood: posIsSnappfood,
      deferredSettlement: posDeferredSettlement,
      initialPayment: posDeferredSettlement ? posInitialPayment : 0,
      couponCode: posCouponCode,
      discountMode: posDiscountMode,
      discount: posDiscount,
      discountPercent: posDiscountPercent,
      discountInput: posDiscountInput,
      deliveryType: posDeliveryType,
      deliveryFee: posDeliveryFee,
      packagingType: posPackagingType,
    }, Date.now(), undefined, posDraftInstanceId(activeTabId));
  }, [adminUserId, activeTab, activeTabId, isNewTabScreen, posWorkspaceHydrated, posCart, posDraftRestoreBlocked, posDraftRestorePending, posIdempotencyKey, posPaymentMethod, posIsSnappfood, posDeferredSettlement, posInitialPayment, posCouponCode, posDiscountMode, posDiscount, posDiscountPercent, posDiscountInput, posDeliveryType, posDeliveryFee, posPackagingType, selectedCustomerId]);

  const restoredCustomerLookupRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedCustomerId) {
      restoredCustomerLookupRef.current = null;
      return;
    }
    if (selectedPosCustomerResolved || !isApiConnected) return;
    if (restoredCustomerLookupRef.current === selectedCustomerId) return;

    const customerId = selectedCustomerId;
    restoredCustomerLookupRef.current = customerId;
    let active = true;

    fetchAdminCustomer(customerId)
      .then((customer) => {
        if (!active) return;
        setSelectedPosCustomer(customer);
        setCustomers((previous) => (
          previous.some((item) => item.id === customer.id)
            ? previous.map((item) => (item.id === customer.id ? customer : item))
            : [customer, ...previous]
        ));
      })
      .catch(() => {
        if (active) {
          setAdminToast({
            message: 'بازیابی اطلاعات مشتری پیش‌نویس ناموفق بود؛ مشتری را دوباره جست‌وجو و انتخاب کنید.',
            type: 'error',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [isApiConnected, selectedCustomerId, selectedPosCustomerResolved, setCustomers]);

  // Helper function to recalculate statistics for all customers (demo / offline only)
  const handleRecalculateCustomerStats = (currentOrders: Order[], currentCustomers: Customer[]) => {
    if (isApiConnected) return Array.isArray(currentCustomers) ? currentCustomers : [];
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
      const fallbackOrderValue = customerOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
      const fallbackPaidAmount = customerOrders.reduce(
        (sum, order) => sum + (order.paidAmount ?? (order.paymentStatus === 'paid' ? order.totalAmount : 0)),
        0,
      );
      const fallbackOutstanding = customerOrders.reduce((sum, order) => sum + (order.remainingAmount || 0), 0);
      const financialSummary = cust.financialSummary ?? {
        currency: 'IRT',
        orderCount: customerOrders.length,
        orderValue: fallbackOrderValue,
        paidAmount: fallbackPaidAmount,
        outstandingAmount: fallbackOutstanding,
        legacyPosUnreconciledAmount: 0,
        legacyOnlineUnreconciledAmount: 0,
        legacyUnreconciledAmount: 0,
      };
      return {
        ...cust,
        totalOrders: financialSummary.orderCount,
        totalSpent: financialSummary.paidAmount,
        financialSummary,
      };
    });
  };

  // --- STATE FOR ALL SALES & ORDER HISTORY TAB ---
  const [historyDateFilter, setHistoryDateFilter] = useState<'all' | 'today' | 'yesterday' | 'last7' | 'custom'>('all');
  const [historyStartDate, setHistoryStartDate] = useState(getTehranTodayDate());
  const [historyEndDate, setHistoryEndDate] = useState(getTehranTodayDate());
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>('all');
  const [historyPaymentFilter, setHistoryPaymentFilter] = useState<string>('all');
  const [historyChannelFilter, setHistoryChannelFilter] = useState<'all' | 'snappfood' | 'direct'>('all');
  const [historyPaymentStatusFilter, setHistoryPaymentStatusFilter] = useState<'all' | 'paid' | 'unpaid' | 'pending' | 'failed'>('all');
  const [historyDebtFilter, setHistoryDebtFilter] = useState<'all' | 'open' | 'deferred' | 'paid'>('all');
  const [historyOrderTypeFilter, setHistoryOrderTypeFilter] = useState<'all' | 'normal' | 'preorder'>('all');
  const [historyInvoiceSmsFilter, setHistoryInvoiceSmsFilter] = useState<'all' | 'sent' | 'unsent'>('all');
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyOrdersPage, setHistoryOrdersPage] = useState(1);

  // Per-tab non-POS view state (#269). The hooks above are shared by the
  // visible section; before switching tabs we snapshot the values for the
  // current tab id and afterwards restore the target tab's snapshot (or fresh
  // defaults so a new duplicate tab never inherits another tab's filters).
  const captureSectionViewState = useCallback(() => {
    if (isNewTabScreen || activeTab === 'pos') return;
    let snapshot: AdminSectionViewSnapshot;
    switch (activeTab) {
      case 'customers':
        snapshot = {
          section: 'customers',
          state: {
            sortField: customerSortField,
            sortOrder: customerSortOrder,
            page: customerPage,
            filter: customerFilter,
            search: customerSearch,
          },
        };
        break;
      case 'history':
        snapshot = {
          section: 'history',
          state: {
            dateFilter: historyDateFilter,
            startDate: historyStartDate,
            endDate: historyEndDate,
            statusFilter: historyStatusFilter,
            paymentFilter: historyPaymentFilter,
            channelFilter: historyChannelFilter,
            paymentStatusFilter: historyPaymentStatusFilter,
            debtFilter: historyDebtFilter,
            orderTypeFilter: historyOrderTypeFilter,
            invoiceSmsFilter: historyInvoiceSmsFilter,
            searchQuery: historySearchQuery,
            page: historyOrdersPage,
          },
        };
        break;
      case 'reports':
        snapshot = {
          section: 'reports',
          state: {
            dateFilter: dashboardDateFilter,
            singleDate: dashboardSingleDate,
            startDate: dashboardStartDate,
            endDate: dashboardEndDate,
            appliedSingleDate: appliedDashboardSingleDate,
            appliedStartDate: appliedDashboardStartDate,
            appliedEndDate: appliedDashboardEndDate,
            soldItemsViewMode,
            soldItemsSortBy,
            soldItemsPage,
            dashboardOrdersPage,
          },
        };
        break;
      case 'menu':
        snapshot = {
          section: 'menu',
          state: { search: menuSearch, categoryFilter: selectedCategoryFilter },
        };
        break;
      default:
        return;
    }
    sectionViewInstancesRef.current = setAdminSectionViewState(
      sectionViewInstancesRef.current,
      activeTabId,
      snapshot,
    );
  }, [
    activeTab, activeTabId, isNewTabScreen,
    customerSortField, customerSortOrder, customerPage, customerFilter, customerSearch,
    historyDateFilter, historyStartDate, historyEndDate, historyStatusFilter,
    historyPaymentFilter, historyChannelFilter, historyPaymentStatusFilter,
    historyDebtFilter, historyOrderTypeFilter, historyInvoiceSmsFilter,
    historySearchQuery, historyOrdersPage,
    dashboardDateFilter, dashboardSingleDate, dashboardStartDate, dashboardEndDate,
    appliedDashboardSingleDate, appliedDashboardStartDate, appliedDashboardEndDate,
    soldItemsViewMode, soldItemsSortBy, soldItemsPage, dashboardOrdersPage,
    menuSearch, selectedCategoryFilter,
  ]);

  const restoreSectionViewState = useCallback((tabId: string, section: AdminTab) => {
    if (section === 'pos') return;
    let snapshot = getAdminSectionViewState(sectionViewInstancesRef.current, tabId);
    if (section === 'customers' || section === 'history' || section === 'reports' || section === 'menu') {
      if (!snapshot || snapshot.section !== section) {
        snapshot = createDefaultAdminSectionViewState(section, getTehranTodayDate());
      }
    } else {
      return;
    }
    switch (snapshot.section) {
      case 'customers':
        setCustomerSortField(snapshot.state.sortField);
        setCustomerSortOrder(snapshot.state.sortOrder);
        setCustomerPage(snapshot.state.page);
        setCustomerFilter(snapshot.state.filter);
        setCustomerSearch(snapshot.state.search);
        break;
      case 'history':
        setHistoryDateFilter(snapshot.state.dateFilter);
        setHistoryStartDate(snapshot.state.startDate);
        setHistoryEndDate(snapshot.state.endDate);
        setHistoryStatusFilter(snapshot.state.statusFilter);
        setHistoryPaymentFilter(snapshot.state.paymentFilter);
        setHistoryChannelFilter(snapshot.state.channelFilter);
        setHistoryPaymentStatusFilter(snapshot.state.paymentStatusFilter);
        setHistoryDebtFilter(snapshot.state.debtFilter);
        setHistoryOrderTypeFilter(snapshot.state.orderTypeFilter);
        setHistoryInvoiceSmsFilter(snapshot.state.invoiceSmsFilter);
        setHistorySearchQuery(snapshot.state.searchQuery);
        setHistoryOrdersPage(snapshot.state.page);
        break;
      case 'reports':
        setDashboardDateFilter(snapshot.state.dateFilter);
        setDashboardSingleDate(snapshot.state.singleDate);
        setDashboardStartDate(snapshot.state.startDate);
        setDashboardEndDate(snapshot.state.endDate);
        setAppliedDashboardSingleDate(snapshot.state.appliedSingleDate);
        setAppliedDashboardStartDate(snapshot.state.appliedStartDate);
        setAppliedDashboardEndDate(snapshot.state.appliedEndDate);
        setSoldItemsViewMode(snapshot.state.soldItemsViewMode);
        setSoldItemsSortBy(snapshot.state.soldItemsSortBy);
        setSoldItemsPage(snapshot.state.soldItemsPage);
        setDashboardOrdersPage(snapshot.state.dashboardOrdersPage);
        break;
      case 'menu':
        setMenuSearch(snapshot.state.search);
        setSelectedCategoryFilter(snapshot.state.categoryFilter);
        break;
    }
  }, []);

  useEffect(() => {
    captureSectionViewStateRef.current = captureSectionViewState;
  }, [captureSectionViewState]);

  useEffect(() => {
    restoreSectionViewStateRef.current = restoreSectionViewState;
  }, [restoreSectionViewState]);

  // The admin API returns invoice SMS state (nullable for orders never attempted).
  // Enable the filter whenever connected order data is available, including when
  // no invoice SMS has ever been sent in this store.
  const hasInvoiceSmsData = isApiConnected && orders.length > 0;

  // Computed filtered history orders
  const filteredHistoryOrders = useMemo(() => {
    const res = orders.filter(order => {
      // 1. Text search
      if (historySearchQuery) {
        const query = normalizePersianString(historySearchQuery);
        const nameMatch = normalizePersianString(order.customerName).includes(query);
        const qDigits = query.replace(/\D/g, '');
        const orderPhoneDigits = normalizePhoneForSearch(order.customerPhone);
        const phoneMatch = qDigits && orderPhoneDigits
          ? (orderPhoneDigits.includes(qDigits) || orderPhoneDigits.replace(/^0+/, '').includes(qDigits.replace(/^0+/, '')))
          : false;
        const orderNumMatch = normalizePersianString(order.orderNumber).includes(query);
        const itemsMatch = order.items.some(i => normalizePersianString(i.name).includes(query));
        
        // Find customer and match membershipCode or customerCode (lookup by ID or normalized phone)
        const customer = customers.find(c => 
          (order.customerId && (c.id === order.customerId || String(c.id) === String(order.customerId))) ||
          (order.customerPhone && normalizePhoneForSearch(c.phone) === orderPhoneDigits)
        );
        const membershipCodeMatch =
          (order.membershipCode && normalizePersianString(order.membershipCode).includes(query)) ||
          (customer?.membershipCode && normalizePersianString(customer.membershipCode).includes(query));
        const customerCodeMatch =
          (order.customerCode && normalizePersianString(order.customerCode).includes(query)) ||
          (customer?.customerCode && normalizePersianString(customer.customerCode).includes(query));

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

      // 3.2. Snappfood / Channel filter
      if (historyChannelFilter === 'snappfood' && !order.isSnappfood) {
        return false;
      }
      if (historyChannelFilter === 'direct' && order.isSnappfood) {
        return false;
      }

      // 3.3. Payment status filter
      if (PAYMENT_UI_ENABLED && historyPaymentStatusFilter !== 'all') {
        const normPayStatus = normalizePaymentStatus(order.paymentStatus);
        if (historyPaymentStatusFilter === 'paid' && normPayStatus !== 'paid') return false;
        if (historyPaymentStatusFilter === 'unpaid' && normPayStatus !== 'unpaid') return false;
        if (historyPaymentStatusFilter === 'pending' && normPayStatus !== 'pending' && normPayStatus !== 'processing') return false;
        if (historyPaymentStatusFilter === 'failed' && normPayStatus !== 'failed' && normPayStatus !== 'cancelled' && normPayStatus !== 'expired') return false;
      }

      // 3.4. Debt / settlement filter (uses the same paid/remaining definition as the ledger)
      if (historyDebtFilter !== 'all') {
        const remaining = order.remainingAmount ?? Math.max(0, order.totalAmount - (order.paidAmount ?? 0));
        const isClosed = order.status === 'cancelled' || order.status === 'voided';
        if (historyDebtFilter === 'open' && (isClosed || remaining <= 0)) return false;
        if (historyDebtFilter === 'deferred' && order.settlementTerms !== 'deferred') return false;
        if (historyDebtFilter === 'paid' && (isClosed || remaining > 0)) return false;
      }

      // 3.5. Order Type Filter (Pre-Order vs Instant)
      if (historyOrderTypeFilter === 'preorder' && !order.isPreOrder) {
        return false;
      }
      if (historyOrderTypeFilter === 'normal' && order.isPreOrder) {
        return false;
      }

      // 3.6. Invoice SMS Filter (only active when server/orders provide SMS status data)
      if (hasInvoiceSmsData && historyInvoiceSmsFilter !== 'all') {
        const successfulInvoiceSmsCount = Number(order.invoiceSmsCount ?? 0);
        if (historyInvoiceSmsFilter === 'sent') {
          if (successfulInvoiceSmsCount <= 0) return false;
        } else if (historyInvoiceSmsFilter === 'unsent') {
          // A failed latest attempt can follow an earlier successful send.
          if (successfulInvoiceSmsCount > 0) return false;
        }
      }

      // 4. Date filter
      const orderDate = extractOrderSolarDate(order.createdAt) || order.createdAt.split(' ')[0]; // e.g. "1405/04/24"
      const todayStr = getTehranTodayDate(); // e.g. "1405/04/24"
      
      if (historyDateFilter === 'today') {
        if (orderDate !== todayStr) return false;
      } else if (historyDateFilter === 'yesterday') {
        const yesterday = new Date(Date.now() - 86400000);
        const yesterdayStr = getTehranTodayDate(yesterday);
        if (orderDate !== yesterdayStr) return false;
      } else if (historyDateFilter === 'last7') {
        const last7Days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
          return getTehranTodayDate(d);
        });
        if (!last7Days.includes(orderDate)) return false;
      } else if (historyDateFilter === 'custom') {
        if (historyStartDate && orderDate < historyStartDate) return false;
        if (historyEndDate && orderDate > historyEndDate) return false;
      }

      return true;
    });
    return [...res].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, customers, historyDateFilter, historyStartDate, historyEndDate, historyStatusFilter, historyPaymentFilter, historyChannelFilter, historyPaymentStatusFilter, historyDebtFilter, historyOrderTypeFilter, historyInvoiceSmsFilter, hasInvoiceSmsData, historySearchQuery]);

  // Totals for filtered history orders
  const filteredHistoryTotals = useMemo(() => {
    let totalSales = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalDelivery = 0;
    let totalOutstanding = 0;
    
    filteredHistoryOrders.filter(isValidSale).forEach(o => {
      totalSales += o.totalAmount;
      totalDiscount += o.discount;
      totalTax += o.tax;
      totalDelivery += o.deliveryFee;
      if (o.status !== 'cancelled' && o.status !== 'voided') {
        totalOutstanding += o.remainingAmount ?? Math.max(0, o.totalAmount - (o.paidAmount ?? 0));
      }
    });

    return {
      count: filteredHistoryOrders.length,
      totalSales,
      totalDiscount,
      totalTax,
      totalDelivery,
      totalOutstanding
    };
  }, [filteredHistoryOrders]);

  const isHistoryCoverageIncomplete = useMemo(() => {
    if (!isApiConnected || ordersLoading) return false;
    return ordersFetchFailed || Boolean(serverOrdersMeta && serverOrdersMeta.total > orders.length);
  }, [isApiConnected, ordersLoading, ordersFetchFailed, serverOrdersMeta, orders.length]);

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

    if (DEMO_MODE_ENABLED && initialItems.length === 0) {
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
    setEditingOrderDiscountMode('amount');
    setEditingOrderDiscount(order.discount || 0);
    setEditingOrderDiscountInput(formatInputMoneyValue(order.discount || 0, displayUnit));
    setEditingOrderDiscountPercent(0);
    setEditingOrderDeliveryFee(order.deliveryFee || 0);
    setEditingOrderDeliveryFeeInput(formatInputMoneyValue(order.deliveryFee || 0, displayUnit));
    setEditingOrderTax(order.tax || 0);
    const initialIsSnapp = Boolean(order.isSnappfood);
    setEditingOrderIsSnappfood(initialIsSnapp);
    setEditingOrderPaymentMethod(SNAPFOOD_POS_ENABLED && initialIsSnapp && order.paymentMethod !== 'card_to_card' ? 'online' : order.paymentMethod);
    setEditingOrderStatus(order.status);
    setEditingOrderSearchItem('');
    setEditingOrderReason('');
    setEditingOrderError(null);
    setOrderEditIdempotencyKey(createIdempotencyKey('edit-ord'));
    setShowOrderDeleteConfirm(false);

    // Fetch full order with items from API if connected
    if (order.id && initialItems.length === 0) {
      const cachedItems = orderItemsCacheRef.current.get(order.id);
      if (cachedItems && cachedItems.length > 0) {
        initialItems = [...cachedItems];
        setEditingOrderItems([...cachedItems]);
      }
    }

    if (isApiConnected && order.id) {
      if (initialItems.length === 0) {
        setEditingOrderLoading(true);
      }
      try {
        const fullOrder = await fetchAdminOrder(order.id);
        if (fullOrder) {
          setEditingOrder(fullOrder);
          if (fullOrder.items && fullOrder.items.length > 0) {
            orderItemsCacheRef.current.set(order.id, fullOrder.items);
            setEditingOrderItems([...fullOrder.items]);
          }
          if (fullOrder.discount !== undefined) {
            setEditingOrderDiscount(fullOrder.discount);
            setEditingOrderDiscountInput(formatInputMoneyValue(fullOrder.discount, displayUnit));
          }
          if (fullOrder.deliveryFee !== undefined) {
            setEditingOrderDeliveryFee(fullOrder.deliveryFee);
            setEditingOrderDeliveryFeeInput(formatInputMoneyValue(fullOrder.deliveryFee, displayUnit));
          }
          if (fullOrder.isSnappfood !== undefined) {
            setEditingOrderIsSnappfood(Boolean(fullOrder.isSnappfood));
          }
          if (fullOrder.paymentMethod) {
            setEditingOrderPaymentMethod(fullOrder.paymentMethod);
          }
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

  const { isLoading: editingOrderSaving, execute: handleSaveOrderEdit } = useAsyncAction(async () => {
    if (!editingOrder) return;
    const smartDiscount = parseSmartDiscountInput(editingOrderDiscountInput, displayUnit);
    if (!smartDiscount.ok) {
      setEditingOrderError(`تخفیف نامعتبر: ${smartDiscount.message || 'مقدار تخفیف نامعتبر است.'}`);
      return;
    }
    const rawEditingSubtotal = editingOrderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const resolvedDiscount = resolveOrderDiscountAmount(
      rawEditingSubtotal,
      smartDiscount.mode,
      smartDiscount.amount,
      smartDiscount.percent,
    );

    const deliveryCheck = validateMoneyInput(editingOrderDeliveryFeeInput, displayUnit, { allowEmptyAsZero: true });
    if (!deliveryCheck.ok) {
      setEditingOrderError(`هزینه ارسال نامعتبر: ${deliveryCheck.message}`);
      return;
    }
    const resolvedDeliveryFee = deliveryCheck.apiAmount;
    const isLegacySnappfoodPayment = Boolean(editingOrder.isSnappfood && editingOrder.paymentMethod === 'card_to_card');
    // Source classification and payment method are separate facts on an existing invoice.
    const effectivePaymentMethod: Order['paymentMethod'] = editingOrderPaymentMethod;
    const reasonValidation = validateInvoiceEditReason(editingOrderReason);
    const reason = reasonValidation.ok ? reasonValidation.value : '';
    const editChangeSet = getInvoiceEditChangeSet({
      currentItems: (editingOrder.items || []).map((item) => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        price: item.price,
      })),
      nextItems: editingOrderItems.map((item) => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        price: item.price,
      })),
      currentDiscount: editingOrder.discount || 0,
      nextDiscount: resolvedDiscount,
      currentDeliveryFee: editingOrder.deliveryFee || 0,
      nextDeliveryFee: resolvedDeliveryFee,
      currentPaymentMethod: editingOrder.paymentMethod,
      nextPaymentMethod: effectivePaymentMethod,
      currentIsSnappfood: Boolean(editingOrder.isSnappfood),
      nextIsSnappfood: editingOrderIsSnappfood,
      includeSnappfood: SNAPFOOD_POS_ENABLED,
      paymentReconciliationRequired: Boolean(editingOrder.paymentReconciliationRequired),
      isLegacySnappfoodPayment,
    });
    const {
      itemsChanged,
      discountChanged,
      deliveryFeeChanged,
      isSnappChanged,
      shouldSendPaymentMethod,
      financialChanged,
      contentChanged,
    } = editChangeSet;
    const statusChanged = editingOrderStatus !== editingOrder.status
      && (editingOrderStatus === 'confirmed' || editingOrderStatus === 'completed' || editingOrderStatus === 'cancelled');

    if (isApiConnected) {
      const lockedPaid = editingOrder.status === 'completed' && editingOrder.paymentStatus === 'paid';
      const explicitlyBlocked = editingOrder.invoiceEditable === false;
      if ((lockedPaid || explicitlyBlocked) && financialChanged) {
        setEditingOrderError(
          lockedPaid
            ? 'اطلاعات غیرمالی این فاکتور قابل اصلاح است؛ تغییر اقلام و مبلغ پس از تسویه باید از مسیر تعدیل مالی ثبت شود.'
            : 'اصلاح مالی این فاکتور در وضعیت فعلی مجاز نیست؛ اطلاعات غیرمالی را می‌توانید جداگانه اصلاح کنید.',
        );
        return;
      }
      if (contentChanged && reasonValidation.ok === false) {
        setEditingOrderError(reasonValidation.message);
        return;
      }
      if (editingOrderItems.length === 0 && contentChanged) {
        setEditingOrderError('فاکتور باید حداقل یک قلم کالا داشته باشد.');
        return;
      }

      setEditingOrderError(null);
      try {
        let persisted = editingOrder;
        if (contentChanged) {
          persisted = await patchAdminOrder(editingOrder.id, {
            version: editingOrder.version ?? 1,
            reason,
            ...(discountChanged ? { manual_discount: resolvedDiscount } : {}),
            ...(deliveryFeeChanged ? { delivery_fee: resolvedDeliveryFee } : {}),
            ...(shouldSendPaymentMethod ? { payment_method: effectivePaymentMethod } : {}),
            ...(SNAPFOOD_POS_ENABLED && isSnappChanged ? { is_snappfood: editingOrderIsSnappfood } : {}),
            ...(itemsChanged ? {
              items: editingOrderItems.map((item) => ({
                menu_item_id: Number(item.menuItemId),
                quantity: item.quantity,
                unit_price: item.price,
              })),
            } : {}),
          });
          if (SNAPFOOD_POS_ENABLED) {
            persisted.isSnappfood = editingOrderIsSnappfood;
          }
        }

        if (statusChanged) {
          persisted = await transitionAdminOrder(editingOrder.id, editingOrderStatus, reason || undefined);
        }

        recordLocalMutation();
        setOrders((prev) => prev.map((o) => (o.id === editingOrder.id ? persisted : o)));
        const targetCustomerId = persisted.customerId || editingOrder.customerId;
        if (targetCustomerId) {
          try {
            const freshCustomer = await fetchAdminCustomer(targetCustomerId);
            setCustomers((prev) => prev.map((c) => (c.id === freshCustomer.id ? freshCustomer : c)));
            setSelectedPosCustomer((prev) => (prev && prev.id === freshCustomer.id ? freshCustomer : prev));
            setSelectedCustomerDetail((prev) => (prev && prev.id === freshCustomer.id ? freshCustomer : prev));
          } catch {
            // Keep previous stats silently if customer refetch fails.
          }
        }
        setOrderEditIdempotencyKey(createIdempotencyKey('edit-ord'));
        setEditingOrder(null);
        setAdminToast({ message: 'تغییرات فاکتور روی سرور ذخیره شد.', type: 'success' });
      } catch (err) {
        const invoiceEditError = getInvoiceEditErrorMessage(err);
        setEditingOrderError(invoiceEditError ?? catalogErrorMessage(err, 'ذخیره تغییرات سفارش ناموفق بود.'));
      }
      return;
    }

    const updatedOrders = orders.map(o => {
      if (o.id === editingOrder.id) {
        return {
          ...o,
          items: editingOrderItems,
          subtotal: editingOrderSubtotal,
          discount: resolvedDiscount,
          tax: editingOrderCalculatedTax,
          deliveryFee: resolvedDeliveryFee,
          totalAmount: editingOrderCalculatedTotal,
          paymentMethod: effectivePaymentMethod,
          ...(SNAPFOOD_POS_ENABLED ? { isSnappfood: editingOrderIsSnappfood } : {}),
          status: editingOrderStatus
        };
      }
      return o;
    });
    const updatedCustomers = handleRecalculateCustomerStats(updatedOrders, customers);
    setCustomers(updatedCustomers);
    setSelectedPosCustomer(prev => {
      if (!prev) return null;
      return updatedCustomers.find(c => c.id === prev.id) ?? prev;
    });
    recordLocalMutation();
    setOrders(updatedOrders);
    if (selectedCustomerDetail) {
      setSelectedCustomerDetail(updatedCustomers.find(c => c.id === selectedCustomerDetail.id) || null);
    }
    setOrderEditIdempotencyKey(createIdempotencyKey('edit-ord'));
    setEditingOrder(null);
  });

  // Preserve the exact request flag for a restored draft so its idempotency
  // payload remains stable. Re-derive it when the operator changes customers.
  const restoredPosCustomerIdRef = useRef<string | null>(initialPosDraft?.customerId ?? null);
  useEffect(() => {
    if (restoredPosCustomerIdRef.current && restoredPosCustomerIdRef.current === selectedCustomerId) {
      return;
    }
    restoredPosCustomerIdRef.current = null;

    if (!SNAPFOOD_POS_ENABLED) {
      setPosIsSnappfood(false);
      return;
    }
    if (selectedPosCustomerResolved) {
      setPosIsSnappfood(Boolean(selectedPosCustomerResolved.source === 'snappfood' || selectedPosCustomerResolved.isSnappfood));
    } else {
      setPosIsSnappfood(false);
    }
  }, [selectedCustomerId, selectedPosCustomerResolved]);

  // Sync editingCustomer state only when the edit modal opens or editing customer ID changes
  const lastEditingCustomerIdRef = useRef<string | null>(null);
  useEffect(() => {
    const currentId = editingCustomer ? editingCustomer.id : null;
    if (currentId && currentId !== lastEditingCustomerIdRef.current) {
      setEditCustName(editingCustomer.name || '');
      setEditCustPhone(editingCustomer.phone || '');
      setEditCustAddress(editingCustomer.address || '');
      setEditCustAddresses(editingCustomer.addresses || []);
      setEditCustBirthDate(editingCustomer.birthDate || '');
      setEditCustGender(editingCustomer.gender === 'male' || editingCustomer.gender === 'female' ? editingCustomer.gender : '');
      setEditCustCode(formatNumericIdentifier(editingCustomer.customerCode || editingCustomer.membershipCode) || '');
      setEditCustIsSnappfood(editingCustomer.source === 'snappfood' || Boolean(editingCustomer.isSnappfood));
      setEditCustNotes(editingCustomer.notes || '');
      setEditCustError(null);
      setEditCustResetToAuto(false);
      setAdminNewAddressInput('');
    }
    lastEditingCustomerIdRef.current = currentId;
  }, [editingCustomer?.id]);

  // Snappfood is paid by the platform at order time, so POS uses the Online classification.
  useEffect(() => {
    if (SNAPFOOD_POS_ENABLED && posIsSnappfood) {
      if (posPaymentMethod !== 'online') setPosPaymentMethod('online');
      return;
    }
    if (!posIsSnappfood && posPaymentMethod === 'card_to_card') setPosPaymentMethod('pos');
  }, [posIsSnappfood, posPaymentMethod]);

  // Keep historical Snappfood Card-to-Card rows untouched; new/known Snappfood orders use Online.
  // Existing invoice source and payment method remain independent while editing.

  const fetchSingleOrderItemsWithCache = useCallback(async (orderId: string): Promise<OrderItem[] | null> => {
    if (!orderId || !isApiConnected) return null;

    // 1. Check in-memory cache
    const cached = orderItemsCacheRef.current.get(orderId);
    if (cached && cached.length > 0) {
      return cached;
    }

    // 2. Check in-flight promise to avoid duplicate concurrent calls
    const inFlight = inFlightOrderFetchesRef.current.get(orderId);
    if (inFlight) {
      return inFlight;
    }

    // 3. Mark as loading
    setLoadingCustomerOrderIds(prev => ({ ...prev, [orderId]: true }));

    const fetchPromise = (async () => {
      try {
        const fullOrder = await fetchAdminOrder(orderId);
        if (fullOrder && fullOrder.items && fullOrder.items.length > 0) {
          orderItemsCacheRef.current.set(orderId, fullOrder.items);
          setOrders(prev => prev.map(item => item.id === orderId ? { ...item, ...fullOrder, items: fullOrder.items } : item));
          return fullOrder.items;
        }
        return null;
      } catch (err) {
        console.error(`Failed to fetch items for order ${orderId}:`, err);
        return null;
      } finally {
        inFlightOrderFetchesRef.current.delete(orderId);
        setLoadingCustomerOrderIds(prev => ({ ...prev, [orderId]: false }));
        attemptedOrderFetchIds.current.add(orderId);
      }
    })();

    inFlightOrderFetchesRef.current.set(orderId, fetchPromise);
    return fetchPromise;
  }, [isApiConnected]);

  const handleOpenInvoice = async (order: Order) => {
    let targetOrder = order;
    if (!targetOrder.items || targetOrder.items.length === 0) {
      const cachedFromRef = order.id ? orderItemsCacheRef.current.get(order.id) : undefined;
      const cached = orders.find(o => o.id === order.id || o.orderNumber === order.orderNumber);
      if (cachedFromRef && cachedFromRef.length > 0) {
        targetOrder = { ...targetOrder, items: cachedFromRef };
      } else if (cached && cached.items && cached.items.length > 0) {
        targetOrder = { ...targetOrder, items: cached.items };
      } else if (DEMO_MODE_ENABLED) {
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

    if (isApiConnected && order.id) {
      try {
        const fullOrder = await fetchAdminOrder(order.id);
        const merged: Order = {
          ...targetOrder,
          ...fullOrder,
          items: fullOrder.items && fullOrder.items.length > 0 ? fullOrder.items : targetOrder.items,
        };
        setSelectedInvoiceOrder(prev => (prev && prev.id === order.id ? merged : prev));
        setOrders(prev => prev.map(o => (o.id === order.id ? { ...o, ...merged } : o)));
      } catch (err) {
        console.error('Failed to fetch order for invoice preview:', err);
      }
    }
  };

  const fetchOrderItemsForCustomer = async (customer: Customer) => {
    if (!customer) return;
    const custId = customer.id;

    // 1. Instant hydration from localStorage `otragh_orders` if available (demo mode only)
    if (DEMO_MODE_ENABLED) {
      try {
        const raw = localStorage.getItem('otragh_orders');
        if (raw) {
          const parsed: Order[] = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setOrders(prev => {
              let changed = false;
              const updated = prev.map(o => {
                const belongs = orderBelongsToCustomer(o, customer);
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
    }

    // 2. Fetch customer orders list if connected via API
    if (isApiConnected) {
      const allCustOrders: Order[] = [];
      if (custId) {
        try {
          let p = 1;
          while (true) {
            const custOrdersRes = await fetchAdminOrders({ customer_id: custId, page: p, per_page: 100 });
            if (!custOrdersRes.orders || custOrdersRes.orders.length === 0) break;

            // Strict client-side verification: id match first, normalized phone fallback
            const strictlyCustomerOrders = custOrdersRes.orders.filter(
              o => orderBelongsToCustomer(o, customer),
            );
            allCustOrders.push(...strictlyCustomerOrders);

            const lastPage = custOrdersRes.meta.last_page || 1;
            if (p >= lastPage || custOrdersRes.orders.length < 100 || p >= 50) break;
            p++;
          }
        } catch {
          // ignore network failure, fallback to existing orders in memory
        }
      }

      // 3. Merge fetched customer orders and hydrate from memory cache first (0 network calls)
      const mergedOrders = mergeCustomerOrdersAndHydrateCache(
        orders,
        allCustOrders,
        customer,
        orderItemsCacheRef.current,
      );
      if (allCustOrders.length > 0 || mergedOrders !== orders) {
        setOrders(prev => mergeCustomerOrdersAndHydrateCache(
          prev,
          allCustOrders,
          customer,
          orderItemsCacheRef.current,
        ));
      }

      // 4. Fetch items only for visible orders (first 10) lacking items from the merged list, concurrency <= 4
      const custOrders = mergedOrders.filter(o => orderBelongsToCustomer(o, customer));
      const needFetch = custOrders
        .filter(o => o.id && (!o.items || o.items.length === 0) && !orderItemsCacheRef.current.has(o.id) && !attemptedOrderFetchIds.current.has(o.id))
        .slice(0, 10);

      if (needFetch.length === 0) return;

      // Queue runner with maximum 4 parallel requests
      const queue = [...needFetch];
      let activeRequests = 0;
      await new Promise<void>((resolve) => {
        const runNext = () => {
          if (queue.length === 0 && activeRequests === 0) {
            return resolve();
          }
          while (queue.length > 0 && activeRequests < 4) {
            const targetOrder = queue.shift()!;
            activeRequests++;
            fetchSingleOrderItemsWithCache(targetOrder.id).finally(() => {
              activeRequests--;
              runNext();
            });
          }
        };
        runNext();
      });
    }
  };

  const handleFetchSingleOrderItems = async (orderId: string) => {
    if (!isApiConnected || !orderId) return;
    attemptedOrderFetchIds.current.delete(orderId);
    await fetchSingleOrderItemsWithCache(orderId);
  };

  const handleOpenCustomerDetail = (cust: Customer) => {
    setSelectedCustomerDetail(cust);
    setIsEditingCustomer(false);
    if (!isApiConnected) return;
    void fetchAdminCustomer(cust.id)
      .then((full) => {
        setSelectedCustomerDetail(full);
        setCustomers((prev) => prev.map((row) => (row.id === full.id ? { ...row, ...full } : row)));
        setSelectedPosCustomer((prev) => (prev && prev.id === full.id ? { ...prev, ...full } : prev));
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

  const effectiveEditingOrderDiscount = useMemo(() => {
    const rawSubtotal = editingOrderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return resolveOrderDiscountAmount(
      rawSubtotal,
      editingOrderDiscountMode,
      editingOrderDiscount,
      editingOrderDiscountPercent,
    );
  }, [editingOrderItems, editingOrderDiscountMode, editingOrderDiscount, editingOrderDiscountPercent]);

  const { subtotal: editingOrderSubtotal, tax: editingOrderCalculatedTax, total: editingOrderCalculatedTotal } = useMemo(() => {
    return calculateOrderTotals(
      editingOrderItems,
      effectiveEditingOrderDiscount,
      settings.taxPercent,
      editingOrderItems.length > 0 ? editingOrderDeliveryFee : 0
    );
  }, [editingOrderItems, effectiveEditingOrderDiscount, settings.taxPercent, editingOrderDeliveryFee]);

  // Function to dynamically update order statuses & send simulated SMS updates
  const handleUpdateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (targetOrder && newStatus === 'confirmed') {
      // Trigger simulated SMS notification only on confirmation (ASCII digits on separate line for linkifier compatibility)
      const normalizedStorePhone = convertPersianDigitsToEnglish(settings.phone || '').trim();
      const smsContent = `مشتری گرامی ${targetOrder.customerName}، سفارش شما به شماره فاکتور ${targetOrder.orderNumber} تایید شد و در حال آماده‌سازی است. تخمین تحویل: ۴۵ دقیقه.\nباتشکر، مرغ بریان اتراق ساری\nتلفن تماس:\n${normalizedStorePhone}`;
      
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
        recordLocalMutation();
        setOrders(prev => prev.map(o => (o.id === orderId ? updated : o)));
      } catch (err) {
        alert(catalogErrorMessage(err, 'تغییر وضعیت سفارش ناموفق بود.'));
      }
      return;
    }

    if (!DEMO_MODE_ENABLED) {
      alert('ارتباط با سرور برقرار نیست. امکان تغییر وضعیت سفارش وجود ندارد.');
      return;
    }

    recordLocalMutation();
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return { ...o, status: newStatus };
      }
      return o;
    }));
  };

  const handleVoidOrder = async (order: Order) => {
    if (order.status === 'voided') return;
    if (!confirm(`فاکتور شماره ${order.orderNumber} باطل شود؟ سوابق آن حذف نخواهد شد. توجه: ابطال فاکتور به معنی برگشت وجه نیست و هیچ پولی به مشتری منتقل نمی‌کند. در صورت انجام برگشت واقعی وجه، سند آن باید جداگانه در بخش «برگشت وجه واقعی» ثبت شود.`)) return;

    try {
      recordLocalMutation();
      if (isApiConnected) {
        const voided = await voidAdminOrder(order.id, 'voided_by_admin');
        setOrders(prev => prev.map(current => (current.id === order.id ? voided : current)));
      } else if (DEMO_MODE_ENABLED) {
        setOrders(prev => prev.map(current => (current.id === order.id ? { ...current, status: 'voided' } : current)));
      } else {
        alert('ارتباط با سرور برقرار نیست. امکان ابطال فاکتور وجود ندارد.');
        return;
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
    const reordered: OrderItem[] = [];
    for (const item of sourceOrder.items) {
      if ((item.unrestorableOptionsCount ?? 0) > 0) {
        unavailable.push(`${item.name} (گزینه‌های قدیمی قابل بازیابی نیستند)`);
        continue;
      }
      let menuItem = menuItems.find((candidate) => candidate.id === item.menuItemId);
      let currentOptions = item.options ?? [];
      if (isApiConnected) {
        try {
          // The paginated Admin catalog may not contain an older invoice item.
          // Hydrate by ID before deciding it is unavailable; the current server
          // detail, not the current page's local collection, is authoritative.
          const currentItem = await fetchAdminMenuItemDetails(item.menuItemId);
          menuItem = mapApiMenuItem(currentItem);
          if (!menuItem.isAvailable || (menuItem.dailyStock !== undefined && menuItem.dailyStock <= 0)) {
            unavailable.push(`${item.name} (کالا دیگر قابل فروش نیست یا موجودی ندارد)`);
            continue;
          }
          const reconciled = reconcileReorderOptionSelection(
            currentOptions.map((option) => ({ optionId: option.optionId, valueId: option.valueId })),
            currentItem.option_groups,
          );
          if (reconciled.errors.length > 0) {
            unavailable.push(`${item.name} (گزینه‌ها تغییر کرده یا دیگر قابل انتخاب نیستند)`);
            continue;
          }
          currentOptions = reconciled.options;
        } catch {
          unavailable.push(`${item.name} (اعتبارسنجی کالای فعلی از سرور ناموفق بود)`);
          continue;
        }
      } else {
        if (!menuItem || !menuItem.isAvailable || (menuItem.dailyStock !== undefined && menuItem.dailyStock <= 0)) {
          unavailable.push(item.name);
          continue;
        }
        if (currentOptions.length > 0) {
          unavailable.push(`${item.name} (اعتبارسنجی گزینه‌ها در حالت آفلاین ممکن نیست)`);
          continue;
        }
      }

      const quantity = item.quantity;
      if (menuItem.dailyStock !== undefined && menuItem.dailyStock < item.quantity) {
        unavailable.push(`${item.name} (موجودی کافی برای تعداد سفارش مبنا وجود ندارد)`);
        continue;
      }
      const optionDelta = currentOptions.reduce((sum, option) => sum + option.priceDelta, 0);
      reordered.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price + optionDelta,
        quantity,
        unit: menuItem.unit,
        options: currentOptions,
      });
    }

    if (unavailable.length > 0) {
      alert(
        `ثبت مجدد سفارش «${sourceOrder.orderNumber}» متوقف شد تا پیش‌نویس ناقص ساخته نشود. اقلام/گزینه‌های نیازمند بررسی: ${unavailable.join('، ')}. ابتدا کالا یا گزینه جایگزین را در POS انتخاب کنید و سپس فاکتور جدید بسازید.`,
      );
      return;
    }

    if (reordered.length === 0) {
      alert(`هیچ‌یک از اقلام سفارش «${sourceOrder.orderNumber}» در حال حاضر قابل سفارش نیست.`);
      return;
    }

    const reorderContext = buildAdminReorderContext(sourceOrder);
    if (!reorderContext.fulfillmentRestorable) {
      alert('نوع تحویل یا بسته‌بندی این فاکتور از اطلاعات فعلی سرور قابل بازیابی نیست. برای جلوگیری از ثبت سفارش با تنظیمات اشتباه، سفارش مجدد متوقف شد.');
      return;
    }
    if (reorderContext.unsupportedContextFields.length > 0) {
      const fields = reorderContext.unsupportedContextFields.map((field) =>
        field === 'schedule' ? 'تاریخ/بازه تحویل' : 'یادداشت سفارش',
      );
      alert(`POS فعلی امکان بازیابی ${fields.join(' و ')} را ندارد. برای جلوگیری از حذف خاموش اطلاعات سفارش مبنا، سفارش مجدد متوقف شد.`);
      return;
    }
    let reorderCust = customers.find((customer) => customer.id === reorderContext.customerId) ?? null;
    if (!reorderCust && isApiConnected) {
      try {
        // Customer collections are paginated; a valid source-order customer may
        // not be present in the currently loaded page. Hydrate by ID before
        // creating the new draft rather than silently losing customer context.
        reorderCust = await fetchAdminCustomer(reorderContext.customerId);
      } catch (err) {
        alert(catalogErrorMessage(err, 'دریافت اطلاعات مشتری سفارش مبنا ناموفق بود؛ سفارش مجدد متوقف شد.'));
        return;
      }
    }
    if (!reorderCust) {
      alert('مشتری سفارش مبنا در داده‌های فعلی قابل بازیابی نیست؛ سفارش مجدد متوقف شد.');
      return;
    }
    if (reorderCust.archivedAt) {
      alert('مشتری سفارش مبنا بایگانی شده و برای ثبت فاکتور جدید مجاز نیست. ابتدا مشتری فعال و مجاز دیگری را در POS انتخاب کنید.');
      return;
    }
    if (reorderContext.deliveryType === 'delivery' && !sourceOrder.customerAddress.trim()) {
      alert('نشانی تحویل سفارش مبنا قابل بازیابی نیست؛ سفارش مجدد متوقف شد.');
      return;
    }
    const reorderCustomer = reorderContext.deliveryType === 'delivery'
      ? { ...reorderCust, address: sourceOrder.customerAddress }
      : reorderCust;

    // Mark initial POS hydration complete before switching tabs. If this is the
    // first POS tab opened after a reload, the initial-hydration effect otherwise
    // runs after this handler and restores the empty destination draft over the
    // reorder state we are about to apply.
    initialPosWorkspaceHydratedRef.current = true;
    setPosWorkspaceHydrated(true);
    // Reorder replaces the destination draft; clear any stale restore warning
    // or pending guard from the previous workspace snapshot.
    setPosDraftRestorePending(false);
    setPosDraftRestoreBlocked(false);

    // Restore the destination workspace first; the new reorder state below must
    // win over any prior draft stored in that tab.
    focusAdminBrowserTab('pos');

    setSelectedCustomerId(reorderContext.customerId);
    setSelectedPosCustomer(reorderCustomer);
    setPosCart(reordered);
    setPosDiscountMode('amount');
    setPosDiscount(0);
    setPosDiscountInput('');
    setPosDiscountError(null);
    setPosDiscountPercent(0);
    const preserveSnappfood = reorderContext.isSnappfood && SNAPFOOD_POS_ENABLED;
    // A reissued invoice is a new transaction: never inherit the old tender.
    // Start unpaid and require the operator to choose/confirm a new settlement.
    setPosPaymentMethod(preserveSnappfood ? 'online' : 'pos');
    setPosDeferredSettlement(!preserveSnappfood);
    setPosInitialPayment(0);
    setPosInitialPaymentInput('');
    setPosInitialPaymentError(null);
    setPosIsSnappfood(preserveSnappfood);
    // Discounts/coupons must be revalidated for the new invoice; never copy the old financial adjustment.
    setPosCouponCode('');
    setPosCouponCheck({ code: '', status: 'idle', discountAmount: 0, reason: '' });
    setPosCustomerActiveDiscount(null);
    setPosDeliveryType(reorderContext.deliveryType);
    // Reorders are new transactions: use the current store delivery-fee default,
    // never the historical fee from the cancelled/voided source invoice.
    const currentDeliveryFee = reorderContext.deliveryType === 'delivery'
      ? Math.max(0, Number.isFinite(settings.deliveryFee) ? settings.deliveryFee : 0)
      : 0;
    setPosDeliveryFee(currentDeliveryFee);
    setPosDeliveryFeeInput(formatInputMoneyValue(currentDeliveryFee, displayUnit));
    setPosDeliveryFeeError(null);
    setPosPackagingType(reorderContext.packagingType);
    setPosIdempotencyKey(createIdempotencyKey('pos'));

    const reorderNotices = [
      'پیش‌نویس فاکتور جدید آماده شد. پرداخت، دریافت، تخصیص و تخفیف‌های فاکتور قبلی منتقل نشده‌اند؛ تسویه را دوباره تأیید کنید و قیمت گزینه‌ها هنگام ثبت از منوی جاری محاسبه می‌شود.',
    ];
    if (reorderContext.deliveryType === 'delivery') {
      reorderNotices.push('هزینه ارسال از نرخ پیش‌فرض فعلی فروشگاه بارگذاری شده است؛ پیش از صدور فاکتور آن را بررسی و در صورت نیاز اصلاح کنید.');
    }
    alert(reorderNotices.join('\n'));
  };

  // Today's EOD data calculated from active in-memory orders
  const todayEODData = useMemo(() => {
    return computeDailyReportData(getTehranTodayDate(), orders);
  }, [orders]);

  // EOD date selection states
  const [eodDateInput, setEodDateInput] = useState<string>(() => getTehranTodayDate());
  const [eodEffectiveDate, setEodEffectiveDate] = useState<string>(() => getTehranTodayDate());
  const [eodDateError, setEodDateError] = useState<string | null>(null);

  // Unified EOD data calculated directly from in-memory orders for the effective date
  const activeEODData = useMemo(() => {
    return computeDailyReportData(eodEffectiveDate, orders);
  }, [orders, eodEffectiveDate]);

  // If order coverage from server is incomplete, show user-friendly message
  const eodIncompleteMessage = useMemo(() => {
    if (isHistoryCoverageIncomplete) {
      return 'بارگذاری کامل سفارش‌ها انجام نشد. صفحه را دوباره بارگذاری کن.';
    }
    return null;
  }, [isHistoryCoverageIncomplete]);

  const handleEodDateChange = (val: string) => {
    setEodDateInput(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setEodDateError('لطفاً تاریخ گزارش را وارد کنید.');
      return;
    }
    const normalized = normalizeSolarDate(trimmed);
    if (!normalized) {
      setEodDateError('فرمت تاریخ نامعتبر است (مثال: ۱۴۰۵/۰۴/۱۶).');
      return;
    }
    const todayNorm = getTehranTodayDate();
    if (normalized > todayNorm) {
      setEodDateError('تاریخ گزارش نمی‌تواند در آینده باشد.');
      return;
    }
    setEodDateError(null);
    setEodEffectiveDate(normalized);
  };

  const handleOpenEODModal = () => {
    const today = getTehranTodayDate();
    setEodDateInput(today);
    setEodEffectiveDate(today);
    setEodDateError(null);
    setShowEODModal(true);
    if (isApiConnected) {
      refreshAllOrders();
    }
  };

  // --- COMPUTED STATS ---
  const localStats = useMemo(() => {
    const filteredOrders = filterOrdersByDashboardRange<Order>(orders, dashboardDateFilter, {
      singleDate: appliedDashboardSingleDate,
      startDate: appliedDashboardStartDate,
      endDate: appliedDashboardEndDate,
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

    const salesCardToCard = validSaleOrders
      .filter(o => o.paymentMethod === 'card_to_card')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const totalOrdersCount = dashboardDateFilter === 'all' ? orders.length : filteredOrders.length;
    const completedOrdersCount = validSaleOrders.filter(o => o.status === 'completed').length;
    const pendingOrdersCount = filteredOrders.filter(o => o.status === 'pending' || o.status === 'confirmed').length;
    const totalCustomersCount = dashboardDateFilter === 'all' 
      ? customers.length 
      : customers.filter(c => validSaleOrders.some(o => o.customerId === c.id || o.customerPhone === c.phone)).length;

    const aggregated = aggregateSoldMenuItems(validSaleOrders, menuItems);
    const sortedItems = [...aggregated].sort((a, b) =>
      soldItemsSortBy === 'revenue'
        ? (b.revenue - a.revenue || b.quantity - a.quantity)
        : (b.quantity - a.quantity || b.revenue - a.revenue),
    );

    const validSaleOrdersCount = validSaleOrders.length;

    return {
      totalSales,
      salesCash,
      salesPOS,
      salesOnline,
      salesCardToCard,
      totalOrdersCount,
      validSaleOrdersCount,
      completedOrdersCount,
      pendingOrdersCount,
      totalCustomersCount,
      averageTicket: totalOrdersCount > 0 ? Math.round(totalSales / totalOrdersCount) : 0,
      topItems: sortedItems,
      completedSalesTotal: 0,
      openReceivables: 0,
      legacyUnreconciled: 0,
      hasServerFinanceBreakdown: false,
      filteredOrders
    };
  }, [orders, customers, menuItems, dashboardDateFilter, appliedDashboardSingleDate, appliedDashboardStartDate, appliedDashboardEndDate, soldItemsSortBy]);

  const stats = useMemo(() => {
    if (!dashboardApi) return localStats;

    const apiSales = dashboardApi.sales?.total_amount ?? 0;
    const apiOrders = dashboardApi.sales?.orders_count ?? 0;
    const fallbackApiItems = (dashboardApi.top_items || []).map((t) => ({
      menuItemId: String(t.menu_item_id ?? t.name),
      name: t.name,
      quantity: t.quantity,
      revenue: t.revenue,
      unit: t.unit,
    })).sort((a, b) =>
      soldItemsSortBy === 'revenue'
        ? (b.revenue - a.revenue || b.quantity - a.quantity)
        : (b.quantity - a.quantity || b.revenue - a.revenue),
    );

    return {
      ...localStats,
      totalSales: apiSales,
      totalOrdersCount: apiOrders,
      // Collected totals combine direct Payment events and manual receipt events
      // by actual tender/event date; orphan legacy rows remain unclassified.
      salesCash: dashboardApi.payments?.by_method?.cash ?? 0,
      salesPOS: dashboardApi.payments?.by_method?.pos ?? 0,
      salesOnline: dashboardApi.payments?.by_method?.online ?? 0,
      salesCardToCard: dashboardApi.payments?.by_method?.card_to_card ?? 0,
      salesUnclassified: dashboardApi.payments?.by_method?.unclassified ?? 0,
      totalCollected: dashboardApi.payments?.paid_amount ?? localStats.totalSales,
      completedOrdersCount: dashboardApi.orders?.completed_count ?? 0,
      pendingOrdersCount: dashboardApi.orders?.pending_count ?? 0,
      averageTicket: dashboardApi.sales?.average_ticket ?? 0,
      totalCustomersCount: dashboardApi.customers?.new_count ?? 0,
      topItems: fallbackApiItems,
      completedSalesTotal: dashboardApi.sales?.completed_total_amount ?? 0,
      openReceivables: dashboardApi.receivables?.open_amount ?? 0,
      legacyUnreconciled: dashboardApi.receivables?.legacy_unreconciled_amount ?? 0,
      hasServerFinanceBreakdown: true,
    };
  }, [dashboardApi, localStats, soldItemsSortBy]);

  useEffect(() => {
    setSoldItemsPage(1);
  }, [
    soldItemsViewMode,
    soldItemsSortBy,
    dashboardDateFilter,
    appliedDashboardSingleDate,
    appliedDashboardStartDate,
    appliedDashboardEndDate,
  ]);

  const filteredFeedbacks = useMemo(() => orders
    .filter((order) => order.rating)
    .filter((order) => {
      if (feedbackStarFilter === 'low') return (order.rating || 0) <= 3;
      if (feedbackStarFilter === 'high') return (order.rating || 0) >= 4;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  [orders, feedbackStarFilter]);
  const feedbackPageData = paginateReportItems<Order>(filteredFeedbacks, feedbackPage, 10);

  useEffect(() => {
    setFeedbackPage(1);
  }, [feedbackStarFilter, filteredFeedbacks.length]);

  // --- DASHBOARD ORDERS TO SHOW: sales and active kitchen orders within the committed date window ---
  const dashboardOrdersToShow = useMemo(() => getDashboardOrdersForDisplay<Order>(
    orders,
    dashboardDateFilter,
    {
      singleDate: appliedDashboardSingleDate,
      startDate: appliedDashboardStartDate,
      endDate: appliedDashboardEndDate,
    },
    isValidSale,
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [
    orders,
    dashboardDateFilter,
    appliedDashboardSingleDate,
    appliedDashboardStartDate,
    appliedDashboardEndDate,
  ]);

  const dashboardOrdersPageSize = 10;
  const totalDashboardOrdersPages = Math.ceil(dashboardOrdersToShow.length / dashboardOrdersPageSize);
  const activeDashboardOrdersPage = Math.max(1, Math.min(dashboardOrdersPage, totalDashboardOrdersPages));

  const paginatedDashboardOrders = useMemo(() => {
    const startIndex = (activeDashboardOrdersPage - 1) * dashboardOrdersPageSize;
    return dashboardOrdersToShow.slice(startIndex, startIndex + dashboardOrdersPageSize);
  }, [dashboardOrdersToShow, activeDashboardOrdersPage]);

  const historyOrdersPageSize = 10;
  const totalHistoryOrdersPages = Math.ceil(filteredHistoryOrders.length / historyOrdersPageSize);
  const activeHistoryOrdersPage = Math.max(1, Math.min(historyOrdersPage, totalHistoryOrdersPages));

  const paginatedHistoryOrders = useMemo(() => {
    const startIndex = (activeHistoryOrdersPage - 1) * historyOrdersPageSize;
    // We keep the list ordered by date descending (newest first)
    return filteredHistoryOrders.slice(startIndex, startIndex + historyOrdersPageSize);
  }, [filteredHistoryOrders, activeHistoryOrdersPage]);

  // Task J: Fetch order items only for currently visible rows in "سوابق و فیلتر فروش" (paginatedHistoryOrders)
  // Uses in-memory cache first, then queues up to 4 concurrent requests without triggering toasts
  useEffect(() => {
    if (!isApiConnected) return;

    // 1. Immediately hydrate any orders on the current page that have items in cache
    setOrders(prev => {
      let changed = false;
      const updated = prev.map(o => {
        if (!o.items || o.items.length === 0) {
          const cached = orderItemsCacheRef.current.get(o.id);
          if (cached && cached.length > 0) {
            changed = true;
            return { ...o, items: cached };
          }
        }
        return o;
      });
      return changed ? updated : prev;
    });

    // 2. Filter visible orders on current page needing items
    const needFetch = paginatedHistoryOrders.filter(
      o => o.id && (!o.items || o.items.length === 0) && !orderItemsCacheRef.current.has(o.id) && !attemptedOrderFetchIds.current.has(o.id)
    );

    if (needFetch.length === 0) return;

    needFetch.forEach(o => attemptedOrderFetchIds.current.add(o.id));

    // 3. Queue runner with concurrency capped at 4
    const queue = [...needFetch];
    let activeCount = 0;
    let isCancelled = false;

    const runNext = () => {
      if (isCancelled) return;
      if (queue.length === 0 && activeCount === 0) return;
      while (queue.length > 0 && activeCount < 4) {
        const nextOrder = queue.shift()!;
        activeCount++;
        fetchSingleOrderItemsWithCache(nextOrder.id).finally(() => {
          activeCount--;
          if (!isCancelled) {
            runNext();
          }
        });
      }
    };

    runNext();

    return () => {
      isCancelled = true;
    };
  }, [paginatedHistoryOrders, isApiConnected, fetchSingleOrderItemsWithCache]);

  // Reset page states on filter changes
  useEffect(() => {
    setDashboardOrdersPage(1);
  }, [dashboardDateFilter, appliedDashboardSingleDate, appliedDashboardStartDate, appliedDashboardEndDate]);

  useEffect(() => {
    setHistoryOrdersPage(1);
  }, [historyDateFilter, historyStartDate, historyEndDate, historyStatusFilter, historyPaymentFilter, historyChannelFilter, historyPaymentStatusFilter, historyOrderTypeFilter, historyInvoiceSmsFilter, historySearchQuery]);


  // --- HANDLERS & OPERATIONS ---

  // 1. ADD / EDIT CUSTOMERS
  const handleCreateCustomer = async (
    name: string,
    phone: string,
    address: string,
    isQuick = false,
    birthDate = '',
    _gender: 'male' | 'female' | '' = '',
    customerCode = '',
    notes = '',
    isSnappfood = false,
  ) => {
    if (!name || !phone) return null;
    setAddCustError(null);

    const trimmedCode = sanitizeSubscriptionCodeInput(customerCode);
    if (trimmedCode && !isValidSubscriptionCode(trimmedCode)) {
      if (isQuick) alert(SUBSCRIPTION_CODE_INVALID);
      else setAddCustError(SUBSCRIPTION_CODE_INVALID);
      return null;
    }

    if (isApiConnected) {
      try {
        const created = await createAdminCustomer({
          name: name.trim(),
          phone: convertPersianDigitsToEnglish(phone).trim(),
          birth_date: birthDate ? normalizeBirthDateForApi(birthDate) : null,
          gender: _gender || null,
          customer_code: trimmedCode || undefined,
          notes: SNAPFOOD_CUSTOMER_FIELDS_ENABLED ? (notes.trim() || null) : undefined,
          customer_source: SNAPFOOD_CUSTOMER_FIELDS_ENABLED ? (isSnappfood ? 'snappfood' : 'direct') : undefined,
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
          setSelectedPosCustomer(created);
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
          setNewCustGender('');
          setNewCustCode('');
          setNewCustNotes('');
          setNewCustIsSnappfood(false);
          setAddCustError(null);
          setIsAddingCustomer(false);
        }
        return created;
      } catch (err) {
        const msg = catalogErrorMessage(err, 'ثبت مشتری در سرور ناموفق بود.');
        if (isQuick) {
          alert(msg);
        } else {
          setAddCustError(msg);
        }
        return null;
      }
    }

    if (!DEMO_MODE_ENABLED) {
      const msg = 'ارتباط با سرور برقرار نیست. امکان ثبت مشتری وجود ندارد.';
      if (isQuick) alert(msg);
      else setAddCustError(msg);
      return null;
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
      gender: _gender,
      ...(SNAPFOOD_CUSTOMER_FIELDS_ENABLED ? {
        notes: notes.trim() || undefined,
        isSnappfood,
        source: isSnappfood ? 'snappfood' : 'direct',
      } : {}),
    };

    setCustomers(prev => [...prev, newCust]);
    if (isQuick) {
      setSelectedCustomerId(newCust.id);
      setSelectedPosCustomer(newCust);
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
      setNewCustGender('');
      setNewCustCode('');
      setNewCustNotes('');
      setNewCustIsSnappfood(false);
      setAddCustError(null);
      setIsAddingCustomer(false);
    }
    return newCust;
  };

  const { isLoading: isCreatingQuickCust, execute: handleQuickCustomerSubmit } = useAsyncAction(async (e?: React.FormEvent) => {
    e?.preventDefault();
    await handleCreateCustomer(quickCustName, quickCustPhone, quickCustAddress, true, quickCustBirthDate, quickCustGender, quickCustCode);
  });

  const { isLoading: isCreatingNewCust, execute: handleNewCustomerSubmit } = useAsyncAction(async (e?: React.FormEvent) => {
    e?.preventDefault();
    await handleCreateCustomer(
      newCustName,
      newCustPhone,
      newCustAddress,
      false,
      newCustBirthDate,
      newCustGender,
      newCustCode,
      newCustNotes,
      newCustIsSnappfood,
    );
  });

  const { isLoading: isDeletingCustomer, execute: handleDeleteCustomerConfirm } = useAsyncAction(async () => {
    if (!customerToDelete) return;
    if (isApiConnected) {
      try {
        await archiveAdminCustomer(
          customerToDelete.id,
          customerToDelete.version ?? 1,
          'archived_by_admin',
        );
        setCustomers(prev => prev.filter(c => c.id !== customerToDelete.id));
        setCrmSearchResults(prev => prev ? prev.filter(c => c.id !== customerToDelete.id) : null);
        setPosServerResults(prev => prev.filter(c => c.id !== customerToDelete.id));
        if (selectedCustomerDetail?.id === customerToDelete.id) {
          setSelectedCustomerDetail(null);
        }
        if (selectedCustomerId === customerToDelete.id) {
          setSelectedCustomerId('');
          setSelectedPosCustomer(null);
        }
        setCustomerToDelete(null);
      } catch (err) {
        alert(catalogErrorMessage(err, 'آرشیو مشتری در سرور ناموفق بود.'));
      }
      return;
    }
    setCustomers(prev => prev.filter(c => c.id !== customerToDelete.id));
    setCrmSearchResults(prev => prev ? prev.filter(c => c.id !== customerToDelete.id) : null);
    setPosServerResults(prev => prev.filter(c => c.id !== customerToDelete.id));
    if (selectedCustomerDetail?.id === customerToDelete.id) {
      setSelectedCustomerDetail(null);
    }
    if (selectedCustomerId === customerToDelete.id) {
      setSelectedCustomerId('');
      setSelectedPosCustomer(null);
    }
    setCustomerToDelete(null);
  });

  const { isLoading: isSavingEditCustomer, execute: handleEditCustomerSubmit } = useAsyncAction(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editingCustomer) return;
    setEditCustError(null);
    const trimmedCode = sanitizeSubscriptionCodeInput(editCustCode);
    if (!editCustResetToAuto) {
      if (!trimmedCode) {
        setEditCustError(SUBSCRIPTION_CODE_REQUIRED);
        return;
      }
      if (!isValidSubscriptionCode(trimmedCode)) {
        setEditCustError(SUBSCRIPTION_CODE_INVALID);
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
          gender: editCustGender || null,
          customer_code: editCustResetToAuto ? null : trimmedCode,
          notes: SNAPFOOD_CUSTOMER_FIELDS_ENABLED ? (editCustNotes.trim() || null) : undefined,
          customer_source: SNAPFOOD_CUSTOMER_FIELDS_ENABLED ? (editCustIsSnappfood ? 'snappfood' : 'direct') : undefined,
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
        setCrmSearchResults(prev => prev ? prev.map(c => (c.id === editingCustomer.id ? updated : c)) : null);
        setPosServerResults(prev => prev.map(c => (c.id === editingCustomer.id ? updated : c)));
        if (selectedPosCustomer?.id === editingCustomer.id) {
          setSelectedPosCustomer(updated);
        }
        if (selectedCustomerDetail?.id === editingCustomer.id) {
          setSelectedCustomerDetail(updated);
        }
        setEditingCustomer(null);
      } catch (err) {
        setEditCustError(catalogErrorMessage(err, 'ویرایش مشتری در سرور ناموفق بود.'));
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
        ? {
            ...c,
            name: editCustName,
            phone: editCustPhone,
            address: editCustAddress,
            addresses: editCustAddresses,
            birthDate: editCustBirthDate ? formatBirthDateInput(editCustBirthDate.trim()) : undefined,
            gender: editCustGender || null,
            customerCode: assignedCode,
            membershipCode: assignedCode,
            customerCodeIsManual: assignedManual,
            ...(SNAPFOOD_CUSTOMER_FIELDS_ENABLED ? {
              notes: editCustNotes.trim() || undefined,
              isSnappfood: editCustIsSnappfood,
              source: editCustIsSnappfood ? 'snappfood' : 'direct',
            } : {}),
          }
        : c
    );
    
    const updatedOrders = orders.map(o => 
      (o.customerId === editingCustomer.id || o.customerPhone === editingCustomer.phone)
        ? { ...o, customerName: editCustName, customerPhone: editCustPhone, customerAddress: editCustAddress }
        : o
    );
    
    const finalCustomers = handleRecalculateCustomerStats(updatedOrders, updatedCustomers);
    setCustomers(finalCustomers);
    recordLocalMutation();
    setOrders(updatedOrders);
    
    const updatedMatch = finalCustomers.find(c => c.id === editingCustomer.id) || null;
    if (selectedPosCustomer?.id === editingCustomer.id && updatedMatch) {
      setSelectedPosCustomer(updatedMatch);
    }
    if (selectedCustomerDetail?.id === editingCustomer.id) {
      setSelectedCustomerDetail(updatedMatch);
    }
    
    setEditingCustomer(null);
  });

  const { isLoading: isDeletingMenuItem, execute: handleDeleteMenuItemConfirm } = useAsyncAction(async () => {
    if (!menuItemToDelete) return;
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
      message: `آیتم "${menuItemToDelete.name}" حذف شد.`,
      type: 'success',
    });
    setMenuItemToDelete(null);
  });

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
    setPosCart(prev => {
      const existing = prev.find(i => i.menuItemId === id);
      const rounded = roundSalesQty(qty, existing?.unit);
      if (rounded <= 0) {
        return prev.filter(i => i.menuItemId !== id);
      }
      return prev.map(i => i.menuItemId === id ? { ...i, quantity: rounded } : i);
    });
  };

  const rawCartSubtotal = useMemo(() => {
    return posCart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [posCart]);

  const effectivePosDiscount = useMemo(() => {
    return resolveOrderDiscountAmount(rawCartSubtotal, posDiscountMode, posDiscount, posDiscountPercent);
  }, [rawCartSubtotal, posDiscountMode, posDiscount, posDiscountPercent]);

  const normalizedPosCouponCode = posCouponCode.trim().toUpperCase();
  const posCouponMatches = normalizedPosCouponCode.length > 0 && posCouponCheck.code === normalizedPosCouponCode;
  const posCouponDiscount = useMemo(() => {
    const subtotalRounded = posCart.reduce((sum, item) => sum + Math.round(item.price * item.quantity), 0);
    return resolvePosCouponDiscount({
      subtotal: subtotalRounded,
      manualDiscount: effectivePosDiscount,
      couponDiscount: posCouponCheck.discountAmount,
      active: posCouponCheck.status === 'valid' && posCouponMatches,
    });
  }, [posCouponCheck, posCouponMatches, posCart, effectivePosDiscount]);
  const totalPosDiscount = effectivePosDiscount + posCouponDiscount;
  const posCouponBlocking = isApiConnected && normalizedPosCouponCode.length > 0 && !(posCouponMatches && posCouponCheck.status === 'valid');

  const { subtotal: cartSubtotal, tax: cartTax, total: cartTotal } = useMemo(() => {
    const deliveryFeeAmount = posDeliveryType === 'pickup' ? 0 : posDeliveryFee;
    const packagingFee = packagingPrices[posPackagingType] || 0;
    return calculateOrderTotals(posCart, totalPosDiscount, settings.taxPercent, deliveryFeeAmount, packagingFee);
  }, [posCart, totalPosDiscount, settings.taxPercent, posDeliveryType, posDeliveryFee, posPackagingType, packagingPrices]);

  const isPosDeferred = posDeferredSettlement && !(SNAPFOOD_POS_ENABLED && posIsSnappfood);
  const posInitialPaymentValue = isPosDeferred ? Math.min(Math.max(0, posInitialPayment), cartTotal) : 0;
  const posInitialPaymentInvalid = isPosDeferred && (posInitialPayment > cartTotal || posInitialPaymentError !== null);
  const posRemainingAfterInitial = Math.max(0, cartTotal - posInitialPaymentValue);

  const updatePosInitialPaymentInput = (raw: string) => {
    setPosInitialPaymentInput(raw);
    const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
    if (!check.ok) {
      setPosInitialPayment(0);
      setPosInitialPaymentError(check.message || 'مبلغ پرداختی اولیه نامعتبر است.');
      return;
    }
    if (check.apiAmount > cartTotal) {
      setPosInitialPayment(0);
      setPosInitialPaymentError('مبلغ پرداختی اولیه نمی‌تواند از مبلغ فاکتور بیشتر باشد.');
      return;
    }
    setPosInitialPayment(check.apiAmount);
    setPosInitialPaymentError(null);
  };

  const setPosInitialPaymentAmount = (amount: number) => {
    const next = Math.max(0, Math.min(cartTotal, Math.round(amount)));
    setPosInitialPayment(next);
    setPosInitialPaymentInput(next > 0 ? formatInputMoneyValue(next, displayUnit) : '');
    setPosInitialPaymentError(null);
  };

  const { isLoading: isPlacingPosOrder, execute: handlePlaceOrder } = useAsyncAction(async () => {
    if (posDraftRestoreBlocked) {
      alert('پیش‌نویس شامل اقلامی است که دیگر در منو وجود ندارند. ابتدا سوابق فروش را بررسی و پیش‌نویس را پاک کنید.');
      return;
    }
    if (isPosDeferred && posInitialPaymentInvalid) {
      alert(posInitialPaymentError || 'مبلغ پرداختی اولیه نامعتبر است.');
      return;
    }
    if (!selectedCustomerId) {
      alert('لطفاً ابتدا مشتری مورد نظر را انتخاب یا ثبت نمایید.');
      return;
    }
    if (posCart.length === 0) {
      alert('سبد خرید خالی است!');
      return;
    }

    const discountCheck = parseSmartDiscountInput(posDiscountInput, displayUnit);
    if (!discountCheck.ok) {
      const msg = discountCheck.message || 'مقدار تخفیف نامعتبر است.';
      setPosDiscountError(msg);
      alert(msg);
      return;
    }
    if (posDeliveryType === 'delivery' && posDeliveryFeeError) {
      alert(posDeliveryFeeError);
      return;
    }
    if (posCouponBlocking) {
      alert(
        posCouponCheck.status === 'loading' || !posCouponMatches
          ? 'کد تخفیف در حال بررسی است؛ چند لحظه بعد دوباره تلاش کنید.'
          : (posCouponCheck.reason || 'کد تخفیف معتبر نیست.'),
      );
      return;
    }

    const customer = selectedPosCustomerResolved;
    if (!customer) return;

    const paymentMethod: 'cash' | 'pos' | 'online' | 'card_to_card' =
      SNAPFOOD_POS_ENABLED && posIsSnappfood
        ? 'online'
        : (posPaymentMethod === 'cash' || posPaymentMethod === 'online' ? posPaymentMethod : 'pos');

    if (isApiConnected) {
      try {
        const customerIdNum = Number(customer.id);
        if (!Number.isFinite(customerIdNum)) {
          alert('شناسه مشتری برای ثبت سفارش در سرور معتبر نیست.');
          return;
        }
        if (posDeliveryType === 'delivery' && !customer.address.trim()) {
          alert('برای ارسال با پیک، نشانی معتبر مشتری را ثبت کنید.');
          return;
        }
        const deliveryFeeAmount = posDeliveryType === 'pickup' ? 0 : posDeliveryFee;
        const currentIdemKey = posIdempotencyKey || createIdempotencyKey('pos');
        // Persist synchronously before the request so a refresh during an uncertain
        // network response retries with the same payload and idempotency key.
        saveAdminPosDraft(adminUserId, {
          customerId: selectedCustomerId,
          items: posCart.map(({ menuItemId, quantity, options }) => ({ menuItemId, quantity, options })),
          idempotencyKey: currentIdemKey,
          paymentMethod: posPaymentMethod,
          isSnappfood: posIsSnappfood,
          discountMode: posDiscountMode,
          discount: posDiscount,
          discountPercent: posDiscountPercent,
          discountInput: posDiscountInput,
          deliveryType: posDeliveryType,
          deliveryFee: posDeliveryFee,
          packagingType: posPackagingType,
        }, Date.now(), undefined, posDraftInstanceId(activeTabId));
        const { order: newOrder } = await createAdminOrder({
          customer_id: customerIdNum,
          items: posCart.map((it) => ({
            menu_item_id: Number(it.menuItemId),
            quantity: it.quantity,
            options: (it.options ?? []).map((option) => ({ value_id: option.valueId })),
          })),
          payment_method: paymentMethod,
          settlement_terms: isPosDeferred ? 'deferred' : 'immediate',
          initial_payment: isPosDeferred ? posInitialPaymentValue : undefined,
          is_snappfood: SNAPFOOD_POS_ENABLED ? posIsSnappfood : undefined,
          coupon_code: normalizedPosCouponCode || undefined,
          discount: totalPosDiscount || undefined,
          delivery_fee: deliveryFeeAmount,
          delivery_type: posDeliveryType,
          packaging_type: posPackagingType,
          delivery_address: posDeliveryType === 'delivery' ? {
            label: 'تحویل',
            recipient_name: customer.name,
            recipient_phone: customer.phone,
            address_line: customer.address.trim(),
          } : undefined,
          idempotencyKey: currentIdemKey,
        });
        // The server confirmed the order. Only this workspace tab's draft is discarded.
        posInstancesRef.current = deletePosInstance(posInstancesRef.current, activeTabId);
        clearAdminPosDraft(adminUserId, undefined, posDraftInstanceId(activeTabId));
        if (SNAPFOOD_POS_ENABLED) {
          newOrder.isSnappfood = posIsSnappfood;
        }
        setPosIdempotencyKey(createIdempotencyKey('pos'));
        if (posDeliveryType === 'pickup') {
          newOrder.deliveryType = 'pickup';
          newOrder.deliveryFee = 0;
          newOrder.customerAddress = 'تحویل حضوری در فروشگاه';
        } else {
          newOrder.deliveryType = 'delivery';
          newOrder.deliveryFee = deliveryFeeAmount;
        }
        newOrder.packagingType = posPackagingType;

        knownOrderIdsRef.current.add(newOrder.id);
        recordLocalMutation();
        setOrders(prev => [newOrder, ...prev]);
        setCustomers(prev => prev.map(c => {
          if (c.id === customer.id) {
            return {
              ...c,
              totalOrders: c.totalOrders + 1,
              ...applyLocalOrderToCustomerFinancials(c, newOrder),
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
        setPosDiscountMode('amount');
        setPosDiscount(0);
        setPosDiscountInput('');
        setPosDiscountError(null);
        setPosDiscountPercent(0);
        setSelectedCustomerId('');
        setSelectedPosCustomer(null);
        setPosPackagingType('none');
        setPosDeliveryType('pickup');
        setPosDeliveryFee(0);
        setPosDeliveryFeeInput('0');
        setPosDeliveryFeeError(null);
        setPosPaymentMethod('pos');
        setPosDeferredSettlement(false);
        setPosInitialPayment(0);
        setPosInitialPaymentInput('');
        setPosInitialPaymentError(null);
        setPosIsSnappfood(false);
        setPosCouponCode('');
        setPosCouponCheck({ code: '', status: 'idle', discountAmount: 0, reason: '' });
        setPosCustomerActiveDiscount(null);
      } catch (err) {
        alert(catalogErrorMessage(err, 'ثبت سفارش در سرور ناموفق بود.'));
      }
      return;
    }

    if (!DEMO_MODE_ENABLED) {
      alert('ارتباط با سرور برقرار نیست. امکان ثبت سفارش وجود ندارد.');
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
      discount: effectivePosDiscount,
      tax: 0,
      deliveryFee: deliveryFeeAmount,
      totalAmount: cartTotal,
      paymentMethod,
      ...(SNAPFOOD_POS_ENABLED ? { isSnappfood: posIsSnappfood } : {}),
      couponCode: posCouponCode.trim() ? posCouponCode.trim().toUpperCase() : null,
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
          ...applyLocalOrderToCustomerFinancials(c, newOrder),
        };
      }
      return c;
    }));

    knownOrderIdsRef.current.add(newOrder.id);
    recordLocalMutation();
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
    
    setPosIdempotencyKey(createIdempotencyKey('pos'));
    posInstancesRef.current = deletePosInstance(posInstancesRef.current, activeTabId);
    clearAdminPosDraft(adminUserId, undefined, posDraftInstanceId(activeTabId));
    setSelectedInvoiceOrder(newOrder);

    setPosCart([]);
    setPosDiscountMode('amount');
    setPosDiscount(0);
    setPosDiscountInput('');
    setPosDiscountError(null);
    setPosDiscountPercent(0);
    setSelectedCustomerId('');
    setSelectedPosCustomer(null);
    setPosPackagingType('none');
    setPosDeliveryType('pickup');
    setPosDeliveryFee(0);
    setPosDeliveryFeeInput('0');
    setPosDeliveryFeeError(null);
    setPosPaymentMethod('pos');
    setPosDeferredSettlement(false);
    setPosInitialPayment(0);
    setPosInitialPaymentInput('');
    setPosInitialPaymentError(null);
    setPosIsSnappfood(false);
    setPosCouponCode('');
    setPosCouponCheck({ code: '', status: 'idle', discountAmount: 0, reason: '' });
    setPosCustomerActiveDiscount(null);
  });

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
  const { isLoading: isSavingMenuItem, execute: handleSaveMenuItem } = useAsyncAction(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!menuFormName.trim()) return;
    const priceCheck = validateMoneyInput(menuFormPriceInput, displayUnit, { allowZero: false });
    if (!priceCheck.ok) {
      setMenuFormPriceError(priceCheck.message);
      setAdminToast({ message: priceCheck.message, type: 'error' });
      return;
    }
    setMenuFormPriceError(null);
    const resolvedPriceApi = priceCheck.apiAmount;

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
            price: resolvedPriceApi,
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
            price: resolvedPriceApi,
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
        setMenuFormPriceInput('');
        setMenuFormPriceError(null);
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
            price: resolvedPriceApi,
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
        price: resolvedPriceApi,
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
    setMenuFormPriceInput('');
    setMenuFormPriceError(null);
    setMenuFormDesc('');
    setMenuFormAvailable(true);
    setMenuFormStock('');
    clearMenuImageFields();
    setMenuFormCategory(defaultMenuCategoryId);
  });

  const handleEditMenuClick = (item: MenuItem) => {
    setIsEditingMenuItem(item);
    setMenuFormName(item.name);
    setMenuFormUnit(getSalesUnitConfig(item.unit, displayUnit).id);
    setMenuFormPrice(item.price);
    setMenuFormPriceInput(formatInputMoneyValue(item.price, displayUnit));
    setMenuFormPriceError(null);
    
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
    return 'مشتری';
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

  const { isLoading: isPreviewingSms, execute: handlePreviewSMS } = useAsyncAction(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
  });

  const { isLoading: isConfirmingSms, execute: handleConfirmSMS } = useAsyncAction(async () => {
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
  });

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
  const { isLoading: isSavingStoreSettings, execute: handleSaveSettings } = useAsyncAction(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const simpleCheck = validateMoneyInput(packagingPriceInputs.simple, displayUnit, { allowEmptyAsZero: true });
    const specialCheck = validateMoneyInput(packagingPriceInputs.special, displayUnit, { allowEmptyAsZero: true });
    const deliveryFixedCheck = validateMoneyInput(posDeliveryFeeFixedInput, displayUnit, { allowEmptyAsZero: true });
    if (!simpleCheck.ok || !specialCheck.ok || !deliveryFixedCheck.ok) {
      setAdminToast({
        message: (!simpleCheck.ok && simpleCheck.message) || (!specialCheck.ok && specialCheck.message) || (!deliveryFixedCheck.ok && deliveryFixedCheck.message) || 'مبلغ نامعتبر است.',
        type: 'error',
      });
      return;
    }

    const nextPackaging = {
      none: packagingPrices.none,
      simple: simpleCheck.apiAmount,
      special: specialCheck.apiAmount,
    };
    const nextDeliveryFixed = deliveryFixedCheck.apiAmount;
    const normalizedPhone = convertPersianDigitsToEnglish(settingsPhone).trim();
    if (normalizedPhone !== settingsPhone) {
      setSettingsPhone(normalizedPhone);
    }

    if (isApiConnected) {
      try {
        const updated = await updateAdminSettings({
          version: settings.version ?? 1,
          store_name: settingsName,
          phone: normalizedPhone,
          address: settingsAddress,
          working_hours: settingsHours,
          delivery_fee: nextDeliveryFixed,
          packaging_prices: nextPackaging,
          tax_enabled: false,
          tax_percent: 0,
          is_open: isStoreOpen,
          online_ordering_enabled: isStoreOpen,
          daily_capacity: Number(dailyCapacity),
          customer_churn_days: Number(customerChurnDays),
          customer_churn_min_orders: Number(customerChurnMinOrders),
          display_money_unit: settingsDisplayMoneyUnit,
        });
        setSettings(updated);
        setPackagingPrices(updated.packagingPrices ?? nextPackaging);
        setPosDeliveryFeeFixed(updated.deliveryFee);
        setSettingsDelivery(updated.deliveryFee);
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

    setPackagingPrices(nextPackaging);
    setPosDeliveryFeeFixed(nextDeliveryFixed);
    setSettingsDelivery(nextDeliveryFixed);
    try {
      localStorage.setItem('otragh_packaging_prices', JSON.stringify(nextPackaging));
      localStorage.setItem('otragh_pos_delivery_fee', String(nextDeliveryFixed));
    } catch {}

    setSettings({
      name: settingsName,
      phone: normalizedPhone,
      address: settingsAddress,
      workingHours: settingsHours,
      deliveryFee: nextDeliveryFixed,
      taxPercent: 0,
      isStoreOpen: isStoreOpen,
      dailyCapacity: Number(dailyCapacity),
      customerChurnDays: Number(customerChurnDays),
      customerChurnMinOrders: Number(customerChurnMinOrders),
      displayMoneyUnit: settingsDisplayMoneyUnit,
    });
    setSettingsSaveSuccess(true);
    setTimeout(() => setSettingsSaveSuccess(false), 4000);
  });

  // Build lifecycle recency once per order collection. This avoids filtering
  // and sorting the complete order list once for every customer row.
  const latestCompletedPurchaseByCustomer = useMemo(() => {
    const latest = new Map<string, { timestamp: number; completedOrders: number }>();
    for (const order of orders) {
      if (order.status !== 'completed') continue;
      const timestamp = parsePersianDateToDate(order.createdAt).getTime();
      if (!Number.isFinite(timestamp)) continue;
      const keys = [...new Set([order.customerId ? String(order.customerId) : '', order.customerPhone || ''].filter(Boolean))];
      for (const key of keys) {
        const previous = latest.get(key) ?? { timestamp: 0, completedOrders: 0 };
        latest.set(key, {
          timestamp: Math.max(previous.timestamp, timestamp),
          completedOrders: previous.completedOrders + 1,
        });
      }
    }
    return latest;
  }, [orders]);

  // API lifecycle state is authoritative online; demo/offline mode derives the
  // same configured day threshold from a single O(orders) aggregate.
  const isCustomerChurnRisk = (customer: Customer) => {
    if (isApiConnected) return Boolean(customer.isChurnRisk);
    const metrics = latestCompletedPurchaseByCustomer.get(customer.id)
      ?? latestCompletedPurchaseByCustomer.get(customer.phone);
    if (!metrics || metrics.completedOrders < customerChurnMinOrders) return false;
    const today = parsePersianDateToDate(getTehranTodayDate()).getTime();
    return today - metrics.timestamp > customerChurnDays * 24 * 60 * 60 * 1000;
  };

  const filteredCustomers = useMemo(() => {
    const list = filterCustomersForCrm(customers, customerSearch, crmSearchResults);
    if (customerFilter === 'churn') {
      return list.filter(isCustomerChurnRisk);
    }
    return list;
  }, [customers, customerSearch, crmSearchResults, customerFilter, isApiConnected, latestCompletedPurchaseByCustomer, customerChurnDays, customerChurnMinOrders]);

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

      if (customerSortField === 'lastPurchaseAt') {
        const timeA = a.lastPurchaseAt ? Date.parse(a.lastPurchaseAt) : 0;
        const timeB = b.lastPurchaseAt ? Date.parse(b.lastPurchaseAt) : 0;
        return customerSortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      }

      if (customerSortField === 'totalSpent') {
        const amountA = getCustomerPaidAmount(a);
        const amountB = getCustomerPaidAmount(b);
        return customerSortOrder === 'asc' ? amountA - amountB : amountB - amountA;
      }

      if (customerSortField === 'outstanding') {
        const amountA = a.financialSummary?.outstandingAmount ?? 0;
        const amountB = b.financialSummary?.outstandingAmount ?? 0;
        return customerSortOrder === 'asc' ? amountA - amountB : amountB - amountA;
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

  const customerPageSize = 10;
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
          className="p-1.5 hover:bg-white/10 rounded-lg text-white transition-all cursor-pointer border-none bg-transparent relative"
          aria-label="منوی مدیریت"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          {pendingOrdersCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-rose-600 text-white rounded-full text-[10px] font-black flex items-center justify-center px-1 shadow-xs border-2 border-slate-950 leading-none">
              {pendingOrdersCount > 99 ? '+۹۹' : pendingOrdersCount.toLocaleString('fa-IR')}
            </span>
          )}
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
        <div className="p-6 space-y-6 min-h-0 overflow-y-auto">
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
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer border-none text-right ${
                activeTab === 'reports' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-4 h-4" />
                <span>داشبورد و گزارشات</span>
              </div>
              <span className="min-w-[24px] flex items-center justify-end gap-1.5">
                {pendingOrdersCount > 0 && (
                  <span className="bg-rose-500/90 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
                    {pendingOrdersCount > 99 ? '+۹۹' : pendingOrdersCount.toLocaleString('fa-IR')}
                  </span>
                )}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('pos')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'pos' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-4 h-4" />
                <span>ثبت سفارش جدید (POS)</span>
              </div>
            </button>

            <button
              onClick={() => handleTabChange('customers')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'customers' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>مدیریت مشتریان</span>
              </div>
            </button>

            <button
              onClick={() => handleTabChange('history')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer border-none text-right ${
                activeTab === 'history' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4" />
                <span>سوابق و فیلتر فروش</span>
              </div>
              <span className="min-w-[24px] flex items-center justify-end gap-1.5">
                {pendingOrdersCount > 0 && (
                  <span className="bg-rose-500/90 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
                    {pendingOrdersCount > 99 ? '+۹۹' : pendingOrdersCount.toLocaleString('fa-IR')}
                  </span>
                )}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('menu')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'menu' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-4 h-4" />
                <span>مدیریت منوی غذاها</span>
              </div>
            </button>

            <button
              onClick={() => handleTabChange('club')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'club' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Award className="w-4 h-4" />
                <span>باشگاه مشتریان</span>
              </div>
            </button>

            <button
              onClick={() => handleTabChange('coupons')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'coupons' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4" />
                <span>کدهای تخفیف</span>
              </div>
            </button>

            <button
              onClick={() => handleTabChange('logs')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'logs' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <ScrollText className="w-4 h-4" />
                <span>لاگ‌های دیباگ</span>
              </div>
            </button>

            <button
              onClick={() => handleTabChange('settings')}
              className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer border-none text-right ${
                activeTab === 'settings' && !isNewTabScreen ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4" />
                <span>تنظیمات فروشگاه</span>
              </div>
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
              {isNewTabScreen
                ? 'باز کردن بخش جدید'
                : (
                  <>
                    {activeTab === 'reports' && 'داشبورد، گزارش مالی و آمار فروش'}
                    {activeTab === 'pos' && 'میز فروشگاهی (صندوق ثبت سفارشات)'}
                    {activeTab === 'customers' && 'دفترچه الکترونیکی مشتریان'}
                    {activeTab === 'history' && 'سوابق کل فروش و فیلتر زمانی'}
                    {activeTab === 'menu' && 'اصلاح و بارگذاری آیتم‌های منو'}
                    {activeTab === 'club' && 'باشگاه مشتریان، کیوآر و پیشنهادهای ویژه'}
                    {activeTab === 'coupons' && 'مدیریت کمپین‌های بازاریابی، پیامک و کدهای تخفیف'}
                    {activeTab === 'logs' && 'لاگ‌های دیباگ سرور (staging)'}
                    {activeTab === 'settings' && 'تنظیمات پایه و متادیتای چاپی'}
                  </>
                )}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            <span className="text-slate-500 text-xs font-bold font-mono bg-white px-3 h-9 inline-flex items-center rounded-xl border border-slate-200/60 shadow-xs whitespace-nowrap shrink-0">
              امروز: {getTehranTodayDate()}
            </span>
            {(isReportsViewActive) && (
              <button
                type="button"
                onClick={handleOpenEODModal}
                className="px-3.5 h-9 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer border-none shadow-md shadow-orange-600/10 active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>گزارش پایان روز</span>
              </button>
            )}
          </div>
        </div>

        {/* Offline / Server Disconnected View for Production (Task G) */}
        {!isApiConnected && !DEMO_MODE_ENABLED ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 sm:p-12 text-center max-w-md mx-auto my-12 space-y-4 shadow-xs no-print">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-sm text-slate-900">ارتباط با سرور برقرار نیست. دوباره تلاش کن.</h3>
              <p className="text-slate-400 text-xs">امکان بارگذاری اطلاعات و ثبت عملیات تا برقراری مجدد اتصال وجود ندارد.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onCatalogRefresh) onCatalogRefresh();
                void refreshAllOrders();
                void refreshAllCustomers();
              }}
              className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition-all border-none cursor-pointer shadow-md shadow-orange-600/10 active:scale-[0.98]"
            >
              تلاش مجدد
            </button>
          </div>
        ) : (() => {
          const renderAdminTabSection = (currentTab: AdminTab) => (
            <>
              {currentTab === 'club' && <AdminClubPanel />}
              {currentTab === 'coupons' && <AdminDiscountCodes isApiConnected={isApiConnected} />}
              {/* Tab 1: Reports & Analytics */}
        {currentTab === 'reports' && (
          <div className="space-y-6 no-print">
            
            {/* Dashboard Date Filter Tab Bar */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs space-y-4">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div className="text-right">
                  <h3 className="font-extrabold text-xs text-slate-900">فیلتر زمانی آمارهای داشبورد</h3>
                  <p className="text-slate-400 text-[10px] mt-0.5">برای به‌روزرسانی آمار، بازه مورد نظر را انتخاب و سپس اعمال کنید</p>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1 w-full lg:w-auto overflow-x-auto">
                  {[
                    { key: 'all', label: 'همه زمان‌ها' },
                    { key: 'today', label: 'امروز' },
                    { key: 'yesterday', label: 'دیروز' },
                    { key: 'last7', label: '۷ روز اخیر' },
                    { key: 'last30', label: '۳۰ روز اخیر' },
                    { key: 'single_day', label: 'تاریخ مشخص' },
                    { key: 'custom', label: 'بازه دلخواه' },
                  ].map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setDashboardDateFilter(tab.key as DashboardDateFilter)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition-all border-none cursor-pointer whitespace-nowrap ${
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

              {dashboardDateFilter === 'single_day' && (
                <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3">
                  <div className="w-full sm:w-64">
                    <label className="block text-[10px] font-extrabold text-slate-700 mb-1">تاریخ شمسی مورد نظر (مثال: ۱۴۰۵/۰۴/۱۶):</label>
                    <input
                      type="text"
                      value={dashboardSingleDate}
                      onChange={(e) => setDashboardSingleDate(e.target.value)}
                      placeholder="۱۴۰۵/۰۴/۱۶"
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs font-mono font-bold text-center outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const today = getTehranTodayDate();
                        setDashboardSingleDate(today);
                        setAppliedDashboardSingleDate(today);
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-orange-50 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      امروز
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const yesterday = getTehranTodayDate(new Date(Date.now() - 86400000));
                        setDashboardSingleDate(yesterday);
                        setAppliedDashboardSingleDate(yesterday);
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-orange-50 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      دیروز
                    </button>
                    <button
                      type="button"
                      disabled={!normalizeSolarDate(dashboardSingleDate)}
                      onClick={() => {
                        const selected = normalizeSolarDate(dashboardSingleDate);
                        if (selected) setAppliedDashboardSingleDate(selected);
                      }}
                      className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      اعمال فیلتر
                    </button>
                  </div>
                  {!normalizeSolarDate(dashboardSingleDate) && (
                    <p className="text-[10px] text-rose-600 font-bold">فرمت تاریخ شمسی معتبر نیست (مثال: 1405/04/16)</p>
                  )}
                </div>
              )}

              {dashboardDateFilter === 'custom' && (
                <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-3.5 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-700 mb-1">از تاریخ شمسی (مثال: ۱۴۰۵/۰۴/۰۱):</label>
                      <input
                        type="text"
                        value={dashboardStartDate}
                        onChange={(e) => setDashboardStartDate(e.target.value)}
                        placeholder="۱۴۰۵/۰۴/۰۱"
                        className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs font-mono font-bold text-center outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-700 mb-1">تا تاریخ شمسی (مثال: ۱۴۰۵/۰۴/۲۴):</label>
                      <input
                        type="text"
                        value={dashboardEndDate}
                        onChange={(e) => setDashboardEndDate(e.target.value)}
                        placeholder="۱۴۰۵/۰۴/۲۴"
                        className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs font-mono font-bold text-center outline-none"
                      />
                    </div>
                  </div>
                  {(() => {
                    const s = normalizeSolarDate(dashboardStartDate);
                    const e = normalizeSolarDate(dashboardEndDate);
                    if (!s || !e) {
                      return <p className="text-[10px] text-rose-600 font-bold">برای اعمال بازه، هر دو تاریخ شروع و پایان را وارد کنید.</p>;
                    }
                    if (s > e) {
                      return <p className="text-[10px] text-rose-600 font-bold">تاریخ شروع نمی‌تواند از تاریخ پایان بزرگ‌تر باشد.</p>;
                    }
                    return null;
                  })()}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!normalizeSolarDate(dashboardStartDate) || !normalizeSolarDate(dashboardEndDate) || normalizeSolarDate(dashboardStartDate)! > normalizeSolarDate(dashboardEndDate)!}
                      onClick={() => {
                        const start = normalizeSolarDate(dashboardStartDate);
                        const end = normalizeSolarDate(dashboardEndDate);
                        if (start && end && start <= end) {
                          setAppliedDashboardStartDate(start);
                          setAppliedDashboardEndDate(end);
                        }
                      }}
                      className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      اعمال فیلتر
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* Notice banner for all-time incomplete or loading state */}
            {dashboardDateFilter === 'all' && isApiConnected && dashboardApiFailed && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-center text-xs font-bold text-rose-800">
                دریافت آمار همه‌دوره از سرور ناموفق بود؛ اعداد محلی ممکن است کامل نباشند.
              </div>
            )}
            {dashboardDateFilter === 'all' && isApiConnected && isHistoryCoverageIncomplete && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center text-xs font-bold text-amber-800">
                بارگذاری کامل جدول سفارش‌ها انجام نشد؛ آمار کل از سرور محاسبه می‌شود اما فهرست سفارش‌ها ممکن است ناقص باشد.
              </div>
            )}
            {dashboardDateFilter === 'all' && isApiConnected && ordersLoading && (
              <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-3 text-center text-xs font-bold text-amber-800">
                در حال بارگذاری کامل سفارش‌های دوره...
              </div>
            )}

            {/* Overview Bento cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white p-3 sm:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-xs font-bold">
                    {dashboardDateFilter === 'all' ? 'جمع مبلغ فاکتورهای صادرشده' : 'جمع مبلغ فاکتورها در بازه'}
                  </span>
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">
                    {dashboardDateFilter === 'all' && isApiConnected && ordersLoading
                      ? '...'
                      : dashboardDateFilter === 'all' && isApiConnected && isHistoryCoverageIncomplete
                        ? '—'
                        : formatMoney(stats.totalSales, displayUnit)}
                  </p>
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
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">
                    {dashboardDateFilter === 'all' && isApiConnected && ordersLoading
                      ? '...'
                      : dashboardDateFilter === 'all' && isApiConnected && isHistoryCoverageIncomplete
                        ? '—'
                        : `${stats.totalOrdersCount.toLocaleString('fa-IR')} فاکتور`}
                  </p>
                </div>
                <div className="p-2 sm:p-3 bg-blue-150 text-blue-700 rounded-xl shrink-0 self-start xs:self-auto">
                  <FileText className="w-4 h-4 sm:w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-3 sm:p-6 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] sm:text-xs font-bold">
                    {dashboardDateFilter === 'all' ? 'تعداد کل مشتریان ثبت‌شده' : 'مشتریان جدید ثبت‌شده در بازه'}
                  </span>
                  <p className="text-xs sm:text-lg md:text-xl font-black text-slate-900">
                    {dashboardDateFilter === 'all' && isApiConnected && ordersLoading
                      ? '...'
                      : dashboardDateFilter === 'all' && isApiConnected && isHistoryCoverageIncomplete
                        ? '—'
                        : `${stats.totalCustomersCount.toLocaleString('fa-IR')} نفر`}
                  </p>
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
                    {dashboardDateFilter === 'all' && isApiConnected && ordersLoading
                      ? '...'
                      : dashboardDateFilter === 'all' && isApiConnected && isHistoryCoverageIncomplete
                        ? '—'
                        : formatMoney(stats.averageTicket, displayUnit)}
                  </p>
                </div>
                <div className="p-2 sm:p-3 bg-amber-150 text-amber-700 rounded-xl shrink-0 self-start xs:self-auto">
                  <DollarSign className="w-4 h-4 sm:w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Separate finance measures: invoice value is not collected cash */}
            {stats.hasServerFinanceBreakdown && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" data-testid="dashboard-finance-breakdown">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-xs">
                  <span className="text-slate-400 text-[10px] font-bold">فروش فاکتورهای تکمیل‌شده</span>
                  <p className="text-sm font-black text-slate-900 mt-1" data-testid="dashboard-completed-sales">
                    {formatMoney(stats.completedSalesTotal, displayUnit)}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-xs">
                  <span className="text-slate-400 text-[10px] font-bold">طلب باز فاکتورها</span>
                  <p className="text-sm font-black text-amber-700 mt-1" data-testid="dashboard-open-receivables">
                    {formatMoney(stats.openReceivables, displayUnit)}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-xs">
                  <span className="text-slate-400 text-[10px] font-bold">وصول قطعی نشده / تطبیق‌نشده قدیمی</span>
                  <p className="text-sm font-black text-slate-700 mt-1" data-testid="dashboard-legacy-unreconciled">
                    {formatMoney(stats.legacyUnreconciled, displayUnit)}
                  </p>
                </div>
              </div>
            )}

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
                                <span className="font-black text-slate-900 font-mono">{formatMoney(order.totalAmount, displayUnit)}</span>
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
                  <h3 className="font-extrabold text-sm text-slate-900">تفکیک مبالغ وصول‌شده</h3>
                  <p className="text-slate-400 text-[11px] mt-0.5">بر اساس تاریخ دریافت وجه و روش واقعی دریافت؛ مستقل از تاریخ صدور فاکتور</p>
                </div>

                {(() => {
                  const showCardToCard = CARD_TO_CARD_ENABLED || stats.salesCardToCard > 0;
                  const pieData = computePaymentGatewayShares(
                    {
                      pos: stats.salesPOS,
                      cash: stats.salesCash,
                      online: stats.salesOnline,
                      cardToCard: stats.salesCardToCard,
                      unclassified: stats.salesUnclassified,
                    },
                    showCardToCard,
                  );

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
                            formatter={(value: number | string | Array<number | string>, _name, item) => {
                              const pct = (item?.payload as { percent?: number } | undefined)?.percent;
                              const label = pct !== undefined ? `وصول (${pct.toLocaleString('fa-IR')}٪)` : 'وصول';
                              return [formatMoney(Number(value || 0), displayUnit), label];
                            }}
                            contentStyle={{ direction: 'rtl', borderRadius: '12px', fontSize: '11px', fontFamily: 'Inter' }}
                          />
                        </PieChart>
                      </div>

                      <div className={pieData.length > 3 ? "grid grid-cols-2 gap-2.5 text-center text-[10px] pt-2" : "grid grid-cols-3 gap-2 text-center text-[10px] pt-2"}>
                        {pieData.map((item) => (
                          <div key={item.key} className="flex flex-col items-center bg-slate-50/80 rounded-xl p-2 border border-slate-100">
                            <div className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: item.color }} />
                              <span className="font-bold text-slate-700 truncate max-w-[78px]">{item.name}</span>
                            </div>
                            <span className="text-slate-900 font-black font-mono mt-0.5">
                              {item.percent.toLocaleString('fa-IR')}٪
                            </span>
                            <span className="text-slate-400 mt-0.5 text-[9px]">{formatMoneyValue(item.value, displayUnit)} {shortCurrencyLabel(displayUnit)}</span>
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
                  <span className="text-[10px] text-slate-400">جمع کل وصول‌شده: {formatMoney(stats.totalCollected, displayUnit)}</span>
                </div>
              </div>

              {/* All Sold Foods & Popular Items List */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs lg:col-span-2 space-y-5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">آمار فروش اقلام و غذاهای پرطرفدار</h3>
                    <p className="text-slate-400 text-[11px] mt-0.5">لیست کامل تمام اقلام و غذاهای فروخته‌شده در بازه انتخابی</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex bg-slate-100 p-0.5 rounded-lg gap-0.5">
                      <button
                        type="button"
                        onClick={() => setSoldItemsViewMode('all')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold border-none cursor-pointer transition-all ${
                          soldItemsViewMode === 'all' ? 'bg-white text-orange-600 shadow-2xs' : 'bg-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        همه اقلام ({stats.topItems.length.toLocaleString('fa-IR')})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSoldItemsViewMode('top5')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold border-none cursor-pointer transition-all ${
                          soldItemsViewMode === 'top5' ? 'bg-white text-orange-600 shadow-2xs' : 'bg-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        ۵ مورد برتر
                      </button>
                    </div>
                    <div className="flex bg-slate-100 p-0.5 rounded-lg gap-0.5">
                      <button
                        type="button"
                        onClick={() => setSoldItemsSortBy('quantity')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold border-none cursor-pointer transition-all ${
                          soldItemsSortBy === 'quantity' ? 'bg-white text-slate-900 shadow-2xs' : 'bg-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        تعداد/وزن
                      </button>
                      <button
                        type="button"
                        onClick={() => setSoldItemsSortBy('revenue')}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold border-none cursor-pointer transition-all ${
                          soldItemsSortBy === 'revenue' ? 'bg-white text-slate-900 shadow-2xs' : 'bg-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        درآمد
                      </button>
                    </div>
                  </div>
                </div>

                {(() => {
                  const hasOrdersWithoutItems = stats.totalOrdersCount > 0 && stats.topItems.every(i => i.quantity === 0);
                  const reportItems = (soldItemsViewMode === 'top5' ? stats.topItems.slice(0, 5) : stats.topItems) as Array<{
                    name: string;
                    quantity: number;
                    revenue: number;
                    unit?: SalesUnit;
                  }>;
                  const reportPage = paginateReportItems<typeof reportItems[number]>(reportItems, soldItemsPage, 10);
                  const visibleItems = reportPage.items;
                  const totalItemsRevenue = stats.topItems.reduce((sum, i) => sum + (i.revenue || 0), 0);

                  return (
                    <div className="space-y-3">
                      {hasOrdersWithoutItems && (
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-xl px-3 py-2 font-medium">
                          اطلاعات اقلام کامل نیست
                        </div>
                      )}
                      <div className="divide-y divide-slate-100 pr-1">
                        {visibleItems.map((item, index) => {
                          const revenuePct = totalItemsRevenue > 0 ? Math.round((item.revenue / totalItemsRevenue) * 1000) / 10 : 0;
                          return (
                            <div key={`${item.name}-${index}`} className="py-3 flex items-center justify-between text-xs gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                                  {(reportPage.start + index).toLocaleString('fa-IR')}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-800 truncate">{item.name}</p>
                                  <p className="text-[10px] text-slate-400">
                                    {hasOrdersWithoutItems ? 'مقدار کل فروخته‌شده: —' : `فروش: ${formatSalesQty(item.quantity, item.unit)}`}
                                  </p>
                                </div>
                              </div>

                              <div className="text-left font-bold text-slate-900 shrink-0">
                                <span>{hasOrdersWithoutItems ? '—' : formatMoney(item.revenue, displayUnit)}</span>
                                <span className="text-[10px] text-slate-400 block font-normal">
                                  {hasOrdersWithoutItems ? 'کل درآمد' : `${revenuePct.toLocaleString('fa-IR')}٪ از فروش اقلام`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {visibleItems.length === 0 && (
                          <div className="py-6 text-center text-slate-400">هیچ خریدی انجام نشده است.</div>
                        )}
                      </div>
                      {reportPage.totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <span className="text-[10px] text-slate-500 font-bold">
                            نمایش {reportPage.start.toLocaleString('fa-IR')} تا {reportPage.end.toLocaleString('fa-IR')} از {reportPage.total.toLocaleString('fa-IR')} قلم
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={reportPage.page === 1}
                              onClick={() => setSoldItemsPage((page) => Math.max(1, page - 1))}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              قبلی
                            </button>
                            <span className="text-[10px] font-extrabold text-slate-600">
                              {reportPage.page.toLocaleString('fa-IR')} از {reportPage.totalPages.toLocaleString('fa-IR')}
                            </span>
                            <button
                              type="button"
                              disabled={reportPage.page === reportPage.totalPages}
                              onClick={() => setSoldItemsPage((page) => Math.min(reportPage.totalPages, page + 1))}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              بعدی
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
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
                        <td className="p-4 font-bold text-slate-900">{formatMoney(order.totalAmount, displayUnit)}</td>
                        <td className="p-4">
                          {order.paymentMethod === 'pos' && <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded-md text-[10px]">کارتخوان</span>}
                          {order.paymentMethod === 'cash' && <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded-md text-[10px]">نقدی/محل</span>}
                          {order.paymentMethod === 'online' && <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-md text-[10px]">آنلاین</span>}
                          {order.paymentMethod === 'card_to_card' && <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-md text-[10px]">کارت به کارت</span>}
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
                                  disabled={rowAction.isRowLocked(order.id)}
                                  onClick={() => { void rowAction.executeRow(order.id, () => handleUpdateOrderStatus(order.id, 'confirmed')); }}
                                  className="px-2 py-1 bg-sky-100 hover:bg-sky-200 disabled:opacity-50 disabled:cursor-not-allowed text-sky-800 rounded-md transition-colors font-extrabold text-[9px] border-none cursor-pointer"
                                >
                                  👨‍🍳 تایید سفارش
                                </button>
                                <button
                                  type="button"
                                  disabled={rowAction.isRowLocked(order.id)}
                                  onClick={() => { void rowAction.executeRow(order.id, () => handleUpdateOrderStatus(order.id, 'cancelled')); }}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed text-red-700 rounded-md transition-colors font-extrabold text-[9px] border-none cursor-pointer"
                                >
                                  لغو
                                </button>
                              </>
                            )}
                            {order.status === 'confirmed' && (
                              <button
                                type="button"
                                disabled={rowAction.isRowLocked(order.id)}
                                onClick={() => { void rowAction.executeRow(order.id, () => handleUpdateOrderStatus(order.id, 'completed')); }}
                                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed text-emerald-800 rounded-md transition-colors font-extrabold text-[9px] border-none cursor-pointer"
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

                            {PAYMENT_LINKS_ENABLED && !order.isSnappfood && order.status !== 'cancelled' && order.status !== 'voided' && (
                              <button
                                type="button"
                                onClick={() => setPaymentLinkOrder(order)}
                                className="text-xs text-indigo-600 hover:text-indigo-700 font-bold hover:bg-indigo-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                                title="ایجاد و مدیریت لینک پرداخت زیبال"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                                <span>لینک پرداخت</span>
                              </button>
                            )}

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
                  onClick={() => { handleTabChange('history'); window.scrollTo(0, 0); }}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-1">
                {filteredFeedbacks.length === 0 ? (
                  <div className="col-span-2 text-center py-10 text-slate-400 font-bold text-xs">
                    {feedbackStarFilter === 'low'
                      ? 'خوشبختانه هیچ نظری با امتیاز پایین ثبت نشده است! 🎉'
                      : 'هیچ نظری در این دسته‌بندی یافت نشد.'}
                  </div>
                ) : feedbackPageData.items.map((rOrder) => (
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
                ))}
              </div>
              {feedbackPageData.totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <span className="text-[10px] text-slate-500 font-bold">
                    نمایش {feedbackPageData.start.toLocaleString('fa-IR')} تا {feedbackPageData.end.toLocaleString('fa-IR')} از {feedbackPageData.total.toLocaleString('fa-IR')} نظر
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={feedbackPageData.page === 1}
                      onClick={() => setFeedbackPage((page) => Math.max(1, page - 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      قبلی
                    </button>
                    <span className="text-[10px] font-extrabold text-slate-600">
                      {feedbackPageData.page.toLocaleString('fa-IR')} از {feedbackPageData.totalPages.toLocaleString('fa-IR')}
                    </span>
                    <button
                      type="button"
                      disabled={feedbackPageData.page === feedbackPageData.totalPages}
                      onClick={() => setFeedbackPage((page) => Math.min(feedbackPageData.totalPages, page + 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 text-[10px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      بعدی
                    </button>
                  </div>
                </div>
              )}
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
                        setMenuFormPriceInput('');
                        setMenuFormPriceError(null);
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
                        setMenuFormPriceInput('');
                        setMenuFormPriceError(null);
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
                <div className="grid min-w-0 max-w-full grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto max-h-[550px] pr-1">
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
                            ? 'min-h-0 min-w-0 max-w-full overflow-hidden gap-2'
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

                        <div className="w-full min-w-0 max-w-full mt-2 pt-2 border-t border-slate-900/5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-xs text-slate-900 bg-white/70 px-2 py-0.5 rounded-lg border border-slate-200/60 shadow-2xs inline-block">
                              {formatMoneyValue(item.price, displayUnit)}{' '}
                              <span className="text-[9px] font-normal text-slate-600">
                                {currencyLabel(displayUnit)} / {getSalesUnitConfig(item.unit).shortLabel}
                              </span>
                            </span>
                            {!isKg && item.isAvailable && item.dailyStock !== undefined && (
                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-md ${Math.max(0, item.dailyStock - qtyInPosCart) > 0 ? 'text-orange-600 bg-orange-50' : 'text-red-700 bg-red-50 border border-red-100'}`}>
                                موجودی: {Math.max(0, item.dailyStock - qtyInPosCart).toLocaleString('fa-IR')}
                              </span>
                            )}
                          </div>
                          {item.isAvailable ? (
                            isKg ? (
                              <KgCardQty
                                compact
                                enforceMaxLive
                                size="pos"
                                unit={item.unit}
                                stock={item.dailyStock}
                                selected={qtyInPosCart}
                                onChange={(qty) => setPosItemQty(item, qty)}
                              />
                            ) : (
                              <div className="flex items-center justify-between gap-2">
                                <SalesQtyStepper
                                  size="edit"
                                  unit={item.unit}
                                  quantity={qtyInPosCart}
                                  maxQty={item.dailyStock}
                                  showCountUnitLabel
                                  onChange={(qty) => setPosItemQty(item, qty)}
                                />
                                <span
                                  className="text-[9px] font-extrabold px-2 py-0.5 rounded-md border shadow-2xs transition-colors shrink-0"
                                  style={{
                                    backgroundColor: '#ffffff',
                                    color: catStyles.hex,
                                    borderColor: catStyles.border,
                                  }}
                                >
                                  + افزودن
                                </span>
                              </div>
                            )
                          ) : (
                            <span className="text-[9px] bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded-md font-bold inline-block">ناموجود</span>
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
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-9 text-base md:text-xs font-semibold focus:border-orange-500 outline-none transition-all"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                      {isPosCustomerSearching && (
                        <Loader2 className="w-4 h-4 text-orange-500 animate-spin absolute left-3 top-3 pointer-events-none" />
                      )}
                      {!isPosCustomerSearching && posCustomerSearch && (
                        <button
                          type="button"
                          onClick={() => {
                            posSearchRequestIdRef.current += 1;
                            setPosCustomerSearch('');
                            setPosServerResults([]);
                            posSearchAbortControllerRef.current?.abort();
                            setIsPosCustomerSearching(false);
                            posCustomerInputRef.current?.focus();
                          }}
                          className="absolute left-2.5 top-2.5 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded cursor-pointer border-none bg-transparent"
                          title="پاک کردن جستجو"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      
                      {showPosCustomerDropdown && (
                        <>
                          <div 
                            className="fixed inset-0 z-10" 
                            onClick={() => setShowPosCustomerDropdown(false)}
                          />
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-150 rounded-xl shadow-lg max-h-[220px] overflow-y-auto z-20 divide-y divide-slate-50">
                            {(() => {
                              const candidateMap = new Map<string, Customer>();
                              customers.forEach(c => candidateMap.set(c.id, c));
                              posServerResults.forEach(c => candidateMap.set(c.id, c));
                              const allCandidates = Array.from(candidateMap.values());

                              const filtered = allCandidates.filter(c => customerMatchesSearchQuery(c, posCustomerSearch));
                              
                              const sortedFiltered = [...filtered].sort((a, b) => {
                                const codeA = parseInt(a.customerCode || a.membershipCode || '', 10) || 999999;
                                const codeB = parseInt(b.customerCode || b.membershipCode || '', 10) || 999999;
                                if (codeA !== codeB) {
                                  return codeA - codeB;
                                }
                                return a.name.localeCompare(b.name, 'fa');
                              });
                              
                              if (isPosCustomerSearching && sortedFiltered.length === 0) {
                                return (
                                  <div className="p-3.5 text-center text-slate-500 text-[11px] flex items-center justify-center gap-2">
                                    <Loader2 className="w-3.5 h-3.5 text-orange-500 animate-spin" />
                                    <span>در حال جستجو در پایگاه مشتریان...</span>
                                  </div>
                                );
                              }

                              if (sortedFiltered.length === 0) {
                                return (
                                  <div className="p-3.5 text-center text-slate-400 text-[11px]">
                                    مشتری با این نام، تلفن یا کد اشتراک یافت نشد.
                                  </div>
                                );
                              }
                              
                              return (
                                <>
                                  {isPosCustomerSearching && (
                                    <div className="px-3 py-1.5 bg-orange-50/60 text-[10px] text-orange-700 flex items-center justify-between border-b border-orange-100">
                                      <span className="flex items-center gap-1.5">
                                        <Loader2 className="w-3 h-3 text-orange-500 animate-spin" />
                                        در حال تکمیل نتایج از سرور...
                                      </span>
                                    </div>
                                  )}
                                  {sortedFiltered.map((c) => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => {
                                        posSearchRequestIdRef.current += 1;
                                        setSelectedCustomerId(c.id);
                                        setSelectedPosCustomer(c);
                                        setShowPosCustomerDropdown(false);
                                        setPosCustomerSearch('');
                                        setPosServerResults([]);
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
                                  ))}
                                </>
                              );
                            })()}
                          </div>
                        </>
                      )}
                    </div>
                  ) : null}

                  {selectedCustomerId ? (
                    <div className="bg-orange-50/40 border border-orange-100 rounded-xl p-3 text-xs space-y-2 relative">
                      {(() => {
                        const cust = selectedPosCustomerResolved;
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
                                  posSearchRequestIdRef.current += 1;
                                  setSelectedCustomerId('');
                                  setSelectedPosCustomer(null);
                                  setPosCustomerSearch('');
                                  setPosServerResults([]);
                                  posSearchAbortControllerRef.current?.abort();
                                  setIsPosCustomerSearching(false);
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
                            setPosIdempotencyKey(createIdempotencyKey('pos'));
                            setPosDraftRestoreBlocked(false);
                          }
                        }}
                        className="text-[10px] text-red-600 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 px-2 py-1 rounded-lg transition-all border-none cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>خالی کردن سبد</span>
                      </button>
                    )}
                  </div>

                  {posDraftRestoreBlocked && (
                    <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                      <p className="font-bold">بخشی از اقلام پیش‌نویس در منوی فعلی پیدا نشد.</p>
                      <p className="mt-1 leading-relaxed">برای جلوگیری از ثبت سفارش ناقص، ثبت سفارش تا بررسی سوابق فروش و پاک‌سازی پیش‌نویس متوقف شده است.</p>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('ابتدا سوابق فروش را بررسی کرده‌اید؟ با پاک‌سازی پیش‌نویس، برای سفارش بعدی کلید جدید ساخته می‌شود.')) {
                            setPosCart([]);
                            setPosIdempotencyKey(createIdempotencyKey('pos'));
                            setPosDraftRestoreBlocked(false);
                            posInstancesRef.current = deletePosInstance(posInstancesRef.current, activeTabId);
                            clearAdminPosDraft(adminUserId, undefined, posDraftInstanceId(activeTabId));
                          }
                        }}
                        className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold text-amber-900"
                      >
                        پاک‌سازی پیش‌نویس و شروع مجدد
                      </button>
                    </div>
                  )}

                  {/* Cart items list */}
                  <div data-testid="pos-cart-items" className="space-y-2 pr-1">
                    {posCart.map((item) => (
                      <div data-testid="pos-cart-item" key={item.menuItemId} className="flex items-center justify-between py-2 text-xs border-b border-slate-100">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-800">{item.name}</p>
                          {item.options && item.options.length > 0 && (
                            <p className="text-[10px] text-slate-600">
                              {item.options.map((option) => `${option.optionName}: ${option.valueName}`).join('، ')}
                            </p>
                          )}
                          <p className="text-[10px] text-slate-500">مقدار: {formatSalesQty(item.quantity, item.unit ?? menuItems.find(m => m.id === item.menuItemId)?.unit)}</p>
                          <p className="text-[10px] text-slate-400">فی: {formatMoney(item.price, displayUnit)}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          {/* Qty edit buttons */}
                          <SalesQtyStepper
                            size="pos"
                            unit={item.unit ?? menuItems.find(m => m.id === item.menuItemId)?.unit}
                            quantity={item.quantity}
                            maxQty={menuItems.find(m => m.id === item.menuItemId)?.dailyStock}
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
                      <MotorcycleIcon className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                      <span>شیوه تحویل سفارش:</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPosDeliveryType('pickup');
                          setPosDeliveryFee(0);
                          setPosDeliveryFeeInput('0');
                          setPosDeliveryFeeError(null);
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
                        <MotorcycleIcon className={`w-4 h-4 shrink-0 ${posDeliveryType === 'delivery' ? 'text-white' : 'text-slate-500'}`} />
                        <span className="whitespace-nowrap">ارسال با پیک</span>
                      </button>
                    </div>
                  </div>

                  {/* Delivery Fee Input (only if delivery selected) */}
                  {posDeliveryType === 'delivery' && (
                    <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <label className="text-slate-700 text-[11px] font-bold block">هزینه ارسال پیک ({currencyLabel(displayUnit)}):</label>
                        <button
                          type="button"
                          onClick={() => {
                            setPosDeliveryFee(posDeliveryFeeFixed);
                            setPosDeliveryFeeInput(formatInputMoneyValue(posDeliveryFeeFixed, displayUnit));
                            setPosDeliveryFeeError(null);
                          }}
                          className="text-[10px] text-orange-600 hover:text-orange-700 font-bold bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-md transition-colors cursor-pointer border border-orange-200"
                          title="اعمال هزینه پایه ارسال تعریف شده در سیستم"
                        >
                          اعمال پیش‌فرض: {formatMoney(posDeliveryFeeFixed, displayUnit)}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={posDeliveryFeeInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPosDeliveryFeeInput(raw);
                            const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                            if (check.ok) {
                              setPosDeliveryFee(check.apiAmount);
                              setPosDeliveryFeeError(null);
                            } else {
                              setPosDeliveryFeeError(check.message);
                            }
                          }}
                          className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2 pr-3 pl-12 font-bold outline-none text-slate-800 text-xs transition-all"
                          placeholder="مبلغ هزینه ارسال"
                        />
                        <span className="absolute left-3 top-2.5 text-[11px] text-slate-400 font-medium pointer-events-none">
                          {currencyLabel(displayUnit)}
                        </span>
                      </div>
                      {posDeliveryFeeError && (
                        <p className="text-[10px] text-red-600 font-bold">{posDeliveryFeeError}</p>
                      )}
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
                              {price > 0 ? `+${formatMoney(price, displayUnit)}` : 'رایگان'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Snappfood source classification; payment is recorded as Online / Snappfood. */}
                  {SNAPFOOD_POS_ENABLED && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={posIsSnappfood}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setPosIsSnappfood(next);
                            if (!next && (posPaymentMethod === 'card_to_card' || posPaymentMethod === 'online')) {
                              setPosPaymentMethod('pos');
                            }
                          }}
                          className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                        />
                        <span className="text-[11px] font-bold text-slate-700">مشتری اسنپ‌فود</span>
                      </label>
                      {posIsSnappfood && (
                        <span className="text-[10px] text-orange-700 font-bold bg-orange-100/70 px-2 py-0.5 rounded-md">
                          پرداخت آنلاین ثبت‌شده در اسنپ‌فود
                        </span>
                      )}
                    </div>
                  )}

                  {/* Deferred (credit) invoice: the operator can take part of the amount
                      now; the rest stays as the invoice balance and is recorded later
                      from the customer profile. */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={posDeferredSettlement}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setPosDeferredSettlement(next);
                            if (!next) {
                              setPosInitialPayment(0);
                              setPosInitialPaymentInput('');
                              setPosInitialPaymentError(null);
                            }
                          }}
                          disabled={SNAPFOOD_POS_ENABLED && posIsSnappfood}
                          className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                        />
                        <span className="text-[11px] font-bold text-slate-700">فروش نسیه (دریافت بعدی)</span>
                      </label>
                      {isPosDeferred && (
                        <span className="text-[10px] text-amber-700 font-bold bg-amber-100/70 px-2 py-0.5 rounded-md">
                          {posInitialPaymentValue > 0 ? 'دریافت اولیه + مانده بدهی' : 'مانده بدهی ثبت می‌شود'}
                        </span>
                      )}
                    </div>
                    {isPosDeferred && (
                      <div className="space-y-2 pt-2 border-t border-slate-200/70">
                        <label className="block text-[10px] font-extrabold text-slate-600">
                          مبلغی که همین حالا از مشتری دریافت می‌شود (اختیاری):
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={posInitialPaymentInput}
                          onChange={(e) => updatePosInitialPaymentInput(e.target.value)}
                          placeholder="خالی یا ۰ = بدون دریافت فعلی"
                          className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 font-mono font-bold text-slate-800 text-xs outline-none"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPosInitialPaymentAmount(0)}
                            className="rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 cursor-pointer"
                          >
                            بدون پرداخت
                          </button>
                          <button
                            type="button"
                            onClick={() => setPosInitialPaymentAmount(Math.round(cartTotal / 2))}
                            className="rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 cursor-pointer"
                          >
                            ۵۰٪ فاکتور
                          </button>
                          <button
                            type="button"
                            onClick={() => setPosInitialPaymentAmount(cartTotal)}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700 cursor-pointer"
                          >
                            پرداخت کامل
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-center">
                          <div className="rounded-lg bg-white border border-slate-200 p-1.5">
                            <span className="block text-[9px] text-slate-400 font-bold">مبلغ فاکتور</span>
                            <span className="block text-[10px] font-black text-slate-800">{formatMoney(cartTotal, displayUnit)}</span>
                          </div>
                          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-1.5">
                            <span className="block text-[9px] text-emerald-700 font-bold">دریافت اولیه</span>
                            <span className="block text-[10px] font-black text-emerald-800">{formatMoney(posInitialPaymentValue, displayUnit)}</span>
                          </div>
                          <div className={`rounded-lg border p-1.5 ${posRemainingAfterInitial > 0 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
                            <span className={`block text-[9px] font-bold ${posRemainingAfterInitial > 0 ? 'text-amber-700' : 'text-slate-400'}`}>مانده بدهی</span>
                            <span className={`block text-[10px] font-black ${posRemainingAfterInitial > 0 ? 'text-amber-900' : 'text-slate-800'}`}>{formatMoney(posRemainingAfterInitial, displayUnit)}</span>
                          </div>
                        </div>
                        {posInitialPaymentError && (
                          <p className="text-[10px] font-bold text-rose-600">{posInitialPaymentError}</p>
                        )}
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          دریافت اولیه در سوابق تسویهٔ مشتری ثبت می‌شود و ماندهٔ فاکتور از همان‌جا قابل دریافت است.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Customer next-order coupon code */}
                  <div className="space-y-2 p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/70">
                    <span className="text-slate-700 block text-[11px] font-bold">کد تخفیف مشتری (اختیاری):</span>
                    <input
                      type="text"
                      value={posCouponCode}
                      onChange={(e) => setPosCouponCode(e.target.value.toUpperCase())}
                      placeholder="مثلاً AB12CD34"
                      dir="ltr"
                      className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 font-mono font-bold text-slate-800 text-xs outline-none text-left"
                    />
                    {posCustomerActiveDiscount && (
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-emerald-700">
                        <span className="font-bold">کد تخفیف فعال این مشتری:</span>
                        <button
                          type="button"
                          onClick={() => setPosCouponCode(posCustomerActiveDiscount.code)}
                          className="font-mono font-black bg-emerald-50 border border-emerald-200 rounded-md px-1.5 py-0.5 cursor-pointer text-emerald-800"
                        >
                          {posCustomerActiveDiscount.code}
                        </button>
                        <span>({posCustomerActiveDiscount.value.toLocaleString('fa-IR')}٪)</span>
                      </div>
                    )}
                    {normalizedPosCouponCode && isApiConnected && (
                      !posCouponMatches || posCouponCheck.status === 'loading' ? (
                        <p className="text-[10px] text-slate-500 font-bold">در حال بررسی کد تخفیف...</p>
                      ) : posCouponCheck.status === 'valid' ? (
                        <p className="text-[10px] text-emerald-700 font-bold">
                          کد تخفیف معتبر است و {formatMoney(posCouponDiscount, displayUnit)} از جمع نهایی کسر می‌شود.
                        </p>
                      ) : posCouponCheck.status === 'invalid' ? (
                        <p className="text-[10px] text-rose-600 font-bold">{posCouponCheck.reason || 'کد تخفیف معتبر نیست.'}</p>
                      ) : null
                    )}
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      کد تخفیف اختصاصی مشتری با کد فاکتور بررسی می‌شود و در صورت معتبر بودن پیش از ثبت نهایی از جمع فاکتور کسر می‌شود.
                    </p>
                  </div>

                  {/* Discount and Payment Method */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-600 block text-[11px] font-bold mb-1.5">
                        تخفیف دستی (مبلغ یا درصد):
                      </span>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="text"
                          placeholder="مثلاً ۵۰۰۰۰ یا ۱۰٪"
                          value={posDiscountInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPosDiscountInput(raw);
                            const check = parseSmartDiscountInput(raw, displayUnit);
                            setPosDiscountMode(check.mode);
                            if (check.ok) {
                              setPosDiscount(check.amount);
                              setPosDiscountPercent(check.percent);
                              setPosDiscountError(null);
                            } else {
                              setPosDiscountError(check.message || 'مقدار تخفیف نامعتبر است.');
                            }
                          }}
                          className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 pr-3 pl-12 font-bold outline-none text-slate-800 text-xs transition-all"
                        />
                        <span
                          className={`absolute left-2.5 top-2 text-[11px] pointer-events-none px-1.5 py-0.5 rounded-md ${
                            posDiscountMode === 'percent'
                              ? 'text-orange-700 bg-orange-50 font-extrabold'
                              : 'text-slate-400 font-medium'
                          }`}
                        >
                          {posDiscountMode === 'percent' ? '٪' : currencyLabel(displayUnit)}
                        </span>
                      </div>

                      {posDiscountError ? (
                        <p className="text-[10px] text-red-600 font-bold mt-1">{posDiscountError}</p>
                      ) : posDiscountMode === 'percent' && posDiscountPercent > 0 ? (
                        <p className="text-[10px] text-emerald-700 font-bold mt-1">
                          تخفیف {posDiscountPercent.toLocaleString('fa-IR')}٪ · معادل: {formatMoney(effectivePosDiscount, displayUnit)}
                        </p>
                      ) : posDiscountMode === 'amount' && posDiscount > 0 ? (
                        <p className="text-[10px] text-slate-500 font-semibold mt-1">
                          تخفیف مبلغی: {formatMoney(effectivePosDiscount, displayUnit)}
                        </p>
                      ) : (
                        <p className="text-[10px] text-slate-400 mt-1">
                          عدد تنها = مبلغ ({currencyLabel(displayUnit)}) · عدد با ٪ = درصد
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="text-slate-600 block text-[11px] font-bold mb-1.5">روش پرداخت فاکتور:</span>
                      <select
                        value={SNAPFOOD_POS_ENABLED && posIsSnappfood ? 'online' : posPaymentMethod}
                        onChange={(e) => setPosPaymentMethod(e.target.value as any)}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs font-bold outline-none cursor-pointer transition-all text-slate-800"
                      >
                        {SNAPFOOD_POS_ENABLED && posIsSnappfood ? (
                          <option value="online">پرداخت آنلاین (از طریق اسنپ‌فود)</option>
                        ) : (
                          <>
                            <option value="pos">کارتخوان (POS)</option>
                            <option value="cash">پرداخت در محل (نقدی)</option>
                            <option value="online">پرداخت آنلاین (پیش‌فاکتور)</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Calculations summary */}
                  <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-xs border border-slate-100">
                    <div className="flex justify-between text-slate-700">
                      <span>جمع اقلام خرید:</span>
                      <span className="font-medium">{formatMoney(cartSubtotal, displayUnit)}</span>
                    </div>
                    {effectivePosDiscount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>
                          تخفیف دستی{posDiscountMode === 'percent' && posDiscountPercent > 0 ? ` (${posDiscountPercent.toLocaleString('fa-IR')}٪)` : ''}:
                        </span>
                        <span className="font-bold">-{formatMoney(effectivePosDiscount, displayUnit)}</span>
                      </div>
                    )}
                    {posCouponDiscount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>
                          تخفیف کد تخفیف ({normalizedPosCouponCode}):
                        </span>
                        <span className="font-bold">-{formatMoney(posCouponDiscount, displayUnit)}</span>
                      </div>
                    )}
                    {packagingPrices[posPackagingType] > 0 && (
                      <div className="flex justify-between text-orange-700">
                        <span>هزینه بسته‌بندی ({posPackagingType === 'simple' ? 'ساده' : 'ویژه'}):</span>
                        <span className="font-bold">+{formatMoney(packagingPrices[posPackagingType], displayUnit)}</span>
                      </div>
                    )}
                    {posDeliveryType === 'delivery' && posDeliveryFee > 0 && (
                      <div className="flex justify-between text-slate-700">
                        <span>هزینه ارسال پیک:</span>
                        <span className="font-bold">+{formatMoney(posDeliveryFee, displayUnit)}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-200 my-2 pt-1"></div>
                    <div className="flex justify-between font-black text-slate-900">
                      <span>مبلغ نهایی فاکتور:</span>
                      <span className="text-sm text-orange-600">{formatMoney(cartTotal, displayUnit)}</span>
                    </div>
                  </div>

                  {/* Submit Order action and immediately show Thermal Invoice layout */}
                  <button
                    onClick={() => { void handlePlaceOrder(); }}
                    disabled={!selectedCustomerId || posCart.length === 0 || isPlacingPosOrder || posCouponBlocking}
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
                  <span className="text-xs font-black text-orange-500 mt-0.5">{formatMoney(cartTotal, displayUnit)}</span>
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
        {currentTab === 'customers' && (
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
                  data-testid="admin-customers-search"
                  placeholder="جستجو نام، تلفن یا کد اشتراک..."
                  value={customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    setCustomerPage(1);
                  }}
                  className="w-full bg-white border border-slate-200/80 rounded-xl py-1.5 pr-9 pl-8 text-xs font-medium outline-none transition-all focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20 shadow-xs"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 top-2.5 pointer-events-none" />
                {isCrmSearching && (
                  <Loader2 className="w-3.5 h-3.5 text-orange-500 animate-spin absolute left-2.5 top-2.5 pointer-events-none" />
                )}
                {!isCrmSearching && customerSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      crmSearchRequestIdRef.current += 1;
                      customerSearchAbortControllerRef.current?.abort();
                      setCustomerSearch('');
                      setCrmSearchResults(null);
                      setIsCrmSearching(false);
                      setCrmSearchError(null);
                      setCustomerPage(1);
                    }}
                    className="absolute left-2.5 top-2 text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded cursor-pointer border-none bg-transparent"
                    title="پاک کردن جستجو"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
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
                        focusAdminBrowserTab('coupons');
                        setSelectedCustomerDetail(null);
                        setMobileMenuOpen(false);
                      }}
                      className="bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold px-2 py-1 rounded-lg transition-all border-none cursor-pointer flex items-center gap-1.5 shadow-xs active:scale-[0.98] whitespace-nowrap"
                    >
                      📢 ارسال پیامک و کد تخفیف
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Full-width Client list table */}
            <AdminTableScroller ariaLabel="فهرست مشتریان">
              <table className="min-w-[1440px] w-full text-right text-xs">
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
                    <th className="p-4 font-bold text-slate-500 text-xs">وضعیت پیامک</th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('totalOrders')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>تعداد فاکتور</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'totalOrders' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('lastPurchaseAt')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>آخرین خرید</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'lastPurchaseAt' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('totalSpent')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>وصول‌شده</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'totalSpent' ? 'text-orange-600' : 'text-slate-300'}`} />
                      </button>
                    </th>
                    <th className="p-4 font-bold text-slate-500 text-xs">ارزش فاکتورها</th>
                    <th className="p-4 font-bold">
                      <button
                        type="button"
                        onClick={() => toggleCustomerSort('outstanding')}
                        className="flex items-center gap-1 font-extrabold text-slate-500 hover:text-slate-800 border-none bg-transparent cursor-pointer text-xs"
                      >
                        <span>مانده بدهی</span>
                        <ArrowUpDown className={`w-3 h-3 ${customerSortField === 'outstanding' ? 'text-orange-600' : 'text-slate-300'}`} />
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
                    const customerIsChurnRisk = isCustomerChurnRisk(cust);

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
                            {customerIsChurnRisk && (
                              <span className="inline-flex items-center gap-1 text-[8px] text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-md font-black animate-pulse">
                                ⚠️ مشتری غیرفعال (خطر ریزش)
                              </span>
                            )}
                          </div>
                        </td>
                      <td className="p-4 font-mono">{cust.phone}</td>
                      <td className="p-4">
                        {cust.smsMarketingOptOutAt ? (
                          <span className="inline-flex px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold">لغو عضویت</span>
                        ) : cust.smsMarketingConsentIsCurrent ? (
                          <span className="inline-flex px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">رضایت معتبر</span>
                        ) : cust.smsMarketingConsentAt ? (
                          <span className="inline-flex px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-extrabold">نیازمند تأیید</span>
                        ) : (
                          <span className="inline-flex px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-bold">رضایت ثبت نشده</span>
                        )}
                      </td>
                      <td className="p-4">{cust.totalOrders.toLocaleString('fa-IR')} فاکتور</td>
                      <td className="p-4 text-xs whitespace-nowrap">{cust.lastPurchaseAt ? formatPersianOrderDateTime(cust.lastPurchaseAt) : '—'}</td>
                      <td className="p-4 font-bold text-emerald-700">{formatMoney(getCustomerPaidAmount(cust), displayUnit)}</td>
                      <td className="p-4 font-bold text-slate-900">{formatMoney(cust.financialSummary?.orderValue ?? 0, displayUnit)}</td>
                      <td className="p-4 font-bold text-amber-700">{formatMoney(cust.financialSummary?.outstandingAmount ?? 0, displayUnit)}</td>
                      <td className="p-4 text-xs">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                            cust.gender === 'female' ? 'bg-pink-50 text-pink-700 border border-pink-200' : cust.gender === 'male' ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                            {cust.gender === 'female' ? '👩 خانم' : cust.gender === 'male' ? '👨 آقا' : '👤 ثبت‌نشده'}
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
                              setEditCustGender(cust.gender === 'male' || cust.gender === 'female' ? cust.gender : '');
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
                      <td colSpan={11} className="p-8 text-center text-slate-400">
                        {isCrmSearching ? (
                          <div className="flex items-center justify-center gap-2 text-slate-500 font-medium">
                            <Loader2 className="w-4 h-4 text-orange-500 animate-spin" />
                            <span>در حال جستجوی مشتریان...</span>
                          </div>
                        ) : crmSearchError ? (
                          <div className="text-red-600 space-y-1.5 font-medium">
                            <p>{crmSearchError}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerSearch('');
                                setCrmSearchResults(null);
                                setCrmSearchError(null);
                              }}
                              className="text-xs text-orange-600 hover:text-orange-700 underline font-bold cursor-pointer border-none bg-transparent"
                            >
                              بازنشانی جستجو
                            </button>
                          </div>
                        ) : customerSearch.trim() ? (
                          <div className="space-y-2.5">
                            <p>مشتری با عبارت «{customerSearch.trim()}» یافت نشد.</p>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerSearch('');
                                setCrmSearchResults(null);
                              }}
                              className="text-xs text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3 py-1 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1"
                            >
                              <X className="w-3 h-3" />
                              <span>پاک کردن فیلتر جستجو</span>
                            </button>
                          </div>
                        ) : (
                          'مشتری با این مشخصات یافت نشد.'
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </AdminTableScroller>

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
            {ordersLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                {[1, 2, 3, 4, 5].map(idx => (
                  <div key={idx} className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2 min-h-[88px] animate-pulse">
                    <div className="space-y-2 flex-1">
                      <div className="h-3 bg-slate-200 rounded w-24"></div>
                      <div className="h-5 bg-slate-200 rounded w-32"></div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0"></div>
                  </div>
                ))}
              </div>
            ) : isHistoryCoverageIncomplete ? (
              <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex items-center justify-center text-center text-xs text-slate-500 font-bold min-h-[88px]">
                بارگذاری کامل سفارش‌ها انجام نشد. صفحه را دوباره بارگذاری کن.
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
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
                    <p className="text-xs sm:text-lg font-black text-emerald-600">{formatMoney(filteredHistoryTotals.totalSales, displayUnit)}</p>
                  </div>
                  <div className="p-2 sm:p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0 self-start xs:self-auto">
                    <TrendingUp className="w-4 h-4 sm:w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">مانده بدهی و مطالبات باز</span>
                    <p className="text-xs sm:text-lg font-black text-amber-700">{formatMoney(filteredHistoryTotals.totalOutstanding, displayUnit)}</p>
                  </div>
                  <div className="p-2 sm:p-3 bg-amber-50 text-amber-700 rounded-xl shrink-0 self-start xs:self-auto">
                    <CreditCard className="w-4 h-4 sm:w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">کل تخفیفات اعمال شده</span>
                    <p className="text-xs sm:text-lg font-black text-rose-600">{formatMoney(filteredHistoryTotals.totalDiscount, displayUnit)}</p>
                  </div>
                  <div className="p-2 sm:p-3 bg-rose-50 text-rose-600 rounded-xl shrink-0 self-start xs:self-auto">
                    <Award className="w-4 h-4 sm:w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col xs:flex-row xs:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-slate-400 text-[10px] sm:text-[11px] font-bold">مجموع هزینه ارسال (پیک)</span>
                    <p className="text-xs sm:text-lg font-black text-blue-600">{formatMoney(filteredHistoryTotals.totalDelivery, displayUnit)}</p>
                  </div>
                  <div className="p-2 sm:p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0 self-start xs:self-auto">
                    <MapPin className="w-4 h-4 sm:w-5 h-5" />
                  </div>
                </div>
              </div>
            )}

            {/* Filter Control Box */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-orange-500" />
                  <h3 className="font-extrabold text-sm text-slate-900">جستجو و فیلتر پیشرفته گزارشات فروش</h3>
                </div>
                {(() => {
                  const snappOrders = filteredHistoryOrders.filter(o => o.isSnappfood);
                  const snappValidTotal = snappOrders.filter(isValidSale).reduce((sum, o) => sum + (o.totalAmount || 0), 0);
                  if (snappOrders.length === 0) return null;
                  return (
                    <span className="text-[11px] bg-purple-50 text-purple-800 border border-purple-200 px-3 py-1 rounded-xl font-bold">
                      🛵 اسنپ‌فود در فیلتر فعلی: {snappOrders.length.toLocaleString('fa-IR')} فاکتور ({formatMoney(snappValidTotal, displayUnit)})
                    </span>
                  );
                })()}
              </div>

              {/* Quick debt filters: most common operator views in one click */}
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { key: 'all', label: 'همه فاکتورها' },
                  { key: 'open', label: 'فقط بدهکارها' },
                  { key: 'deferred', label: 'فقط نسیه‌ها' },
                  { key: 'paid', label: 'تسویه‌شده' },
                ] as const).map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => { setHistoryDebtFilter(chip.key); setHistoryOrdersPage(1); }}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition-all border cursor-pointer ${
                      historyDebtFilter === chip.key
                        ? 'bg-orange-600 text-white border-orange-700 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 items-end">
                  {/* Search query input */}
                  <div className="w-full">
                    <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">جستجو بر اساس نام، تلفن یا شماره سفارش:</label>
                    <div className="relative">
                      <input
                        type="text"
                        data-testid="admin-history-search"
                        placeholder="مثال: سینا الطافی، PA-1042..."
                        value={historySearchQuery}
                        onChange={(e) => setHistorySearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-9 pl-8 text-xs outline-none focus:border-orange-500 transition-all font-semibold"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                      {historySearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setHistorySearchQuery('');
                            setHistoryOrdersPage(1);
                          }}
                          className="absolute left-2.5 top-2 text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded cursor-pointer border-none bg-transparent"
                          title="پاک کردن جستجو"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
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
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">روش ثبت اولیه:</label>
                  <select
                    value={historyPaymentFilter}
                    onChange={(e) => setHistoryPaymentFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                  >
                    <option value="all">همه روش‌ها</option>
                    <option value="pos">کارتخوان مغازه</option>
                    <option value="cash">نقدی / حضوری</option>
                    <option value="online">پرداخت آنلاین</option>
                    {(CARD_TO_CARD_ENABLED || orders.some(o => o.paymentMethod === 'card_to_card')) && (
                      <option value="card_to_card">کارت به کارت (رسید عمومی)</option>
                    )}
                  </select>
                </div>

                {/* Channel / Snappfood Filter */}
                <div className="w-full">
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">کانال سفارش (اسنپ‌فود):</label>
                  <select
                    value={historyChannelFilter}
                    onChange={(e) => setHistoryChannelFilter(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                  >
                    <option value="all">همه کانال‌ها</option>
                    <option value="snappfood">فقط سفارش‌های اسنپ‌فود</option>
                    <option value="direct">سفارش‌های مستقیم (حضوری/تلفنی/آنلاین)</option>
                  </select>
                </div>

                {/* Payment Status Filter */}
                {PAYMENT_UI_ENABLED && (
                  <div className="w-full">
                    <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">وضعیت پرداخت:</label>
                    <select
                      value={historyPaymentStatusFilter}
                      onChange={(e) => setHistoryPaymentStatusFilter(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold"
                    >
                      <option value="all">همه وضعیت‌های پرداخت</option>
                      <option value="paid">پرداخت‌شده</option>
                      <option value="unpaid">پرداخت‌نشده</option>
                      <option value="pending">در انتظار پرداخت</option>
                      <option value="failed">ناموفق / لغو</option>
                    </select>
                  </div>
                )}

                {/* Invoice SMS Filter */}
                <div className={`w-full ${!hasInvoiceSmsData ? 'opacity-60' : ''}`} title={!hasInvoiceSmsData ? 'غیرفعال: سرور فیلدهای وضعیت پیامک را ارسال نکرده است' : undefined}>
                  <label className="block text-[10px] font-extrabold text-slate-500 mb-1.5">پیامک فاکتور:</label>
                  <select
                    value={historyInvoiceSmsFilter}
                    onChange={(e) => {
                      setHistoryInvoiceSmsFilter(e.target.value as 'all' | 'sent' | 'unsent');
                      setHistoryOrdersPage(1);
                    }}
                    disabled={!hasInvoiceSmsData}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 transition-all font-bold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="all">{hasInvoiceSmsData ? 'همه' : 'غیرفعال (در انتظار سرور)'}</option>
                    {hasInvoiceSmsData && (
                      <>
                        <option value="sent">ارسال شده</option>
                        <option value="unsent">ارسال نشده</option>
                      </>
                    )}
                  </select>
                </div>
                </div>
                <div className="min-h-[16px] flex items-center">
                  {historySearchQuery.trim() !== '' && orders.some(o => !o.items || o.items.length === 0) && (
                    <p className="text-[10px] text-slate-400 font-medium leading-4">
                      جستجوی نام غذا فقط روی سفارشهایی انجام میشود که اقلامشان بارگذاری شده.
                    </p>
                  )}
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
              <AdminTableScroller ariaLabel="سوابق فروش و فاکتورها">
                <table className="min-w-[1180px] w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500">
                    <tr>
                      <th className="p-4 font-extrabold">شماره فاکتور</th>
                      <th className="p-4 font-extrabold">مشتری</th>
                      <th className="p-4 font-extrabold">شماره تماس</th>
                      <th className="p-4 font-extrabold">اقلام سفارش</th>
                      <th className="p-4 font-extrabold">تاریخ و زمان ثبت</th>
                      <th className="p-4 font-extrabold">مبلغ کل فاکتور</th>
                      <th className="p-4 font-extrabold">روش ثبت اولیه</th>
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
                            {(() => {
                              if (order.status === 'cancelled' || order.status === 'voided') return null;
                              if (!order.invoiceSmsStatus) return null;
                              if (order.invoiceSmsStatus === 'sent') {
                                const formattedDate = order.invoiceSmsSentAt ? formatPersianOrderDateTime(order.invoiceSmsSentAt) : '';
                                const countText = order.invoiceSmsCount && order.invoiceSmsCount > 1
                                  ? ` (${order.invoiceSmsCount.toLocaleString('fa-IR')} بار)`
                                  : '';
                                const tooltip = formattedDate ? `${formattedDate}${countText}` : 'ارسال‌شده';
                                return (
                                  <span
                                    title={tooltip}
                                    className="text-[10px] text-emerald-700 font-bold mt-0.5 cursor-help"
                                  >
                                    ✓ پیامک شد
                                  </span>
                                );
                              }
                              if (order.invoiceSmsStatus === 'failed') {
                                return (
                                  <span
                                    title="آخرین تلاش برای ارسال پیامک با خطا مواجه شد"
                                    className="text-[10px] text-red-600 font-bold mt-0.5"
                                  >
                                    پیامک ناموفق
                                  </span>
                                );
                              }
                              if (order.invoiceSmsStatus === 'unsent') {
                                return (
                                  <span className="text-[10px] text-slate-400 font-medium mt-0.5">
                                    پیامک نشده
                                  </span>
                                );
                              }
                              return null;
                            })()}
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
                              const code = order.customerCode || order.membershipCode || cust?.customerCode || cust?.membershipCode;
                              return code ? (
                                <span className="text-[10px] text-orange-600 font-bold mt-0.5">کد: {code}</span>
                              ) : null;
                            })()}
                          </div>
                        </td>
                        <td className="p-4 font-mono">{order.customerPhone}</td>
                        <td className="p-4 text-slate-600">
                          {(() => {
                            const cachedItems = (order.items && order.items.length > 0)
                              ? order.items
                              : orderItemsCacheRef.current.get(order.id);
                            const isLoading = Boolean(loadingCustomerOrderIds[order.id]);

                            if (isLoading) {
                              return (
                                <span className="text-[11px] text-slate-400 font-medium">
                                  در حال بارگذاری…
                                </span>
                              );
                            }

                            if (cachedItems && cachedItems.length > 0) {
                              const summary = cachedItems
                                .map(it => `${it.name} (${formatSalesQty(it.quantity, it.unit)})`)
                                .join('، ');
                              return (
                                <div
                                  className="max-w-[140px] truncate font-medium text-slate-700 cursor-help"
                                  title={summary}
                                >
                                  {summary}
                                </div>
                              );
                            }

                            return (
                              <span className="text-[11px] text-slate-400 font-medium">
                                اقلام در دسترس نیست
                              </span>
                            );
                          })()}
                        </td>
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
                        <td className="p-4">
                          <div className="flex flex-col gap-1">
                            <span className="font-black text-slate-900">{formatMoney(order.totalAmount, displayUnit)}</span>
                            {(() => {
                              if (order.status === 'cancelled' || order.status === 'voided') return null;
                              const remaining = order.remainingAmount ?? Math.max(0, order.totalAmount - (order.paidAmount ?? 0));
                              if (remaining <= 0) return null;
                              return (
                                <span className="text-[10px] font-black text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-md w-fit">
                                  مانده: {formatMoney(remaining, displayUnit)}
                                </span>
                              );
                            })()}
                          </div>
                        </td>
                        <td className="p-4 font-semibold text-slate-600">
                          <div className="flex flex-col items-start gap-1">
                            {order.paymentMethod === 'pos' && <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md text-[10px] font-bold">💳 کارتخوان</span>}
                            {order.paymentMethod === 'cash' && <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md text-[10px] font-bold">💵 نقدی</span>}
                            {order.paymentMethod === 'online' && <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md text-[10px] font-bold">🌐 آنلاین</span>}
                            {order.paymentMethod === 'card_to_card' && <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md text-[10px] font-bold">💳 کارت به کارت</span>}
                            {order.settlementTerms === 'deferred' && <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md text-[9px] font-extrabold">نسیه</span>}
                            {order.isSnappfood && <span className="bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded-md text-[9px] font-extrabold">🛵 اسنپ‌فود</span>}
                            {PAYMENT_UI_ENABLED && order.paymentStatus && <PaymentStatusBadge status={order.paymentStatus} paymentMethod={order.paymentMethod} />}
                          </div>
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
                                  type="button"
                                  disabled={rowAction.isRowLocked(order.id)}
                                  onClick={() => { void rowAction.executeRow(order.id, () => handleUpdateOrderStatus(order.id, 'confirmed')); }}
                                  className="px-2 py-1 bg-sky-100 hover:bg-sky-200 disabled:opacity-50 disabled:cursor-not-allowed text-sky-800 rounded-lg transition-all font-bold text-[9px] cursor-pointer border-none"
                                >
                                  👨‍🍳 تایید
                                </button>
                                <button
                                  type="button"
                                  disabled={rowAction.isRowLocked(order.id)}
                                  onClick={() => { void rowAction.executeRow(order.id, () => handleUpdateOrderStatus(order.id, 'cancelled')); }}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed text-red-700 rounded-lg transition-all font-bold text-[9px] cursor-pointer border-none"
                                >
                                  لغو
                                </button>
                              </div>
                            )}
                            {order.status === 'confirmed' && (
                              <button
                                type="button"
                                disabled={rowAction.isRowLocked(order.id)}
                                onClick={() => { void rowAction.executeRow(order.id, () => handleUpdateOrderStatus(order.id, 'completed')); }}
                                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed text-emerald-800 rounded-lg transition-all font-bold text-[9px] cursor-pointer border-none"
                              >
                                ✓ تحویل
                              </button>
                            )}

                            {(order.status === 'cancelled' || order.status === 'voided') && (
                              <button
                                type="button"
                                disabled={rowAction.isRowLocked(order.id)}
                                onClick={() => { void rowAction.executeRow(order.id, () => handleAdminReorder(order)); }}
                                className="text-xs text-brand-primary hover:text-orange-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold hover:bg-orange-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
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

                            {PAYMENT_LINKS_ENABLED && !order.isSnappfood && order.status !== 'cancelled' && order.status !== 'voided' && (
                              <button
                                type="button"
                                onClick={() => setPaymentLinkOrder(order)}
                                className="text-xs text-indigo-600 hover:text-indigo-700 font-bold hover:bg-indigo-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
                                title="ایجاد و مدیریت لینک پرداخت"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                                <span>ایجاد لینک پرداخت</span>
                              </button>
                            )}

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
                                disabled={rowAction.isRowLocked(order.id)}
                                onClick={() => { void rowAction.executeRow(order.id, () => handleVoidOrder(order)); }}
                                className="text-xs text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold hover:bg-red-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 border-none bg-transparent"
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
                        <td colSpan={9} className="p-8 text-center text-slate-400 font-bold text-xs">سفارشی با معیارهای فیلتر انتخاب شده یافت نشد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </AdminTableScroller>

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
        {currentTab === 'menu' && (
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
                    setMenuFormPriceInput('');
                    setMenuFormPriceError(null);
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
                            <span>{formatMoney(item.price, displayUnit)}</span>
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                              / {getSalesUnitConfig(item.unit).shortLabel}
                            </span>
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

        {currentTab === 'logs' && <AdminDebugLogs />}

        {/* Tab 6: Store Settings */}
        {currentTab === 'settings' && (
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
                    dir="ltr"
                    value={settingsPhone}
                    onChange={(e) => setSettingsPhone(e.target.value)}
                    placeholder="01133334444"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono text-left"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    برای کلیک‌پذیر شدن شماره در پیامک، با پیش‌شماره و اعداد انگلیسی (مثل 011 یا 09) ثبت شود و در قالب پیامکی SMS.ir نیز شماره در خط مجزا باشد.
                  </p>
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

              <div className="bg-rose-50/60 border border-rose-200/70 rounded-2xl p-4 space-y-2">
                <label className="block text-[11px] font-black text-rose-900" htmlFor="customer-churn-days">
                  آستانه تشخیص مشتری در معرض ریزش (روز)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="customer-churn-days"
                    type="number"
                    min={14}
                    max={365}
                    step={1}
                    value={customerChurnDays}
                    onChange={(e) => setCustomerChurnDays(Math.min(365, Math.max(14, Number(e.target.value) || 14)))}
                    className="w-28 bg-white border border-rose-200 focus:border-rose-500 rounded-xl py-2 px-3 text-xs font-black text-slate-800 outline-none"
                  />
                  <span className="text-[10px] text-rose-800 leading-relaxed">
                    مشتریانی که حداقل یک سفارش تکمیل‌شده دارند و از آخرین خریدشان بیش از این مدت گذشته باشد، در فهرست «در معرض ریزش» قرار می‌گیرند.
                  </span>
                </div>
                <p className="text-[10px] text-rose-700">مقدار پیش‌فرض ۹۰ روز است؛ بازه مجاز ۱۴ تا ۳۶۵ روز. این تنظیم برای همین فروشگاه اعمال می‌شود.</p>
                <div className="flex items-center gap-3 pt-2 border-t border-rose-200/70">
                  <label htmlFor="customer-churn-min-orders" className="text-[10px] font-bold text-rose-900">
                    حداقل تعداد سفارش تکمیل‌شده
                  </label>
                  <input
                    id="customer-churn-min-orders"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={customerChurnMinOrders}
                    onChange={(e) => setCustomerChurnMinOrders(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-20 bg-white border border-rose-200 focus:border-rose-500 rounded-xl py-2 px-3 text-xs font-black text-slate-800 outline-none"
                  />
                </div>
                <p className="text-[10px] text-rose-700">فقط مشتریانی که به حداقل این تعداد خرید تکمیل‌شده رسیده‌اند و از آخرین خریدشان بیش از آستانه روز گذشته، در معرض ریزش محسوب می‌شوند.</p>
              </div>

              {/* Display Money Unit Selector */}
              <div className="bg-slate-50 border border-slate-200/85 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1 text-right">
                  <span className="block text-xs font-black text-slate-800">واحد نمایش مبالغ در پنل و فروشگاه:</span>
                  <p className="text-[10px] text-slate-400">نمایش تمام قیمت‌ها و فاکتورها به‌صورت پیش‌فرض بر اساس ریال یا تومان انجام می‌شود.</p>
                </div>
                <select
                  value={settingsDisplayMoneyUnit}
                  onChange={(e) => setSettingsDisplayMoneyUnit(e.target.value === 'toman' ? 'toman' : 'rial')}
                  className="bg-white border border-slate-200 focus:border-orange-500 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 outline-none cursor-pointer shrink-0"
                >
                  <option value="rial">ریال (پیش‌فرض)</option>
                  <option value="toman">تومان</option>
                </select>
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
                    <div className="w-full sm:w-44 shrink-0 space-y-1">
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={packagingPriceInputs.simple}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPackagingPriceInputs(prev => ({ ...prev, simple: raw }));
                            const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                            if (check.ok) {
                              setPackagingPrices(prev => ({ ...prev, simple: check.apiAmount }));
                              setPackagingPriceErrors(prev => ({ ...prev, simple: undefined }));
                            } else {
                              setPackagingPriceErrors(prev => ({ ...prev, simple: check.message }));
                            }
                          }}
                          className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-lg py-1.5 pr-3 pl-12 text-xs font-bold text-slate-800 outline-none font-mono text-left"
                          placeholder="0"
                        />
                        <span className="absolute left-3 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">{currencyLabel(displayUnit)}</span>
                      </div>
                      {packagingPriceErrors.simple && (
                        <p className="text-[10px] text-red-600 font-bold">{packagingPriceErrors.simple}</p>
                      )}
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
                    <div className="w-full sm:w-44 shrink-0 space-y-1">
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={packagingPriceInputs.special}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPackagingPriceInputs(prev => ({ ...prev, special: raw }));
                            const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                            if (check.ok) {
                              setPackagingPrices(prev => ({ ...prev, special: check.apiAmount }));
                              setPackagingPriceErrors(prev => ({ ...prev, special: undefined }));
                            } else {
                              setPackagingPriceErrors(prev => ({ ...prev, special: check.message }));
                            }
                          }}
                          className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-lg py-1.5 pr-3 pl-12 text-xs font-bold text-slate-800 outline-none font-mono text-left"
                          placeholder="0"
                        />
                        <span className="absolute left-3 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">{currencyLabel(displayUnit)}</span>
                      </div>
                      {packagingPriceErrors.special && (
                        <p className="text-[10px] text-red-600 font-bold">{packagingPriceErrors.special}</p>
                      )}
                    </div>
                  </div>

                  {/* Delivery Fee */}
                  <div className="bg-white border border-slate-200/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <MotorcycleIcon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-black text-slate-800 block">کرایه پیش‌فرض پیک</span>
                        <span className="text-[10px] text-slate-400 font-normal">پایه هزینه ارسال سفارشات موتوری</span>
                      </div>
                    </div>
                    <div className="w-full sm:w-44 shrink-0 space-y-1">
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={posDeliveryFeeFixedInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPosDeliveryFeeFixedInput(raw);
                            const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                            if (check.ok) {
                              setPosDeliveryFeeFixed(check.apiAmount);
                              setSettingsDelivery(check.apiAmount);
                              setPosDeliveryFeeFixedError(null);
                            } else {
                              setPosDeliveryFeeFixedError(check.message);
                            }
                          }}
                          className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 rounded-lg py-1.5 pr-3 pl-12 text-xs font-bold text-slate-800 outline-none font-mono text-left"
                          placeholder="0"
                        />
                        <span className="absolute left-3 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">{currencyLabel(displayUnit)}</span>
                      </div>
                      {posDeliveryFeeFixedError && (
                        <p className="text-[10px] text-red-600 font-bold">{posDeliveryFeeFixedError}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingStoreSettings}
                className="w-full h-10 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-md shadow-orange-600/15 cursor-pointer active:scale-[0.98] transition-all text-xs border-none flex items-center justify-center gap-2"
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
            </>
          );

          return (
            <div className="space-y-5">
              {/* Browser-style Tab Strip */}
              <div className="no-print relative" ref={newTabPickerRef}>
                <div className={ADMIN_BROWSER_TAB_STRIP_CLASSES.container}>
                  <div
                    role="tablist"
                    aria-label="تب‌های باز پنل مدیریت"
                    className={ADMIN_BROWSER_TAB_STRIP_CLASSES.tablist}
                  >
                    {workspaceTabs.map((tab) => {
                      const tabKey = tab.id;
                      const isActive = tab.id === activeTabId && !isNewTabScreen;
                      const isDragTarget = dragOverTab === tabKey && draggedTab !== tabKey;
                      const label = tabLabel(workspaceTabs, tab, ADMIN_SECTION_TITLES);
                      return (
                        <div
                          key={tabKey}
                          role="tab"
                          data-testid="admin-workspace-tab"
                          data-tab-id={tabKey}
                          data-tab-section={tab.section}
                          aria-selected={isActive}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTab(tabKey);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', tabKey);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverTab !== tabKey) setDragOverTab(tabKey);
                          }}
                          onDragLeave={() => {
                            if (dragOverTab === tabKey) setDragOverTab(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const source = draggedTab || e.dataTransfer.getData('text/plain');
                            if (source && source !== tabKey) {
                              reorderAdminTabs(source, tabKey);
                            }
                            setDraggedTab(null);
                            setDragOverTab(null);
                          }}
                          onDragEnd={() => {
                            setDraggedTab(null);
                            setDragOverTab(null);
                          }}
                          onAuxClick={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              closeAdminBrowserTab(tabKey);
                            }
                          }}
                          className={`group relative flex ${ADMIN_BROWSER_TAB_STRIP_CLASSES.tab} gap-2 px-3.5 py-2 rounded-t-xl text-xs transition-colors shrink-0 max-w-[230px] cursor-grab active:cursor-grabbing ${
                            isActive
                              ? 'bg-slate-100 text-slate-900 font-extrabold border border-slate-300/80 border-b-slate-100 z-10'
                              : 'bg-slate-200/40 text-slate-600 hover:bg-slate-100/75 hover:text-slate-900 font-semibold border border-transparent'
                          } ${isDragTarget ? 'ring-2 ring-orange-500/60' : ''}`}
                        >
                          {isActive && (
                            <span className="absolute inset-x-3 top-0 h-0.5 bg-orange-600 rounded-full" aria-hidden="true" />
                          )}
                          <button
                            type="button"
                            onClick={() => focusWorkspaceTab(tabKey)}
                            className="flex items-center gap-2 min-w-0 bg-transparent border-none p-0 text-inherit font-inherit cursor-pointer text-right"
                          >
                            <span className={isActive ? 'text-orange-600 shrink-0' : 'text-slate-500 shrink-0'}>
                              {getAdminTabIcon(tab.section, 'w-3.5 h-3.5')}
                            </span>
                            <span className="truncate whitespace-nowrap">{label}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeAdminBrowserTab(tabKey);
                            }}
                            title={`بستن تب ${label}`}
                            aria-label={`بستن تب ${label}`}
                            className="w-5 h-5 rounded-md flex items-center justify-center bg-transparent hover:bg-slate-300/70 hover:text-slate-900 text-slate-400 border-none cursor-pointer transition-colors shrink-0 p-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}

                    {workspaceTabs.length === 0 && (
                      <span className="text-[11px] font-semibold text-slate-500 px-3 py-2 whitespace-nowrap">
                        هیچ تبی باز نیست
                      </span>
                    )}
                  </div>

                  {/* Browser New Tab (+) Button & Actions — outside overflow-x-auto so dropdown never clips */}
                  <div className="h-12 flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowNewTabPicker(prev => !prev)}
                      data-testid="admin-new-tab-button"
                      title="باز کردن بخش در تب جدید"
                      aria-label="باز کردن بخش در تب جدید"
                      className={`w-7 h-7 rounded-lg flex items-center justify-center border-none cursor-pointer transition-colors ${
                        showNewTabPicker
                          ? 'bg-slate-900 text-white'
                          : 'bg-transparent hover:bg-slate-300/70 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    {workspaceTabs.length > 1 && !isNewTabScreen && (
                      <button
                        type="button"
                        onClick={closeOtherAdminBrowserTabs}
                        title="بستن سایر تب‌های باز"
                        className="hidden sm:inline-flex px-2 py-1 rounded-lg text-[10px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-300/60 bg-transparent border-none cursor-pointer whitespace-nowrap transition-colors"
                      >
                        بستن سایر تب‌ها
                      </button>
                    )}
                  </div>
                </div>

                {showNewTabPicker && (
                  <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-40">
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-100">
                      انتخاب بخش برای باز کردن در تب
                    </div>
                    {(Object.keys(ADMIN_SECTION_TITLES) as AdminTab[]).map((tabKey) => {
                      const alreadyOpen = workspaceTabs.some(tab => tab.section === tabKey);
                      return (
                        <button
                          key={tabKey}
                          type="button"
                          data-testid="admin-new-tab-option"
                          data-tab-section={tabKey}
                          onClick={() => openAdminBrowserTab(tabKey)}
                          className="w-full px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-orange-600 bg-transparent border-none cursor-pointer flex items-center justify-between gap-2 text-right transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-400 shrink-0">{getAdminTabIcon(tabKey, 'w-3.5 h-3.5')}</span>
                            <span className="truncate">{ADMIN_SECTION_TITLES[tabKey]}</span>
                          </span>
                          {alreadyOpen && (
                            <span className="text-[10px] text-slate-400 font-medium shrink-0">باز</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Active Browser Tab Content */}
              {isNewTabScreen ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-5 shadow-xs no-print">
                  <div className="space-y-1">
                    <h2 className="text-sm font-black text-slate-800">باز کردن بخش در تب مرورگر</h2>
                    <p className="text-xs text-slate-500">
                      هر یک از بخش‌های زیر را انتخاب کنید تا به‌صورت تب در نوار بالا باز شود. می‌توانید ترتیب تب‌ها را با کشیدن (Drag & Drop) جابه‌جا کنید.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {(Object.keys(ADMIN_SECTION_TITLES) as AdminTab[]).map((tabKey) => (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => openAdminBrowserTab(tabKey)}
                        className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-orange-50/60 hover:border-orange-300 text-right cursor-pointer transition-all group"
                      >
                        <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-600 group-hover:text-orange-600 group-hover:border-orange-200 flex items-center justify-center shrink-0">
                          {getAdminTabIcon(tabKey, 'w-4 h-4')}
                        </div>
                        <span className="text-xs font-extrabold text-slate-800 group-hover:text-orange-700">
                          {ADMIN_SECTION_TITLES[tabKey]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                renderAdminTabSection(activeTab)
              )}
            </div>
          );
        })()}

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
              onSubmit={handleNewCustomerSubmit}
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
                        onClick={() => setNewCustGender('')}
                        className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                          newCustGender === ''
                            ? 'bg-slate-600 text-white border-slate-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        👤 ثبت‌نشده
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

                {/* Snappfood and Notes fields for Admin */}
                {SNAPFOOD_CUSTOMER_FIELDS_ENABLED && (
                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={newCustIsSnappfood}
                        onChange={(e) => setNewCustIsSnappfood(e.target.checked)}
                        className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                      />
                      <span className="text-[11px] font-bold text-slate-700">مشتری اسنپ‌فود</span>
                    </label>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[11px] font-bold text-slate-600">توضیحات (اداری/داخلی):</label>
                        <span className="text-[10px] font-mono text-slate-400">
                          {newCustNotes.length.toLocaleString('fa-IR')} / ۵۰۰
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={newCustNotes}
                        onChange={(e) => setNewCustNotes(e.target.value.slice(0, 500))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-orange-500 font-medium resize-none"
                        placeholder="توضیحات اختیاری درباره مشتری (فقط برای ادمین)..."
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Single dedicated error slot */}
              <div className="min-h-[1.25rem] flex items-center justify-center px-4" aria-live="polite">
                {addCustError && (
                  <p className="text-[11px] font-bold text-red-600 text-center select-none" dir="rtl">
                    {addCustError}
                  </p>
                )}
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
                    setNewCustNotes('');
                    setNewCustIsSnappfood(false);
                    setAddCustError(null);
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-50 transition-colors text-xs bg-transparent"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isCreatingNewCust}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white rounded-xl font-bold cursor-pointer shadow-md shadow-orange-600/10 transition-colors text-xs border-none"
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
                        selectedCustomerDetail.gender === 'female' ? 'bg-pink-50 text-pink-700 border border-pink-200' : selectedCustomerDetail.gender === 'male' ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {selectedCustomerDetail.gender === 'female' ? '👩 خانم' : selectedCustomerDetail.gender === 'male' ? '👨 آقا' : '👤 ثبت‌نشده'}
                      </span>
                      {SNAPFOOD_CUSTOMER_FIELDS_ENABLED && selectedCustomerDetail.isSnappfood && (
                        <span className="bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0">
                          🛵 مشتری اسنپ‌فود
                        </span>
                      )}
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
                        setEditCustGender(selectedCustomerDetail.gender === 'male' || selectedCustomerDetail.gender === 'female' ? selectedCustomerDetail.gender : '');
                        setEditCustCode(formatNumericIdentifier(selectedCustomerDetail.customerCode || selectedCustomerDetail.membershipCode) || '');
                        setEditCustIsSnappfood(Boolean(selectedCustomerDetail.isSnappfood));
                        setEditCustNotes(selectedCustomerDetail.notes || '');
                        setEditCustError(null);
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

                  {/* Customer Admin Notes (Read-only view) */}
                  {SNAPFOOD_CUSTOMER_FIELDS_ENABLED && (
                    <div className="border-t border-slate-200/40 pt-2.5">
                      <span className="font-bold text-[10px] text-slate-400 block mb-1">توضیحات پرونده (اداری / داخلی):</span>
                      <div className="bg-white p-2.5 rounded-xl border border-slate-150 text-[11px] text-slate-700 leading-relaxed font-medium min-h-[2.5rem]">
                        {selectedCustomerDetail.notes ? (
                          <p className="whitespace-pre-wrap">{selectedCustomerDetail.notes}</p>
                        ) : (
                          <p className="text-slate-400 text-[10px]">توضیحی برای این مشتری ثبت نشده است.</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 border-t border-slate-200/60 pt-3.5 text-center">
                    <div className="bg-white p-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1">فاکتورهای فعال</span>
                      <span className="font-black text-slate-900 text-xs">{selectedCustomerDetail.financialSummary ? selectedCustomerDetail.financialSummary.orderCount.toLocaleString('fa-IR') : '—'}</span>
                    </div>
                    <div className="bg-white p-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1">مجموع مبلغ فاکتورها</span>
                      <span className="font-black text-slate-900 text-xs">{selectedCustomerDetail.financialSummary ? formatMoney(selectedCustomerDetail.financialSummary.orderValue, displayUnit) : '—'}</span>
                    </div>
                    <div className="bg-white p-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1">پرداخت قطعی</span>
                      <span className="font-black text-emerald-600 text-xs">{selectedCustomerDetail.financialSummary ? formatMoney(selectedCustomerDetail.financialSummary.paidAmount, displayUnit) : '—'}</span>
                    </div>
                    <div className="bg-white p-2 sm:p-3 rounded-xl border border-slate-100 shadow-xs flex flex-col justify-center items-center">
                      <span className="text-slate-400 text-[9px] font-bold block mb-1">مانده بدهی</span>
                      <span className="font-black text-rose-600 text-xs">{selectedCustomerDetail.financialSummary ? formatMoney(selectedCustomerDetail.financialSummary.outstandingAmount, displayUnit) : '—'}</span>
                    </div>
                  </div>
                  {selectedCustomerDetail.financialSummary?.aging && selectedCustomerDetail.financialSummary.outstandingAmount > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center">
                      {([
                        ['age_0_30', '۰ تا ۳۰ روز', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
                        ['age_31_60', '۳۱ تا ۶۰ روز', 'bg-amber-50 text-amber-800 border-amber-200'],
                        ['age_61_90', '۶۱ تا ۹۰ روز', 'bg-orange-50 text-orange-800 border-orange-200'],
                        ['over_90', 'بیش از ۹۰ روز', 'bg-rose-50 text-rose-700 border-rose-200'],
                      ] as const).map(([key, label, tone]) => (
                        <div key={key} className={`rounded-lg border px-2 py-1.5 ${tone}`}>
                          <span className="block text-[9px] font-bold">سن بدهی {label}</span>
                          <span className="block text-[10px] font-black">{formatMoney(selectedCustomerDetail.financialSummary?.aging?.[key] ?? 0, displayUnit)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {((selectedCustomerDetail.financialSummary?.legacyPosUnreconciledAmount ?? 0)
                    + (selectedCustomerDetail.financialSummary?.legacyOnlineUnreconciledAmount ?? 0)) > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-bold text-amber-800 space-y-1">
                      <p>سوابق قدیمی POS بدون سند پرداخت قابل اتکا؛ تا زمان تطبیق نه بدهی قطعی‌اند و نه وصول قطعی:</p>
                      {(selectedCustomerDetail.financialSummary?.legacyPosUnreconciledAmount ?? 0) > 0 && (
                        <p>نقدی / کارت‌خوان: {formatMoney(selectedCustomerDetail.financialSummary?.legacyPosUnreconciledAmount ?? 0, displayUnit)}</p>
                      )}
                      {(selectedCustomerDetail.financialSummary?.legacyOnlineUnreconciledAmount ?? 0) > 0 && (
                        <p>روش آنلاین بدون Payment ledger: {formatMoney(selectedCustomerDetail.financialSummary?.legacyOnlineUnreconciledAmount ?? 0, displayUnit)}</p>
                      )}
                    </div>
                  )}

                  {/* Dossier tabs: keep invoices and settlement separate so a
                      customer with many invoices stays readable. */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCustomerDossierTab('invoices')}
                      className={`rounded-lg py-2 text-[11px] font-extrabold transition-all border-none cursor-pointer ${customerDossierTab === 'invoices' ? 'bg-white text-slate-900 shadow-xs' : 'bg-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                      فاکتورها و سوابق خرید
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerDossierTab('settlement')}
                      className={`rounded-lg py-2 text-[11px] font-extrabold transition-all border-none cursor-pointer ${customerDossierTab === 'settlement' ? 'bg-white text-slate-900 shadow-xs' : 'bg-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                      دریافت‌ها و تسویه
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerDossierTab('statement')}
                      className={`rounded-lg py-2 text-[11px] font-extrabold transition-all border-none cursor-pointer ${customerDossierTab === 'statement' ? 'bg-white text-slate-900 shadow-xs' : 'bg-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                      صورت‌حساب یکپارچه
                    </button>
                  </div>
                  {customerDossierTab === 'statement' && (
                    <CustomerStatementPanel
                      customerId={selectedCustomerDetail.id}
                      displayUnit={displayUnit}
                      onOpenOrder={(orderId) => {
                        setCustomerDossierTab('invoices');
                        setCustomerInvoiceFilter('all');
                        setCustomerInvoiceLimit(5);
                        setExpandedDossierOrderIds((previous) => ({ ...previous, [String(orderId)]: true }));
                      }}
                    />
                  )}
                  {customerDossierTab === 'settlement' && (
                    <>
                      <CustomerReceiptsPanel
                        adminUserId={adminUserId}
                        customerId={selectedCustomerDetail.id}
                        displayUnit={displayUnit}
                        orders={orders
                          .filter((o) => (
                            (o.customerId === selectedCustomerDetail.id || (!!selectedCustomerDetail.phone && o.customerPhone === selectedCustomerDetail.phone))
                            && (o.remainingAmount ?? Math.max(0, o.totalAmount - (o.paidAmount ?? 0))) > 0
                          ))
                          .map((o) => ({
                            id: o.id,
                            label: `فاکتور #${o.orderNumber}`,
                            remaining: o.remainingAmount ?? Math.max(0, o.totalAmount - (o.paidAmount ?? 0)),
                          }))}
                        onRecorded={() => {
                          void refreshAllOrders({ silent: true });
                          void fetchAdminCustomer(selectedCustomerDetail.id).then((fresh) => {
                            setSelectedCustomerDetail((prev) => (prev && prev.id === fresh.id ? fresh : prev));
                          });
                        }}
                      />
                    </>
                  )}
                  <div className="pt-2 text-[10px] text-slate-400 text-center">
                    تاریخ پیوستن: {formatIranDateTimeParts(selectedCustomerDetail.joinDate).date}
                  </div>
                </div>
              </div>

              {/* Specific Purchase orders history */}
              {customerDossierTab === 'invoices' && (() => {
                const custId = selectedCustomerDetail.id;
                const custPhone = selectedCustomerDetail.phone;
                const customerOrders = orders.filter(
                  o => (custId && o.customerId === custId) || (custPhone && o.customerPhone === custPhone)
                );
                const sortedCustomerOrders = [...customerOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                const remainingOf = (order: typeof customerOrders[number]) =>
                  order.remainingAmount ?? Math.max(0, order.totalAmount - (order.paidAmount ?? 0));
                const filteredCustomerOrders = sortedCustomerOrders.filter((order) => {
                  if (customerInvoiceFilter === 'open') {
                    return order.status !== 'cancelled' && order.status !== 'voided' && remainingOf(order) > 0;
                  }
                  if (customerInvoiceFilter === 'deferred') return order.settlementTerms === 'deferred';
                  if (customerInvoiceFilter === 'cancelled') return order.status === 'cancelled' || order.status === 'voided';
                  return true;
                });
                const visibleCustomerOrders = filteredCustomerOrders.slice(0, customerInvoiceLimit);
                const filterChips: Array<{ key: typeof customerInvoiceFilter; label: string }> = [
                  { key: 'all', label: `همه (${sortedCustomerOrders.length.toLocaleString('fa-IR')})` },
                  { key: 'open', label: 'بدهکار' },
                  { key: 'deferred', label: 'نسیه' },
                  { key: 'cancelled', label: 'لغو/باطل' },
                ];

                return (
                  <div className="space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h5 className="font-black text-xs sm:text-sm text-slate-900 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-orange-600" />
                        فاکتورها و سوابق خرید
                      </h5>
                      <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
                        {filterChips.map((chip) => (
                          <button
                            key={chip.key}
                            type="button"
                            onClick={() => { setCustomerInvoiceFilter(chip.key); setCustomerInvoiceLimit(5); }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all border-none cursor-pointer ${customerInvoiceFilter === chip.key ? 'bg-white text-orange-700 shadow-xs' : 'bg-transparent text-slate-500 hover:text-slate-800'}`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {visibleCustomerOrders.map(order => {
                        const isLoadingItems = Boolean(loadingCustomerOrderIds[order.id]);
                        const items = Array.isArray(order.items) ? order.items : [];
                        const totalLineCount = items.length;
                        const isExpanded = expandedDossierOrderIds[order.id] ?? (filteredCustomerOrders.length === 1);
                        const orderRemaining = remainingOf(order);
                        const isClosedOrder = order.status === 'cancelled' || order.status === 'voided';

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

                                {order.settlementTerms === 'deferred' && (
                                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200 shrink-0">نسیه</span>
                                )}

                                {order.paymentMethod && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 shrink-0">
                                    {order.paymentMethod === 'pos' ? '💳 کارتخوان' : order.paymentMethod === 'cash' ? '💵 نقدی' : order.paymentMethod === 'card_to_card' ? '💳 کارت به کارت' : '🌐 آنلاین'}
                                  </span>
                                )}
                                {!isClosedOrder && orderRemaining > 0 && (
                                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                                    مانده: {formatMoney(orderRemaining, displayUnit)}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/60">
                                <div className="text-right sm:text-left">
                                  <span className="text-[9px] text-slate-400 block">مبلغ کل</span>
                                  <span className="font-black text-slate-900 text-xs sm:text-sm font-mono">
                                    {formatMoneyValue(order.totalAmount, displayUnit)}{' '}
                                    <span className="text-[10px] font-normal text-slate-500">{currencyLabel(displayUnit)}</span>
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 border-r border-slate-200 pr-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedDossierOrderIds(prev => ({ ...prev, [order.id]: !isExpanded }))}
                                    className="text-[11px] text-slate-700 hover:text-slate-900 font-bold bg-white hover:bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200 cursor-pointer flex items-center gap-1 transition-all whitespace-nowrap"
                                    title="نمایش یا بستن اقلام فاکتور"
                                  >
                                    <ChevronRight className={`w-3 h-3 shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                                    <span>اقلام{totalLineCount > 0 ? ` (${totalLineCount.toLocaleString('fa-IR')})` : ''}</span>
                                  </button>
                                  {PAYMENT_LINKS_ENABLED && !order.isSnappfood && order.status !== 'cancelled' && order.status !== 'voided' && (
                                    <button
                                      type="button"
                                      onClick={() => setPaymentLinkOrder(order)}
                                      className="text-[11px] text-indigo-700 hover:text-indigo-800 font-bold bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-xl border border-indigo-200/70 cursor-pointer flex items-center gap-1 transition-all whitespace-nowrap"
                                      title="ایجاد لینک پرداخت"
                                    >
                                      <Link2 className="w-3 h-3 text-indigo-600 shrink-0" />
                                      <span>لینک پرداخت</span>
                                    </button>
                                  )}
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
                            {isExpanded && (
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
                                      تخفیف: {formatMoney(order.discount || 0, displayUnit)}
                                    </span>
                                  )}
                                  {Boolean(order.deliveryFee && order.deliveryFee > 0 && order.deliveryType !== 'pickup') && (
                                    <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-semibold">
                                      هزینه ارسال: {formatMoney(order.deliveryFee || 0, displayUnit)}
                                    </span>
                                  )}
                                  {Boolean((order.packagingFee ?? 0) > 0 && order.packagingType !== 'none') && (
                                    <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md font-semibold border border-amber-100">
                                      هزینه بسته‌بندی ({order.packagingType === 'special' ? 'ویژه' : 'ساده'}): {formatMoney(order.packagingFee || 0, displayUnit)}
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
                                            {formatMoneyValue((item.price || 0) * (item.quantity || 1), displayUnit)}
                                            <span className="text-[9px] font-normal text-slate-400 mr-1">{currencyLabel(displayUnit)}</span>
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
                            )}
                          </div>
                        );
                      })}

                      {filteredCustomerOrders.length === 0 && (
                        <div className="text-center py-10 bg-slate-50 rounded-xl text-slate-400 text-xs font-bold border border-dashed border-slate-200">
                          {sortedCustomerOrders.length === 0 ? 'سوابقی یافت نشد.' : 'فاکتوری با این فیلتر پیدا نشد.'}
                        </div>
                      )}

                      {filteredCustomerOrders.length > visibleCustomerOrders.length && (
                        <button
                          type="button"
                          onClick={() => setCustomerInvoiceLimit(prev => prev + 5)}
                          className="w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 text-[11px] font-extrabold text-slate-700 cursor-pointer"
                        >
                          نمایش ۵ فاکتور بیشتر (باقی‌مانده: {(filteredCustomerOrders.length - visibleCustomerOrders.length).toLocaleString('fa-IR')})
                        </button>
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
              onSubmit={handleQuickCustomerSubmit}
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
                disabled={isCreatingQuickCust}
                className="px-5 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white rounded-xl font-bold cursor-pointer shadow-md shadow-orange-600/10 transition-colors text-xs border-none"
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
            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700 bg-slate-50 flex-1">
              {/* Date Selection Card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-xs space-y-2">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-600 mb-1">
                      تاریخ فاکتورها (مثال: ۱۴۰۵/۰۴/۱۶):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="۱۴۰۵/۰۴/۱۶"
                        value={eodDateInput}
                        onChange={(e) => handleEodDateChange(e.target.value)}
                        className="w-36 bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-3 text-xs outline-none font-mono font-bold focus:border-orange-500 text-center"
                      />
                    </div>
                  </div>

                  <div className="text-left">
                    <p className="text-slate-400 text-[10px] font-bold">فاکتورهای واجد شرایط:</p>
                    <p className="font-extrabold text-orange-600 text-sm mt-0.5">
                      {ordersLoading ? 'در حال بارگذاری...' : activeEODData ? `${activeEODData.invoiceCount.toLocaleString('fa-IR')} فاکتور` : '—'}
                    </p>
                  </div>
                </div>

                {/* Single error slot with fixed min-height */}
                <div className="min-h-[18px] flex items-center">
                  {eodDateError && (
                    <span className="text-[11px] font-bold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {eodDateError}
                    </span>
                  )}
                </div>
              </div>

              {/* Data Content / Incomplete warning / Loading skeleton */}
              {ordersLoading ? (
                <div className="space-y-4 animate-pulse">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-100 h-24 rounded-xl"></div>
                    <div className="bg-slate-100 h-24 rounded-xl"></div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200/60 h-36"></div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200/60 h-36"></div>
                </div>
              ) : eodIncompleteMessage ? (
                <div className="bg-white p-6 rounded-xl border border-slate-200/70 text-center space-y-3 shadow-xs">
                  <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center mx-auto text-amber-600">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-700 leading-relaxed max-w-sm mx-auto">
                    {eodIncompleteMessage}
                  </p>
                </div>
              ) : activeEODData ? (
                <>
                  {/* Total sales grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100 flex flex-col justify-between">
                      <span className="text-[10px] text-orange-800 font-bold">جمع کل فروش خالص</span>
                      <span className="text-base font-black text-orange-600 mt-2">{formatMoney(activeEODData.totalSales, displayUnit)}</span>
                    </div>
                    <div className="bg-slate-100/50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                      <span className="text-[10px] text-slate-500 font-bold">کل تخفیف‌های ثبت شده</span>
                      <span className="text-base font-black text-slate-800 mt-2">{formatMoney(activeEODData.totalDiscounts, displayUnit)}</span>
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
                        <span className="font-extrabold text-slate-800">{formatMoney(activeEODData.cashSales, displayUnit)}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-slate-500 font-semibold">
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                          کارتخوان فروشگاه (POS)
                        </span>
                        <span className="font-extrabold text-slate-800">{formatMoney(activeEODData.posSales, displayUnit)}</span>
                      </div>

                      {(activeEODData.snappFoodCount > 0 || SNAPFOOD_POS_ENABLED) && (
                        <div className="flex justify-between items-center">
                          <span className="flex items-center gap-2 text-slate-500 font-semibold">
                            <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                            شامل: سفارش‌های اسنپ‌فود
                          </span>
                          <span className="font-extrabold text-slate-800">
                            {activeEODData.snappFoodCount.toLocaleString('fa-IR')} سفارش — {formatMoney(activeEODData.snappFoodAmount, displayUnit)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-slate-500 font-semibold">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                          درگاه پرداخت آنلاین (Online)
                        </span>
                        <span className="font-extrabold text-slate-800">{formatMoney(activeEODData.onlineSales, displayUnit)}</span>
                      </div>

                      {(CARD_TO_CARD_ENABLED || activeEODData.cardToCardSales > 0) && (
                        <div className="flex justify-between items-center">
                          <span className="flex items-center gap-2 text-slate-500 font-semibold">
                            <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                            کارت به کارت
                          </span>
                          <span className="font-extrabold text-slate-800">{formatMoney(activeEODData.cardToCardSales, displayUnit)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dish sales */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3 shadow-xs">
                    <h5 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 text-[11px]">فروش غذاها به ترتیب تعداد</h5>
                    
                    {activeEODData.popularDishes.length > 0 ? (
                      <div className="space-y-2.5 pr-1 pl-1">
                        {activeEODData.popularDishes.map((dish, index) => (
                          <div key={index} className="flex justify-between items-center text-[11px] border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 h-5 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-slate-500 text-[10px]">
                                {(index + 1).toLocaleString('fa-IR')}
                              </span>
                              <span className="font-bold text-slate-800">{dish.name}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-slate-500"><strong className="text-slate-800 font-black">{dish.quantity.toLocaleString('fa-IR')}</strong> عدد</span>
                              <span className="font-extrabold text-slate-700 font-mono text-[10px]">{formatMoney(dish.revenue, displayUnit)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : activeEODData.invoiceCount > 0 ? (
                      <div className="text-center py-4 space-y-1.5">
                        <p className="text-slate-400 font-bold text-xs">—</p>
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-1.5 inline-block font-medium">
                          اطلاعات اقلام کامل نیست
                        </div>
                      </div>
                    ) : (
                      <p className="text-center py-4 text-slate-400 font-medium">هیچ سفارشی برای این تاریخ ثبت نشده است.</p>
                    )}
                  </div>
                </>
              ) : null}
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
                disabled={ordersLoading || Boolean(eodDateError) || !activeEODData || Boolean(eodIncompleteMessage)}
                onClick={() => window.print()}
                className="flex-[2] bg-slate-900 hover:bg-slate-950 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg active:scale-[0.99] text-xs border-none"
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
              <p className="text-[9px] mt-0.5">تاریخ گزارش: {activeEODData ? activeEODData.date : eodEffectiveDate}</p>
            </div>
            
            <div className="border-t border-dashed border-slate-400 my-3"></div>
            
            <div className="space-y-1.5 text-[10px]">
              <div className="flex justify-between">
                <span>تعداد فاکتورهای تسویه شده:</span>
                <span className="font-bold">{(activeEODData || todayEODData).invoiceCount.toLocaleString('fa-IR')} عدد</span>
              </div>
              <div className="flex justify-between">
                <span>کل تخفیف‌های اعطا شده:</span>
                <span className="font-bold">{formatMoney((activeEODData || todayEODData).totalDiscounts, displayUnit)}</span>
              </div>
              <div className="border-t border-dotted border-slate-300 my-1"></div>
              <div className="flex justify-between font-black text-xs">
                <span>جمع کل فروش خالص:</span>
                <span>{formatMoney((activeEODData || todayEODData).totalSales, displayUnit)}</span>
              </div>
            </div>
            
            <div className="border-t border-dashed border-slate-400 my-3"></div>
            
            <p className="text-[9px] font-black mb-1.5 text-right">تفکیک صندوق و درگاه‌های پرداخت:</p>
            <div className="space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span>صندوق نقدی (Cash):</span>
                <span>{formatMoney((activeEODData || todayEODData).cashSales, displayUnit)}</span>
              </div>
              <div className="flex justify-between">
                <span>کارتخوان فروشگاه (POS):</span>
                <span>{formatMoney((activeEODData || todayEODData).posSales, displayUnit)}</span>
              </div>
              {(((activeEODData || todayEODData)?.snappFoodCount ?? 0) > 0 || SNAPFOOD_POS_ENABLED) && (
                <div className="flex justify-between">
                  <span>شامل: سفارش‌های اسنپ‌فود:</span>
                  <span>
                    {(activeEODData || todayEODData).snappFoodCount.toLocaleString('fa-IR')} سفارش — {formatMoney((activeEODData || todayEODData).snappFoodAmount, displayUnit)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>درگاه پرداخت آنلاین (Online):</span>
                <span>{formatMoney((activeEODData || todayEODData).onlineSales, displayUnit)}</span>
              </div>
              {(CARD_TO_CARD_ENABLED || (activeEODData || todayEODData).cardToCardSales > 0) && (
                <div className="flex justify-between">
                  <span>کارت به کارت:</span>
                  <span>{formatMoney((activeEODData || todayEODData).cardToCardSales, displayUnit)}</span>
                </div>
              )}
            </div>
            
            <div className="border-t border-dashed border-slate-400 my-3"></div>
            
            <p className="text-[9px] font-black mb-1.5 text-right">آمار فروش غذاها به ترتیب تعداد:</p>
            <table className="w-full text-right text-[9px]">
              <thead>
                <tr className="border-b border-dashed border-slate-300 font-bold">
                  <th className="pb-1 text-right">نام غذا</th>
                  <th className="pb-1 text-center">تعداد</th>
                  <th className="pb-1 text-left">مجموع فروش ({currencyLabel(displayUnit)})</th>
                </tr>
              </thead>
              <tbody>
                {(activeEODData || todayEODData).popularDishes.length > 0 ? (
                  (activeEODData || todayEODData).popularDishes.map((dish, index) => (
                    <tr key={index} className="border-b border-dotted border-slate-200">
                      <td className="py-1 text-right">{dish.name}</td>
                      <td className="py-1 text-center font-bold">{dish.quantity.toLocaleString('fa-IR')}</td>
                      <td className="py-1 text-left">{formatMoneyValue(dish.revenue, displayUnit)}</td>
                    </tr>
                  ))
                ) : (activeEODData || todayEODData).invoiceCount > 0 ? (
                  <tr className="border-b border-dotted border-slate-200">
                    <td colSpan={3} className="py-2 text-center text-slate-500 font-medium">اطلاعات اقلام کامل نیست</td>
                  </tr>
                ) : (
                  <tr className="border-b border-dotted border-slate-200">
                    <td colSpan={3} className="py-2 text-center text-slate-400 font-medium">سفارشی ثبت نشده است</td>
                  </tr>
                )}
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
        onCreatePaymentLink={PAYMENT_LINKS_ENABLED && selectedInvoiceOrder && !selectedInvoiceOrder.isSnappfood ? () => {
          const target = selectedInvoiceOrder;
          setSelectedInvoiceOrder(null);
          setPaymentLinkOrder(target);
        } : undefined}
        onSendSMS={selectedInvoiceOrder ? async () => {
          try {
            const result = await sendAdminInvoiceSms(selectedInvoiceOrder.id);
            recordLocalMutation();
            const nowIso = new Date().toISOString();
            const merged: Order = {
              ...selectedInvoiceOrder,
              invoiceSmsStatus: (result.invoice_sms_status || result.status || 'sent') as 'sent' | 'failed' | 'unsent',
              invoiceSmsSentAt: result.invoice_sms_sent_at || nowIso,
              invoiceSmsCount: result.invoice_sms_count ?? ((selectedInvoiceOrder.invoiceSmsCount ?? 0) + 1),
            };
            setOrders(prev => prev.map(o => o.id === selectedInvoiceOrder.id ? merged : o));
            setSelectedInvoiceOrder(merged);
          } catch (err) {
            recordLocalMutation();
            setOrders(prev => prev.map(o => o.id === selectedInvoiceOrder.id ? { ...o, invoiceSmsStatus: 'failed' } : o));
            setSelectedInvoiceOrder(prev => prev ? { ...prev, invoiceSmsStatus: 'failed' } : null);
            throw err;
          }
        } : undefined}
        onSendSnappFoodSMS={selectedInvoiceOrder?.snappfoodDiscount ? async () => {
          await sendAdminSnappFoodDiscountSms(selectedInvoiceOrder.id);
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
              {isApiConnected && (
                <OrderRefundPanel orderId={editingOrder.id} displayUnit={displayUnit} />
              )}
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
                          <div key={item.menuItemId} className="min-w-0 max-w-full bg-slate-50 p-2.5 rounded-xl border border-slate-150 flex flex-wrap items-center justify-between gap-2">
                            <div className="space-y-0.5 max-w-[50%]">
                              <span className="font-bold text-slate-900 truncate block">{item.name}</span>
                              <span className="text-[10px] text-slate-400 block font-mono">{formatMoney(item.price, displayUnit)}</span>
                            </div>

                            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                              <SalesQtyStepper
                                size="edit"
                                unit={item.unit ?? menuItems.find(m => m.id === item.menuItemId)?.unit}
                                quantity={item.quantity}
                                maxQty={menuItems.find(m => m.id === item.menuItemId)?.dailyStock}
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">
                          تخفیف (مبلغ یا درصد):
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="text"
                            placeholder="مثلاً ۵۰۰۰۰ یا ۱۰٪"
                            value={editingOrderDiscountInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setEditingOrderDiscountInput(raw);
                              const check = parseSmartDiscountInput(raw, displayUnit);
                              setEditingOrderDiscountMode(check.mode);
                              if (check.ok) {
                                setEditingOrderDiscount(check.amount);
                                setEditingOrderDiscountPercent(check.percent);
                                setEditingOrderError(null);
                              } else {
                                setEditingOrderError(`تخفیف نامعتبر: ${check.message || 'مقدار تخفیف نامعتبر است.'}`);
                              }
                            }}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 pr-3 pl-10 font-mono text-xs text-left outline-none"
                          />
                          <span
                            className={`absolute left-2.5 top-1.5 text-[10px] pointer-events-none ${
                              editingOrderDiscountMode === 'percent' ? 'text-sky-700 font-extrabold' : 'text-slate-400 font-medium'
                            }`}
                          >
                            {editingOrderDiscountMode === 'percent' ? '٪' : currencyLabel(displayUnit)}
                          </span>
                        </div>
                        {editingOrderDiscountMode === 'percent' && editingOrderDiscountPercent > 0 && (
                          <span className="text-[9px] text-emerald-700 font-bold block mt-0.5">
                            معادل: {formatMoney(effectiveEditingOrderDiscount, displayUnit)}
                          </span>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">هزینه ارسال پیک ({currencyLabel(displayUnit)}):</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editingOrderDeliveryFeeInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setEditingOrderDeliveryFeeInput(raw);
                            const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                            if (check.ok) {
                              setEditingOrderDeliveryFee(check.apiAmount);
                              setEditingOrderError(null);
                            } else {
                              setEditingOrderError(`هزینه ارسال نامعتبر: ${check.message}`);
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-3 font-mono text-xs text-left outline-none"
                        />
                      </div>
                    </div>

                    {/* Snappfood source classification is editable independently from the recorded payment method. */}
                    {SNAPFOOD_POS_ENABLED && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={editingOrderIsSnappfood}

                            onChange={(e) => setEditingOrderIsSnappfood(e.target.checked)}
                            className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                          />
                          <span className="text-[11px] font-bold text-slate-700">مشتری اسنپ‌فود</span>
                        </label>
                        {editingOrderIsSnappfood && (
                          <span className="text-[10px] text-sky-700 font-bold bg-sky-100/70 px-2 py-0.5 rounded-md">
                            {editingOrder.paymentMethod === 'card_to_card' ? (editingOrder.paymentReconciliationRequired ? 'ثبت قدیمی؛ وضعیت مالی نامشخص' : 'رکورد قدیمی کارت‌به‌کارت') : 'منبع سفارش اسنپ‌فود؛ روش پرداخت ثبت‌شده مستقل است'}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">روش پرداخت:</label>
                        <select
                          value={editingOrderPaymentMethod}
                          onChange={(e) => setEditingOrderPaymentMethod(e.target.value as any)}
                          disabled={Boolean(editingOrder.paymentMethod === 'card_to_card')}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold outline-none focus:border-sky-500"
                        >
                          <>
                            <option value="pos">کارتخوان</option>
                            <option value="cash">نقدی / حضوری</option>
                            <option value="online">آنلاین</option>
                            {editingOrder.paymentMethod === 'card_to_card' && (
                              <option value="card_to_card">ثبت قدیمی کارت‌به‌کارت</option>
                            )}
                          </>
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
                        {editingOrder.invoiceEditable === false ? ' — اطلاعات غیرمالی قابل اصلاح است؛ مسیر تعدیل مالی اقلام و مبلغ فاکتور تسویه‌شده هنوز در حال پیاده‌سازی است.' : ''}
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
                                  جمع قبل {formatMoney(Number((row.meta as any).before_totals.total_amount ?? 0), displayUnit)}
                                  {' → '}
                                  جمع بعد {formatMoney(Number((row.meta as any).after_totals.total_amount ?? 0), displayUnit)}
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
                              className="w-full min-w-0 max-w-full overflow-hidden text-right bg-white p-2.5 rounded-xl border border-slate-150 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <div className="space-y-0.5">
                                  <span className="font-bold text-slate-800">{item.name}</span>
                                  <span className="text-[10px] text-slate-400 block font-mono font-bold">{formatMoney(item.price, displayUnit)} / {getSalesUnitConfig(item.unit).shortLabel}</span>
                                </div>
                              </div>
                              <KgCardQty
                                compact
                                enforceMaxLive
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
                        <div
                          key={item.id}
                          onClick={() => handleAddEditingOrderItem(item)}
                          className="w-full min-w-0 max-w-full overflow-hidden text-right bg-white hover:bg-slate-50 p-2.5 rounded-xl border border-slate-150 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <span className="font-bold text-slate-800 block truncate">{item.name}</span>
                            <span className="text-[10px] text-slate-400 block font-mono font-bold">{formatMoney(item.price, displayUnit)} / {getSalesUnitConfig(item.unit).shortLabel}</span>
                          </div>
                          <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2">
                            <SalesQtyStepper
                              size="edit"
                              unit={item.unit}
                              quantity={selectedQty}
                              maxQty={item.dailyStock}
                              showCountUnitLabel
                              onChange={(qty) => setEditingOrderItemQty(item, qty)}
                            />
                            <span className="px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-extrabold rounded-lg text-[10px] transition-colors flex items-center gap-0.5">
                              <Plus className="w-3 h-3" />
                              افزودن
                            </span>
                          </div>
                        </div>
                        );
                      })}
                  </div>
                </div>

              </div>

              {/* Calculation summary section */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-600">
                  <span>جمع اقلام سفارش:</span>
                  <span className="font-bold font-mono">{formatMoney(editingOrderSubtotal, displayUnit)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>
                    تخفیف{editingOrderDiscountMode === 'percent' && editingOrderDiscountPercent > 0 ? ` (${editingOrderDiscountPercent.toLocaleString('fa-IR')}٪)` : ''}:
                  </span>
                  <span className="font-bold font-mono text-red-600">{formatMoney(effectiveEditingOrderDiscount, displayUnit)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>هزینه پیک:</span>
                  <span className="font-bold font-mono">{formatMoney(editingOrderDeliveryFee, displayUnit)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-900 border-t border-slate-200 pt-2 font-extrabold text-[13px]">
                  <span>مبلغ کل فاکتور نهایی:</span>
                  <span className="text-orange-600 font-mono font-black">{formatMoney(editingOrderCalculatedTotal, displayUnit)}</span>
                </div>
              </div>
            </div>

            {/* Footer: Fixed */}
            <div className="p-4 bg-white border-t border-slate-150 flex justify-between items-center gap-2 shrink-0">
              <div>
                {PAYMENT_LINKS_ENABLED && !editingOrder.isSnappfood && editingOrder.status !== 'cancelled' && editingOrder.status !== 'voided' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingOrder;
                      setEditingOrder(null);
                      setPaymentLinkOrder(target);
                    }}
                    className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold rounded-xl cursor-pointer text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>ایجاد لینک پرداخت</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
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
                  onClick={() => { void handleSaveOrderEdit(); }}
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer shadow-lg shadow-sky-600/10 text-xs border-none transition-colors flex items-center gap-1"
                >
                  {editingOrderSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>ثبت تغییرات سفارش</span>
                </button>
              </div>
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
                disabled={isDeletingCustomer}
                onClick={handleDeleteCustomerConfirm}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 text-xs border-none transition-colors"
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
              onSubmit={handleEditCustomerSubmit}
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
                      onClick={() => setEditCustGender('')}
                      className={`flex-1 py-2 px-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        editCustGender === ''
                          ? 'bg-slate-600 text-white border-slate-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      👤 ثبت‌نشده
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

              {/* Snappfood and Notes fields for Admin */}
              {SNAPFOOD_CUSTOMER_FIELDS_ENABLED && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-3 text-right">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editCustIsSnappfood}
                      onChange={(e) => setEditCustIsSnappfood(e.target.checked)}
                      className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-700">مشتری اسنپ‌فود</span>
                  </label>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[11px] font-bold text-slate-600">توضیحات (اداری/داخلی):</label>
                      <span className="text-[10px] font-mono text-slate-400">
                        {editCustNotes.length.toLocaleString('fa-IR')} / ۵۰۰
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={editCustNotes}
                      onChange={(e) => setEditCustNotes(e.target.value.slice(0, 500))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:border-sky-500 font-medium resize-none"
                      placeholder="توضیحات اختیاری درباره مشتری (فقط برای ادمین)..."
                    />
                  </div>
                </div>
              )}

              <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-[10px] leading-relaxed border border-amber-150 text-right">
                <strong className="block mb-0.5">تطبیق فاکتورها:</strong>
                با ویرایش نام یا تلفن، فاکتورهای قبلی و جدید متصل به این شماره به طور خودکار همگام خواهند شد.
              </div>
              </div>

              {/* Single dedicated error slot */}
              <div className="min-h-[1.25rem] flex items-center justify-center px-4" aria-live="polite">
                {editCustError && (
                  <p className="text-[11px] font-bold text-red-600 text-center select-none" dir="rtl">
                    {editCustError}
                  </p>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-white border-t border-slate-150 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCustomer(null);
                    setEditCustError(null);
                  }}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-xl cursor-pointer text-xs transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isSavingEditCustomer}
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold rounded-xl cursor-pointer flex items-center gap-1 shadow-lg shadow-sky-600/10 transition-colors text-xs border-none"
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
                  setMenuFormPriceInput('');
                  setMenuFormPriceError(null);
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
                        {getSalesUnitConfig(menuFormUnit, displayUnit).priceLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={menuFormPriceInput}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setMenuFormPriceInput(raw);
                          const check = validateMoneyInput(raw, displayUnit, { allowZero: false });
                          if (check.ok) {
                            setMenuFormPrice(check.apiAmount);
                            setMenuFormPriceError(null);
                          } else {
                            setMenuFormPriceError(check.message);
                          }
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs font-bold outline-none focus:border-orange-500 font-mono text-slate-800"
                        placeholder={
                          displayUnit === 'rial'
                            ? (menuFormUnit === 'kg' ? 'مثال: 3200000' : 'مثال: 1950000')
                            : (menuFormUnit === 'kg' ? 'مثال: 320000' : 'مثال: 195000')
                        }
                      />
                      {menuFormPriceError && (
                        <p className="text-[10px] text-red-600 font-bold mt-1">{menuFormPriceError}</p>
                      )}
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
                    setMenuFormPriceInput('');
                    setMenuFormPriceError(null);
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
                  disabled={isSavingMenuItem}
                  className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-orange-600/10 border-none animate-pulse-slow"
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
                disabled={isDeletingMenuItem}
                onClick={handleDeleteMenuItemConfirm}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-bold rounded-xl cursor-pointer shadow-md shadow-red-600/10 text-xs border-none transition-colors"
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
                      disabled={isAddingCategory}
                      onClick={handleAddCategory}
                      className="w-full sm:w-auto h-10 px-4 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-xl transition-all shadow-xs active:scale-[0.98] cursor-pointer shrink-0 flex items-center justify-center gap-1.5 border-none whitespace-nowrap"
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
                              {formatMoney(195000, displayUnit)}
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
                                  disabled={isRenamingCategory}
                                  onClick={() => handleRenameCategory(cat.id)}
                                  className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border-none flex items-center justify-center gap-1 shadow-xs"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>ذخیره</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCategoryId(null);
                                    setEditingCategoryNameInput('');
                                    setEditingCategorySortOrderInput('0');
                                    setEditingCategoryColorInput('#ea580c');
                                  }}
                                  className="flex-1 sm:flex-initial bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border-none flex items-center justify-center gap-1"
                                >
                                  <X className="w-4 h-4" />
                                  <span>انصراف</span>
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                              <label htmlFor={`category-sort-order-${cat.id}`} className="text-[11px] font-bold text-slate-600 whitespace-nowrap">ترتیب نمایش</label>
                              <input
                                id={`category-sort-order-${cat.id}`}
                                type="number"
                                min={0}
                                step={1}
                                value={editingCategorySortOrderInput}
                                onChange={(e) => setEditingCategorySortOrderInput(e.target.value)}
                                className="w-full sm:w-28 bg-orange-50/60 border border-orange-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 outline-none"
                              />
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
                                  setEditingCategorySortOrderInput(String(cat.sortOrder ?? 0));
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
                                disabled={isDeletingCategory}
                                onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                title="حذف دسته‌بندی"
                                className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer border-none flex items-center justify-center shrink-0"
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
                        type="text"
                        inputMode="numeric"
                        value={packagingPriceInputs[type]}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setPackagingPriceInputs(prev => ({ ...prev, [type]: raw }));
                          const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                          if (check.ok) {
                            setPackagingPrices(prev => ({ ...prev, [type]: check.apiAmount }));
                            setPackagingPriceErrors(prev => ({ ...prev, [type]: undefined }));
                          } else {
                            setPackagingPriceErrors(prev => ({ ...prev, [type]: check.message }));
                          }
                        }}
                        className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-lg py-1.5 pr-2.5 pl-11 text-xs font-bold text-slate-800 outline-none transition-all font-mono"
                        placeholder="۰"
                      />
                      <span className="absolute left-2.5 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">
                        {currencyLabel(displayUnit)}
                      </span>
                    </div>
                    {packagingPriceErrors[type] && (
                      <p className="text-[10px] text-red-600 font-bold">{packagingPriceErrors[type]}</p>
                    )}
                  </div>
                ))}

                {/* Fixed Delivery Fee */}
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <MotorcycleIcon className="w-3.5 h-3.5 text-blue-600" />
                      <label className="text-xs font-extrabold text-slate-800">
                        کرایه پیش‌فرض پیک:
                      </label>
                    </div>
                    <span className="text-[10px] text-slate-400 font-normal">پایه ارسال</span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={posDeliveryFeeFixedInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setPosDeliveryFeeFixedInput(raw);
                        const check = validateMoneyInput(raw, displayUnit, { allowEmptyAsZero: true });
                        if (check.ok) {
                          setPosDeliveryFeeFixed(check.apiAmount);
                          setSettingsDelivery(check.apiAmount);
                          setPosDeliveryFeeFixedError(null);
                        } else {
                          setPosDeliveryFeeFixedError(check.message);
                        }
                      }}
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-lg py-1.5 pr-2.5 pl-11 text-xs font-bold text-slate-800 outline-none transition-all font-mono"
                      placeholder="۰"
                    />
                    <span className="absolute left-2.5 top-2 text-[10px] text-slate-400 font-medium pointer-events-none">
                      {currencyLabel(displayUnit)}
                    </span>
                  </div>
                  {posDeliveryFeeFixedError && (
                    <p className="text-[10px] text-red-600 font-bold">{posDeliveryFeeFixedError}</p>
                  )}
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

      {/* ADMIN PAYMENT LINK MANAGEMENT MODAL */}
      {PAYMENT_LINKS_ENABLED && LazyAdminPaymentLinkModal && paymentLinkOrder && (
        <React.Suspense fallback={null}>
          <LazyAdminPaymentLinkModal
            order={paymentLinkOrder}
            settings={settings}
            apiOnline={apiOnline}
            onClose={() => setPaymentLinkOrder(null)}
            onNotify={(message, type) => setAdminToast({ message, type })}
            onOrderPaymentSynced={(orderId, paymentStatus, paidAmount) => {
              recordLocalMutation();
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        paymentStatus,
                        ...(paidAmount !== undefined ? { paidAmount } : {}),
                      }
                    : o,
                ),
              );
              setPaymentLinkOrder((prev) =>
                prev && prev.id === orderId
                  ? {
                      ...prev,
                      paymentStatus,
                      ...(paidAmount !== undefined ? { paidAmount } : {}),
                    }
                  : prev,
              );
            }}
          />
        </React.Suspense>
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
