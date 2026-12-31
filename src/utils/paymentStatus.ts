import type { PaymentLinkStatus, PaymentStatus } from '../types';

export interface PublicPaymentStatusInput {
  link_status: PaymentLinkStatus;
  payment_status: PaymentStatus;
  amount_changed: boolean;
  order_status: string;
}

export type PublicPaymentUiState =
  | 'valid'
  | 'expired'
  | 'disabled'
  | 'paid'
  | 'cancelled'
  | 'amount_changed'
  | 'pending'
  | 'processing'
  | 'failed'
  | 'gateway_cancelled'
  | 'unknown';

export function normalizePaymentStatus(raw?: string | null): PaymentStatus {
  const val = String(raw ?? '').toLowerCase().trim();
  switch (val) {
    case 'unpaid':
    case 'pending':
    case 'processing':
    case 'partially_paid':
    case 'paid':
    case 'failed':
    case 'cancelled':
    case 'expired':
    case 'refunded':
    case 'unknown':
      return val;
    case 'redirected':
      return 'processing';
    default:
      return 'unpaid';
  }
}

export function normalizePaymentLinkStatus(raw?: string | null): PaymentLinkStatus {
  const val = String(raw ?? '').toLowerCase().trim();
  switch (val) {
    case 'active':
    case 'expired':
    case 'disabled':
    case 'paid':
    case 'amount_changed':
    case 'cancelled':
      return val;
    default:
      return 'active';
  }
}

export function resolvePublicPaymentUiState(
  view: PublicPaymentStatusInput | null,
): PublicPaymentUiState {
  if (!view) return 'unknown';
  if (view.payment_status === 'paid' || view.link_status === 'paid') return 'paid';
  if (view.order_status === 'cancelled' || view.order_status === 'voided' || view.link_status === 'cancelled') {
    return 'cancelled';
  }
  if (view.amount_changed || view.link_status === 'amount_changed') return 'amount_changed';
  if (view.link_status === 'disabled') return 'disabled';
  if (view.link_status === 'expired' || view.payment_status === 'expired') return 'expired';
  if (view.payment_status === 'processing') return 'processing';
  if (view.payment_status === 'pending') return 'pending';
  if (view.payment_status === 'unknown') return 'unknown';
  if (view.payment_status === 'failed') return 'failed';
  if (view.payment_status === 'cancelled') return 'gateway_cancelled';
  return 'valid';
}

export function resolvePendingPaymentLabel(paymentMethod?: string | null): string {
  switch (String(paymentMethod ?? '').toLowerCase()) {
    case 'cash':
      return 'در انتظار ثبت دریافت نقدی';
    case 'pos':
      return 'در انتظار تأیید دریافت کارت‌خوان';
    case 'card_to_card':
      return 'در انتظار بررسی کارت‌به‌کارت';
    case 'online':
      return 'در انتظار تأیید بانکی';
    default:
      return 'در انتظار تأیید پرداخت';
  }
}
