import { apiGet, apiPost, ensureCsrfCookie } from './client';
import { formatOrderDateTime } from '../utils';

export interface ApiCustomerReceipt {
  id: number;
  customer_id: number;
  amount: number;
  currency: string;
  tender: 'cash' | 'pos' | 'online' | 'other';
  reference: string | null;
  note: string | null;
  received_at: string;
  idempotency_key: string | null;
  reversed_at: string | null;
  reversal_reason: string | null;
  reversed: boolean;
  allocations: Array<{
    order_id: number;
    amount: number;
    payment_id: number | null;
    reversed_at: string | null;
  }>;
}

export interface CustomerReceipt {
  id: number;
  customerId: number;
  amount: number;
  tender: ApiCustomerReceipt['tender'];
  reference: string | null;
  note: string | null;
  receivedAt: string;
  reversedAt: string | null;
  reversalReason: string | null;
  reversed: boolean;
  allocations: Array<{ orderId: number; amount: number }>;
}

export const RECEIPT_TENDER_LABELS: Record<ApiCustomerReceipt['tender'], string> = {
  cash: 'نقدی',
  pos: 'کارت‌خوان',
  online: 'آنلاین',
  other: 'سایر',
};

function mapReceipt(r: ApiCustomerReceipt): CustomerReceipt {
  return {
    id: r.id,
    customerId: r.customer_id,
    amount: Number(r.amount),
    tender: r.tender,
    reference: r.reference,
    note: r.note,
    receivedAt: formatOrderDateTime(r.received_at) || r.received_at,
    reversedAt: r.reversed_at ? (formatOrderDateTime(r.reversed_at) || r.reversed_at) : null,
    reversalReason: r.reversal_reason,
    reversed: Boolean(r.reversed),
    allocations: (r.allocations ?? []).map((a) => ({
      orderId: Number(a.order_id),
      amount: Number(a.amount),
    })),
  };
}

export async function listCustomerReceipts(customerId: number | string): Promise<{
  receipts: CustomerReceipt[];
  allocatedTotal: number;
  unallocatedCredit: number;
}> {
  await ensureCsrfCookie();
  const data = await apiGet<{
    receipts: ApiCustomerReceipt[];
    allocated_total: number;
    unallocated_credit: number;
  }>(`/api/v1/admin/customers/${customerId}/receipts`);

  return {
    receipts: (data.receipts ?? []).map(mapReceipt),
    allocatedTotal: Number(data.allocated_total ?? 0),
    unallocatedCredit: Number(data.unallocated_credit ?? 0),
  };
}

export async function recordCustomerReceipt(
  customerId: number | string,
  input: {
    amount: number;
    tender: ApiCustomerReceipt['tender'];
    allocations: Array<{ orderId: number; amount: number }>;
    reference?: string;
    note?: string;
    idempotencyKey: string;
  },
): Promise<CustomerReceipt> {
  await ensureCsrfCookie();
  const data = await apiPost<{ receipt: ApiCustomerReceipt }>(
    `/api/v1/admin/customers/${customerId}/receipts`,
    {
      amount: input.amount,
      tender: input.tender,
      reference: input.reference || null,
      note: input.note || null,
      idempotency_key: input.idempotencyKey,
      allocations: input.allocations.map((a) => ({
        order_id: a.orderId,
        amount: a.amount,
      })),
    },
  );

  return mapReceipt(data.receipt);
}

export async function reverseCustomerReceipt(
  customerId: number | string,
  receiptId: number,
  reason: string,
): Promise<CustomerReceipt> {
  await ensureCsrfCookie();
  const data = await apiPost<{ receipt: ApiCustomerReceipt; reversed: boolean }>(
    `/api/v1/admin/customers/${customerId}/receipts/${receiptId}/reverse`,
    { reason },
  );

  return mapReceipt(data.receipt);
}

export interface LegacyUnreconciledItem {
  orderId: number;
  orderNumber: string;
  createdAt: string | null;
  totalAmount: number;
  paymentMethod: string;
  bucket: 'legacy_pos_unreconciled' | 'legacy_online_unreconciled' | string;
}

export async function listLegacyUnreconciled(customerId: number | string): Promise<{
  items: LegacyUnreconciledItem[];
  count: number;
  amount: number;
}> {
  await ensureCsrfCookie();
  const data = await apiGet<{
    items: Array<{
      order_id: number;
      order_number: string;
      created_at: string | null;
      total_amount: number;
      payment_method: string;
      bucket: string;
    }>;
    totals: { count: number; amount: number };
    read_only: boolean;
  }>(`/api/v1/admin/customers/${customerId}/legacy-unreconciled`);

  return {
    items: (data.items ?? []).map((item) => ({
      orderId: Number(item.order_id),
      orderNumber: item.order_number,
      createdAt: item.created_at ? (formatOrderDateTime(item.created_at) || item.created_at) : null,
      totalAmount: Number(item.total_amount),
      paymentMethod: item.payment_method,
      bucket: item.bucket,
    })),
    count: Number(data.totals?.count ?? 0),
    amount: Number(data.totals?.amount ?? 0),
  };
}
