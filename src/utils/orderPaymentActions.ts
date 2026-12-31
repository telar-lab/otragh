import type { OrderPaymentStatusResponse } from '../api/payments';
import type { Order } from '../types';
import { normalizePaymentStatus } from './paymentStatus';

export interface CustomerPaymentActions {
  canCheckStatus: boolean;
  canRetry: boolean;
  canContinue: boolean;
}

/**
 * Customer payment actions come only from server signals. `canContinue` reuses a
 * fresh active gateway session without a new charge; `canRetry` starts a new
 * attempt only when the backend explicitly marks it safe. Card-to-Card invoices
 * use the operator-issued link.
 */
export function getCustomerPaymentActions(
  order: Pick<Order, 'paymentMethod' | 'status' | 'paymentStatus' | 'canRetryPayment' | 'canContinuePayment'>,
  enabled: boolean,
): CustomerPaymentActions {
  if (
    !enabled
    || order.paymentMethod !== 'online'
    || order.status === 'cancelled'
    || order.status === 'voided'
    || normalizePaymentStatus(order.paymentStatus) === 'paid'
  ) {
    return { canCheckStatus: false, canRetry: false, canContinue: false };
  }

  const status = normalizePaymentStatus(order.paymentStatus);
  const canContinue = order.canContinuePayment === true;
  const canRetry = !canContinue && order.canRetryPayment === true;

  return {
    canCheckStatus: !canRetry && !canContinue && ['pending', 'processing', 'unknown'].includes(status),
    canRetry,
    canContinue,
  };
}


/** Apply a fresh authoritative payment snapshot to the customer invoice view model. */
export function applyOrderPaymentStatus<T extends Pick<Order, 'paymentStatus' | 'paidAmount' | 'remainingAmount' | 'canRetryPayment' | 'canContinuePayment'>>(
  order: T,
  status: Pick<OrderPaymentStatusResponse, 'payment_status' | 'paid_amount' | 'remaining_amount' | 'can_retry_payment' | 'can_continue_payment'>,
): Omit<T, 'paymentStatus' | 'paidAmount' | 'remainingAmount' | 'canRetryPayment' | 'canContinuePayment'> & Pick<Order, 'paymentStatus' | 'paidAmount' | 'remainingAmount' | 'canRetryPayment' | 'canContinuePayment'> {
  return {
    ...order,
    paymentStatus: status.payment_status,
    paidAmount: status.paid_amount,
    remainingAmount: status.remaining_amount ?? undefined,
    canRetryPayment: status.can_retry_payment,
    canContinuePayment: status.can_continue_payment,
  };
}
