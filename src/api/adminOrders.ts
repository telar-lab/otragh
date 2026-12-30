import { ApiError, apiGet, apiGetWithMeta, apiPatch, apiPost, ensureCsrfCookie } from './client';
import type { Order, OrderItem, OrderItemOptionSnapshot, SnappFoodDiscount } from '../types';
import { formatNumericIdentifier, formatOrderDateTime } from '../utils';
import { SNAPFOOD_POS_ENABLED } from '../config/features';
import { collectCursorPages } from './orderPagination';

export interface ApiAdminOrder {
  id: number;
  order_number: string;
  status: string;
  order_type?: string;
  payment_method: string;
  settlement_terms?: 'immediate' | 'deferred';
  payment_status?: string;
  payment_reconciliation_required?: boolean;
  invoice_editable?: boolean;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  customer_id: number;
  customer?: {
    id: number;
    name: string | null;
    phone: string;
    customer_code?: string | null;
    membership_code?: string | null;
  };
  customer_name?: string | null;
  customer_phone?: string | null;
  notes?: string | null;
  delivery_address?: { address_line?: string | null; recipient_name?: string | null; recipient_phone?: string | null } | null;
  delivery_date?: string | null;
  delivery_slot_id?: string | null;
  delivery_type?: 'pickup' | 'delivery' | null;
  packaging_type?: 'none' | 'simple' | 'special' | null;
  packaging_fee?: number | null;
  version: number;
  created_at: string | null;
  paid_amount?: number;
  remaining_amount?: number;
  payment_links_count?: number;
  is_snappfood?: boolean;
  coupon_code?: string | null;
  snappfood_discount?: ApiSnappFoodDiscount | null;
  items?: Array<{
    id: number;
    menu_item_id: number;
    name: string;
    unit_price: number;
    quantity: number;
    unit?: string;
    line_subtotal: number;
    options?: Array<{ option_id: number; value_id: number; option_key: string; option_name: string; value_name: string; price_delta: number }>;
  }>;
  status_history?: Array<{
    from_status?: string | null;
    to_status?: string;
    reason?: string | null;
    actor_user_id?: number | null;
    meta?: Record<string, unknown> | null;
    created_at?: string;
  }>;
  rating?: number | null;
  feedback_comment?: string | null;
  invoice_sms_status?: 'sent' | 'failed' | 'unsent' | null;
  invoice_sms_sent_at?: string | null;
  invoice_sms_count?: number | null;
}

export interface ApiSnappFoodDiscount {
  id: number;
  code: string;
  source?: string | null;
  label?: string | null;
  customer_id?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  source_order_id?: number | null;
  order_number?: string | null;
  type?: string;
  value: number;
  starts_at?: string | null;
  ends_at?: string | null;
  is_active?: boolean;
  archived_at?: string | null;
  status: 'active' | 'used' | 'expired';
  used_at?: string | null;
  sms_message_id?: number | null;
  sms_status?: string | null;
  sms_sent_at?: string | null;
  created_at?: string | null;
}

export function mapSnappFoodDiscount(d: ApiSnappFoodDiscount): SnappFoodDiscount {
  return {
    id: d.id,
    code: d.code,
    source: d.source ?? null,
    label: d.label ?? null,
    customerId: d.customer_id != null ? String(d.customer_id) : undefined,
    customerName: d.customer_name ?? undefined,
    customerPhone: d.customer_phone ?? undefined,
    sourceOrderId: d.source_order_id ?? undefined,
    orderNumber: d.order_number ? formatNumericIdentifier(d.order_number) : undefined,
    type: d.type,
    value: d.value,
    startsAt: d.starts_at ?? undefined,
    endsAt: d.ends_at ?? undefined,
    isActive: d.is_active,
    status: d.status,
    usedAt: d.used_at ?? undefined,
    smsMessageId: d.sms_message_id ?? null,
    smsStatus: d.sms_status ?? null,
    smsSentAt: d.sms_sent_at ?? null,
    createdAt: d.created_at ?? undefined,
  };
}

export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
  last_page: number;
  has_more?: boolean;
  next_cursor?: string | null;
  snapshot_max_id?: number;
}

function mapPaymentMethod(method: string): Order['paymentMethod'] {
  if (method === 'cash' || method === 'online' || method === 'pos' || method === 'card_to_card') return method;
  return 'pos';
}

function mapStatus(status: string): Order['status'] {
  if (status === 'pending' || status === 'confirmed' || status === 'completed' || status === 'cancelled' || status === 'voided') {
    return status;
  }
  return 'pending';
}

export function mapAdminOrder(o: ApiAdminOrder & { order_items?: any[]; lines?: any[] }): Order {
  const rawItems = (Array.isArray(o.items) && o.items.length > 0)
    ? o.items
    : (Array.isArray(o.order_items) && o.order_items.length > 0)
      ? o.order_items
      : (Array.isArray(o.lines) && o.lines.length > 0)
        ? o.lines
        : [];
  const items: OrderItem[] = rawItems.map((it: any) => {
    const rawOptions = Array.isArray(it.options) ? it.options : [];
    const options: OrderItemOptionSnapshot[] = rawOptions
      .map((option: any) => ({
        optionId: Number(option.option_id ?? option.menu_item_option_id),
        valueId: Number(option.value_id ?? option.menu_item_option_value_id),
        optionKey: String(option.option_key ?? ''),
        optionName: String(option.option_name ?? ''),
        valueName: String(option.value_name ?? ''),
        priceDelta: Number(option.price_delta ?? 0),
      }))
      .filter((option: OrderItemOptionSnapshot) =>
        Number.isSafeInteger(option.optionId) && option.optionId > 0
        && Number.isSafeInteger(option.valueId) && option.valueId > 0);
    return {
      menuItemId: String(it.menu_item_id ?? it.menuItemId ?? it.id ?? ''),
      name: it.name ?? '',
      price: Number(it.unit_price ?? it.price ?? 0),
      quantity: Number(it.quantity ?? 1),
      unit: it.unit ?? it.sales_unit,
      options,
      unrestorableOptionsCount: rawOptions.length - options.length,
    };
  });
  return {
    id: String(o.id),
    orderNumber: formatNumericIdentifier(o.order_number),
    customerId: String(o.customer_id),
    customerName: o.customer?.name ?? o.customer_name ?? '',
    customerPhone: o.customer?.phone ?? o.customer_phone ?? '',
    customerCode: o.customer?.customer_code ?? undefined,
    membershipCode: o.customer?.membership_code ?? undefined,
    customerAddress: o.delivery_address?.address_line ?? '',
    items,
    subtotal: o.subtotal,
    discount: o.discount_amount,
    tax: o.tax_amount,
    deliveryFee: o.delivery_fee,
    totalAmount: o.total_amount,
    status: mapStatus(o.status),
    paymentMethod: mapPaymentMethod(o.payment_method),
    settlementTerms: o.settlement_terms === 'deferred' ? 'deferred' : 'immediate',
    paymentStatus: o.payment_status,
    paymentReconciliationRequired: o.payment_reconciliation_required,
    paidAmount: o.paid_amount,
    remainingAmount: o.remaining_amount,
    paymentLinksCount: o.payment_links_count,
    invoiceEditable: o.invoice_editable,
    createdAt: formatOrderDateTime(o.created_at),
    notes: o.notes ?? undefined,
    deliveryType: o.delivery_type ?? undefined,
    packagingType: o.packaging_type ?? undefined,
    packagingFee: Number(o.packaging_fee ?? 0),
    preOrderTargetDate: o.delivery_date ?? undefined,
    preOrderTargetSlot: o.delivery_slot_id ?? undefined,
    rating: o.rating ?? undefined,
    feedback: o.feedback_comment ?? undefined,
    version: o.version,
    statusHistory: o.status_history,
    invoiceSmsStatus: o.invoice_sms_status ?? (o as any).invoiceSmsStatus ?? null,
    invoiceSmsSentAt: o.invoice_sms_sent_at ?? (o as any).invoiceSmsSentAt ?? null,
    invoiceSmsCount: o.invoice_sms_count ?? (o as any).invoiceSmsCount ?? null,
    isSnappfood: o.is_snappfood !== undefined ? Boolean(o.is_snappfood) : ((o as any).isSnappfood ?? undefined),
    couponCode: o.coupon_code ?? null,
    snappfoodDiscount: o.snappfood_discount ? mapSnappFoodDiscount(o.snappfood_discount) : null,
  };
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '') continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export async function fetchAdminOrders(params?: {
  search?: string;
  status?: string;
  customer_id?: number | string;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
  cursor_mode?: boolean;
  cursor?: string;
  snapshot_max_id?: number;
  invoice_sms?: 'sent' | 'unsent';
}): Promise<{ orders: Order[]; meta: PageMeta }> {
  await ensureCsrfCookie();
  const requestedPerPage = params?.per_page ?? 50;
  const { data, meta } = await apiGetWithMeta<ApiAdminOrder[]>(
    `/api/v1/admin/orders${toQuery({
      search: params?.search,
      status: params?.status,
      customer_id: params?.customer_id,
      from: params?.from,
      to: params?.to,
      page: params?.page,
      per_page: requestedPerPage,
      cursor_mode: params?.cursor_mode ? 1 : undefined,
      cursor: params?.cursor,
      snapshot_max_id: params?.snapshot_max_id,
      invoice_sms: params?.invoice_sms,
    })}`,
  );
  const reportedPerPage = Number(meta.per_page ?? (meta as any).perPage ?? requestedPerPage);
  const reportedTotal = Number(
    meta.total ??
    (meta as any).count ??
    (meta as any).total_count ??
    data.length
  );
  const computedLastPage = Number(
    meta.last_page ??
    (meta as any).lastPage ??
    (reportedTotal > 0 && reportedPerPage > 0 ? Math.ceil(reportedTotal / reportedPerPage) : 1)
  );

  return {
    orders: data.map(mapAdminOrder),
    meta: {
      page: Number(meta.page ?? (meta as any).current_page ?? 1),
      per_page: reportedPerPage,
      total: reportedTotal,
      last_page: Math.max(1, computedLastPage),
      has_more: typeof meta.has_more === 'boolean' ? meta.has_more : undefined,
      next_cursor: typeof meta.next_cursor === 'string' ? meta.next_cursor : null,
      snapshot_max_id: Number.isFinite(Number(meta.snapshot_max_id))
        ? Number(meta.snapshot_max_id)
        : undefined,
    },
  };
}

/**
 * Loads the complete order history using keyset pagination. Unlike offset
 * pages, the cursor remains stable when new orders arrive during the scan.
 * Partial collections are rejected and never replace the visible order list.
 */
export async function fetchAllAdminOrders(perPage = 100): Promise<{ orders: Order[]; meta: PageMeta }> {
  const collection = await collectCursorPages<Order>(
    async (cursor, snapshot) => {
      const response = await fetchAdminOrders({
        per_page: perPage,
        cursor_mode: true,
        cursor,
        snapshot_max_id: snapshot === undefined ? undefined : Number(snapshot),
      });
      return {
        items: response.orders,
        total: response.meta.total,
        hasMore: response.meta.has_more === true,
        nextCursor: response.meta.next_cursor ?? null,
        snapshot: response.meta.snapshot_max_id === undefined
          ? undefined
          : String(response.meta.snapshot_max_id),
      };
    },
    (order) => order.id,
  );

  return {
    orders: collection.items,
    meta: {
      page: 1,
      per_page: perPage,
      total: collection.total,
      last_page: Math.max(1, Math.ceil(collection.total / perPage)),
      has_more: false,
      next_cursor: null,
    },
  };
}

export async function createAdminOrder(input: {
  customer_id: number;
  items: Array<{ menu_item_id: number; quantity: number; options?: Array<{ value_id: number }> }>;
  payment_method: 'online' | 'pos' | 'cash' | 'card_to_card';
  settlement_terms?: 'immediate' | 'deferred';
  initial_payment?: number;
  is_snappfood?: boolean;
  coupon_code?: string;
  discount?: number;
  delivery_fee?: number;
  delivery_type?: 'pickup' | 'delivery';
  packaging_type?: 'none' | 'simple' | 'special';
  delivery_address?: { label?: string; recipient_name: string; recipient_phone: string; address_line: string };
  delivery_date?: string;
  delivery_slot_id?: string;
  notes?: string;
  idempotencyKey: string;
}): Promise<{ order: Order }> {
  await ensureCsrfCookie();
  const { idempotencyKey, ...body } = input;
  if (!SNAPFOOD_POS_ENABLED) {
    delete (body as any).is_snappfood;
  }
  const data = await apiPost<{ order: ApiAdminOrder; invoice?: unknown }>(
    '/api/v1/admin/orders',
    body,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  return { order: mapAdminOrder(data.order) };
}

export async function transitionAdminOrder(
  id: string | number,
  to_status: 'confirmed' | 'completed' | 'cancelled',
  reason?: string,
): Promise<Order> {
  await ensureCsrfCookie();
  const data = await apiPost<{ order: ApiAdminOrder }>(`/api/v1/admin/orders/${id}/transitions`, {
    to_status,
    reason,
  });
  return mapAdminOrder(data.order);
}

export async function voidAdminOrder(
  id: string | number,
  reason: string,
): Promise<Order> {
  await ensureCsrfCookie();
  const data = await apiPost<{ order: ApiAdminOrder }>(`/api/v1/admin/orders/${id}/void`, { reason });
  return mapAdminOrder(data.order);
}

export async function sendAdminInvoiceSms(id: string | number): Promise<{
  id: number;
  status: string;
  failure_reason?: string | null;
  invoice_sms_status?: 'sent' | 'failed' | 'unsent' | null;
  invoice_sms_sent_at?: string | null;
  invoice_sms_count?: number | null;
}> {
  await ensureCsrfCookie();
  try {
    const data = await apiPost<{
      id: number;
      status: string;
      failure_reason?: string | null;
      invoice_sms_status?: 'sent' | 'failed' | 'unsent' | null;
      invoice_sms_sent_at?: string | null;
      invoice_sms_count?: number | null;
    }>(
      `/api/v1/admin/orders/${id}/invoice-sms`,
      {},
      { headers: { 'Idempotency-Key': crypto.randomUUID() } },
    );
    if (data.status === 'failed') {
      throw new Error(data.failure_reason || 'ارسال پیامک فاکتور ناموفق بود.');
    }
    if (data.status === 'pending') {
      throw new Error('پیامک فاکتور در صف ماند و ارسال نشد.');
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 422) {
      const first = Object.values(err.errors ?? {}).flat()[0];
      throw new Error(first || err.message);
    }
    throw err;
  }
}

export async function sendAdminSnappFoodDiscountSms(id: string | number): Promise<{ id: number; status: string }> {
  await ensureCsrfCookie();
  try {
    const data = await apiPost<{ id: number; status: string; failure_reason?: string | null }>(
      `/api/v1/admin/orders/${id}/snappfood-discount-sms`,
      {},
      { headers: { 'Idempotency-Key': crypto.randomUUID() } },
    );
    if (data.status === 'failed') {
      throw new Error(data.failure_reason || 'ارسال پیامک کد تخفیف ناموفق بود.');
    }
    if (data.status === 'pending') {
      throw new Error('پیامک کد تخفیف در صف ماند و ارسال نشد.');
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 422) {
      const first = Object.values(err.errors ?? {}).flat()[0];
      throw new Error(first || err.message);
    }
    throw err;
  }
}

export async function fetchAdminOrder(id: string | number): Promise<Order> {
  await ensureCsrfCookie();
  const data = await apiGet<ApiAdminOrder | { order: ApiAdminOrder }>(`/api/v1/admin/orders/${id}`);
  const orderPayload = (data as any)?.order ?? data;
  return mapAdminOrder(orderPayload);
}

export async function patchAdminOrder(
  id: string | number,
  input: Record<string, unknown>,
): Promise<Order> {
  await ensureCsrfCookie();
  const data = await apiPatch<{ order: ApiAdminOrder }>(`/api/v1/admin/orders/${id}`, input);
  return mapAdminOrder(data.order);
}
