'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { AuthProvider } from '../../context/AuthContext';
import { CartProvider } from '../../context/CartContext';
import Navbar from '../layout/Navbar';
import Footer from '../layout/Footer';
import MobileBottomNav from '../layout/MobileBottomNav';

function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalone =
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/shopkeeper') ||
    pathname?.startsWith('/partner');

  if (isStandalone) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}

export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <LayoutShell>{children}</LayoutShell>
      </CartProvider>
    </AuthProvider>
  );
}
