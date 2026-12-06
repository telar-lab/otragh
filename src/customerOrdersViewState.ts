export type CustomerOrdersViewState = 'loading' | 'error' | 'empty' | 'orders';

export function resolveCustomerOrdersViewState(input: {
  loading: boolean;
  error: string | null;
  orderCount: number;
}): CustomerOrdersViewState {
  // Keep already-loaded orders visible during background refreshes.
  if (input.orderCount > 0) return 'orders';
  if (input.loading) return 'loading';
  if (input.error) return 'error';
  return 'empty';
}
