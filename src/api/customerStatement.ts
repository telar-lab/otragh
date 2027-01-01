import { apiGetWithMeta, ensureCsrfCookie } from './client';

export type CustomerStatementEventType = 'invoice' | 'payment' | 'receipt' | 'receipt_reversal' | 'refund';

export interface CustomerStatementEvent {
  occurred_at: string;
  type: CustomerStatementEventType;
  description: string;
  document_type: string;
  document_id: number;
  reference: string | null;
  debit: number;
  credit: number;
  balance_after: number;
  status: string;
  tender: string | null;
  order_id: number | null;
  payment_id: number | null;
  receipt_id: number | null;
  refund_id: number | null;
}

export interface CustomerStatementData {
  customer: {
    id: number;
    name: string | null;
    phone: string;
    customer_code: string | null;
    membership_code: string | null;
  };
  currency: 'IRT';
  summary: {
    currency: 'IRT';
    order_count: number;
    order_value: number;
    paid_amount: number;
    outstanding_amount: number;
    customer_credit: number;
    refunded_amount: number;
    receipts_reversed_amount: number;
    legacy_unreconciled_amount: number;
    legacy_pos_unreconciled_amount: number;
    legacy_online_unreconciled_amount: number;
    net_balance: number;
  };
  opening_balance: number;
  debit_total: number;
  credit_total: number;
  closing_balance: number;
  events: CustomerStatementEvent[];
  legacy_unreconciled: {
    items: Array<{
      order_id: number;
      order_number: string;
      created_at: string | null;
      total_amount: number;
      payment_method: string;
      bucket: string;
    }>;
    totals: { count: number; amount: number };
    read_only: true;
  };
  read_only: true;
}

export interface CustomerStatementMeta {
  page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface CustomerStatementFilters {
  from?: string;
  to?: string;
  event_type?: CustomerStatementEventType | '';
  status?: string;
  document?: string;
  page?: number;
  per_page?: number;
}

export function buildCustomerStatementQuery(filters: CustomerStatementFilters = {}): string {
  const params = new URLSearchParams();
  for (const key of ['from', 'to', 'event_type', 'status', 'document', 'page', 'per_page'] as const) {
    const value = filters[key];
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export async function fetchCustomerStatement(
  customerId: number | string,
  filters: CustomerStatementFilters = {},
): Promise<{ data: CustomerStatementData; meta: CustomerStatementMeta }> {
  await ensureCsrfCookie();
  const result = await apiGetWithMeta<CustomerStatementData>(
    `/api/v1/admin/customers/${encodeURIComponent(String(customerId))}/statement${buildCustomerStatementQuery(filters)}`,
  );
  return {
    data: result.data,
    meta: {
      page: Number(result.meta.page ?? 1),
      per_page: Number(result.meta.per_page ?? 50),
      total: Number(result.meta.total ?? result.data.events.length),
      last_page: Math.max(1, Number(result.meta.last_page ?? 1)),
    },
  };
}
