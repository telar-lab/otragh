import { apiGet, apiPost, ensureCsrfCookie } from './client';

export interface OrderRefund {
  id: number;
  order_id: number;
  payment_id: number | null;
  customer_id: number;
  amount: number;
  currency: 'IRT';
  tender: 'cash' | 'pos' | 'online' | 'card_to_card' | 'other';
  provider: string | null;
  provider_ref: string | null;
  reference: string | null;
  reason: string;
  notes: string | null;
  status: 'completed';
  refunded_at: string;
  recorded_by_user_id: number | null;
}

export interface OrderRefundSummary {
  paid_amount: number;
  refunded_amount: number;
  refundable_amount: number;
}

export interface OrderRefundsResponse {
  order_id: number;
  refunds: OrderRefund[];
  summary: OrderRefundSummary;
}

export async function fetchOrderRefunds(orderId: string | number): Promise<OrderRefundsResponse> {
  await ensureCsrfCookie();
  return apiGet<OrderRefundsResponse>(`/api/v1/admin/orders/${encodeURIComponent(String(orderId))}/refunds`);
}

export async function recordOrderRefund(
  orderId: string | number,
  input: {
    amount: number;
    tender: OrderRefund['tender'];
    reason: string;
    reference?: string;
    notes?: string;
    idempotency_key: string;
  },
): Promise<{ refund: OrderRefund; created: boolean; summary: OrderRefundSummary }> {
  await ensureCsrfCookie();
  return apiPost(
    `/api/v1/admin/orders/${encodeURIComponent(String(orderId))}/refunds`,
    input,
    { headers: { 'Idempotency-Key': input.idempotency_key } },
  );
}
