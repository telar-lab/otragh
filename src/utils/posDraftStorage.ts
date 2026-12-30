export interface PosDraftItemOption {
  optionId: number;
  valueId: number;
  optionKey: string;
  optionName: string;
  valueName: string;
  priceDelta: number;
}

export interface PosDraftItem {
  menuItemId: string;
  quantity: number;
  options?: PosDraftItemOption[];
}

export interface AdminPosDraft {
  version: 1;
  updatedAt: number;
  customerId: string;
  items: PosDraftItem[];
  idempotencyKey: string;
  paymentMethod: 'cash' | 'pos' | 'online' | 'card_to_card';
  isSnappfood: boolean;
  deferredSettlement?: boolean;
  initialPayment?: number;
  couponCode?: string;
  discountMode: 'amount' | 'percent';
  discount: number;
  discountPercent: number;
  discountInput: string;
  deliveryType: 'pickup' | 'delivery';
  deliveryFee: number;
  packagingType: 'none' | 'simple' | 'special';
}

export type PosDraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const ADMIN_POS_DRAFT_TTL_MS = 12 * 60 * 60 * 1000;
export const DEFAULT_POS_INSTANCE_ID = 'default';

const STORAGE_KEY_PREFIX = 'otragh:admin:pos-draft:v1:';
const MAX_DRAFT_ITEMS = 100;
const MAX_DRAFT_OPTIONS_PER_ITEM = 20;
const MAX_ID_LENGTH = 64;
const MAX_IDEMPOTENCY_KEY_LENGTH = 128;
const MAX_INSTANCE_ID_LENGTH = 32;
const INSTANCE_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

function getSessionStorage(): PosDraftStorage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function normalizeInstanceId(instanceId: string | undefined): string {
  if (
    typeof instanceId !== 'string'
    || instanceId.length > MAX_INSTANCE_ID_LENGTH
    || !INSTANCE_ID_PATTERN.test(instanceId)
  ) {
    return DEFAULT_POS_INSTANCE_ID;
  }

  return instanceId;
}

/**
 * Each independent POS workspace instance keeps its own draft. The default
 * instance keeps the legacy key so drafts saved before this change still load.
 */
export function adminPosDraftStorageKey(
  adminUserId: string,
  instanceId: string = DEFAULT_POS_INSTANCE_ID,
): string {
  const base = `${STORAGE_KEY_PREFIX}${encodeURIComponent(adminUserId)}`;
  const instance = normalizeInstanceId(instanceId);

  return instance === DEFAULT_POS_INSTANCE_ID ? base : `${base}:${instance}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeItems(value: unknown): PosDraftItem[] | null {
  if (!Array.isArray(value) || value.length > MAX_DRAFT_ITEMS) return null;

  const items: PosDraftItem[] = [];
  const seen = new Set<string>();

  for (const candidate of value) {
    if (!isRecord(candidate)) return null;
    const menuItemId = candidate.menuItemId;
    const quantity = candidate.quantity;

    if (
      typeof menuItemId !== 'string'
      || menuItemId.length === 0
      || menuItemId.length > MAX_ID_LENGTH
      || seen.has(menuItemId)
      || typeof quantity !== 'number'
      || !Number.isFinite(quantity)
      || quantity <= 0
      || quantity > 1000
    ) {
      return null;
    }

    const rawOptions = candidate.options;
    if (rawOptions !== undefined && (!Array.isArray(rawOptions) || rawOptions.length > MAX_DRAFT_OPTIONS_PER_ITEM)) {
      return null;
    }
    const options: PosDraftItemOption[] = [];
    for (const rawOption of (Array.isArray(rawOptions) ? rawOptions : [])) {
      if (!isRecord(rawOption)) return null;
      const optionId = rawOption.optionId;
      const valueId = rawOption.valueId;
      const optionKey = rawOption.optionKey;
      const optionName = rawOption.optionName;
      const valueName = rawOption.valueName;
      const priceDelta = rawOption.priceDelta;
      if (
        typeof optionId !== 'number' || !Number.isSafeInteger(optionId) || optionId <= 0
        || typeof valueId !== 'number' || !Number.isSafeInteger(valueId) || valueId <= 0
        || typeof optionKey !== 'string' || optionKey.length > 64
        || typeof optionName !== 'string' || optionName.length > 128
        || typeof valueName !== 'string' || valueName.length > 128
        || typeof priceDelta !== 'number' || !Number.isSafeInteger(priceDelta)
      ) return null;
      options.push({ optionId, valueId, optionKey, optionName, valueName, priceDelta });
    }

    seen.add(menuItemId);
    items.push({ menuItemId, quantity, options });
  }

  return items;
}

function sanitizeIdempotencyKey(value: unknown): string | null {
  if (
    typeof value !== 'string'
    || value.length > MAX_IDEMPOTENCY_KEY_LENGTH
    || !/^pos-[A-Za-z0-9-]{8,120}$/.test(value)
  ) {
    return null;
  }

  return value;
}

export function readAdminPosDraft(
  adminUserId: string,
  now = Date.now(),
  storage: PosDraftStorage | null = getSessionStorage(),
  instanceId: string = DEFAULT_POS_INSTANCE_ID,
): AdminPosDraft | null {
  if (!adminUserId || !storage) return null;

  const key = adminPosDraftStorageKey(adminUserId, instanceId);
  let raw: string | null;

  try {
    raw = storage.getItem(key);
  } catch {
    return null;
  }

  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) throw new Error('Invalid POS draft');

    const updatedAt = parsed.updatedAt;
    const customerId = parsed.customerId;
    const idempotencyKey = sanitizeIdempotencyKey(parsed.idempotencyKey);
    const items = sanitizeItems(parsed.items);
    if (items === null) throw new Error('Invalid POS draft items');

    const paymentMethod = parsed.paymentMethod;
    const isSnappfood = parsed.isSnappfood;
    const deferredSettlement = parsed.deferredSettlement === undefined ? false : parsed.deferredSettlement;
    const initialPayment = parsed.initialPayment === undefined ? 0 : parsed.initialPayment;
    const couponCode = parsed.couponCode === undefined ? '' : parsed.couponCode;
    const discountMode = parsed.discountMode;
    const discount = parsed.discount;
    const discountPercent = parsed.discountPercent;
    const discountInput = parsed.discountInput;
    const deliveryType = parsed.deliveryType;
    const deliveryFee = parsed.deliveryFee;
    const packagingType = parsed.packagingType;

    if (
      parsed.version !== 1
      || typeof updatedAt !== 'number'
      || !Number.isFinite(updatedAt)
      || updatedAt > now + 5 * 60 * 1000
      || now - updatedAt > ADMIN_POS_DRAFT_TTL_MS
      || typeof customerId !== 'string'
      || customerId.length > MAX_ID_LENGTH
      || !idempotencyKey
      || typeof paymentMethod !== 'string'
      || !['cash', 'pos', 'online', 'card_to_card'].includes(paymentMethod)
      || typeof isSnappfood !== 'boolean'
      || typeof deferredSettlement !== 'boolean'
      || typeof initialPayment !== 'number' || !Number.isFinite(initialPayment) || initialPayment < 0
      || typeof couponCode !== 'string' || couponCode.length > 64
      || typeof discountMode !== 'string'
      || !['amount', 'percent'].includes(discountMode)
      || typeof discount !== 'number'
      || !Number.isFinite(discount)
      || discount < 0
      || typeof discountPercent !== 'number'
      || !Number.isFinite(discountPercent)
      || discountPercent < 0
      || discountPercent > 100
      || typeof discountInput !== 'string'
      || discountInput.length > 64
      || typeof deliveryType !== 'string'
      || !['pickup', 'delivery'].includes(deliveryType)
      || typeof deliveryFee !== 'number'
      || !Number.isFinite(deliveryFee)
      || deliveryFee < 0
      || typeof packagingType !== 'string'
      || !['none', 'simple', 'special'].includes(packagingType)
      || (!customerId && items.length === 0)
    ) {
      throw new Error('Expired or invalid POS draft');
    }

    return {
      version: 1,
      updatedAt,
      customerId,
      items,
      idempotencyKey,
      paymentMethod: paymentMethod as AdminPosDraft['paymentMethod'],
      isSnappfood,
      deferredSettlement,
      initialPayment,
      couponCode,
      discountMode: discountMode as AdminPosDraft['discountMode'],
      discount,
      discountPercent,
      discountInput,
      deliveryType: deliveryType as AdminPosDraft['deliveryType'],
      deliveryFee,
      packagingType: packagingType as AdminPosDraft['packagingType'],
    };
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore unavailable session storage.
    }
    return null;
  }
}

export function saveAdminPosDraft(
  adminUserId: string,
  draft: Omit<AdminPosDraft, 'version' | 'updatedAt'>,
  now = Date.now(),
  storage: PosDraftStorage | null = getSessionStorage(),
  instanceId: string = DEFAULT_POS_INSTANCE_ID,
): void {
  if (!adminUserId || !storage) return;

  const key = adminPosDraftStorageKey(adminUserId, instanceId);
  const customerId = typeof draft.customerId === 'string'
    ? draft.customerId.slice(0, MAX_ID_LENGTH)
    : '';
  const items = sanitizeItems(draft.items);
  const idempotencyKey = sanitizeIdempotencyKey(draft.idempotencyKey);

  const validPaymentMethod = ['cash', 'pos', 'online', 'card_to_card'].includes(draft.paymentMethod);
  const validDiscountMode = draft.discountMode === 'amount' || draft.discountMode === 'percent';
  const validDeliveryType = draft.deliveryType === 'pickup' || draft.deliveryType === 'delivery';
  const validPackagingType = ['none', 'simple', 'special'].includes(draft.packagingType);
  const validNumbers = Number.isFinite(draft.discount)
    && draft.discount >= 0
    && Number.isFinite(draft.discountPercent)
    && draft.discountPercent >= 0
    && draft.discountPercent <= 100
    && Number.isFinite(draft.deliveryFee)
    && draft.deliveryFee >= 0;

  if (
    items === null
    || (!customerId && items.length === 0)
    || !idempotencyKey
    || !validPaymentMethod
    || typeof draft.isSnappfood !== 'boolean'
    || (draft.deferredSettlement !== undefined && typeof draft.deferredSettlement !== 'boolean')
    || (draft.initialPayment !== undefined && (!Number.isFinite(draft.initialPayment) || (draft.initialPayment ?? 0) < 0))
    || (draft.couponCode !== undefined && (typeof draft.couponCode !== 'string' || draft.couponCode.length > 64))
    || !validDiscountMode
    || !validDeliveryType
    || !validPackagingType
    || !validNumbers
    || typeof draft.discountInput !== 'string'
    || draft.discountInput.length > 64
  ) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore unavailable session storage.
    }
    return;
  }

  const value: AdminPosDraft = {
    version: 1,
    updatedAt: now,
    customerId,
    items,
    idempotencyKey,
    paymentMethod: draft.paymentMethod,
    isSnappfood: draft.isSnappfood,
    deferredSettlement: draft.deferredSettlement ?? false,
    initialPayment: draft.initialPayment ?? 0,
    couponCode: draft.couponCode ?? '',
    discountMode: draft.discountMode,
    discount: draft.discount,
    discountPercent: draft.discountPercent,
    discountInput: draft.discountInput,
    deliveryType: draft.deliveryType,
    deliveryFee: draft.deliveryFee,
    packagingType: draft.packagingType,
  };

  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Draft persistence is best-effort; it must never block POS interaction.
  }
}

export function clearAdminPosDraft(
  adminUserId: string,
  storage: PosDraftStorage | null = getSessionStorage(),
  instanceId: string = DEFAULT_POS_INSTANCE_ID,
): void {
  if (!adminUserId || !storage) return;

  try {
    storage.removeItem(adminPosDraftStorageKey(adminUserId, instanceId));
  } catch {
    // Ignore unavailable session storage.
  }
}

/**
 * Logout and session switch must not leave any workspace instance draft
 * behind for the next operator (#269).
 */
export function clearAllAdminPosDrafts(
  adminUserId: string,
  storage: Storage | null = typeof window === 'undefined' ? null : window.sessionStorage,
): void {
  if (!adminUserId || !storage) return;

  const base = `${STORAGE_KEY_PREFIX}${encodeURIComponent(adminUserId)}`;
  const staleKeys: string[] = [];

  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key && (key === base || key.startsWith(`${base}:`))) staleKeys.push(key);
    }
    for (const key of staleKeys) storage.removeItem(key);
  } catch {
    // Ignore unavailable session storage.
  }
}
