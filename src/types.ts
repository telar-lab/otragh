/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface MenuItem {
  id: string;
  name: string;
  price: number; // in Tomans or Rials (we will use Tomans for simplicity/standard)
  category: 'crispy' | 'roasted' | 'sides' | 'drinks' | 'combos';
  description: string;
  isAvailable: boolean;
  image?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  joinDate: string;
  totalOrders: number;
  totalSpent: number;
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
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface SMSCampaign {
  id: string;
  title: string;
  message: string;
  recipientCount: number;
  targetGroup: 'all' | 'loyal' | 'inactive';
  sentAt: string;
  status: 'sent' | 'pending';
}

export interface StoreSettings {
  name: string;
  phone: string;
  address: string;
  workingHours: string;
  deliveryFee: number;
  taxPercent: number;
}
