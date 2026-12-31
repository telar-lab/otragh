import { apiGet, apiPost, apiPut, ensureCsrfCookie } from './client';

export type OrderType = 'immediate' | 'preorder';
export type PaymentMethod = 'online' | 'pos' | 'cash';

export interface QuoteItemInput {
  menu_item_id: number;
  quantity: number;
  options?: Array<{
    option_id: number;
    value_id: number;
  }>;
}

export interface CheckoutQuote {
  quote_token: string;
  expires_at: string;
  order_type: OrderType;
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
  terms_content_hash: string | null;
  lines: Array<{
    menu_item_id: number;
    name: string;
    quantity: number;
    unit?: string;
    unit_price: number;
    line_subtotal: number;
    options?: Array<{
      option_id: number;
      value_id: number;
      option_key: string;
      option_name: string;
      value_name: string;
      price_delta: number;
    }>;
  }>;
  warnings?: string[];
}

export interface ApiOrderSummary {
  id: number;
  order_number: string;
  status: string;
  order_type: OrderType;
  payment_method: PaymentMethod;
  payment_status?: string;
  paid_amount?: number;
  remaining_amount?: number | null;
  payment_reconciliation_required?: boolean;
  can_retry_payment?: boolean;
  can_continue_payment?: boolean;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  version: number;
  created_at: string | null;
}

export interface ApiOrderDetail extends ApiOrderSummary {
  customer_id: number;
  notes?: string | null;
  delivery_address?: string | Record<string, unknown> | null;
  feedback_rating?: number | null;
  feedback_comment?: string | null;
  items: Array<{
    id: number;
    menu_item_id: number | null;
    name: string;
    unit_price: number;
    quantity: number;
    unit?: string;
    line_subtotal: number;
    options?: Array<{
      option_key: string;
      option_name: string;
      value_name: string;
      price_delta: number;
    }>;
  }>;
}

export async function createCheckoutQuote(input: {
  items: QuoteItemInput[];
  order_type: OrderType;
  delivery_date?: string;
  delivery_slot_id?: string;
  address_id?: number;
  delivery_address?: {
    label?: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
    postal_code?: string;
  };
  coupon_code?: string;
  payment_method?: PaymentMethod;
}): Promise<CheckoutQuote> {
  await ensureCsrfCookie();
  return apiPost<CheckoutQuote>('/api/v1/checkout/quote', input);
}

export async function validateCoupon(input: {
  code: string;
  items: QuoteItemInput[];
}): Promise<{
  valid: boolean;
  discount_amount?: number;
  rejection_reason?: string | null;
  free_delivery?: boolean;
  coupon?: { code: string; type: string; value: number };
}> {
  await ensureCsrfCookie();
  return apiPost('/api/v1/coupons/validate', input);
}

export type CreatedOrderPayload = ApiOrderSummary & {
  customer_id?: number;
  notes?: string | null;
  delivery_address?: string | Record<string, unknown> | null;
  items?: Array<{
    id: number;
    menu_item_id: number;
    name: string;
    unit_price: number;
    quantity: number;
    unit?: string;
    line_subtotal: number;
  }>;
  feedback_rating?: number | null;
  feedback_comment?: string | null;
};

export async function createOrder(input: {
  quote_token: string;
  address_id?: number;
  delivery_address?: {
    label?: string;
    recipient_name: string;
    recipient_phone: string;
    address_line: string;
    postal_code?: string;
  };
  payment_method: PaymentMethod;
  accepted_terms_version: number;
  notes?: string;
  idempotencyKey: string;
}): Promise<{ order: CreatedOrderPayload; payment?: unknown }> {
  await ensureCsrfCookie();
  const { idempotencyKey, ...body } = input;
  return apiPost('/api/v1/orders', body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

export async function fetchOrders(params?: {
  status?: string;
  order_number?: string;
  page?: number;
  per_page?: number;
}): Promise<ApiOrderSummary[]> {
  await ensureCsrfCookie();
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.order_number) query.set('order_number', params.order_number);
  if (params?.page) query.set('page', String(params.page));
  if (params?.per_page) query.set('per_page', String(params.per_page));
  const suffix = query.toString() ? `?${query}` : '';
  return apiGet(`/api/v1/orders${suffix}`);
}

export async function fetchOrder(orderId: number | string): Promise<ApiOrderDetail> {
  await ensureCsrfCookie();
  return apiGet<ApiOrderDetail>(`/api/v1/orders/${orderId}`);
}

export async function cancelOrder(orderId: number | string, reason: string): Promise<ApiOrderSummary> {
  await ensureCsrfCookie();
  return apiPost(`/api/v1/orders/${orderId}/cancel`, { reason });
}

export async function submitOrderFeedback(
  orderId: number | string,
  input: { rating: number; comment?: string },
): Promise<unknown> {
  await ensureCsrfCookie();
  return apiPut(`/api/v1/orders/${orderId}/feedback`, input);
}

export async function fetchOrderStatus(
  orderId: number | string,
  etag?: string,
): Promise<{ status: string; version: number } | null> {
  await ensureCsrfCookie();
  const headers: Record<string, string> = {};
  if (etag) headers['If-None-Match'] = etag;
  try {
    return await apiGet(`/api/v1/orders/${orderId}/status`, { headers });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 304) {
      return null;
    }
    throw err;
  }
}
