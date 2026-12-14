'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, ReceiptText, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { totalItems, setIsCartOpen } = useCart();
  const { user } = useAuth();

  const isHome = pathname === '/';
  const isSearch = pathname === '/search';
  const isOrders = pathname?.startsWith('/my-orders') || pathname?.startsWith('/order/');
  const isAuth = pathname?.startsWith('/login') || pathname?.startsWith('/register');

  const accountHref = user
    ? user.role === 'ADMIN'
      ? '/admin'
      : user.role === 'SHOPKEEPER'
      ? '/shopkeeper'
      : '/my-orders'
    : '/login';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 items-center">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isHome ? 'text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Home className={`w-5 h-5 ${isHome ? 'stroke-[2.5]' : ''}`} />
          <span>Home</span>
        </Link>

        <Link
          href="/search"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isSearch ? 'text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Search className={`w-5 h-5 ${isSearch ? 'stroke-[2.5]' : ''}`} />
          <span>Search</span>
        </Link>

        <Link
          href="/my-orders"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isOrders ? 'text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <ReceiptText className={`w-5 h-5 ${isOrders ? 'stroke-[2.5]' : ''}`} />
          <span>Orders</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-emerald-700 text-white text-[10px] font-black rounded-full min-w-4 h-4 px-1 flex items-center justify-center shadow-xs">
                {totalItems}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>

        <Link
          href={accountHref}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isAuth ? 'text-emerald-700' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <User className={`w-5 h-5 ${isAuth ? 'stroke-[2.5]' : ''}`} />
          <span className="truncate max-w-[56px]">
            {user ? user.name.split(' ')[0] : 'Sign In'}
          </span>
        </Link>
      </div>
    </nav>
  );
}
