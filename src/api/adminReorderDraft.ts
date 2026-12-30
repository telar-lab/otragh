import type { Customer, Order, OrderItemOptionSnapshot } from '../types';

interface AdminReorderContextBase {
  customerId: string;
  paymentMethod: Order['paymentMethod'];
  isSnappfood: boolean;
  couponCode: string;
  deliveryFee: number;
  unsupportedContextFields: Array<'schedule' | 'notes'>;
}

/**
 * Resolve the source-order customer from the authoritative API when connected.
 * The in-memory Admin collection is paginated and may contain a stale object
 * with the same identifier; it must not override the server's current record.
 */
export async function resolveAdminReorderCustomer(
  customerId: string,
  customers: Customer[],
  fetchById?: (id: string) => Promise<Customer>,
): Promise<Customer | null> {
  if (fetchById) return fetchById(customerId);
  return customers.find((customer) => customer.id === customerId) ?? null;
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
  'customerId' | 'paymentMethod' | 'isSnappfood' | 'couponCode' | 'deliveryType' | 'deliveryFee' | 'packagingType' | 'preOrderTargetDate' | 'preOrderTargetSlot' | 'notes'
>): AdminReorderContext {
  const deliveryType = order.deliveryType === 'delivery'
    ? 'delivery'
    : order.deliveryType === 'pickup'
      ? 'pickup'
      : 'unknown';
  const packagingType = order.packagingType === 'none' || order.packagingType === 'simple' || order.packagingType === 'special'
    ? order.packagingType
    : 'unknown';
  const unsupportedContextFields: Array<'schedule' | 'notes'> = [];
  if (order.preOrderTargetDate || order.preOrderTargetSlot) unsupportedContextFields.push('schedule');
  if (order.notes?.trim()) unsupportedContextFields.push('notes');
  const base = {
    customerId: order.customerId,
    paymentMethod: order.paymentMethod,
    isSnappfood: Boolean(order.isSnappfood),
    couponCode: order.couponCode ?? '',
    deliveryFee: deliveryType === 'delivery' && Number.isFinite(order.deliveryFee) ? Math.max(0, order.deliveryFee) : 0,
    unsupportedContextFields,
  };

  if (deliveryType !== 'unknown' && packagingType !== 'unknown') {
    return { ...base, fulfillmentRestorable: true, deliveryType, packagingType };
  }

  return { ...base, fulfillmentRestorable: false, deliveryType, packagingType };
}

export interface CurrentReorderOptionGroup {
  id: number | string;
  name: string;
  key: string;
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  values: Array<{ id: number | string; name: string; is_available: boolean; price_delta: number }>;
}

export interface ReorderOptionSnapshot {
  optionId: number;
  valueId: number;
}

/**
 * Validate the historical selection against the live menu definition.
 * A reorder is blocked instead of silently dropping a removed value or
 * producing a draft that cannot pass the server's current option rules.
 */
export function validateReorderOptionSelection(
  snapshots: ReorderOptionSnapshot[],
  currentGroups: CurrentReorderOptionGroup[],
): string[] {
  const errors: string[] = [];
  const selectedByGroup = new Map<number, Set<number>>();

  for (const snapshot of snapshots) {
    const group = currentGroups.find((candidate) => Number(candidate.id) === snapshot.optionId);
    if (!group) {
      errors.push(`option-group-${snapshot.optionId}-missing`);
      continue;
    }
    const value = group.values.find((candidate) => Number(candidate.id) === snapshot.valueId);
    if (!value || !value.is_available) {
      errors.push(`option-value-${snapshot.valueId}-unavailable`);
      continue;
    }
    const selected = selectedByGroup.get(snapshot.optionId) ?? new Set<number>();
    if (selected.has(snapshot.valueId)) {
      errors.push(`option-value-${snapshot.valueId}-duplicated`);
      continue;
    }
    selected.add(snapshot.valueId);
    selectedByGroup.set(snapshot.optionId, selected);
  }

  for (const group of currentGroups) {
    const count = selectedByGroup.get(Number(group.id))?.size ?? 0;
    const minimum = group.is_required ? Math.max(1, Number(group.min_selections || 0)) : Number(group.min_selections || 0);
    const maximum = Number(group.max_selections);
    if (count < minimum) errors.push(`option-group-${group.id}-below-minimum`);
    if (count > maximum) errors.push(`option-group-${group.id}-above-maximum`);
  }

  return errors;
}

/** Resolve the selected IDs to current server-authored labels and price deltas. */
export function reconcileReorderOptionSelection(
  snapshots: ReorderOptionSnapshot[],
  currentGroups: CurrentReorderOptionGroup[],
): { errors: string[]; options: OrderItemOptionSnapshot[] } {
  const errors = validateReorderOptionSelection(snapshots, currentGroups);
  if (errors.length > 0) return { errors, options: [] };

  return {
    errors: [],
    options: snapshots.map((snapshot) => {
      const group = currentGroups.find((candidate) => Number(candidate.id) === snapshot.optionId)!;
      const value = group.values.find((candidate) => Number(candidate.id) === snapshot.valueId)!;
      return {
        optionId: snapshot.optionId,
        valueId: snapshot.valueId,
        optionKey: group.key,
        optionName: group.name,
        valueName: value.name,
        priceDelta: Number(value.price_delta),
      };
    }),
  };
}
