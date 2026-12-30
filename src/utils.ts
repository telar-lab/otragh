/**
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrderItem } from './types';
import type { Order, DeliveryPricingTier } from './types';

export const FORM_ERROR_LOG_PREFIX = '[otragh-form-error]';

export function logFormError(message: string, detail?: unknown): void {
  const text = message.trim();
  if (!text || text === 'Request failed.') return;
  if (detail !== undefined) {
    console.warn(FORM_ERROR_LOG_PREFIX, text, detail);
  } else {
    console.warn(FORM_ERROR_LOG_PREFIX, text);
  }
}

export function installFormErrorLogging(): () => void {
  const onInvalid = (event: Event) => {
    const el = event.target;
    if (!(el instanceof HTMLElement)) return;
    const input = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    const label = input.getAttribute('aria-label')
      || ('placeholder' in input ? input.placeholder : '')
      || input.id
      || input.name
      || input.tagName;
    logFormError(input.validationMessage || 'Invalid field', label);
  };
  document.addEventListener('invalid', onInvalid, true);
  return () => document.removeEventListener('invalid', onInvalid, true);
}

export function formatNumericIdentifier(value: string | number | null | undefined): string {
  const normalized = convertPersianDigitsToEnglish(value);
  const digits = normalized.replace(/\D/g, '');
  return digits || String(value ?? '');
}

/**
 * Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to standard English digits (0-9).
 */
export function convertPersianDigitsToEnglish(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

/**
 * Normalizes any Iranian mobile phone number representation (Persian, Arabic, or English digits,
 * spaces, hyphens, prefixes like +98, 0098, 98, or 9...) into standard 11-digit 09xxxxxxxxx.
 */
export function normalizeIranPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const english = convertPersianDigitsToEnglish(input);
  const digits = english.replace(/\D/g, '');
  if (/^09\d{9}$/.test(digits)) return digits;
  if (/^9\d{9}$/.test(digits)) return `0${digits}`;
  if (/^989\d{9}$/.test(digits)) return `0${digits.slice(2)}`;
  if (/^00989\d{9}$/.test(digits)) return `0${digits.slice(4)}`;
  return null;
}

/** Same «کد اشتراک» as Admin: customer_code, then membership_code. */
export function displaySubscriptionCode(person: {
  customerCode?: string;
  membershipCode?: string;
} | null | undefined): string {
  return formatNumericIdentifier(person?.customerCode || person?.membershipCode);
}

export function normalizeBirthDateForApi(value: string): string {
  return value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/\//g, '-');
}

export function formatBirthDateInput(value: string): string {
  return value.replace(/-/g, '/');
}

function parseDatePartsInternal(value: string | null | undefined): {
  date: string;
  time: string;
  raw: string;
} {
  if (!value) return { date: '', time: '', raw: '' };
  const raw = String(value).trim();
  if (!raw || raw === '—') return { date: '', time: '', raw };

  const normalized = convertPersianDigitsToEnglish(raw);

  // 1. Check for Persian Solar Date (13xx or 14xx)
  const persianDateMatch = normalized.match(/(1[34]\d\d)[/-](\d{1,2})[/-](\d{1,2})/);
  const timeMatch = normalized.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);

  let extractedTime = '';
  if (timeMatch) {
    const hh = timeMatch[1].padStart(2, '0');
    const mm = timeMatch[2].padStart(2, '0');
    extractedTime = `${hh}:${mm}`;
  }

  if (persianDateMatch) {
    const y = persianDateMatch[1];
    const m = persianDateMatch[2].padStart(2, '0');
    const d = persianDateMatch[3].padStart(2, '0');
    return {
      date: `${y}/${m}/${d}`,
      time: extractedTime,
      raw,
    };
  }

  // 2. Check for Gregorian Date / ISO Candidate (e.g. 2026-09-15...)
  const isoCandidate = normalized.replace(
    /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)/,
    '$1T$2',
  );
  const parsed = new Date(isoCandidate);

  if (!Number.isNaN(parsed.getTime())) {
    try {
      const datePart = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
        calendar: 'persian',
        timeZone: 'Asia/Tehran',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(parsed);

      const timePart = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
        timeZone: 'Asia/Tehran',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(parsed);

      return {
        date: datePart,
        time: timePart,
        raw,
      };
    } catch {
      // ignore and fallback
    }
  }

  return {
    date: '',
    time: extractedTime,
    raw,
  };
}

export function formatOrderDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const { date, time, raw } = parseDatePartsInternal(value);
  if (date && time) return `${date} ${time}`;
  if (date) return date;
  if (time) return time;
  return raw;
}

/** Format date and time strictly in Persian Solar Calendar and Asia/Tehran timezone with Persian digits */
export function formatPersianOrderDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const { date, time, raw } = parseDatePartsInternal(value);
  const toPersianDigits = (s: string) =>
    s.replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

  if (date && time) {
    return `${toPersianDigits(date)} - ساعت ${toPersianDigits(time)}`;
  }
  if (date) {
    return toPersianDigits(date);
  }
  if (time) {
    return `ساعت ${toPersianDigits(time)}`;
  }
  return toPersianDigits(raw);
}

export function formatIranDateTimeParts(value: string | null | undefined): { date: string; time: string; full: string } {
  if (!value) return { date: '—', time: '', full: '—' };
  const { date, time, raw } = parseDatePartsInternal(value);
  if (date && time) {
    return { date, time, full: `${date} ${time}` };
  }
  if (date) {
    return { date, time: '', full: date };
  }
  if (time) {
    return { date: '', time, full: time };
  }
  return { date: raw, time: '', full: raw };
}

export function isValidSale(order: Pick<Order, 'status'>): boolean {
  return order.status !== 'cancelled' && order.status !== 'voided';
}

/**
 * Calculates today's date strictly in Persian Solar Calendar and Asia/Tehran timezone (UTC+3:30).
 * Prevents device local timezone discrepancies from altering "today".
 */
export function getTehranTodayDate(date: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      calendar: 'persian',
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  } catch {
    const d = new Date(date.getTime() + (3.5 * 60 + date.getTimezoneOffset()) * 60 * 1000);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  }
}

/**
 * Validates and normalizes Solar/Persian date input to strict "YYYY/MM/DD" with zero padding.
 * Handles English and Persian digits and replaces hyphens with slashes.
 * Returns null if format is invalid.
 */
export function normalizeSolarDate(str: string | null | undefined): string | null {
  if (!str) return null;
  const digits = convertPersianDigitsToEnglish(str.trim().replace(/-/g, '/'));
  const m = digits.match(/^(1[34]\d{2})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const y = m[1];
  const mm = m[2].padStart(2, '0');
  const dd = m[3].padStart(2, '0');
  const monthNum = parseInt(mm, 10);
  const dayNum = parseInt(dd, 10);
  if (monthNum < 1 || monthNum > 12) return null;
  if (dayNum < 1 || dayNum > 31) return null;
  return `${y}/${mm}/${dd}`;
}

/**
 * Converts a validated Solar Hijri date to Gregorian ISO (YYYY-MM-DD).
 * The server report API accepts Gregorian dates; UI inputs remain Solar Hijri.
 */
export function solarDateToGregorianISO(input: string | null | undefined): string | null {
  const normalized = normalizeSolarDate(input);
  if (!normalized) return null;

  const [yearText, monthText, dayText] = normalized.split('/');
  const targetYear = Number(yearText);
  const targetMonth = Number(monthText);
  const targetDay = Number(dayText);

  try {
    const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
      calendar: 'persian',
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const start = Date.UTC(targetYear + 621, 2, 15);
    const end = Date.UTC(targetYear + 622, 2, 15);

    for (let timestamp = start; timestamp <= end; timestamp += 86_400_000) {
      const parts = Object.fromEntries(
        formatter.formatToParts(new Date(timestamp)).map((part) => [part.type, part.value]),
      );
      if (
        Number(parts.year) === targetYear
        && Number(parts.month) === targetMonth
        && Number(parts.day) === targetDay
      ) {
        return new Date(timestamp).toISOString().slice(0, 10);
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Extracts and normalizes the Solar date (YYYY/MM/DD) from an order's createdAt string.
 * Strictly applies Asia/Tehran (UTC+3:30) timezone for ISO datetime strings and supports Persian Solar dates.
 */
export function extractOrderSolarDate(orderCreatedAt: string | null | undefined): string | null {
  if (!orderCreatedAt) return null;
  const { date } = parseDatePartsInternal(orderCreatedAt);
  if (date) {
    return normalizeSolarDate(date);
  }
  const normalized = convertPersianDigitsToEnglish(orderCreatedAt.trim());
  const m = normalized.match(/(1[34]\d{2})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!m) return null;
  return `${m[1]}/${m[2].padStart(2, '0')}/${m[3].padStart(2, '0')}`;
}

/**
 * Determines whether an order is eligible for the Daily Report:
 * - Must NOT be cancelled or voided.
 * - Must be delivered (status === 'completed') OR paid (paymentStatus === 'paid').
 * - Pending/confirmed/ready orders that have not been paid are excluded.
 */
export function isOrderEligibleForDailyReport(order: Pick<Order, 'status' | 'paymentStatus'>): boolean {
  if (order.status === 'cancelled' || order.status === 'voided') return false;
  if (order.status === 'completed') return true;
  if (order.paymentStatus === 'paid') return true;
  return false;
}

export interface DailyReportData {
  date: string;
  invoiceCount: number;
  cashSales: number;
  posSales: number;
  onlineSales: number;
  cardToCardSales: number;
  snappFoodCount: number;
  snappFoodAmount: number;
  totalSales: number;
  totalDiscounts: number;
  popularDishes: Array<{ name: string; quantity: number; revenue: number }>;
}

export function computeDailyReportData(targetDateStr: string, orders: Order[]): DailyReportData {
  const eligibleOrders = orders.filter((o) => {
    const oDate = extractOrderSolarDate(o.createdAt);
    return oDate === targetDateStr && isOrderEligibleForDailyReport(o);
  });

  const invoiceCount = eligibleOrders.length;

  const cashSales = eligibleOrders.filter(o => o.paymentMethod === 'cash').reduce((sum, o) => sum + o.totalAmount, 0);
  const posSales = eligibleOrders.filter(o => o.paymentMethod === 'pos').reduce((sum, o) => sum + o.totalAmount, 0);
  const onlineSales = eligibleOrders.filter(o => o.paymentMethod === 'online').reduce((sum, o) => sum + o.totalAmount, 0);
  const cardToCardSales = eligibleOrders.filter(o => o.paymentMethod === 'card_to_card').reduce((sum, o) => sum + o.totalAmount, 0);

  // Snappfood informational subset (NOT a payment method, never included in payment totals or totalSales)
  const snappFoodOrders = eligibleOrders.filter(o => o.isSnappfood === true);
  const snappFoodCount = snappFoodOrders.length;
  const snappFoodAmount = snappFoodOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const totalSales = cashSales + posSales + onlineSales + cardToCardSales;
  const totalDiscounts = eligibleOrders.reduce((sum, o) => sum + o.discount, 0);

  const dishCounts: Record<string, { name: string; quantity: number; revenue: number }> = {};
  eligibleOrders.forEach(o => {
    (o.items || []).forEach(it => {
      if (!dishCounts[it.menuItemId]) {
        dishCounts[it.menuItemId] = { name: it.name, quantity: 0, revenue: 0 };
      }
      dishCounts[it.menuItemId].quantity += it.quantity;
      dishCounts[it.menuItemId].revenue += it.quantity * it.price;
    });
  });

  const popularDishes = Object.values(dishCounts).sort((a, b) => b.quantity - a.quantity);

  return {
    date: targetDateStr,
    invoiceCount,
    cashSales,
    posSales,
    onlineSales,
    cardToCardSales,
    snappFoodCount,
    snappFoodAmount,
    totalSales,
    totalDiscounts,
    popularDishes,
  };
}

export function normalizeDateDigits(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .replace(/[\u200e\u200f\u061c\s]/g, '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/-/g, '/')
    .trim();
}

// Helper function to normalize Persian/Arabic characters and convert all digits to English digits for bulletproof search
export function normalizePersianString(str: string): string {
  if (!str) return '';
  const persianDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const arabicDigits  = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  let normalized = String(str);
  for (let i = 0; i < 10; i++) {
    normalized = normalized.replace(persianDigits[i], String(i)).replace(arabicDigits[i], String(i));
  }
  return normalized
    .replace(/[\u064A\u0649\u0626]/g, 'ی') // Arabic Yeh (ي), Alef Maksura (ى), Yeh with hamza (ئ) -> Persian Yeh (ی)
    .replace(/[\u0643]/g, 'ک')             // Arabic Kaf (ك) -> Persian Kaf (ک)
    .replace(/[\u0629]/g, 'ه')             // Arabic Teh Marbuta (ة) -> Persian Heh (ه)
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا') // Alef variants (آ، أ، إ، ٱ) -> Alef (ا)
    .replace(/[\u064B-\u065F\u0670]/g, '') // Remove Arabic diacritics (harakat, tanwin, tashdeed)
    .replace(/[\u200c\u200d\u200e\u200f\u061c\ufeff]/g, '') // Remove ZWNJ, ZWJ, LRM, RLM, ALM, BOM
    .replace(/\s+/g, ' ')                  // Collapse multiple whitespace
    .trim()
    .toLowerCase();
}

/**
 * Normalizes phone numbers for flexible search (supports +98, 0098, 98, leading 0, or raw digits)
 */
export function normalizePhoneForSearch(phone: string): string {
  if (!phone) return '';
  const normalizedStr = normalizePersianString(phone);
  const startsWithPlus = normalizedStr.startsWith('+');
  let digits = normalizedStr.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0098')) {
    digits = digits.slice(4);
  } else if (startsWithPlus && digits.startsWith('98')) {
    digits = digits.slice(2);
  } else if (digits.length >= 11 && digits.startsWith('98')) {
    digits = digits.slice(2);
  }
  if (!digits.startsWith('0') && digits.length > 0) {
    digits = '0' + digits;
  }
  return digits;
}

/**
 * Comprehensive customer search matcher:
 * Matches part of first/last name, full name, phone number, customerCode, membershipCode.
 * Never mutates original customer data; normalization is strictly used for comparison.
 */
export function customerMatchesSearchQuery(
  customer: { name?: string; phone?: string; customerCode?: string; membershipCode?: string },
  rawQuery: string,
): boolean {
  if (!rawQuery) return true;
  const q = normalizePersianString(rawQuery);
  if (!q) return true;

  // 1. Name match: direct substring
  const nameNorm = normalizePersianString(customer.name || '');
  if (nameNorm.includes(q)) return true;

  // 1b. Name match: space-stripped substring (e.g. "مهدی زاده" matches "مهدی‌زاده" or "مهدیزاده")
  const qNoSpaces = q.replace(/\s/g, '');
  const nameNoSpaces = nameNorm.replace(/\s/g, '');
  if (qNoSpaces && nameNoSpaces.includes(qNoSpaces)) return true;

  // 1c. Multi-token name match: all words in query appear in the customer's name
  const qTokens = q.split(' ').filter(Boolean);
  if (qTokens.length > 1 && qTokens.every(tok => nameNorm.includes(tok) || nameNoSpaces.includes(tok))) {
    return true;
  }

  // 2. Phone match: digit-based matching (handles Persian/Arabic digits, 0912 vs 912 vs +98912)
  const phoneDigits = normalizePhoneForSearch(customer.phone || '');
  const qPhoneDigits = normalizePhoneForSearch(rawQuery);
  const qRawDigits = q.replace(/\D/g, '');
  if (phoneDigits && qRawDigits) {
    if (phoneDigits.includes(qPhoneDigits) || phoneDigits.includes(qRawDigits)) return true;
    const phoneNoZero = phoneDigits.replace(/^0+/, '');
    const qNoZero = (qPhoneDigits || qRawDigits).replace(/^0+/, '');
    if (qNoZero && phoneNoZero.includes(qNoZero)) return true;
  }

  // 3. Customer subscription code & membership code
  const codeNorm = normalizePersianString(customer.customerCode || '');
  const memCodeNorm = normalizePersianString(customer.membershipCode || '');
  if (codeNorm) {
    if (codeNorm.includes(q)) return true;
    const codeDigits = codeNorm.replace(/\D/g, '');
    if (qRawDigits && codeDigits && (codeDigits.includes(qRawDigits) || qRawDigits.includes(codeDigits))) return true;
  }
  if (memCodeNorm) {
    if (memCodeNorm.includes(q)) return true;
    const memDigits = memCodeNorm.replace(/\D/g, '');
    if (qRawDigits && memDigits && (memDigits.includes(qRawDigits) || qRawDigits.includes(memDigits))) return true;
  }

  return false;
}

export function filterCustomersForCrm<
  T extends { name?: string; phone?: string; customerCode?: string; membershipCode?: string },
>(
  customers: readonly T[],
  searchQuery: string,
  serverSearchResults: readonly T[] | null = null,
): T[] {
  const trimmed = searchQuery.trim();
  if (!trimmed) {
    return [...customers];
  }
  if (serverSearchResults !== null) {
    return [...serverSearchResults];
  }
  return customers.filter((c) => customerMatchesSearchQuery(c, trimmed));
}

export function mergeCustomerSearchResults<T extends { id: string }>(
  serverCustomers: readonly T[],
  localMatches: readonly T[],
): T[] {
  const resultMap = new Map<string, T>();
  serverCustomers.forEach((c) => resultMap.set(c.id, c));
  localMatches.forEach((c) => resultMap.set(c.id, c));
  return Array.from(resultMap.values());
}

/**
 * Caps a coupon discount to the remaining payable subtotal after a manual discount.
 * The Admin POS order payload must show the same amount before and after submitting the order.
 */
export function resolvePosCouponDiscount(values: {
  subtotal: number;
  manualDiscount: number;
  couponDiscount: number;
  active: boolean;
}): number {
  if (!values.active || !Number.isFinite(values.couponDiscount) || values.couponDiscount <= 0) {
    return 0;
  }
  const manual = Math.max(0, Number.isFinite(values.manualDiscount) ? values.manualDiscount : 0);
  const subtotal = Math.max(0, Number.isFinite(values.subtotal) ? values.subtotal : 0);
  return Math.min(values.couponDiscount, Math.max(0, subtotal - manual));
}

// Reusable order totals calculator (VAT/tax removed from system)
export function calculateOrderTotals(
  items: OrderItem[],
  discount: number,
  _taxPercent: number = 0,
  deliveryFee: number = 0,
  packagingFee: number = 0
) {
  const subtotal = items.reduce((sum, item) => sum + Math.round(item.price * item.quantity), 0);
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = 0;
  const total = taxableAmount + deliveryFee + packagingFee;
  return { subtotal, tax, total, packagingFee, deliveryFee };
}

/**
 * Generates coordinated background tint, border, hover, badge, and text styles for category cards in POS
 */
export function getCategoryColorStyles(hexColor?: string) {
  let hex = (hexColor || '#ea580c').trim();
  if (!hex.startsWith('#')) hex = '#' + hex;
  if (hex.length === 4) {
    hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    hex = '#ea580c';
  }

  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  // Perceived brightness (0-255)
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;

  // Background tint: 16% opacity for rich, clearly distinct card coloring
  const bgTint = `rgba(${r}, ${g}, ${b}, 0.16)`;
  const bgHover = `rgba(${r}, ${g}, ${b}, 0.24)`;
  const border = `rgba(${r}, ${g}, ${b}, 0.38)`;
  const borderHover = `rgba(${r}, ${g}, ${b}, 0.70)`;
  const badgeText = luminance > 165 ? '#0f172a' : '#ffffff';

  return {
    hex,
    r,
    g,
    b,
    luminance,
    bgTint,
    bgHover,
    border,
    borderHover,
    badgeBg: hex,
    badgeText,
    accentBorder: hex,
  };
}

/**
 * Calculates geographic distance in kilometers between two coordinates using Haversine formula.
 */
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Resolves delivery fee based on customer distance from store and pricing tiers.
 */
export function getDeliveryPriceForDistance(
  distanceKm: number | undefined,
  tiers: DeliveryPricingTier[] = [],
  fallbackFee: number = 35000
): number {
  if (distanceKm === undefined || distanceKm === null) return fallbackFee;
  if (!tiers || tiers.length === 0) return fallbackFee;

  const sorted = [...tiers].sort((a, b) => a.maxDistanceKm - b.maxDistanceKm);
  for (const tier of sorted) {
    if (distanceKm <= tier.maxDistanceKm) {
      return tier.price;
    }
  }
  return sorted[sorted.length - 1]?.price ?? fallbackFee;
}

/**
 * Formats a phone number or masked phone number so it displays in natural Iranian order (prefix first, suffix last)
 * regardless of BiDi reversal anomalies or neutral asterisk characters.
 */
export function formatMaskedPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return '';
  const trimmed = String(phone).trim();
  if (!trimmed) return '';

  const toEng = (s: string) =>
    s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
     .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

  // Check if string contains asterisks, dots, or bullets separating two digit segments
  const match = trimmed.match(/^([0-9۰-۹٠-٩]+)([\*•\-\.]+)([0-9۰-۹٠-٩]+)$/);
  if (match) {
    const [, firstPart, mask, secondPart] = match;
    const firstEng = toEng(firstPart);
    const secondEng = toEng(secondPart);

    // If second part looks like prefix (starts with 09, 9, +989, etc.) and first part does NOT start with 09:
    // It means the string was inverted (e.g. "327***0911"). Restore natural Iranian order: prefix + mask + suffix
    if ((secondEng.startsWith('09') || secondEng.startsWith('9')) && !firstEng.startsWith('09')) {
      return `${secondPart}${mask}${firstPart}`;
    }
    return `${firstPart}${mask}${secondPart}`;
  }

  // If phone is raw digits without masking and is an 11-digit or 10-digit mobile, mask the middle digits
  const digitsOnly = toEng(trimmed.replace(/\D/g, ''));
  if (/^0?9\d{9}$/.test(digitsOnly)) {
    const norm = digitsOnly.startsWith('0') ? digitsOnly : `0${digitsOnly}`;
    return `${norm.slice(0, 4)}***${norm.slice(-3)}`;
  }

  return trimmed;
}

/**
 * Matches an order to a customer: checks customerId first, and only falls back to
 * normalized phone comparison (normalizePhoneForSearch on both sides) when customerId
 * is missing or does not match.
 */
export function orderBelongsToCustomer(
  order: { customerId?: string | null; customerPhone?: string | null },
  customer: { id?: string | null; phone?: string | null },
): boolean {
  const custId = customer.id !== undefined && customer.id !== null ? String(customer.id).trim() : '';
  const orderCustId = order.customerId !== undefined && order.customerId !== null ? String(order.customerId).trim() : '';
  if (custId && orderCustId && orderCustId === custId) {
    return true;
  }
  const custPhone = normalizePhoneForSearch(customer.phone || '');
  const orderPhone = normalizePhoneForSearch(order.customerPhone || '');
  if (!custPhone || !orderPhone) {
    return false;
  }
  return orderPhone === custPhone;
}

/**
 * Pure merge + cache hydration step used by fetchOrderItemsForCustomer so Step 4
 * inspects the merged order list rather than a stale pre-merge orders array.
 */
export function mergeCustomerOrdersAndHydrateCache(
  prevOrders: readonly Order[],
  fetchedCustomerOrders: readonly Order[],
  customer: { id?: string | null; phone?: string | null },
  itemsCache: Map<string, OrderItem[]>,
): Order[] {
  const map = new Map<string, Order>();
  prevOrders.forEach((o) => map.set(o.id, o));

  for (const o of fetchedCustomerOrders) {
    const existing = map.get(o.id);
    const cachedItems = itemsCache.get(o.id);
    const resolvedItems = (o.items && o.items.length > 0)
      ? o.items
      : (cachedItems && cachedItems.length > 0)
        ? cachedItems
        : (existing?.items && existing.items.length > 0)
          ? existing.items
          : [];
    if (resolvedItems.length > 0) {
      itemsCache.set(o.id, resolvedItems);
    }
    if (!existing) {
      map.set(o.id, { ...o, items: resolvedItems });
    } else if (!existing.items || existing.items.length === 0) {
      map.set(o.id, { ...existing, ...o, items: resolvedItems });
    }
  }

  let changed = fetchedCustomerOrders.length > 0;
  const merged = Array.from(map.values()).map((o) => {
    if (orderBelongsToCustomer(o, customer) && (!o.items || o.items.length === 0)) {
      const cached = itemsCache.get(o.id);
      if (cached && cached.length > 0) {
        changed = true;
        return { ...o, items: cached };
      }
    }
    return o;
  });

  return changed ? merged : [...prevOrders];
}

export type DiscountMode = 'amount' | 'percent';

export function validateDiscountPercentInput(
  raw: string,
): { ok: true; percent: number } | { ok: false; message: string } {
  const normalized = convertPersianDigitsToEnglish(raw)
    .replace(/[٫،,]/g, '.')
    .trim();
  if (!normalized) {
    return { ok: true, percent: 0 };
  }
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, message: 'درصد تخفیف باید عدد معتبر بین ۰ تا ۱۰۰ باشد.' };
  }
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    return { ok: false, message: 'درصد تخفیف باید بین ۰ تا ۱۰۰ باشد.' };
  }
  return { ok: true, percent: Math.round(value * 100) / 100 };
}

export function resolveOrderDiscountAmount(
  subtotal: number,
  mode: DiscountMode,
  amountValue: number,
  percentValue: number,
): number {
  const safeSubtotal = Math.max(0, Math.round(subtotal || 0));
  if (mode === 'percent') {
    const clampedPercent = Math.min(100, Math.max(0, Number.isFinite(percentValue) ? percentValue : 0));
    return Math.min(safeSubtotal, Math.round((safeSubtotal * clampedPercent) / 100));
  }
  return Math.max(0, Math.round(Number.isFinite(amountValue) ? amountValue : 0));
}

export type DashboardDateFilter = 'all' | 'today' | 'yesterday' | 'last7' | 'last30' | 'single_day' | 'custom';

export function filterOrdersByDashboardRange<T extends { createdAt?: string | null }>(
  orders: readonly T[],
  filter: DashboardDateFilter,
  options?: {
    todayDate?: string;
    singleDate?: string;
    startDate?: string;
    endDate?: string;
  },
): T[] {
  if (filter === 'all') {
    return [...orders];
  }

  const now = new Date();
  const cleanToday = options?.todayDate || getTehranTodayDate(now);
  const cleanYesterday = getTehranTodayDate(new Date(now.getTime() - 86400000));
  const last7Days = Array.from({ length: 7 }, (_, i) =>
    getTehranTodayDate(new Date(now.getTime() - i * 24 * 60 * 60 * 1000)),
  );
  const last30Days = Array.from({ length: 30 }, (_, i) =>
    getTehranTodayDate(new Date(now.getTime() - i * 24 * 60 * 60 * 1000)),
  );

  const normalizedSingle = options?.singleDate ? normalizeSolarDate(options.singleDate) : null;
  const normalizedStart = options?.startDate ? normalizeSolarDate(options.startDate) : null;
  const normalizedEnd = options?.endDate ? normalizeSolarDate(options.endDate) : null;

  return orders.filter((order) => {
    if (!order.createdAt) return false;
    const orderDate = extractOrderSolarDate(order.createdAt) || normalizeDateDigits(order.createdAt.split(' ')[0]);
    if (!orderDate) return false;

    if (filter === 'today') return orderDate === cleanToday;
    if (filter === 'yesterday') return orderDate === cleanYesterday;
    if (filter === 'last7') return last7Days.includes(orderDate);
    if (filter === 'last30') return last30Days.includes(orderDate);
    if (filter === 'single_day') {
      if (!normalizedSingle) return false;
      return orderDate === normalizedSingle;
    }
    if (filter === 'custom') {
      if (normalizedStart && normalizedEnd && normalizedStart > normalizedEnd) {
        return false;
      }
      if (normalizedStart && orderDate < normalizedStart) return false;
      if (normalizedEnd && orderDate > normalizedEnd) return false;
      return Boolean(normalizedStart || normalizedEnd);
    }
    return true;
  });
}

/**
 * Returns the dashboard order rows for the committed date filter.
 * Completed/paid sales and active kitchen orders are both visible, but every
 * row must belong to the same selected business-date window.
 */
export function getDashboardOrdersForDisplay<T extends {
  createdAt?: string | null;
  status?: string;
}>(
  orders: readonly T[],
  filter: DashboardDateFilter,
  options: {
    todayDate?: string;
    singleDate?: string;
    startDate?: string;
    endDate?: string;
  } | undefined,
  isSale: (order: T) => boolean,
): T[] {
  return filterOrdersByDashboardRange(orders, filter, options).filter((order) =>
    isSale(order) || order.status === 'pending' || order.status === 'confirmed',
  );
}

export interface SoldItemAggregate {
  menuItemId: string;
  name: string;
  quantity: number;
  revenue: number;
  unit?: string;
}

export function aggregateSoldMenuItems(
  validSaleOrders: readonly Pick<Order, 'items'>[],
  menuItems: readonly { id: string; name: string; price: number; unit?: string }[],
): SoldItemAggregate[] {
  const menuById = new Map(menuItems.map((m) => [m.id, m]));
  const aggregateMap = new Map<string, SoldItemAggregate>();

  for (const order of validSaleOrders) {
    for (const item of order.items || []) {
      const key = item.menuItemId || item.name;
      if (!key) continue;
      const menuMeta = item.menuItemId ? menuById.get(item.menuItemId) : undefined;
      const resolvedUnit = item.unit ?? menuMeta?.unit;
      const existing = aggregateMap.get(key) ?? {
        menuItemId: item.menuItemId || key,
        name: item.name || menuMeta?.name || 'آیتم',
        quantity: 0,
        revenue: 0,
        unit: resolvedUnit,
      };
      const qty = Number(item.quantity) || 0;
      const lineRevenue = Math.round((Number(item.price) || 0) * qty);
      existing.quantity = Math.round((existing.quantity + qty) * 1000) / 1000;
      existing.revenue += lineRevenue;
      if (!existing.unit && resolvedUnit) existing.unit = resolvedUnit;
      aggregateMap.set(key, existing);
    }
  }

  return Array.from(aggregateMap.values())
    .filter((entry) => entry.quantity > 0)
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);
}

export interface PaymentGatewayShare {
  key: 'pos' | 'cash' | 'online' | 'card_to_card' | 'unclassified';
  name: string;
  value: number;
  percent: number;
  color: string;
}

export function computePaymentGatewayShares(
  sales: { pos: number; cash: number; online: number; cardToCard: number; unclassified?: number },
  includeCardToCard: boolean,
): PaymentGatewayShare[] {
  const raw: Array<Omit<PaymentGatewayShare, 'percent'>> = [
    { key: 'pos', name: 'کارتخوان (POS)', value: Math.max(0, sales.pos || 0), color: '#f97316' },
    { key: 'cash', name: 'نقدی / محل', value: Math.max(0, sales.cash || 0), color: '#eab308' },
    { key: 'online', name: 'آنلاین', value: Math.max(0, sales.online || 0), color: '#6366f1' },
    ...(includeCardToCard
      ? [{ key: 'card_to_card' as const, name: 'کارت به کارت', value: Math.max(0, sales.cardToCard || 0), color: '#a855f7' }]
      : []),
    { key: 'unclassified', name: 'نامشخص / نیازمند تطبیق', value: Math.max(0, sales.unclassified || 0), color: '#64748b' },
  ];

  const positive = raw.filter((d) => d.value > 0);
  const total = positive.reduce((sum, d) => sum + d.value, 0);

  return positive.map((d) => ({
    ...d,
    percent: total > 0 ? Math.round((d.value / total) * 1000) / 10 : 0,
  }));
}

export const ADMIN_BROWSER_TAB_STRIP_CLASSES = {
  // Reserve a dedicated 6px scrollbar lane below the 48px tab content so the
  // native horizontal scrollbar never changes tab height or vertical alignment.
  container: 'flex h-14 min-h-14 max-h-14 items-start gap-1.5 overflow-y-hidden bg-slate-200/80 border border-slate-300/80 rounded-t-2xl px-2',
  tablist: 'flex h-full min-h-0 items-center gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain admin-tab-scrollbar flex-1 min-w-0 select-none',
  tab: 'h-9 min-h-9 max-h-9 items-center',
} as const;

export interface CloseTabResult<T extends string> {
  changed: boolean;
  nextOpenTabs: T[];
  nextActiveTab: T;
  nextIsNewTabScreen: boolean;
  shouldNavigateToActive: boolean;
}

export function computeNextTabsAfterClose<T extends string>(params: {
  openTabs: readonly T[];
  closedTab: T;
  activeTab: T;
  isNewTabScreen: boolean;
}): CloseTabResult<T> {
  const { openTabs, closedTab, activeTab, isNewTabScreen } = params;
  const closedIdx = openTabs.indexOf(closedTab);
  if (closedIdx === -1) {
    return {
      changed: false,
      nextOpenTabs: [...openTabs],
      nextActiveTab: activeTab,
      nextIsNewTabScreen: isNewTabScreen,
      shouldNavigateToActive: false,
    };
  }
  const nextOpenTabs = openTabs.filter((t) => t !== closedTab);
  if (nextOpenTabs.length === 0) {
    return {
      changed: true,
      nextOpenTabs,
      nextActiveTab: activeTab,
      nextIsNewTabScreen: true,
      shouldNavigateToActive: false,
    };
  }
  if (closedTab === activeTab || isNewTabScreen) {
    const nextActiveTab = nextOpenTabs[Math.min(closedIdx, nextOpenTabs.length - 1)];
    return {
      changed: true,
      nextOpenTabs,
      nextActiveTab,
      nextIsNewTabScreen: false,
      shouldNavigateToActive: true,
    };
  }
  return {
    changed: true,
    nextOpenTabs,
    nextActiveTab: activeTab,
    nextIsNewTabScreen: isNewTabScreen,
    shouldNavigateToActive: false,
  };
}
