import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Search Hotels, Cafes & Dishes in Tamil Nadu',
  description:
    'Search restaurants, cafes, biryani, desserts, and dishes near you across Tamil Nadu. Order at direct hotel prices for zero-wait pickup or dine-in.',
  alternates: {
    canonical: 'https://www.hotelkada.com/search',
  },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
