import type { OrderPaymentStatusResponse } from '../api/payments';
import type { Order } from '../types';
import { normalizePaymentStatus } from './paymentStatus';

export interface CustomerPaymentActions {
  canCheckStatus: boolean;
  canRetry: boolean;
}

/**
 * Customer retries are shown only when the server explicitly marks the next
 * online attempt as safe. Card-to-Card invoices use the operator-issued link.
 */
export function getCustomerPaymentActions(
  order: Pick<Order, 'paymentMethod' | 'status' | 'paymentStatus' | 'canRetryPayment'>,
  enabled: boolean,
): CustomerPaymentActions {
  if (
    !enabled
    || order.paymentMethod !== 'online'
    || order.status === 'cancelled'
    || order.status === 'voided'
    || normalizePaymentStatus(order.paymentStatus) === 'paid'
  ) {
    return { canCheckStatus: false, canRetry: false };
  }

  const status = normalizePaymentStatus(order.paymentStatus);
  const canRetry = order.canRetryPayment === true;

  return {
    canCheckStatus: !canRetry && ['pending', 'processing', 'unknown'].includes(status),
    canRetry,
  };
}


/** Apply a fresh authoritative payment snapshot to the customer invoice view model. */
export function applyOrderPaymentStatus<T extends Pick<Order, 'paymentStatus' | 'paidAmount' | 'remainingAmount' | 'canRetryPayment'>>(
  order: T,
  status: Pick<OrderPaymentStatusResponse, 'payment_status' | 'paid_amount' | 'remaining_amount' | 'can_retry_payment'>,
): Omit<T, 'paymentStatus' | 'paidAmount' | 'remainingAmount' | 'canRetryPayment'> & Pick<Order, 'paymentStatus' | 'paidAmount' | 'remainingAmount' | 'canRetryPayment'> {
  return {
    ...order,
    paymentStatus: status.payment_status,
    paidAmount: status.paid_amount,
    remainingAmount: status.remaining_amount ?? undefined,
    canRetryPayment: status.can_retry_payment,
  };
}
