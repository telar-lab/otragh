/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Category {
  id: string;
  name: string;
  slug?: string;
  version?: number;
  sortOrder?: number;
  backgroundColor?: string; // Hex color for visual identification (e.g., '#ea580c')
}

export const STOREFRONT_ALL_CATEGORY: Category = { id: 'all', name: 'همه آیتم‌ها' };

const OFFLINE_DEMO_CATEGORIES: Category[] = [
  { id: 'roasted', name: 'برشته و زغالی' },
  { id: 'crispy', name: 'سوخاری و کرانچی' },
  { id: 'combos', name: 'پکیج‌های اقتصادی' },
  { id: 'sides', name: 'پیش‌غذا و دورچین' },
  { id: 'drinks', name: 'نوشیدنی‌ها' },
];

/** Live catalog only. Demo names are for offline SPA, not an empty server catalog. */
export function resolveStorefrontCategories(
  catalog: Category[],
  menuItems: Array<{ category?: string }>,
  options?: { apiOnline?: boolean },
): Category[] {
  const list: Category[] = [STOREFRONT_ALL_CATEGORY];
  const addedIds = new Set<string>(['all']);

  catalog.forEach((category) => {
    list.push({ id: category.id, name: category.name });
    addedIds.add(category.id);
    addedIds.add(category.name);
  });

  menuItems.forEach((item) => {
    if (item.category && !addedIds.has(item.category)) {
      list.push({ id: item.category, name: item.category });
      addedIds.add(item.category);
    }
  });

  if (list.length === 1 && options?.apiOnline === false) {
    OFFLINE_DEMO_CATEGORIES.forEach((category) => {
      list.push(category);
      addedIds.add(category.id);
    });
  }

  return list;
}

export interface CategoryColorSwatch {
  id: string;
  name: string;
  hex: string;
  lightBg?: string;
  border?: string;
}

export const CATEGORY_COLOR_SWATCHES: CategoryColorSwatch[] = [
  { id: 'roasted', name: 'نارنجی برشته', hex: '#ea580c', lightBg: '#fff7ed', border: '#fdba74' },
  { id: 'crispy', name: 'قرمز سوخاری', hex: '#dc2626', lightBg: '#fef2f2', border: '#fca5a5' },
  { id: 'rose', name: 'رز و پیتزا', hex: '#e11d48', lightBg: '#fff1f2', border: '#fda4af' },
  { id: 'amber', name: 'کهربایی / برگر', hex: '#d97706', lightBg: '#fffbeb', border: '#fcd34d' },
  { id: 'gold', name: 'طلایی سیب‌زمینی', hex: '#ca8a04', lightBg: '#fefce8', border: '#fde047' },
  { id: 'emerald', name: 'سبز زمردی سالاد', hex: '#059669', lightBg: '#ecfdf5', border: '#6ee7b7' },
  { id: 'green', name: 'سبز پیش‌غذا', hex: '#16a34a', lightBg: '#f0fdf4', border: '#86efac' },
  { id: 'teal', name: 'فیروزه‌ای / موهیتو', hex: '#0d9488', lightBg: '#f0fdfa', border: '#5eead4' },
  { id: 'drinks', name: 'آبی نوشیدنی', hex: '#0284c7', lightBg: '#f0f9ff', border: '#7dd3fc' },
  { id: 'indigo', name: 'نیلی ساندویچ', hex: '#4f46e5', lightBg: '#eef2ff', border: '#a5b4fc' },
  { id: 'combos', name: 'بنفش پکیج اقتصادی', hex: '#7c3aed', lightBg: '#f5f3ff', border: '#c4b5fd' },
  { id: 'purple', name: 'ارغوانی دسر', hex: '#c026d3', lightBg: '#fdf4ff', border: '#f0abfc' },
  { id: 'pink', name: 'صورتی بستنی', hex: '#db2777', lightBg: '#fdf2f8', border: '#f9a8d4' },
  { id: 'brown', name: 'قهوه‌ای بریان', hex: '#854d0e', lightBg: '#fefce8', border: '#fde047' },
  { id: 'slate', name: 'طوسی متالیک', hex: '#475569', lightBg: '#f8fafc', border: '#cbd5e1' },
];

export interface User {
  id: string;
  username: string;
  name: string;
  phone: string;
  address: string;
  addresses?: string[];
  loyaltyPoints?: number; // Loyalty club points (e.g. 1 point per 10,000 Tomans)
  password?: string;
  role: 'admin' | 'customer';
  membershipCode?: string; // Subscription/Membership code
  customerCode?: string; // Sequential subscriber code (e.g., 1001)
  createdByAdmin?: boolean;
  gender?: 'male' | 'female' | string; // 'male' (آقا) or 'female' (خانم)
  birthDate?: string; // Solar birthday date (e.g., ۱۳۶۵/۰۶/۱۵ or 1365/06/15)
}

export type SalesUnit = 'portion' | 'kg';

export interface SalesUnitConfig {
  id: SalesUnit;
  label: string;
  shortLabel: string;
  priceLabel: string;
  stockLabel: string;
  stockPlaceholder: string;
  defaultStep: number;
  minStep: number;
}

export const SALES_UNIT_OPTIONS: readonly SalesUnitConfig[] = [
  {
    id: 'portion',
    label: 'عددی / تعدادی (هر عدد با قیمت مشخص)',
    shortLabel: 'عدد',
    priceLabel: 'قیمت هر عدد (به ریال):',
    stockLabel: 'تعداد قابل سفارش امروز (موجودی روزانه):',
    stockPlaceholder: 'مثال: ۵۰ عدد (خالی برای نامحدود)',
    defaultStep: 1,
    minStep: 1,
  },
  {
    id: 'kg',
    label: 'کیلوگرم (وزنی)',
    shortLabel: 'کیلوگرم',
    priceLabel: 'قیمت هر کیلوگرم (به ریال):',
    stockLabel: 'میزان موجودی امروز (کیلوگرم):',
    stockPlaceholder: 'مثال: ۱۲.۵ (خالی برای نامحدود)',
    defaultStep: 0.25,
    minStep: 0.001,
  },
] as const;

export function getSalesUnitConfig(
  unit?: string | null,
  moneyUnit: 'toman' | 'rial' = 'rial',
): SalesUnitConfig {
  const base = !unit
    ? SALES_UNIT_OPTIONS[0]
    : SALES_UNIT_OPTIONS.find(u => u.id === unit)
      ?? (unit === 'کیلوگرم' || unit === 'کیلو' ? SALES_UNIT_OPTIONS[1] : SALES_UNIT_OPTIONS[0]);
  const currencyName = moneyUnit === 'toman' ? 'تومان' : 'ریال';
  return {
    ...base,
    priceLabel: base.id === 'kg'
      ? `قیمت هر کیلوگرم (به ${currencyName}):`
      : `قیمت هر عدد (به ${currencyName}):`,
  };
}

export function roundSalesQty(qty: number, unit?: string | null): number {
  const scale = getSalesUnitConfig(unit).id === 'kg' ? 1000 : 1;
  return Math.round(qty * scale) / scale;
}

export function salesQtyStep(unit?: string | null): number {
  return getSalesUnitConfig(unit).defaultStep;
}

export function initialSalesQty(unit?: string | null): number {
  return getSalesUnitConfig(unit).defaultStep;
}

export function isKgUnit(unit?: string | null): boolean {
  return getSalesUnitConfig(unit).id === 'kg';
}

export function formatSalesQty(qty: number, unit?: string | null): string {
  const config = getSalesUnitConfig(unit);
  const milli = Math.round(Math.abs(qty) * 1000);
  const hasFraction = milli % 1000 !== 0;
  const formatted = qty.toLocaleString('fa-IR', {
    minimumFractionDigits: config.id === 'kg' && hasFraction ? 3 : 0,
    maximumFractionDigits: config.id === 'kg' ? 3 : 0,
  });
  return `${formatted} ${config.shortLabel}`;
}

export function formatStockQty(qty: number, unit?: string | null): string {
  const config = getSalesUnitConfig(unit);
  if (config.id !== 'kg') {
    return formatSalesQty(qty, unit);
  }
  const formatted = qty.toLocaleString('fa-IR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
  return `${formatted} ${config.shortLabel}`;
}

const DEFAULT_ROAST_VARIANT = 'معمولی';

export function catalogMenuItemId(id: string): string {
  const match = String(id).match(/^(\d+)/);
  return match ? match[1] : String(id);
}

export function cartLineVariantKey(item: { id: string }): string {
  const catalogId = catalogMenuItemId(item.id);
  const prefix = `${catalogId}-`;
  if (item.id === catalogId || !item.id.startsWith(prefix)) {
    return '';
  }
  const rest = item.id.slice(prefix.length);
  if (
    rest === ''
    || rest === DEFAULT_ROAST_VARIANT
    || rest === `${DEFAULT_ROAST_VARIANT}-`
    || rest === `${DEFAULT_ROAST_VARIANT}--`
  ) {
    return '';
  }
  return rest;
}

export function isSameCartLine(a: { id: string }, b: { id: string }): boolean {
  return catalogMenuItemId(a.id) === catalogMenuItemId(b.id)
    && cartLineVariantKey(a) === cartLineVariantKey(b);
}

export function formatKgInputValue(qty: number): string {
  const milli = Math.round(Math.abs(qty) * 1000);
  const whole = Math.floor(milli / 1000);
  const frac = String(milli % 1000).padStart(3, '0');
  return `${qty < 0 ? '-' : ''}${whole}.${frac}`;
}

export type ParseSalesQtyFailure = 'empty' | 'numeric' | 'decimals' | 'portion' | 'negative' | 'zero';

export type ParseSalesQtyResult =
  | { ok: true; qty: number }
  | { ok: false; code: ParseSalesQtyFailure };

export function parseSalesQtyInput(raw: string, unit?: string | null): ParseSalesQtyResult {
  const config = getSalesUnitConfig(unit);
  const normalized = String(raw)
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٫،,]/g, '.')
    .trim();

  if (normalized === '' || normalized === '.') {
    return { ok: false, code: 'empty' };
  }
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, code: 'numeric' };
  }
  if (normalized.startsWith('-')) {
    return { ok: false, code: 'negative' };
  }

  const [wholePart, fracPart = ''] = normalized.split('.');
  if (config.id === 'portion') {
    if (fracPart.replace(/0/g, '') !== '') {
      return { ok: false, code: 'portion' };
    }
    const qty = Number.parseInt(wholePart, 10);
    if (!Number.isFinite(qty)) return { ok: false, code: 'numeric' };
    if (qty === 0) return { ok: false, code: 'zero' };
    return { ok: true, qty };
  }

  if (fracPart.length > 3) {
    return { ok: false, code: 'decimals' };
  }

  const milli = Number.parseInt(wholePart, 10) * 1000 + Number.parseInt(fracPart.padEnd(3, '0') || '0', 10);
  if (!Number.isFinite(milli)) {
    return { ok: false, code: 'numeric' };
  }
  if (milli === 0) {
    return { ok: false, code: 'zero' };
  }

  return { ok: true, qty: milli / 1000 };
}

export interface MenuItem {
  id: string;
  name: string;
  price: number; // in Tomans or Rials (we will use Tomans for simplicity/standard)
  category: 'crispy' | 'roasted' | 'sides' | 'drinks' | 'combos' | string;
  description: string;
  isAvailable: boolean;
  image?: string;
  imageUrl?: string;
  dailyStock?: number; // portion count available today, undefined or negative for unlimited
  version?: number;
  tracksDailyStock?: boolean;
  mediaId?: number;
  unit?: SalesUnit | string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  addresses?: string[];
  loyaltyPoints?: number; // Loyalty club points
  joinDate: string;
  totalOrders: number;
  totalSpent: number;
  lastPurchaseAt?: string | null;
  isChurnRisk?: boolean;
  archivedAt?: string | null;
  financialSummary?: {
    currency: string;
    orderCount: number;
    orderValue: number;
    paidAmount: number;
    outstandingAmount: number;
    legacyPosUnreconciledAmount: number;
    legacyOnlineUnreconciledAmount: number;
    legacyUnreconciledAmount: number;
    aging?: {
      age_0_30: number;
      age_31_60: number;
      age_61_90: number;
      over_90: number;
    };
  };
  membershipCode?: string; // Subscription/Membership code
  customerCode?: string; // Sequential subscriber code (e.g., 1001)
  customerCodeIsManual?: boolean; // Whether the customer code was manually assigned by admin
  smsMarketingConsentAt?: string | null;
  smsMarketingOptOutAt?: string | null;
  smsMarketingConsentSource?: string | null;
  smsMarketingConsentIsCurrent?: boolean;
  gender?: 'male' | 'female' | string; // 'male' (آقا) or 'female' (خانم)
  birthDate?: string; // Solar birthday date (e.g., ۱۳۶۵/۰۶/۱۵)
  notes?: string | null; // Customer administrative notes (max 500 chars, admin-only)
  source?: string | null; // Customer origin ('direct' | 'snappfood' | ...)
  isSnappfood?: boolean; // Convenience flag indicating Snappfood origin
  version?: number;
}

export interface OrderItemOptionSnapshot {
  optionId: number;
  valueId: number;
  optionKey: string;
  optionName: string;
  valueName: string;
  priceDelta: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  unit?: SalesUnit | string;
  options?: OrderItemOptionSnapshot[];
  unrestorableOptionsCount?: number;
}

export interface SnappFoodDiscount {
  id: number;
  code: string;
  source?: string | null;
  label?: string | null;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  sourceOrderId?: number;
  orderNumber?: string;
  type?: string;
  value: number;
  startsAt?: string;
  endsAt?: string;
  isActive?: boolean;
  status: 'active' | 'used' | 'expired';
  usedAt?: string;
  smsMessageId?: number | null;
  smsStatus?: string | null;
  smsSentAt?: string | null;
  createdAt?: string;
}

export type PaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'redirected'
  | 'processing'
  | 'partially_paid'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'refunded'
  | 'review_required'
  | 'unknown';

export type PaymentLinkStatus =
  | 'active'
  | 'expired'
  | 'disabled'
  | 'paid'
  | 'amount_changed'
  | 'cancelled';

export type PaymentAttemptStatus =
  | 'initiated'
  | 'redirected'
  | 'pending'
  | 'processing'
  | 'verified'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'review_required'
  | 'unknown';

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerCode?: string | null;
  membershipCode?: string | null;
  customerAddress: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  tax: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'pos' | 'online' | 'card_to_card';
  settlementTerms?: 'immediate' | 'deferred';
  paymentStatus?: PaymentStatus | string;
  paidAmount?: number;
  remainingAmount?: number;
  paymentReconciliationRequired?: boolean;
  canRetryPayment?: boolean;
  canContinuePayment?: boolean;
  paymentLinksCount?: number;
  invoiceEditable?: boolean;
  isSnappfood?: boolean; // Order-level snapshot of Snappfood status
  couponCode?: string | null;
  snappfoodDiscount?: SnappFoodDiscount | null;
  status: 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled' | 'voided';
  createdAt: string;
  invoiceSmsStatus?: 'sent' | 'failed' | 'unsent' | null;
  invoiceSmsSentAt?: string | null;
  invoiceSmsCount?: number | null;
  notes?: string; // Optional driver/chef instructions
  rating?: number; // Customer star rating 1-5
  feedback?: string; // Customer optional feedback message
  isPreOrder?: boolean;
  preOrderTargetDate?: string; // e.g. "1405/04/16"
  preOrderTargetSlot?: string; // e.g. "19:00 الی 20:30"
  version?: number;
  statusHistory?: Array<{
    from_status?: string | null;
    to_status?: string;
    reason?: string | null;
    actor_user_id?: number | null;
    meta?: Record<string, unknown> | null;
    created_at?: string;
  }>;
  courierName?: string;
  courierPhone?: string;
  courierPayoutAmount?: number;
  courierStatus?: 'none' | 'assigned' | 'dispatched' | 'delivered';
  courierDispatchedAt?: string;
  deliveryType?: 'delivery' | 'dine_in' | 'takeaway' | 'pickup';
  addressNote?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  packagingType?: 'none' | 'simple' | 'special';
  packagingFee?: number;
}

export interface DeliveryPricingTier {
  id?: string;
  maxDistanceKm: number;
  price: number;
}

export interface SMSCampaign {
  id: string;
  title: string;
  message: string;
  recipientCount: number;
  estimatedCost?: number;
  sentCount?: number;
  failedCount?: number;
  targetGroup: 'all' | 'loyal' | 'inactive' | 'churn' | 'birthday_today';
  sentAt: string;
  status: 'preview' | 'pending' | 'sent' | 'failed' | 'cancelled';
  dryRun?: boolean;
}

export interface SmsDelivery {
  id: string;
  campaignId: string;
  phone: string;
  status: string;
  failureReason: string | null;
  providerMessageId: string | null;
  sentAt: string | null;
}

export interface StoreSettings {
  name: string;
  phone: string;
  address: string;
  workingHours: string;
  deliveryFee: number;
  packagingPrices?: { none: number; simple: number; special: number };
  taxPercent: number;
  isStoreOpen?: boolean; // Store opening/closing controller
  dailyCapacity?: number; // Daily order capacity limit (0 means capacity full)
  /** Server-owned free-delivery toggle; defaults true when absent (demo UI). */
  freeDeliveryEnabled?: boolean;
  /** Integer Tomans threshold for free delivery; defaults 450000 when absent. */
  freeDeliveryMinimumSubtotal?: number;
  displayMoneyUnit?: 'toman' | 'rial';
  preorderEnabled?: boolean;
  preorderHorizonDays?: number;
  customerChurnDays?: number;
  customerChurnMinOrders?: number;
  preorderSlots?: string[];
  statusMessage?: string;
  courierPhone?: string;
  version?: number;
}
