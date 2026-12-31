import { apiGet, apiPost, ensureCsrfCookie } from './client';
import type { PaymentAttemptStatus, PaymentLinkStatus, PaymentStatus } from '../types';
import type { PaymentStartResult } from './legal';

export interface PaymentAttemptRecord {
  id: number;
  attempt_type?: 'request' | 'verify' | 'reconcile';
  payment_id: number;
  order_id: number;
  payment_link_id: number | null;
  gateway: 'zibal' | 'card_to_card';
  status: PaymentAttemptStatus;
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

export interface PaymentSummaryRecord {
  id: number;
  order_id: number;
  payment_link_id: number | null;
  amount: number;
  paid_amount: number;
  remaining_amount: number;
  currency: 'IRT';
  gateway: 'zibal' | 'card_to_card';
  status: PaymentStatus;
  track_id: string | null;
  ref_number: string | null;
  card_number: string | null;
  message: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminPaymentLink {
  id: number;
  order_id: number;
  order_number: string;
  token_preview: string;
  url: string | null;
  status: PaymentLinkStatus;
  payment_status: PaymentStatus;
  invoice_total: number;
  paid_amount: number;
  payable_amount: number;
  invoice_amount_snapshot: number;
  currency: 'IRT';
  note: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  disabled_at: string | null;
  disabled_reason: string | null;
  sms_sent_at: string | null;
  sms_count: number;
  attempts_count: number;
  last_attempt: PaymentAttemptRecord | null;
  attempts: PaymentAttemptRecord[];
}

export interface CardToCardSubmissionRecord {
  id: number;
  order_id: number;
  payment_link_id: number;
  status: 'pending_review' | 'approved' | 'rejected' | 'review_required' | 'cancelled';
  amount: number;
  currency: 'IRT';
  transfer_reference: string;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  review_reason: string | null;
  payment_id: number | null;
  receipt_url: string;
}

export interface PublicCardToCardOptions {
  available: boolean;
  bank_name: string | null;
  account_name: string | null;
  card_number: string | null;
  iban: string | null;
  submission_status: CardToCardSubmissionRecord['status'] | null;
  submitted_at: string | null;
}

export interface AdminOrderPaymentLinksResponse {
  order_id: number;
  order_number: string;
  order_status: string;
  payment_status: PaymentStatus;
  invoice_total: number;
  paid_amount: number;
  remaining_amount: number;
  currency: 'IRT';
  can_create_link: boolean;
  cannot_create_reason: string | null;
  links: AdminPaymentLink[];
  attempts: PaymentAttemptRecord[];
  card_to_card_submissions: CardToCardSubmissionRecord[];
}

export interface PublicPaymentLinkItem {
  name: string;
  quantity: number;
  unit?: 'portion' | 'kg' | string;
  unit_price: number;
  line_subtotal: number;
}

export interface PublicPaymentLinkView {
  payment_method: string;
  card_to_card: PublicCardToCardOptions;
  token_preview: string;
  business_name: string;
  business_phone: string | null;
  order_id: number;
  order_number: string;
  invoice_number: string;
  items: PublicPaymentLinkItem[];
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  paid_amount: number;
  payable_amount: number;
  currency: 'IRT';
  order_status: string;
  link_status: PaymentLinkStatus;
  payment_status: PaymentStatus;
  amount_changed: boolean;
  note: string | null;
  expires_at: string;
  created_at: string;
  latest_payment: {
    id: number;
    gateway: 'zibal' | 'card_to_card';
    status: PaymentStatus;
    track_id: string | null;
    ref_number: string | null;
    card_number: string | null;
    message: string | null;
    verified_at: string | null;
    created_at: string;
  } | null;
}

export interface PublicPaymentStatusResponse {
  link_status: PaymentLinkStatus;
  payment_status: PaymentStatus;
  amount_changed: boolean;
  order_status: string;
  payable_amount: number;
  paid_amount: number;
  total_amount: number;
  expires_at: string;
  latest_payment: PublicPaymentLinkView['latest_payment'];
}

export interface OrderPaymentStatusResponse {
  order_id: number;
  order_number: string;
  order_status: string;
  payment_method: string;
  payment_status: PaymentStatus;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number | null;
  currency: 'IRT';
  can_retry_payment: boolean;
  can_continue_payment: boolean;
  latest_payment: PaymentSummaryRecord | null;
  attempts: PaymentAttemptRecord[];
}

import {
  normalizePaymentLinkStatus,
  normalizePaymentStatus,
  resolvePublicPaymentUiState,
  type PublicPaymentUiState,
} from '../utils/paymentStatus';

export {
  normalizePaymentLinkStatus,
  normalizePaymentStatus,
  resolvePublicPaymentUiState,
  type PublicPaymentUiState,
};

export function createPaymentIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pay-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// --- Admin Payment Link Endpoints ---

export async function fetchAdminOrderPaymentLinks(
  orderId: string | number,
): Promise<AdminOrderPaymentLinksResponse> {
  await ensureCsrfCookie();
  return apiGet<AdminOrderPaymentLinksResponse>(`/api/v1/admin/orders/${orderId}/payment-links`);
}

export async function createAdminOrderPaymentLink(
  orderId: string | number,
  input: {
    expires_in_hours?: number;
    expires_at?: string;
    note?: string;
    send_sms?: boolean;
    idempotencyKey?: string;
  },
): Promise<{
  link: AdminPaymentLink;
  sms_dispatched?: boolean;
  sms_message?: string | null;
}> {
  await ensureCsrfCookie();
  const { idempotencyKey, ...body } = input;
  return apiPost(`/api/v1/admin/orders/${orderId}/payment-links`, body, {
    headers: { 'Idempotency-Key': idempotencyKey || createPaymentIdempotencyKey() },
  });
}

export async function resendAdminPaymentLink(
  linkId: string | number,
  idempotencyKey?: string,
): Promise<{
  link: AdminPaymentLink;
  sms_status: 'sent' | 'failed' | 'queued';
  message?: string | null;
}> {
  await ensureCsrfCookie();
  return apiPost(
    `/api/v1/admin/payment-links/${linkId}/resend`,
    {},
    { headers: { 'Idempotency-Key': idempotencyKey || createPaymentIdempotencyKey() } },
  );
}

export async function disableAdminPaymentLink(
  linkId: string | number,
  reason?: string,
): Promise<{ link: AdminPaymentLink }> {
  await ensureCsrfCookie();
  return apiPost(`/api/v1/admin/payment-links/${linkId}/disable`, { reason });
}

// --- Public Payment Link Endpoints (Guest / No Login Required) ---

export async function fetchPublicPaymentLink(token: string): Promise<PublicPaymentLinkView> {
  return apiGet<PublicPaymentLinkView>(`/api/v1/payment-links/${encodeURIComponent(token)}`);
}

export async function startPublicPaymentLinkPayment(
  token: string,
  input?: { return_url?: string; idempotencyKey?: string },
): Promise<PaymentStartResult & { attempt?: PaymentAttemptRecord }> {
  const body = input?.return_url ? { return_url: input.return_url } : {};
  return apiPost(`/api/v1/payment-links/${encodeURIComponent(token)}/payments`, body, {
    headers: { 'Idempotency-Key': input?.idempotencyKey || createPaymentIdempotencyKey() },
  });
}

export async function submitPublicCardToCardPayment(
  token: string,
  input: { receipt: File; transfer_reference: string; idempotencyKey?: string },
): Promise<{ submission: { id: number; status: 'pending_review'; amount: number; submitted_at: string } }> {
  await ensureCsrfCookie();
  const form = new FormData();
  form.append('receipt', input.receipt);
  form.append('transfer_reference', input.transfer_reference);
  return apiPost(`/api/v1/payment-links/${encodeURIComponent(token)}/card-to-card`, form, {
    headers: { 'Idempotency-Key': input.idempotencyKey || createPaymentIdempotencyKey() },
  });
}

export async function reviewAdminCardToCardSubmission(
  submissionId: string | number,
  input: { decision: 'approve' | 'reject'; reason: string },
): Promise<{ submission: CardToCardSubmissionRecord }> {
  await ensureCsrfCookie();
  return apiPost(`/api/v1/admin/card-to-card-submissions/${submissionId}/review`, input);
}

export async function fetchPublicPaymentLinkStatus(
  token: string,
  trackId?: string | null,
): Promise<PublicPaymentStatusResponse> {
  const qs = trackId ? `?trackId=${encodeURIComponent(trackId)}` : '';
  return apiGet<PublicPaymentStatusResponse>(`/api/v1/payment-links/${encodeURIComponent(token)}/status${qs}`);
}

// --- Customer Online Checkout Verification & Retry Endpoints ---

export async function fetchOrderPaymentStatus(
  orderId: string | number,
  trackId?: string | null,
): Promise<OrderPaymentStatusResponse> {
  await ensureCsrfCookie();
  const qs = trackId ? `?trackId=${encodeURIComponent(trackId)}` : '';
  return apiGet<OrderPaymentStatusResponse>(`/api/v1/orders/${orderId}/payment-status${qs}`);
}
