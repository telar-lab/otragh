import type { Order } from '../types';

export interface AdminReorderContext {
  customerId: string;
  paymentMethod: Order['paymentMethod'];
  isSnappfood: boolean;
  couponCode: string;
  deliveryType: 'pickup' | 'delivery';
  deliveryFee: number;
  packagingType: 'none' | 'simple' | 'special';
}

/** Copy safe customer/order-entry context only; never carry historical payment state. */
export function buildAdminReorderContext(order: Pick<Order,
  'customerId' | 'paymentMethod' | 'isSnappfood' | 'couponCode' | 'deliveryType' | 'deliveryFee' | 'packagingType'
>): AdminReorderContext {
  const deliveryType = order.deliveryType === 'delivery' ? 'delivery' : 'pickup';
  return {
    customerId: order.customerId,
    paymentMethod: order.paymentMethod,
    isSnappfood: Boolean(order.isSnappfood),
    couponCode: order.couponCode ?? '',
    deliveryType,
    deliveryFee: deliveryType === 'delivery' && Number.isFinite(order.deliveryFee) ? Math.max(0, order.deliveryFee) : 0,
    packagingType: order.packagingType ?? 'none',
  };
}
