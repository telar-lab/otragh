import type { Category, MenuItem, StoreSettings } from '../types';
import type { ApiMenuCategory, ApiMenuItem, ApiStoreSettings } from './types';

export function mapApiCategory(category: ApiMenuCategory): Category {
  return {
    id: String(category.id),
    slug: category.slug,
    name: category.name,
    version: category.version,
    sortOrder: category.sort_order,
    backgroundColor:
      (category as unknown as { backgroundColor?: string; background_color?: string }).backgroundColor ||
      (category as unknown as { background_color?: string }).background_color,
  };
}

export function mapApiMenuItem(item: ApiMenuItem): MenuItem {
  const imageUrl = item.media?.url ?? undefined;

  return {
    id: String(item.id),
    name: item.name,
    price: item.price,
    unit: (item.unit === 'kg' || item.sales_unit === 'kg' ? 'kg' : 'portion') as 'portion' | 'kg',
    category: String(item.category_id),
    description: item.description ?? '',
    isAvailable: item.is_available && item.is_sellable_today,
    imageUrl,
    image: imageUrl,
    dailyStock: item.tracks_daily_stock ? (item.available_quantity ?? 0) : undefined,
    version: item.version,
    tracksDailyStock: item.tracks_daily_stock,
    mediaId: item.media?.id,
  };
}

export function mapApiStoreSettings(settings: ApiStoreSettings): StoreSettings {
  return {
    name: settings.store_name,
    phone: settings.phone ?? '',
    address: settings.address ?? '',
    workingHours: settings.working_hours ?? '',
    deliveryFee: settings.delivery_fee,
    packagingPrices: settings.packaging_prices ?? { none: 0, simple: 50000, special: 150000 },
    taxPercent: 0,
    isStoreOpen: settings.is_open && settings.online_ordering_enabled,
    dailyCapacity: settings.daily_capacity ?? undefined,
    freeDeliveryEnabled: settings.free_delivery_enabled,
    freeDeliveryMinimumSubtotal: settings.free_delivery_minimum_subtotal,
    displayMoneyUnit: settings.display_money_unit,
    preorderEnabled: settings.preorder_enabled,
    preorderHorizonDays: settings.preorder_horizon_days,
    customerChurnDays: settings.customer_churn_days ?? 90,
    customerChurnMinOrders: settings.customer_churn_min_orders ?? 3,
    preorderSlots: (settings.preorder_slots ?? []).map((s: any) =>
      typeof s === 'string' ? s : s.label || `${s.start_time ?? ''} - ${s.end_time ?? ''}`.trim()
    ),
    statusMessage: settings.status_message ?? undefined,
    version: settings.version,
  };
}
