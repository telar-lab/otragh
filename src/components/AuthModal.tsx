import React, { useState, useEffect, useRef } from 'react';
import { User, StoreSettings } from '../types';
import { Lock, MapPin, Phone, Eye, EyeOff, X, Sparkles, Smartphone, User as UserIcon } from 'lucide-react';
import { ApiError } from '../api/client';
import { adminLogin } from '../api/admin';
import { logFormError, formatMaskedPhoneNumber, convertPersianDigitsToEnglish, normalizeIranPhone } from '../utils';
import {
  requestAdminPasswordOtp,
  requestCustomerOtp,
  resetAdminPassword,
  verifyCustomerOtp,
  type OtpChallengeResponse,
} from '../api/customer';
import logoImage from '../assets/images/otragh.jpg';
import { requestSmsWebOtp } from '../otp/webOtp';
import {
  ADMIN_LOGIN_USERNAME,
  isAdminLoginTrigger,
  normalizeLoginIdentifierInput,
  resolveAdminLoginUsername,
  resolveLoginSubmission,
} from '../auth/adminLoginInput';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  settings?: StoreSettings;
}

type AuthView =
  | 'signin'
  | 'signup'
  | 'customer_otp'
  | 'admin_forgot'
  | 'admin_forgot_verify';

// Task 8: Named constants for admin auto-login
export const AUTO_LOGIN_PASTE_DELAY_MS = 300;
export const AUTO_LOGIN_TYPE_DELAY_MS = 1200;
export const AUTO_LOGIN_MAX_FAILED_ATTEMPTS = 3;

function looksLikePhone(input: string): boolean {
  return normalizeIranPhone(input) !== null;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  settings,
}) => {
  const [view, setView] = useState<AuthView>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const [otpPurpose, setOtpPurpose] = useState<'login' | 'register'>('login');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpStep, setOtpStep] = useState<1 | 2>(1);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [userOtpInput, setUserOtpInput] = useState('');
  const [timer, setTimer] = useState(120);
  const [maskedDestination, setMaskedDestination] = useState('');
  const verifyInFlight = useRef(false);
  const inFlightRef = useRef(false);
  const autoSubmittedKey = useRef<string | null>(null);
  // The DOM node is the only reliable source for values a password manager filled:
  // Firefox auto-fills saved logins in the main profile without firing input events.
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  // Task 8: Refs for admin auto-login
  const adminAutoLoginTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminFailedAttemptsRef = useRef(0);
  const adminLastAttemptedKeyRef = useRef<string>('');
  const adminLoginSuccessPendingRef = useRef(false);
  const adminLastInputSourceRef = useRef<'type' | 'paste'>('type');

  const [adminResetUsername, setAdminResetUsername] = useState('');
  const [adminResetChallengeId, setAdminResetChallengeId] = useState<string | null>(null);
  const [adminResetCode, setAdminResetCode] = useState('');
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminNewPasswordConfirm, setAdminNewPasswordConfirm] = useState('');

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;
    if ((view === 'customer_otp' || view === 'admin_forgot_verify') && otpStep === 2 && timer > 0) {
      intervalId = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [view, otpStep, timer]);

  useEffect(() => {
    autoSubmittedKey.current = null;
    verifyInFlight.current = false;
  }, [challengeId]);

  useEffect(() => {
    if (view !== 'customer_otp' || otpStep !== 2) {
      return;
    }
    const abort = new AbortController();
    void requestSmsWebOtp(abort.signal).then((code) => {
      if (code) {
        setUserOtpInput(code);
      }
    });
    return () => abort.abort();
  }, [view, otpStep, challengeId]);

  useEffect(() => {
    if (error) logFormError(error);
  }, [error]);

  const resetForm = () => {
    if (adminAutoLoginTimerRef.current) {
      clearTimeout(adminAutoLoginTimerRef.current);
      adminAutoLoginTimerRef.current = null;
    }
    setUsername('');
    setPassword('');
    setName('');
    setPhone('');
    setAddress('');
    setAdminMode(false);
    setError('');
    setSuccess('');
    setBusy(false);
    setView('signin');
    setOtpPurpose('login');
    setOtpPhone('');
    setOtpStep(1);
    setChallengeId(null);
    setUserOtpInput('');
    setTimer(120);
    setMaskedDestination('');
    setAdminResetUsername('');
    setAdminResetChallengeId(null);
    setAdminResetCode('');
    setAdminNewPassword('');
    setAdminNewPasswordConfirm('');
    adminLastAttemptedKeyRef.current = '';
    adminLoginSuccessPendingRef.current = false;
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  /** Read what is actually in the fields, falling back to component state. */
  const readLiveLoginSubmission = () =>
    resolveLoginSubmission({
      stateIdentifier: username,
      statePassword: password,
      stateAdminMode: adminMode,
      domIdentifier: usernameInputRef.current?.value,
      domPassword: passwordInputRef.current?.value,
    });

  const mapApiError = (err: unknown, fallback: string): string => {
    if (err instanceof ApiError) {
      if (err.status === 429) return 'درخواست‌های شما زیاد است. لطفاً کمی بعد دوباره تلاش کنید.';
      if (err.errors) {
        const first = Object.values(err.errors)[0]?.[0];
        if (first) return first;
      }
      if (err.message && err.message !== 'Request failed.') return err.message;
    }
    return fallback;
  };

  const applyCustomerOtpChallenge = (
    normalized: string,
    purpose: 'login' | 'register',
    challenge: OtpChallengeResponse,
    notice: string,
  ) => {
    setOtpPurpose(purpose);
    setOtpPhone(normalized);
    setChallengeId(challenge.challenge_id);
    setMaskedDestination(challenge.destination ?? normalized);
    setTimer(120);
    setOtpStep(2);
    setUserOtpInput('');
    setView('customer_otp');
    setSuccess(notice);
  };

  const startCustomerOtp = async (rawPhone: string, purpose: 'login' | 'register') => {
    if (inFlightRef.current || busy) return;
    const normalized = normalizeIranPhone(rawPhone);
    if (!normalized) {
      setError('شماره همراه وارد شده نامعتبر است. نمونه صحیح: 09117400281');
      return;
    }

    inFlightRef.current = true;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const challenge = await requestCustomerOtp(normalized, purpose);
      applyCustomerOtpChallenge(
        normalized,
        purpose,
        challenge,
        purpose === 'login' ? 'اگر شماره همراه واجد شرایط باشد، کد تأیید ارسال می‌شود.' : 'کد تأیید در صورت امکان ارسال می‌شود.',
      );
    } catch (err) {
      if (purpose === 'register' && err instanceof ApiError && err.status === 409) {
        setAdminMode(false);
        setUsername(normalized);
        setPhone(normalized);
        setOtpPurpose('login');
        setOtpStep(1);
        setChallengeId(null);
        setUserOtpInput('');
        setMaskedDestination('');
        setView('signin');
        setError('');
        setSuccess(
          'مشتری با این شماره قبلاً در فروشگاه ثبت شده است. حساب تکراری ساخته نشد. برای ورود، «دریافت کد تأیید و ادامه» را بزنید تا کد پیامک شود.',
        );
        return;
      }
      setError(mapApiError(err, 'ارسال کد تأیید ممکن نشد. لطفاً دوباره تلاش کنید.'));
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  };

  const executeAdminLogin = async (isManual = false) => {
    // Prevent a second manual/automatic success while the first login is handing off to onSuccess.
    if (adminLoginSuccessPendingRef.current) return;

    if (adminAutoLoginTimerRef.current) {
      clearTimeout(adminAutoLoginTimerRef.current);
      adminAutoLoginTimerRef.current = null;
    }
    if (inFlightRef.current || busy) return;
    if (!adminMode || view !== 'signin') return;

    const submission = readLiveLoginSubmission();
    const identifier = submission.identifier;
    const passwordValue = submission.password.trim();

    if (!isManual) {
      if (!submission.isAdmin || !passwordValue) return;

      const currentAttemptKey = `${identifier.trim()}:${passwordValue}`;
      if (adminLastAttemptedKeyRef.current === currentAttemptKey) return;
      if (adminFailedAttemptsRef.current >= AUTO_LOGIN_MAX_FAILED_ATTEMPTS) return;
    } else {
      if (!passwordValue) {
        setError('لطفاً رمز عبور مدیریت را وارد کنید.');
        return;
      }
    }

    const currentAttemptKey = `${identifier.trim()}:${passwordValue}`;
    inFlightRef.current = true;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const adminUser = await adminLogin(resolveAdminLoginUsername(identifier), passwordValue);
      adminFailedAttemptsRef.current = 0;
      adminLastAttemptedKeyRef.current = currentAttemptKey;
      adminLoginSuccessPendingRef.current = true;
      setSuccess(`خوش آمدید، جناب ${adminUser.name}!`);
      setTimeout(() => {
        onSuccess(adminUser);
        resetForm();
      }, 400);
    } catch (err) {
      adminLastAttemptedKeyRef.current = currentAttemptKey;

      if (err instanceof ApiError) {
        if (err.code === 'ADMIN_SESSION_NOT_CONFIRMED') {
          setError(err.message);
          return;
        }

        // If 429 (Too Many Requests) or 423 (Locked), immediately disable auto-login until page refresh:
        if (err.status === 429 || err.status === 423) {
          adminFailedAttemptsRef.current = AUTO_LOGIN_MAX_FAILED_ATTEMPTS;
          setError((err.message && err.message !== 'Request failed.') ? err.message : 'درخواست‌های شما زیاد است. لطفاً کمی بعد دوباره تلاش کنید.');
          return;
        }

        if (err.status === 404) {
          setError('مسیر ورود مدیریت یافت نشد (خطای 404). اگر در محیط لوکال هستید، سرور را حتماً با دستور npm run dev اجرا کنید.');
          return;
        }

        // Authentication failure responses: 401, 403, 422
        if (err.status === 401 || err.status === 403 || err.status === 422) {
          adminFailedAttemptsRef.current += 1;
          if (err.code === 'DEV_CREDENTIALS_UNCONFIGURED' && err.message) {
            setError(err.message);
          } else {
            setError('نام کاربری یا رمز عبور مدیریت نادرست است.');
          }
          return;
        }

        // Other 4xx client errors:
        if (err.status >= 400 && err.status < 500) {
          adminFailedAttemptsRef.current += 1;
          setError((err.message && err.message !== 'Request failed.') ? err.message : 'نام کاربری یا رمز عبور مدیریت نادرست است.');
          return;
        }
      }

      // Network errors and 5xx server errors do NOT increment failed attempts:
      setError('ورود مدیریت از طریق سرور ممکن نشد. لطفاً دوباره تلاش کنید.');
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminAutoLoginTimerRef.current) {
      clearTimeout(adminAutoLoginTimerRef.current);
      adminAutoLoginTimerRef.current = null;
    }
    if (inFlightRef.current || busy) return;
    setError('');
    setSuccess('');

    const submission = readLiveLoginSubmission();

    // A saved login can be auto-filled into the identifier field without React
    // seeing it. Mirror that value into state so the form matches the field and
    // the admin password step can open.
    if (submission.identifier !== username) {
      setUsername(normalizeLoginIdentifierInput(submission.identifier));
    }

    if (submission.isAdmin) {
      if (!adminMode) {
        setAdminMode(true);
        setPassword('');
        return;
      }

      await executeAdminLogin(true);
      return;
    }

    const cleanPhone = convertPersianDigitsToEnglish(submission.identifier).trim();
    if (!cleanPhone) {
      setError('لطفاً شماره همراه را وارد کنید.');
      return;
    }

    await startCustomerOtp(cleanPhone, 'login');
  };

  useEffect(() => {
    if (adminAutoLoginTimerRef.current) {
      clearTimeout(adminAutoLoginTimerRef.current);
      adminAutoLoginTimerRef.current = null;
    }

    if (!adminMode || view !== 'signin') {
      return;
    }

    if (!isAdminLoginTrigger(username) || !password.trim()) {
      return;
    }

    const currentAttemptKey = `${username.trim()}:${password.trim()}`;
    if (adminLastAttemptedKeyRef.current === currentAttemptKey) {
      return;
    }

    if (adminFailedAttemptsRef.current >= AUTO_LOGIN_MAX_FAILED_ATTEMPTS) {
      return;
    }

    if (busy || inFlightRef.current) {
      return;
    }

    const delay = adminLastInputSourceRef.current === 'paste'
      ? AUTO_LOGIN_PASTE_DELAY_MS
      : AUTO_LOGIN_TYPE_DELAY_MS;

    adminAutoLoginTimerRef.current = setTimeout(() => {
      adminAutoLoginTimerRef.current = null;
      void executeAdminLogin(false);
    }, delay);

    return () => {
      if (adminAutoLoginTimerRef.current) {
        clearTimeout(adminAutoLoginTimerRef.current);
        adminAutoLoginTimerRef.current = null;
      }
    };
  }, [adminMode, view, username, password, busy]);

  const submitCustomerOtp = async (rawCode: string) => {
    setError('');
    setSuccess('');

    if (!challengeId) {
      setError('چالش تأیید نامعتبر است. لطفاً دوباره کد دریافت کنید.');
      return;
    }
    if (timer <= 0) {
      setError('کد ورود منقضی شده است. لطفا مجددا ارسال کنید.');
      return;
    }
    const sanitizedCode = convertPersianDigitsToEnglish(rawCode).replace(/\D/g, '');
    if (!/^\d{6}$/.test(sanitizedCode)) {
      setError('کد تأیید باید ۶ رقم باشد.');
      return;
    }
    if (otpPurpose === 'register' && !address.trim()) {
      setError('لطفاً آدرس تحویل سفارش را وارد کنید.');
      return;
    }
    if (verifyInFlight.current || busy) {
      return;
    }

    verifyInFlight.current = true;
    setBusy(true);
    try {
      const user = await verifyCustomerOtp({
        challenge_id: challengeId,
        code: sanitizedCode,
        ...(otpPurpose === 'register'
          ? { name: name.trim(), address: address.trim() }
          : {}),
      });

      setSuccess(`خوش آمدید، جناب ${user.name}!`);
      setTimeout(() => {
        onSuccess(user);
        resetForm();
      }, 600);
    } catch (err) {
      setError(mapApiError(err, 'کد وارد شده معتبر نیست.'));
    } finally {
      verifyInFlight.current = false;
      setBusy(false);
    }
  };

  const handleVerifyCustomerOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCustomerOtp(userOtpInput.trim());
  };

  useEffect(() => {
    if (view !== 'customer_otp' || otpStep !== 2 || busy) {
      return;
    }
    const code = convertPersianDigitsToEnglish(userOtpInput.trim()).replace(/\D/g, '');
    if (!/^\d{6}$/.test(code) || timer <= 0 || !challengeId) {
      return;
    }
    const key = `${challengeId}:${code}`;
    if (autoSubmittedKey.current === key) {
      return;
    }
    autoSubmittedKey.current = key;
    void submitCustomerOtp(code);
  }, [view, otpStep, userOtpInput, busy, timer, challengeId]);

  const handleResendCustomerOtp = async () => {
    if (!otpPhone || inFlightRef.current || busy || timer > 0) return;
    await startCustomerOtp(otpPhone, otpPurpose);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || busy) return;
    setError('');
    setSuccess('');

    const cleanPhone = convertPersianDigitsToEnglish(phone).trim();
    if (!name.trim() || !cleanPhone) {
      setError('لطفاً فیلدهای ضروری ستاره‌دار را تکمیل کنید.');
      return;
    }
    if (!address.trim()) {
      setError('لطفاً آدرس تحویل سفارش را وارد کنید.');
      return;
    }

    await startCustomerOtp(cleanPhone, 'register');
  };

  const handleAdminForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || busy) return;
    setError('');
    setSuccess('');
    if (!adminResetUsername.trim()) {
      setError('نام کاربری مدیریت را وارد کنید.');
      return;
    }

    inFlightRef.current = true;
    setBusy(true);
    try {
      const challenge = await requestAdminPasswordOtp({ username: adminResetUsername.trim() });
      setAdminResetChallengeId(challenge.challenge_id);
      setMaskedDestination('');
      setTimer(120);
      setOtpStep(2);
      setView('admin_forgot_verify');
      setSuccess('اگر حساب واجد شرایط باشد، کد تأیید به شماره ثبت‌شده ارسال می‌شود.');
    } catch (err) {
      setError(mapApiError(err, 'درخواست بازیابی رمز ممکن نشد.'));
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  };

  const handleAdminForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || busy) return;
    setError('');
    setSuccess('');

    if (!adminResetChallengeId) {
      setError('چالش تأیید نامعتبر است.');
      return;
    }
    const cleanResetCode = convertPersianDigitsToEnglish(adminResetCode.trim()).replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanResetCode)) {
      setError('کد تأیید باید ۶ رقم باشد.');
      return;
    }
    if (adminNewPassword.length < 8) {
      setError('رمز جدید باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (adminNewPassword !== adminNewPasswordConfirm) {
      setError('تکرار رمز عبور با رمز جدید یکسان نیست.');
      return;
    }

    inFlightRef.current = true;
    setBusy(true);
    try {
      await resetAdminPassword({
        challenge_id: adminResetChallengeId,
        code: cleanResetCode,
        password: adminNewPassword,
        password_confirmation: adminNewPasswordConfirm,
      });
      setSuccess('رمز عبور با موفقیت تغییر کرد. اکنون وارد شوید.');
      setTimeout(() => {
        setView('signin');
        setUsername(adminResetUsername);
        setPassword('');
        setError('');
        setAdminResetChallengeId(null);
        setAdminResetCode('');
        setAdminNewPassword('');
        setAdminNewPasswordConfirm('');
      }, 800);
    } catch (err) {
      setError(mapApiError(err, 'بازیابی رمز عبور انجام نشد.'));
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  };

  const title =
    view === 'customer_otp'
      ? otpPurpose === 'register'
        ? 'تأیید ثبت‌نام با کد پیامکی'
        : 'ورود با کد تأیید یکبارمصرف'
      : view === 'admin_forgot' || view === 'admin_forgot_verify'
        ? 'بازیابی رمز عبور مدیریت'
        : view === 'signup'
          ? 'عضویت و ثبت نام در اتراق'
          : 'ورود به حساب کاربری';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in no-print">
      <div dir="rtl" className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-white pt-6 pb-2 px-6 relative flex flex-col items-center justify-center text-center shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-2 rounded-full transition-all border-none cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 rounded-2xl bg-slate-50 p-1 border border-slate-200 flex items-center justify-center mb-2 shadow-sm overflow-hidden shrink-0">
            <img src={logoImage} alt="لوگوی اتراق" className="w-full h-full object-cover rounded-xl" />
          </div>

          <h2 className="text-base font-black text-slate-900 tracking-tight">
            {settings?.name || 'مرغ بریان اتراق'}
          </h2>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          <div className="text-center">
            <h3 className="text-sm font-extrabold text-slate-800">{title}</h3>
          </div>

          {error && (
            <div
              role="alert"
              aria-live="assertive"
              data-otragh-toast="error"
              className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-2xl flex items-start gap-2.5 animate-shake"
            >
              <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 shrink-0" />
              <div className="leading-relaxed font-semibold">{error}</div>
            </div>
          )}

          {success && (
            <div
              role="status"
              aria-live="polite"
              data-otragh-toast="success"
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3.5 rounded-2xl flex items-start gap-2.5 animate-fade-in"
            >
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-semibold">{success}</div>
            </div>
          )}

          {view === 'customer_otp' && otpStep === 2 ? (
            <form onSubmit={handleVerifyCustomerOtp} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center space-y-1.5">
                <div className="text-[11px] text-slate-500 font-medium">کد ۶ رقمی ارسال‌شده را وارد کنید:</div>
                <div className="flex items-center justify-center">
                  <span
                    dir="ltr"
                    className="text-xs sm:text-sm font-mono font-black text-slate-800 tracking-wider inline-block px-2.5 py-1 rounded-lg bg-white border border-slate-200/90 shadow-2xs select-all"
                    style={{ unicodeBidi: 'isolate' }}
                  >
                    {formatMaskedPhoneNumber(maskedDestination || otpPhone)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-right" dir="rtl">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>کد تأیید ۶ رقمی: </span>
                </label>
                <input
                  type="text"
                  required
                  name="one-time-code"
                  id="customer-otp"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  maxLength={6}
                  value={userOtpInput}
                  onChange={(e) => setUserOtpInput(convertPersianDigitsToEnglish(e.target.value).replace(/\D/g, '').slice(0, 6))}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-3 px-3 text-center text-lg outline-none transition-all font-mono font-black tracking-widest"
                  placeholder="— — — — — —"
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                <span>زمان باقی‌مانده:</span>
                <span className="font-mono font-bold text-brand-primary">
                  {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                </span>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full bg-brand-primary hover:bg-orange-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2"
              >
                تأیید و ورود به حساب
              </button>

              <div className="flex items-center justify-between pt-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setView(otpPurpose === 'register' ? 'signup' : 'signin');
                    setOtpStep(1);
                    setChallengeId(null);
                    setError('');
                    setSuccess('');
                  }}
                  className="text-slate-500 hover:text-slate-800 font-bold bg-transparent border-none cursor-pointer"
                >
                  بازگشت
                </button>

                <button
                  type="button"
                  disabled={timer > 0 || busy}
                  onClick={handleResendCustomerOtp}
                  className="text-brand-primary disabled:text-slate-400 font-bold bg-transparent border-none cursor-pointer"
                >
                  ارسال مجدد کد
                </button>
              </div>
            </form>
          ) : view === 'admin_forgot' ? (
            <form onSubmit={handleAdminForgotRequest} className="space-y-4">
              <div className="space-y-1.5 text-right" dir="rtl">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>نام کاربری مدیریت:</span>
                </label>
                <input
                  type="text"
                  required
                  value={adminResetUsername}
                  onChange={(e) => setAdminResetUsername(convertPersianDigitsToEnglish(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                  placeholder="admin"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full bg-brand-primary hover:bg-orange-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl transition-all text-xs border-none cursor-pointer"
              >
                ارسال کد بازیابی
              </button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setView('signin');
                    setError('');
                    setSuccess('');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 bg-transparent border-none cursor-pointer"
                >
                  بازگشت به ورود
                </button>
              </div>
            </form>
          ) : view === 'admin_forgot_verify' ? (
            <form onSubmit={handleAdminForgotReset} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center space-y-1.5">
                <div className="text-[11px] text-slate-500 font-medium">
                  اگر حساب واجد شرایط باشد، کد تأیید به شماره ثبت‌شده ارسال می‌شود. در صورت دریافت کد، آن را وارد کنید.
                </div>
              </div>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={6}
                value={adminResetCode}
                onChange={(e) => setAdminResetCode(convertPersianDigitsToEnglish(e.target.value).replace(/\D/g, '').slice(0, 6))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-3 text-center text-lg outline-none font-mono font-black tracking-widest"
                placeholder="— — — — — —"
              />
              <input
                type="password"
                required
                value={adminNewPassword}
                onChange={(e) => setAdminNewPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none text-right"
                placeholder="رمز عبور جدید"
              />
              <input
                type="password"
                required
                value={adminNewPasswordConfirm}
                onChange={(e) => setAdminNewPasswordConfirm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none text-right"
                placeholder="تکرار رمز عبور جدید"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full bg-brand-primary hover:bg-orange-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-xs border-none cursor-pointer"
              >
                ذخیره رمز جدید
              </button>
            </form>
          ) : view === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5 text-right" dir="rtl">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>شماره همراه:</span>
                </label>
                <input
                  ref={usernameInputRef}
                  type="text"
                  inputMode="text"
                  required
                  autoComplete="username"
                  name="username"
                  value={username}
                  onPaste={() => {
                    adminLastInputSourceRef.current = 'paste';
                  }}
                  onChange={(e) => {
                    const rawVal = e.target.value;
                    const converted = normalizeLoginIdentifierInput(rawVal);
                    setUsername(converted);
                    const isTrigger = isAdminLoginTrigger(rawVal);
                    setAdminMode(isTrigger);
                    if (!isTrigger) {
                      setPassword('');
                      if (adminAutoLoginTimerRef.current) {
                        clearTimeout(adminAutoLoginTimerRef.current);
                        adminAutoLoginTimerRef.current = null;
                      }
                    }
                    setError('');
                    setSuccess('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                  placeholder="مثال: 09117400281"
                />
              </div>

              {adminMode && (
                <div className="space-y-1.5 text-right" dir="rtl">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>رمز عبور مدیریت:</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setView('admin_forgot');
                        setAdminResetUsername(ADMIN_LOGIN_USERNAME);
                        setError('');
                        setSuccess('');
                      }}
                      className="text-[10px] text-brand-primary hover:underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      رمز عبور را فراموش کرده‌اید؟
                    </button>
                  </div>

                  <div className="relative">
                    {/* Firefox can auto-fill a saved admin password here without firing
                        change events, which used to submit stale/empty state while the field
                        looked filled. The operator types the admin password instead. */}
                    <input
                      ref={passwordInputRef}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="off"
                      name="password"
                      value={password}
                      onPaste={() => {
                        adminLastInputSourceRef.current = 'paste';
                      }}
                      onChange={(e) => {
                        const nativeEvent = e.nativeEvent as InputEvent | undefined;
                        const isPasteEvent = nativeEvent?.inputType === 'insertFromPaste' || nativeEvent?.inputType === 'insertReplacementText';
                        const isBulkInsert = (e.target.value.length - password.length) > 2;
                        if (isPasteEvent || isBulkInsert) {
                          adminLastInputSourceRef.current = 'paste';
                        } else {
                          adminLastInputSourceRef.current = 'type';
                        }
                        setPassword(e.target.value);
                        setError('');
                        setSuccess('');
                      }}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 pr-3 pl-10 text-base md:text-xs outline-none transition-all font-mono text-right"
                      placeholder="رمز عبور مدیریت"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-none cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {!adminMode && (
                <div className="bg-slate-50 p-3 text-[11px] text-slate-600 leading-relaxed">
                  ورود مشتریان فقط با کد تأیید ۶ رقمی پیامکی انجام می‌شود
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full bg-brand-primary hover:bg-orange-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                {!adminMode ? (
                  <>
                    <Smartphone className="w-4 h-4" />
                    دریافت کد تأیید و ادامه
                  </>
                ) : (
                  'ورود به حساب کاربری'
                )}
              </button>

              <div className="text-center pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setView('signup');
                    setError('');
                    setSuccess('');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-brand-primary bg-transparent border-none cursor-pointer transition-all"
                >
                  هنوز ثبت‌نام نکرده‌اید؟ <span className="text-brand-primary underline">عضویت و ثبت‌نام جدید</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div className="space-y-1 text-right" dir="rtl">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>نام و نام خانوادگی: </span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-bold text-right"
                  placeholder="مثال: سینا الطافی"
                />
              </div>

              <div className="space-y-1 text-right" dir="rtl">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>شماره همراه: </span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(convertPersianDigitsToEnglish(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                  placeholder="مثال: 09117400281"
                />
              </div>

              <div className="space-y-1 text-right" dir="rtl">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>آدرس تحویل سفارش:</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2 px-3 text-base md:text-xs outline-none transition-all text-right resize-none"
                  placeholder="مثال: خیابان، کوچه، پلاک، واحد"
                />
              </div>

              <div className="bg-slate-50 text-[11px] text-slate-600 leading-relaxed">
                پس از ثبت مشخصات، یک کد تأیید ۶ رقمی پیامک می‌شود. اگر این شماره قبلاً توسط فروشگاه ثبت شده باشد، به‌جای ساخت حساب تکراری به ورود یا فعال‌سازی همان مشتری هدایت می‌شوید.
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full bg-brand-primary hover:bg-orange-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                <Smartphone className="w-4 h-4" />
                دریافت کد تأیید و ادامه ثبت‌نام
              </button>

              <div className="text-center pt-3 border-t border-slate-100 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setView('signin');
                    setError('');
                    setSuccess('');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-brand-primary bg-transparent border-none cursor-pointer transition-all"
                >
                  قبلاً ثبت‌نام کرده‌اید؟ <span className="text-brand-primary underline">ورود به حساب کاربری</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
