import { apiDelete, apiGet, apiPatch, apiPost, ensureCsrfCookie, withSessionTransition } from './client';
import type { ApiCustomer, ApiCustomerAddress, ApiUser } from './types';
import type { Customer, User } from '../types';
import { formatNumericIdentifier, convertPersianDigitsToEnglish } from '../utils';
import { fetchMe } from './session';
import { confirmCustomerSession } from './sessionBootstrap';

export type CustomerOtpPurpose = 'login' | 'register' | 'change_phone';

export interface OtpChallengeResponse {
  accepted: boolean;
  challenge_id: string;
  expires_at: string;
  resend_at: string;
  destination?: string;
}

interface CustomerAuthResponse {
  user: ApiUser & { customer?: ApiCustomer | null };
  role: 'customer';
  verification_token: string | null;
  customer?: ApiCustomer | null;
}

function primaryAddressLine(customer: ApiCustomer | null | undefined): string {
  const addresses = customer?.addresses;
  if (!Array.isArray(addresses) || addresses.length === 0) return '';
  const preferred = addresses.find((row) => row.is_default) ?? addresses[0];
  return preferred?.address_line?.trim() || '';
}

function mapCustomerUser(data: CustomerAuthResponse): User {
  const customer = data.customer ?? data.user.customer ?? null;
  const phone = data.user.phone ?? customer?.phone ?? '';
  const address = primaryAddressLine(customer);
  return {
    id: String(data.user.id),
    username: phone,
    name: data.user.name,
    phone,
    address,
    addresses: customer?.addresses?.map((row) => row.address_line).filter(Boolean),
    role: 'customer',
    membershipCode: customer?.membership_code ? formatNumericIdentifier(customer.membership_code) : undefined,
    customerCode: customer?.customer_code ? formatNumericIdentifier(customer.customer_code) : undefined,
    gender: customer?.gender === 'male' || customer?.gender === 'female' ? customer.gender : undefined,
  };
}

export function mapApiCustomer(customer: ApiCustomer): Customer {
  const address = primaryAddressLine(customer);
  return {
    id: String(customer.id),
    name: customer.name ?? '',
    phone: customer.phone,
    address,
    addresses: customer.addresses?.map((row) => row.address_line).filter(Boolean) ?? (address ? [address] : []),
    joinDate: customer.created_at ?? customer.claimed_at ?? '',
    totalOrders: customer.total_orders,
    totalSpent: customer.total_spent,
    financialSummary: customer.financial_summary ? {
      currency: customer.financial_summary.currency,
      orderCount: customer.financial_summary.order_count,
      orderValue: customer.financial_summary.order_value,
      paidAmount: customer.financial_summary.paid_amount,
      outstandingAmount: customer.financial_summary.outstanding_amount,
      legacyPosUnreconciledAmount: customer.financial_summary.legacy_pos_unreconciled_amount ?? 0,
      legacyOnlineUnreconciledAmount: customer.financial_summary.legacy_online_unreconciled_amount ?? 0,
      legacyUnreconciledAmount: customer.financial_summary.legacy_unreconciled_amount ?? 0,
      ...(customer.financial_summary.aging ? { aging: customer.financial_summary.aging } : {}),
    } : undefined,
    membershipCode: formatNumericIdentifier(customer.membership_code),
    customerCode: formatNumericIdentifier(customer.customer_code),
    birthDate: customer.birth_date ?? undefined,
    gender: customer.gender === 'male' || customer.gender === 'female' ? customer.gender : undefined,
    version: customer.version,
  };
}

export async function requestCustomerOtp(
  phone: string,
  purpose: CustomerOtpPurpose,
): Promise<OtpChallengeResponse> {
  await ensureCsrfCookie();
  return apiPost<OtpChallengeResponse>('/api/v1/auth/customer/otp/request', {
    phone: convertPersianDigitsToEnglish(phone).trim(),
    purpose,
  });
}

export async function verifyCustomerOtp(input: {
  challenge_id: string;
  code: string;
  name?: string;
  address?: string;
}): Promise<User> {
  return withSessionTransition(async () => {
    await ensureCsrfCookie(false, true);
    const data = await apiPost<CustomerAuthResponse>('/api/v1/auth/customer/otp/verify', {
      ...input,
      code: convertPersianDigitsToEnglish(input.code).replace(/\D/g, ''),
    }, undefined, true);
    const otpUser = mapCustomerUser(data);
    return confirmCustomerSession(() => fetchMe(true), otpUser.id);
  });
}

export async function fetchCustomerProfile(): Promise<Customer> {
  await ensureCsrfCookie();
  const data = await apiGet<ApiCustomer>('/api/v1/customer/profile');
  return mapApiCustomer(data);
}

export async function updateCustomerProfile(input: {
  version: number;
  name?: string;
  birth_date?: string | null;
  gender?: 'male' | 'female' | null;
  phone?: string;
  verification_token?: string;
}): Promise<Customer> {
  await ensureCsrfCookie();
  const sanitizedInput = {
    ...input,
    phone: input.phone ? convertPersianDigitsToEnglish(input.phone).trim() : undefined,
  };
  const data = await apiPatch<ApiCustomer>('/api/v1/customer/profile', sanitizedInput);
  return mapApiCustomer(data);
}

export async function fetchCustomerAddresses(): Promise<ApiCustomerAddress[]> {
  await ensureCsrfCookie();
  return apiGet<ApiCustomerAddress[]>('/api/v1/customer/addresses');
}

export async function createCustomerAddress(input: {
  label: string;
  recipient_name: string;
  recipient_phone: string;
  address_line: string;
  postal_code?: string | null;
  is_default?: boolean;
}): Promise<ApiCustomerAddress> {
  await ensureCsrfCookie();
  return apiPost<ApiCustomerAddress>('/api/v1/customer/addresses', {
    ...input,
    recipient_phone: convertPersianDigitsToEnglish(input.recipient_phone).trim(),
    postal_code: input.postal_code ? convertPersianDigitsToEnglish(input.postal_code).trim() : input.postal_code,
  });
}

export async function updateCustomerAddress(
  id: number | string,
  input: Record<string, unknown>,
): Promise<ApiCustomerAddress> {
  await ensureCsrfCookie();
  const sanitized: Record<string, unknown> = { ...input };
  if (typeof sanitized.recipient_phone === 'string') {
    sanitized.recipient_phone = convertPersianDigitsToEnglish(sanitized.recipient_phone).trim();
  }
  if (typeof sanitized.postal_code === 'string') {
    sanitized.postal_code = convertPersianDigitsToEnglish(sanitized.postal_code).trim();
  }
  return apiPatch<ApiCustomerAddress>(`/api/v1/customer/addresses/${id}`, sanitized);
}

export async function deleteCustomerAddress(id: number | string): Promise<void> {
  await ensureCsrfCookie();
  await apiDelete(`/api/v1/customer/addresses/${id}`);
}

export async function requestAdminPasswordOtp(input: {
  username?: string;
  phone?: string;
}): Promise<OtpChallengeResponse> {
  await ensureCsrfCookie();
  return apiPost<OtpChallengeResponse>('/api/v1/auth/admin/password/otp/request', {
    username: input.username ? convertPersianDigitsToEnglish(input.username).trim() : undefined,
    phone: input.phone ? convertPersianDigitsToEnglish(input.phone).trim() : undefined,
  });
}

export async function resetAdminPassword(input: {
  challenge_id: string;
  code: string;
  password: string;
  password_confirmation: string;
}): Promise<void> {
  await ensureCsrfCookie();
  await apiPost('/api/v1/auth/admin/password/reset', {
    ...input,
    code: convertPersianDigitsToEnglish(input.code).replace(/\D/g, ''),
  });
}
