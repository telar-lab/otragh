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
