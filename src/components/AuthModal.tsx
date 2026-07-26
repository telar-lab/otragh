import React, { useState, useEffect } from 'react';
import { User, Customer, Order, StoreSettings } from '../types';
import { Shield, User as UserIcon, Lock, MapPin, Phone, Eye, EyeOff, X, Sparkles, Smartphone } from 'lucide-react';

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
  orders,
  setOrders,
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
    const inputVal = username.trim().toLowerCase();
    
    // Find user by phone, name or username
    const user = users.find(u => {
      const uPhone = (u.phone || '').trim();
      const uName = (u.name || '').trim().toLowerCase();
      const uUsername = (u.username || '').trim().toLowerCase();
      return uPhone === username.trim() || uName === inputVal || uUsername === inputVal;
    });

    if (!user) {
      setError('حسابی با این مشخصات یافت نشد.');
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
      if (customerInfo) {
        userCopy.membershipCode = customerInfo.membershipCode;
        userCopy.customerCode = customerInfo.customerCode;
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
      if (customerInfo) {
        userCopy.membershipCode = customerInfo.membershipCode;
        userCopy.customerCode = customerInfo.customerCode;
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
      setError('شماره همراه وارد شده نامعتبر است. نمونه صحیح: 09123456789');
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
      customerCode: codeStr,
      password: codeStr,
      role: 'customer',
      createdByAdmin: false
    };

    // Add to customers database in localStorage
    const newCustomerData: Customer = {
      id: newUserId,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      loyaltyPoints: 10, // 10 points signup bonus!
      joinDate: '۱۴۰۵/۰۴/۲۴',
      totalOrders: 0,
      totalSpent: 0,
      membershipCode: codeStr,
      customerCode: codeStr
    };

    const nextCustomers = [...customersList, newCustomerData];
    localStorage.setItem('pachini_customers', JSON.stringify(nextCustomers));
    if (setCustomers) {
      setCustomers(nextCustomers);
    }

    // Now cascade to update orders so their past orders are visible to them online!
    let ordersList: Order[] = [];
    if (orders) {
      ordersList = [...orders];
    } else {
      const savedOrdersStr = localStorage.getItem('beryoon_orders');
      if (savedOrdersStr) {
        try { ordersList = JSON.parse(savedOrdersStr); } catch (e) {}
      }
    }
    
    const nextOrders = ordersList.map((o: Order) => {
      if (o.customerPhone === phone.trim()) {
        return {
          ...o,
          customerId: newUser.id,
          customerName: newUser.name,
          customerPhone: newUser.phone,
          customerAddress: newUser.address || o.customerAddress
        };
      }
      return o;
    });
    localStorage.setItem('beryoon_orders', JSON.stringify(nextOrders));
    if (setOrders) {
      setOrders(nextOrders);
    }

    // Save user to localStorage (with their generated/copied codes)
    const updatedUsers = [...users, newUser];
    localStorage.setItem('pachini_users', JSON.stringify(updatedUsers));

    setSuccess(`ثبت‌نام شما با موفقیت انجام شد!
کد اشتراک شما: ${codeStr}
این کد، رمز ورود شما به حساب کاربری است. آن را نزد خود نگه دارید.`);

    setTimeout(() => {
      onSuccess(newUser);
      resetForm();
      onClose();
    }, 3000);
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-[999]" 
      style={{ direction: 'rtl' }}
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl rounded-b-none sm:rounded-b-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] sm:max-h-none overflow-hidden border border-slate-150 grid grid-cols-1 md:grid-cols-2 relative animate-fade-in">
        
        {/* Right side: food/brand gradient with image (hidden on mobile) */}
        <div className="hidden md:flex flex-col justify-between p-8 text-white relative overflow-hidden min-h-[500px]">
          {/* Background image */}
          <img 
            src="https://images.unsplash.com/photo-1598103442097-8b74394b98c6?auto=format&fit=crop&w=600&q=80" 
            alt="بریونی زغالی داغ" 
            className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          {/* Brand Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-brand-primary/50 mix-blend-multiply"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-brand-primary/15 via-transparent to-slate-950"></div>
          
          <div className="relative z-10 flex flex-col items-center justify-center h-full text-center space-y-6 my-auto">
            <div className="p-3 bg-white/10 backdrop-blur-md rounded-full shadow-lg border border-white/20">
              <Sparkles className="w-10 h-10 text-white animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h4 className="font-black text-xl leading-relaxed text-white">بریونی زغالی اتراق ساری</h4>
              <p className="text-xs text-slate-100 font-extrabold leading-relaxed max-w-xs">
                طعم اصیل و لذت‌بخش بریونی بریان‌شده روی زغال طبیعی زنده درختان جنگلی! 🔥
              </p>
            </div>

            <div className="bg-slate-950/60 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-[11px] leading-relaxed max-w-xs text-right space-y-2 shadow-sm">
              <p className="font-black text-white flex items-center gap-1">
                <span>🎁</span>
                <span>مزایای عضویت در باشگاه مشتریان:</span>
              </p>
              <ul className="space-y-1 text-slate-200 list-inside text-[10px]">
                <li className="flex items-center gap-1">
                  <span className="text-brand-light">•</span>
                  <span>کسب امتیاز در هر خرید و دریافت تخفیف نقدی</span>
                </li>
                <li className="flex items-center gap-1">
                  <span className="text-brand-light">•</span>
                  <span>ثبت آدرس‌های متعدد برای ارسال سریع با پیک</span>
                </li>
                <li className="flex items-center gap-1">
                  <span className="text-brand-light">•</span>
                  <span>دسترسی به تخفیف‌های ویژه و کدهای پروموشن</span>
                </li>
              </ul>
            </div>
          </div>
          
          <div className="relative z-10 text-center text-[10px] text-slate-200 font-semibold bg-slate-950/40 py-1 px-3 rounded-full mx-auto backdrop-blur-xs">
            بریونی زغالی اتراق ساری - کیفیت، اصالت و سرعت
          </div>
        </div>

        {/* Left side: Form (visible on both mobile and desktop) */}
        <div className="flex flex-col relative w-full">
          
          {/* Close Button */}
          <button 
            onClick={handleClose}
            className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer z-10 border-none bg-transparent"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Top brand accent for mobile view */}
          <div className="bg-brand-primary p-6 text-white text-center relative overflow-hidden md:hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-xl -mr-10 -mt-10"></div>
            <Sparkles className="w-8 h-8 mx-auto mb-2 text-white animate-pulse" />
            <h3 className="font-black text-lg">
              {mode === 'signin' ? 'ورود به حساب کاربری' : 'ثبت‌نام و عضویت سریع'}
            </h3>
            <p className="text-[11px] text-white/80 mt-1">
              {mode === 'signin' 
                ? 'خوش آمدید! لطفا اطلاعات کاربری خود را جهت ورود ثبت نمایید.' 
                : 'با عضویت سریع، تخفیف‌ها و جوایز ویژه اتراق را دریافت کنید.'}
            </p>
          </div>

          {/* Desktop Title Header */}
          <div className="hidden md:block p-6 pb-2 text-right">
            <h3 className="font-black text-lg text-slate-900 border-r-4 border-brand-primary pr-2">
              {mode === 'signin' ? 'ورود به حساب کاربری' : 'ثبت‌نام و عضویت سریع'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">
              {mode === 'signin' 
                ? 'خوش آمدید! لطفا نام کاربری یا شماره همراه خود را جهت ورود وارد نمایید.' 
                : 'با ثبت‌نام در سامانه، به خانواده مشتریان وفادار اتراق بپیوندید.'}
            </p>
          </div>

          <div className="p-6 space-y-4 max-h-[75vh] md:max-h-[60vh] overflow-y-auto">
            {error && (
              <div className="bg-red-50 text-red-700 text-[11px] font-bold p-3 rounded-xl border border-red-150 text-center animate-shake">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-emerald-50 text-emerald-700 text-[11px] font-bold p-3 rounded-xl border border-emerald-150 text-center flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                {success}
              </div>
            )}

            {mode === 'signin' ? (
              otpMode ? (
                otpStep === 1 ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div className="space-y-1.5 text-right">
                      <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        شماره موبایل: *
                      </label>
                      <input
                        type="tel"
                        required
                        autoComplete="tel"
                        name="otpPhone"
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                        placeholder="مثال: 09123456789"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-xs rounded-xl shadow-lg shadow-brand-primary/10 cursor-pointer transition-all active:scale-[0.98] mt-4 border-none"
                    >
                      ارسال کد
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOtpMode(false);
                        setError('');
                        setSuccess('');
                      }}
                      className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl cursor-pointer transition-all active:scale-[0.98] mt-2 border-none"
                    >
                      ورود با رمز عبور (کد اشتراک)
                    </button>

                    <div className="text-center pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => { setMode('signup'); setError(''); }}
                        className="text-xs text-brand-primary hover:text-brand-primary-hover font-extrabold transition-all cursor-pointer border-none bg-transparent"
                      >
                        هنوز حساب کاربری ندارید؟ ثبت‌نام و عضویت سریع
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div className="bg-slate-50 p-3 rounded-2xl text-[11px] text-slate-650 leading-relaxed text-right space-y-1 border border-slate-100">
                      <p>کد تایید ۴ رقمی به شماره همراه <strong>{otpPhone}</strong> ارسال شد.</p>
                    </div>

                    <div className="space-y-1.5 text-right">
                      <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        کد ۴ رقمی ورود: *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        disabled={timer <= 0}
                        value={userOtpInput}
                        onChange={(e) => setUserOtpInput(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-center text-base md:text-sm tracking-widest outline-none transition-all font-bold disabled:opacity-50"
                        placeholder="----"
                      />
                    </div>

                    {timer > 0 ? (
                      <div className="text-right flex justify-between items-center px-1 text-[11px] text-slate-500 font-bold">
                        <span className="flex items-center gap-1">⏱️ زمان باقی‌مانده:</span>
                        <span className="font-mono text-brand-primary">
                          {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
                        </span>
                      </div>
                    ) : (
                      <div className="text-right space-y-2">
                        <p className="text-[11px] font-bold text-red-600">❌ کد منقضی شد</p>
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl cursor-pointer transition-all active:scale-[0.98] border-none"
                        >
                          🔄 ارسال مجدد کد
                        </button>
                      </div>
                    )}

                    {timer > 0 && (
                      <button
                        type="submit"
                        className="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-xs rounded-xl shadow-lg shadow-brand-primary/10 cursor-pointer transition-all active:scale-[0.98] mt-4 border-none"
                      >
                        تایید و ورود به حساب
                      </button>
                    )}

                    <div className="text-center pt-3 border-t border-slate-100 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep(1);
                          setGeneratedOtp(null);
                          setUserOtpInput('');
                          setError('');
                          setSuccess('');
                        }}
                        className="text-xs text-slate-500 hover:text-slate-850 font-bold transition-all cursor-pointer border-none bg-transparent"
                      >
                        تغییر شماره موبایل
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5 text-right">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                      شماره همراه یا نام کاربری: *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username tel"
                      name="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-medium text-right"
                      placeholder="مثال: محمد گلی یا 09119561327"
                    />
                  </div>

                  <div className="space-y-1.5 text-right">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      رمز ورود (کد اشتراک): *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        name="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 pr-3 pl-10 text-base md:text-xs outline-none transition-all font-mono text-right"
                        placeholder="رمز ورود شما"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute left-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer border-none bg-transparent"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-xs rounded-xl shadow-lg shadow-brand-primary/10 cursor-pointer transition-all active:scale-[0.98] mt-4 border-none"
                  >
                    ورود ایمن به حساب
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOtpMode(true);
                      setOtpStep(1);
                      setError('');
                      setSuccess('');
                    }}
                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl cursor-pointer transition-all active:scale-[0.98] mt-2 border-none"
                  >
                    ورود با رمز یکبار مصرف
                  </button>
                  
                  <div className="text-center pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => { setMode('signup'); setError(''); }}
                      className="text-xs text-brand-primary hover:text-brand-primary-hover font-extrabold transition-all cursor-pointer border-none bg-transparent"
                    >
                      هنوز حساب کاربری ندارید؟ ثبت‌نام و عضویت سریع
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-1.5 text-right">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    نام و نام خانوادگی: *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-medium text-right"
                    placeholder="مثال: محمد گلی"
                  />
                </div>

                <div className="space-y-1.5 text-right">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    شماره همراه: *
                  </label>
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    name="phone"
                    value={phone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhone(val);
                      if (val.length >= 10) {
                        const match = getSavedCustomers().find((c: Customer) => c.phone === val);
                        if (match) {
                          if (!name) setName(match.name);
                          if (!address && match.address) setAddress(match.address);
                        }
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-base md:text-xs outline-none transition-all font-mono text-right"
                    placeholder="مثال: 09123456789"
                  />
                </div>

                {(() => {
                  const match = phone.length >= 10 ? getSavedCustomers().find((c: Customer) => c.phone === phone) : null;
                  if (match) {
                    return (
                      <div className="bg-sky-50 text-sky-800 border border-sky-100 p-3 rounded-2xl text-[10px] leading-relaxed animate-fade-in text-right">
                        ✨ <strong>سابقه خرید قبلی با این شماره همراه یافت شد!</strong>
                        <p className="mt-1">سیستم شما را با نام <strong>«{match.name}»</strong> شناسایی کرد. با تکمیل ثبت‌نام، تمام سفارشات قبلی و سوابق شما به این حساب آنلاین منتقل خواهد شد.</p>
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="space-y-1.5 text-right">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    آدرس دقیق پیش‌فرض جهت تحویل سفارش (اختیاری):
                  </label>
                  <textarea
                    autoComplete="street-address"
                    name="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2 px-3 text-base md:text-xs outline-none transition-all leading-relaxed text-right"
                    placeholder="ساری، میدان ساعت، خیابان..."
                    rows={2}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-xs rounded-xl shadow-lg shadow-brand-primary/10 cursor-pointer transition-all active:scale-[0.98] mt-4 border-none"
                >
                  ثبت نام و عضویت سریع
                </button>

                <div className="text-center pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => { setMode('signin'); setError(''); }}
                    className="text-xs text-brand-primary hover:text-brand-primary-hover font-extrabold transition-all cursor-pointer border-none bg-transparent"
                  >
                    قبلاً ثبت‌نام کرده‌اید؟ ورود به حساب کاربری
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="bg-slate-50 p-4 border-t border-slate-100 text-center text-[10px] text-slate-400 rounded-b-3xl mt-auto">
            کلیه اطلاعات در حافظه محلی مرورگر (Local Storage) ذخیره می‌شوند.
          </div>
        </div>
      </div>
      {smsToast && (
        <div className="fixed top-4 left-4 z-[9999] bg-slate-900 text-white rounded-2xl shadow-2xl p-4 border border-slate-800 flex items-start gap-3 max-w-sm" style={{ direction: 'rtl' }}>
          <div className="p-2 bg-orange-500/20 text-orange-400 rounded-xl shrink-0">
            <Smartphone className="w-5 h-5 animate-pulse" />
          </div>
          <div className="space-y-1.5 flex-1 text-right">
            <div className="flex justify-between items-center gap-2">
              <span className="font-extrabold text-[10px] text-orange-400 bg-orange-950/40 px-2 py-0.5 rounded-md">✉️ مخابره پیامک زنده (شبیه‌ساز)</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-mono text-slate-400 shrink-0">{smsToast.phone}</span>
                <button 
                  onClick={() => setSmsToast(null)} 
                  className="p-0.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors cursor-pointer border-none bg-transparent flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-[10px] text-slate-200 leading-relaxed font-semibold whitespace-pre-wrap">{smsToast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
};
