/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Category {
  id: string;
  name: string;
  slug?: string;
  version?: number;
  backgroundColor?: string; // Hex color for visual identification (e.g., '#FF6B6B')
}

export interface User {
  id: string;
  username: string;
  name: string;
  phone: string;
  address: string;
  addresses?: string[];
  loyaltyPoints?: number; // Loyalty club points (e.g. 1 point per 10,000 Tomans)
  password?: string;
  role: 'admin' | 'customer';
  membershipCode?: string; // Subscription/Membership code
  customerCode?: string; // Sequential subscriber code (e.g., 1001)
  createdByAdmin?: boolean;
  gender?: 'male' | 'female' | string; // 'male' (آقا) or 'female' (خانم)
  birthDate?: string; // Solar birthday date (e.g., ۱۳۶۵/۰۶/۱۵ or 1365/06/15)
}

export interface MenuItem {
  id: string;
  name: string;
  price: number; // in Tomans or Rials (we will use Tomans for simplicity/standard)
  category: 'crispy' | 'roasted' | 'sides' | 'drinks' | 'combos' | string;
  description: string;
  isAvailable: boolean;
  image?: string;
  imageUrl?: string;
  dailyStock?: number; // portion count available today, undefined or negative for unlimited
  version?: number;
  tracksDailyStock?: boolean;
  mediaId?: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  addresses?: string[];
  loyaltyPoints?: number; // Loyalty club points
  joinDate: string;
  totalOrders: number;
  totalSpent: number;
  membershipCode?: string; // Subscription/Membership code
  customerCode?: string; // Sequential subscriber code (e.g., 1001)
  gender?: 'male' | 'female' | string; // 'male' (آقا) or 'female' (خانم)
  birthDate?: string; // Solar birthday date (e.g., ۱۳۶۵/۰۶/۱۵)
  version?: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  tax: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'pos' | 'online';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'voided';
  createdAt: string;
  notes?: string; // Optional driver/chef instructions
  rating?: number; // Customer star rating 1-5
  feedback?: string; // Customer optional feedback message
  isPreOrder?: boolean;
  preOrderTargetDate?: string; // e.g. "1405/04/16"
  preOrderTargetSlot?: string; // e.g. "19:00 الی 20:30"
  version?: number;
}

export interface SMSCampaign {
  id: string;
  title: string;
  message: string;
  recipientCount: number;
  estimatedCost?: number;
  sentCount?: number;
  failedCount?: number;
  targetGroup: 'all' | 'loyal' | 'inactive' | 'churn' | 'birthday_today';
  sentAt: string;
  status: 'preview' | 'pending' | 'sent' | 'failed' | 'cancelled';
  dryRun?: boolean;
}

export interface SmsDelivery {
  id: string;
  campaignId: string;
  phone: string;
  status: string;
  failureReason: string | null;
  providerMessageId: string | null;
  sentAt: string | null;
}

export interface StoreSettings {
  name: string;
  phone: string;
  address: string;
  workingHours: string;
  deliveryFee: number;
  taxPercent: number;
  isStoreOpen?: boolean; // Store opening/closing controller
  dailyCapacity?: number; // Daily order capacity limit (0 means capacity full)
  /** Server-owned free-delivery toggle; defaults true when absent (demo UI). */
  freeDeliveryEnabled?: boolean;
  /** Integer Tomans threshold for free delivery; defaults 450000 when absent. */
  freeDeliveryMinimumSubtotal?: number;
  displayMoneyUnit?: 'toman' | 'rial';
  preorderEnabled?: boolean;
  preorderHorizonDays?: number;
  preorderSlots?: string[];
  statusMessage?: string;
  version?: number;
}
