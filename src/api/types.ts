/**
 * Snake_case shapes returned by `/api/v1` public catalog endpoints.
 */

export interface ApiSuccess<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiMedia {
  id: number;
  disk: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  url: string | null;
  created_at: string | null;
}

export interface ApiMenuCategory {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  version: number;
  archived_at: string | null;
}

export interface ApiMenuItemOptionValue {
  id: number;
  name: string;
  price_delta: number;
  is_default: boolean;
  is_available: boolean;
  sort_order: number;
}

export interface ApiMenuItemOption {
  id: number;
  name: string;
  key: string;
  selection_type: 'single' | 'multiple';
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  sort_order: number;
  version: number;
  values?: ApiMenuItemOptionValue[];
}

export interface ApiMenuItem {
  id: number;
  category_id: number;
  category?: ApiMenuCategory;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  unit?: string | null;
  sales_unit?: string | null;
  is_available: boolean;
  is_featured: boolean;
  tracks_daily_stock: boolean;
  is_sellable_today: boolean;
  available_quantity: number | null;
  sort_order: number;
  version: number;
  archived_at: string | null;
  media?: ApiMedia | null;
  option_groups?: ApiMenuItemOption[];
}

export interface ApiStoreSettings {
  id: number;
  store_name: string;
  phone: string | null;
  address: string | null;
  working_hours: string | null;
  is_open: boolean;
  online_ordering_enabled: boolean;
  tax_enabled: boolean;
  tax_percent: number;
  delivery_fee: number;
  free_delivery_enabled: boolean;
  free_delivery_minimum_subtotal: number;
  service_area_mode: string;
  service_areas: unknown[];
  display_money_unit: 'toman' | 'rial';
  daily_capacity: number | null;
  preorder_enabled: boolean;
  preorder_horizon_days: number;
  preorder_slots: string[];
  preorder_cutoffs: unknown;
  preorder_capacities: unknown;
  status_message: string | null;
  version: number;
  updated_at: string | null;
}

export interface ApiStorefront {
  settings: ApiStoreSettings;
  server_time: string;
  business_date: string;
  display_money_unit: 'toman' | 'rial';
  categories?: ApiMenuCategory[];
  items?: ApiMenuItem[];
  featured_items?: ApiMenuItem[];
}

export interface ApiUser {
  id: number;
  role: 'admin' | 'customer';
  username: string | null;
  name: string;
  phone: string | null;
  phone_verified_at: string | null;
  version: number;
}

export interface ApiCustomer {
  id: number;
  name: string | null;
  phone: string;
  membership_code: string;
  customer_code: string;
  birth_date: string | null;
  gender?: 'male' | 'female' | null;
  created_by_admin: boolean;
  claimed_at: string | null;
  created_at?: string | null;
  total_orders: number;
  total_spent: number;
  version: number;
}

export interface ApiCustomerAddress {
  id: number;
  customer_id: number;
  label: string;
  recipient_name: string;
  recipient_phone: string;
  address_line: string;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
  version: number;
  created_at: string | null;
  updated_at: string | null;
}
