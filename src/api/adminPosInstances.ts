/**
 * Per-tab POS state for the Admin workspace (#269).
 *
 * The dashboard keeps one live POS editor. When the operator focuses another
 * POS workspace tab, the current editor values are snapshotted here and the
 * target tab's snapshot is restored, so two POS tabs never share a cart,
 * customer, discount, delivery, payment, or idempotency key.
 */

import type { Customer, OrderItem } from '../types';
import { DEFAULT_POS_INSTANCE_ID } from '../utils/posDraftStorage';
import { isAdminWorkspaceTabId } from './adminWorkspaceTabs';

export type PosPaymentMethod = 'cash' | 'pos' | 'online' | 'card_to_card';
export type PosDeliveryType = 'pickup' | 'delivery';
export type PosPackagingType = 'none' | 'simple' | 'special';
export type PosDiscountMode = 'amount' | 'percent';

export interface PosInstanceState {
  customerId: string;
  customer: Customer | null;
  cart: OrderItem[];
  discountMode: PosDiscountMode;
  discount: number;
  discountInput: string;
  discountPercent: number;
  paymentMethod: PosPaymentMethod;
  deferredSettlement: boolean;
  /** Amount received now on a deferred invoice, in base currency units. */
  initialPayment: number;
  isSnappfood: boolean;
  couponCode: string;
  deliveryType: PosDeliveryType;
  deliveryFee: number;
  packagingType: PosPackagingType;
  idempotencyKey: string;
}

export type PosInstanceStateMap = Readonly<Record<string, PosInstanceState>>;

/**
 * The first POS tab keeps the legacy draft key, so drafts saved before
 * workspace instances existed still restore. Later tabs use their tab id.
 */
export function posDraftInstanceId(tabId: string): string {
  if (!isAdminWorkspaceTabId(tabId)) return DEFAULT_POS_INSTANCE_ID;

  return tabId === 'pos-1' ? DEFAULT_POS_INSTANCE_ID : tabId;
}

export function createEmptyPosInstance(idempotencyKey: string): PosInstanceState {
  return {
    customerId: '',
    customer: null,
    cart: [],
    discountMode: 'amount',
    discount: 0,
    discountInput: '',
    discountPercent: 0,
    paymentMethod: 'pos',
    deferredSettlement: false,
    initialPayment: 0,
    isSnappfood: false,
    couponCode: '',
    deliveryType: 'pickup',
    deliveryFee: 0,
    packagingType: 'none',
    idempotencyKey,
  };
}

/** Returns whether closing a POS tab would discard operator-entered draft data. */
export function hasUnsavedPosInstance(state: PosInstanceState | null | undefined): boolean {
  if (!state) return false;

  return state.cart.length > 0
    || state.customerId.trim() !== ''
    || state.discount > 0
    || state.discountInput.trim() !== ''
    || state.discountPercent > 0
    || state.paymentMethod !== 'pos'
    || state.deferredSettlement
    || state.initialPayment > 0
    || state.isSnappfood
    || state.couponCode.trim() !== ''
    || state.deliveryType !== 'pickup'
    || state.deliveryFee > 0
    || state.packagingType !== 'none';
}

export function getPosInstance(
  instances: PosInstanceStateMap,
  tabId: string,
): PosInstanceState | null {
  return instances[tabId] ?? null;
}

export function setPosInstance(
  instances: PosInstanceStateMap,
  tabId: string,
  state: PosInstanceState,
): PosInstanceStateMap {
  return { ...instances, [tabId]: state };
}

export function deletePosInstance(
  instances: PosInstanceStateMap,
  tabId: string,
): PosInstanceStateMap {
  if (!(tabId in instances)) return instances;
  const next = { ...instances };
  delete next[tabId];

  return next;
}
