import { apiGet, apiGetWithMeta, apiPatch, apiPost } from './client';

export interface ClubOfferPayload {
  slug: string;
  title: string;
  description: string | null;
  type: 'percent' | 'fixed' | 'free_delivery';
  value: number;
  min_subtotal: number | null;
  expires_days: number;
}

export interface ClubConfig {
  enabled: boolean;
  welcome: ClubOfferPayload | null;
  birthday: ClubOfferPayload | null;
  review_request_enabled: boolean;
  menu_assistant_enabled: boolean;
  menu_assistant_mode: 'rules' | 'llm';
}

export interface ClubQrPayload {
  label: string;
  kind: 'table' | 'takeaway' | 'poster';
  table_number: string | null;
  welcome: ClubOfferPayload | null;
  enabled: boolean;
}

export interface ClubVoucherPayload {
  code: string;
  source: 'welcome' | 'birthday' | 'referral' | 'manual' | 'winback';
  status: 'issued' | 'used' | 'expired' | 'revoked';
  expires_at: string;
  used_at: string | null;
}

export interface ClubMe {
  enabled: boolean;
  referral_token: string;
  referral_url: string;
  referrals: { pending: number; qualified: number; rewarded: number; total: number };
  birth_date: string | null;
  sms_marketing: {
    consent_at: string | null;
    opt_out_at: string | null;
    consent_document_version: number | null;
    consent_source: string | null;
  };
  vouchers: ClubVoucherPayload[];
}

export interface LegalDocumentPayload {
  id: number;
  type: string;
  version: number;
  title: string;
  body: string;
  status: string;
  content_hash: string;
  effective_at: string | null;
  published_at: string | null;
}

export interface ClubEnrollmentResult {
  voucher: ClubVoucherPayload | null;
  referral_status: string | null;
  referral_token: string;
  table_number: string | null;
}

export interface ClubReviewPayload {
  token: string;
  status: string;
  sent_at: string | null;
  rating: number | null;
  comment: string | null;
  google_review_url: string | null;
  redirect_recommended: boolean;
}

export interface ClubReviewSubmitResult {
  status: string;
  rating: number;
  google_review_url: string | null;
  redirect_recommended: boolean;
}

export interface ClubAssistantItem {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  is_featured: boolean;
  available_quantity: string | null;
}

export interface ClubAssistantReply {
  message: string;
  mode: string;
  items: ClubAssistantItem[];
}

export function fetchClubConfig(): Promise<ClubConfig> {
  return apiGet<ClubConfig>('/api/v1/club/config');
}

export function fetchClubQr(token: string): Promise<ClubQrPayload> {
  return apiGet<ClubQrPayload>(`/api/v1/club/qr/${encodeURIComponent(token)}`);
}

export function enrollInClub(body: { qr_token?: string | null; ref_token?: string | null }): Promise<ClubEnrollmentResult> {
  return apiPost<ClubEnrollmentResult>('/api/v1/club/enroll', body);
}

export function fetchClubMe(): Promise<ClubMe> {
  return apiGet<ClubMe>('/api/v1/club/me');
}

export function fetchMarketingConsentDocument(): Promise<LegalDocumentPayload> {
  return apiGet<LegalDocumentPayload>('/api/v1/legal/documents/marketing_consent/current');
}

export function updateClubConsent(accepted: boolean): Promise<{
  consent_at: string | null;
  opt_out_at: string | null;
  consent_document_version: number | null;
}> {
  return apiPost('/api/v1/club/me/consent', { accepted });
}

export function updateClubBirthDate(birthDate: string): Promise<{ birth_date: string | null }> {
  return apiPost('/api/v1/club/me/birth-date', { birth_date: birthDate });
}

export function fetchClubReview(token: string): Promise<ClubReviewPayload> {
  return apiGet<ClubReviewPayload>(`/api/v1/club/reviews/${encodeURIComponent(token)}`);
}

export function submitClubReview(token: string, rating: number, comment: string): Promise<ClubReviewSubmitResult> {
  return apiPost<ClubReviewSubmitResult>(`/api/v1/club/reviews/${encodeURIComponent(token)}`, {
    rating,
    comment: comment.trim() ? comment.trim() : null,
  });
}

export function markClubGoogleRedirect(token: string): Promise<{ url: string | null }> {
  return apiPost(`/api/v1/club/reviews/${encodeURIComponent(token)}/google-redirect`);
}

export function askClubAssistant(body: {
  budget?: number | null;
  preference?: string | null;
  query?: string | null;
}): Promise<ClubAssistantReply> {
  return apiPost<ClubAssistantReply>('/api/v1/club/menu-assistant', body);
}

/* ------------------------------- admin ------------------------------- */

export interface AdminClubSettings {
  id: number;
  is_enabled: boolean;
  welcome_offer_enabled: boolean;
  birthday_offer_enabled: boolean;
  birthday_reminder_days_before: number;
  referral_enabled: boolean;
  referral_max_per_customer: number;
  referral_qualify_on: 'paid' | 'completed';
  review_request_enabled: boolean;
  review_request_delay_minutes: number;
  google_review_url: string | null;
  google_min_stars_for_redirect: number;
  menu_assistant_enabled: boolean;
  menu_assistant_mode: 'rules' | 'llm';
  version: number;
}

export interface AdminClubStats {
  scans_7d: number;
  enrollments_total: number;
  vouchers: { issued: number; used: number; revoked: number };
  referrals: { pending: number; rewarded: number; rejected: number };
  reviews: { sent: number; answered: number; average_rating: number; google_redirects: number };
}

export interface AdminClubQr {
  id: number;
  token: string;
  label: string;
  kind: 'table' | 'takeaway' | 'poster';
  table_number: string | null;
  is_active: boolean;
  url: string;
  version: number;
}

export interface AdminClubVoucher {
  id: number;
  code: string;
  customer: { id: number; name: string | null; normalized_phone: string } | null;
  source: string;
  status: string;
  expires_at: string;
  used_at: string | null;
}

export interface AdminClubReferral {
  id: number;
  status: string;
  referrer: { id: number; name: string | null; normalized_phone: string } | null;
  referee: { id: number; name: string | null; normalized_phone: string } | null;
  qualified_at: string | null;
  rejected_reason: string | null;
  referrer_voucher_id: number | null;
  referee_voucher_id: number | null;
  created_at: string | null;
}

export interface AdminClubReview {
  id: number;
  order_number: string | null;
  customer_name: string | null;
  status: string;
  rating: number | null;
  comment: string | null;
  sent_at: string | null;
  answered_at: string | null;
  redirected_to_google_at: string | null;
}

export function fetchAdminClubSettings(): Promise<AdminClubSettings> {
  return apiGet('/api/v1/admin/club/settings');
}

export function updateAdminClubSettings(patch: Partial<AdminClubSettings>): Promise<AdminClubSettings> {
  return apiPatch('/api/v1/admin/club/settings', patch);
}

export function fetchAdminClubStats(): Promise<AdminClubStats> {
  return apiGet('/api/v1/admin/club/stats');
}

export type AdminClubOffer = ClubOfferPayload & { id: number; is_active: boolean; version: number };

export function fetchAdminClubOffers(): Promise<AdminClubOffer[]> {
  return apiGet<AdminClubOffer[]>('/api/v1/admin/club/offers');
}

export function updateAdminClubOffer(
  id: number,
  patch: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  return apiPatch(`/api/v1/admin/club/offers/${id}`, patch);
}

export async function fetchAdminClubQrCodes(): Promise<AdminClubQr[]> {
  const { data } = await apiGetWithMeta<AdminClubQr[]>('/api/v1/admin/club/qr-codes');
  return data;
}

export function createAdminClubQr(body: { label: string; kind: string; table_number?: string | null }): Promise<AdminClubQr> {
  return apiPost('/api/v1/admin/club/qr-codes', body);
}

export function updateAdminClubQr(
  id: number,
  patch: { is_active?: boolean; label?: string; table_number?: string | null; version: number },
): Promise<AdminClubQr> {
  return apiPatch(`/api/v1/admin/club/qr-codes/${id}`, patch);
}

export async function fetchAdminClubVouchers(status?: string): Promise<AdminClubVoucher[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const { data } = await apiGetWithMeta<AdminClubVoucher[]>(`/api/v1/admin/club/vouchers${query}`);
  return data;
}

export function revokeAdminClubVoucher(id: number, reason: string): Promise<{ id: number; status: string }> {
  return apiPost(`/api/v1/admin/club/vouchers/${id}/revoke`, { reason });
}

export async function fetchAdminClubReferrals(status?: string): Promise<AdminClubReferral[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const { data } = await apiGetWithMeta<AdminClubReferral[]>(`/api/v1/admin/club/referrals${query}`);
  return data;
}

export function qualifyAdminClubReferral(id: number): Promise<{ id: number; status: string }> {
  return apiPost(`/api/v1/admin/club/referrals/${id}/qualify`);
}

export function rejectAdminClubReferral(id: number, reason: string): Promise<{ id: number; status: string }> {
  return apiPost(`/api/v1/admin/club/referrals/${id}/reject`, { reason });
}

export async function fetchAdminClubReviews(status?: string): Promise<AdminClubReview[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const { data } = await apiGetWithMeta<AdminClubReview[]>(`/api/v1/admin/club/review-requests${query}`);
  return data;
}
