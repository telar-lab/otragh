import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clubMinSubtotalLabel,
  clubOfferSummary,
  clubReferralUrl,
  clubVoucherSourceLabel,
  clubVoucherStatusLabel,
  formatClubCountdown,
  parseClubToken,
  parseReviewToken,
} from './club';

describe('club presentation helpers', () => {
  it('formats voucher countdowns in Persian for days, hours, minutes and expiry', () => {
    const now = new Date('2026-12-06T12:00:00Z');
    assert.equal(formatClubCountdown('2026-12-09T12:00:00Z', now), '۳ روز مانده');
    assert.equal(formatClubCountdown('2026-12-06T15:00:00Z', now), '۳ ساعت مانده');
    assert.equal(formatClubCountdown('2026-12-06T12:30:00Z', now), '۳۰ دقیقه مانده');
    assert.equal(formatClubCountdown('2026-12-06T11:00:00Z', now), 'منقضی شده');
  });

  it('labels offers, voucher sources and statuses', () => {
    assert.equal(
      clubOfferSummary({
        slug: 'welcome',
        title: 'هدیه',
        description: null,
        type: 'percent',
        value: 10,
        min_subtotal: 200000,
        expires_days: 7,
      }),
      '۱۰٪ تخفیف',
    );
    assert.equal(clubMinSubtotalLabel({
      slug: 'welcome',
      title: 'هدیه',
      description: null,
      type: 'percent',
      value: 10,
      min_subtotal: 200000,
      expires_days: 7,
    }), 'حداقل سفارش ۲۰۰٬۰۰۰ تومان');
    assert.equal(clubVoucherSourceLabel('birthday'), 'هدیه تولد');
    assert.equal(clubVoucherStatusLabel('used'), 'استفاده‌شده');
  });

  it('validates public tokens and builds referral links without double slashes', () => {
    assert.equal(parseClubToken('AbCd1234EfGh5678'), 'AbCd1234EfGh5678');
    assert.equal(parseClubToken('bad token!'), null);
    assert.equal(parseReviewToken('short'), null);
    assert.equal(clubReferralUrl('AbCd1234', 'https://otragh3.ir/'), 'https://otragh3.ir/c/AbCd1234');
  });
});
