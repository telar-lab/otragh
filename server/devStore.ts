import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
} from '../src/data/initialData';

export interface DevMedia {
  id: number;
  url: string;
  alt_text: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface DevCategory {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  background_color?: string;
  version: number;
  archived_at: string | null;
}

export interface DevMenuItem {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string;
  price: number; // Toman (wire unit)
  unit: 'portion' | 'kg';
  sales_unit: 'portion' | 'kg';
  is_available: boolean;
  is_sellable_today: boolean;
  tracks_daily_stock: boolean;
  available_quantity: number;
  media_id: number | null;
  version: number;
  archived_at: string | null;
}

export interface DevCustomerAddress {
  id: number;
  customer_id: number;
  label: string;
  recipient_name: string;
  recipient_phone: string;
  address_line: string;
  postal_code: string | null;
  is_default: boolean;
  created_at: string;
}

export interface DevCustomer {
  id: number;
  user_id: number | null;
  name: string;
  phone: string;
  membership_code: string;
  customer_code: string;
  customer_code_is_manual: boolean;
  birth_date: string | null;
  gender: 'male' | 'female' | null;
  notes: string | null;
  customer_source: 'direct' | 'snappfood';
  created_by_admin: boolean;
  claimed_at: string | null;
  total_orders: number;
  total_spent: number;
  archived_at: string | null;
  version: number;
  created_at: string;
}

export interface DevOrderItem {
  id: number;
  menu_item_id: number;
  name: string;
  unit_price: number;
  quantity: number;
  unit: 'portion' | 'kg';
  line_subtotal: number;
}

export interface DevOrderStatusHistory {
  from_status: string | null;
  to_status: string;
  reason: string | null;
  actor_user_id: number | null;
  meta: Record<string, unknown> | null;
  created_at: string;
}

export interface DevOrder {
  id: number;
  order_number: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'voided';
  order_type: 'immediate' | 'preorder';
  payment_method: 'online' | 'pos' | 'cash' | 'card_to_card';
  payment_status:
    | 'unpaid'
    | 'pending'
    | 'processing'
    | 'paid'
    | 'failed'
    | 'cancelled'
    | 'expired'
    | 'refunded'
    | 'unknown';
  invoice_editable: boolean;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  customer_id: number;
  notes: string | null;
  delivery_address: string | Record<string, unknown> | null;
  delivery_date: string | null;
  delivery_slot_id: string | null;
  is_snappfood: boolean;
  items: DevOrderItem[];
  status_history: DevOrderStatusHistory[];
  rating: number | null;
  feedback_comment: string | null;
  invoice_sms_status: 'sent' | 'failed' | 'unsent' | null;
  invoice_sms_sent_at: string | null;
  invoice_sms_count: number;
  version: number;
  created_at: string;
}

export interface DevSettings {
  store_name: string;
  phone: string;
  address: string;
  working_hours: string;
  delivery_fee: number;
  is_open: boolean;
  online_ordering_enabled: boolean;
  daily_capacity: number;
  free_delivery_enabled: boolean;
  free_delivery_minimum_subtotal: number;
  display_money_unit: 'toman' | 'rial';
  preorder_enabled: boolean;
  preorder_horizon_days: number;
  preorder_slots: Array<{ id: string; label: string; start_time: string; end_time: string }>;
  status_message: string | null;
  version: number;
}

export interface DevSession {
  id: string;
  role: 'admin' | 'customer';
  user_id: number;
  customer_id: number | null;
  username: string;
  name: string;
  phone: string | null;
  expires_at: number;
}

export interface DevOtpChallenge {
  id: string;
  phone: string;
  purpose: 'login' | 'register' | 'change_phone' | 'admin_password_reset';
  code: string;
  expires_at: number;
  resend_at: number;
  username?: string;
}

export interface DevQuote {
  token: string;
  customer_id: number | null;
  order_type: 'immediate' | 'preorder';
  delivery_date: string | null;
  delivery_slot_id: string | null;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  coupon_code: string | null;
  free_delivery_applied: boolean;
  accepted_terms_version: number;
  terms_content_hash: string;
  lines: Array<{
    menu_item_id: number;
    name: string;
    quantity: number;
    unit: 'portion' | 'kg';
    unit_price: number;
    line_subtotal: number;
  }>;
  expires_at: number;
}

export interface DevSmsCampaign {
  id: number;
  title: string;
  message: string;
  segment: string;
  status: 'queued' | 'sending' | 'completed' | 'failed' | 'cancelled';
  scheduled_at: string | null;
  dry_run: boolean;
  estimated_recipients: number;
  estimated_cost: number;
  sent_count: number;
  failed_count: number;
  cancelled_at: string | null;
  created_at: string;
  version: number;
}

export interface DevSmsMessage {
  id: number;
  sms_campaign_id: number | null;
  normalized_phone: string;
  status: 'sent' | 'failed' | 'queued';
  failure_reason: string | null;
  provider_message_id: string | null;
  sent_at: string | null;
}

export interface DevLegalDocument {
  id: number;
  type: 'privacy' | 'online_order_terms' | 'account_anonymization' | 'marketing_consent';
  version: number;
  title: string;
  body: string;
  content_hash: string;
  effective_at: string;
  published_at: string;
}

export interface DevPaymentLink {
  id: number;
  order_id: number;
  order_number: string;
  token_hash: string;
  token_preview: string;
  dev_token: string;
  status: 'active' | 'expired' | 'disabled' | 'paid' | 'amount_changed' | 'cancelled';
  invoice_amount_snapshot: number;
  payable_amount: number;
  currency: 'IRT';
  note: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  created_by_user_id: number | null;
  disabled_at: string | null;
  disabled_reason: string | null;
  sms_sent_at: string | null;
  sms_count: number;
}

export interface DevPayment {
  id: number;
  order_id: number;
  payment_link_id: number | null;
  amount: number;
  currency: 'IRT';
  gateway: 'zibal';
  status:
    | 'unpaid'
    | 'pending'
    | 'processing'
    | 'paid'
    | 'failed'
    | 'cancelled'
    | 'expired'
    | 'refunded'
    | 'unknown';
  track_id: string | null;
  ref_number: string | null;
  card_number: string | null;
  message: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DevPaymentAttempt {
  id: number;
  payment_id: number;
  order_id: number;
  payment_link_id: number | null;
  gateway: 'zibal';
  status:
    | 'initiated'
    | 'redirected'
    | 'pending'
    | 'processing'
    | 'verified'
    | 'paid'
    | 'failed'
    | 'cancelled'
    | 'expired'
    | 'unknown';
  amount: number;
  currency: 'IRT';
  track_id: string | null;
  ref_number: string | null;
  card_number: string | null;
  gateway_status: number | null;
  result_code: number | null;
  message: string | null;
  created_at: string;
  verified_at: string | null;
}

export interface DevGatewayTransaction {
  track_id: string;
  payment_id: number;
  attempt_id: number;
  order_id: number;
  payment_link_id: number | null;
  amount_toman: number;
  amount_rial: number;
  return_url: string;
  outcome: 'initiated' | 'success' | 'failed' | 'cancelled' | 'pending' | 'unknown';
  gateway_status: number | null;
  result_code: number | null;
  ref_number: string | null;
  card_number: string | null;
  verified: boolean;
  created_at: string;
  completed_at: string | null;
}

export interface DevDatabase {
  categories: DevCategory[];
  menu_items: DevMenuItem[];
  media: DevMedia[];
  customers: DevCustomer[];
  addresses: DevCustomerAddress[];
  orders: DevOrder[];
  settings: DevSettings;
  sessions: Record<string, DevSession>;
  otp_challenges: Record<string, DevOtpChallenge>;
  quotes: Record<string, DevQuote>;
  sms_campaigns: DevSmsCampaign[];
  sms_messages: DevSmsMessage[];
  legal_documents: DevLegalDocument[];
  payment_links: DevPaymentLink[];
  payments: DevPayment[];
  payment_attempts: DevPaymentAttempt[];
  gateway_transactions: Record<string, DevGatewayTransaction>;
  idempotency: Record<string, { status: number; body: unknown; created_at: string }>;
  counters: {
    nextCategoryId: number;
    nextMenuItemId: number;
    nextMediaId: number;
    nextCustomerId: number;
    nextAddressId: number;
    nextOrderId: number;
    nextOrderItemId: number;
    nextOrderNumber: number;
    nextCustomerCode: number;
    nextCampaignId: number;
    nextMessageId: number;
    nextUserId: number;
    nextPaymentLinkId: number;
    nextPaymentId: number;
    nextPaymentAttemptId: number;
  };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'dev-db.json');
export const MEDIA_DIR = path.join(DATA_DIR, 'media');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(MEDIA_DIR)) fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

function createLegalDoc(
  id: number,
  type: DevLegalDocument['type'],
  title: string,
  body: string,
): DevLegalDocument {
  const now = new Date().toISOString();
  const contentHash = crypto.createHash('sha256').update(body).digest('hex');
  return {
    id,
    type,
    version: 1,
    title,
    body,
    content_hash: contentHash,
    effective_at: now,
    published_at: now,
  };
}

export function createSeedDatabase(): DevDatabase {
  const categoryIdMap = new Map<string, number>();
  const categories: DevCategory[] = INITIAL_CATEGORIES.map((c, idx) => {
    const id = idx + 1;
    categoryIdMap.set(c.id, id);
    return {
      id,
      name: c.name,
      slug: c.id,
      sort_order: idx + 1,
      is_active: true,
      background_color: c.backgroundColor,
      version: 1,
      archived_at: null,
    };
  });

  const menuItemIdMap = new Map<string, number>();
  const menu_items: DevMenuItem[] = INITIAL_MENU_ITEMS.map((m, idx) => {
    const id = idx + 1;
    menuItemIdMap.set(m.id, id);
    return {
      id,
      category_id: categoryIdMap.get(m.category) ?? 1,
      name: m.name,
      slug: `item-${id}`,
      description: m.description,
      price: m.price,
      unit: m.unit === 'kg' ? 'kg' : 'portion',
      sales_unit: m.unit === 'kg' ? 'kg' : 'portion',
      is_available: m.isAvailable,
      is_sellable_today: m.isAvailable,
      tracks_daily_stock: m.dailyStock !== undefined,
      available_quantity: m.dailyStock ?? 0,
      media_id: null,
      version: 1,
      archived_at: null,
    };
  });

  const customerIdMap = new Map<string, number>();
  const addresses: DevCustomerAddress[] = [];
  let nextAddressId = 1;
  const now = Date.now();

  const customers: DevCustomer[] = INITIAL_CUSTOMERS.map((c, idx) => {
    const id = idx + 1;
    customerIdMap.set(c.id, id);
    const createdAt = new Date(now - (idx + 1) * 7 * 24 * 60 * 60 * 1000).toISOString();
    if (c.address) {
      addresses.push({
        id: nextAddressId++,
        customer_id: id,
        label: 'منزل',
        recipient_name: c.name,
        recipient_phone: c.phone,
        address_line: c.address,
        postal_code: null,
        is_default: true,
        created_at: createdAt,
      });
    }
    return {
      id,
      user_id: id + 100,
      name: c.name,
      phone: c.phone,
      membership_code: c.membershipCode || String(1001 + idx),
      customer_code: c.customerCode || String(1001 + idx),
      customer_code_is_manual: false,
      birth_date: c.birthDate ? c.birthDate.replace(/\//g, '-') : null,
      gender: c.gender === 'male' || c.gender === 'female' ? c.gender : null,
      notes: null,
      customer_source: 'direct',
      created_by_admin: true,
      claimed_at: createdAt,
      total_orders: c.totalOrders,
      total_spent: c.totalSpent,
      archived_at: null,
      version: 1,
      created_at: createdAt,
    };
  });

  let nextOrderItemId = 1;
  const orders: DevOrder[] = INITIAL_ORDERS.map((o, idx) => {
    const id = idx + 1;
    const customerId = customerIdMap.get(o.customerId) ?? 1;
    const createdAt = new Date(now - (3 - idx) * 60 * 60 * 1000).toISOString();
    const orderNumberDigits = o.orderNumber.replace(/\D/g, '') || String(1042 + idx);
    const isCompleted = o.status === 'completed';
    const mappedStatus: DevOrder['status'] =
      o.status === 'pending' ||
      o.status === 'confirmed' ||
      o.status === 'completed' ||
      o.status === 'cancelled' ||
      o.status === 'voided'
        ? o.status
        : 'confirmed';

    return {
      id,
      order_number: orderNumberDigits,
      status: mappedStatus,
      order_type: 'immediate',
      payment_method: o.paymentMethod,
      payment_status: isCompleted ? 'paid' : 'unpaid',
      invoice_editable: !isCompleted,
      subtotal: o.subtotal,
      discount_amount: o.discount,
      tax_amount: o.tax,
      delivery_fee: o.deliveryFee,
      total_amount: o.totalAmount,
      customer_id: customerId,
      notes: o.notes ?? null,
      delivery_address: o.customerAddress || null,
      delivery_date: null,
      delivery_slot_id: null,
      is_snappfood: false,
      items: o.items.map((it) => ({
        id: nextOrderItemId++,
        menu_item_id: menuItemIdMap.get(it.menuItemId) ?? 1,
        name: it.name,
        unit_price: it.price,
        quantity: it.quantity,
        unit: it.unit === 'kg' ? 'kg' : 'portion',
        line_subtotal: Math.round(it.price * it.quantity),
      })),
      status_history: [
        {
          from_status: null,
          to_status: o.status,
          reason: 'ثبت اولیه',
          actor_user_id: 1,
          meta: null,
          created_at: createdAt,
        },
      ],
      rating: null,
      feedback_comment: null,
      invoice_sms_status: 'unsent',
      invoice_sms_sent_at: null,
      invoice_sms_count: 0,
      version: 1,
      created_at: createdAt,
    };
  });

  const settings: DevSettings = {
    store_name: INITIAL_SETTINGS.name,
    phone: INITIAL_SETTINGS.phone,
    address: INITIAL_SETTINGS.address,
    working_hours: INITIAL_SETTINGS.workingHours,
    delivery_fee: INITIAL_SETTINGS.deliveryFee,
    is_open: INITIAL_SETTINGS.isStoreOpen,
    online_ordering_enabled: INITIAL_SETTINGS.isStoreOpen,
    daily_capacity: INITIAL_SETTINGS.dailyCapacity ?? 50,
    free_delivery_enabled: false,
    free_delivery_minimum_subtotal: 0,
    display_money_unit: 'rial',
    preorder_enabled: false,
    preorder_horizon_days: 3,
    preorder_slots: [
      { id: 'slot-1', label: 'عصر (۱۷ تا ۲۰)', start_time: '17:00', end_time: '20:00' },
      { id: 'slot-2', label: 'شب (۲۰ تا ۲۳)', start_time: '20:00', end_time: '23:00' },
    ],
    status_message: null,
    version: 1,
  };

  const legal_documents: DevLegalDocument[] = [
    createLegalDoc(
      1,
      'online_order_terms',
      'شرایط و قوانین ثبت سفارش آنلاین اتراق',
      'با ثبت سفارش آنلاین، صحت آدرس و شماره تماس خود را تأیید می‌کنید. آماده‌سازی سفارش‌های فوری پس از تأیید فروشگاه انجام می‌شود.',
    ),
    createLegalDoc(
      2,
      'privacy',
      'حریم خصوصی مشتریان اتراق',
      'اطلاعات تماس و آدرس شما صرفاً برای ارسال سفارش و اطلاع‌رسانی وضعیت فاکتور استفاده می‌شود.',
    ),
    createLegalDoc(
      3,
      'account_anonymization',
      'حذف و گمنام‌سازی حساب کاربری',
      'درخواست حذف حساب پس از تسویه سفارش‌های باز اعمال می‌شود.',
    ),
    createLegalDoc(
      4,
      'marketing_consent',
      'توافق‌نامه اطلاع‌رسانی پیامکی',
      'ارسال پیامک‌های باشگاه مشتریان بر اساس رضایت کاربر انجام می‌شود.',
    ),
  ];

  return {
    categories,
    menu_items,
    media: [],
    customers,
    addresses,
    orders,
    settings,
    sessions: {},
    otp_challenges: {},
    quotes: {},
    sms_campaigns: [],
    sms_messages: [],
    legal_documents,
    payment_links: [],
    payments: [],
    payment_attempts: [],
    gateway_transactions: {},
    idempotency: {},
    counters: {
      nextCategoryId: categories.length + 1,
      nextMenuItemId: menu_items.length + 1,
      nextMediaId: 1,
      nextCustomerId: customers.length + 1,
      nextAddressId,
      nextOrderId: orders.length + 1,
      nextOrderItemId,
      nextOrderNumber: 1045,
      nextCustomerCode: 1007,
      nextCampaignId: 1,
      nextMessageId: 1,
      nextUserId: 200,
      nextPaymentLinkId: 1,
      nextPaymentId: 1,
      nextPaymentAttemptId: 1,
    },
  };
}

let cachedDb: DevDatabase | null = null;

export function getDevDb(): DevDatabase {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DevDatabase;
      if (parsed && Array.isArray(parsed.categories) && parsed.settings && parsed.counters) {
        if (!Array.isArray(parsed.payment_links)) parsed.payment_links = [];
        if (!Array.isArray(parsed.payments)) parsed.payments = [];
        if (!Array.isArray(parsed.payment_attempts)) parsed.payment_attempts = [];
        if (!parsed.gateway_transactions || typeof parsed.gateway_transactions !== 'object') {
          parsed.gateway_transactions = {};
        }
        if (typeof parsed.counters.nextPaymentLinkId !== 'number') parsed.counters.nextPaymentLinkId = 1;
        if (typeof parsed.counters.nextPaymentId !== 'number') parsed.counters.nextPaymentId = 1;
        if (typeof parsed.counters.nextPaymentAttemptId !== 'number') parsed.counters.nextPaymentAttemptId = 1;
        cachedDb = parsed;
        return cachedDb;
      }
    } catch {
      // fall through to re-seed cleanly
    }
  }
  cachedDb = createSeedDatabase();
  saveDevDb(cachedDb);
  return cachedDb;
}

export function saveDevDb(db: DevDatabase): void {
  ensureDirs();
  cachedDb = db;
  const tmpPath = `${DB_PATH}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function resetDevDbToSeed(): DevDatabase {
  const seeded = createSeedDatabase();
  saveDevDb(seeded);
  return seeded;
}
