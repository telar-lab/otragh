/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MenuItem, Customer, Order, StoreSettings, Category } from '../types';

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'roasted', name: 'برشته و زغالی (بریونی)', backgroundColor: '#ea580c' },
  { id: 'crispy', name: 'سوخاری و کرانچی', backgroundColor: '#dc2626' },
  { id: 'combos', name: 'پکیج‌های اقتصادی', backgroundColor: '#7c3aed' },
  { id: 'sides', name: 'پیش‌غذا و دورچین', backgroundColor: '#059669' },
  { id: 'drinks', name: 'نوشیدنی‌ها', backgroundColor: '#0284c7' },
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'm1',
    name: 'بریونی ویژه زغالی (۶ عدد)',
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
    name: 'پکیج اقتصادی بریونی دو نفره',
    price: 320000,
    category: 'combos',
    description: '۱۰ عدد کتف و بال بریونی زغالی + سیب زمینی سرخ کرده خانواده + ۲ عدد نوشابه قوطی',
    isAvailable: true,
  },
  {
    id: 'm6',
    name: 'سیب‌زمینی سرخ‌کرده ویژه با ادویه بریونی',
    price: 85000,
    category: 'sides',
    description: 'سیب‌زمینی خلالی ضخیم و ترد، طعم‌دار شده با ترکیب ادویه‌جات مخصوص بریونی',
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

export const getPersianDate = (date: Date = new Date()): string => {
  try {
    const formatter = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      calendar: 'persian',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(date);
  } catch (e) {
    const year = 1405;
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  }
};

export const getPersianDateTime = (date: Date = new Date()): string => {
  try {
    const dateFormatter = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      calendar: 'persian',
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const timeFormatter = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    return `${dateFormatter.format(date)} ${timeFormatter.format(date)}`;
  } catch (e) {
    const year = 1405;
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}/${month}/${day} ${hours}:${minutes}`;
  }
};

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    name: 'مشتری دمو ۱',
    phone: '09000000001',
    address: 'خیابان نمونه، پلاک ۱',
    joinDate: getPersianDate(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)),
    totalOrders: 14,
    totalSpent: 3850000,
    membershipCode: '1001',
    customerCode: '1001',
    gender: 'male',
    birthDate: '1365/05/12'
  },
  {
    id: 'c2',
    name: 'مشتری دمو ۲',
    phone: '09000000002',
    address: 'بلوار آزادی، کوچه ۲',
    joinDate: getPersianDate(new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)),
    totalOrders: 8,
    totalSpent: 2150000,
    membershipCode: '1002',
    customerCode: '1002',
    gender: 'male',
    birthDate: '1368/08/20'
  },
  {
    id: 'c3',
    name: 'مشتری دمو ۳',
    phone: '09000000003',
    address: 'میدان ساعت، خیابان ۳',
    joinDate: getPersianDate(new Date(Date.now() - 120 * 24 * 60 * 60 * 1000)),
    totalOrders: 23,
    totalSpent: 6200000,
    membershipCode: '1003',
    customerCode: '1003',
    gender: 'male',
    birthDate: '1362/03/15'
  },
  {
    id: 'c4',
    name: 'مشتری دمو ۴',
    phone: '09000000004',
    address: 'خیابان بهار، پلاک ۴',
    joinDate: getPersianDate(new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)),
    totalOrders: 3,
    totalSpent: 740000,
    membershipCode: '1004',
    customerCode: '1004',
    gender: 'male',
    birthDate: '1372/11/04'
  },
  {
    id: 'c5',
    name: 'مشتری دمو ۵',
    phone: '09000000005',
    address: 'خیابان نیما، پلاک ۵',
    joinDate: getPersianDate(new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)),
    totalOrders: 1,
    totalSpent: 310000,
    membershipCode: '1005',
    customerCode: '1005',
    gender: 'male',
    birthDate: '1370/06/15'
  },
  {
    id: 'c6',
    name: 'مشتری دمو ۶',
    phone: '09000000006',
    address: 'خیابان فرهنگ، کوچه ۶',
    joinDate: getPersianDate(new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)),
    totalOrders: 4,
    totalSpent: 1250000,
    membershipCode: '1006',
    customerCode: '1006',
    gender: 'female',
    birthDate: '1375/02/10'
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'o1',
    orderNumber: 'PA-1042',
    customerId: 'c2',
    customerName: 'مشتری دمو ۲',
    customerPhone: '09000000002',
    customerAddress: 'بلوار آزادی، کوچه ۲',
    items: [
      { menuItemId: 'm1', name: 'بریونی ویژه زغالی (۶ عدد)', price: 185000, quantity: 2 },
      { menuItemId: 'm6', name: 'سیب‌زمینی سرخ‌کرده ویژه با ادویه بریونی', price: 85000, quantity: 1 },
      { menuItemId: 'm9', name: 'نوشابه قوطی (کوکا کولا / فانتا)', price: 25000, quantity: 2 }
    ],
    subtotal: 505000,
    discount: 25000,
    tax: 0,
    deliveryFee: 30000,
    totalAmount: 510000,
    paymentMethod: 'pos',
    status: 'completed',
    createdAt: getPersianDateTime(new Date(Date.now() - 3 * 60 * 60 * 1000)),
  },
  {
    id: 'o2',
    orderNumber: 'PA-1043',
    customerId: 'c3',
    customerName: 'مشتری دمو ۳',
    customerPhone: '09000000003',
    customerAddress: 'میدان ساعت، خیابان ۳',
    items: [
      { menuItemId: 'm2', name: 'مرغ کنجدی بریان کامل', price: 340000, quantity: 1 },
      { menuItemId: 'm7', name: 'قارچ سوخاری کرانچی', price: 95000, quantity: 1 },
      { menuItemId: 'm8', name: 'سالاد کلم مخصوص (کالاسلو)', price: 45000, quantity: 2 },
      { menuItemId: 'm10', name: 'دوغ محلی سنتی غلیظ', price: 30000, quantity: 2 }
    ],
    subtotal: 540000,
    discount: 50000,
    tax: 0,
    deliveryFee: 30000,
    totalAmount: 520000,
    paymentMethod: 'cash',
    status: 'completed',
    createdAt: getPersianDateTime(new Date(Date.now() - 1.5 * 60 * 60 * 1000)),
  },
  {
    id: 'o3',
    orderNumber: 'PA-1044',
    customerId: 'c1',
    customerName: 'مشتری دمو ۱',
    customerPhone: '09000000001',
    customerAddress: 'خیابان نمونه، پلاک ۱',
    items: [
      { menuItemId: 'm3', name: 'فیله سوخاری اسپایسی (۴ تکه)', price: 210000, quantity: 1 },
      { menuItemId: 'm6', name: 'سیب‌زمینی سرخ‌کرده ویژه با ادویه بریونی', price: 85000, quantity: 1 },
      { menuItemId: 'm9', name: 'نوشابه قوطی (کوکا کولا / فانتا)', price: 25000, quantity: 1 }
    ],
    subtotal: 320000,
    discount: 0,
    tax: 0,
    deliveryFee: 30000,
    totalAmount: 350000,
    paymentMethod: 'online',
    status: 'pending',
    createdAt: getPersianDateTime(new Date(Date.now() - 20 * 60 * 1000)),
  }
];

export const INITIAL_SETTINGS: StoreSettings = {
  name: 'مرغ بریان اتراق ساری',
  phone: '09117400281',
  address: 'ساری - خیابان مهدیه - قبل از چهار راه',
  workingHours: 'همه‌روزه از ساعت 16 الی 24',
  deliveryFee: 35000,
  taxPercent: 0,
  isStoreOpen: true,
  dailyCapacity: 50,
  displayMoneyUnit: 'rial',
};
