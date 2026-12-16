import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Partner With Us — Zero-Commission QR Ordering & Pickup for Tamil Nadu Hotels',
  description:
    'List your hotel, restaurant, or cafe on Hotel Kada across Madurai, Chennai, Coimbatore, Trichy, Salem & Tamil Nadu. Save 25–30% delivery app commissions with direct UPI settlements.',
  keywords: [
    'restaurant partner Tamil Nadu',
    'zero commission food ordering platform India',
    'QR menu system for hotels Madurai',
    'Chennai restaurant QR ordering',
    'Hotel Kada partner',
  ],
  alternates: {
    canonical: 'https://www.hotelkada.com/partner',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.hotelkada.com/partner',
    title: 'Partner With Hotel Kada | Zero-Commission QR Dining & Pre-Order Pickup',
    description:
      'Built for Tamil Nadu restaurants & cafes. Accept table QR orders, table bookings, and pre-order pickups with instant Razorpay UPI settlement.',
    images: [{ url: '/logo-full-bg.png', alt: 'Partner with Hotel Kada' }],
  },
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
