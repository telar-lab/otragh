import { apiGet, apiPost, ensureCsrfCookie } from './client';

export type LegalDocumentType =
  | 'privacy'
  | 'online_order_terms'
  | 'account_anonymization'
  | 'marketing_consent';

export interface LegalDocument {
  id: number;
  type: LegalDocumentType;
  version: number;
  title: string;
  body: string;
  content_hash: string;
  effective_at: string | null;
  published_at: string | null;
}

export async function fetchCurrentLegalDocument(type: LegalDocumentType): Promise<LegalDocument> {
  return apiGet<LegalDocument>(`/api/v1/legal/documents/${type}/current`);
}

export interface PaymentStartResult {
  payment: {
    id: number;
    order_id: number;
    status: string;
    amount: number;
  };
  next_action:
    | { type: 'redirect'; redirect_url: string; authority?: string }
    | { type: 'payment_required'; message: string }
    | { type: string; [key: string]: unknown };
}

export async function startOrderPayment(
  orderId: string | number,
  input: { return_url?: string; idempotencyKey: string },
): Promise<PaymentStartResult> {
  await ensureCsrfCookie();
  const { idempotencyKey, ...body } = input;
  return apiPost<PaymentStartResult>(`/api/v1/orders/${orderId}/payments`, body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
