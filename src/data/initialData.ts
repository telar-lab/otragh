/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MenuItem, Customer, Order, StoreSettings } from '../types';

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'm1',
    name: 'پاچینی ویژه زغالی (۶ عدد)',
    price: 185000,
    category: 'roasted',
    description: 'کتف و بال مرغ طعم‌دار شده با سس مخصوص، برشته شده روی زغال داغ به همراه دورچین خیارشور، گوجه و پیاز و جعفری',
    isAvailable: true,
  },
  {
    id: 'm2',
    name: 'مرغ کنجدی بریان کامل',
    price: 340000,
    category: 'roasted',
    description: 'یک عدد مرغ کامل مغزپخت و برشته شده با روکش کنجد طلایی و طعم لیمویی کاراملی',
    isAvailable: true,
  },
  {
    id: 'm3',
    name: 'فیله سوخاری اسپایسی (۴ تکه)',
    price: 210000,
    category: 'crispy',
    description: 'فیله مرغ ترد و کرانچی تند، تهیه شده با مرغ تازه و ادویه‌جات ویژه، به همراه سیب‌زمینی و سس سیر',
    isAvailable: true,
  },
  {
    id: 'm4',
    name: 'رون مرغ سوخاری نرمال (۳ تکه)',
    price: 235000,
    category: 'crispy',
    description: 'ران مرغ سوخاری طلایی ترد و آبدار به همراه سالاد کلم و نان مکدونالدی',
    isAvailable: true,
  },
  {
    id: 'm5',
    name: 'پکیج اقتصادی پاچینی دو نفره',
    price: 320000,
    category: 'combos',
    description: '۱۰ عدد کتف و بال پاچینی زغالی + سیب زمینی سرخ کرده خانواده + ۲ عدد نوشابه قوطی',
    isAvailable: true,
  },
  {
    id: 'm6',
    name: 'سیب‌زمینی سرخ‌کرده ویژه با ادویه پاچینی',
    price: 85000,
    category: 'sides',
    description: 'سیب‌زمینی خلالی ضخیم و ترد، طعم‌دار شده با ترکیب ادویه‌جات مخصوص پاچینی',
    isAvailable: true,
  },
  {
    id: 'm7',
    name: 'قارچ سوخاری کرانچی',
    price: 95000,
    category: 'sides',
    description: 'قارچ‌های تازه دکمه‌ای سوخاری شده با روکش پانکو و سس تارتار',
    isAvailable: true,
  },
  {
    id: 'm8',
    name: 'سالاد کلم مخصوص (کالاسلو)',
    price: 45000,
    category: 'sides',
    description: 'ترکیب کلم سفید و بنفش تازه، هویج رنده شده و سس مایونز شیرین مخصوص',
    isAvailable: true,
  },
  {
    id: 'm9',
    name: 'نوشابه قوطی (کوکا کولا / فانتا)',
    price: 25000,
    category: 'drinks',
    description: '۳۳۰ میلی‌لیتر، خنک و تگری',
    isAvailable: true,
  },
  {
    id: 'm10',
    name: 'دوغ محلی سنتی غلیظ',
    price: 30000,
    category: 'drinks',
    description: 'دوغ نعنایی خنک و محلی با کیفیت عالی',
    isAvailable: true,
  }
];

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    name: 'امیرحسین رضایی',
    phone: '09121234567',
    address: 'تهران، خیابان ولیعصر، نرسیده به میدان ونک، کوچه چهارم، پلاک ۱۲، واحد ۳',
    joinDate: '1405/02/10',
    totalOrders: 14,
    totalSpent: 3850000,
  },
  {
    id: 'c2',
    name: 'زهرا موسوی',
    phone: '09198765432',
    address: 'تهران، سعادت آباد، بلوار پاکنژاد، خیابان هفدهم، پلاک ۴۵، طبقه دوم',
    joinDate: '1405/03/15',
    totalOrders: 8,
    totalSpent: 2150000,
  },
  {
    id: 'c3',
    name: 'علیرضا کریمی',
    phone: '09353334455',
    address: 'تهران، پاسداران، گلستان پنجم، برج صدف، واحد ۸',
    joinDate: '1405/01/05',
    totalOrders: 23,
    totalSpent: 6200000,
  },
  {
    id: 'c4',
    name: 'مریم حسینی',
    phone: '09129876543',
    address: 'تهران، تهرانپارس، خیابان رشید، نبش ۱۵۴ غربی، پلاک ۹، واحد ۱',
    joinDate: '1405/04/01',
    totalOrders: 3,
    totalSpent: 740000,
  },
  {
    id: 'c5',
    name: 'محمد احمدی',
    phone: '09301112233',
    address: 'تهران، صادقیه، بلوار کاشانی، خیابان بهنام، کوچه دوم، پلاک ۵',
    joinDate: '1405/04/18',
    totalOrders: 1,
    totalSpent: 310000,
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'o1',
    orderNumber: 'PA-1042',
    customerId: 'c1',
    customerName: 'امیرحسین رضایی',
    customerPhone: '09121234567',
    customerAddress: 'تهران، خیابان ولیعصر، نرسیده به میدان ونک، کوچه چهارم، پلاک ۱۲، واحد ۳',
    items: [
      { menuItemId: 'm1', name: 'پاچینی ویژه زغالی (۶ عدد)', price: 185000, quantity: 2 },
      { menuItemId: 'm6', name: 'سیب‌زمینی سرخ‌کرده ویژه با ادویه پاچینی', price: 85000, quantity: 1 },
      { menuItemId: 'm9', name: 'نوشابه قوطی (کوکا کولا / فانتا)', price: 25000, quantity: 2 }
    ],
    subtotal: 505000,
    discount: 25000,
    tax: 43200, // 9% after discount (approx)
    deliveryFee: 30000,
    totalAmount: 553200,
    paymentMethod: 'pos',
    status: 'completed',
    createdAt: '1405/04/23 20:15',
  },
  {
    id: 'o2',
    orderNumber: 'PA-1043',
    customerId: 'c3',
    customerName: 'علیرضا کریمی',
    customerPhone: '09353334455',
    customerAddress: 'تهران، پاسداران، گلستان پنجم، برج صدف، واحد ۸',
    items: [
      { menuItemId: 'm2', name: 'مرغ کنجدی بریان کامل', price: 340000, quantity: 1 },
      { menuItemId: 'm7', name: 'قارچ سوخاری کرانچی', price: 95000, quantity: 1 },
      { menuItemId: 'm8', name: 'سالاد کلم مخصوص (کالاسلو)', price: 45000, quantity: 2 },
      { menuItemId: 'm10', name: 'دوغ محلی سنتی غلیظ', price: 30000, quantity: 2 }
    ],
    subtotal: 540000,
    discount: 50000,
    tax: 44100,
    deliveryFee: 30000,
    totalAmount: 564100,
    paymentMethod: 'cash',
    status: 'completed',
    createdAt: '1405/04/23 21:05',
  },
  {
    id: 'o3',
    orderNumber: 'PA-1044',
    customerId: 'c4',
    customerName: 'مریم حسینی',
    customerPhone: '09129876543',
    customerAddress: 'تهران، تهرانپارس، خیابان رشید، نبش ۱۵۴ غربی، پلاک ۹، واحد ۱',
    items: [
      { menuItemId: 'm3', name: 'فیله سوخاری اسپایسی (۴ تکه)', price: 210000, quantity: 1 },
      { menuItemId: 'm6', name: 'سیب‌زمینی سرخ‌کرده ویژه با ادویه پاچینی', price: 85000, quantity: 1 },
      { menuItemId: 'm9', name: 'نوشابه قوطی (کوکا کولا / فانتا)', price: 25000, quantity: 1 }
    ],
    subtotal: 320000,
    discount: 0,
    tax: 28800,
    deliveryFee: 30000,
    totalAmount: 378800,
    paymentMethod: 'online',
    status: 'pending',
    createdAt: '1405/04/24 13:20',
  }
];

export const INITIAL_SETTINGS: StoreSettings = {
  name: 'پاچینی اتراق ساری (برشته و سوخاری)',
  phone: '0911-740-0281',
  address: 'ساری - خیابان مهدیه - قبل از چهار راه',
  workingHours: 'همه‌روزه از ساعت 16 الی 24',
  deliveryFee: 35000,
  taxPercent: 9,
};
