/**
 * API Type Definitions for Otragh Storefront & Admin API
 */

export interface ApiSuccess<T = unknown> {
  success?: boolean;
  data: T;
  meta?: Record<string, unknown>;
  message?: string;
}

export interface ApiUser {
  id: number | string;
  name: string;
  phone?: string | null;
  username?: string | null;
  role?: 'admin' | 'customer' | string;
  customer?: ApiCustomer | null;
}

export interface ApiCustomerAddress {
  id: number | string;
  customer_id?: number | string;
  title?: string | null;
  address_line: string;
  postal_code?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  is_default: boolean;
  notes?: string | null;
  created_at?: string;
}

export interface ApiCustomerFinancialSummary {
  currency: string;
  order_count: number;
  order_value: number;
  paid_amount: number;
  outstanding_amount: number;
  legacy_pos_unreconciled_amount?: number;
  legacy_online_unreconciled_amount?: number;
  legacy_unreconciled_amount?: number;
  aging?: {
    age_0_30: number;
    age_31_60: number;
    age_61_90: number;
    over_90: number;
  };
}

export interface ApiCustomer {
  id: number | string;
  user_id?: number | string | null;
  name?: string | null;
  phone: string;
  membership_code?: string | null;
  customer_code?: string | null;
  customer_code_is_manual?: boolean;
  gender?: 'male' | 'female' | string | null;
  birth_date?: string | null;
  total_orders: number;
  total_spent: number;
  financial_summary?: ApiCustomerFinancialSummary;
  created_at?: string;
  claimed_at?: string;
  version?: number;
  addresses?: ApiCustomerAddress[];
}

export interface ApiMedia {
  id: number;
  url: string;
  alt_text?: string | null;
  file_name?: string;
  mime_type?: string;
  size_bytes?: number;
}

export interface ApiMenuCategory {
  id: number | string;
  name: string;
  slug?: string;
  sort_order?: number;
  is_active?: boolean;
  version?: number;
  backgroundColor?: string;
  background_color?: string;
}

export interface ApiMenuItemOptionValue {
  id: number | string;
  name: string;
  price_delta: number;
  is_available: boolean;
}

export interface ApiMenuItemOptionGroup {
  id: number | string;
  name: string;
  key: string;
  selection_type: 'single' | 'multiple' | string;
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  values: ApiMenuItemOptionValue[];
}

export interface ApiMenuItem {
  id: number | string;
  category_id: number | string;
  name: string;
  slug?: string;
  description?: string | null;
  price: number;
  unit?: 'portion' | 'kg' | string;
  sales_unit?: 'portion' | 'kg' | string;
  is_available: boolean;
  is_sellable_today: boolean;
  tracks_daily_stock: boolean;
  available_quantity?: number;
  version?: number;
  media?: ApiMedia | null;
  option_groups?: ApiMenuItemOptionGroup[];
}

export interface ApiStoreSettings {
  store_name: string;
  phone?: string | null;
  address?: string | null;
  working_hours?: string | null;
  delivery_fee: number;
  packaging_prices?: { none: number; simple: number; special: number };
  is_open: boolean;
  online_ordering_enabled: boolean;
  daily_capacity?: number | null;
  free_delivery_enabled: boolean;
  free_delivery_minimum_subtotal: number;
  display_money_unit: 'toman' | 'rial';
  preorder_enabled: boolean;
  preorder_horizon_days: number;
  customer_churn_days: number;
  customer_churn_min_orders: number;
  preorder_slots?: Array<{ id: string; label: string; start_time: string; end_time: string }>;
  status_message?: string | null;
  version?: number;
}

export interface ApiStorefront {
  categories: ApiMenuCategory[];
  items: ApiMenuItem[];
  settings: ApiStoreSettings;
  server_time: string;
  business_date: string;
}
