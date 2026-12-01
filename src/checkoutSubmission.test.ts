/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiError } from './api/client';
import {
  buildOrderPayloadFromQuote,
  formatCheckoutApiError,
} from './utils/checkoutSubmission';

describe('Checkout submission contract', () => {
  it('uses the terms version bound to the server quote, not a separately loaded stale document', () => {
    const payload = buildOrderPayloadFromQuote(
      { quote_token: 'quote-uuid', accepted_terms_version: 7 },
      {
        address_id: 42,
        payment_method: 'online',
        idempotencyKey: 'checkout-idempotency-key',
        notes: 'Ring the bell',
      },
    );

    assert.deepEqual(payload, {
      quote_token: 'quote-uuid',
      accepted_terms_version: 7,
      address_id: 42,
      payment_method: 'online',
      idempotencyKey: 'checkout-idempotency-key',
      notes: 'Ring the bell',
    });
  });

  it('shows field-level validation details instead of only Laravel generic validation text', () => {
    const error = new ApiError(
      'The given data was invalid.',
      422,
      'HTTP_ERROR',
      {
        accepted_terms_version: ['Accepted terms version does not match the quote.'],
        'delivery_address.address_line': ['The delivery address field is required.'],
      },
    );

    const message = formatCheckoutApiError(error);

    assert.match(message, /نسخه شرایط سفارش/);
    assert.match(message, /آدرس تحویل/);
    assert.match(message, /Accepted terms version does not match the quote\./);
    assert.match(message, /The delivery address field is required\./);
  });

  it('preserves a useful API message when no validation details are returned', () => {
    const error = new ApiError('Online ordering is currently unavailable.', 422, 'STORE_CLOSED');
    assert.equal(formatCheckoutApiError(error), 'Online ordering is currently unavailable.');
  });

  it('uses a safe fallback for non-API errors', () => {
    assert.equal(
      formatCheckoutApiError(new Error('network failure')),
      'ثبت سفارش ممکن نشد. لطفاً دوباره تلاش کنید.',
    );
  });
});
