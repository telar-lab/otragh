/**
 * Chrome Android WebOTP (HTTPS). Fails quietly when unsupported or denied.
 * @see https://developer.mozilla.org/en-US/docs/Web/API/WebOTP_API
 */
export async function requestSmsWebOtp(signal: AbortSignal): Promise<string | null> {
  const credentials = navigator.credentials;
  if (!credentials || typeof credentials.get !== 'function') {
    return null;
  }

  try {
    const credential = await credentials.get({
      otp: { transport: ['sms'] },
      signal,
    } as CredentialRequestOptions);
    const code = (credential as { code?: string } | null)?.code?.replace(/\D/g, '') ?? '';
    return /^\d{6}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}
