import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  normalizePaymentLinkStatus,
  normalizePaymentStatus,
  resolvePublicPaymentUiState,
  resolvePendingPaymentLabel,
} from './utils/paymentStatus';
import type { PublicPaymentLinkView } from './api/payments';
import { parsePaymentCallbackParams, parseRoute, paymentLinkPath } from './router';
import { formatMoney, resolveDisplayMoneyUnit, tomanToRial } from './utils/currency';
import { groupLogEvents, redactSensitivePaymentUrls } from './components/debugLogFormat';

function buildBasePublicView(overrides?: Partial<PublicPaymentLinkView>): PublicPaymentLinkView {
  return {
    payment_method: 'online',
    card_to_card: {
      available: false,
      bank_name: null,
      account_name: null,
      card_number: null,
      iban: null,
      submission_status: null,
      submitted_at: null,
    },
    token_preview: 'AbCd12...xy89',
    business_name: 'مرغ بریان اتراق ساری',
    business_phone: '01133334444',
    order_id: 10,
    order_number: '1050',
    invoice_number: '1050',
    items: [
      {
        name: 'مرغ بریان کامل',
        quantity: 1,
        unit: 'portion',
        unit_price: 250000,
        line_subtotal: 250000,
      },
    ],
    subtotal: 250000,
    discount_amount: 0,
    tax_amount: 0,
    delivery_fee: 30000,
    total_amount: 280000,
    paid_amount: 0,
    payable_amount: 280000,
    currency: 'IRT',
    order_status: 'confirmed',
    link_status: 'active',
    payment_status: 'unpaid',
    amount_changed: false,
    note: null,
    expires_at: new Date(Date.now() + 3600_000).toISOString(),
    created_at: new Date().toISOString(),
    latest_payment: null,
    ...overrides,
  };
}

describe('Zibal Payment Links & Routing Unit Tests', () => {
  it('parses /pay/:token preserving token case and gateway callback params without auth modal', () => {
    const token = 'AbC123_XyZ-987';
    const route = parseRoute(`/pay/${token}?trackId=100015838&success=1&status=2`);
    assert.equal(route.view, 'pay');
    assert.equal(route.paymentLinkToken, token);
    assert.equal(route.showAuthModal, false);
    assert.equal(route.showAccountModal, false);
    assert.equal(route.paymentCallback?.trackId, '100015838');
    assert.equal(route.paymentCallback?.success, '1');
    assert.equal(route.paymentCallback?.status, '2');
    assert.equal(paymentLinkPath(token), `/pay/${token}`);
  });

  it('rejects malformed or path-traversal /pay tokens', () => {
    const tooShort = parseRoute('/pay/ab');
    assert.equal(tooShort.view, 'public');
    assert.equal(tooShort.paymentLinkToken, null);

    const invalidChars = parseRoute('/pay/bad$token!');
    assert.equal(invalidChars.view, 'public');
    assert.equal(invalidChars.paymentLinkToken, null);
  });

  it('parses gateway return params on /orders checkout callback route', () => {
    const route = parseRoute('/orders?invoice=1052&orderId=14&trackId=987654&success=1&status=1');
    assert.equal(route.view, 'public');
    assert.equal(route.showAccountModal, true);
    assert.equal(route.accountTab, 'orders');
    assert.equal(route.invoiceNumber, '1052');
    assert.equal(route.paymentCallback?.orderId, '14');
    assert.equal(route.paymentCallback?.trackId, '987654');
    assert.equal(route.paymentCallback?.success, '1');
    assert.equal(route.paymentCallback?.status, '1');
    assert.equal(parsePaymentCallbackParams('?trackId=555&status=-1')?.status, '-1');
  });

  it('normalizes payment statuses and payment link statuses safely', () => {
    assert.equal(normalizePaymentStatus('PAID'), 'paid');
    assert.equal(normalizePaymentStatus('processing'), 'processing');
    assert.equal(normalizePaymentStatus('something_weird'), 'unpaid');
    assert.equal(normalizePaymentLinkStatus('AMOUNT_CHANGED'), 'amount_changed');
    assert.equal(normalizePaymentLinkStatus('unknown_val'), 'active');
  });

  it('uses payment-method-specific pending labels for POS tenders and card-to-card review', () => {
    assert.equal(resolvePendingPaymentLabel('cash'), 'در انتظار ثبت دریافت نقدی');
    assert.equal(resolvePendingPaymentLabel('pos'), 'در انتظار تأیید دریافت کارت‌خوان');
    assert.equal(resolvePendingPaymentLabel('card_to_card'), 'در انتظار بررسی کارت‌به‌کارت');
    assert.equal(resolvePendingPaymentLabel('online'), 'در انتظار تأیید بانکی');
    assert.equal(resolvePendingPaymentLabel(null), 'در انتظار تأیید پرداخت');
  });

  it('resolves all 11 PublicPaymentPage UI states with proper precedence', () => {
    assert.equal(resolvePublicPaymentUiState(null), 'unknown');
    assert.equal(resolvePublicPaymentUiState(buildBasePublicView()), 'valid');
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'paid', link_status: 'paid' })),
      'paid',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'paid', link_status: 'active' })),
      'paid',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ order_status: 'cancelled', link_status: 'expired' })),
      'cancelled',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ amount_changed: true, link_status: 'active' })),
      'amount_changed',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ link_status: 'disabled' })),
      'disabled',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ link_status: 'expired' })),
      'expired',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'processing' })),
      'processing',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'pending' })),
      'pending',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'unknown' })),
      'unknown',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'failed' })),
      'failed',
    );
    assert.equal(
      resolvePublicPaymentUiState(buildBasePublicView({ payment_status: 'cancelled' })),
      'gateway_cancelled',
    );
  });

  it('converts API Toman amounts cleanly without double conversion across UI and Zibal Rial', () => {
    const apiAmountToman = 100000;
    assert.equal(tomanToRial(apiAmountToman), 1000000);
    assert.equal(resolveDisplayMoneyUnit({ displayMoneyUnit: 'rial' }), 'rial');
    assert.equal(resolveDisplayMoneyUnit({ displayMoneyUnit: 'toman' }), 'toman');
    assert.equal(formatMoney(apiAmountToman, 'toman'), '۱۰۰٬۰۰۰ تومان');
    assert.equal(formatMoney(apiAmountToman, 'rial'), '۱٬۰۰۰٬۰۰۰ ریال');
  });

  it('rejects XSS payloads and path traversal in /pay/:token and ?invoice= params', () => {
    const xssPayRoute = parseRoute('/pay/%3Cscript%3Ealert(1)%3C/script%3E');
    assert.equal(xssPayRoute.view, 'public');
    assert.equal(xssPayRoute.paymentLinkToken, null);

    const traversalPayRoute = parseRoute('/pay/..%2F..%2Fadmin');
    assert.equal(traversalPayRoute.paymentLinkToken, null);

    const openRedirectOrders = parseRoute('/orders?invoice=https://evil.test/login');
    assert.equal(openRedirectOrders.invoiceNumber, null);
  });

  it('prioritizes paid and cancelled over amount_changed or expired in PublicPaymentPage state resolution', () => {
    assert.equal(
      resolvePublicPaymentUiState(
        buildBasePublicView({
          payment_status: 'paid',
          link_status: 'expired',
          amount_changed: true,
        }),
      ),
      'paid',
    );
    assert.equal(
      resolvePublicPaymentUiState(
        buildBasePublicView({
          order_status: 'voided',
          link_status: 'active',
          payment_status: 'failed',
        }),
      ),
      'cancelled',
    );
  });

  it('redacts /pay/:token, /payment-links/:token, encoded URLs, and trackId from strings and log events', () => {
    const sampleToken = 'Zx9QwErTy123456_SecretTok';
    const sampleTrackId = '987654321';
    const maskedUrl = redactSensitivePaymentUrls(
      `GET https://otragh.test/pay/${sampleToken}?trackId=${sampleTrackId}&status=2`,
    );
    assert.equal(maskedUrl.includes(sampleToken), false);
    assert.equal(maskedUrl.includes(sampleTrackId), false);
    assert.equal(maskedUrl.includes('/pay/[MASKED]'), true);
    assert.equal(maskedUrl.includes('trackId=[MASKED]'), true);

    const maskedEncoded = redactSensitivePaymentUrls(
      `redirect=%2Fpayment-links%2F${sampleToken}%2Fstatus%3Ftrack_id%3D${sampleTrackId}`,
    );
    assert.equal(maskedEncoded.includes(sampleToken), false);
    assert.equal(maskedEncoded.includes(sampleTrackId), false);

    const events = groupLogEvents([
      `[2026-11-22 10:00:00] staging.ERROR: Failed callback on /pay/${sampleToken}?trackId=${sampleTrackId} {"url":"/api/v1/payment-links/${sampleToken}/status?track_id=${sampleTrackId}","trackId":${sampleTrackId},"token":"${sampleToken}","exception":"[object] (RuntimeException(code: 0): /pay/${sampleToken}?trackId=${sampleTrackId} at /var/www/app/PaymentController.php:42)"}`,
      '#0 /var/www/app/PaymentController.php(42): verify(\'/payment-links/' + sampleToken + '\')',
    ]);
    assert.equal(events.length, 1);
    const ev = events[0];
    assert.equal(ev.headline.includes(sampleToken), false);
    assert.equal(ev.headline.includes(sampleTrackId), false);
    assert.equal(ev.exception?.includes(sampleToken), false);
    assert.equal(ev.exception?.includes(sampleTrackId), false);
    assert.equal(ev.stack[0]?.includes(sampleToken), false);
    assert.equal(ev.raw.includes(sampleToken), false);
    assert.equal(ev.raw.includes(sampleTrackId), false);
    assert.equal(ev.context?.token, '[MASKED]');
    assert.equal(ev.context?.trackId, '[MASKED]');
    assert.equal(String(ev.context?.url ?? '').includes(sampleToken), false);
    assert.equal(String(ev.context?.url ?? '').includes(sampleTrackId), false);
  });
});
