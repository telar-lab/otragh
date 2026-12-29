import type { Order } from '../types';

export interface AdminReorderContext {
  customerId: string;
  paymentMethod: Order['paymentMethod'];
  isSnappfood: boolean;
  couponCode: string;
  deliveryType: 'pickup' | 'delivery' | 'unknown';
  fulfillmentRestorable: boolean;
  deliveryFee: number;
  packagingType: 'none' | 'simple' | 'special' | 'unknown';
}

/** Copy safe customer/order-entry context only; never carry historical payment state. */
export function buildAdminReorderContext(order: Pick<Order,
  'customerId' | 'paymentMethod' | 'isSnappfood' | 'couponCode' | 'deliveryType' | 'deliveryFee' | 'packagingType'
>): AdminReorderContext {
  const deliveryType = order.deliveryType === 'delivery'
    ? 'delivery'
    : order.deliveryType === 'pickup'
      ? 'pickup'
      : 'unknown';
  const packagingType = order.packagingType === 'none' || order.packagingType === 'simple' || order.packagingType === 'special'
    ? order.packagingType
    : 'unknown';
  return {
    customerId: order.customerId,
    paymentMethod: order.paymentMethod,
    isSnappfood: Boolean(order.isSnappfood),
    couponCode: order.couponCode ?? '',
    deliveryType,
    fulfillmentRestorable: deliveryType !== 'unknown' && packagingType !== 'unknown',
    deliveryFee: deliveryType === 'delivery' && Number.isFinite(order.deliveryFee) ? Math.max(0, order.deliveryFee) : 0,
    packagingType,
  };
}
