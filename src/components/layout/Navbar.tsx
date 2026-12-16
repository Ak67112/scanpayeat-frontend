'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { publicApi } from '../../lib/api';
import {
  ShoppingCart,
  LogOut,
  ShoppingBag,
  Menu,
  X,
  Tag,
  ArrowRight,
  Clock,
  Compass,
  ArrowLeft,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const isLanding = pathname === '/';
  const { user, logout } = useAuth();
  const { totalItems, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isNavHidden, setIsNavHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 64 && y > lastScrollY.current + 6) {
        setIsNavHidden(true);
        setMobileMenuOpen(false);
      } else if (y < lastScrollY.current - 6 || y < 24) {
        setIsNavHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [activeShopBrand, setActiveShopBrand] = useState<{
    name: string;
    logoUrl?: string | null;
    slug: string;
  } | null>(null);

  const shopSlug = pathname?.startsWith('/shop/')
    ? pathname.split('/')[2] || null
    : null;

  useEffect(() => {
    if (!shopSlug) {
      setActiveShopBrand(null);
      return;
    }

    // 1. Instant read from sessionStorage cache
    try {
      const cachedRaw = sessionStorage.getItem(`hk_menu_cache_v1_${shopSlug}`);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed?.data?.shop?.name) {
          setActiveShopBrand({
            name: parsed.data.shop.name,
            logoUrl: parsed.data.shop.logoUrl,
            slug: parsed.data.shop.slug || shopSlug,
          });
        }
      }
    } catch {}

    // 2. Refresh from API if needed
    publicApi
      .getShopBySlug(shopSlug)
      .then((res) => {
        if (res?.shop?.name) {
          setActiveShopBrand({
            name: res.shop.name,
            logoUrl: res.shop.logoUrl,
            slug: res.shop.slug || shopSlug,
          });
        }
      })
      .catch(() => {});
  }, [shopSlug]);

  return (
    <header
      className={
        isLanding
          ? 'relative z-40 bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-950 text-white'
          : `sticky top-0 z-40 bg-white/95 backdrop-blur-md text-stone-900 border-b border-[#E8DFC8] shadow-xs transition-transform duration-300 ${
              isNavHidden ? '-translate-y-full pointer-events-none' : 'translate-y-0'
            }`
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Shop-Branded Header on /shop/[slug], HotelKada Logo elsewhere */}
          <div className="flex items-center space-x-2.5 min-w-0">
            {shopSlug && activeShopBrand ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <Link
                  href="/"
                  className="p-2 rounded-xl bg-[#FAF7F2] hover:bg-stone-100 border border-[#E8DFC8] text-stone-700 transition shrink-0"
                  aria-label="Back to HotelKada"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('hk_open_shop_about'))}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                  title="View outlet info & photos"
                >
                  {activeShopBrand.logoUrl ? (
                    <img
                      src={activeShopBrand.logoUrl}
                      alt={activeShopBrand.name}
                      className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover border border-stone-200 shadow-xs shrink-0 bg-white group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black text-lg font-display shrink-0 shadow-xs">
                      {activeShopBrand.name.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="block font-black text-base sm:text-xl text-stone-900 truncate font-display leading-tight group-hover:text-emerald-700 transition-colors">
                      {activeShopBrand.name}
                    </span>
                    <span className="block text-[10px] font-bold text-emerald-700 tracking-wide uppercase">
                      via HotelKada • Tap for info
                    </span>
                  </div>
                </button>
              </div>
            ) : isLanding ? (
              <a href="/" className="flex items-center gap-2.5 group py-1">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
                  <img
                    src="/logo-icon.png"
                    alt="Hotel Kada"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Hotel Kada
                </span>
              </a>
            ) : (
              <a href="/" className="flex items-center group py-1">
                <img
                  src="/logo.png"
                  alt="Hotel Kada"
                  className="h-11 sm:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                />
              </a>
            )}
          </div>

          {/* Customer-First Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-6">
            {isLanding ? (
              <>
                <a
                  href="/partner"
                  className="text-sm font-bold text-white/95 hover:text-white transition"
                >
                  Partner with us
                </a>

                <a
                  href="/my-orders"
                  className="text-sm font-bold text-white/95 hover:text-white transition"
                >
                  Track Order
                </a>

                {totalItems > 0 && (
                  <button
                    onClick={() => setIsCartOpen(true)}
                    className="relative flex items-center gap-2 px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-full transition cursor-pointer border border-white/25"
                    aria-label="View Cart"
                  >
                    <ShoppingCart className="w-4 h-4 text-white" />
                    <span className="text-xs font-bold">Cart</span>
                    <span className="bg-white text-emerald-900 text-[11px] font-black rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
                      {totalItems}
                    </span>
                  </button>
                )}
              </>
            ) : (
              <>
                {!shopSlug && (
                  <>
                    <a
                      href="/#how-it-works"
                      className="text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-emerald-700 transition"
                    >
                      How It Works
                    </a>

                    <a
                      href="/#hotels-list"
                      className="text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-emerald-700 transition"
                    >
                      Hotels
                    </a>

                    <a
                      href="/#offers-rewards"
                      className="text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-emerald-700 transition flex items-center gap-1.5"
                    >
                      <Tag className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Offers &amp; Deals</span>
                    </a>
                  </>
                )}

                <a
                  href="/my-orders"
                  className="text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-emerald-700 transition flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Track Order</span>
                </a>

                {/* Cart Button */}
                <button
                  onClick={() => setIsCartOpen(true)}
                  className="relative flex items-center gap-2 px-3.5 py-2 bg-[#FAF7F2] hover:bg-stone-100 text-stone-800 rounded-xl transition cursor-pointer border border-[#E8DFC8]"
                  aria-label="View Cart"
                >
                  <ShoppingCart className="w-4 h-4 text-emerald-700" />
                  <span className="text-xs font-bold">Cart</span>
                  {totalItems > 0 && (
                    <span className="bg-emerald-700 text-white text-[11px] font-black rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center">
                      {totalItems}
                    </span>
                  )}
                </button>
              </>
            )}

            {/* Customer Auth Actions - Round Shaped & High-End Alignment */}
            {user ? (
              <div className="flex items-center space-x-2 pl-3">
                {user.role === 'SHOPKEEPER' && (
                  <a
                    href="/shopkeeper"
                    className="text-xs font-black uppercase tracking-wider text-amber-900 bg-amber-100/90 px-3 py-1.5 rounded-full border border-amber-300 hover:bg-amber-200 transition shadow-2xs"
                  >
                    Staff
                  </a>
                )}
                {user.role === 'ADMIN' && (
                  <a
                    href="/admin"
                    className="text-xs font-black uppercase tracking-wider text-purple-900 bg-purple-100/90 px-3 py-1.5 rounded-full border border-purple-300 hover:bg-purple-200 transition shadow-2xs"
                  >
                    Admin
                  </a>
                )}

                {/* Round Shaped Profile Pill */}
                <div className="bg-white/95 border border-[#E8DFC8] rounded-full p-1 pl-1.5 pr-2.5 shadow-xs flex items-center gap-2.5 transition hover:border-stone-400">
                  {/* Round Avatar - Uploaded Photo or Initial */}
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-white shadow-xs shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-red-700 to-amber-600 text-white font-black text-xs flex items-center justify-center shadow-xs ring-2 ring-white shrink-0">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}

                  {/* Clean Aligned User Info */}
                  <a
                    href="/my-orders"
                    title={`Signed in as ${user.name} (${user.email})`}
                    className="flex flex-col text-left leading-tight min-w-0 hover:opacity-80 transition cursor-pointer"
                  >
                    <span className="text-xs font-black text-stone-900 truncate max-w-[130px] sm:max-w-[160px]">
                      {user.name}
                    </span>
                    <span className="text-[10px] text-stone-500 truncate max-w-[140px] sm:max-w-[180px] font-medium">
                      {user.email}
                    </span>
                  </a>

                  {/* Round Logout Button */}
                  <button
                    onClick={() => logout()}
                    title="Sign Out"
                    className="w-7 h-7 rounded-full bg-stone-100 hover:bg-rose-50 hover:text-rose-700 text-stone-500 flex items-center justify-center transition cursor-pointer ml-1 shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : isLanding ? (
              <a
                href="/login"
                className="text-sm font-bold text-white bg-stone-900 hover:bg-black px-6 py-2.5 rounded-full shadow-sm transition"
              >
                Sign in
              </a>
            ) : (
              <div className="flex items-center space-x-2 pl-2 border-l border-[#E8DFC8]">
                <a
                  href="/login"
                  className="text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-emerald-700 px-3.5 py-2 rounded-xl transition"
                >
                  Sign In
                </a>
                <a
                  href="/register"
                  className="text-xs font-black uppercase tracking-wider text-white bg-emerald-700 hover:bg-emerald-800 px-4 py-2 rounded-xl shadow-sm transition flex items-center gap-1.5"
                >
                  <span>Sign Up</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </nav>

          {/* Mobile Menu & Cart Button (hide duplicate Cart icon when floating bottom bar is active) */}
          <div className="flex md:hidden items-center space-x-2">
            {!(shopSlug && totalItems > 0) && (!isLanding || totalItems > 0) && (
              <button
                onClick={() => setIsCartOpen(true)}
                className={
                  isLanding
                    ? 'relative p-2.5 text-white bg-white/15 hover:bg-white/25 rounded-xl border border-white/20'
                    : 'relative p-2.5 text-stone-800 bg-[#FAF7F2] hover:bg-stone-100 rounded-xl border border-[#E8DFC8]'
                }
                aria-label="Open Cart"
              >
                <ShoppingCart className={`w-5 h-5 ${isLanding ? 'text-white' : 'text-emerald-700'}`} />
                {totalItems > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 text-[10px] font-black rounded-full w-4 h-4 flex items-center justify-center ${
                      isLanding ? 'bg-white text-emerald-900' : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {totalItems}
                  </span>
                )}
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={
                isLanding
                  ? 'p-2.5 text-white bg-white/15 hover:bg-white/25 rounded-xl border border-white/20'
                  : 'p-2.5 text-stone-800 bg-[#FAF7F2] hover:bg-stone-100 rounded-xl border border-[#E8DFC8]'
              }
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E8DFC8] bg-[#FAF7F2] text-stone-900 px-4 pt-3 pb-6 space-y-3">
          {user && (
            <div className="p-3 bg-white border border-[#E8DFC8] rounded-2xl flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2.5">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow-xs shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-red-700 to-amber-600 text-white font-black text-xs flex items-center justify-center shadow-xs ring-2 ring-white shrink-0">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div>
                  <a
                    href="/my-orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="font-bold text-stone-900 text-xs hover:underline block"
                  >
                    {user.name}
                  </a>
                  <p className="text-[10px] text-stone-500">{user.email}</p>
                </div>
              </div>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200">
                {user.role}
              </span>
            </div>
          )}

          <div className="flex flex-col space-y-2">
            <a
              href="/partner"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 text-xs font-bold text-stone-800 rounded-xl hover:bg-white border border-transparent hover:border-[#E8DFC8] transition"
            >
              Partner with us
            </a>

            {!isLanding && (
              <>
                <a
                  href="/#how-it-works"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 text-xs font-bold text-stone-800 rounded-xl hover:bg-white border border-transparent hover:border-[#E8DFC8] transition"
                >
                  How It Works
                </a>

                <a
                  href="/#hotels-list"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 text-xs font-bold text-stone-800 rounded-xl hover:bg-white border border-transparent hover:border-[#E8DFC8] transition"
                >
                  Hotels
                </a>

                <a
                  href="/#offers-rewards"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 text-xs font-bold text-stone-800 rounded-xl hover:bg-white border border-transparent hover:border-[#E8DFC8] transition flex items-center gap-1.5"
                >
                  <Tag className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Offers &amp; Deals</span>
                </a>
              </>
            )}

            <a
              href="/my-orders"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3.5 py-2.5 text-xs font-bold text-stone-800 rounded-xl hover:bg-white border border-transparent hover:border-[#E8DFC8] transition flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span>Track My Order</span>
            </a>

            {user?.role === 'SHOPKEEPER' && (
              <a
                href="/shopkeeper"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 text-xs font-bold text-amber-900 bg-amber-100/80 rounded-xl"
              >
                Staff Dashboard
              </a>
            )}

            {user?.role === 'ADMIN' && (
              <a
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 text-xs font-bold text-purple-900 bg-purple-100/80 rounded-xl"
              >
                Admin Console
              </a>
            )}

            {user ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full text-left px-3.5 py-2.5 text-xs font-bold text-rose-700 rounded-xl hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            ) : (
              <div className="pt-2 flex flex-col gap-2">
                <a
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 text-xs font-bold uppercase tracking-wider text-stone-800 bg-white border border-[#E8DFC8] rounded-xl"
                >
                  Sign In
                </a>
                <a
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-emerald-600 rounded-xl shadow-md"
                >
                  Sign Up as Diner
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
