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
    const saved = localStorage.getItem('pachini_users');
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
    localStorage.setItem('pachini_users', JSON.stringify(defaultUsers));
    return defaultUsers;
  };

  const getSavedCustomers = (): Customer[] => {
    if (customers && customers.length > 0) return customers;
    const saved = localStorage.getItem('pachini_customers');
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

    setSuccess(`خوش آمدید، جناب ${user.name}!`);
    setTimeout(() => {
      onSuccess(user);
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

    const updatedUsers = [...users, newUser];
    localStorage.setItem('pachini_users', JSON.stringify(updatedUsers));

    let isMerged = false;

    // Also add to customers database in localStorage if it's a customer
    if (role === 'customer') {
      const customersList = getSavedCustomers();
      
      const existsIndex = customersList.findIndex((c: any) => c.phone === phone);
      if (existsIndex === -1) {
        const newCustomerData = {
          id: newUser.id,
          name: newUser.name,
          phone: newUser.phone,
          address: newUser.address,
          loyaltyPoints: 10, // 10 points signup bonus!
          joinDate: '۱۴۰۵/۰۴/۲۴',
          totalOrders: 0,
          totalSpent: 0
        };
        const nextCustomers = [...customersList, newCustomerData];
        localStorage.setItem('pachini_customers', JSON.stringify(nextCustomers));
        if (setCustomers) {
          setCustomers(nextCustomers);
        }
      } else {
        isMerged = true;
        const existingCust = customersList[existsIndex];
        const oldId = existingCust.id;
        
        // Update customer in list: map their ID to newUser.id, update name and address if provided
        const updatedCust = {
          ...existingCust,
          id: newUser.id, // match user ID
          name: newUser.name, // update to their registration name
          address: newUser.address || existingCust.address // use new address if provided, fallback to old
        };
        
        const nextCustomers = customersList.map((c: any) => c.id === oldId ? updatedCust : c);
        localStorage.setItem('pachini_customers', JSON.stringify(nextCustomers));
        if (setCustomers) {
          setCustomers(nextCustomers);
        }

        // Now cascade to update orders so their past orders are visible to them online!
        let ordersList = [];
        if (orders) {
          ordersList = [...orders];
        } else {
          const savedOrdersStr = localStorage.getItem('pachini_orders');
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
        localStorage.setItem('pachini_orders', JSON.stringify(nextOrders));
        if (setOrders) {
          setOrders(nextOrders);
        }
      }
    }

    if (isMerged) {
      setSuccess('ثبت‌نام شما موفقیت‌آمیز بود! حساب کاربری شما به سوابق خرید تلفنی/حضوری قبلی‌تان متصل شد ✨');
    } else {
      setSuccess('ثبت نام شما با موفقیت انجام شد!');
    }

    setTimeout(() => {
      // Auto login after sign up
      onSuccess(newUser);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[999]" style={{ direction: 'rtl' }}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-150 flex flex-col relative animate-fade-in">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top brand accent */}
        <div className="bg-gradient-to-l from-orange-600 to-amber-500 p-6 text-white text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-xl -mr-10 -mt-10"></div>
          <Sparkles className="w-8 h-8 mx-auto mb-2 text-yellow-300 animate-pulse" />
          <h3 className="font-black text-lg">
            {mode === 'signin' ? 'ورود به حساب کاربری' : 'ثبت‌نام و عضویت سریع'}
          </h3>
          <p className="text-[11px] text-white/80 mt-1">
            {mode === 'signin' 
              ? 'خوش آمدید! لطفا اطلاعات کاربری خود را جهت ورود ثبت نمایید.' 
              : 'با عضویت در سایت، به راحتی آنلاین سفارش دهید و سفارشات خود را پیگیری کنید.'}
          </p>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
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
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                  نام کاربری یا شماره همراه: *
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-medium"
                  placeholder="مثال: admin یا 09121112233"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  رمز عبور: *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2.5 pr-3 pl-10 text-xs outline-none transition-all font-mono"
                    placeholder="رمز ورود شما"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs rounded-xl shadow-lg shadow-orange-600/10 cursor-pointer transition-all active:scale-[0.98] mt-4"
              >
                ورود ایمن به حساب
              </button>
              
              <div className="text-center pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(''); }}
                  className="text-xs text-orange-600 hover:text-orange-700 font-extrabold transition-all cursor-pointer"
                >
                  هنوز حساب کاربری ندارید؟ ثبت‌نام و عضویت سریع
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    نام کاربری انتخابی: *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-medium"
                    placeholder="فقط حروف انگلیسی یا اعداد"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                    نام و نام خانوادگی: *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-medium"
                    placeholder="مثال: علیرضا حسینی"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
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
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-mono"
                    placeholder="مثال: 09112223344"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    رمز عبور دلخواه: *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2.5 px-3 text-xs outline-none transition-all font-mono"
                    placeholder="حداقل ۴ کاراکتر"
                  />
                </div>
              </div>

              {(() => {
                const match = phone.length >= 10 ? getSavedCustomers().find((c: any) => c.phone === phone) : null;
                if (match) {
                  return (
                    <div className="bg-sky-50 text-sky-800 border border-sky-100 p-3 rounded-2xl text-[10px] leading-relaxed animate-fade-in">
                      ✨ <strong>سابقه خرید قبلی با این شماره همراه یافت شد!</strong>
                      <p className="mt-1">سیستم شما را با نام <strong>«{match.name}»</strong> شناسایی کرد. با تکمیل ثبت‌نام، تمام سفارشات قبلی و سوابق شما به این حساب آنلاین منتقل خواهد شد.</p>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  آدرس دقیق پیش‌فرض جهت تحویل سفارش:
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-200 rounded-xl py-2 px-3 text-xs outline-none transition-all leading-relaxed"
                  placeholder="ساری، میدان ساعت، خیابان..."
                  rows={2}
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs rounded-xl shadow-lg shadow-orange-600/10 cursor-pointer transition-all active:scale-[0.98] mt-4"
              >
                ثبت نام و ایجاد حساب کاربری
              </button>

              <div className="text-center pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setError(''); }}
                  className="text-xs text-orange-600 hover:text-orange-700 font-extrabold transition-all cursor-pointer"
                >
                  قبلاً ثبت‌نام کرده‌اید؟ ورود به حساب کاربری
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="bg-slate-50 p-4 border-t border-slate-100 text-center text-[10px] text-slate-400 rounded-b-3xl">
          کلیه اطلاعات در حافظه محلی مرورگر (Local Storage) ذخیره می‌شوند.
        </div>
      </div>
    </div>
  );
};
