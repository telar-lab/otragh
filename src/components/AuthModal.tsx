import React, { useState, useEffect } from 'react';
import { User, Customer, Order, StoreSettings } from '../types';
import { Lock, MapPin, Phone, Eye, EyeOff, X, Sparkles, Smartphone, User as UserIcon } from 'lucide-react';
import logoImage from '../assets/images/otragh.jpg';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  customers?: Customer[];
  setCustomers?: React.Dispatch<React.SetStateAction<Customer[]>>;
  orders?: Order[];
  setOrders?: React.Dispatch<React.SetStateAction<Order[]>>;
  settings?: StoreSettings;
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess,
  customers,
  setCustomers,
  settings
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  
  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotMsg, setShowForgotMsg] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // OTP Login states
  const [otpMode, setOtpMode] = useState(false);
  const [otpStep, setOtpStep] = useState<1 | 2>(1);
  const [otpPhone, setOtpPhone] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [userOtpInput, setUserOtpInput] = useState('');
  const [timer, setTimer] = useState(120);
  const [otpUser, setOtpUser] = useState<User | null>(null);

  // SMS Notification Simulation Toast state
  const [smsToast, setSmsToast] = useState<{ phone: string; message: string } | null>(null);

  // Auto-dismiss the live simulated SMS modal toast after 5 seconds
  useEffect(() => {
    if (smsToast) {
      const t = setTimeout(() => {
        setSmsToast(null);
      }, 5000);
      return () => clearTimeout(t);
    }
  }, [smsToast]);

  // Countdown timer for OTP
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;
    if (otpMode && otpStep === 2 && timer > 0) {
      intervalId = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [otpMode, otpStep, timer]);

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setName('');
    setPhone('');
    setAddress('');
    setError('');
    setSuccess('');
    setMode('signin');
    setOtpMode(false);
    setOtpStep(1);
    setOtpPhone('');
    setGeneratedOtp(null);
    setUserOtpInput('');
    setTimer(120);
    setOtpUser(null);
    setSmsToast(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  // Retrieve existing users from localStorage
  const getSavedUsers = (): User[] => {
    const saved = localStorage.getItem('pachini_users') || localStorage.getItem('beryoon_users');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    // Default admin user if none exists
    const defaultUsers: User[] = [
      {
        id: 'u-admin',
        username: 'admin',
        name: 'مدیریت اتراق',
        phone: '09117400281',
        address: 'ساری، خیابان مهدیه ، قبل از چهار راه',
        password: '1234',
        role: 'admin'
      }
    ];
    localStorage.setItem('pachini_users', JSON.stringify(defaultUsers));
    return defaultUsers;
  };

  const getSavedCustomers = (): Customer[] => {
    if (customers && customers.length > 0) return customers;
    const saved = localStorage.getItem('pachini_customers') || localStorage.getItem('beryoon_customers');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username || !password) {
      setError('لطفاً همه فیلدهای ستاره‌دار را تکمیل کنید.');
      return;
    }

    const users = getSavedUsers();
    const inputVal = username.trim();
    
    // Find user by phone number (or admin username for admin access)
    const user = users.find(u => {
      const uPhone = (u.phone || '').trim();
      const uUsername = (u.username || '').trim().toLowerCase();
      if (inputVal.toLowerCase() === 'admin' || (u.role === 'admin' && uUsername === inputVal.toLowerCase())) {
        return true;
      }
      return uPhone === inputVal;
    });

    if (!user) {
      setError('حسابی با این شماره همراه یافت نشد.');
      return;
    }

    if (user.password !== password.trim()) {
      setError('رمز ورود اشتباه است. رمز ورود شما کد اشتراکتان است.');
      return;
    }

    // Attach membership and customer codes if available in the customer DB
    const userCopy = { ...user };
    if (userCopy.role === 'customer') {
      const customersList = getSavedCustomers();
      const customerInfo = customersList.find(c => c.phone === userCopy.phone || c.id === userCopy.id);
      const code = customerInfo?.membershipCode || customerInfo?.customerCode || userCopy.membershipCode || userCopy.customerCode;
      if (code) {
        userCopy.membershipCode = code;
        userCopy.customerCode = code;
      }
    }

    setSuccess(`خوش آمدید، جناب ${userCopy.name}!`);
    setTimeout(() => {
      onSuccess(userCopy);
      resetForm();
      onClose();
    }, 1000);
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const phoneInput = otpPhone.trim();
    if (!phoneInput) {
      setError('لطفاً شماره موبایل خود را وارد کنید.');
      return;
    }

    const users = getSavedUsers();
    const foundUser = users.find(u => (u.phone || '').trim() === phoneInput);

    if (!foundUser) {
      setError('کاربری با این شماره موبایل در سیستم یافت نشد.');
      return;
    }

    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(code);
    setOtpUser(foundUser);
    setTimer(120);
    setOtpStep(2);
    setUserOtpInput('');

    setSmsToast({
      phone: phoneInput,
      message: `کد ورود شما: ${code}`
    });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (timer <= 0) {
      setError('کد ورود منقضی شده است. لطفا مجددا ارسال کنید.');
      return;
    }

    if (userOtpInput.trim() !== generatedOtp) {
      setError('کد وارد شده اشتباه است.');
      return;
    }

    if (!otpUser) {
      setError('خطایی رخ داده است. لطفا دوباره تلاش کنید.');
      return;
    }

    const userCopy = { ...otpUser };
    if (userCopy.role === 'customer') {
      const customersList = getSavedCustomers();
      const customerInfo = customersList.find(c => c.phone === userCopy.phone || c.id === userCopy.id);
      const code = customerInfo?.membershipCode || customerInfo?.customerCode || userCopy.membershipCode || userCopy.customerCode;
      if (code) {
        userCopy.membershipCode = code;
        userCopy.customerCode = code;
      }
    }

    setSuccess(`خوش آمدید، جناب ${userCopy.name}!`);
    setTimeout(() => {
      onSuccess(userCopy);
      resetForm();
      onClose();
    }, 1000);
  };

  const handleResendOtp = () => {
    setError('');
    setSuccess('');
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(code);
    setTimer(120);
    setUserOtpInput('');

    setSmsToast({
      phone: otpPhone.trim(),
      message: `کد ورود شما: ${code}`
    });
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name || !phone) {
      setError('لطفاً فیلدهای ضروری ستاره‌دار را تکمیل کنید.');
      return;
    }

    // Phone validation (simple iranian mobile check)
    if (!/^09\d{9}$/.test(phone.trim())) {
      setError('شماره همراه وارد شده نامعتبر است. نمونه صحیح: 09117400281');
      return;
    }

    const users = getSavedUsers();
    
    // Check duplication in pachini_users
    const existingUser = users.find(u => u.phone === phone.trim());

    if (existingUser) {
      if (existingUser.createdByAdmin === true) {
        setError('شما قبلاً توسط فروشگاه ثبت شده‌اید. می‌توانید با شماره موبایل و کد اشتراک خود وارد شوید.');
        setTimeout(() => {
          resetForm();
          onClose();
        }, 3000);
        return;
      } else {
        setError('این شماره موبایل قبلاً ثبت‌نام کرده است.');
        return;
      }
    }

    const customersList = getSavedCustomers();
    
    // Generate new membership/customer code sequentially
    let nextCodeNum = 1001;
    const storedCounter = localStorage.getItem('beryoon_next_customer_code');
    if (storedCounter) {
      nextCodeNum = parseInt(storedCounter, 10);
    } else {
      const maxCode = customersList.reduce((max, c: Customer) => {
        const num = parseInt(c.customerCode || c.membershipCode || '0', 10);
        return num > max ? num : max;
      }, 1000);
      nextCodeNum = maxCode + 1;
    }
    localStorage.setItem('beryoon_next_customer_code', String(nextCodeNum + 1));

    const codeStr = String(nextCodeNum);

    const newUserId = `u-${Date.now()}`;
    const newUser: User = {
      id: newUserId,
      username: phone.trim(),
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      membershipCode: codeStr,
      customerCode: codeStr,
      password: codeStr,
      role: 'customer'
    };

    // Save user to pachini_users
    const updatedUsers = [...users, newUser];
    localStorage.setItem('pachini_users', JSON.stringify(updatedUsers));

    // Save customer record to customers state & localStorage
    const newCustomer: Customer = {
      id: newUserId,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim() || 'ثبت نشده',
      joinDate: new Date().toLocaleDateString('fa-IR'),
      totalOrders: 0,
      totalSpent: 0,
      membershipCode: codeStr,
      customerCode: codeStr
    };

    if (setCustomers) {
      setCustomers(prev => [...prev, newCustomer]);
    } else {
      const updatedCustomers = [...customersList, newCustomer];
      localStorage.setItem('pachini_customers', JSON.stringify(updatedCustomers));
    }

    setSuccess(`حساب شما با موفقیت ساخته شد! کد اشتراک شما: ${codeStr}`);
    setTimeout(() => {
      onSuccess(newUser);
      resetForm();
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in no-print">
      {/* Simulated Live SMS Toast Notification */}
      {smsToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 border-2 border-brand-primary text-white p-4 rounded-2xl shadow-2xl max-w-sm w-full animate-bounce">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-brand-primary animate-pulse" />
              <span className="text-xs font-bold text-slate-200">پیامک شبیه‌سازی شده دریافت شد</span>
            </div>
            <button
              onClick={() => setSmsToast(null)}
              className="text-slate-400 hover:text-white text-xs p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p dir="rtl" className="text-[11px] text-slate-300 font-mono text-right leading-relaxed">
            {smsToast.message}
          </p>
          <div dir="ltr" className="mt-2 text-[9px] text-slate-500 text-left font-mono">
            شماره دریافت‌کننده: {smsToast.phone}
          </div>
        </div>
      )}

      <div dir="rtl" className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header - Clean Minimalist Style with Otrag Logo */}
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
            {settings?.name || 'بریونی اتراق'}
          </h2>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Contextual Title */}
          <div className="text-center">
            <h3 className="text-sm font-extrabold text-slate-800">
              {otpMode
                ? 'ورود با کد تایید یکبارمصرف'
                : mode === 'signin'
                ? 'ورود به حساب کاربری'
                : 'عضویت و ثبت نام در اتراق'}
            </h3>
            {otpMode ? (
              <p className="text-[11px] text-slate-500 mt-1">
                کد تایید ۴ رقمی به شماره همراه شما پیامک خواهد شد.
              </p>
            ) : null}
          </div>

          {/* Feedback Messages */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-2xl flex items-start gap-2.5 animate-shake">
              <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 shrink-0" />
              <div className="leading-relaxed font-semibold">{error}</div>
            </div>
          )}

          {success && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3.5 rounded-2xl flex items-start gap-2.5 animate-fade-in">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-semibold">{success}</div>
            </div>
          )}

          {/* OTP Mode Form */}
          {otpMode ? (
            otpStep === 1 ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5 text-right" dir="rtl">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>شماره همراه:</span>
                  </label>
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                    placeholder="مثال: 09117400281"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-brand-primary hover:bg-orange-700 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2 mt-2"
                >
                  <Smartphone className="w-4 h-4" />
                  ارسال کد تایید یکبارمصرف
                </button>

                <div className="text-center pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpMode(false);
                      setMode('signin');
                      setError('');
                      setSuccess('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 bg-transparent border-none cursor-pointer transition-all"
                  >
                    بازگشت به ورود با رمز عبور
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center space-y-1">
                  <div className="text-[11px] text-slate-500">کد ۴ رقمی ارسال شده به شماره زیر را وارد کنید:</div>
                  <div className="text-xs font-mono font-bold text-slate-800">{otpPhone}</div>
                </div>

                <div className="space-y-1.5 text-right" dir="rtl">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>کد تایید ۴ رقمی: *</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={userOtpInput}
                    onChange={(e) => setUserOtpInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-3 px-3 text-center text-lg outline-none transition-all font-mono font-black tracking-widest"
                    placeholder="— — — —"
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
                  className="w-full bg-brand-primary hover:bg-orange-700 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2"
                >
                  تایید و ورود به حساب
                </button>

                <div className="flex items-center justify-between pt-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setOtpStep(1)}
                    className="text-slate-500 hover:text-slate-800 font-bold bg-transparent border-none cursor-pointer"
                  >
                    اصلاح شماره موبایل
                  </button>

                  <button
                    type="button"
                    disabled={timer > 0}
                    onClick={handleResendOtp}
                    className="text-brand-primary disabled:text-slate-400 font-bold bg-transparent border-none cursor-pointer"
                  >
                    ارسال مجدد کد
                  </button>
                </div>
              </form>
            )
          ) : (
            /* Password Mode Forms */
            mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-1.5 text-right" dir="rtl">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>شماره همراه:</span>
                  </label>
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    name="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                    placeholder="مثال: 09117400281"
                  />
                </div>

                <div className="space-y-1.5 text-right" dir="rtl">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>رمز عبور (کد اشتراک):</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotMsg(!showForgotMsg)}
                      className="text-[10px] text-brand-primary hover:underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      رمز عبور را فراموش کرده‌اید؟
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      name="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 pr-3 pl-10 text-base md:text-xs outline-none transition-all font-mono text-right"
                      placeholder="رمز عبور خود را وارد کنید"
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

                {showForgotMsg && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] p-3 rounded-xl leading-relaxed">
                    💡 رمز عبور پیش‌فرض شما همان <strong>کد اشتراک ۴ رقمی</strong> شماست. در صورت فراموشی یا عدم دسترسی، می‌توانید از دکمه «ورود سریع با کد یکبار مصرف پیامکی» زیر استفاده کنید.
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-brand-primary hover:bg-orange-700 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2 mt-2"
                >
                  ورود به حساب کاربری
                </button>

                <div className="pt-2 border-t border-slate-100 mt-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpMode(true);
                      setOtpStep(1);
                      setError('');
                      setSuccess('');
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl transition-all text-xs border-none cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Smartphone className="w-4 h-4 text-brand-primary" />
                    ورود سریع با کد یکبار مصرف (پیامک)
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setOtpMode(false);
                        setError('');
                        setSuccess('');
                      }}
                      className="text-xs font-bold text-slate-500 hover:text-brand-primary bg-transparent border-none cursor-pointer transition-all"
                    >
                      هنوز ثبت‌نام نکرده‌اید؟ <span className="text-brand-primary underline">عضویت و ثبت‌نام جدید</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* Sign Up Form */
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <div className="space-y-1 text-right" dir="rtl">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 justify-start text-right">
                    <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>نام و نام خانوادگی:</span>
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
                    <span>شماره همراه (شناسه ورود):</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2 px-3 text-base md:text-xs outline-none transition-all text-right resize-none"
                    placeholder="مثال: خیابان، کوچه، پلاک، واحد"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl text-[11px] text-slate-600 leading-relaxed">
                  💡 پس از ثبت‌نام، یک <strong>کد اشتراک اختصاصی</strong> برای شما صادر می‌شود که هم به عنوان کد تخفیف باشگاه مشتریان و هم به عنوان رمز عبور شما عمل خواهد کرد.
                </div>

                <button
                  type="submit"
                  className="w-full bg-brand-primary hover:bg-orange-700 text-white font-extrabold py-3 rounded-xl transition-all shadow-md shadow-brand-primary/20 text-xs border-none cursor-pointer flex items-center justify-center gap-2 mt-2"
                >
                  ثبت‌نام و دریافت کد اشتراک
                </button>

                <div className="text-center pt-3 border-t border-slate-100 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setOtpMode(false);
                      setError('');
                      setSuccess('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-brand-primary bg-transparent border-none cursor-pointer transition-all"
                  >
                    قبلاً ثبت‌نام کرده‌اید؟ <span className="text-brand-primary underline">ورود به حساب کاربری</span>
                  </button>
                </div>
              </form>
            )
          )}
        </div>
      </div>
    </div>
  );
};
