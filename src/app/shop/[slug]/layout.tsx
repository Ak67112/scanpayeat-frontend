import React from 'react';
import type { Metadata } from 'next';

const SITE_URL = 'https://www.hotelkada.com';

async function getPublicShop(slug: string) {
  if (!slug || (slug.length >= 16 && /^[0-9a-fA-F]+$/.test(slug))) {
    return null;
  }

  const apiBase =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api.hotelkada.com';

  try {
    const res = await fetch(`${apiBase}/api/public/shops/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.shop || json?.shop || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const isStealthToken = slug.length >= 16 && /^[0-9a-fA-F]+$/.test(slug);

  if (isStealthToken) {
    return {
      title: 'Table QR Menu & Ordering',
      robots: { index: false, follow: false },
    };
  }

  const shop = await getPublicShop(slug);
  if (!shop) {
    return {
      title: 'Hotel Menu & Direct Pre-Order',
      description:
        'Order fresh food at direct hotel prices, book tables, or scan QR to dine-in on Hotel Kada.',
      alternates: { canonical: `${SITE_URL}/shop/${slug}` },
    };
  }

  const cityLabel = shop.city || 'Tamil Nadu';
  const title = `${shop.name} (${cityLabel}) — Menu, Pickup & Table Booking`;
  const description =
    shop.description?.trim() ||
    `Order from ${shop.name} in ${cityLabel} at direct hotel prices with 0% app markup. Pre-order for fast pickup, reserve a table, or scan QR for dine-in.`;
  const imageUrl = shop.coverImageUrl || shop.logoUrl || '/logo-full-bg.png';

  return {
    title,
    description,
    keywords: [
      shop.name,
      `${shop.name} ${cityLabel}`,
      `${shop.name} menu`,
      `${cityLabel} food pickup`,
      `${cityLabel} table booking`,
      'Hotel Kada direct price',
    ],
    alternates: {
      canonical: `${SITE_URL}/shop/${slug}`,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: `${SITE_URL}/shop/${slug}`,
      title: `${title} | Hotel Kada`,
      description,
      images: [{ url: imageUrl, alt: `${shop.name} on Hotel Kada` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${shop.name} — Order Direct on Hotel Kada`,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ShopLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shop = await getPublicShop(slug);

  const restaurantJsonLd = shop
    ? {
        '@context': 'https://schema.org',
        '@type': 'Restaurant',
        name: shop.name,
        url: `${SITE_URL}/shop/${slug}`,
        image: shop.coverImageUrl || shop.logoUrl || `${SITE_URL}/logo-full-bg.png`,
        description:
          shop.description ||
          `Direct counter-price menu, pre-order pickup, and table dining at ${shop.name} in ${shop.city || 'Tamil Nadu'}.`,
        telephone: shop.phone || undefined,
        priceRange: '₹',
        acceptsReservations: Boolean(shop.hasDining && (shop.tableCount || 0) > 0),
        hasMenu: `${SITE_URL}/shop/${slug}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: shop.address || undefined,
          addressLocality: shop.city || 'Madurai',
          addressRegion: 'Tamil Nadu',
          addressCountry: 'IN',
        },
      }
    : null;

  return (
    <>
      {restaurantJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd) }}
        />
      )}
      {children}
    </>
  );
}
