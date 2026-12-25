/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Business presets for Otragh (design foundation, 2026-12-25).
 *
 * A preset only changes presentation defaults and Persian wording for one
 * business type inside the food vertical (restaurant, fast food, cafe,
 * bakery, juice shop). It never changes stored data, pricing, orders,
 * payments or API contracts. Product model ref:
 * docs/operations/PRODUCT_OPERATING_MODEL_FA.md (Vertical SaaS for food).
 */

export type BusinessType =
  | 'restaurant'
  | 'fastfood'
  | 'cafe'
  | 'bakery'
  | 'juice';

export interface BusinessTerminology {
  /** Persian word for a menu item, e.g. "غذا" or "نوشیدنی". */
  item: string;
  /** Persian word for the main catalog, e.g. "منو". */
  catalog: string;
  /** Persian word for the customer order bucket. */
  cart: string;
  /** Persian word for one sale, e.g. "فاکتور" or "سفارش". */
  order: string;
  /** Persian plural name of customers. */
  customers: string;
}

export interface BusinessCapabilities {
  delivery: boolean;
  pickup: boolean;
  dineIn: boolean;
  preorder: boolean;
  /** Variants / modifiers (size, extras) are a first-class concept. */
  modifiers: boolean;
  /** Sale by weight (kg) for goods such as sweets or fruit. */
  weightSales: boolean;
  /** Loyalty club (Otragh Club) is offered. */
  loyaltyClub: boolean;
}

export interface BusinessLayout {
  menuLayout: 'list' | 'grid';
  density: 'comfortable' | 'compact';
  showItemImages: boolean;
  /** Visual index color of categories stays enabled (ADR-008). */
  categoryColors: boolean;
}

export interface BusinessPreset {
  readonly id: BusinessType;
  readonly label: string;
  readonly terminology: Readonly<BusinessTerminology>;
  readonly capabilities: Readonly<BusinessCapabilities>;
  readonly layout: Readonly<BusinessLayout>;
}

const PRESETS: Record<BusinessType, BusinessPreset> = {
  restaurant: {
    id: 'restaurant',
    label: 'رستوران',
    terminology: {
      item: 'غذا',
      catalog: 'منو',
      cart: 'سبد سفارش',
      order: 'سفارش',
      customers: 'مشتریان',
    },
    capabilities: {
      delivery: true,
      pickup: true,
      dineIn: true,
      preorder: true,
      modifiers: true,
      weightSales: true,
      loyaltyClub: true,
    },
    layout: {
      menuLayout: 'grid',
      density: 'comfortable',
      showItemImages: true,
      categoryColors: true,
    },
  },
  fastfood: {
    id: 'fastfood',
    label: 'فست‌فود',
    terminology: {
      item: 'آیتم',
      catalog: 'منو',
      cart: 'سبد سفارش',
      order: 'سفارش',
      customers: 'مشتریان',
    },
    capabilities: {
      delivery: true,
      pickup: true,
      dineIn: true,
      preorder: true,
      modifiers: true,
      weightSales: false,
      loyaltyClub: true,
    },
    layout: {
      menuLayout: 'grid',
      density: 'compact',
      showItemImages: true,
      categoryColors: true,
    },
  },
  cafe: {
    id: 'cafe',
    label: 'کافه',
    terminology: {
      item: 'نوشیدنی و خوراکی',
      catalog: 'منو کافه',
      cart: 'سبد سفارش',
      order: 'سفارش',
      customers: 'مشتریان',
    },
    capabilities: {
      delivery: false,
      pickup: true,
      dineIn: true,
      preorder: false,
      modifiers: true,
      weightSales: false,
      loyaltyClub: true,
    },
    layout: {
      menuLayout: 'grid',
      density: 'comfortable',
      showItemImages: true,
      categoryColors: true,
    },
  },
  bakery: {
    id: 'bakery',
    label: 'قنادی و نانوایی',
    terminology: {
      item: 'محصول',
      catalog: 'ویترین',
      cart: 'سبد خرید',
      order: 'سفارش',
      customers: 'مشتریان',
    },
    capabilities: {
      delivery: true,
      pickup: true,
      dineIn: false,
      preorder: true,
      modifiers: true,
      weightSales: true,
      loyaltyClub: false,
    },
    layout: {
      menuLayout: 'grid',
      density: 'comfortable',
      showItemImages: true,
      categoryColors: true,
    },
  },
  juice: {
    id: 'juice',
    label: 'آبمیوه و بستنی',
    terminology: {
      item: 'آیتم',
      catalog: 'منو',
      cart: 'سبد سفارش',
      order: 'سفارش',
      customers: 'مشتریان',
    },
    capabilities: {
      delivery: true,
      pickup: true,
      dineIn: true,
      preorder: false,
      modifiers: true,
      weightSales: false,
      loyaltyClub: true,
    },
    layout: {
      menuLayout: 'list',
      density: 'compact',
      showItemImages: true,
      categoryColors: true,
    },
  },
};

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      deepFreeze(nested);
    }
    Object.freeze(value);
  }
  return value;
}

for (const type of Object.keys(PRESETS) as BusinessType[]) {
  deepFreeze(PRESETS[type]);
}

export const DEFAULT_BUSINESS_TYPE: BusinessType = 'restaurant';

export const BUSINESS_TYPES: readonly BusinessType[] = Object.freeze([
  'restaurant',
  'fastfood',
  'cafe',
  'bakery',
  'juice',
]);

export function isBusinessType(value: unknown): value is BusinessType {
  return typeof value === 'string' && (BUSINESS_TYPES as readonly string[]).includes(value);
}

/**
 * Returns the preset for a business type. Unknown or missing values fall
 * back to the restaurant preset so an old configuration never breaks UI.
 */
export function resolveBusinessPreset(type: string | null | undefined): BusinessPreset {
  const normalized = typeof type === 'string' ? type.trim().toLowerCase() : '';
  return isBusinessType(normalized) ? PRESETS[normalized] : PRESETS[DEFAULT_BUSINESS_TYPE];
}

export function listBusinessPresets(): readonly BusinessPreset[] {
  return Object.freeze(BUSINESS_TYPES.map((type) => PRESETS[type]));
}

/**
 * Design token names that a tenant may override at runtime. The defaults
 * live in src/index.css and keep the current Otragh brand palette.
 */
export const OVERRIDABLE_THEME_TOKENS = Object.freeze([
  '--brand-red',
  '--brand-red-dark',
  '--brand-red-light',
  '--brand-text',
  '--brand-muted',
  '--brand-border',
  '--brand-surface',
] as const);

export type ThemeTokenName = (typeof OVERRIDABLE_THEME_TOKENS)[number];
export type ThemeOverrides = Partial<Record<ThemeTokenName, string>>;

const SAFE_COLOR_PATTERN = /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]{3,40}\))$/;

/**
 * Keeps only known theme tokens with a safe color value. Any other entry is
 * ignored, so untrusted config can never inject arbitrary CSS.
 */
export function sanitizeThemeOverrides(input: Record<string, unknown> | null | undefined): ThemeOverrides {
  const result: ThemeOverrides = {};
  if (!input || typeof input !== 'object') {
    return result;
  }
  for (const token of OVERRIDABLE_THEME_TOKENS) {
    const raw = input[token];
    if (typeof raw !== 'string') {
      continue;
    }
    const value = raw.trim();
    if (SAFE_COLOR_PATTERN.test(value)) {
      result[token] = value;
    }
  }
  return result;
}

export interface StyleTarget {
  setProperty(name: string, value: string): void;
  removeProperty(name: string): void;
}

/**
 * Applies sanitized theme overrides to a style target (documentElement.style
 * in the browser). With no overrides it clears every overridable token so the
 * CSS defaults (current brand palette) apply again.
 */
export function applyThemeOverrides(target: StyleTarget, input: Record<string, unknown> | null | undefined): ThemeOverrides {
  const overrides = sanitizeThemeOverrides(input);
  for (const token of OVERRIDABLE_THEME_TOKENS) {
    if (overrides[token]) {
      target.setProperty(token, overrides[token] as string);
    } else {
      target.removeProperty(token);
    }
  }
  return overrides;
}
