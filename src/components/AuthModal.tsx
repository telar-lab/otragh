import React, { useState } from 'react';
import { User, Customer, Order } from '../types';
import { Shield, User as UserIcon, Lock, MapPin, Phone, Eye, EyeOff, X, Sparkles } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  customers?: Customer[];
  setCustomers?: React.Dispatch<React.SetStateAction<Customer[]>>;
  orders?: Order[];
  setOrders?: React.Dispatch<React.SetStateAction<Order[]>>;
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess,
  customers,
  setCustomers,
  orders,
  setOrders
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  
  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isOpen) return null;

  // Retrieve existing users from localStorage
  const getSavedUsers = (): User[] => {
    const saved = localStorage.getItem('beryoon_users');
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
        address: 'ساری، دفتر مرکزی',
        password: '1234',
        role: 'admin'
      }
    ];
    localStorage.setItem('beryoon_users', JSON.stringify(defaultUsers));
    return defaultUsers;
  };

  const getSavedCustomers = (): Customer[] => {
    if (customers && customers.length > 0) return customers;
    const saved = localStorage.getItem('beryoon_customers');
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
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() || u.phone === username);

    if (!user) {
      setError('کاربری با این نام کاربری یا شماره همراه یافت نشد.');
      return;
    }

    if (user.password !== password) {
      setError('رمز عبور وارد شده نادرست است.');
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
      onClose();
    }, 1000);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username || !password || !name || !phone) {
      setError('لطفاً فیلدهای ضروری ستاره‌دار را تکمیل کنید.');
      return;
    }

    // Phone validation (simple iranian mobile check)
    if (!/^09\d{9}$/.test(phone)) {
      setError('شماره همراه وارد شده نامعتبر است. نمونه صحیح: 09123456789');
      return;
    }

    const users = getSavedUsers();
    
    // Check duplication
    const isDupUsername = users.some(u => u.username.toLowerCase() === username.toLowerCase());
    const isDupPhone = users.some(u => u.phone === phone);

    if (isDupUsername) {
      setError('این نام کاربری قبلاً ثبت شده است.');
      return;
    }

    if (isDupPhone) {
      setError('این شماره همراه قبلاً در سیستم ثبت شده است.');
      return;
    }

    const role: 'admin' | 'customer' = 'customer';

    const newUser: User = {
      id: `u-${Date.now()}`,
      username,
      name,
      phone,
      address,
      loyaltyPoints: 10, // 10 points signup bonus!
      password,
      role
    };

    let isMerged = false;

    // Also add to customers database in localStorage if it's a customer
    if (role === 'customer') {
      const customersList = getSavedCustomers();
      
      const existsIndex = customersList.findIndex((c: any) => c.phone === phone);
      if (existsIndex === -1) {
        // Generate new membership/customer code sequentially
        let nextCodeNum = 1001;
        const storedCounter = localStorage.getItem('beryoon_next_customer_code');
        if (storedCounter) {
          nextCodeNum = parseInt(storedCounter, 10);
        } else {
          const maxCode = customersList.reduce((max, c: any) => {
            const num = parseInt(c.customerCode || c.membershipCode || '0', 10);
            return num > max ? num : max;
          }, 1000);
          nextCodeNum = maxCode + 1;
        }
        localStorage.setItem('beryoon_next_customer_code', String(nextCodeNum + 1));

        const codeStr = String(nextCodeNum);
        newUser.membershipCode = codeStr;
        newUser.customerCode = codeStr;

        const newCustomerData = {
          id: newUser.id,
          name: newUser.name,
          phone: newUser.phone,
          address: newUser.address,
          loyaltyPoints: 10, // 10 points signup bonus!
          joinDate: '۱۴۰۵/۰۴/۲۴',
          totalOrders: 0,
          totalSpent: 0,
          membershipCode: codeStr,
          customerCode: codeStr
        };
        const nextCustomers = [...customersList, newCustomerData];
        localStorage.setItem('beryoon_customers', JSON.stringify(nextCustomers));
        if (setCustomers) {
          setCustomers(nextCustomers);
        }
      } else {
        isMerged = true;
        const existingCust = customersList[existsIndex];
        const oldId = existingCust.id;
        
        // Copy existing codes to user object
        newUser.membershipCode = existingCust.membershipCode;
        newUser.customerCode = existingCust.customerCode;

        // Update customer in list: map their ID to newUser.id, update name and address if provided
        const updatedCust = {
          ...existingCust,
          id: newUser.id, // match user ID
          name: newUser.name, // update to their registration name
          address: newUser.address || existingCust.address // use new address if provided, fallback to old
        };
        
        const nextCustomers = customersList.map((c: any) => c.id === oldId ? updatedCust : c);
        localStorage.setItem('beryoon_customers', JSON.stringify(nextCustomers));
        if (setCustomers) {
          setCustomers(nextCustomers);
        }

        // Now cascade to update orders so their past orders are visible to them online!
        let ordersList = [];
        if (orders) {
          ordersList = [...orders];
        } else {
          const savedOrdersStr = localStorage.getItem('beryoon_orders');
          if (savedOrdersStr) {
            try { ordersList = JSON.parse(savedOrdersStr); } catch (e) {}
          }
        }
        
        const nextOrders = ordersList.map((o: any) => {
          if (o.customerId === oldId || o.customerPhone === phone) {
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
      }
    }

    // Save user to localStorage (with their generated/copied codes)
    const updatedUsers = [...users, newUser];
    localStorage.setItem('beryoon_users', JSON.stringify(updatedUsers));

    if (isMerged) {
      setSuccess('ثبت‌نام شما با موفقیت انجام شد و سوابق خرید قبلی شما متصل گردید! 🎉');
    } else {
      setSuccess('حساب کاربری شما با موفقیت ایجاد شد! ۱۰ امتیاز هدیه عضویت به شما تعلق گرفت. 🎁');
    }

    setTimeout(() => {
      onSuccess(newUser);
      onClose();
    }, 1500);
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[999]" 
      style={{ direction: 'rtl' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-150 grid grid-cols-1 md:grid-cols-2 relative animate-fade-in">
        
        {/* Right side: food/brand gradient with image (hidden on mobile) */}
        <div className="hidden md:flex flex-col justify-between p-8 text-white relative overflow-hidden min-h-[500px]">
          {/* Background image */}
          <img 
            src="https://images.unsplash.com/photo-1598103442097-8b74394b98c6?auto=format&fit=crop&w=600&q=80" 
            alt="بریونی زغالی داغ" 
            className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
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
            onClick={onClose}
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
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-1.5 text-right">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    نام کاربری یا شماره همراه: *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-medium text-right"
                    placeholder="مثال: admin یا 09119561327"
                  />
                </div>

                <div className="space-y-1.5 text-right">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    رمز عبور: *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 pr-3 pl-10 text-xs outline-none transition-all font-mono text-right"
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
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 text-right">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                      نام کاربری انتخابی: *
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-medium text-right"
                      placeholder="فقط حروف انگلیسی یا اعداد"
                    />
                  </div>

                  <div className="space-y-1.5 text-right">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                      نام و نام خانوادگی: *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-medium text-right"
                      placeholder="مثال: محمد گلی"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 text-right">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      شماره همراه: *
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhone(val);
                        if (val.length >= 10) {
                          const match = getSavedCustomers().find((c: any) => c.phone === val);
                          if (match) {
                            if (!name) setName(match.name);
                            if (!address && match.address) setAddress(match.address);
                          }
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-mono text-right"
                      placeholder="مثال: 09119561327"
                    />
                  </div>

                  <div className="space-y-1.5 text-right">
                    <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1 justify-start">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      رمز عبور دلخواه: *
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-mono text-right"
                      placeholder="حداقل ۴ کاراکتر"
                    />
                  </div>
                </div>

                {(() => {
                  const match = phone.length >= 10 ? getSavedCustomers().find((c: any) => c.phone === phone) : null;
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
                    آدرس دقیق پیش‌فرض جهت تحویل سفارش:
                  </label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 rounded-xl py-2 px-3 text-xs outline-none transition-all leading-relaxed text-right"
                    placeholder="ساری، میدان ساعت، خیابان..."
                    rows={2}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-xs rounded-xl shadow-lg shadow-brand-primary/10 cursor-pointer transition-all active:scale-[0.98] mt-4 border-none"
                >
                  ثبت نام و ایجاد حساب کاربری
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
    </div>
  );
};
