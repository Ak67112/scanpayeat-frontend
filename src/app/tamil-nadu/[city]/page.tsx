import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MapPin,
  Clock,
  ShoppingBag,
  Utensils,
  ShieldCheck,
  ArrowRight,
  Store,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { TN_CITIES, getTnCityBySlug } from '../../../lib/tnCities';

const SITE_URL = 'https://www.hotelkada.com';

interface PublicShop {
  id: number;
  name: string;
  slug: string;
  city?: string | null;
  address?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  hasDining?: boolean;
  hasTakeaway?: boolean;
  tableCount?: number;
}

async function fetchShopsForCity(cityName: string): Promise<{ cityShops: PublicShop[]; allShops: PublicShop[] }> {
  const apiBase =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api.hotelkada.com';

  try {
    const res = await fetch(`${apiBase}/api/public/shops`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return { cityShops: [], allShops: [] };
    const json = await res.json();
    const shops: PublicShop[] = json?.data?.shops || json?.shops || [];
    const normalized = cityName.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
    const cityShops = shops.filter((s) => {
      const c = (s.city || '').toLowerCase();
      const a = (s.address || '').toLowerCase();
      return c.includes(normalized) || a.includes(normalized);
    });
    return { cityShops, allShops: shops };
  } catch {
    return { cityShops: [], allShops: [] };
  }
}

export async function generateStaticParams() {
  return TN_CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = getTnCityBySlug(citySlug);
  if (!city) {
    return { title: 'Tamil Nadu Hotels & Pickup' };
  }

  const title = `${city.name} Hotels & Cafes — Pre-Order Pickup & Table Booking`;
  const description = city.description;
  const canonical = `${SITE_URL}/tamil-nadu/${city.slug}`;

  return {
    title,
    description,
    keywords: [
      ...city.keywords,
      `${city.name} hotels`,
      `${city.name} direct price food`,
      'Hotel Kada Tamil Nadu',
    ],
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: canonical,
      title: `${title} | Hotel Kada`,
      description,
      images: [{ url: '/logo-full-bg.png', alt: `Hotel Kada ${city.name}` }],
    },
  };
}

export default async function TamilNaduCityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city: citySlug } = await params;
  const city = getTnCityBySlug(citySlug);
  if (!city) {
    notFound();
  }

  const { cityShops, allShops } = await fetchShopsForCity(city.name);
  const displayShops = cityShops.length > 0 ? cityShops : allShops.slice(0, 6);

  const faqs = [
    {
      q: `How does Hotel Kada work in ${city.name}?`,
      a: `Pick any partner hotel or cafe in ${city.name}, choose Pre-Order Pickup or Table Booking / Dine-In, and order at exact counter prices with zero app markup.`,
    },
    {
      q: `Are prices on Hotel Kada the same as hotel menu prices in ${city.name}?`,
      a: `Yes. Unlike delivery apps that add 20–30% commission markups, Hotel Kada lists direct hotel prices across ${city.name}.`,
    },
    {
      q: `Can I scan a QR code at my table and pay after my meal?`,
      a: `Yes. When dining in at a partner hotel in ${city.name}, scan the table QR code to send orders straight to the kitchen and settle your bill after you finish.`,
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: `${city.name}, Tamil Nadu`,
            item: `${SITE_URL}/tamil-nadu/${city.slug}`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="bg-[#FAF7F2] min-h-screen text-[#18181B]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* City Hero */}
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider mb-4">
            <MapPin className="w-3.5 h-3.5 text-emerald-200" />
            <span>{city.name}, Tamil Nadu • {city.tamilName}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight max-w-3xl">
            Order from {city.name} Hotels at Direct Counter Prices
          </h1>
          <p className="text-white/90 text-sm sm:text-base mt-3 max-w-2xl leading-relaxed">
            {city.tagline} {city.description}
          </p>

          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition"
            >
              <span>Search Dishes &amp; Hotels</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/partner"
              className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-sm px-5 py-3 rounded-xl transition"
            >
              <Store className="w-4 h-4" />
              <span>List Your {city.name} Hotel</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
        {/* Outlets Section */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                {cityShops.length > 0
                  ? `Partner Hotels & Cafes in ${city.name}`
                  : `Featured Partner Hotels on Hotel Kada`}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                {cityShops.length > 0
                  ? `Pre-order for pickup or book a table in ${city.name} with 0% extra fees.`
                  : `We are onboarding outlets in ${city.name}. Explore active partner hotels or register your outlet today.`}
              </p>
            </div>
          </div>

          {displayShops.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayShops.map((shop) => (
                <Link
                  key={shop.id}
                  href={`/shop/${shop.slug}`}
                  className="group bg-white rounded-2xl border border-[#E8DFC8] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                >
                  <div className="h-40 bg-emerald-900 relative overflow-hidden">
                    {shop.coverImageUrl ? (
                      <img
                        src={shop.coverImageUrl}
                        alt={shop.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/40">
                        <Store className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-white/95 text-stone-900 text-[11px] font-bold px-2.5 py-1 rounded-full">
                      <Clock className="w-3 h-3 text-emerald-700" />
                      <span>15 mins</span>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-black text-base text-stone-900 group-hover:text-emerald-800 transition">
                        {shop.name}
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-700 shrink-0" />
                        <span>{shop.city || 'Tamil Nadu'}</span>
                      </p>
                      {shop.description && (
                        <p className="text-xs text-stone-600 mt-2 line-clamp-2">
                          {shop.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#F0EAE0] flex items-center justify-between text-xs font-bold text-emerald-800">
                      <span className="flex items-center gap-1">
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {shop.hasDining && (shop.tableCount || 0) > 0
                          ? 'Pickup & Table Booking'
                          : 'Pre-Order Pickup'}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E8DFC8] rounded-2xl p-6 text-center">
              <p className="text-sm font-semibold text-stone-700">
                Own a restaurant, mess, or cafe in {city.name}?
              </p>
              <Link
                href="/partner"
                className="inline-flex items-center gap-1.5 mt-3 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 rounded-xl transition"
              >
                <span>Join Hotel Kada in {city.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* Local Coverage + Popular Dishes */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-6">
            <h2 className="text-lg font-black text-stone-900 flex items-center gap-2 mb-3">
              <MapPin className="w-5 h-5 text-emerald-700" />
              <span>Popular Areas in {city.name}</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {city.popularAreas.map((area) => (
                <span
                  key={area}
                  className="text-xs font-semibold bg-[#FAF7F2] border border-[#E8DFC8] text-stone-800 px-3 py-1.5 rounded-full"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFC8] p-6">
            <h2 className="text-lg font-black text-stone-900 flex items-center gap-2 mb-3">
              <Utensils className="w-5 h-5 text-emerald-700" />
              <span>Popular Dishes &amp; Categories</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {city.popularDishes.map((dish) => (
                <Link
                  key={dish}
                  href="/search"
                  className="text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-900 hover:bg-emerald-100 px-3 py-1.5 rounded-full transition"
                >
                  {dish}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Why Hotel Kada in City */}
        <section className="bg-white rounded-2xl border border-[#E8DFC8] p-6 sm:p-8">
          <h2 className="text-xl font-black text-stone-900 mb-4 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <span>Why Diners in {city.name} Use Hotel Kada</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs sm:text-sm text-stone-700">
            <div className="space-y-1.5">
              <p className="font-bold text-stone-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Direct Hotel Prices</span>
              </p>
              <p>Zero 25–30% delivery app markups. Pay the exact counter price.</p>
            </div>
            <div className="space-y-1.5">
              <p className="font-bold text-stone-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Live Kitchen Prep Timer</span>
              </p>
              <p>Pre-order before you leave and pick up fresh when your token is ready.</p>
            </div>
            <div className="space-y-1.5">
              <p className="font-bold text-stone-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>QR Dine-In &amp; Pay Later</span>
              </p>
              <p>Scan your table QR to order directly to the kitchen and pay after your meal.</p>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-3">
          <h2 className="text-xl font-black text-stone-900">
            Frequently Asked Questions — {city.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {faqs.map((f) => (
              <div key={f.q} className="bg-white rounded-2xl border border-[#E8DFC8] p-5">
                <h3 className="font-bold text-sm text-stone-900 mb-2">{f.q}</h3>
                <p className="text-xs text-stone-600 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Other Tamil Nadu Cities */}
        <section className="pt-4 border-t border-[#E8DFC8]">
          <h2 className="text-sm font-black uppercase tracking-wider text-stone-600 mb-3">
            Explore Other Cities in Tamil Nadu
          </h2>
          <div className="flex flex-wrap gap-2">
            {TN_CITIES.filter((c) => c.slug !== city.slug).map((c) => (
              <Link
                key={c.slug}
                href={`/tamil-nadu/${c.slug}`}
                className="text-xs font-semibold text-stone-700 hover:text-emerald-800 bg-white border border-[#E8DFC8] hover:border-emerald-400 px-3 py-1.5 rounded-full transition"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
