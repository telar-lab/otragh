import { parseCustomerReceiptAmount } from '../customerReceiptAmount';
import type { MoneyUnit } from '../utils/currency';

export interface ReceiptAllocationOrder {
  id: string;
  remaining: number;
}

export interface ReceiptAllocation {
  orderId: number;
  amount: number;
}

export interface ReceiptAllocationSummary {
  allocations: ReceiptAllocation[];
  total: number;
  invalidOrderIds: string[];
}

export function buildReceiptAllocations(
  orders: ReceiptAllocationOrder[],
  enteredAmounts: Readonly<Record<string, string>>,
  displayUnit: MoneyUnit = 'toman',
): ReceiptAllocationSummary {
  const allocations: ReceiptAllocation[] = [];
  const invalidOrderIds: string[] = [];
  let total = 0;

  for (const order of orders) {
    const raw = enteredAmounts[order.id];
    if (raw === undefined || raw.trim() === '') continue;
    const parsed = parseCustomerReceiptAmount(raw, displayUnit);
    const orderId = Number(order.id);
    if (!parsed.ok || !Number.isSafeInteger(orderId) || orderId <= 0
      || !Number.isFinite(order.remaining) || order.remaining <= 0
      || parsed.apiAmount > order.remaining) {
      invalidOrderIds.push(order.id);
      continue;
    }
    allocations.push({ orderId, amount: parsed.apiAmount });
    total += parsed.apiAmount;
  }

  return { allocations, total, invalidOrderIds };
}
