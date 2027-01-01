import type { Customer, Order } from '../types';

type CustomerFinancialSource = Pick<Customer, 'totalSpent' | 'financialSummary'>;

// The ledger-backed financial summary is the single source of truth for paid
// revenue. Fall back to the legacy counter only when the summary is absent.
export function getCustomerPaidAmount(customer: CustomerFinancialSource): number {
  return customer.financialSummary?.paidAmount ?? customer.totalSpent;
}

export function getCustomerOrderValue(customer: CustomerFinancialSource): number {
  return customer.financialSummary?.orderValue ?? 0;
}

export function getCustomerOutstandingAmount(customer: CustomerFinancialSource): number {
  return customer.financialSummary?.outstandingAmount ?? 0;
}

export type LocalOrderFinancialDelta = Pick<Order, 'totalAmount' | 'paidAmount' | 'paymentStatus'>;

// Apply a locally created or edited order without counting the invoice value as
// collected money. Only an explicit paid amount (or paid status) increases the
// paid counter; the rest goes to the outstanding balance.
export function applyLocalOrderToCustomerFinancials(
  customer: CustomerFinancialSource,
  order: LocalOrderFinancialDelta,
): Pick<Customer, 'totalSpent' | 'financialSummary'> {
  const paidDelta = order.paidAmount ?? (order.paymentStatus === 'paid' ? order.totalAmount : 0);
  const summary = customer.financialSummary;
  if (!summary) {
    return { totalSpent: customer.totalSpent + paidDelta };
  }
  const paidAmount = summary.paidAmount + paidDelta;
  return {
    totalSpent: paidAmount,
    financialSummary: {
      ...summary,
      orderCount: summary.orderCount + 1,
      orderValue: summary.orderValue + order.totalAmount,
      paidAmount,
      outstandingAmount: Math.max(0, summary.outstandingAmount + order.totalAmount - paidDelta),
    },
  };
}
