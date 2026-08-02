import { apiGet } from './client';
import { mapApiCategory, mapApiMenuItem, mapApiStoreSettings } from './mappers';
import type { ApiStorefront } from './types';
import type { Category, MenuItem, StoreSettings } from '../types';

export interface StorefrontSnapshot {
  categories: Category[];
  menuItems: MenuItem[];
  settings: StoreSettings;
  serverTime: string;
  businessDate: string;
}

export async function fetchStorefrontSnapshot(): Promise<StorefrontSnapshot> {
  const data = await apiGet<ApiStorefront>('/api/v1/storefront?include=categories');

  return {
    categories: (data.categories ?? []).map(mapApiCategory),
    menuItems: (data.items ?? []).map(mapApiMenuItem),
    settings: mapApiStoreSettings(data.settings),
    serverTime: data.server_time,
    businessDate: data.business_date,
  };
}
