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
): ReceiptAllocationSummary {
  const allocations: ReceiptAllocation[] = [];
  const invalidOrderIds: string[] = [];
  let total = 0;

  for (const order of orders) {
    const raw = enteredAmounts[order.id];
    if (raw === undefined || raw.trim() === '') continue;
    const amount = Number(raw.replace(/[^\d]/g, ''));
    const orderId = Number(order.id);
    if (!Number.isSafeInteger(orderId) || orderId <= 0
      || !Number.isFinite(order.remaining) || order.remaining <= 0
      || !Number.isSafeInteger(amount) || amount <= 0 || amount > order.remaining) {
      invalidOrderIds.push(order.id);
      continue;
    }
    allocations.push({ orderId, amount });
    total += amount;
  }

  return { allocations, total, invalidOrderIds };
}
