import type { ClubOfferPayload, ClubVoucherPayload } from './api/club';

export const CLUB_CODE_PREFIX = 'CLUB-';

export function formatClubCountdown(expiresAt: string, now: Date = new Date()): string {
  const target = new Date(expiresAt).getTime();
  if (!Number.isFinite(target)) return '';
  const diff = target - now.getTime();
  if (diff <= 0) return 'منقضی شده';
  const minutes = Math.floor(diff / 60000);
  const days = Math.floor(minutes / 1440);
  if (days >= 1) return `${days.toLocaleString('fa-IR')} روز مانده`;
  const hours = Math.floor(minutes / 60);
  if (hours >= 1) return `${hours.toLocaleString('fa-IR')} ساعت مانده`;
  return `${Math.max(1, minutes).toLocaleString('fa-IR')} دقیقه مانده`;
}

export function clubVoucherSourceLabel(source: ClubVoucherPayload['source']): string {
  switch (source) {
    case 'welcome':
      return 'هدیه خوش‌آمد';
    case 'birthday':
      return 'هدیه تولد';
    case 'referral':
      return 'پاداش معرفی دوست';
    case 'winback':
      return 'هدیه بازگشت';
    default:
      return 'ووچر باشگاه';
  }
}

export function clubVoucherStatusLabel(status: ClubVoucherPayload['status']): string {
  switch (status) {
    case 'issued':
      return 'فعال';
    case 'used':
      return 'استفاده‌شده';
    case 'expired':
      return 'منقضی';
    case 'revoked':
      return 'باطل‌شده';
    default:
      return status;
  }
}

export function clubOfferSummary(offer: ClubOfferPayload | null): string {
  if (!offer) return '';
  switch (offer.type) {
    case 'percent':
      return `${offer.value.toLocaleString('fa-IR')}٪ تخفیف`;
    case 'fixed':
      return `${offer.value.toLocaleString('fa-IR')} تومان تخفیف`;
    case 'free_delivery':
      return 'ارسال رایگان';
    default:
      return '';
  }
}

export function clubMinSubtotalLabel(offer: ClubOfferPayload | null): string {
  if (!offer || !offer.min_subtotal) return '';
  return `حداقل سفارش ${offer.min_subtotal.toLocaleString('fa-IR')} تومان`;
}

/** `/c/{token}` accepts both printed QR tokens and personal referral tokens. */
export function parseClubToken(raw: string | null | undefined): string | null {
  const token = String(raw ?? '').trim();
  if (!/^[A-Za-z0-9]{8,40}$/.test(token)) return null;
  return token;
}

export function parseReviewToken(raw: string | null | undefined): string | null {
  const token = String(raw ?? '').trim();
  if (!/^[A-Za-z0-9]{16,40}$/.test(token)) return null;
  return token;
}

export function clubReferralUrl(token: string, origin?: string): string {
  const base = (origin ?? (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
  return `${base}/c/${encodeURIComponent(token)}`;
}
