/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MenuItem, StoreSettings } from '../types';
import { Search, Flame, MapPin, Phone, Clock, ShoppingBag, ShieldCheck, ArrowLeft, Star, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import logo from '../assets/images/otragh.jpg';

interface PublicViewProps {
  menuItems: MenuItem[];
  settings: StoreSettings;
  onEnterAdmin: () => void;
}

export const PublicView: React.FC<PublicViewProps> = ({ menuItems, settings, onEnterAdmin }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [favoriteItems, setFavoriteItems] = useState<string[]>([]);

  const categories = [
    { id: 'all', name: 'همه آیتم‌ها' },
    { id: 'roasted', name: 'برشته و زغالی (پاچینی)' },
    { id: 'crispy', name: 'سوخاری و کرانچی' },
    { id: 'combos', name: 'پکیج‌های اقتصادی' },
    { id: 'sides', name: 'پیش‌غذا و دورچین' },
    { id: 'drinks', name: 'نوشیدنی‌ها' },
  ];

  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const toggleFavorite = (id: string) => {
    if (favoriteItems.includes(id)) {
      setFavoriteItems(favoriteItems.filter(favId => favId !== id));
    } else {
      setFavoriteItems([...favoriteItems, id]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" style={{ direction: 'rtl' }}>
      {/* Top sticky banner informing that it is a catalog page */}
      <div className="bg-orange-600 text-white text-xs py-2 px-4 text-center font-medium flex justify-between items-center no-print">
        <div className="mx-auto flex items-center gap-2">
          <Flame className="w-4 h-4 animate-pulse text-yellow-300" />
          <span>به منوی آنلاین {settings.name} خوش آمدید! هم‌اکنون به صورت حضوری و تلفنی پذیرای سفارشات شما هستیم.</span>
        </div>
        <button 
          onClick={onEnterAdmin}
          className="bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold py-1 px-3 rounded-lg flex items-center gap-1 transition-all"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-yellow-300" />
          <span>ورود به پنل مدیریت</span>
        </button>
      </div>

      {/* Hero Header Section */}
      <div className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white py-16 md:py-24 overflow-hidden px-4">
        {/* Abstract design blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl -ml-32 -mb-32"></div>

        <div className="max-w-6xl mx-auto text-center relative z-10 space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, type: 'spring' }}
            className="flex justify-center mb-2"
          >
            <div className="relative p-1.5 bg-gradient-to-tr from-orange-600 to-yellow-400 rounded-3xl shadow-2xl shadow-orange-600/30">
              <img
                src={logo}
                alt="لوگوی اتراق"
                className="w-24 h-24 md:w-32 md:h-32 rounded-2xl object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 px-4 py-2 rounded-full text-xs font-semibold"
          >
            <Star className="w-4 h-4 fill-orange-400" />
            <span>بهترین پاچینی زغالی و مرغ سوخاری ساری</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight"
          >
            طعم بی‌نظیر <span className="text-orange-500">پاچینی زغالی</span> و مرغ سوخاری برشته
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-slate-300 max-w-2xl mx-auto text-sm md:text-base leading-relaxed"
          >
            با استفاده از مرغ کشتار روز، ادویه‌های ارگانیک و دست ساز و پخت تخصصی زغالی و کرانچی. به ما بپیوندید تا لذت واقعی یک غذای ترد و لذیذ را تجربه کنید.
          </motion.p>

          {/* Quick info badges */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto pt-6"
          >
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-4 rounded-xl flex items-center gap-3 text-right">
              <div className="p-2.5 bg-orange-500/20 text-orange-400 rounded-lg">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400">تلفن سفارشات مستقیم</p>
                <p className="text-sm font-bold text-white font-mono">{settings.phone}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-4 rounded-xl flex items-center gap-3 text-right">
              <div className="p-2.5 bg-yellow-500/20 text-yellow-400 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400">ساعات کاری مجموعه</p>
                <p className="text-xs font-bold text-white">{settings.workingHours}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-4 rounded-xl flex items-center gap-3 text-right">
              <div className="p-2.5 bg-indigo-500/20 text-indigo-300 rounded-lg">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400">آدرس فروشگاه</p>
                <p className="text-xs font-bold text-white truncate max-w-[180px]">{settings.address}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Container - Food Menu Catalog */}
      <div className="max-w-6xl mx-auto px-4 py-12 flex-1 w-full space-y-8">
        
        {/* Title & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-black flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-orange-600" />
              منوی محصولات پاچینی اتراق
            </h2>
            <p className="text-slate-500 text-xs mt-1">غذاهای برشته، ترد، تازه و داغ آماده سرو</p>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="جستجو در بین غذاها..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 rounded-xl py-2.5 pr-10 pl-4 text-xs font-medium transition-all outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          </div>
        </div>

        {/* Categories Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/10'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Items Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/60 p-8">
            <div className="text-slate-400 text-lg font-bold mb-2">غذایی یافت نشد!</div>
            <p className="text-slate-500 text-xs">لطفاً عبارت دیگری را جستجو کنید یا دسته‌بندی دیگری انتخاب نمایید.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-xs hover:shadow-lg hover:border-slate-300/80 transition-all flex flex-col group relative"
              >
                {/* Hot item tag */}
                {item.category === 'roasted' && (
                  <span className="absolute top-3 right-3 z-10 bg-orange-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <Flame className="w-3 h-3 text-yellow-300" />
                    زغالی داغ
                  </span>
                )}
                {item.category === 'crispy' && (
                  <span className="absolute top-3 right-3 z-10 bg-yellow-500 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm">
                    کرانچی ترد
                  </span>
                )}

                {/* Heart like button */}
                <button
                  onClick={() => toggleFavorite(item.id)}
                  className="absolute top-3 left-3 z-10 p-2 bg-white/80 hover:bg-white backdrop-blur-xs rounded-full shadow-xs text-slate-400 hover:text-red-500 transition-all active:scale-90"
                >
                  <Heart className={`w-4 h-4 ${favoriteItems.includes(item.id) ? 'fill-red-500 text-red-500' : ''}`} />
                </button>

                {/* Simulated appetising abstract container background since we don't have static images */}
                <div className="h-44 bg-gradient-to-br from-orange-400/10 via-yellow-400/5 to-slate-100 flex items-center justify-center p-6 border-b border-slate-100 group-hover:from-orange-400/15 transition-all">
                  <div className="text-center space-y-2">
                    <span className="text-3xl">🍗</span>
                    <p className="text-[10px] font-mono tracking-wider text-orange-600/60 uppercase font-black">PACHINI SHANDIZ</p>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="font-bold text-slate-900 group-hover:text-orange-600 transition-colors text-sm md:text-base">
                      {item.name}
                    </h3>
                    <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed h-10">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div>
                      <span className="text-slate-400 text-[10px] block">قیمت محصول</span>
                      <span className="text-slate-950 font-black text-sm">
                        {item.price.toLocaleString('fa-IR')} <span className="text-[10px] font-medium text-slate-500">تومان</span>
                      </span>
                    </div>

                    <div>
                      {item.isAvailable ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-50 text-green-700 text-xs font-bold border border-green-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                          موجود و آماده سفارش
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-red-700 text-xs font-bold border border-red-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                          ناموجود موقت
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Contact Us Bento Layout */}
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-xs overflow-hidden mt-12">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            
            {/* Info details */}
            <div className="p-8 md:p-12 space-y-8 flex flex-col justify-center">
              <div className="space-y-2">
                <span className="text-xs text-orange-600 font-extrabold tracking-widest uppercase">موقعیت و تماس با فروشگاه</span>
                <h3 className="text-2xl font-black text-slate-900">از کجا و چطور سفارش دهیم؟</h3>
                <p className="text-slate-500 text-xs leading-relaxed">
                  ما آماده دریافت سفارشات شما به صورت تلفنی و یا حضوری هستیم. سفارشات محدوده به صورت کاملاً داغ با پیک موتوری ارسال می‌شوند.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-slate-100 rounded-2xl text-slate-700">
                    <MapPin className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">نشانی فیزیکی فروشگاه</h4>
                    <p className="text-slate-600 text-xs mt-1">{settings.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-slate-100 rounded-2xl text-slate-700">
                    <Phone className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">تلفن پشتیبانی و پیک سریع</h4>
                    <p className="text-slate-600 text-xs mt-1 font-mono">{settings.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-slate-100 rounded-2xl text-slate-700">
                    <Clock className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">ساعت کار آشپزخانه</h4>
                    <p className="text-slate-600 text-xs mt-1">{settings.workingHours}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated Map View with elegant styling */}
            <div className="bg-slate-100 h-80 lg:h-auto min-h-[300px] relative flex items-center justify-center overflow-hidden border-t lg:border-t-0 lg:border-r border-slate-200">
              {/* Custom abstract vector lines mocking a modern map */}
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ea580c_1px,transparent_1px)] [background-size:16px_16px]"></div>
              
              <div className="absolute inset-0 flex flex-col justify-between p-6">
                <div className="bg-white/90 backdrop-blur-xs p-3 rounded-xl border border-slate-200 shadow-sm inline-self-start text-xs font-semibold">
                  📌 موقعیت ما در نقشه ساری
                </div>
                
                <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100 space-y-2 max-w-sm ml-auto text-xs">
                  <h5 className="font-bold text-slate-900">پاچینی زغالی اتراق</h5>
                  <p className="text-slate-500 text-[10px]">دسترسی آسان از بلوار داراب و خیابان مهدیه</p>
                  <a 
                    href={`https://maps.google.com/?q=${encodeURIComponent(settings.address)}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-orange-600 hover:text-orange-700 font-bold block text-[10px] mt-1"
                  >
                    مسیریابی با گوگل مپ ↗
                  </a>
                </div>
              </div>

              {/* Pin representation */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="absolute -top-12 bg-orange-600 text-white font-bold px-3 py-1 rounded-lg shadow-md text-[10px] whitespace-nowrap animate-bounce">
                  اینجا هستیم! 🔥
                </div>
                <div className="w-12 h-12 rounded-full bg-orange-600/25 flex items-center justify-center animate-ping absolute"></div>
                <div className="w-10 h-10 rounded-full bg-orange-600 flex items-center justify-center shadow-lg relative border-2 border-white">
                  <Flame className="w-5 h-5 text-yellow-300" />
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-12 px-4 border-t border-slate-900">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-right">
            <h3 className="text-white font-black text-base">{settings.name}</h3>
            <p className="text-xs text-slate-500">طعم اصیل پاچینی بریان و غذاهای مرغ کرانچی در ساری</p>
          </div>
          
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={onEnterAdmin}
              className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-orange-600/10 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              ورود به پنل مدیریت کسب و کار
            </button>
            <span className="text-[10px] text-slate-600">این دکمه فقط مخصوص مدیر فروشگاه می‌باشد.</span>
          </div>
        </div>
        <div className="border-t border-slate-900 mt-8 pt-8 text-center text-[10px] text-slate-600">
          © {new Date().getFullYear()} {settings.name}. کلیه حقوق محفوظ است. پیاده‌سازی شده با ❤️ برای سینای عزیزم   .
        </div>
      </footer>
    </div>
  );
};
