import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { invoiceReturnPath, loginPathForInvoice, parseInvoiceNumber, parseRoute } from './router';

describe('invoice deep link', () => {
  it('accepts a numeric invoice id and rejects open-redirect shaped values', () => {
    assert.equal(parseInvoiceNumber('?invoice=110'), '110');
    assert.equal(invoiceReturnPath('110'), '/orders?invoice=110');
    assert.equal(loginPathForInvoice('110'), '/login?invoice=110');
    assert.equal(invoiceReturnPath('https://evil.example/phish'), null);
    assert.equal(invoiceReturnPath('//evil.example'), null);
    assert.equal(invoiceReturnPath('../admin'), null);
    assert.equal(loginPathForInvoice('https://evil.example'), '/login');
  });

  it('keeps a validated invoice id on the login route as the return dest', () => {
    const route = parseRoute('/login?invoice=110');
    assert.equal(route.path, '/login');
    assert.equal(route.showAuthModal, true);
    assert.equal(route.invoiceNumber, '110');
    assert.equal(route.showAccountModal, false);
  });
});
