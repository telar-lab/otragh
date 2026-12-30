import type { Order } from '../types';

interface AdminReorderContextBase {
  customerId: string;
  paymentMethod: Order['paymentMethod'];
  isSnappfood: boolean;
  couponCode: string;
  deliveryFee: number;
}

/** Context that can be safely restored to the current POS form. */
export type AdminReorderContext =
  | (AdminReorderContextBase & {
      fulfillmentRestorable: true;
      deliveryType: 'pickup' | 'delivery';
      packagingType: 'none' | 'simple' | 'special';
    })
  | (AdminReorderContextBase & {
      fulfillmentRestorable: false;
      deliveryType: 'pickup' | 'delivery' | 'unknown';
      packagingType: 'none' | 'simple' | 'special' | 'unknown';
    });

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
  const base = {
    customerId: order.customerId,
    paymentMethod: order.paymentMethod,
    isSnappfood: Boolean(order.isSnappfood),
    couponCode: order.couponCode ?? '',
    deliveryFee: deliveryType === 'delivery' && Number.isFinite(order.deliveryFee) ? Math.max(0, order.deliveryFee) : 0,
  };

  if (deliveryType !== 'unknown' && packagingType !== 'unknown') {
    return { ...base, fulfillmentRestorable: true, deliveryType, packagingType };
  }

  return { ...base, fulfillmentRestorable: false, deliveryType, packagingType };
}
