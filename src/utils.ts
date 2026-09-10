/**
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrderItem } from './types';
import type { Order, DeliveryPricingTier } from './types';

export const FORM_ERROR_LOG_PREFIX = '[otragh-form-error]';

export function logFormError(message: string, detail?: unknown): void {
  const text = message.trim();
  if (!text) return;
  if (detail !== undefined) {
    console.error(FORM_ERROR_LOG_PREFIX, text, detail);
  } else {
    console.error(FORM_ERROR_LOG_PREFIX, text);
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
  const normalized = String(value ?? '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const digits = normalized.replace(/\D/g, '');
  return digits || String(value ?? '');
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

export function formatOrderDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const str = String(value).trim();
  const normalized = str
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

  if (/^1[34]\d\d[/-]/.test(normalized)) {
    return normalized.replace(/-/g, '/');
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;

  try {
    const date = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      calendar: 'persian',
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
    const time = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(parsed);

    return `${date} ${time}`;
  } catch {
    return str;
  }
}

export function formatIranDateTimeParts(value: string | null | undefined): { date: string; time: string; full: string } {
  if (!value) return { date: '—', time: '', full: '—' };
  const str = String(value).trim();
  const normalized = str
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

  if (/^1[34]\d\d[/-]/.test(normalized)) {
    const parts = normalized.split(/\s+/);
    const date = parts[0].replace(/-/g, '/');
    const time = parts[1] || '';
    return { date, time, full: time ? `${date} ${time}` : date };
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    return { date: str, time: '', full: str };
  }

  try {
    const date = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      calendar: 'persian',
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);

    const time = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(parsed);

    return { date, time, full: `${date} ${time}` };
  } catch {
    return { date: str, time: '', full: str };
  }
}

export function isValidSale(order: Pick<Order, 'status'>): boolean {
  return order.status !== 'cancelled' && order.status !== 'voided';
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
  let normalized = str;
  for (let i = 0; i < 10; i++) {
    normalized = normalized.replace(persianDigits[i], String(i)).replace(arabicDigits[i], String(i));
  }
  return normalized
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '') // remove diacritics
    .trim()
    .toLowerCase();
}

// Reusable order totals calculator (VAT/tax removed from system)
export function calculateOrderTotals(
  items: OrderItem[],
  discount: number,
  _taxPercent: number = 0,
  deliveryFee: number = 0,
  packagingFee: number = 0
) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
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
