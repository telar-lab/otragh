import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  normalizePersianString,
  normalizePhoneForSearch,
  customerMatchesSearchQuery,
  filterCustomersForCrm,
  mergeCustomerSearchResults,
  orderBelongsToCustomer,
  mergeCustomerOrdersAndHydrateCache,
} from './utils';
import type { Customer, Order, OrderItem } from './types';

describe('Search Normalization & Customer Matching', () => {
  const sampleCustomers: Partial<Customer>[] = [
    {
      id: 'c1',
      name: 'محمد مهدوی',
      phone: '09121111111',
      customerCode: '1001',
      membershipCode: '1001',
    },
    {
      id: 'c2',
      name: 'سارا مهدوی‌پور',
      phone: '09122222222',
      customerCode: '1002',
      membershipCode: '1002',
    },
    {
      id: 'c3',
      name: 'علی مهدوی',
      phone: '09353333333',
      customerCode: '1003',
      membershipCode: '1003',
    },
    {
      id: 'c4',
      name: 'مهدی مهدوی زاده',
      phone: '09904444444',
      customerCode: '1004',
      membershipCode: '1004',
    },
    {
      id: 'c5',
      name: 'رضا حسینی',
      phone: '09125555555',
      customerCode: '1005',
      membershipCode: '1005',
    },
  ];

  it('Scenario 1: Matches all 4 "مهد" and "مهدوی" customers without omissions', () => {
    const mahdMatches = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, 'مهد'),
    );
    assert.equal(mahdMatches.length, 4);

    const mahdaviMatches = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, 'مهدوی'),
    );
    assert.equal(mahdaviMatches.length, 4);
  });

  it('Scenario 2: Matches customer code 1001 with both English and Persian digits', () => {
    const enMatches = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '1001'),
    );
    assert.equal(enMatches.length, 1);
    assert.equal(enMatches[0].name, 'محمد مهدوی');

    const faMatches = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '۱۰۰۱'),
    );
    assert.equal(faMatches.length, 1);
    assert.equal(faMatches[0].name, 'محمد مهدوی');

    const spacedMatches = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '  1001  '),
    );
    assert.equal(spacedMatches.length, 1);
  });

  it('Matches phone numbers with English digits, Persian digits, and prefixes', () => {
    const enPhone = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '0912'),
    );
    assert.equal(enPhone.length, 3);

    const faPhone = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '۰۹۱۲'),
    );
    assert.equal(faPhone.length, 3);

    const prefixPhone = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '+98912'),
    );
    assert.equal(prefixPhone.length, 3);

    const partialPhone = sampleCustomers.filter((c) =>
      customerMatchesSearchQuery(c as Customer, '912'),
    );
    assert.equal(partialPhone.length, 3);
  });

  it('Matches 4-digit suffix 9812, 912/0912, and 98/+98/0912 formats accurately for 09121239812', () => {
    assert.equal(normalizePhoneForSearch('9812'), '09812');
    assert.equal(normalizePhoneForSearch('989121239812'), '09121239812');
    assert.equal(normalizePhoneForSearch('+989121239812'), '09121239812');
    assert.equal(normalizePhoneForSearch('09121239812'), '09121239812');
    assert.equal(normalizePhoneForSearch('00989121239812'), '09121239812');

    const targetCustomer: Partial<Customer> = {
      id: 'c_9812',
      name: 'حسین رضایی',
      phone: '09121239812',
    };
    const otherCustomer: Partial<Customer> = {
      id: 'c_other',
      name: 'محمد مهدوی',
      phone: '09121111111',
    };

    // الف) کوئری 9812 باید مشتری با شمارهی 09121239812 را پیدا کند
    assert.equal(customerMatchesSearchQuery(targetCustomer as Customer, '9812'), true);

    // ب) کوئری 9812 نباید مشتری با شمارهی 09121111111 را پیدا کند
    assert.equal(customerMatchesSearchQuery(otherCustomer as Customer, '9812'), false);

    // ج) کوئری 912 و 0912 هر دو مشتری با شمارهی 09121239812 را پیدا کنند
    assert.equal(customerMatchesSearchQuery(targetCustomer as Customer, '912'), true);
    assert.equal(customerMatchesSearchQuery(targetCustomer as Customer, '0912'), true);

    // د) کوئری 989121239812 و +989121239812 و 09121239812 هر سه همان مشتری را پیدا کنند
    const pool = [otherCustomer, targetCustomer];
    for (const q of ['989121239812', '+989121239812', '09121239812']) {
      const m = pool.filter((c) => customerMatchesSearchQuery(c as Customer, q));
      assert.equal(m.length, 1);
      assert.equal(m[0].id, 'c_9812');
    }
  });

  it('Handles Arabic Yeh, Kaf, Teh Marbuta, Alef variants, and ZWNJ', () => {
    assert.equal(normalizePersianString('مهدوي'), 'مهدوی');
    assert.equal(normalizePersianString('كريم'), 'کریم');
    assert.equal(normalizePersianString('فاطمة'), 'فاطمه');
    assert.equal(normalizePersianString('أحمد'), 'احمد');
    assert.equal(normalizePersianString('مهدی‌زاده'), 'مهدیزاده');
    assert.equal(normalizePersianString('علی   مهدوی'), 'علی مهدوی');

    // Customer with ZWNJ in name matches query with regular space or no space
    const zwnjCustomer: Partial<Customer> = {
      name: 'سارا مهدوی‌پور',
      phone: '09120000000',
    };
    assert.equal(customerMatchesSearchQuery(zwnjCustomer as Customer, 'مهدوی پور'), true);
    assert.equal(customerMatchesSearchQuery(zwnjCustomer as Customer, 'مهدویپور'), true);
    assert.equal(customerMatchesSearchQuery(zwnjCustomer as Customer, 'مهدوي پور'), true);
  });

  it('Returns true on empty query and false when no match', () => {
    assert.equal(customerMatchesSearchQuery(sampleCustomers[0] as Customer, ''), true);
    assert.equal(customerMatchesSearchQuery(sampleCustomers[0] as Customer, '   '), true);
    assert.equal(customerMatchesSearchQuery(sampleCustomers[0] as Customer, 'قلی‌پور'), false);
  });

  it('CRM pure search helpers do not mutate input array and return full list on empty query', () => {
    const frozenList = Object.freeze(sampleCustomers.map((c) => Object.freeze({ ...c })));
    const snapshot = JSON.stringify(frozenList);

    const emptyResult = filterCustomersForCrm(frozenList as readonly Customer[], '', null);
    assert.equal(emptyResult.length, frozenList.length);
    assert.deepEqual(emptyResult, frozenList);

    const whitespaceResult = filterCustomersForCrm(frozenList as readonly Customer[], '   ', []);
    assert.equal(whitespaceResult.length, frozenList.length);

    const filtered = filterCustomersForCrm(frozenList as readonly Customer[], 'مهد', null);
    assert.equal(filtered.length, 4);

    const serverOnly: Customer = {
      id: 'c_srv',
      name: 'مشتری سروری',
      phone: '09129998877',
      address: '',
      joinDate: '',
      totalOrders: 0,
      totalSpent: 0,
    };
    const merged = mergeCustomerSearchResults([serverOnly], filtered as Customer[]);
    assert.equal(merged.length, 5);
    assert.equal(JSON.stringify(frozenList), snapshot);
  });

  it('matches customer orders by customerId first and normalized phone fallback (+989121239812 vs 09121239812)', () => {
    const targetCustomer: Partial<Customer> = {
      id: 'cust-10',
      name: 'مشتری آزمایشی',
      phone: '09121239812',
    };

    const orderMatchedByIdOnly: Partial<Order> = {
      id: 'ord-1',
      customerId: 'cust-10',
      customerPhone: '09990000000',
    };
    const orderMatchedByNormalizedPhoneWithoutId: Partial<Order> = {
      id: 'ord-2',
      customerPhone: '+989121239812',
    };
    const orderMatchedByNormalizedPhoneMismatchId: Partial<Order> = {
      id: 'ord-3',
      customerId: 'guest-temp',
      customerPhone: '+989121239812',
    };
    const otherCustomerOrder: Partial<Order> = {
      id: 'ord-4',
      customerId: 'cust-99',
      customerPhone: '09120001122',
    };

    assert.equal(orderBelongsToCustomer(orderMatchedByIdOnly, targetCustomer), true);
    assert.equal(orderBelongsToCustomer(orderMatchedByNormalizedPhoneWithoutId, targetCustomer), true);
    assert.equal(orderBelongsToCustomer(orderMatchedByNormalizedPhoneMismatchId, targetCustomer), true);
    assert.equal(orderBelongsToCustomer(otherCustomerOrder, targetCustomer), false);
  });

  it('returns false in orderBelongsToCustomer when normalized phones are empty or digitless across distinct customerIds', () => {
    const noPhoneCustA: Partial<Customer> = { id: 'cust-a', phone: '' };
    const digitlessCustB: Partial<Customer> = { id: 'cust-b', phone: '---   ' };
    const noPhoneOrderC: Partial<Order> = { id: 'ord-c', customerId: 'cust-z', customerPhone: '' };
    const digitlessOrderD: Partial<Order> = { id: 'ord-d', customerId: 'cust-z', customerPhone: '() - ' };
    const phoneCustE: Partial<Customer> = { id: 'cust-e', phone: '09121239812' };
    const emptyOrderF: Partial<Order> = { id: 'ord-f', customerId: 'cust-other', customerPhone: '' };
    const plus98OrderG: Partial<Order> = { id: 'ord-g', customerPhone: '+989121239812' };

    // مشتری بدون شماره و سفارش بدون شماره، با customerId متفاوت -> false
    assert.equal(orderBelongsToCustomer(noPhoneOrderC, noPhoneCustA), false);
    assert.equal(orderBelongsToCustomer(digitlessOrderD, digitlessCustB), false);
    // مشتری با شماره و سفارش با شماره خالی -> false
    assert.equal(orderBelongsToCustomer(emptyOrderF, phoneCustE), false);
    // سفارش با +989121239812 و مشتری با 09121239812 -> true
    assert.equal(orderBelongsToCustomer(plus98OrderG, phoneCustE), true);
  });

  it('merges fetched customer orders before Step 4 item fetch detection and hydrates from cache', () => {
    const targetCustomer: Partial<Customer> = {
      id: 'cust-10',
      phone: '09121239812',
    };
    const preMergeOrders: Order[] = [];
    const fetchedCustomerOrders: Partial<Order>[] = [
      { id: 'ord-new-1', customerPhone: '+989121239812', items: [] },
      { id: 'ord-cached-2', customerId: 'cust-10', items: [] },
    ];
    const cache = new Map<string, OrderItem[]>([
      ['ord-cached-2', [{ menuItemId: 'm1', name: 'اکبرجوجه', price: 320000, quantity: 1 }]],
    ]);

    const merged = mergeCustomerOrdersAndHydrateCache(
      preMergeOrders,
      fetchedCustomerOrders as Order[],
      targetCustomer,
      cache,
    );

    const custOrders = merged.filter((o) => orderBelongsToCustomer(o, targetCustomer));
    const needFetch = custOrders.filter((o) => !o.items || o.items.length === 0);

    assert.equal(custOrders.length, 2);
    assert.equal(custOrders.find((o) => o.id === 'ord-cached-2')?.items.length, 1);
    assert.deepEqual(needFetch.map((o) => o.id), ['ord-new-1']);
  });
});
